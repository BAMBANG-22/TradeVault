/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Deterministic verification suite for the standalone TradeVault Scalping SNR/SND native indicator.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { getNativeIndicator, type OHLCV } from '@luxalgo/vela';
import {
  VELA_SMC_SNR_CONFIG_STORAGE_KEY,
  VELA_SMC_SNR_DISMISSED_STORAGE_KEY,
  VELA_SMC_SNR_ENABLED_STORAGE_KEY,
  VELA_SMC_SNR_INDICATOR_TYPE,
} from '../src/utils/velaSmcSnrIndicator';
import {
  DEFAULT_VELA_SNR_SND_SETTINGS,
  ensureVelaSnrSndIndicatorRegistered,
  evaluateVelaSnrSndWalkForward,
  VELA_SNR_SND_CONFIG_STORAGE_KEY,
  VELA_SNR_SND_DISMISSED_STORAGE_KEY,
  VELA_SNR_SND_ENABLED_STORAGE_KEY,
  VELA_SNR_SND_INDICATOR_TYPE,
} from '../src/utils/velaSnrSndIndicator';

function buildSyntheticSidewaysBars(count: number): OHLCV[] {
  const bars: OHLCV[] = [];
  const start = Date.UTC(2026, 10, 1, 8, 0, 0);
  const step = 5 * 60 * 1000;
  for (let i = 0; i < count; i++) {
    const phase = (i % 24) / 24;
    const wave = Math.sin(phase * Math.PI * 2);
    const center = 3600 + wave * 6.0;
    const isBottom = wave < -0.82;
    const isTop = wave > 0.82;
    const open = isBottom ? center - 0.6 : isTop ? center + 0.6 : center - 0.3;
    const close = isBottom ? center + 1.4 : isTop ? center - 1.4 : center + 0.3;
    const high = isTop ? center + 3.2 : Math.max(open, close) + 1.0;
    const low = isBottom ? center - 3.2 : Math.min(open, close) - 1.0;
    bars.push({
      time: start + i * step,
      open: Number(open.toFixed(2)),
      high: Number(high.toFixed(2)),
      low: Number(low.toFixed(2)),
      close: Number(close.toFixed(2)),
      volume: 100,
    });
  }
  return bars;
}

// 1. Complete identity & storage isolation from SMC
assert.notEqual(VELA_SNR_SND_INDICATOR_TYPE, VELA_SMC_SNR_INDICATOR_TYPE);
assert.notEqual(VELA_SNR_SND_ENABLED_STORAGE_KEY, VELA_SMC_SNR_ENABLED_STORAGE_KEY);
assert.notEqual(VELA_SNR_SND_CONFIG_STORAGE_KEY, VELA_SMC_SNR_CONFIG_STORAGE_KEY);
assert.notEqual(VELA_SNR_SND_DISMISSED_STORAGE_KEY, VELA_SMC_SNR_DISMISSED_STORAGE_KEY);
ensureVelaSnrSndIndicatorRegistered();
const desc = getNativeIndicator(VELA_SNR_SND_INDICATOR_TYPE);
assert.ok(desc, 'SNR/SND indicator must be registered in Vela native catalog');
assert.equal(desc.title, 'TradeVault Scalping SNR/SND');
assert.equal(desc.catalog, true);
assert.equal(desc.overlay, true);

// 2. Real-data check if cached audit bars exist, else synthetic sideways range
const sourceBars: OHLCV[] = fs.existsSync('/tmp/td_snr_bars.json')
  ? JSON.parse(fs.readFileSync('/tmp/td_snr_bars.json', 'utf8'))
  : buildSyntheticSidewaysBars(600);

// 3. Right-anchor check (> 5000 bars never clips newest bars)
const longBars = sourceBars.length > 5200 ? sourceBars : buildSyntheticSidewaysBars(5600);
const longEval = evaluateVelaSnrSndWalkForward({
  bars: longBars,
  ticker: 'XAUUSD',
  timeframe: '5',
  isReplay: false,
  replayAnchorTimeMs: null,
  settings: DEFAULT_VELA_SNR_SND_SETTINGS,
  dismissedIds: new Set(),
});
assert.equal(
  longEval.evaluatedEndTimeMs,
  longBars[longBars.length - 1].time,
  'Right edge must never be clipped when bar count > MAX_EVAL_BARS'
);

// 4. Zero-lookahead determinism: truncating future bars never alters historical entry creation
const testSlice = sourceBars.slice(-1200);
const cutIdx = Math.floor(testSlice.length * 0.7);
const fullEv = evaluateVelaSnrSndWalkForward({
  bars: testSlice,
  ticker: 'XAUUSD',
  timeframe: '5',
  isReplay: false,
  replayAnchorTimeMs: null,
  settings: { ...DEFAULT_VELA_SNR_SND_SETTINGS, minTouches: 3 },
  dismissedIds: new Set(),
});
const truncEv = evaluateVelaSnrSndWalkForward({
  bars: testSlice.slice(0, cutIdx),
  ticker: 'XAUUSD',
  timeframe: '5',
  isReplay: false,
  replayAnchorTimeMs: null,
  settings: { ...DEFAULT_VELA_SNR_SND_SETTINGS, minTouches: 3 },
  dismissedIds: new Set(),
});
const cutoffTime = testSlice[cutIdx - 2].time;
const fullIds = fullEv.snapshot.signals.filter((s) => s.createdTimeMs <= cutoffTime).map((s) => s.id).sort();
const truncIds = truncEv.snapshot.signals.filter((s) => s.createdTimeMs <= cutoffTime).map((s) => s.id).sort();
assert.deepEqual(truncIds, fullIds, 'Zero-lookahead: historical signal IDs must be identical after truncation');

// 5. Dismissed filtering affects filteredStats without mutating raw stats
if (fullEv.snapshot.signals.length > 0) {
  const firstId = fullEv.snapshot.signals[0].id;
  const dismissedEv = evaluateVelaSnrSndWalkForward({
    bars: testSlice,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: false,
    replayAnchorTimeMs: null,
    settings: { ...DEFAULT_VELA_SNR_SND_SETTINGS, minTouches: 3 },
    dismissedIds: new Set([firstId]),
  });
  assert.equal(dismissedEv.snapshot.dismissedCount, 1);
  assert.equal(dismissedEv.snapshot.stats.all.totalDetected, fullEv.snapshot.stats.all.totalDetected);
  assert.equal(
    dismissedEv.snapshot.filteredStats.all.totalDetected,
    fullEv.snapshot.stats.all.totalDetected - 1
  );
}

console.log(
  `ALL SNR/SND TESTS PASSED | longBars=${longBars.length} signals=${longEval.snapshot.signals.length} WR=${longEval.snapshot.stats.all.winRatePct ?? '-'}% NetR=${longEval.snapshot.stats.all.netR} zones=${longEval.activeZones.length}`
);
