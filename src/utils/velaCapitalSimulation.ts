/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Chronological Initial Capital, Drawdown, Margin-Call Detection & Dynamic Lot Sizing
 * ("Lot Sesuai Modal") engine shared across SMC, SNR/SND, and Combined Profit HUDs.
 *
 * Strictly read-only consumer of indicator snapshots: never alters signal detection or live logic.
 */

import {
  calcUsdProfitForLot,
  clampLotSize,
  type VelaReplayWrMode,
  type VelaSignalLifecycleStatus,
  type VelaSmcSnrSnapshot,
  type VelaTrackedSignal,
} from './velaSmcSnrIndicator';
import type { VelaSnrSignal, VelaSnrSndSnapshot } from './velaSnrSndIndicator';
import type { VelaCryptoSignal, VelaCryptoVwapFibSnapshot } from './velaCryptoVwapFibIndicator';
import type { VelaMicroStepSignal, VelaMicroStepSnapshot } from './velaMicroStepIndicator';

export type VelaLotSizingMode = 'FIXED_LOT' | 'RISK_PERCENT';

export interface VelaCapitalConfig {
  initialCapitalUsd: number;
  lotSizingMode: VelaLotSizingMode;
  riskPercentPerTrade: number;
}

export const VELA_CAPITAL_CONFIG_STORAGE_KEY = 'tradevault_vela_sim_capital_v1';

export const DEFAULT_VELA_CAPITAL_CONFIG: VelaCapitalConfig = {
  initialCapitalUsd: 1000,
  lotSizingMode: 'FIXED_LOT',
  riskPercentPerTrade: 1.0,
};

export function clampInitialCapitalUsd(
  val: unknown,
  fallback = DEFAULT_VELA_CAPITAL_CONFIG.initialCapitalUsd
): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  const clamped = Math.min(10_000_000, Math.max(10, n));
  return Math.round(clamped * 100) / 100;
}

export function clampRiskPercent(
  val: unknown,
  fallback = DEFAULT_VELA_CAPITAL_CONFIG.riskPercentPerTrade
): number {
  const n = Number(val);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  const clamped = Math.min(25, Math.max(0.1, n));
  return Math.round(clamped * 10) / 10;
}

export function normalizeVelaCapitalConfig(
  raw?: Partial<VelaCapitalConfig> | Record<string, unknown> | null
): VelaCapitalConfig {
  const src = (raw ?? {}) as Record<string, unknown>;
  const modeRaw = src.lotSizingMode;
  const lotSizingMode: VelaLotSizingMode =
    modeRaw === 'RISK_PERCENT' || modeRaw === 'FIXED_LOT'
      ? modeRaw
      : DEFAULT_VELA_CAPITAL_CONFIG.lotSizingMode;
  return {
    initialCapitalUsd: clampInitialCapitalUsd(
      src.initialCapitalUsd,
      DEFAULT_VELA_CAPITAL_CONFIG.initialCapitalUsd
    ),
    lotSizingMode,
    riskPercentPerTrade: clampRiskPercent(
      src.riskPercentPerTrade,
      DEFAULT_VELA_CAPITAL_CONFIG.riskPercentPerTrade
    ),
  };
}

export function loadVelaCapitalConfig(): VelaCapitalConfig {
  if (typeof window === 'undefined') return { ...DEFAULT_VELA_CAPITAL_CONFIG };
  try {
    const raw = window.localStorage.getItem(VELA_CAPITAL_CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_VELA_CAPITAL_CONFIG };
    return normalizeVelaCapitalConfig(JSON.parse(raw) as Partial<VelaCapitalConfig>);
  } catch {
    return { ...DEFAULT_VELA_CAPITAL_CONFIG };
  }
}

export function saveVelaCapitalConfig(cfg: VelaCapitalConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      VELA_CAPITAL_CONFIG_STORAGE_KEY,
      JSON.stringify(normalizeVelaCapitalConfig(cfg))
    );
  } catch {
    // ignore storage errors
  }
}

