import assert from 'node:assert/strict';
import {
  calcUsdProfitForLot,
  type VelaSmcSnrSnapshot,
  type VelaTrackedSignal,
} from '../src/utils/velaSmcSnrIndicator';
import type { VelaSnrSignal, VelaSnrSndSnapshot } from '../src/utils/velaSnrSndIndicator';
import {
  DEFAULT_VELA_CAPITAL_CONFIG,
  estimateAutoLotForSl,
  extractSmcTradeInputs,
  extractSnrTradeInputs,
  formatEquityUsd,
  normalizeVelaCapitalConfig,
  simulateVelaCapital,
  type CapitalSimTradeInput,
} from '../src/utils/velaCapitalSimulation';

function makeTrade(overrides: Partial<CapitalSimTradeInput> & { id: string }): CapitalSimTradeInput {
  return {
    source: 'SMC',
    status: 'WIN',
    createdTimeMs: 1_700_000_000_000,
    filledTimeMs: 1_700_000_060_000,
    closedTimeMs: 1_700_000_300_000,
    slPips: 50,
    rMultiple: 2,
    profitUsdPerLot: 1000,
    pipValuePerStdLotUsd: 10,
    fixedLotSize: 0.1,
    ...overrides,
  };
}

// 1. Dynamic Auto Lot Sizing Math ("Lot Sesuai Modal")
{
  // $1000 equity, 1% risk ($10 budget), 50 pips SL, $10/pip => $500 SL risk per 1.00 lot => 0.02 lot
  const lotGold = estimateAutoLotForSl({
    equityUsd: 1000,
    riskPercentPerTrade: 1,
    slPips: 50,
    pipValuePerStdLotUsd: 10,
  });
  assert.equal(lotGold, 0.02);

  // $2500 equity, 2% risk ($50 budget), 30 pips SL, $6.45/pip (USDJPY approx) => 50 / 193.5 = 0.258 => floored to 0.25
  const lotJpy = estimateAutoLotForSl({
    equityUsd: 2500,
    riskPercentPerTrade: 2,
    slPips: 30,
    pipValuePerStdLotUsd: 6.45,
  });
  assert.equal(lotJpy, 0.25);

  // Small capital ($100), 1% ($1 budget), 50 pips SL => raw 0.002 => floored and clamped to broker min 0.01 lot
  const lotSmall = estimateAutoLotForSl({
    equityUsd: 100,
    riskPercentPerTrade: 1,
    slPips: 50,
    pipValuePerStdLotUsd: 10,
  });
  assert.equal(lotSmall, 0.01);

  // Huge capital ($10,000,000), 25% ($2,500,000 budget), 5 pips SL, $10/pip => clamped at max 100 lots
  const lotMax = estimateAutoLotForSl({
    equityUsd: 10_000_000,
    riskPercentPerTrade: 25,
    slPips: 5,
    pipValuePerStdLotUsd: 10,
  });
  assert.equal(lotMax, 100);
}

