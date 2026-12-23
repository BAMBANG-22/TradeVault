/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Unit tests for:
 * 1. Timeframe-aware offline archive adequacy & delta-fetch threshold rules (`velaTradeVaultProvider`)
 * 2. Shared cloud market archive packing, validation, gzip round-trip & download decisions (`velaSharedMarketArchive`)
 */

import assert from 'node:assert/strict';
import type { OHLCV } from '@luxalgo/vela';
import {
  canUseDeltaFetchForArchive,
  hasAdequateArchiveForTimeframe,
} from '../src/utils/velaTradeVaultProvider';
import {
  buildSharedArchiveStoragePath,
  gunzipJson,
  gzipJsonBytes,
  isValidSharedArchiveParams,
  packBarsForSharedArchive,
  shouldDownloadSharedArchive,
  supportsGzipStreams,
  unpackSharedArchivePayload,
  type SharedArchiveMeta,
  type SharedArchivePayload,
} from '../src/utils/velaSharedMarketArchive';

const HOUR_MS = 3600_000;
const DAY_MS = 24 * HOUR_MS;

function makeSeries(count: number, stepMs: number, endMs: number, basePrice = 3000): OHLCV[] {
  const out: OHLCV[] = [];
  const startMs = endMs - (count - 1) * stepMs;
  for (let i = 0; i < count; i++) {
    const t = startMs + i * stepMs;
    const o = basePrice + (i % 7) * 0.5;
    out.push({
      time: t,
      open: o,
      high: o + 1.2,
      low: o - 0.8,
      close: o + 0.4,
      volume: 100 + i,
    });
  }
  return out;
}

