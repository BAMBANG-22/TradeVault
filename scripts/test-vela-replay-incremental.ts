import assert from 'node:assert/strict';
import { performance } from 'node:perf_hooks';
import type { OHLCV } from '@luxalgo/vela';
import {
  DEFAULT_VELA_SMC_SNR_SETTINGS,
  evaluateVelaSmcSnrWalkForward,
  type VelaSmcSnrSettings,
  type VelaWalkForwardCache,
  type VelaWalkForwardEvaluation,
} from '../src/utils/velaSmcSnrIndicator';

function makeRealisticBars(count: number, seedInit = 42, startTimeMs?: number): OHLCV[] {
  const bars: OHLCV[] = [];
  let price = 2650;
  let seed = seedInit >>> 0;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const baseTime =
    startTimeMs ?? Math.floor(Date.UTC(2026, 5, 1, 0, 0, 0) / 300_000) * 300_000;

  for (let i = 0; i < count; i++) {
    const wave = Math.sin(i / 140) * 0.65 + Math.cos(i / 43) * 0.35;
    const move = (rand() - 0.5) * 4.2 + wave;
    const open = Number(price.toFixed(2));
    const close = Number((price + move).toFixed(2));
    const high = Number((Math.max(open, close) + rand() * 2.1).toFixed(2));
    const low = Number((Math.min(open, close) - rand() * 2.1).toFixed(2));
    price = close;
    bars.push({
      time: baseTime + i * 300_000,
      open,
      high,
      low,
      close,
      volume: 100 + Math.floor(rand() * 200),
    });
  }
  return bars;
}

function normalizeEvaluationForDiff(ev: VelaWalkForwardEvaluation) {
  return {
    snapshot: {
      ...ev.snapshot,
      updatedAt: 0,
    },
    activeSmcZones: ev.activeSmcZones,
    activeSnrZones: ev.activeSnrZones,
    structureLine: ev.structureLine,
    structureBreakLines: ev.structureBreakLines,
    evaluatedStartTimeMs: ev.evaluatedStartTimeMs,
    evaluatedEndTimeMs: ev.evaluatedEndTimeMs,
  };
}

function assertEvaluationsIdentical(
  inc: VelaWalkForwardEvaluation,
  full: VelaWalkForwardEvaluation,
  label: string
): void {
  assert.deepEqual(
    normalizeEvaluationForDiff(inc),
    normalizeEvaluationForDiff(full),
    `Mismatch between incremental and full scan at: ${label}`
  );
}

let passed = 0;
function runTest(name: string, fn: () => void): void {
  fn();
  passed += 1;
  console.log(`PASS: ${name}`);
}

const allBars = makeRealisticBars(6500, 1337);
const anchorIdx = 4600;
const anchorTimeMs = allBars[anchorIdx].time;

runTest('1. 250 consecutive forward Replay steps match full scan bit-for-bit', () => {
  let cache: VelaWalkForwardCache | null = null;
  const startLen = 4700;
  const stepCount = 250;

  let coldMs = 0;
  const incTimes: number[] = [];

  for (let i = 0; i <= stepCount; i++) {
    const slice = allBars.slice(0, startLen + i);
    const t0 = performance.now();
    const inc = evaluateVelaSmcSnrWalkForward({
      bars: slice,
      ticker: 'XAUUSD',
      timeframe: '5',
      isReplay: true,
      replayAnchorTimeMs: anchorTimeMs,
      settings: DEFAULT_VELA_SMC_SNR_SETTINGS,
      dismissedIds: new Set(),
      cache,
    });
    const dt = performance.now() - t0;
    if (i === 0) coldMs = dt;
    else incTimes.push(dt);
    cache = inc.nextCache ?? null;

    // Verify full parity every step across first 40 steps, then every 5 steps, and on the last step
    if (i < 40 || i % 5 === 0 || i === stepCount) {
      const full = evaluateVelaSmcSnrWalkForward({
        bars: slice,
        ticker: 'XAUUSD',
        timeframe: '5',
        isReplay: true,
        replayAnchorTimeMs: anchorTimeMs,
        settings: DEFAULT_VELA_SMC_SNR_SETTINGS,
        dismissedIds: new Set(),
      });
      assertEvaluationsIdentical(inc, full, `step ${i} (len=${slice.length})`);
    }
  }

  const avgIncMs = incTimes.reduce((a, b) => a + b, 0) / incTimes.length;
  const maxIncMs = Math.max(...incTimes);
  console.log(
    `   Timing (4700->4950 bars): cold=${coldMs.toFixed(1)}ms, avgInc=${avgIncMs.toFixed(1)}ms, maxInc=${maxIncMs.toFixed(1)}ms, speedup=${(coldMs / Math.max(0.1, avgIncMs)).toFixed(1)}x`
  );
  assert.ok(
    avgIncMs < coldMs * 0.25,
    `Expected >=4x speedup on average incremental step (cold=${coldMs.toFixed(1)}ms, avgInc=${avgIncMs.toFixed(1)}ms)`
  );
});