export interface CapitalSimTradeInput {
  id: string;
  source: 'SMC' | 'SNR' | 'STEP' | 'CRYPTO';
  status: VelaSignalLifecycleStatus;
  createdTimeMs: number;
  filledTimeMs: number | null;
  closedTimeMs: number | null;
  slPips: number;
  rMultiple: number | null;
  profitUsdPerLot: number | null;
  pipValuePerStdLotUsd: number;
  fixedLotSize: number;
  /** True for exchange-native trades (Binance Futures Crypto) whose profitUsdPerLot already represents net USDT P&L after fees. */
  isExchangeNativeNetPnl?: boolean;
}

export interface CapitalSimBreakdown {
  tradesExecuted: number;
  wins: number;
  losses: number;
  breakevens: number;
  netProfitUsd: number;
  lastLotUsed: number | null;
}

export interface VelaCapitalSimulationResult {
  initialCapitalUsd: number;
  endingEquityUsd: number;
  netProfitUsd: number;
  roiPct: number;
  maxDrawdownUsd: number;
  maxDrawdownPct: number;
  tradesExecuted: number;
  tradesSkippedAfterBlown: number;
  isMarginCalled: boolean;
  blownAtTimeMs: number | null;
  lastLotUsed: number | null;
  nextEstimatedLot: number;
  nextRiskBudgetUsd: number;
  minSafeCapitalUsd: number;
  bySource: {
    SMC: CapitalSimBreakdown;
    SNR: CapitalSimBreakdown;
    STEP: CapitalSimBreakdown;
    CRYPTO: CapitalSimBreakdown;
  };
}

export function estimateAutoLotForSl(params: {
  equityUsd: number;
  riskPercentPerTrade: number;
  slPips: number;
  pipValuePerStdLotUsd: number;
}): number {
  const equity = Math.max(0, params.equityUsd);
  const riskPct = clampRiskPercent(params.riskPercentPerTrade);
  const slPips = Number.isFinite(params.slPips) && params.slPips > 0 ? params.slPips : 50;
  const pipVal =
    Number.isFinite(params.pipValuePerStdLotUsd) && params.pipValuePerStdLotUsd > 0
      ? params.pipValuePerStdLotUsd
      : 10;

  if (equity <= 0) return 0.01;
  const riskBudgetUsd = equity * (riskPct / 100);
  const slRiskPerStdLotUsd = slPips * pipVal;
  if (!Number.isFinite(slRiskPerStdLotUsd) || slRiskPerStdLotUsd <= 0) return 0.01;

  const rawLot = riskBudgetUsd / slRiskPerStdLotUsd;
  // Floor to 0.01 broker micro-lot step so risk stays conservative within target %
  const stepped = Math.floor((rawLot + 1e-9) * 100) / 100;
  return clampLotSize(stepped, 0.01);
}

export function extractSmcTradeInputs(params: {
  snapshot: VelaSmcSnrSnapshot;
  fixedLotSize: number;
  tierTab?: 'all' | 'aPlus' | 'bStandard' | 'highRisk';
  useFiltered?: boolean;
  replayWrMode?: VelaReplayWrMode;
  methodFilter?: VelaTrackedSignal['method'];
}): CapitalSimTradeInput[] {
  const {
    snapshot,
    fixedLotSize,
    tierTab = 'all',
    useFiltered = true,
    replayWrMode = snapshot.replayWrMode,
    methodFilter,
  } = params;
  const cleanLot = clampLotSize(fixedLotSize, 0.1);
  const pipVal = snapshot.pipValuePerStdLotUsd > 0 ? snapshot.pipValuePerStdLotUsd : 10;
  const anchor = snapshot.replayAnchorTimeMs;
  const applySessionReset =
    snapshot.isReplay && replayWrMode === 'SESSION_RESET' && anchor !== null;

  const out: CapitalSimTradeInput[] = [];
  for (const s of snapshot.signals as VelaTrackedSignal[]) {
    if (s.origin !== 'CHART_ENGINE') continue;
    if (methodFilter && s.method !== methodFilter) continue;
    if (useFiltered && snapshot.dismissedCount > 0 && s.isDismissed) continue;
    if (tierTab === 'aPlus' && s.tier !== 'A_PLUS') continue;
    if (tierTab === 'bStandard' && s.tier !== 'B_STANDARD') continue;
    if (tierTab === 'highRisk' && s.tier !== 'HIGH_RISK') continue;
    if (applySessionReset && anchor !== null) {
      const inSession =
        s.createdTimeMs >= anchor || (s.filledTimeMs !== null && s.filledTimeMs >= anchor);
      if (!inSession) continue;
    }
    if (s.status !== 'WIN' && s.status !== 'LOSS' && s.status !== 'BREAKEVEN') continue;
    if (s.profitUsdPerLot === null || !Number.isFinite(s.profitUsdPerLot)) continue;

    out.push({
      id: s.id,
      source: 'SMC',
      status: s.status,
      createdTimeMs: s.createdTimeMs,
      filledTimeMs: s.filledTimeMs,
      closedTimeMs: s.closedTimeMs,
      slPips: s.slPips,
      rMultiple: s.rMultiple,
      profitUsdPerLot: s.profitUsdPerLot,
      pipValuePerStdLotUsd: pipVal,
      fixedLotSize: cleanLot,
    });
  }
  return out;
}

