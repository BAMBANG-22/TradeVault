/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Deterministic verification suite for the standalone TradeVault Scalping SNR/SND native indicator.
 */

import assert from 'node:assert/strict';
import fs from 'node:fs';
import { performance } from 'node:perf_hooks';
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
  type VelaSnrSndSettings,
  type VelaSnrWalkForwardCache,
  type VelaSnrWalkForwardEvaluation,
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

function normalizeSnrEvalForDiff(ev: VelaSnrWalkForwardEvaluation) {
  return {
    snapshot: {
      ...ev.snapshot,
      updatedAt: 0,
    },
    activeZones: ev.activeZones,
    evaluatedStartTimeMs: ev.evaluatedStartTimeMs,
    evaluatedEndTimeMs: ev.evaluatedEndTimeMs,
  };
}

function assertSnrIdentical(
  inc: VelaSnrWalkForwardEvaluation,
  full: VelaSnrWalkForwardEvaluation,
  label: string
): void {
  assert.deepEqual(
    normalizeSnrEvalForDiff(inc),
    normalizeSnrEvalForDiff(full),
    `SNR incremental vs full mismatch at: ${label}`
  );
}

// 6. Incremental Replay cache parity (200 steps + coalesced jumps) & speedup
const replayLongBars = buildSyntheticSidewaysBars(6500);
const replayAnchorMs = replayLongBars[4850].time;
let snrCache: VelaSnrWalkForwardCache | null = null;
let coldSnrMs = 0;
const incSnrTimes: number[] = [];

for (let len = 4700; len <= 4900; len++) {
  const slice = replayLongBars.slice(0, len);
  const t0 = performance.now();
  const inc = evaluateVelaSnrSndWalkForward({
    bars: slice,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: replayAnchorMs,
    settings: DEFAULT_VELA_SNR_SND_SETTINGS,
    dismissedIds: new Set(),
    cache: snrCache,
  });
  const dt = performance.now() - t0;
  if (len === 4700) coldSnrMs = dt;
  else incSnrTimes.push(dt);
  snrCache = inc.nextCache ?? null;

  if (len < 4730 || len % 10 === 0 || len === 4900) {
    const full = evaluateVelaSnrSndWalkForward({
      bars: slice,
      ticker: 'XAUUSD',
      timeframe: '5',
      isReplay: true,
      replayAnchorTimeMs: replayAnchorMs,
      settings: DEFAULT_VELA_SNR_SND_SETTINGS,
      dismissedIds: new Set(),
    });
    assertSnrIdentical(inc, full, `consecutive step len=${len}`);
  }
}

const avgSnrIncMs = incSnrTimes.reduce((a, b) => a + b, 0) / incSnrTimes.length;
assert.ok(
  avgSnrIncMs < coldSnrMs * 0.35 && avgSnrIncMs < 5.0,
  `Expected fast incremental SNR cache (<5ms and >=2.8x speedup): cold=${coldSnrMs.toFixed(2)}ms avg=${avgSnrIncMs.toFixed(2)}ms`
);

// Multi-bar jumps (coalesced 32x)
let jumpCache: VelaSnrWalkForwardCache | null = null;
for (let len = 4700; len <= 4920; len += 11) {
  const slice = replayLongBars.slice(0, len);
  const inc = evaluateVelaSnrSndWalkForward({
    bars: slice,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: replayAnchorMs,
    settings: DEFAULT_VELA_SNR_SND_SETTINGS,
    dismissedIds: new Set(),
    cache: jumpCache,
  });
  jumpCache = inc.nextCache ?? null;
  const full = evaluateVelaSnrSndWalkForward({
    bars: slice,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: replayAnchorMs,
    settings: DEFAULT_VELA_SNR_SND_SETTINGS,
    dismissedIds: new Set(),
  });
  assertSnrIdentical(inc, full, `multi-bar jump len=${len}`);
}

// 7. Rewind, backfill, forming-bar mutation, settings & cross-pair change invalidate safely
{
  const s1 = replayLongBars.slice(0, 4850);
  const base = evaluateVelaSnrSndWalkForward({
    bars: s1,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: replayAnchorMs,
    settings: DEFAULT_VELA_SNR_SND_SETTINGS,
    dismissedIds: new Set(),
  });

  // Rewind
  const rewound = replayLongBars.slice(0, 4300);
  const incRew = evaluateVelaSnrSndWalkForward({
    bars: rewound,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: rewound[4100].time,
    settings: DEFAULT_VELA_SNR_SND_SETTINGS,
    dismissedIds: new Set(),
    cache: base.nextCache,
  });
  const fullRew = evaluateVelaSnrSndWalkForward({
    bars: rewound,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: rewound[4100].time,
    settings: DEFAULT_VELA_SNR_SND_SETTINGS,
    dismissedIds: new Set(),
  });
  assertSnrIdentical(incRew, fullRew, 'rewind 4850->4300');

  // Forming-bar mutation
  const mutated = s1.map((b, idx) =>
    idx === s1.length - 1 ? { ...b, high: b.high + 7.5, low: b.low - 7.5, close: b.close + 3.2 } : b
  );
  const incMut = evaluateVelaSnrSndWalkForward({
    bars: mutated,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: replayAnchorMs,
    settings: DEFAULT_VELA_SNR_SND_SETTINGS,
    dismissedIds: new Set(),
    cache: base.nextCache,
  });
  const fullMut = evaluateVelaSnrSndWalkForward({
    bars: mutated,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: replayAnchorMs,
    settings: DEFAULT_VELA_SNR_SND_SETTINGS,
    dismissedIds: new Set(),
  });
  assertSnrIdentical(incMut, fullMut, 'forming-bar mutation');

  // Settings change + non-USDJPY pair change
  const altSettings: VelaSnrSndSettings = {
    ...DEFAULT_VELA_SNR_SND_SETTINGS,
    defaultTarget: 'TP1',
    autoBreakeven: false,
    replayWrMode: 'CUMULATIVE',
  };
  const incAlt = evaluateVelaSnrSndWalkForward({
    bars: s1,
    ticker: 'USDJPY',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: replayAnchorMs,
    settings: altSettings,
    dismissedIds: new Set(),
    cache: base.nextCache,
  });
  const fullAlt = evaluateVelaSnrSndWalkForward({
    bars: s1,
    ticker: 'USDJPY',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: replayAnchorMs,
    settings: altSettings,
    dismissedIds: new Set(),
  });
  assertSnrIdentical(incAlt, fullAlt, 'settings & ticker invalidation');
}