runTest('2. Multi-bar jumps (coalesced 32x Replay frames) match full scan bit-for-bit', () => {
  let cache: VelaWalkForwardCache | null = null;
  for (let len = 4650; len <= 4950; len += 9) {
    const slice = allBars.slice(0, len);
    const inc = evaluateVelaSmcSnrWalkForward({
      bars: slice,
      ticker: 'XAUUSD',
      timeframe: '5',
      isReplay: true,
      replayAnchorTimeMs: anchorTimeMs,
      settings: DEFAULT_VELA_SMC_SNR_SETTINGS,
      dismissedIds: new Set(),
      cache,
    });
    cache = inc.nextCache ?? null;

    const full = evaluateVelaSmcSnrWalkForward({
      bars: slice,
      ticker: 'XAUUSD',
      timeframe: '5',
      isReplay: true,
      replayAnchorTimeMs: anchorTimeMs,
      settings: DEFAULT_VELA_SMC_SNR_SETTINGS,
      dismissedIds: new Set(),
    });
    assertEvaluationsIdentical(inc, full, `jump len=${len}`);
  }
});

runTest('3. Rewind/seek, left backfill, and forming-bar mutation invalidate safely', () => {
  const s1 = allBars.slice(0, 4800);
  const first = evaluateVelaSmcSnrWalkForward({
    bars: s1,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: anchorTimeMs,
    settings: DEFAULT_VELA_SMC_SNR_SETTINGS,
    dismissedIds: new Set(),
  });
  assert.ok(first.nextCache, 'Expected nextCache to be populated');

  // Rewind to earlier bar count
  const rewound = allBars.slice(0, 4300);
  const incRewind = evaluateVelaSmcSnrWalkForward({
    bars: rewound,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: rewound[4000].time,
    settings: DEFAULT_VELA_SMC_SNR_SETTINGS,
    dismissedIds: new Set(),
    cache: first.nextCache,
  });
  const fullRewind = evaluateVelaSmcSnrWalkForward({
    bars: rewound,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: rewound[4000].time,
    settings: DEFAULT_VELA_SMC_SNR_SETTINGS,
    dismissedIds: new Set(),
  });
  assertEvaluationsIdentical(incRewind, fullRewind, 'rewind 4800->4300');

  // Left backfill (prepend older bars)
  const backfilled = [
    ...makeRealisticBars(120, 999, s1[0].time - 120 * 300_000),
    ...s1,
  ];
  const incBackfill = evaluateVelaSmcSnrWalkForward({
    bars: backfilled,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: anchorTimeMs,
    settings: DEFAULT_VELA_SMC_SNR_SETTINGS,
    dismissedIds: new Set(),
    cache: first.nextCache,
  });
  const fullBackfill = evaluateVelaSmcSnrWalkForward({
    bars: backfilled,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: anchorTimeMs,
    settings: DEFAULT_VELA_SMC_SNR_SETTINGS,
    dismissedIds: new Set(),
  });
  assertEvaluationsIdentical(incBackfill, fullBackfill, 'left backfill');

  // Forming-bar mutation in place (tick replay)
  const mutated = s1.map((b, idx) =>
    idx === s1.length - 1
      ? { ...b, high: b.high + 8.5, low: b.low - 6.2, close: b.close + 4.1 }
      : b
  );
  const incMut = evaluateVelaSmcSnrWalkForward({
    bars: mutated,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: anchorTimeMs,
    settings: DEFAULT_VELA_SMC_SNR_SETTINGS,
    dismissedIds: new Set(),
    cache: first.nextCache,
  });
  const fullMut = evaluateVelaSmcSnrWalkForward({
    bars: mutated,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: anchorTimeMs,
    settings: DEFAULT_VELA_SMC_SNR_SETTINGS,
    dismissedIds: new Set(),
  });
  assertEvaluationsIdentical(incMut, fullMut, 'forming-bar in-place mutation');
});