export function extractSnrTradeInputs(params: {
  snapshot: VelaSnrSndSnapshot;
  fixedLotSize: number;
  setupTab?: 'all' | 'bounce' | 'flip' | 'sfp';
  replayWrMode?: VelaReplayWrMode;
}): CapitalSimTradeInput[] {
  const {
    snapshot,
    fixedLotSize,
    setupTab = 'all',
    replayWrMode = snapshot.replayWrMode,
  } = params;
  const cleanLot = clampLotSize(fixedLotSize, 0.1);
  const pipVal = snapshot.pipValuePerStdLotUsd > 0 ? snapshot.pipValuePerStdLotUsd : 10;
  const anchor = snapshot.replayAnchorTimeMs;
  const applySessionReset =
    snapshot.isReplay && replayWrMode === 'SESSION_RESET' && anchor !== null;

  const out: CapitalSimTradeInput[] = [];
  for (const s of snapshot.signals as VelaSnrSignal[]) {
    if (snapshot.dismissedCount > 0 && s.isDismissed) continue;
    if (setupTab === 'bounce' && s.setupType !== 'BOUNCE') continue;
    if (setupTab === 'flip' && s.setupType !== 'FLIP') continue;
    if (setupTab === 'sfp' && s.setupType !== 'SFP') continue;
    if (applySessionReset && anchor !== null) {
      const inSession =
        s.createdTimeMs >= anchor || (s.closedTimeMs !== null && s.closedTimeMs >= anchor);
      if (!inSession) continue;
    }
    if (s.status !== 'WIN' && s.status !== 'LOSS' && s.status !== 'BREAKEVEN') continue;
    if (s.profitUsdPerLot === null || !Number.isFinite(s.profitUsdPerLot)) continue;

    out.push({
      id: s.id,
      source: 'SNR',
      status: s.status,
      createdTimeMs: s.createdTimeMs,
      filledTimeMs: s.filledTimeMs,
      closedTimeMs: s.closedTimeMs,
      slPips: s.slPips,
      rMultiple: s.rMultiple,
      profitUsdPerLot: s.profitUsdPerLot,
      pipValuePerStdLotUsd: pipVal,
      fixedLotSize: cleanLot,
    });
  }
  return out;
}