// 8. Crossing 5000 -> 6200 bars keeps Replay window anchored, preserves earlier profits/signals, and stays <5ms/step
{
  const cumSettings: VelaSnrSndSettings = {
    ...DEFAULT_VELA_SNR_SND_SETTINGS,
    replayWrMode: 'CUMULATIVE',
  };
  const sessSettings: VelaSnrSndSettings = {
    ...DEFAULT_VELA_SNR_SND_SETTINGS,
    replayWrMode: 'SESSION_RESET',
  };
  let cache6200: VelaSnrWalkForwardCache | null = null;
  let anchoredStartMs: number | null = null;
  let earlySignalIds: string[] = [];
  const denseMs: number[] = [];

  const lens: number[] = [];
  for (let l = 4900; l < 6000; l += 17) lens.push(l);
  for (let l = 6000; l <= 6200; l += 1) lens.push(l);

  for (const len of lens) {
    const t0 = performance.now();
    const inc = evaluateVelaSnrSndWalkForward({
      bars: replayLongBars.slice(0, len),
      ticker: 'XAUUSD',
      timeframe: '5',
      isReplay: true,
      replayAnchorTimeMs: replayAnchorMs,
      settings: cumSettings,
      dismissedIds: new Set(),
      cache: cache6200,
    });
    const dt = performance.now() - t0;
    if (len > 6000) denseMs.push(dt);
    cache6200 = inc.nextCache ?? null;

    if (anchoredStartMs === null) anchoredStartMs = inc.evaluatedStartTimeMs;
    else {
      assert.equal(
        inc.evaluatedStartTimeMs,
        anchoredStartMs,
        `SNR evaluatedStartTimeMs shifted past 5000 bars at len=${len}`
      );
    }

    if (len >= 4980 && earlySignalIds.length === 0) {
      earlySignalIds = inc.snapshot.signals.map((s) => s.id);
    }
    if (len === 5100 || len === 6200) {
      const full = evaluateVelaSnrSndWalkForward({
        bars: replayLongBars.slice(0, len),
        ticker: 'XAUUSD',
        timeframe: '5',
        isReplay: true,
        replayAnchorTimeMs: replayAnchorMs,
        settings: cumSettings,
        dismissedIds: new Set(),
      });
      assertSnrIdentical(inc, full, `>5000 replay CUMULATIVE len=${len}`);
    }
  }

  const finalCum = evaluateVelaSnrSndWalkForward({
    bars: replayLongBars.slice(0, 6200),
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: replayAnchorMs,
    settings: cumSettings,
    dismissedIds: new Set(),
    cache: cache6200,
  });
  assert.ok(earlySignalIds.length > 0, 'Expected early SNR signals before bar 5000');
  const finalCumIds = new Set(finalCum.snapshot.signals.map((s) => s.id));
  for (const id of earlySignalIds.slice(0, 10)) {
    assert.ok(finalCumIds.has(id), `Early SNR signal ${id} was lost after 5000 bars`);
  }

  // SESSION_RESET parity at 6200 bars
  let sessCache: VelaSnrWalkForwardCache | null = null;
  let finalSess: VelaSnrWalkForwardEvaluation | null = null;
  for (let l = 4900; l <= 6200; l += 65) {
    finalSess = evaluateVelaSnrSndWalkForward({
      bars: replayLongBars.slice(0, l),
      ticker: 'XAUUSD',
      timeframe: '5',
      isReplay: true,
      replayAnchorTimeMs: replayAnchorMs,
      settings: sessSettings,
      dismissedIds: new Set(),
      cache: sessCache,
    });
    sessCache = finalSess.nextCache ?? null;
  }
  const fullSess6200 = evaluateVelaSnrSndWalkForward({
    bars: replayLongBars.slice(0, 6200),
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: replayAnchorMs,
    settings: sessSettings,
    dismissedIds: new Set(),
  });
  assert.ok(finalSess);
  assertSnrIdentical(finalSess, fullSess6200, '>5000 replay SESSION_RESET len=6200');

  const avgDense = denseMs.reduce((a, b) => a + b, 0) / denseMs.length;
  assert.ok(
    avgDense < 5.0,
    `Expected <5ms avg incremental SNR step past 6000 bars, got ${avgDense.toFixed(2)}ms`
  );
  console.log(
    `ALL SNR/SND TESTS PASSED | longBars=${longBars.length} signals=${longEval.snapshot.signals.length} WR=${longEval.snapshot.stats.all.winRatePct ?? '-'}% NetR=${longEval.snapshot.stats.all.netR} zones=${longEval.activeZones.length} | replayIncCold=${coldSnrMs.toFixed(1)}ms avgInc=${avgSnrIncMs.toFixed(2)}ms avg6000+=${avgDense.toFixed(2)}ms`
  );
}