runTest('4. Engine setting changes & UTC day boundary shift match full scan bit-for-bit', () => {
  const s1 = allBars.slice(0, 4950);
  const base = evaluateVelaSmcSnrWalkForward({
    bars: s1,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: anchorTimeMs,
    settings: DEFAULT_VELA_SMC_SNR_SETTINGS,
    dismissedIds: new Set(),
  });

  const altSettings: VelaSmcSnrSettings = {
    ...DEFAULT_VELA_SMC_SNR_SETTINGS,
    maxSlPips: 50,
    filterDeadSession: !DEFAULT_VELA_SMC_SNR_SETTINGS.filterDeadSession,
    defaultTarget: 'TP1',
    autoBreakevenAt1R: false,
    showTierHighRisk: false,
  };
  const incAlt = evaluateVelaSmcSnrWalkForward({
    bars: s1,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: anchorTimeMs,
    settings: altSettings,
    dismissedIds: new Set(),
    cache: base.nextCache,
  });
  const fullAlt = evaluateVelaSmcSnrWalkForward({
    bars: s1,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: anchorTimeMs,
    settings: altSettings,
    dismissedIds: new Set(),
  });
  assertEvaluationsIdentical(incAlt, fullAlt, 'settings change');

  // Cross >5000 bars so UTC day-snapped offsetIndex shifts forward
  const shifted = allBars.slice(0, 5550);
  const incShift = evaluateVelaSmcSnrWalkForward({
    bars: shifted,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: anchorTimeMs,
    settings: DEFAULT_VELA_SMC_SNR_SETTINGS,
    dismissedIds: new Set(),
    cache: base.nextCache,
  });
  const fullShift = evaluateVelaSmcSnrWalkForward({
    bars: shifted,
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: anchorTimeMs,
    settings: DEFAULT_VELA_SMC_SNR_SETTINGS,
    dismissedIds: new Set(),
  });
  assertEvaluationsIdentical(incShift, fullShift, 'offsetIndex UTC day shift');
});

runTest('5. Live mode reuses closed M15 context cache with identical output', () => {
  let cache: VelaWalkForwardCache | null = null;
  for (let len = 4900; len <= 4915; len++) {
    const slice = allBars.slice(0, len);
    const inc = evaluateVelaSmcSnrWalkForward({
      bars: slice,
      ticker: 'XAUUSD',
      timeframe: '5',
      isReplay: false,
      replayAnchorTimeMs: null,
      settings: DEFAULT_VELA_SMC_SNR_SETTINGS,
      dismissedIds: new Set(),
      cache,
    });
    cache = inc.nextCache ?? null;

    const full = evaluateVelaSmcSnrWalkForward({
      bars: slice,
      ticker: 'XAUUSD',
      timeframe: '5',
      isReplay: false,
      replayAnchorTimeMs: null,
      settings: DEFAULT_VELA_SMC_SNR_SETTINGS,
      dismissedIds: new Set(),
    });
    assertEvaluationsIdentical(inc, full, `live mode len=${len}`);
  }
});

runTest('6. Replay handles PENDING/RUNNING/EXPIRED/INVALIDATED tail transitions cleanly across multiple seeds', () => {
  for (const seed of [7, 23, 101, 555]) {
    const bars = makeRealisticBars(2200, seed);
    let cache: VelaWalkForwardCache | null = null;
    for (let len = 1800; len <= 2000; len++) {
      const slice = bars.slice(0, len);
      const inc = evaluateVelaSmcSnrWalkForward({
        bars: slice,
        ticker: 'XAUUSD',
        timeframe: '5',
        isReplay: true,
        replayAnchorTimeMs: bars[1750].time,
        settings: DEFAULT_VELA_SMC_SNR_SETTINGS,
        dismissedIds: new Set(),
        cache,
      });
      cache = inc.nextCache ?? null;
      if (len % 3 === 0 || len === 2000) {
        const full = evaluateVelaSmcSnrWalkForward({
          bars: slice,
          ticker: 'XAUUSD',
          timeframe: '5',
          isReplay: true,
          replayAnchorTimeMs: bars[1750].time,
          settings: DEFAULT_VELA_SMC_SNR_SETTINGS,
          dismissedIds: new Set(),
        });
        assertEvaluationsIdentical(inc, full, `seed=${seed} len=${len}`);
      }
    }
  }
});