export function extractMicroStepTradeInputs(params: {
  snapshot: VelaMicroStepSnapshot;
  fixedLotSize: number;
  setupTab?: 'all' | 'pullback' | 'stepUp' | 'reclaim';
  replayWrMode?: VelaReplayWrMode;
}): CapitalSimTradeInput[] {
  const {
    snapshot,
    fixedLotSize,
    setupTab = 'all',
    replayWrMode = snapshot.replayWrMode,
  } = params;
  const cleanLot = clampLotSize(fixedLotSize, 0.1);
  const pipVal = snapshot.pipValuePerStdLotUsd > 0 ? snapshot.pipValuePerStdLotUsd : 10;
  const anchor = snapshot.replayAnchorTimeMs;
  const applySessionReset =
    snapshot.isReplay && replayWrMode === 'SESSION_RESET' && anchor !== null;

  const out: CapitalSimTradeInput[] = [];
  for (const s of snapshot.signals as VelaMicroStepSignal[]) {
    if (snapshot.dismissedCount > 0 && s.isDismissed) continue;
    if (setupTab === 'pullback' && s.setupType !== 'PULLBACK') continue;
    if (setupTab === 'stepUp' && s.setupType !== 'STEP_UP') continue;
    if (setupTab === 'reclaim' && s.setupType !== 'RECLAIM') continue;
    if (applySessionReset && anchor !== null) {
      const inSession =
        s.createdTimeMs >= anchor || (s.closedTimeMs !== null && s.closedTimeMs >= anchor);
      if (!inSession) continue;
    }
    if (s.status !== 'WIN' && s.status !== 'LOSS' && s.status !== 'BREAKEVEN') continue;
    if (s.profitUsdPerLot === null || !Number.isFinite(s.profitUsdPerLot)) continue;

    out.push({
      id: s.id,
      source: 'STEP',
      status: s.status,
      createdTimeMs: s.createdTimeMs,
      filledTimeMs: s.filledTimeMs,
      closedTimeMs: s.closedTimeMs,
      slPips: s.slPips,
      rMultiple: s.rMultiple,
      profitUsdPerLot: s.profitUsdPerLot,
      pipValuePerStdLotUsd: pipVal,
      fixedLotSize: cleanLot,
    });
  }
  return out;
}

export function extractCryptoTradeInputs(params: {
  snapshot: VelaCryptoVwapFibSnapshot;
  replayWrMode?: VelaReplayWrMode;
  fixedLotSize?: number;
}): CapitalSimTradeInput[] {
  const { snapshot, replayWrMode = snapshot.replayWrMode } = params;
  const anchor = snapshot.replayAnchorTimeMs;
  const applySessionReset =
    snapshot.isReplay && replayWrMode === 'SESSION_RESET' && anchor !== null;

  const out: CapitalSimTradeInput[] = [];
  for (const s of snapshot.signals as VelaCryptoSignal[]) {
    if (snapshot.dismissedCount > 0 && s.isDismissed) continue;
    if (applySessionReset && anchor !== null) {
      const inSession =
        s.createdTimeMs >= anchor || (s.closedTimeMs !== null && s.closedTimeMs >= anchor);
      if (!inSession) continue;
    }
    if (s.status !== 'WIN' && s.status !== 'LOSS' && s.status !== 'BREAKEVEN') continue;
    if (s.profitUsdPerLot === null || !Number.isFinite(s.profitUsdPerLot)) continue;

    out.push({
      id: s.id,
      source: 'CRYPTO',
      status: s.status,
      createdTimeMs: s.createdTimeMs,
      filledTimeMs: s.filledTimeMs,
      closedTimeMs: s.closedTimeMs,
      slPips: s.slPips,
      rMultiple: s.rMultiple,
      profitUsdPerLot: s.profitUsdPerLot,
      pipValuePerStdLotUsd: 1,
      fixedLotSize: 1,
      isExchangeNativeNetPnl: true,
    });
  }
  return out;
}