// 2. FIXED_LOT parity vs Margin Call (MC) detection and survival with RISK_PERCENT
{
  const losses = [
    makeTrade({
      id: 'L1',
      status: 'LOSS',
      closedTimeMs: 1000,
      slPips: 50,
      profitUsdPerLot: -500, // -$50 at 0.10 lot
      fixedLotSize: 0.1,
    }),
    makeTrade({
      id: 'L2',
      status: 'LOSS',
      closedTimeMs: 2000,
      slPips: 50,
      profitUsdPerLot: -500, // -$50 at 0.10 lot -> hits $0 equity (MC)
      fixedLotSize: 0.1,
    }),
    makeTrade({
      id: 'W3_AFTER_MC',
      status: 'WIN',
      closedTimeMs: 3000,
      slPips: 50,
      profitUsdPerLot: 1500, // Would have been +$150, MUST be skipped after MC
      fixedLotSize: 0.1,
    }),
  ];

  const blownFixed = simulateVelaCapital({
    trades: losses,
    config: { initialCapitalUsd: 100, lotSizingMode: 'FIXED_LOT', riskPercentPerTrade: 1 },
  });
  assert.equal(blownFixed.isMarginCalled, true);
  assert.equal(blownFixed.endingEquityUsd, 0);
  assert.equal(blownFixed.netProfitUsd, -100);
  assert.equal(blownFixed.roiPct, -100);
  assert.equal(blownFixed.maxDrawdownPct, 100);
  assert.equal(blownFixed.tradesExecuted, 2);
  assert.equal(blownFixed.tradesSkippedAfterBlown, 1);
  assert.equal(blownFixed.blownAtTimeMs, 2000);
  assert.equal(blownFixed.minSafeCapitalUsd, 125); // Worst uncapped DD $100 * 1.25 = $125

  // With $1000 healthy capital in FIXED_LOT, profit matches calcUsdProfitForLot strictly
  const healthyFixed = simulateVelaCapital({
    trades: losses,
    config: { initialCapitalUsd: 1000, lotSizingMode: 'FIXED_LOT', riskPercentPerTrade: 1 },
  });
  const expectedFixedSum =
    calcUsdProfitForLot(-500, 0.1) +
    calcUsdProfitForLot(-500, 0.1) +
    calcUsdProfitForLot(1500, 0.1);
  assert.equal(healthyFixed.isMarginCalled, false);
  assert.equal(healthyFixed.netProfitUsd, expectedFixedSum); // +50
  assert.equal(healthyFixed.endingEquityUsd, 1050);
  assert.equal(healthyFixed.maxDrawdownUsd, 100);
  assert.equal(healthyFixed.maxDrawdownPct, 10);

  // Same $100 small account survives using RISK_PERCENT (1%) -> floored to 0.01 lot (-$5 each loss, +$15 win)
  const survivedAuto = simulateVelaCapital({
    trades: losses,
    config: { initialCapitalUsd: 100, lotSizingMode: 'RISK_PERCENT', riskPercentPerTrade: 1 },
  });
  assert.equal(survivedAuto.isMarginCalled, false);
  assert.equal(survivedAuto.tradesExecuted, 3);
  assert.equal(survivedAuto.endingEquityUsd, 105);
  assert.equal(survivedAuto.netProfitUsd, 5);
}

// 3. Chronological compounding & de-risking in RISK_PERCENT mode
{
  const sequence: CapitalSimTradeInput[] = [
    // Out-of-order array to verify chronological sorting by closedTimeMs
    makeTrade({
      id: 'T3_BE',
      status: 'BREAKEVEN',
      createdTimeMs: 300,
      closedTimeMs: 3000,
      slPips: 50,
      profitUsdPerLot: 0,
    }),
    makeTrade({
      id: 'T1_WIN',
      status: 'WIN',
      createdTimeMs: 100,
      closedTimeMs: 1000,
      slPips: 50,
      // +4R => +$2000 per lot. With $5000 equity, 2% = $100 budget, 50p * $10 = $500/lot => 0.20 lot => +$400
      profitUsdPerLot: 2000,
    }),
    makeTrade({
      id: 'T2_WIN',
      status: 'WIN',
      createdTimeMs: 200,
      closedTimeMs: 2000,
      slPips: 50,
      // Equity is now $5400. 2% = $108 budget => 108/500 = 0.216 => floored 0.21 lot => +$210
      profitUsdPerLot: 1000,
    }),
    makeTrade({
      id: 'T4_LOSS',
      status: 'LOSS',
      createdTimeMs: 400,
      closedTimeMs: 4000,
      slPips: 25,
      // Equity is $5610. 2% = $112.2 budget. SL risk from LOSS = $250/lot => 112.2/250 = 0.4488 => 0.44 lot => -$110
      profitUsdPerLot: -250,
    }),
  ];

  const compounded = simulateVelaCapital({
    trades: sequence,
    config: { initialCapitalUsd: 5000, lotSizingMode: 'RISK_PERCENT', riskPercentPerTrade: 2 },
  });

  assert.equal(compounded.tradesExecuted, 4);
  assert.equal(compounded.endingEquityUsd, 5500);
  assert.equal(compounded.netProfitUsd, 500);
  assert.equal(compounded.roiPct, 10);
  assert.equal(compounded.lastLotUsed, 0.44);
  assert.equal(compounded.maxDrawdownUsd, 110);
  assert.equal(compounded.maxDrawdownPct, 2); // 110 / 5610 = 1.96% -> rounded 1 dec = 2.0
}