async function runTests() {
  const nowMs = Date.UTC(2026, 11, 23, 12, 0, 0); // Wed 2026-12-23 12:00 UTC

  // 1. Timeframe-aware adequacy (weekday & 24x7)
  const d1Weekday = makeSeries(130, DAY_MS, nowMs);
  assert.equal(hasAdequateArchiveForTimeframe(d1Weekday, '1D', false), true, '1D 130 bars should be adequate');
  assert.equal(hasAdequateArchiveForTimeframe(d1Weekday.slice(-10), '1D', false), false, '1D 10 bars too sparse');

  const h4Weekday = makeSeries(780, 4 * HOUR_MS, nowMs);
  assert.equal(hasAdequateArchiveForTimeframe(h4Weekday, '240', false), true, '4h 780 bars should be adequate');
  assert.equal(hasAdequateArchiveForTimeframe(h4Weekday.slice(-40), '240', false), false, '4h 40 bars too sparse');

  const h1Weekday = makeSeries(320, HOUR_MS, nowMs);
  // 320 * 1h = 13.3 days < 17.5 days -> false; 450 * 1h = 18.75 days -> true
  assert.equal(hasAdequateArchiveForTimeframe(h1Weekday, '60', false), false, '1h 13d span should fail 17.5d minimum');
  assert.equal(hasAdequateArchiveForTimeframe(makeSeries(450, HOUR_MS, nowMs), '60', false), true, '1h 450 bars should pass');

  const m15Weekday = makeSeries(1200, 15 * 60_000, nowMs);
  // 1200 * 15m = 12.5 days -> false; 1800 * 15m = 18.75 days -> true
  assert.equal(hasAdequateArchiveForTimeframe(m15Weekday, '15', false), false, '15m 12.5d span too short');
  assert.equal(hasAdequateArchiveForTimeframe(makeSeries(1800, 15 * 60_000, nowMs), '15', false), true, '15m 1800 bars should pass');

  const m30Crypto = makeSeries(900, 30 * 60_000, nowMs);
  assert.equal(hasAdequateArchiveForTimeframe(m30Crypto, '30', true), true, '30m 900 bars crypto should pass');

  const w1Weekday = makeSeries(12, 7 * DAY_MS, nowMs);
  assert.equal(hasAdequateArchiveForTimeframe(w1Weekday, '1W', false), true, '1W 12 bars should pass');

  // 2. Delta-fetch gap safety rules
  const d1Stale10d = makeSeries(130, DAY_MS, nowMs - 10 * DAY_MS);
  assert.equal(
    canUseDeltaFetchForArchive(d1Stale10d, '1D', false, nowMs, 1500),
    true,
    '1D with 10d gap must use delta fetch'
  );

  const h4Stale10d = makeSeries(780, 4 * HOUR_MS, nowMs - 10 * DAY_MS);
  assert.equal(
    canUseDeltaFetchForArchive(h4Stale10d, '240', false, nowMs, 1500),
    true,
    '4h with 10d gap (60 bars) must use delta fetch'
  );

  const m5Stale4d = makeSeries(5200, 5 * 60_000, nowMs - 4 * DAY_MS); // 1152 missing bars
  assert.equal(
    canUseDeltaFetchForArchive(m5Stale4d, '5', false, nowMs, 1500),
    true,
    '5m 4-day gap (1152 bars) fits TwelveData 1500 delta cap'
  );
  assert.equal(
    canUseDeltaFetchForArchive(m5Stale4d, '5', false, nowMs, 1000),
    false,
    '5m 4-day gap (1152 bars) exceeds Binance 1000 single-call cap -> full re-sync avoids hole'
  );

  const m5Stale10d = makeSeries(5200, 5 * 60_000, nowMs - 10 * DAY_MS); // 2880 missing bars
  assert.equal(
    canUseDeltaFetchForArchive(m5Stale10d, '5', false, nowMs, 1500),
    false,
    '5m 10-day gap must NOT silently delta-fetch with a hole'
  );

  const m5Sparse = makeSeries(200, 5 * 60_000, nowMs);
  assert.equal(
    canUseDeltaFetchForArchive(m5Sparse, '5', false, nowMs, 1500),
    false,
    'Sparse 5m archive must hydrate full history first'
  );

  // 3. Shared archive validation & path construction
  assert.equal(isValidSharedArchiveParams('binance', 'BTCUSD', '5'), true);
  assert.equal(isValidSharedArchiveParams('twelvedata', 'OANDA:XAUUSD', '1D'), true);
  assert.equal(isValidSharedArchiveParams('invalid', 'BTCUSD', '5'), false);
  assert.equal(isValidSharedArchiveParams('binance', 'BTCUSD', '2h'), false);
  assert.equal(
    buildSharedArchiveStoragePath('twelvedata', 'OANDA:XAUUSD', '5m'),
    'twelvedata/XAUUSD/5.json.gz'
  );
  assert.equal(
    buildSharedArchiveStoragePath('binance', 'XAU/../../etc', '5'),
    'binance/XAUETC/5.json.gz'
  );
  assert.equal(buildSharedArchiveStoragePath('binance', 'A', '5'), null);

  // 4. Pack / unpack sanitization
  const sampleBars = makeSeries(20, 5 * 60_000, nowMs);
  const packed = packBarsForSharedArchive(sampleBars, 'twelvedata', 'XAUUSD', '5', nowMs);
  assert.equal(packed.bars.length, 20);
  const polluted: SharedArchivePayload = {
    ...packed,
    bars: [
      ...packed.bars,
      [nowMs + 5 * 60_000, 3000, 2990, 3010, 3000], // invalid high < low
      [NaN, 1, 2, 0.5, 1.5], // invalid NaN time
    ],
  };
  const unpacked = unpackSharedArchivePayload(polluted);
  assert.equal(unpacked.length, 20, 'Corrupt rows must be stripped on unpack');
  assert.deepEqual(unpacked[0], sampleBars[0]);

  // 5. Gzip round-trip (Node 22 / Deno / modern WebView)
  assert.equal(supportsGzipStreams(), true, 'Environment should support Web CompressionStream');
  const bigBars = makeSeries(600, 5 * 60_000, nowMs);
  const bigPayload = packBarsForSharedArchive(bigBars, 'binance', 'BTCUSD', '5', nowMs);
  const rawJsonLen = new TextEncoder().encode(JSON.stringify(bigPayload)).byteLength;
  const gzipped = await gzipJsonBytes(bigPayload);
  assert.ok(gzipped.byteLength < rawJsonLen * 0.45, `Expected strong gzip ratio (${gzipped.byteLength} vs ${rawJsonLen})`);
  const roundTripped = await gunzipJson<SharedArchivePayload>(gzipped);
  assert.ok(roundTripped !== null, 'gunzipJson must decode gzipped payload');
  assert.equal(unpackSharedArchivePayload(roundTripped).length, 600);

  // 6. Pure download decision rules
  const baseMeta: SharedArchiveMeta = {
    archiveKey: 'BINANCE|BTCUSD|5',
    feed: 'binance',
    ticker: 'BTCUSD',
    timeframe: '5',
    storagePath: 'binance/BTCUSD/5.json.gz',
    publicUrl: 'https://example.supabase.co/storage/v1/object/public/market-archives/binance/BTCUSD/5.json.gz',
    firstBarTime: nowMs - 60 * DAY_MS,
    lastBarTime: nowMs,
    barCount: 5000,
    sizeBytes: 90_000,
    updatedAt: new Date(nowMs).toISOString(),
  };
  assert.deepEqual(
    shouldDownloadSharedArchive({ localBars: [], cloudMeta: baseMeta, timeframe: '5' }),
    { shouldDownload: true, reason: 'local-empty' }
  );
  assert.deepEqual(
    shouldDownloadSharedArchive({
      localBars: makeSeries(200, 5 * 60_000, nowMs),
      cloudMeta: baseMeta,
      timeframe: '5',
    }),
    { shouldDownload: true, reason: 'cloud-deeper-history' }
  );
  assert.deepEqual(
    shouldDownloadSharedArchive({
      localBars: makeSeries(4800, 5 * 60_000, nowMs),
      cloudMeta: { ...baseMeta, firstBarTime: nowMs - 4800 * 5 * 60_000 },
      timeframe: '5',
    }),
    { shouldDownload: true, reason: 'cloud-more-bars' }
  );
  assert.deepEqual(
    shouldDownloadSharedArchive({
      localBars: makeSeries(5000, 5 * 60_000, nowMs - 15 * 60_000),
      cloudMeta: { ...baseMeta, firstBarTime: nowMs - 5000 * 5 * 60_000 },
      timeframe: '5',
    }),
    { shouldDownload: true, reason: 'cloud-newer-tail' }
  );
  assert.deepEqual(
    shouldDownloadSharedArchive({
      localBars: makeSeries(5000, 5 * 60_000, nowMs),
      cloudMeta: { ...baseMeta, firstBarTime: nowMs - 5000 * 5 * 60_000 },
      timeframe: '5',
    }),
    { shouldDownload: false, reason: 'local-up-to-date' }
  );
  assert.deepEqual(
    shouldDownloadSharedArchive({
      localBars: [],
      cloudMeta: { ...baseMeta, publicUrl: 'http://insecure.example/x.json.gz' },
      timeframe: '5',
    }),
    { shouldDownload: false, reason: 'invalid-url' }
  );

  console.log('PASS: All delta-fetch threshold & shared market archive unit tests passed.');
}

runTests().catch((err) => {
  console.error('FAIL:', err);
  process.exit(1);
});