export function simulateVelaCapital(params: {
  trades: readonly CapitalSimTradeInput[];
  config: VelaCapitalConfig;
  referencePipValuePerStdLotUsd?: number;
  fallbackSlPips?: number;
}): VelaCapitalSimulationResult {
  const cfg = normalizeVelaCapitalConfig(params.config);
  const initial = cfg.initialCapitalUsd;

  const chronological = [...params.trades]
    .filter(
      (t) =>
        (t.status === 'WIN' || t.status === 'LOSS' || t.status === 'BREAKEVEN') &&
        t.profitUsdPerLot !== null &&
        Number.isFinite(t.profitUsdPerLot)
    )
    .sort((a, b) => {
      const ta = a.closedTimeMs ?? a.filledTimeMs ?? a.createdTimeMs;
      const tb = b.closedTimeMs ?? b.filledTimeMs ?? b.createdTimeMs;
      if (ta !== tb) return ta - tb;
      if (a.createdTimeMs !== b.createdTimeMs) return a.createdTimeMs - b.createdTimeMs;
      if (a.source !== b.source) return a.source.localeCompare(b.source);
      return a.id.localeCompare(b.id);
    });

  let equity = initial;
  let peakEquity = initial;
  let maxDrawdownUsd = 0;
  let maxDrawdownPct = 0;
  let uncappedWorstDrawdownFromPeak = 0;
  let uncappedPeak = initial;
  let uncappedEquity = initial;
  let isMarginCalled = false;
  let blownAtTimeMs: number | null = null;
  let tradesExecuted = 0;
  let tradesSkippedAfterBlown = 0;
  let lastLotUsed: number | null = null;
  let slPipsSum = 0;
  let slPipsCount = 0;
  let lastMt5RefPipVal: number | null = null;
  let lastMt5FixedLot: number | null = null;

  const bySource: Record<'SMC' | 'SNR' | 'STEP' | 'CRYPTO', CapitalSimBreakdown> = {
    SMC: { tradesExecuted: 0, wins: 0, losses: 0, breakevens: 0, netProfitUsd: 0, lastLotUsed: null },
    SNR: { tradesExecuted: 0, wins: 0, losses: 0, breakevens: 0, netProfitUsd: 0, lastLotUsed: null },
    STEP: { tradesExecuted: 0, wins: 0, losses: 0, breakevens: 0, netProfitUsd: 0, lastLotUsed: null },
    CRYPTO: { tradesExecuted: 0, wins: 0, losses: 0, breakevens: 0, netProfitUsd: 0, lastLotUsed: null },
  };

  for (const t of chronological) {
    const isCryptoNative = Boolean(t.isExchangeNativeNetPnl);
    const profitPerLot = t.profitUsdPerLot ?? 0;
    const fixedLot = isCryptoNative ? 1 : clampLotSize(t.fixedLotSize, 0.1);

    // Track theoretical fixed-lot/fixed-risk drawdown even if blown, so we can recommend minSafeCapitalUsd
    const fixedPnl = isCryptoNative
      ? Number(profitPerLot.toFixed(2))
      : calcUsdProfitForLot(profitPerLot, fixedLot);
    uncappedEquity = Number((uncappedEquity + fixedPnl).toFixed(2));
    if (uncappedEquity > uncappedPeak) uncappedPeak = uncappedEquity;
    const uncappedDd = Number((uncappedPeak - uncappedEquity).toFixed(2));
    if (uncappedDd > uncappedWorstDrawdownFromPeak) {
      uncappedWorstDrawdownFromPeak = uncappedDd;
    }

    if (isMarginCalled || equity <= 0) {
      tradesSkippedAfterBlown += 1;
      continue;
    }

    let tradeLot: number;
    let pnlUsd: number;
    if (isCryptoNative) {
      tradeLot = 1;
      if (cfg.lotSizingMode === 'RISK_PERCENT' && t.rMultiple !== null && Number.isFinite(t.rMultiple)) {
        const riskBudget = equity * (cfg.riskPercentPerTrade / 100);
        pnlUsd = Number((riskBudget * t.rMultiple).toFixed(2));
      } else {
        pnlUsd = Number(profitPerLot.toFixed(2));
      }
    } else if (cfg.lotSizingMode === 'RISK_PERCENT') {
      const effectiveSlPips = t.slPips > 0 ? t.slPips : params.fallbackSlPips ?? 50;
      const pipVal = t.pipValuePerStdLotUsd > 0 ? t.pipValuePerStdLotUsd : 10;
      // If a LOSS recorded exact profitUsdPerLot, prefer its exact 1-lot risk
      const slRiskFromLoss =
        t.status === 'LOSS' && profitPerLot < 0
          ? Math.abs(profitPerLot)
          : effectiveSlPips * pipVal;
      const impliedSlPips = pipVal > 0 ? slRiskFromLoss / pipVal : effectiveSlPips;
      tradeLot = estimateAutoLotForSl({
        equityUsd: equity,
        riskPercentPerTrade: cfg.riskPercentPerTrade,
        slPips: impliedSlPips,
        pipValuePerStdLotUsd: pipVal,
      });
      pnlUsd = calcUsdProfitForLot(profitPerLot, tradeLot);
    } else {
      tradeLot = fixedLot;
      pnlUsd = calcUsdProfitForLot(profitPerLot, tradeLot);
    }

    const nextEquityRaw = Number((equity + pnlUsd).toFixed(2));
    const clampedLossToZero = nextEquityRaw <= 0 ? -equity : pnlUsd;
    const effectivePnl = nextEquityRaw <= 0 ? Number(clampedLossToZero.toFixed(2)) : pnlUsd;

    equity = nextEquityRaw <= 0 ? 0 : nextEquityRaw;
    tradesExecuted += 1;
    if (!isCryptoNative) {
      lastLotUsed = tradeLot;
      lastMt5FixedLot = fixedLot;
      if (t.pipValuePerStdLotUsd > 0) lastMt5RefPipVal = t.pipValuePerStdLotUsd;
      if (t.slPips > 0) {
        slPipsSum += t.slPips;
        slPipsCount += 1;
      }
    }

    const srcStats = bySource[t.source];
    srcStats.tradesExecuted += 1;
    srcStats.lastLotUsed = isCryptoNative ? null : tradeLot;
    srcStats.netProfitUsd = Number((srcStats.netProfitUsd + effectivePnl).toFixed(2));
    if (t.status === 'WIN') srcStats.wins += 1;
    else if (t.status === 'LOSS') srcStats.losses += 1;
    else if (t.status === 'BREAKEVEN') srcStats.breakevens += 1;

    if (equity <= 0) {
      isMarginCalled = true;
      blownAtTimeMs = t.closedTimeMs ?? t.filledTimeMs ?? t.createdTimeMs;
      const ddUsd = Number(peakEquity.toFixed(2));
      maxDrawdownUsd = Math.max(maxDrawdownUsd, ddUsd);
      maxDrawdownPct = peakEquity > 0 ? 100 : maxDrawdownPct;
    } else {
      if (equity > peakEquity) peakEquity = equity;
      const ddUsd = Number((peakEquity - equity).toFixed(2));
      const ddPct = peakEquity > 0 ? Number(((ddUsd / peakEquity) * 100).toFixed(1)) : 0;
      if (ddUsd > maxDrawdownUsd) maxDrawdownUsd = ddUsd;
      if (ddPct > maxDrawdownPct) maxDrawdownPct = ddPct;
    }
  }

  const netProfitUsd = Number((equity - initial).toFixed(2));
  const roiPct = initial > 0 ? Number(((netProfitUsd / initial) * 100).toFixed(1)) : 0;

  const avgSlPips =
    slPipsCount > 0 ? slPipsSum / slPipsCount : params.fallbackSlPips ?? 50;
  const refPipVal =
    params.referencePipValuePerStdLotUsd && params.referencePipValuePerStdLotUsd > 0
      ? params.referencePipValuePerStdLotUsd
      : lastMt5RefPipVal ?? 10;

  const nextRiskBudgetUsd = Number(((equity * cfg.riskPercentPerTrade) / 100).toFixed(2));
  const nextEstimatedLot =
    cfg.lotSizingMode === 'RISK_PERCENT'
      ? estimateAutoLotForSl({
          equityUsd: equity,
          riskPercentPerTrade: cfg.riskPercentPerTrade,
          slPips: avgSlPips,
          pipValuePerStdLotUsd: refPipVal,
        })
      : lastMt5FixedLot ?? 0.1;

  // Safe minimum capital with 25% margin buffer over worst drawdown
  const baseDd = cfg.lotSizingMode === 'FIXED_LOT' ? uncappedWorstDrawdownFromPeak : maxDrawdownUsd;
  const minSafeCapitalUsd = baseDd > 0 ? Math.max(10, Math.ceil(baseDd * 1.25)) : 10;

  return {
    initialCapitalUsd: initial,
    endingEquityUsd: equity,
    netProfitUsd,
    roiPct,
    maxDrawdownUsd,
    maxDrawdownPct,
    tradesExecuted,
    tradesSkippedAfterBlown,
    isMarginCalled,
    blownAtTimeMs,
    lastLotUsed,
    nextEstimatedLot,
    nextRiskBudgetUsd,
    minSafeCapitalUsd,
    bySource,
  };
}

export function formatEquityUsd(amount: number): string {
  if (!Number.isFinite(amount)) return '$0';
  const abs = Math.abs(amount);
  const formatted = abs.toLocaleString('en-US', {
    minimumFractionDigits: abs >= 1000 ? 0 : 2,
    maximumFractionDigits: abs >= 1000 ? 0 : 2,
  });
  return amount < 0 ? `-$${formatted}` : `$${formatted}`;
}