// 4. Combined SMC + SNR shared-equity chronological simulation & strict sum conservation
{
  const mixed: CapitalSimTradeInput[] = [
    makeTrade({
      id: 'SMC_1',
      source: 'SMC',
      status: 'WIN',
      closedTimeMs: 1000,
      slPips: 50,
      profitUsdPerLot: 1000, // Equity 1000, 2%=$20 => 0.04 lot => +$40 => Equity $1040
    }),
    makeTrade({
      id: 'SNR_1',
      source: 'SNR',
      status: 'WIN',
      closedTimeMs: 2000,
      slPips: 20,
      profitUsdPerLot: 600, // Equity 1040, 2%=$20.8 => SL $200/lot => 0.10 lot => +$60 => Equity $1100
    }),
    makeTrade({
      id: 'SMC_2',
      source: 'SMC',
      status: 'LOSS',
      closedTimeMs: 3000,
      slPips: 50,
      profitUsdPerLot: -500, // Equity 1100, 2%=$22 => SL $500/lot => 0.04 lot => -$20 => Equity $1080
    }),
  ];

  const combined = simulateVelaCapital({
    trades: mixed,
    config: { initialCapitalUsd: 1000, lotSizingMode: 'RISK_PERCENT', riskPercentPerTrade: 2 },
  });

  assert.equal(combined.bySource.SMC.netProfitUsd, 20); // +40 - 20
  assert.equal(combined.bySource.SNR.netProfitUsd, 60);
  assert.equal(
    Number((combined.bySource.SMC.netProfitUsd + combined.bySource.SNR.netProfitUsd).toFixed(2)),
    combined.netProfitUsd
  );
  assert.equal(combined.endingEquityUsd, 1080);
  assert.equal(combined.bySource.SMC.lastLotUsed, 0.04);
  assert.equal(combined.bySource.SNR.lastLotUsed, 0.1);
}