runTest('7. Replay crossing 5000->6200 bars keeps window anchored, preserves earlier profits/signals, and runs <5ms/step', () => {
  const anchorAt = allBars[4850].time;
  const cumSettings: VelaSmcSnrSettings = {
    ...DEFAULT_VELA_SMC_SNR_SETTINGS,
    replayWrMode: 'CUMULATIVE',
  };
  const sessionSettings: VelaSmcSnrSettings = {
    ...DEFAULT_VELA_SMC_SNR_SETTINGS,
    replayWrMode: 'SESSION_RESET',
  };

  let cumCache: VelaWalkForwardCache | null = null;
  let initialStartTimeMs: number | null = null;
  let earlySignalsSnapshot: Array<{ id: string; createdTimeMs: number }> = [];
  const denseTimesMs: number[] = [];

  // Advance from 4900 -> 5999 in steps of 13, then 6000 -> 6200 bar-by-bar
  const lengths: number[] = [];
  for (let len = 4900; len < 6000; len += 13) lengths.push(len);
  for (let len = 6000; len <= 6200; len += 1) lengths.push(len);

  for (const len of lengths) {
    const slice = allBars.slice(0, len);
    const t0 = performance.now();
    const inc = evaluateVelaSmcSnrWalkForward({
      bars: slice,
      ticker: 'XAUUSD',
      timeframe: '5',
      isReplay: true,
      replayAnchorTimeMs: anchorAt,
      settings: cumSettings,
      dismissedIds: new Set(),
      cache: cumCache,
    });
    const dt = performance.now() - t0;
    if (len > 6000) denseTimesMs.push(dt);
    cumCache = inc.nextCache ?? null;

    if (initialStartTimeMs === null) {
      initialStartTimeMs = inc.evaluatedStartTimeMs;
    } else {
      assert.equal(
        inc.evaluatedStartTimeMs,
        initialStartTimeMs,
        `evaluatedStartTimeMs shifted past 5000 bars at len=${len}`
      );
    }

    if (len === 4980 || (earlySignalsSnapshot.length === 0 && len >= 4980)) {
      earlySignalsSnapshot = inc.snapshot.signals.map((s) => ({
        id: s.id,
        createdTimeMs: s.createdTimeMs,
      }));
    }

    if (len === 5050 || len === 5500 || len === 6200) {
      const full = evaluateVelaSmcSnrWalkForward({
        bars: slice,
        ticker: 'XAUUSD',
        timeframe: '5',
        isReplay: true,
        replayAnchorTimeMs: anchorAt,
        settings: cumSettings,
        dismissedIds: new Set(),
      });
      assertEvaluationsIdentical(inc, full, `>5000 replay CUMULATIVE len=${len}`);
    }
  }

  // Verify earlier historical signals from before bar 5000 are preserved (not wiped) at len=6200
  const finalCum = evaluateVelaSmcSnrWalkForward({
    bars: allBars.slice(0, 6200),
    ticker: 'XAUUSD',
    timeframe: '5',
    isReplay: true,
    replayAnchorTimeMs: anchorAt,
    settings: cumSettings,
    dismissedIds: new Set(),
    cache: cumCache,
  });
  assert.ok(earlySignalsSnapshot.length > 0, 'Expected early signals prior to bar 5000');
  const finalIds = new Set(finalCum.snapshot.signals.map((s) => s.id));
  for (const early of earlySignalsSnapshot.slice(0, 10)) {
    assert.ok(finalIds.has(early.id), `Early SMC signal ${early.id} lost after crossing 5000 bars`);
  }

  // Verify SESSION_RESET across 4900 -> 6200 matches full scan and never drops post-anchor signals
  let sessCache: VelaWalkForwardCache | null = null;
  let earlySessionSignals: string[] = [];
  for (let len = 4900; len <= 6200; len += 50) {
    const sessEv = evaluateVelaSmcSnrWalkForward({
      bars: allBars.slice(0, len),
      ticker: 'XAUUSD',
      timeframe: '5',
      isReplay: true,
      replayAnchorTimeMs: anchorAt,
      settings: sessionSettings,
      dismissedIds: new Set(),
      cache: sessCache,
    });
    sessCache = sessEv.nextCache ?? null;
    assert.equal(sessEv.evaluatedStartTimeMs, initialStartTimeMs, 'SESSION_RESET window shifted');
    if (len === 5000) {
      earlySessionSignals = sessEv.snapshot.signals.map((s) => s.id);
    }
    if (len === 6200) {
      const fullSess = evaluateVelaSmcSnrWalkForward({
        bars: allBars.slice(0, len),
        ticker: 'XAUUSD',
        timeframe: '5',
        isReplay: true,
        replayAnchorTimeMs: anchorAt,
        settings: sessionSettings,
        dismissedIds: new Set(),
      });
      assertEvaluationsIdentical(sessEv, fullSess, '>5000 replay SESSION_RESET len=6200');
      const finalSessIds = new Set(sessEv.snapshot.signals.map((s) => s.id));
      for (const id of earlySessionSignals) {
        assert.ok(finalSessIds.has(id), `Post-anchor SESSION_RESET signal ${id} dropped at len=6200`);
      }
    }
  }

  const avgDenseMs = denseTimesMs.reduce((a, b) => a + b, 0) / denseTimesMs.length;
  console.log(
    `   Timing (6000->6200 bars): avgInc=${avgDenseMs.toFixed(2)}ms, preservedEarly=${earlySignalsSnapshot.length}, finalSignals=${finalCum.snapshot.signals.length}`
  );
  assert.ok(
    avgDenseMs < 5.0,
    `Expected <5ms avg per incremental Replay step at 6000+ bars, got ${avgDenseMs.toFixed(2)}ms`
  );
});

console.log(`\nALL ${passed} TESTS PASSED`);