// 5. Snapshot extractors respect replay SESSION_RESET, tiers, setup tabs, and dismissed signals
{
  const makeSmcSig = (partial: Partial<VelaTrackedSignal> & { id: string }): VelaTrackedSignal => ({
    origin: 'CHART_ENGINE',
    method: 'SMC',
    direction: 'BUY',
    tier: 'A_PLUS',
    label: 'OB BUY',
    sourceTfLabel: '5M',
    createdBarIndex: 10,
    createdTimeMs: 1_000_000,
    filledBarIndex: 11,
    filledTimeMs: 1_001_000,
    closedBarIndex: 15,
    closedTimeMs: 1_005_000,
    entry: 2650,
    stopLoss: 2645,
    tp1: 2660,
    tp2: 2670,
    tpMax: 2680,
    activeTarget: 2660,
    targetLabel: 'TP2',
    rr: 2,
    slPips: 50,
    zoneLow: 2648,
    zoneHigh: 2652,
    zoneStartBarIndex: 5,
    status: 'WIN',
    filledReachPrice: 2660,
    rMultiple: 2,
    pips: 100,
    profitUsdPerLot: 1000,
    mt5OffsetAppliedUsd: 0,
    isDismissed: false,
    ...partial,
  });

  const smcSnap = {
    ticker: 'XAUUSD',
    timeframe: '5M',
    isScalpingTf: true,
    isReplay: true,
    replayWrMode: 'SESSION_RESET',
    replayAnchorTimeMs: 2_000_000,
    pipValuePerStdLotUsd: 10,
    dismissedCount: 1,
    signals: [
      makeSmcSig({ id: 'PRE_ANCHOR', createdTimeMs: 1_000_000, filledTimeMs: 1_500_000 }),
      makeSmcSig({ id: 'IN_SESSION_A', createdTimeMs: 2_100_000, filledTimeMs: 2_200_000, tier: 'A_PLUS' }),
      makeSmcSig({ id: 'IN_SESSION_HR', createdTimeMs: 2_300_000, filledTimeMs: 2_400_000, tier: 'HIGH_RISK' }),
      makeSmcSig({ id: 'DISMISSED', createdTimeMs: 2_500_000, filledTimeMs: 2_600_000, isDismissed: true }),
      makeSmcSig({ id: 'RUNNING_OPEN', createdTimeMs: 2_700_000, status: 'RUNNING', profitUsdPerLot: null }),
    ],
  } as unknown as VelaSmcSnrSnapshot;

  const sessionAll = extractSmcTradeInputs({
    snapshot: smcSnap,
    fixedLotSize: 0.2,
    tierTab: 'all',
    useFiltered: true,
    replayWrMode: 'SESSION_RESET',
  });
  assert.deepEqual(
    sessionAll.map((t) => t.id),
    ['IN_SESSION_A', 'IN_SESSION_HR']
  );

  const cumulativeAPlus = extractSmcTradeInputs({
    snapshot: smcSnap,
    fixedLotSize: 0.2,
    tierTab: 'aPlus',
    useFiltered: true,
    replayWrMode: 'CUMULATIVE',
  });
  assert.deepEqual(
    cumulativeAPlus.map((t) => t.id),
    ['PRE_ANCHOR', 'IN_SESSION_A']
  );

  const snrSnap = {
    ticker: 'XAUUSD',
    timeframe: '5M',
    isScalpingTf: true,
    isReplay: true,
    replayWrMode: 'SESSION_RESET',
    replayAnchorTimeMs: 2_000_000,
    pipValuePerStdLotUsd: 10,
    dismissedCount: 0,
    signals: [
      {
        id: 'SNR_PRE',
        setupType: 'BOUNCE',
        status: 'WIN',
        createdTimeMs: 1_000_000,
        filledTimeMs: 1_100_000,
        closedTimeMs: 1_500_000,
        slPips: 30,
        rMultiple: 2,
        profitUsdPerLot: 600,
        isDismissed: false,
      },
      {
        id: 'SNR_FLIP',
        setupType: 'FLIP',
        status: 'LOSS',
        createdTimeMs: 2_100_000,
        filledTimeMs: 2_150_000,
        closedTimeMs: 2_300_000,
        slPips: 25,
        rMultiple: -1,
        profitUsdPerLot: -250,
        isDismissed: false,
      },
    ] as unknown as VelaSnrSignal[],
  } as unknown as VelaSnrSndSnapshot;

  const snrSessionFlip = extractSnrTradeInputs({
    snapshot: snrSnap,
    fixedLotSize: 0.1,
    setupTab: 'flip',
    replayWrMode: 'SESSION_RESET',
  });
  assert.deepEqual(
    snrSessionFlip.map((t) => t.id),
    ['SNR_FLIP']
  );
}

// 6. Normalization & formatting safety
{
  const malformed = normalizeVelaCapitalConfig({
    initialCapitalUsd: -500,
    lotSizingMode: 'INVALID' as never,
    riskPercentPerTrade: 999,
  });
  assert.equal(malformed.initialCapitalUsd, DEFAULT_VELA_CAPITAL_CONFIG.initialCapitalUsd);
  assert.equal(malformed.lotSizingMode, DEFAULT_VELA_CAPITAL_CONFIG.lotSizingMode);
  assert.equal(malformed.riskPercentPerTrade, 25);

  assert.equal(formatEquityUsd(1250), '$1,250');
  assert.equal(formatEquityUsd(125.45), '$125.45');
  assert.equal(formatEquityUsd(-42.5), '-$42.50');
}

console.log('test-vela-capital-simulation: ALL PASSED');
