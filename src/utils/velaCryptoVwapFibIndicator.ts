/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Standalone native LuxAlgo Vela indicator dedicated exclusively to Crypto Exchange Execution
 * (Binance USD-M Futures / Spot — BTCUSDT, ETHUSDT, SOLUSDT and major alts).
 *
 * Single unified quantitative philosophy:
 *   Daily Institutional VWAP Trend + Fibonacci Golden Pocket (0.50 – 0.786) Pullback
 *   confirmed by Strictly Closed 4H EMA20/EMA50 Trend Bias & Volume MA(20).
 *
 * Designed specifically for crypto exchange execution (NOT MT5):
 * - Default execution timeframe: M30 (supports M15; auto-evaluates M30 in background on other TFs)
 * - Structural Pullback SL (swing low/high of the pullback candle pair + ATR buffer)
 * - Order modes: Limit Maker (50% candle midpoint retest, 0.04% RT fee) or Market Taker (0.10% RT)
 * - Native exchange units: USDT capital, Risk %, Notional USDT, Coin Qty, Leverage, SL %, Net Fee
 * - Zero-lookahead causal walk-forward evaluation & 100% isolated from Gold/Forex SMC & SNR
 */

import {
  getNativeIndicator,
  registerNativeIndicator,
  type DrawingBox,
  type DrawingLabel,
  type DrawingLine,
  type InputSchema,
  type InputValue,
  type NativeIndicator,
  type NativeIndicatorContext,
  type NativeIndicatorDescriptor,
  type OHLCV,
  type PriceLine,
  type Vela,
} from '@luxalgo/vela';
import { getTimeframeDurationMs } from './velaCandleHistoryDb';
import {
  getPairDollarSpec,
  getPairScalpingProfile,
  normalizeVelaTickerKey,
  type VelaPositionTargetMode,
  type VelaReplayWrMode,
  type VelaSignalLifecycleStatus,
  type VelaWrStatsBucket,
} from './velaSmcSnrIndicator';
import {
  getSimScopeSignature,
  isBtcSimTicker,
  loadBtcSimState,
  syncAndScopeBtcCryptoSignals,
} from './forwardSimWindows';

export const VELA_CRYPTO_VWAP_FIB_INDICATOR_TYPE = 'tradevault-crypto-vwap-fib';
export const DEFAULT_CRYPTO_EXEC_TIMEFRAME = '30';

export const VELA_CRYPTO_VWAP_FIB_ENABLED_STORAGE_KEY =
  'tradevault_vela_crypto_vwap_fib_enabled_v1';
export const VELA_CRYPTO_VWAP_FIB_CONFIG_STORAGE_KEY =
  'tradevault_vela_crypto_vwap_fib_config_v2';
export const VELA_CRYPTO_VWAP_FIB_DISMISSED_STORAGE_KEY =
  'tradevault_vela_crypto_vwap_fib_dismissed_v2';

const MAX_EVAL_BARS = 18000; // ~375 days on M30 (~187 days on M15)
const MAX_REPLAY_SPAN_BARS = 24000;
const POST_SL_COOLDOWN_BARS = 4;
const MIN_IMPULSE_ATR_MULT = 3.0;
const DAY_MS = 86_400_000;
const H4_MS = 4 * 3_600_000;

export type CryptoFibBiasDirection = 'BULLISH' | 'BEARISH' | 'NEUTRAL';
export type CryptoOrderExecutionMode = 'LIMIT_MAKER' | 'MARKET_TAKER';
export type CryptoSizingMode = 'MARGIN_LEVERAGE' | 'RISK_PERCENT';
export type CryptoWalletMode = 'COMPOUND' | 'FIXED';

export const CRYPTO_MAX_HOLD_OPTIONS = [0, 12, 18, 24, 36, 48] as const;
export const CRYPTO_ISOLATED_MMR = 0.005; // Binance USDⓈ-M Futures isolated maintenance margin rate (~0.5%)
export const CRYPTO_MIN_OPERABLE_EQUITY_USDT = 5;

export const CRYPTO_DEFAULT_FEE_RT_PCT: Record<CryptoOrderExecutionMode, number> = {
  LIMIT_MAKER: 0.04, // Binance USD-M Futures: 0.02% maker open + 0.02% maker close
  MARKET_TAKER: 0.1, // Binance USD-M Futures: 0.05% taker open + 0.05% taker close
};

export interface VelaCryptoVwapFibSettings {
  defaultTarget: VelaPositionTargetMode; // TP1=1.5R, TP2=2.0R, TP_MAX=2.5R
  replayWrMode: VelaReplayWrMode;
  executionMode: CryptoOrderExecutionMode;
  feePctRoundTrip: number; // 0.00 .. 0.40 (%) round-trip exchange fee + slippage
  limitExpiryBars: number; // 2 .. 12 bars for LIMIT_MAKER retest fill
  maxHoldHours: number; // 0 (off) | 12 | 18 | 24 | 36 | 48 hard time-stop in hours
  sizingMode: CryptoSizingMode; // MARGIN_LEVERAGE (Binance order form) | RISK_PERCENT (fixed risk/SL)
  walletMode: CryptoWalletMode; // COMPOUND (reinvest equity) | FIXED (constant initial capital)
  accountCapitalUsdt: number; // 10 .. 1_000_000 USDT
  marginOpenPct: number; // 1 .. 100 (%) of equity allocated as isolated margin per open (MARGIN_LEVERAGE mode)
  riskPercent: number; // 0.25 .. 10.0 (%) per trade (RISK_PERCENT mode)
  maxLeverage: number; // 1 .. 50x (isolated leverage)
  minSlPct: number; // 0.3 .. 1.5 (%)
  maxSlPct: number; // 1.5 .. 8.0 (%)
  fibMin: number; // 0.382 | 0.50 | 0.618
  fibMax: number; // 0.618 | 0.705 | 0.786
  swingLookback: number; // 16 .. 36 bars
  requireVolume: boolean;
  require4HTrend: boolean;
  autoBreakeven: boolean; // Move SL to entry at +1.0R
  showNetUsdt: boolean;
  showVwapLine: boolean;
  showFibZone: boolean;
  showPositionBoxes: boolean;
  showHistoricalClosedBoxes: boolean;
  showWrHud: boolean;
  maxVisibleSignals: number; // 5 .. 60
  vwapColor: string;
  fibZoneColor: string;
  tpColor: string;
  slColor: string;
  tpUnfilledOpacity: number;
  tpFilledOpacity: number;
  slUnfilledOpacity: number;
  slFilledOpacity: number;
}

export const DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS: VelaCryptoVwapFibSettings = {
  defaultTarget: 'TP2', // 1:2.0R optimal across BTC, ETH, SOL on M30 (1-year test)
  replayWrMode: 'SESSION_RESET',
  executionMode: 'LIMIT_MAKER', // 0.04% RT fee; fills on 50% signal-candle midpoint retest
  feePctRoundTrip: 0.04,
  limitExpiryBars: 6,
  maxHoldHours: 36, // Empirically optimal 1-year time-stop (+115.6R, WR 45.6%, PF 1.51)
  sizingMode: 'MARGIN_LEVERAGE', // Matches Binance USDⓈ-M Futures Open Order form
  walletMode: 'COMPOUND',
  accountCapitalUsdt: 1000,
  marginOpenPct: 10,
  riskPercent: 1.0,
  maxLeverage: 10,
  minSlPct: 0.6,
  maxSlPct: 4.5,
  fibMin: 0.5,
  fibMax: 0.786,
  swingLookback: 24,
  requireVolume: true,
  require4HTrend: true,
  autoBreakeven: false,
  showNetUsdt: true,
  showVwapLine: true,
  showFibZone: true,
  showPositionBoxes: true,
  showHistoricalClosedBoxes: true,
  showWrHud: true,
  maxVisibleSignals: 25,
  vwapColor: '#F59E0B',
  fibZoneColor: '#38BDF8',
  tpColor: '#0EA5E9',
  slColor: '#6B7280',
  tpUnfilledOpacity: 20,
  tpFilledOpacity: 50,
  slUnfilledOpacity: 16,
  slFilledOpacity: 42,
};

export interface CryptoExchangeSizing {
  sizingMode: CryptoSizingMode;
  marginUsdt: number;
  requiredMarginUsdt: number;
  riskUsdt: number;
  effectiveRiskPct: number;
  notionalUsdt: number;
  coinQty: number;
  impliedLeverage: number;
  liqDistPct: number;
  estFeeUsdt: number;
  feeR: number;
  willLiquidateAtSl: boolean;
  exceedsMaxLeverage: boolean;
}

export interface CryptoSimulatedTradePnl {
  signalId: string;
  netPnlUsdt: number;
  grossPnlUsdt: number;
  feeUsdt: number;
  marginUsdt: number;
  notionalUsdt: number;
  coinQty: number;
  effectiveRiskPct: number;
  liqDistPct: number;
  isLiquidated: boolean;
  equityAfterUsdt: number;
  skippedAfterBlown: boolean;
}

export interface CryptoFuturesWalletSimulation {
  initialCapitalUsdt: number;
  endingEquityUsdt: number;
  netProfitUsdt: number;
  roiPct: number;
  maxDrawdownUsdt: number;
  maxDrawdownPct: number;
  totalFeeUsdt: number;
  tradesExecuted: number;
  wins: number;
  losses: number;
  breakevens: number;
  timeExits: number;
  liquidations: number;
  tradesSkippedAfterBlown: number;
  isBlown: boolean;
  avgHoldHours: number;
  medianHoldHours: number;
  maxHoldHoursObserved: number;
  perSignalPnl: Map<string, CryptoSimulatedTradePnl>;
}

export interface VelaCryptoFibZonePreview {
  direction: 'BUY' | 'SELL';
  leftIdx: number;
  rightIdx: number;
  fibMinLevel: number;
  fib618Level: number;
  fibMaxLevel: number;
  swingHigh: number;
  swingLow: number;
}

export interface VelaCryptoVwapPoint {
  barIndex: number;
  timeMs: number;
  utcDay: number;
  value: number;
}

export interface VelaCryptoSignal {
  id: string;
  direction: 'BUY' | 'SELL';
  orderKind: 'LIMIT' | 'MARKET';
  label: string;
  sourceTfLabel: string;
  createdBarIndex: number;
  createdTimeMs: number;
  filledBarIndex: number | null;
  filledTimeMs: number | null;
  closedBarIndex: number | null;
  closedTimeMs: number | null;
  entry: number;
  stopLoss: number;
  tp1: number;
  tp2: number;
  tpMax: number;
  activeTarget: number;
  targetLabel: string;
  rr: number;
  slPips: number;
  slPct: number;
  feePctRT: number;
  feeR: number;
  grossR: number | null;
  rMultiple: number | null; // NET R after exchange fees (used directly in stats & simulation)
  pips: number | null;
  profitUsdPerLot: number | null; // Legacy field holding net PnL in USDT at configured risk
  vwapAtSignal: number;
  fib50Level: number;
  fib786Level: number;
  htfTrendBias: CryptoFibBiasDirection; // Closed 4H EMA20/50 trend
  status: VelaSignalLifecycleStatus;
  filledReachPrice: number | null;
  maxAdversePct: number | null;
  holdHours: number | null;
  isTimeExit: boolean;
  isDismissed: boolean;
}

export interface VelaCryptoExtendedMetrics {
  grossR: number;
  totalFeeR: number;
  netR: number;
  profitFactor: number;
  avgSlPct: number;
  avgFeeRPerTrade: number;
  maxDrawdownR: number;
  timeExitCount: number;
  avgHoldHours: number;
  medianHoldHours: number;
  maxHoldHoursObserved: number;
  feePctRoundTrip: number;
  executionMode: CryptoOrderExecutionMode;
}

export interface VelaCryptoVwapFibSnapshot {
  ticker: string;
  timeframe: string;
  isSupportedTicker: boolean;
  isCryptoExecTf: boolean;
  isScalpingTf: boolean; // Kept true when isCryptoExecTf so legacy consumers stay aligned
  barCount: number;
  lastBarTimeMs: number | null;
  lastPrice: number | null;
  pipValuePerStdLotUsd: number;
  isReplay: boolean;
  replayAnchorTimeMs: number | null;
  replayWrMode: VelaReplayWrMode;
  htfTrendBias: CryptoFibBiasDirection;
  dailyVwap: number | null;
  priceVsVwap: 'ABOVE' | 'BELOW' | 'AT';
  executionMode: CryptoOrderExecutionMode;
  feePctRoundTrip: number;
  maxHoldHours: number;
  signals: VelaCryptoSignal[];
  dismissedCount: number;
  stats: {
    all: VelaWrStatsBucket;
    long: VelaWrStatsBucket;
    short: VelaWrStatsBucket;
  };
  filteredStats: {
    all: VelaWrStatsBucket;
    long: VelaWrStatsBucket;
    short: VelaWrStatsBucket;
  };
  metrics: VelaCryptoExtendedMetrics;
  filteredMetrics: VelaCryptoExtendedMetrics;
  isSimMode?: boolean;
  updatedAt: number;
}

export interface VelaCryptoWalkForwardCache {
  ticker: string;
  timeframe: string;
  isSupportedTicker: boolean;
  execTf: boolean;
  isReplay: boolean;
  startIdx: number;
  endIdx: number;
  n: number;
  cp: number;
  startBarTimeMs: number;
  startBarClose: number;
  midIdx: number;
  midBarTimeMs: number;
  midBarClose: number;
  cpBarTimeMs: number;
  cpBarClose: number;
  pipUnit: number;
  decimals: number;
  defaultTarget: VelaPositionTargetMode;
  executionMode: CryptoOrderExecutionMode;
  feePctRoundTrip: number;
  limitExpiryBars: number;
  maxHoldHours: number;
  minSlPct: number;
  maxSlPct: number;
  fibMin: number;
  fibMax: number;
  swingLookback: number;
  requireVolume: boolean;
  require4HTrend: boolean;
  autoBreakeven: boolean;
  settledSignals: VelaCryptoSignal[];
  cpActiveTradeUntilBar: number;
  cpLastSlBar: number;
}

export interface VelaCryptoWalkForwardEvaluation {
  snapshot: VelaCryptoVwapFibSnapshot;
  vwapSeries: VelaCryptoVwapPoint[];
  activeFibZone: VelaCryptoFibZonePreview | null;
  evaluatedStartTimeMs: number;
  evaluatedEndTimeMs: number;
  nextCache?: VelaCryptoWalkForwardCache;
}

type CryptoSnapshotListener = (snapshot: VelaCryptoVwapFibSnapshot) => void;
const cryptoSnapshotListeners = new Set<CryptoSnapshotListener>();
const cryptoBgSnapshotListeners = new Set<CryptoSnapshotListener>();
let latestCryptoSnapshot: VelaCryptoVwapFibSnapshot | null = null;
let latestBgCryptoSnapshot: VelaCryptoVwapFibSnapshot | null = null;
const cryptoSnapshotsByTicker = new Map<string, VelaCryptoVwapFibSnapshot>();
const cryptoBgSnapshotsByTicker = new Map<string, VelaCryptoVwapFibSnapshot>();

export function isCryptoAssetTicker(ticker?: string, samplePrice?: number): boolean {
  const clean = normalizeVelaTickerKey(ticker);
  const profile = getPairScalpingProfile(clean, samplePrice);
  return profile.assetClass === 'CRYPTO_BTC' || profile.assetClass === 'CRYPTO_ALT';
}

export function isCryptoExecTimeframe(timeframe?: string | null): boolean {
  if (!timeframe) return false;
  const clean = String(timeframe).trim().toLowerCase();
  return clean === '30' || clean === '30m' || clean === '15' || clean === '15m';
}

export function formatCryptoCoinSymbol(ticker?: string): string {
  const clean = normalizeVelaTickerKey(ticker);
  if (clean.includes('BTC')) return 'BTC';
  if (clean.includes('ETH')) return 'ETH';
  if (clean.includes('SOL')) return 'SOL';
  return clean.replace(/(USDT|USDC|USD)$/i, '') || 'COIN';
}

export function formatUsdt(amount: number, showSign = true): string {
  if (!Number.isFinite(amount)) return '$0.00';
  const sign = amount > 0 && showSign ? '+' : amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  return `${sign}$${abs.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatCompactUsdt(amount: number): string {
  if (!Number.isFinite(amount)) return '$0';
  const sign = amount > 0 ? '+' : amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  if (abs >= 1000) return `${sign}$${(abs / 1000).toFixed(2)}k`;
  return `${sign}$${abs.toFixed(0)}`;
}

export function formatCoinQty(qty: number): string {
  if (!Number.isFinite(qty) || qty <= 0) return '0';
  if (qty >= 10) return qty.toFixed(2);
  if (qty >= 1) return qty.toFixed(3);
  if (qty >= 0.05) return qty.toFixed(4);
  return qty.toFixed(5);
}

export function computeCryptoExchangeSizing(params: {
  entry: number;
  slPct: number;
  accountCapitalUsdt: number;
  riskPercent: number;
  feePctRoundTrip: number;
  maxLeverage: number;
  sizingMode?: CryptoSizingMode;
  marginOpenPct?: number;
}): CryptoExchangeSizing {
  const {
    entry,
    slPct,
    accountCapitalUsdt,
    riskPercent,
    feePctRoundTrip,
    maxLeverage,
    sizingMode = 'MARGIN_LEVERAGE',
    marginOpenPct = 10,
  } = params;
  const safeCap = Math.max(0, Number(accountCapitalUsdt) || 0);
  const effectiveCap = safeCap > 0 ? safeCap : 100;
  const safeRiskPct = Math.min(25, Math.max(0.1, Number(riskPercent) || 1));
  const safeMarginPct = Math.min(100, Math.max(1, Number(marginOpenPct) || 10));
  const safeLev = Math.min(50, Math.max(1, Math.round(Number(maxLeverage) || 10)));
  const safeSlPct = Math.max(0.05, Number(slPct) || 1);
  const safeFeePct = Math.max(0, Number(feePctRoundTrip) || 0);
  const liqDistPct = Math.max(0.1, (1 / safeLev - CRYPTO_ISOLATED_MMR) * 100);
  const feeR = safeSlPct > 0 ? safeFeePct / safeSlPct : 0;

  let marginUsdt: number;
  let notionalUsdt: number;
  let riskUsdt: number;
  let impliedLeverage: number;
  let exceedsMaxLeverage: boolean;

  if (sizingMode === 'MARGIN_LEVERAGE') {
    marginUsdt = effectiveCap * (safeMarginPct / 100);
    notionalUsdt = marginUsdt * safeLev;
    riskUsdt = notionalUsdt * (safeSlPct / 100);
    impliedLeverage = safeLev;
    exceedsMaxLeverage = false;
  } else {
    const targetRiskUsdt = effectiveCap * (safeRiskPct / 100);
    const rawNotional = targetRiskUsdt / (safeSlPct / 100);
    const maxNotional = effectiveCap * safeLev;
    notionalUsdt = Math.min(rawNotional, maxNotional);
    marginUsdt = notionalUsdt / safeLev;
    riskUsdt = notionalUsdt * (safeSlPct / 100);
    impliedLeverage = effectiveCap > 0 ? rawNotional / effectiveCap : safeLev;
    exceedsMaxLeverage = rawNotional > maxNotional + 1e-6;
  }

  const coinQty = entry > 0 ? notionalUsdt / entry : 0;
  const estFeeUsdt = notionalUsdt * (safeFeePct / 100);
  const effectiveRiskPct = effectiveCap > 0 ? (riskUsdt / effectiveCap) * 100 : 0;
  const willLiquidateAtSl = safeSlPct >= liqDistPct;

  return {
    sizingMode,
    marginUsdt: Number(marginUsdt.toFixed(2)),
    requiredMarginUsdt: Number(marginUsdt.toFixed(2)),
    riskUsdt: Number(riskUsdt.toFixed(2)),
    effectiveRiskPct: Number(effectiveRiskPct.toFixed(2)),
    notionalUsdt: Number(notionalUsdt.toFixed(2)),
    coinQty,
    impliedLeverage: Number(impliedLeverage.toFixed(2)),
    liqDistPct: Number(liqDistPct.toFixed(2)),
    estFeeUsdt: Number(estFeeUsdt.toFixed(2)),
    feeR: Number(feeR.toFixed(3)),
    willLiquidateAtSl,
    exceedsMaxLeverage,
  };
}

function computeMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function simulateCryptoFuturesWallet(params: {
  signals: readonly VelaCryptoSignal[];
  settings: Pick<
    VelaCryptoVwapFibSettings,
    | 'sizingMode'
    | 'walletMode'
    | 'accountCapitalUsdt'
    | 'marginOpenPct'
    | 'riskPercent'
    | 'maxLeverage'
    | 'replayWrMode'
  >;
  directionFilter?: 'all' | 'long' | 'short';
  isReplay?: boolean;
  replayAnchorTimeMs?: number | null;
  includeDismissed?: boolean;
}): CryptoFuturesWalletSimulation {
  const {
    signals,
    settings,
    directionFilter = 'all',
    isReplay = false,
    replayAnchorTimeMs = null,
    includeDismissed = false,
  } = params;

  const initialCapitalUsdt = Math.max(10, Number(settings.accountCapitalUsdt) || 100);
  const safeLev = Math.min(50, Math.max(1, Math.round(Number(settings.maxLeverage) || 10)));
  const liqDistPct = Math.max(0.1, (1 / safeLev - CRYPTO_ISOLATED_MMR) * 100);
  const perSignalPnl = new Map<string, CryptoSimulatedTradePnl>();

  const eligible = [...signals]
    .filter((s) => (includeDismissed ? true : !s.isDismissed))
    .filter((s) => {
      if (directionFilter === 'long') return s.direction === 'BUY';
      if (directionFilter === 'short') return s.direction === 'SELL';
      return true;
    })
    .filter((s) => {
      if (isReplay && settings.replayWrMode === 'SESSION_RESET' && replayAnchorTimeMs !== null) {
        return (
          s.createdTimeMs >= replayAnchorTimeMs ||
          (s.closedTimeMs !== null && s.closedTimeMs >= replayAnchorTimeMs)
        );
      }
      return true;
    })
    .filter((s) => s.status === 'WIN' || s.status === 'LOSS' || s.status === 'BREAKEVEN')
    .sort((a, b) => (a.closedTimeMs ?? a.createdTimeMs) - (b.closedTimeMs ?? b.createdTimeMs));

  let equity = initialCapitalUsdt;
  let peakEquity = initialCapitalUsdt;
  let maxDrawdownUsdt = 0;
  let maxDrawdownPct = 0;
  let totalFeeUsdt = 0;
  let tradesExecuted = 0;
  let wins = 0;
  let losses = 0;
  let breakevens = 0;
  let timeExits = 0;
  let liquidations = 0;
  let tradesSkippedAfterBlown = 0;
  let isBlown = false;
  const holds: number[] = [];

  for (const sig of eligible) {
    if (settings.walletMode === 'COMPOUND' && equity < CRYPTO_MIN_OPERABLE_EQUITY_USDT) {
      isBlown = true;
      tradesSkippedAfterBlown++;
      perSignalPnl.set(sig.id, {
        signalId: sig.id,
        netPnlUsdt: 0,
        grossPnlUsdt: 0,
        feeUsdt: 0,
        marginUsdt: 0,
        notionalUsdt: 0,
        coinQty: 0,
        effectiveRiskPct: 0,
        liqDistPct: Number(liqDistPct.toFixed(2)),
        isLiquidated: false,
        equityAfterUsdt: Number(equity.toFixed(2)),
        skippedAfterBlown: true,
      });
      continue;
    }

    const baseEquity = settings.walletMode === 'COMPOUND' ? equity : initialCapitalUsdt;
    const sizing = computeCryptoExchangeSizing({
      entry: sig.entry,
      slPct: sig.slPct,
      accountCapitalUsdt: baseEquity,
      riskPercent: settings.riskPercent,
      feePctRoundTrip: sig.feePctRT,
      maxLeverage: safeLev,
      sizingMode: settings.sizingMode,
      marginOpenPct: settings.marginOpenPct,
    });

    const slTriggeredBeforeLiq = sig.status === 'LOSS' && !sig.isTimeExit;
    const adverseHitLiq =
      sig.maxAdversePct !== null && Number.isFinite(sig.maxAdversePct)
        ? sig.maxAdversePct >= liqDistPct
        : slTriggeredBeforeLiq && sig.slPct >= liqDistPct;
    const hitLiq = adverseHitLiq || (slTriggeredBeforeLiq && sig.slPct >= liqDistPct);

    let grossPnlUsdt = 0;
    let feeUsdt = 0;
    let netPnlUsdt = 0;
    let isLiquidated = false;

    if (hitLiq) {
      isLiquidated = true;
      grossPnlUsdt = -sizing.marginUsdt;
      feeUsdt = 0;
      netPnlUsdt = -sizing.marginUsdt;
      liquidations++;
    } else {
      const grossMovePct = (sig.grossR ?? 0) * sig.slPct;
      grossPnlUsdt = sizing.notionalUsdt * (grossMovePct / 100);
      feeUsdt = sizing.notionalUsdt * (Math.max(0, sig.feePctRT) / 100);
      netPnlUsdt = grossPnlUsdt - feeUsdt;
      // Isolated margin caps worst-case position loss at allocated margin
      if (netPnlUsdt < -sizing.marginUsdt) {
        netPnlUsdt = -sizing.marginUsdt;
        grossPnlUsdt = -sizing.marginUsdt;
        feeUsdt = 0;
        isLiquidated = true;
        liquidations++;
      }
    }

    totalFeeUsdt += feeUsdt;
    tradesExecuted++;
    if (sig.isTimeExit) timeExits++;
    if (sig.status === 'WIN') wins++;
    else if (sig.status === 'LOSS') losses++;
    else if (sig.status === 'BREAKEVEN') breakevens++;

    if (sig.holdHours !== null && Number.isFinite(sig.holdHours)) {
      holds.push(sig.holdHours);
    }

    equity = settings.walletMode === 'COMPOUND' ? Math.max(0, equity + netPnlUsdt) : equity + netPnlUsdt;
    if (settings.walletMode === 'COMPOUND' && equity < CRYPTO_MIN_OPERABLE_EQUITY_USDT) {
      isBlown = true;
    }

    if (equity > peakEquity) peakEquity = equity;
    const ddUsdt = peakEquity - equity;
    if (ddUsdt > maxDrawdownUsdt) maxDrawdownUsdt = ddUsdt;
    const ddPct = peakEquity > 0 ? (ddUsdt / peakEquity) * 100 : 0;
    if (ddPct > maxDrawdownPct) maxDrawdownPct = ddPct;

    perSignalPnl.set(sig.id, {
      signalId: sig.id,
      netPnlUsdt: Number(netPnlUsdt.toFixed(2)),
      grossPnlUsdt: Number(grossPnlUsdt.toFixed(2)),
      feeUsdt: Number(feeUsdt.toFixed(2)),
      marginUsdt: sizing.marginUsdt,
      notionalUsdt: sizing.notionalUsdt,
      coinQty: sizing.coinQty,
      effectiveRiskPct: sizing.effectiveRiskPct,
      liqDistPct: sizing.liqDistPct,
      isLiquidated,
      equityAfterUsdt: Number(equity.toFixed(2)),
      skippedAfterBlown: false,
    });
  }

  const netProfitUsdt = equity - initialCapitalUsdt;
  const roiPct = initialCapitalUsdt > 0 ? (netProfitUsdt / initialCapitalUsdt) * 100 : 0;
  const avgHoldHours = holds.length > 0 ? holds.reduce((a, b) => a + b, 0) / holds.length : 0;
  const medianHoldHours = computeMedian(holds);
  const maxHoldHoursObserved = holds.length > 0 ? Math.max(...holds) : 0;

  return {
    initialCapitalUsdt: Number(initialCapitalUsdt.toFixed(2)),
    endingEquityUsdt: Number(equity.toFixed(2)),
    netProfitUsdt: Number(netProfitUsdt.toFixed(2)),
    roiPct: Number(roiPct.toFixed(1)),
    maxDrawdownUsdt: Number(maxDrawdownUsdt.toFixed(2)),
    maxDrawdownPct: Number(maxDrawdownPct.toFixed(1)),
    totalFeeUsdt: Number(totalFeeUsdt.toFixed(2)),
    tradesExecuted,
    wins,
    losses,
    breakevens,
    timeExits,
    liquidations,
    tradesSkippedAfterBlown,
    isBlown,
    avgHoldHours: Number(avgHoldHours.toFixed(1)),
    medianHoldHours: Number(medianHoldHours.toFixed(1)),
    maxHoldHoursObserved: Number(maxHoldHoursObserved.toFixed(1)),
    perSignalPnl,
  };
}

export function getLatestVelaCryptoVwapFibSnapshot(
  ticker?: string
): VelaCryptoVwapFibSnapshot | null {
  if (ticker) {
    return cryptoSnapshotsByTicker.get(normalizeVelaTickerKey(ticker)) ?? null;
  }
  return latestCryptoSnapshot;
}

export function getLatestBgVelaCryptoSnapshot(ticker?: string): VelaCryptoVwapFibSnapshot | null {
  if (ticker) {
    return cryptoBgSnapshotsByTicker.get(normalizeVelaTickerKey(ticker)) ?? null;
  }
  return latestBgCryptoSnapshot;
}

export function subscribeVelaCryptoVwapFibSnapshot(listener: CryptoSnapshotListener): () => void {
  cryptoSnapshotListeners.add(listener);
  if (latestCryptoSnapshot) {
    try {
      listener(latestCryptoSnapshot);
    } catch {
      // ignore
    }
  }
  return () => {
    cryptoSnapshotListeners.delete(listener);
  };
}

export function subscribeBgVelaCryptoVwapFibSnapshot(
  listener: CryptoSnapshotListener
): () => void {
  cryptoBgSnapshotListeners.add(listener);
  if (latestBgCryptoSnapshot) {
    try {
      listener(latestBgCryptoSnapshot);
    } catch {
      // ignore
    }
  }
  return () => {
    cryptoBgSnapshotListeners.delete(listener);
  };
}

function publishBgCryptoSnapshot(snapshot: VelaCryptoVwapFibSnapshot): void {
  latestBgCryptoSnapshot = snapshot;
  cryptoBgSnapshotsByTicker.set(normalizeVelaTickerKey(snapshot.ticker), snapshot);
  for (const listener of cryptoBgSnapshotListeners) {
    try {
      listener(snapshot);
    } catch {
      // ignore
    }
  }
}

function publishCryptoSnapshot(snapshot: VelaCryptoVwapFibSnapshot): void {
  latestCryptoSnapshot = snapshot;
  cryptoSnapshotsByTicker.set(normalizeVelaTickerKey(snapshot.ticker), snapshot);
  for (const listener of cryptoSnapshotListeners) {
    try {
      listener(snapshot);
    } catch {
      // ignore
    }
  }
  if (snapshot.isCryptoExecTf && !snapshot.isReplay) {
    publishBgCryptoSnapshot(snapshot);
  }
}

function sanitizeHexColor(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^#[0-9a-f]{6}$/i.test(val.trim())) {
    return val.trim().toUpperCase();
  }
  return fallback;
}

function clampInt(val: unknown, fallback: number, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function clampFloat(
  val: unknown,
  fallback: number,
  min: number,
  max: number,
  decimals = 2
): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  const clamped = Math.min(max, Math.max(min, n));
  const factor = Math.pow(10, decimals);
  return Math.round(clamped * factor) / factor;
}

function hexToRgba(hex: string, alphaPct: number): string {
  const clean = sanitizeHexColor(hex, '#0EA5E9').slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const a = Math.min(1, Math.max(0, alphaPct / 100));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`;
}

export function normalizeVelaCryptoVwapFibSettings(
  partial?: Partial<VelaCryptoVwapFibSettings> | Record<string, unknown> | null
): VelaCryptoVwapFibSettings {
  const src = (partial ?? {}) as Record<string, unknown>;
  const targetRaw = src.defaultTarget;
  const defaultTarget: VelaPositionTargetMode =
    targetRaw === 'TP1' || targetRaw === 'TP2' || targetRaw === 'TP_MAX'
      ? targetRaw
      : DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.defaultTarget;

  const replayWrRaw = src.replayWrMode;
  const replayWrMode: VelaReplayWrMode =
    replayWrRaw === 'SESSION_RESET' || replayWrRaw === 'CUMULATIVE'
      ? replayWrRaw
      : DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.replayWrMode;

  const execRaw = src.executionMode;
  const executionMode: CryptoOrderExecutionMode =
    execRaw === 'LIMIT_MAKER' || execRaw === 'MARKET_TAKER'
      ? execRaw
      : DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.executionMode;

  const feeDefault = CRYPTO_DEFAULT_FEE_RT_PCT[executionMode];
  const feePctRoundTrip = clampFloat(src.feePctRoundTrip, feeDefault, 0, 0.4, 3);

  const minSlPct = clampFloat(
    src.minSlPct,
    DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.minSlPct,
    0.3,
    1.5,
    1
  );
  const maxSlRaw = clampFloat(
    src.maxSlPct,
    DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.maxSlPct,
    1.5,
    8.0,
    1
  );
  const maxSlPct = Math.max(minSlPct + 0.5, maxSlRaw);

  const fibMin = clampFloat(src.fibMin, DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.fibMin, 0.35, 0.65, 3);
  const fibMaxRaw = clampFloat(src.fibMax, DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.fibMax, 0.6, 0.82, 3);
  const fibMax = Math.max(fibMin + 0.1, fibMaxRaw);

  const require4H =
    typeof src.require4HTrend === 'boolean'
      ? src.require4HTrend
      : typeof src.require1HTrend === 'boolean'
        ? src.require1HTrend
        : DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.require4HTrend;

  const sizingRaw = src.sizingMode;
  const sizingMode: CryptoSizingMode =
    sizingRaw === 'MARGIN_LEVERAGE' || sizingRaw === 'RISK_PERCENT'
      ? sizingRaw
      : DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.sizingMode;

  const walletRaw = src.walletMode;
  const walletMode: CryptoWalletMode =
    walletRaw === 'COMPOUND' || walletRaw === 'FIXED'
      ? walletRaw
      : DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.walletMode;

  const rawHold = Number(src.maxHoldHours);
  const maxHoldHours = Number.isFinite(rawHold)
    ? (CRYPTO_MAX_HOLD_OPTIONS as readonly number[]).includes(Math.round(rawHold))
      ? Math.round(rawHold)
      : clampInt(rawHold, DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.maxHoldHours, 0, 48)
    : DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.maxHoldHours;

  return {
    defaultTarget,
    replayWrMode,
    executionMode,
    feePctRoundTrip,
    limitExpiryBars: clampInt(
      src.limitExpiryBars,
      DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.limitExpiryBars,
      2,
      12
    ),
    maxHoldHours,
    sizingMode,
    walletMode,
    accountCapitalUsdt: clampFloat(
      src.accountCapitalUsdt,
      DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.accountCapitalUsdt,
      10,
      1_000_000,
      0
    ),
    marginOpenPct: clampFloat(
      src.marginOpenPct,
      DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.marginOpenPct,
      1,
      100,
      1
    ),
    riskPercent: clampFloat(
      src.riskPercent,
      DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.riskPercent,
      0.25,
      10,
      2
    ),
    maxLeverage: clampInt(src.maxLeverage, DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.maxLeverage, 1, 50),
    minSlPct,
    maxSlPct,
    fibMin,
    fibMax,
    swingLookback: clampInt(
      src.swingLookback,
      DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.swingLookback,
      16,
      36
    ),
    requireVolume:
      typeof src.requireVolume === 'boolean'
        ? src.requireVolume
        : DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.requireVolume,
    require4HTrend: require4H,
    autoBreakeven:
      typeof src.autoBreakeven === 'boolean'
        ? src.autoBreakeven
        : DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.autoBreakeven,
    showNetUsdt:
      typeof src.showNetUsdt === 'boolean'
        ? src.showNetUsdt
        : typeof src.showProfitUsd === 'boolean'
          ? src.showProfitUsd
          : DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.showNetUsdt,
    showVwapLine:
      typeof src.showVwapLine === 'boolean'
        ? src.showVwapLine
        : DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.showVwapLine,
    showFibZone:
      typeof src.showFibZone === 'boolean'
        ? src.showFibZone
        : DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.showFibZone,
    showPositionBoxes:
      typeof src.showPositionBoxes === 'boolean'
        ? src.showPositionBoxes
        : DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.showPositionBoxes,
    showHistoricalClosedBoxes:
      typeof src.showHistoricalClosedBoxes === 'boolean'
        ? src.showHistoricalClosedBoxes
        : DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.showHistoricalClosedBoxes,
    showWrHud:
      typeof src.showWrHud === 'boolean'
        ? src.showWrHud
        : DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.showWrHud,
    maxVisibleSignals: clampInt(
      src.maxVisibleSignals,
      DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.maxVisibleSignals,
      5,
      60
    ),
    vwapColor: sanitizeHexColor(src.vwapColor, DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.vwapColor),
    fibZoneColor: sanitizeHexColor(
      src.fibZoneColor,
      DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.fibZoneColor
    ),
    tpColor: sanitizeHexColor(src.tpColor, DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.tpColor),
    slColor: sanitizeHexColor(src.slColor, DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.slColor),
    tpUnfilledOpacity: clampInt(
      src.tpUnfilledOpacity,
      DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.tpUnfilledOpacity,
      8,
      45
    ),
    tpFilledOpacity: clampInt(
      src.tpFilledOpacity,
      DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.tpFilledOpacity,
      30,
      85
    ),
    slUnfilledOpacity: clampInt(
      src.slUnfilledOpacity,
      DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.slUnfilledOpacity,
      8,
      45
    ),
    slFilledOpacity: clampInt(
      src.slFilledOpacity,
      DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.slFilledOpacity,
      30,
      85
    ),
  };
}

export function loadVelaCryptoVwapFibSettings(): VelaCryptoVwapFibSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS };
  try {
    const raw = window.localStorage.getItem(VELA_CRYPTO_VWAP_FIB_CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS };
    return normalizeVelaCryptoVwapFibSettings(JSON.parse(raw) as Record<string, unknown>);
  } catch {
    return { ...DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS };
  }
}

export function saveVelaCryptoVwapFibSettings(settings: VelaCryptoVwapFibSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      VELA_CRYPTO_VWAP_FIB_CONFIG_STORAGE_KEY,
      JSON.stringify(normalizeVelaCryptoVwapFibSettings(settings))
    );
  } catch {
    // ignore storage errors
  }
}

export function loadVelaCryptoVwapFibEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(VELA_CRYPTO_VWAP_FIB_ENABLED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveVelaCryptoVwapFibEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      VELA_CRYPTO_VWAP_FIB_ENABLED_STORAGE_KEY,
      enabled ? 'true' : 'false'
    );
  } catch {
    // ignore storage errors
  }
}

export function loadDismissedVelaCryptoSignalIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(VELA_CRYPTO_VWAP_FIB_DISMISSED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((s): s is string => typeof s === 'string').slice(-300)
      : [];
  } catch {
    return [];
  }
}

export function saveDismissedVelaCryptoSignalIds(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    const unique = Array.from(new Set(ids)).slice(-300);
    window.localStorage.setItem(VELA_CRYPTO_VWAP_FIB_DISMISSED_STORAGE_KEY, JSON.stringify(unique));
  } catch {
    // ignore storage errors
  }
}

export function cryptoVwapFibSettingsToVelaInputs(
  settings: VelaCryptoVwapFibSettings,
  dismissedIds: string[],
  syncRevision: number
): Record<string, InputValue> {
  return {
    defaultTarget: settings.defaultTarget,
    replayWrMode: settings.replayWrMode,
    executionMode: settings.executionMode,
    feePctRoundTrip: settings.feePctRoundTrip,
    limitExpiryBars: settings.limitExpiryBars,
    maxHoldHours: settings.maxHoldHours,
    sizingMode: settings.sizingMode,
    walletMode: settings.walletMode,
    accountCapitalUsdt: settings.accountCapitalUsdt,
    marginOpenPct: settings.marginOpenPct,
    riskPercent: settings.riskPercent,
    maxLeverage: settings.maxLeverage,
    minSlPct: settings.minSlPct,
    maxSlPct: settings.maxSlPct,
    fibMin: settings.fibMin,
    fibMax: settings.fibMax,
    swingLookback: settings.swingLookback,
    requireVolume: settings.requireVolume,
    require4HTrend: settings.require4HTrend,
    autoBreakeven: settings.autoBreakeven,
    showNetUsdt: settings.showNetUsdt,
    showVwapLine: settings.showVwapLine,
    showFibZone: settings.showFibZone,
    showPositionBoxes: settings.showPositionBoxes,
    showHistoricalClosedBoxes: settings.showHistoricalClosedBoxes,
    showWrHud: settings.showWrHud,
    maxVisibleSignals: settings.maxVisibleSignals,
    vwapColor: settings.vwapColor,
    fibZoneColor: settings.fibZoneColor,
    tpColor: settings.tpColor,
    slColor: settings.slColor,
    tpUnfilledOpacity: settings.tpUnfilledOpacity,
    tpFilledOpacity: settings.tpFilledOpacity,
    slUnfilledOpacity: settings.slUnfilledOpacity,
    slFilledOpacity: settings.slFilledOpacity,
    dismissedCsv: dismissedIds.join(','),
    syncRevision,
  };
}

function emptyStatsBucket(): VelaWrStatsBucket {
  return {
    totalDetected: 0,
    filled: 0,
    wins: 0,
    losses: 0,
    breakevens: 0,
    running: 0,
    pending: 0,
    expired: 0,
    winRatePct: null,
    netR: 0,
    netPips: 0,
    netProfitUsdPerLot: 0,
  };
}

function computeStatsBucket(
  signals: VelaCryptoSignal[],
  settings: VelaCryptoVwapFibSettings
): VelaWrStatsBucket {
  const b = emptyStatsBucket();
  const wallet = simulateCryptoFuturesWallet({
    signals,
    settings,
    includeDismissed: true,
  });
  b.totalDetected = signals.length;
  for (const s of signals) {
    if (s.status === 'WIN') {
      b.filled++;
      b.wins++;
      const netR = s.rMultiple ?? s.rr - s.feeR;
      b.netR += netR;
      b.netPips += s.pips ?? 0;
    } else if (s.status === 'LOSS') {
      b.filled++;
      b.losses++;
      const netR = s.rMultiple ?? -1 - s.feeR;
      b.netR += netR;
      b.netPips += s.pips ?? -s.slPips;
    } else if (s.status === 'BREAKEVEN') {
      b.filled++;
      b.breakevens++;
      const netR = s.rMultiple ?? -s.feeR;
      b.netR += netR;
      b.netPips += s.pips ?? 0;
    } else if (s.status === 'RUNNING') {
      b.filled++;
      b.running++;
    } else if (s.status === 'PENDING') {
      b.pending++;
    } else if (s.status === 'EXPIRED' || s.status === 'INVALIDATED') {
      b.expired++;
    }
  }
  const decisive = b.wins + b.losses;
  b.winRatePct = decisive > 0 ? Number(((b.wins / decisive) * 100).toFixed(1)) : null;
  b.netR = Number(b.netR.toFixed(2));
  b.netPips = Math.round(b.netPips);
  b.netProfitUsdPerLot = wallet.netProfitUsdt;
  return b;
}

function buildExtendedMetrics(
  signals: VelaCryptoSignal[],
  settings: VelaCryptoVwapFibSettings
): VelaCryptoExtendedMetrics {
  const closed = [...signals]
    .filter((s) => s.status === 'WIN' || s.status === 'LOSS' || s.status === 'BREAKEVEN')
    .sort((a, b) => a.createdTimeMs - b.createdTimeMs);

  let grossR = 0;
  let totalFeeR = 0;
  let netR = 0;
  let grossWinR = 0;
  let grossLossR = 0;
  let eq = 0;
  let peak = 0;
  let maxDd = 0;
  let slSum = 0;
  let timeExitCount = 0;
  const holdValues: number[] = [];

  for (const s of closed) {
    const g = s.grossR ?? 0;
    const f = s.feeR ?? 0;
    const nR = s.rMultiple ?? g - f;
    grossR += g;
    totalFeeR += f;
    netR += nR;
    if (nR > 0) grossWinR += nR;
    else if (nR < 0) grossLossR += Math.abs(nR);
    eq += nR;
    if (eq > peak) peak = eq;
    if (peak - eq > maxDd) maxDd = peak - eq;
    slSum += s.slPct;
    if (s.isTimeExit) timeExitCount++;
    if (s.holdHours !== null && Number.isFinite(s.holdHours)) holdValues.push(s.holdHours);
  }

  const count = closed.length;
  const avgHoldHours =
    holdValues.length > 0 ? holdValues.reduce((a, b) => a + b, 0) / holdValues.length : 0;
  const medianHoldHours = computeMedian(holdValues);
  const maxHoldHoursObserved = holdValues.length > 0 ? Math.max(...holdValues) : 0;

  return {
    grossR: Number(grossR.toFixed(2)),
    totalFeeR: Number(totalFeeR.toFixed(2)),
    netR: Number(netR.toFixed(2)),
    profitFactor: grossLossR > 0 ? Number((grossWinR / grossLossR).toFixed(2)) : grossWinR > 0 ? 99 : 0,
    avgSlPct: count > 0 ? Number((slSum / count).toFixed(2)) : 0,
    avgFeeRPerTrade: count > 0 ? Number((totalFeeR / count).toFixed(3)) : 0,
    maxDrawdownR: Number(maxDd.toFixed(2)),
    timeExitCount,
    avgHoldHours: Number(avgHoldHours.toFixed(1)),
    medianHoldHours: Number(medianHoldHours.toFixed(1)),
    maxHoldHoursObserved: Number(maxHoldHoursObserved.toFixed(1)),
    feePctRoundTrip: settings.feePctRoundTrip,
    executionMode: settings.executionMode,
  };
}

function buildDirectionalStats(
  signals: VelaCryptoSignal[],
  settings: VelaCryptoVwapFibSettings
): {
  all: VelaWrStatsBucket;
  long: VelaWrStatsBucket;
  short: VelaWrStatsBucket;
} {
  return {
    all: computeStatsBucket(signals, settings),
    long: computeStatsBucket(signals.filter((s) => s.direction === 'BUY'), settings),
    short: computeStatsBucket(signals.filter((s) => s.direction === 'SELL'), settings),
  };
}

function resolveTargetMultAndLabel(mode: VelaPositionTargetMode): { mult: number; label: string } {
  if (mode === 'TP1') return { mult: 1.5, label: 'TP1' };
  if (mode === 'TP_MAX') return { mult: 2.5, label: 'TP3' };
  return { mult: 2.0, label: 'TP2' };
}

function resolveCryptoDecimals(ticker: string, refPrice: number): number {
  const clean = normalizeVelaTickerKey(ticker);
  if (clean.includes('BTC') || clean.includes('ETH') || clean.includes('SOL') || refPrice >= 20) {
    return 2;
  }
  if (refPrice >= 1) return 4;
  return 5;
}

function formatTfLabel(tf: string): string {
  const clean = String(tf).trim().toLowerCase();
  if (clean === '15' || clean === '15m') return 'M15';
  if (clean === '30' || clean === '30m') return 'M30';
  return clean.toUpperCase();
}

export function evaluateVelaCryptoVwapFibWalkForward(params: {
  bars: readonly OHLCV[];
  ticker: string;
  timeframe: string;
  isReplay: boolean;
  replayAnchorTimeMs: number | null;
  settings: VelaCryptoVwapFibSettings;
  dismissedIds: Set<string>;
  viewportRange?: { from: number; to: number } | null;
  cache?: VelaCryptoWalkForwardCache | null;
}): VelaCryptoWalkForwardEvaluation {
  const {
    bars,
    ticker,
    timeframe,
    isReplay,
    replayAnchorTimeMs,
    settings,
    dismissedIds,
    viewportRange,
  } = params;

  const cleanTicker = normalizeVelaTickerKey(ticker);
  const lastPrice = bars.length > 0 ? bars[bars.length - 1].close : null;
  const supported = isCryptoAssetTicker(cleanTicker, lastPrice ?? undefined);
  const execTf = isCryptoExecTimeframe(timeframe);
  const dollarSpec = getPairDollarSpec(cleanTicker, lastPrice);
  const pipValuePerStdLotUsd = dollarSpec.pipValuePerStdLotUsd;
  const emptyMetrics = buildExtendedMetrics([], settings);

  if (!supported || !execTf || bars.length < 180) {
    return {
      snapshot: {
        ticker: cleanTicker,
        timeframe,
        isSupportedTicker: supported,
        isCryptoExecTf: execTf,
        isScalpingTf: execTf,
        barCount: bars.length,
        lastBarTimeMs: bars.length > 0 ? bars[bars.length - 1].time : null,
        lastPrice,
        pipValuePerStdLotUsd,
        isReplay,
        replayAnchorTimeMs,
        replayWrMode: settings.replayWrMode,
        htfTrendBias: 'NEUTRAL',
        dailyVwap: null,
        priceVsVwap: 'AT',
        executionMode: settings.executionMode,
        feePctRoundTrip: settings.feePctRoundTrip,
        maxHoldHours: settings.maxHoldHours,
        signals: [],
        dismissedCount: 0,
        stats: buildDirectionalStats([], settings),
        filteredStats: buildDirectionalStats([], settings),
        metrics: emptyMetrics,
        filteredMetrics: emptyMetrics,
        isSimMode: !isReplay && isBtcSimTicker(cleanTicker) && loadBtcSimState().enabled,
        updatedAt: Date.now(),
      },
      vwapSeries: [],
      activeFibZone: null,
      evaluatedStartTimeMs: bars[0]?.time ?? 0,
      evaluatedEndTimeMs: bars[bars.length - 1]?.time ?? 0,
    };
  }

  let startIdx = Math.max(0, bars.length - MAX_EVAL_BARS);
  const endIdx = bars.length - 1;
  if (viewportRange && Number.isFinite(viewportRange.from) && Number.isFinite(viewportRange.to)) {
    const spanLimit = isReplay ? MAX_REPLAY_SPAN_BARS : MAX_EVAL_BARS;
    let firstVis = endIdx;
    for (let i = 0; i <= endIdx; i++) {
      if (bars[i].time >= viewportRange.from) {
        firstVis = i;
        break;
      }
    }
    const desiredStart = Math.max(0, firstVis - 400);
    if (desiredStart < startIdx && endIdx - desiredStart + 1 <= spanLimit) {
      startIdx = desiredStart;
    }
  }

  const winBars = bars.slice(startIdx, endIdx + 1);
  const n = winBars.length;
  const decimals = resolveCryptoDecimals(cleanTicker, lastPrice ?? 100);
  const roundP = (p: number) => Number(p.toFixed(decimals));
  const pipUnit = dollarSpec.pipUnit;
  const tfLabel = formatTfLabel(timeframe);

  // 1. Causal Technical Series across winBars[0 .. n - 1]
  //    - Daily UTC VWAP
  //    - ATR(14)
  //    - Volume EMA(20)
  //    - Strictly Closed 4H EMA(20) & EMA(50)
  const atr14 = new Array<number>(n).fill(0);
  const vwapArr = new Array<number>(n).fill(0);
  const utcDayArr = new Array<number>(n).fill(0);
  const volMa20 = new Array<number>(n).fill(0);
  const h4Closes: number[] = [];
  const h4IdxMap = new Array<number>(n).fill(-1);

  let curH4Start = -1;
  let curH4Close = 0;
  let atrSum = 0;
  let curDay = -1;
  let pvSum = 0;
  let vSum = 0;
  const alphaVol = 2 / 21;
  let emaVol = 0;

  for (let i = 0; i < n; i++) {
    const b = winBars[i];
    const tp = (b.high + b.low + b.close) / 3;
    const day = Math.floor(b.time / DAY_MS);
    utcDayArr[i] = day;
    if (day !== curDay) {
      curDay = day;
      pvSum = 0;
      vSum = 0;
    }
    const vol = Math.max(0, Number(b.volume) || 0);
    pvSum += tp * vol;
    vSum += vol;
    vwapArr[i] = vSum > 0 ? pvSum / vSum : tp;

    if (i === 0) {
      atr14[i] = Math.max(b.high - b.low, tp * 0.0005);
      emaVol = vol;
    } else {
      const prevClose = winBars[i - 1].close;
      const tr = Math.max(
        b.high - b.low,
        Math.abs(b.high - prevClose),
        Math.abs(b.low - prevClose)
      );
      if (i < 14) {
        atrSum += tr;
        atr14[i] = i === 13 ? (atrSum + (winBars[0].high - winBars[0].low)) / 14 : tr;
      } else {
        atr14[i] = (atr14[i - 1] * 13 + tr) / 14;
      }
      emaVol = vol * alphaVol + emaVol * (1 - alphaVol);
    }
    volMa20[i] = emaVol;

    const h4Start = Math.floor(b.time / H4_MS) * H4_MS;
    if (curH4Start === -1) {
      curH4Start = h4Start;
      curH4Close = b.close;
    } else if (h4Start !== curH4Start) {
      h4Closes.push(curH4Close);
      curH4Start = h4Start;
      curH4Close = b.close;
    } else {
      curH4Close = b.close;
    }
    // Strictly closed 4H bar index (never uses current forming 4H candle)
    h4IdxMap[i] = h4Closes.length - 1;
  }

  const h4Count = h4Closes.length;
  const h4Ema20 = new Array<number>(h4Count).fill(0);
  const h4Ema50 = new Array<number>(h4Count).fill(0);
  const a20 = 2 / 21;
  const a50 = 2 / 51;
  for (let h = 0; h < h4Count; h++) {
    if (h === 0) {
      h4Ema20[h] = h4Closes[h];
      h4Ema50[h] = h4Closes[h];
    } else {
      h4Ema20[h] = h4Closes[h] * a20 + h4Ema20[h - 1] * (1 - a20);
      h4Ema50[h] = h4Closes[h] * a50 + h4Ema50[h - 1] * (1 - a50);
    }
  }

  const getHtfBiasAt = (idx: number): CryptoFibBiasDirection => {
    const hIdx = h4IdxMap[idx];
    if (hIdx < 35 || hIdx >= h4Count) return 'NEUTRAL';
    if (h4Ema20[hIdx] > h4Ema50[hIdx]) return 'BULLISH';
    if (h4Ema20[hIdx] < h4Ema50[hIdx]) return 'BEARISH';
    return 'NEUTRAL';
  };

  // Build VWAP series for charting (last ~320 bars in window)
  const vwapStart = Math.max(0, n - 320);
  const vwapSeries: VelaCryptoVwapPoint[] = [];
  for (let i = vwapStart; i < n; i++) {
    vwapSeries.push({
      barIndex: startIdx + i,
      timeMs: winBars[i].time,
      utcDay: utcDayArr[i],
      value: roundP(vwapArr[i]),
    });
  }

  // 2. Check incremental checkpoint cache
  const cacheIn = params.cache;
  const midIdx = Math.floor((startIdx + endIdx) / 2);
  let canResume = false;
  if (
    cacheIn &&
    cacheIn.ticker === cleanTicker &&
    cacheIn.timeframe === timeframe &&
    cacheIn.isSupportedTicker === supported &&
    cacheIn.execTf === execTf &&
    cacheIn.isReplay === isReplay &&
    cacheIn.startIdx === startIdx &&
    cacheIn.endIdx <= endIdx &&
    cacheIn.cp >= 0 &&
    cacheIn.cp < n - 1 &&
    cacheIn.defaultTarget === settings.defaultTarget &&
    cacheIn.executionMode === settings.executionMode &&
    cacheIn.feePctRoundTrip === settings.feePctRoundTrip &&
    cacheIn.limitExpiryBars === settings.limitExpiryBars &&
    cacheIn.maxHoldHours === settings.maxHoldHours &&
    cacheIn.minSlPct === settings.minSlPct &&
    cacheIn.maxSlPct === settings.maxSlPct &&
    cacheIn.fibMin === settings.fibMin &&
    cacheIn.fibMax === settings.fibMax &&
    cacheIn.swingLookback === settings.swingLookback &&
    cacheIn.requireVolume === settings.requireVolume &&
    cacheIn.require4HTrend === settings.require4HTrend &&
    cacheIn.autoBreakeven === settings.autoBreakeven &&
    bars[startIdx]?.time === cacheIn.startBarTimeMs &&
    bars[startIdx]?.close === cacheIn.startBarClose &&
    bars[cacheIn.midIdx]?.time === cacheIn.midBarTimeMs &&
    bars[cacheIn.midIdx]?.close === cacheIn.midBarClose &&
    winBars[cacheIn.cp]?.time === cacheIn.cpBarTimeMs &&
    winBars[cacheIn.cp]?.close === cacheIn.cpBarClose
  ) {
    canResume = true;
  }

  const targetMeta = resolveTargetMultAndLabel(settings.defaultTarget);
  const minScanStart = Math.max(settings.swingLookback + 2, 200);
  const signals: VelaCryptoSignal[] = canResume && cacheIn ? [...cacheIn.settledSignals] : [];
  let activeTradeUntilBar = canResume && cacheIn ? cacheIn.cpActiveTradeUntilBar : -1;
  let lastSlBar = canResume && cacheIn ? cacheIn.cpLastSlBar : -999;
  const loopStart = canResume && cacheIn ? Math.max(minScanStart, cacheIn.cp + 1) : minScanStart;

  const safeCpCeiling = n - (settings.limitExpiryBars + 8);
  let nextCp = canResume && cacheIn ? cacheIn.cp : -1;
  let nextCpSignalsCount = signals.length;
  let nextCpActiveUntil = activeTradeUntilBar;
  let nextCpLastSlBar = lastSlBar;

  const barDurationMs = Math.max(60_000, getTimeframeDurationMs(timeframe));
  const maxHoldBars =
    settings.maxHoldHours > 0
      ? Math.max(1, Math.round((settings.maxHoldHours * 3_600_000) / barDurationMs))
      : Infinity;
  const isLimitMode = settings.executionMode === 'LIMIT_MAKER';

  for (let i = loopStart; i <= n - 2; i++) {
    if (i <= activeTradeUntilBar) continue;
    if (i - lastSlBar < POST_SL_COOLDOWN_BARS) continue;

    const bar = winBars[i];
    const prev = winBars[i - 1];
    const atr = atr14[i];
    if (atr <= 0) continue;

    if (settings.requireVolume && volMa20[i] > 0) {
      const vol = Math.max(0, Number(bar.volume) || 0);
      if (vol < volMa20[i] * 0.8) continue;
    }

    const htfBias = getHtfBiasAt(i);
    if (settings.require4HTrend && htfBias === 'NEUTRAL') continue;

    const bullBias =
      (!settings.require4HTrend || htfBias === 'BULLISH') && bar.close > vwapArr[i];
    const bearBias =
      (!settings.require4HTrend || htfBias === 'BEARISH') && bar.close < vwapArr[i];
    if (!bullBias && !bearBias) continue;

    // Scan swing impulse strictly before bar `i`
    let swHi = -Infinity;
    let swLo = Infinity;
    let hiIdx = i - 1;
    let loIdx = i - 1;
    const lookStart = Math.max(0, i - settings.swingLookback);
    for (let k = lookStart; k < i; k++) {
      if (winBars[k].high > swHi) {
        swHi = winBars[k].high;
        hiIdx = k;
      }
      if (winBars[k].low < swLo) {
        swLo = winBars[k].low;
        loIdx = k;
      }
    }

    const leg = swHi - swLo;
    if (leg < atr * MIN_IMPULSE_ATR_MULT) continue;

    let direction: 'BUY' | 'SELL' | null = null;
    let fibMinLevel = 0;
    let fibMaxLevel = 0;

    if (bullBias && loIdx < hiIdx) {
      fibMinLevel = swHi - leg * settings.fibMin;
      fibMaxLevel = swHi - leg * settings.fibMax;
      if (
        prev.low <= fibMinLevel &&
        bar.low >= fibMaxLevel - atr * 0.3 &&
        bar.close > bar.open &&
        bar.close > prev.high
      ) {
        direction = 'BUY';
      }
    } else if (bearBias && hiIdx < loIdx) {
      fibMinLevel = swLo + leg * settings.fibMin;
      fibMaxLevel = swLo + leg * settings.fibMax;
      if (
        prev.high >= fibMinLevel &&
        bar.high <= fibMaxLevel + atr * 0.3 &&
        bar.close < bar.open &&
        bar.close < prev.low
      ) {
        direction = 'SELL';
      }
    }

    if (!direction) continue;

    const isBuy = direction === 'BUY';
    const orderKind: 'LIMIT' | 'MARKET' = isLimitMode ? 'LIMIT' : 'MARKET';
    const sigId = `crypto_vf_${tfLabel}_${cleanTicker}_${direction}_${orderKind}_${bar.time}`;

    // Determine entry price & fill bar causally
    let entry = roundP(isLimitMode ? (bar.open + bar.close) / 2 : winBars[i + 1].open);
    let fillBar: number | null = isLimitMode ? null : i + 1;
    let isExpiredLimit = false;

    if (isLimitMode) {
      const lastWaitBar = Math.min(n - 1, i + settings.limitExpiryBars);
      for (let m = i + 1; m <= lastWaitBar; m++) {
        const mb = winBars[m];
        if (isBuy ? mb.low <= entry : mb.high >= entry) {
          fillBar = m;
          break;
        }
      }
      if (fillBar === null) {
        if (i + settings.limitExpiryBars <= n - 1) {
          isExpiredLimit = true;
        }
      }
    }

    if (!Number.isFinite(entry) || entry <= 0) continue;

    // Structural Pullback SL anchored strictly to the pullback candle pair + ATR buffer
    const pbLow = Math.min(prev.low, bar.low);
    const pbHigh = Math.max(prev.high, bar.high);
    const rawStructuralDist = isBuy ? entry - pbLow + atr * 0.35 : pbHigh - entry + atr * 0.35;
    const minAllowedDist = Math.max(entry * (settings.minSlPct / 100), atr * 1.8);
    const maxAllowedDist = entry * (settings.maxSlPct / 100);
    if (minAllowedDist > maxAllowedDist || rawStructuralDist > maxAllowedDist) continue;

    const riskDist = Math.min(maxAllowedDist, Math.max(minAllowedDist, rawStructuralDist));
    const stopLoss = roundP(isBuy ? entry - riskDist : entry + riskDist);
    const risk = Math.abs(entry - stopLoss);
    if (risk <= 0) continue;

    const tp1 = roundP(isBuy ? entry + risk * 1.5 : entry - risk * 1.5);
    const tp2 = roundP(isBuy ? entry + risk * 2.0 : entry - risk * 2.0);
    const tpMax = roundP(isBuy ? entry + risk * 2.5 : entry - risk * 2.5);
    const activeTarget =
      settings.defaultTarget === 'TP1'
        ? tp1
        : settings.defaultTarget === 'TP_MAX'
          ? tpMax
          : tp2;

    if (isBuy ? stopLoss >= entry || activeTarget <= entry : stopLoss <= entry || activeTarget >= entry) {
      continue;
    }

    const slPips = Math.max(1, Math.round(risk / pipUnit));
    const slPct = Number(((risk / entry) * 100).toFixed(2));
    const feeR = slPct > 0 ? Number((settings.feePctRoundTrip / slPct).toFixed(3)) : 0;

    // Track expired limit without blocking the next valid setup
    if (isExpiredLimit) {
      continue;
    }

    let status: VelaSignalLifecycleStatus = fillBar === null ? 'PENDING' : 'RUNNING';
    const filledBarIndex = fillBar !== null ? startIdx + fillBar : null;
    const filledTimeMs = fillBar !== null ? winBars[fillBar].time : null;
    let closedBarIndex: number | null = null;
    let closedTimeMs: number | null = null;
    let filledReachPrice: number | null = fillBar !== null ? entry : null;
    let grossR: number | null = null;
    let rMultiple: number | null = null;
    let pips: number | null = null;
    let profitUsdPerLot: number | null = null;
    let holdHours: number | null = null;
    let isTimeExit = false;
    let maxAdversePct: number | null = fillBar !== null ? 0 : null;
    let movedToBe = false;

    if (fillBar !== null) {
      const beTriggerDist = risk * 1.0;
      const baseSizing = computeCryptoExchangeSizing({
        entry,
        slPct,
        accountCapitalUsdt: settings.accountCapitalUsdt,
        riskPercent: settings.riskPercent,
        feePctRoundTrip: settings.feePctRoundTrip,
        maxLeverage: settings.maxLeverage,
        sizingMode: settings.sizingMode,
        marginOpenPct: settings.marginOpenPct,
      });
      const fillOpenTimeMs = winBars[fillBar].time;

      for (let j = fillBar; j < n; j++) {
        const cb = winBars[j];
        const slPrice = movedToBe ? entry : stopLoss;

        if (isBuy) {
          if (filledReachPrice === null || cb.high > filledReachPrice) {
            filledReachPrice = cb.high;
          }
          const advPct = entry > 0 ? Math.max(0, ((entry - cb.low) / entry) * 100) : 0;
          if (maxAdversePct === null || advPct > maxAdversePct) maxAdversePct = advPct;
        } else {
          if (filledReachPrice === null || cb.low < filledReachPrice) {
            filledReachPrice = cb.low;
          }
          const advPct = entry > 0 ? Math.max(0, ((cb.high - entry) / entry) * 100) : 0;
          if (maxAdversePct === null || advPct > maxAdversePct) maxAdversePct = advPct;
        }

        // Conservative SL-first precedence on each candle
        const slHit = isBuy ? cb.low <= slPrice : cb.high >= slPrice;
        const tpHit = isBuy ? cb.high >= activeTarget : cb.low <= activeTarget;

        if (slHit) {
          if (movedToBe) {
            status = 'BREAKEVEN';
            grossR = 0;
            rMultiple = Number((-feeR).toFixed(3));
            pips = 0;
          } else {
            status = 'LOSS';
            grossR = -1;
            rMultiple = Number((-1 - feeR).toFixed(3));
            pips = -slPips;
            lastSlBar = j;
          }
          profitUsdPerLot = Number((baseSizing.riskUsdt * rMultiple).toFixed(2));
          closedBarIndex = startIdx + j;
          closedTimeMs = cb.time;
          holdHours = Number(Math.max(0, (cb.time - fillOpenTimeMs) / 3_600_000).toFixed(1));
          activeTradeUntilBar = j;
          break;
        }

        if (tpHit) {
          status = 'WIN';
          grossR = targetMeta.mult;
          rMultiple = Number((targetMeta.mult - feeR).toFixed(3));
          const winDist = Math.abs(activeTarget - entry);
          pips = Math.round(winDist / pipUnit);
          profitUsdPerLot = Number((baseSizing.riskUsdt * rMultiple).toFixed(2));
          closedBarIndex = startIdx + j;
          closedTimeMs = cb.time;
          holdHours = Number(Math.max(0, (cb.time - fillOpenTimeMs) / 3_600_000).toFixed(1));
          activeTradeUntilBar = j;
          break;
        }

        // Hard Time-Stop exit at candle close when maxHoldHours limit is reached
        if (j >= fillBar + maxHoldBars) {
          const priceDiff = isBuy ? cb.close - entry : entry - cb.close;
          const rawGrossR = risk > 0 ? priceDiff / risk : 0;
          const netR = Number((rawGrossR - feeR).toFixed(3));
          isTimeExit = true;
          grossR = Number(rawGrossR.toFixed(3));
          rMultiple = netR;
          pips = Math.round(priceDiff / pipUnit);
          status = netR > 1e-6 ? 'WIN' : netR < -1e-6 ? 'LOSS' : 'BREAKEVEN';
          if (status === 'LOSS') lastSlBar = j;
          profitUsdPerLot = Number((baseSizing.riskUsdt * netR).toFixed(2));
          closedBarIndex = startIdx + j;
          closedTimeMs = cb.time;
          holdHours = Number(Math.max(0, (cb.time - fillOpenTimeMs) / 3_600_000).toFixed(1));
          filledReachPrice = cb.close;
          activeTradeUntilBar = j;
          break;
        }

        if (settings.autoBreakeven && !movedToBe) {
          const beReached = isBuy
            ? cb.high >= entry + beTriggerDist
            : cb.low <= entry - beTriggerDist;
          if (beReached) {
            movedToBe = true;
          }
        }
      }

      if (status === 'RUNNING') {
        activeTradeUntilBar = n - 1;
        holdHours = Number(Math.max(0, (winBars[n - 1].time - fillOpenTimeMs) / 3_600_000).toFixed(1));
      }
    } else {
      // Unfilled active pending LIMIT order near right edge
      activeTradeUntilBar = n - 1;
    }

    const dirShort = isBuy ? 'BUY' : 'SELL';
    const sig: VelaCryptoSignal = {
      id: sigId,
      direction,
      orderKind,
      label: `VWAP-Fib ${dirShort}`,
      sourceTfLabel: tfLabel,
      createdBarIndex: startIdx + i,
      createdTimeMs: bar.time,
      filledBarIndex,
      filledTimeMs,
      closedBarIndex,
      closedTimeMs,
      entry,
      stopLoss,
      tp1,
      tp2,
      tpMax,
      activeTarget,
      targetLabel: targetMeta.label,
      rr: targetMeta.mult,
      slPips,
      slPct,
      feePctRT: settings.feePctRoundTrip,
      feeR,
      grossR,
      rMultiple,
      pips,
      profitUsdPerLot,
      vwapAtSignal: roundP(vwapArr[i]),
      fib50Level: roundP(fibMinLevel),
      fib786Level: roundP(fibMaxLevel),
      htfTrendBias: htfBias,
      status,
      filledReachPrice: filledReachPrice !== null ? roundP(filledReachPrice) : null,
      maxAdversePct: maxAdversePct !== null ? Number(maxAdversePct.toFixed(2)) : null,
      holdHours,
      isTimeExit,
      isDismissed: dismissedIds.has(sigId),
    };

    signals.push(sig);

    if (status !== 'RUNNING' && status !== 'PENDING' && activeTradeUntilBar <= safeCpCeiling) {
      nextCp = activeTradeUntilBar;
      nextCpSignalsCount = signals.length;
      nextCpActiveUntil = activeTradeUntilBar;
      nextCpLastSlBar = lastSlBar;
    }
  }

  if (safeCpCeiling > minScanStart && nextCp < safeCpCeiling && activeTradeUntilBar < safeCpCeiling) {
    nextCp = safeCpCeiling;
    nextCpSignalsCount = signals.length;
    nextCpActiveUntil = activeTradeUntilBar;
    nextCpLastSlBar = lastSlBar;
  }

  // 3. Derive live Golden Pocket Fib preview strictly synced with closed 4H trend filter
  let activeFibZone: VelaCryptoFibZonePreview | null = null;
  const latestClosedIdx = n - 2;
  const currentHtfBias = getHtfBiasAt(latestClosedIdx);
  if (latestClosedIdx > settings.swingLookback + 1) {
    const lb = winBars[latestClosedIdx];
    const atrNow = atr14[latestClosedIdx];
    let swHi = -Infinity;
    let swLo = Infinity;
    let hiIdx = latestClosedIdx - 1;
    let loIdx = latestClosedIdx - 1;
    const lookStart = Math.max(0, latestClosedIdx - settings.swingLookback);
    for (let k = lookStart; k < latestClosedIdx; k++) {
      if (winBars[k].high > swHi) {
        swHi = winBars[k].high;
        hiIdx = k;
      }
      if (winBars[k].low < swLo) {
        swLo = winBars[k].low;
        loIdx = k;
      }
    }
    const leg = swHi - swLo;
    if (atrNow > 0 && leg >= atrNow * MIN_IMPULSE_ATR_MULT) {
      const aboveVwap = lb.close > vwapArr[latestClosedIdx];
      const belowVwap = lb.close < vwapArr[latestClosedIdx];
      const allowBuy = !settings.require4HTrend || currentHtfBias === 'BULLISH';
      const allowSell = !settings.require4HTrend || currentHtfBias === 'BEARISH';

      if (allowBuy && aboveVwap && loIdx < hiIdx) {
        activeFibZone = {
          direction: 'BUY',
          leftIdx: startIdx + Math.max(lookStart, loIdx),
          rightIdx: startIdx + n - 1 + 8,
          fibMinLevel: roundP(swHi - leg * settings.fibMin),
          fib618Level: roundP(swHi - leg * 0.618),
          fibMaxLevel: roundP(swHi - leg * settings.fibMax),
          swingHigh: roundP(swHi),
          swingLow: roundP(swLo),
        };
      } else if (allowSell && belowVwap && hiIdx < loIdx) {
        activeFibZone = {
          direction: 'SELL',
          leftIdx: startIdx + Math.max(lookStart, hiIdx),
          rightIdx: startIdx + n - 1 + 8,
          fibMinLevel: roundP(swLo + leg * settings.fibMin),
          fib618Level: roundP(swLo + leg * 0.618),
          fibMaxLevel: roundP(swLo + leg * settings.fibMax),
          swingHigh: roundP(swHi),
          swingLow: roundP(swLo),
        };
      }
    }
  }

  const orderedSignals = [...signals].reverse();
  const dismissedCount = orderedSignals.filter((s) => s.isDismissed).length;

  const forWr = orderedSignals.filter((s) => {
    if (isReplay && settings.replayWrMode === 'SESSION_RESET' && replayAnchorTimeMs !== null) {
      return (
        s.createdTimeMs >= replayAnchorTimeMs ||
        (s.closedTimeMs !== null && s.closedTimeMs >= replayAnchorTimeMs)
      );
    }
    return true;
  });
  const nonDismissedForWr = forWr.filter((s) => !s.isDismissed);

  const lastVwap = roundP(vwapArr[n - 1]);
  const curClose = winBars[n - 1].close;
  const priceVsVwap: 'ABOVE' | 'BELOW' | 'AT' =
    curClose > lastVwap ? 'ABOVE' : curClose < lastVwap ? 'BELOW' : 'AT';

  const nextCache: VelaCryptoWalkForwardCache | undefined =
    nextCp > 0 && nextCp < n - 1
      ? {
          ticker: cleanTicker,
          timeframe,
          isSupportedTicker: supported,
          execTf,
          isReplay,
          startIdx,
          endIdx,
          n,
          cp: nextCp,
          startBarTimeMs: bars[startIdx].time,
          startBarClose: bars[startIdx].close,
          midIdx,
          midBarTimeMs: bars[midIdx].time,
          midBarClose: bars[midIdx].close,
          cpBarTimeMs: winBars[nextCp].time,
          cpBarClose: winBars[nextCp].close,
          pipUnit,
          decimals,
          defaultTarget: settings.defaultTarget,
          executionMode: settings.executionMode,
          feePctRoundTrip: settings.feePctRoundTrip,
          limitExpiryBars: settings.limitExpiryBars,
          maxHoldHours: settings.maxHoldHours,
          minSlPct: settings.minSlPct,
          maxSlPct: settings.maxSlPct,
          fibMin: settings.fibMin,
          fibMax: settings.fibMax,
          swingLookback: settings.swingLookback,
          requireVolume: settings.requireVolume,
          require4HTrend: settings.require4HTrend,
          autoBreakeven: settings.autoBreakeven,
          settledSignals: signals.slice(0, nextCpSignalsCount),
          cpActiveTradeUntilBar: nextCpActiveUntil,
          cpLastSlBar: nextCpLastSlBar,
        }
      : undefined;

  const btcSimState = !isReplay && isBtcSimTicker(cleanTicker) ? loadBtcSimState() : null;
  const simActive = Boolean(btcSimState?.enabled);
  const simScopedSignals =
    simActive && btcSimState
      ? syncAndScopeBtcCryptoSignals(
          orderedSignals,
          btcSimState,
          getTimeframeDurationMs(timeframe || DEFAULT_CRYPTO_EXEC_TIMEFRAME)
        )
      : null;
  const finalSignals = simScopedSignals ?? orderedSignals;
  const finalForWr = simScopedSignals ?? forWr;
  const finalNonDismissedForWr = simScopedSignals
    ? simScopedSignals.filter((s) => !s.isDismissed)
    : nonDismissedForWr;
  const finalDismissedCount = simScopedSignals
    ? simScopedSignals.filter((s) => s.isDismissed).length
    : dismissedCount;

  return {
    snapshot: {
      ticker: cleanTicker,
      timeframe,
      isSupportedTicker: supported,
      isCryptoExecTf: execTf,
      isScalpingTf: execTf,
      barCount: bars.length,
      lastBarTimeMs: bars[bars.length - 1].time,
      lastPrice,
      pipValuePerStdLotUsd,
      isReplay,
      replayAnchorTimeMs,
      replayWrMode: settings.replayWrMode,
      htfTrendBias: currentHtfBias,
      dailyVwap: lastVwap,
      priceVsVwap,
      executionMode: settings.executionMode,
      feePctRoundTrip: settings.feePctRoundTrip,
      maxHoldHours: settings.maxHoldHours,
      signals: finalSignals,
      dismissedCount: finalDismissedCount,
      stats: buildDirectionalStats(finalForWr, settings),
      filteredStats: buildDirectionalStats(finalNonDismissedForWr, settings),
      metrics: buildExtendedMetrics(finalForWr, settings),
      filteredMetrics: buildExtendedMetrics(finalNonDismissedForWr, settings),
      isSimMode: simActive,
      updatedAt: Date.now(),
    },
    vwapSeries,
    activeFibZone,
    evaluatedStartTimeMs: winBars[0].time,
    evaluatedEndTimeMs: winBars[n - 1].time,
    nextCache,
  };
}

export function evaluateAndPublishBackgroundCryptoSnapshot(params: {
  bars: readonly OHLCV[];
  ticker: string;
  timeframe?: string;
  settings: VelaCryptoVwapFibSettings;
  dismissedIds: Set<string>;
}): VelaCryptoVwapFibSnapshot {
  const evaluation = evaluateVelaCryptoVwapFibWalkForward({
    bars: params.bars,
    ticker: params.ticker,
    timeframe: params.timeframe ?? DEFAULT_CRYPTO_EXEC_TIMEFRAME,
    isReplay: false,
    replayAnchorTimeMs: null,
    settings: params.settings,
    dismissedIds: params.dismissedIds,
  });
  publishCryptoSnapshot(evaluation.snapshot);
  return evaluation.snapshot;
}

export function convertVelaCryptoSignalToDrawing(
  chart: Vela,
  signal: VelaCryptoSignal,
  settings: VelaCryptoVwapFibSettings
): boolean {
  try {
    if (!chart.drawings?.supported) return false;
    const tfStr = signal.sourceTfLabel === 'M15' ? '15' : '30';
    const barStepMs = getTimeframeDurationMs(tfStr);
    const startTime = signal.createdTimeMs || Date.now() - barStepMs * 12;
    const endTime =
      signal.closedTimeMs ?? Math.max(Date.now() + barStepMs * 12, startTime + barStepMs * 18);

    const created = chart.drawings.add('position', {
      anchors: [
        { time: startTime, price: signal.entry },
        { time: endTime, price: signal.stopLoss },
        { time: endTime, price: signal.activeTarget },
      ],
      props: {
        direction: signal.direction === 'BUY' ? 'long' : 'short',
        profitColor: settings.tpColor,
        lossColor: settings.slColor,
        showProgress: true,
        showHeader: true,
        showPrices: true,
        showTargetLabel: true,
        showStopLabel: true,
      },
    });
    return Boolean(created);
  } catch (err) {
    console.warn('[VelaCryptoVwapFib] convertVelaCryptoSignalToDrawing failed:', err);
    return false;
  }
}

export function buildVelaCryptoPrimitives(
  evaluation: VelaCryptoWalkForwardEvaluation,
  bars: readonly OHLCV[],
  settings: VelaCryptoVwapFibSettings,
  viewportRange?: { from: number; to: number } | null
): {
  boxes: DrawingBox[];
  lines: DrawingLine[];
  labels: DrawingLabel[];
  priceLines: PriceLine[];
} {
  const boxes: DrawingBox[] = [];
  const lines: DrawingLine[] = [];
  const labels: DrawingLabel[] = [];
  const priceLines: PriceLine[] = [];

  if (bars.length === 0 || !evaluation.snapshot.isSupportedTicker) {
    return { boxes, lines, labels, priceLines };
  }

  const lastBarIdx = bars.length - 1;
  const walletSim = simulateCryptoFuturesWallet({
    signals: evaluation.snapshot.signals,
    settings,
    isReplay: evaluation.snapshot.isReplay,
    replayAnchorTimeMs: evaluation.snapshot.replayAnchorTimeMs,
    includeDismissed: false,
  });

  // 1. Daily UTC VWAP Curve (contiguous per UTC day)
  if (settings.showVwapLine && evaluation.vwapSeries.length > 1) {
    const pts = evaluation.vwapSeries;
    let visPts = pts;
    if (viewportRange && Number.isFinite(viewportRange.from) && Number.isFinite(viewportRange.to)) {
      const span = Math.max(3600_000, viewportRange.to - viewportRange.from);
      const fromPad = viewportRange.from - span * 0.25;
      const toPad = viewportRange.to + span * 0.15;
      const filtered = pts.filter((p) => p.timeMs >= fromPad && p.timeMs <= toPad);
      if (filtered.length > 1) visPts = filtered;
    }
    const stride = visPts.length > 220 ? Math.ceil(visPts.length / 200) : 1;
    let prevPt = visPts[0];
    for (let k = stride; k < visPts.length; k += stride) {
      const pt = visPts[k];
      if (pt.utcDay === prevPt.utcDay) {
        lines.push({
          id: `crypto_vwap_seg_${prevPt.barIndex}_${pt.barIndex}`,
          paneId: 'price',
          xloc: 'bar_index',
          x1: prevPt.barIndex,
          y1: prevPt.value,
          x2: pt.barIndex,
          y2: pt.value,
          extend: 'none',
          color: hexToRgba(settings.vwapColor, 86),
          invisible: false,
          width: 2,
          style: 'solid',
          arrowLeft: false,
          arrowRight: false,
          overlay: true,
        });
      }
      prevPt = pt;
    }
    const lastPt = visPts[visPts.length - 1];
    if (lastPt.barIndex !== prevPt.barIndex && lastPt.utcDay === prevPt.utcDay) {
      lines.push({
        id: `crypto_vwap_tail_${prevPt.barIndex}_${lastPt.barIndex}`,
        paneId: 'price',
        xloc: 'bar_index',
        x1: prevPt.barIndex,
        y1: prevPt.value,
        x2: lastPt.barIndex,
        y2: lastPt.value,
        extend: 'none',
        color: hexToRgba(settings.vwapColor, 86),
        invisible: false,
        width: 2,
        style: 'solid',
        arrowLeft: false,
        arrowRight: false,
        overlay: true,
      });
    }
    if (evaluation.snapshot.dailyVwap !== null) {
      priceLines.push({
        id: 'crypto_pl_daily_vwap',
        paneId: 'price',
        price: evaluation.snapshot.dailyVwap,
        color: settings.vwapColor,
        lineStyle: 'dotted',
        width: 1,
        title: 'VWAP',
      });
    }
  }

  // 2. Live Fibonacci Golden Pocket Zone (strictly synced with 4H trend filter)
  if (settings.showFibZone && evaluation.activeFibZone) {
    const z = evaluation.activeFibZone;
    const top = Math.max(z.fibMinLevel, z.fibMaxLevel);
    const bottom = Math.min(z.fibMinLevel, z.fibMaxLevel);
    boxes.push({
      id: `crypto_fib_gp_${z.leftIdx}`,
      paneId: 'price',
      xloc: 'bar_index',
      left: z.leftIdx,
      right: z.rightIdx,
      top,
      bottom,
      extend: 'none',
      bgColor: hexToRgba(settings.fibZoneColor, 9),
      borderColor: hexToRgba(settings.fibZoneColor, 44),
      borderWidth: 1,
      borderStyle: 'dashed',
      text: `FIB GP ${z.direction}`,
      textColor: hexToRgba(settings.fibZoneColor, 88),
      textSize: 'tiny',
      hAlign: 'right',
      vAlign: 'center',
      wrap: false,
      fontFamily: 'default',
      bold: false,
      italic: false,
      overlay: true,
    });
    lines.push({
      id: `crypto_fib_618_${z.leftIdx}`,
      paneId: 'price',
      xloc: 'bar_index',
      x1: z.leftIdx,
      y1: z.fib618Level,
      x2: z.rightIdx,
      y2: z.fib618Level,
      extend: 'none',
      color: hexToRgba(settings.fibZoneColor, 62),
      invisible: false,
      width: 1,
      style: 'dashed',
      arrowLeft: false,
      arrowRight: false,
      overlay: true,
    });
  }

  // 3. Position Boxes (Binance Futures native USDT net PnL & SL%)
  if (settings.showPositionBoxes) {
    const eligible = evaluation.snapshot.signals
      .filter((s) => !s.isDismissed)
      .filter((s) => !evaluation.snapshot.isSimMode || s.createdTimeMs >= bars[0].time)
      .filter(
        (s) =>
          settings.showHistoricalClosedBoxes ||
          s.status === 'PENDING' ||
          s.status === 'RUNNING'
      );

    let selected: VelaCryptoSignal[];
    if (
      viewportRange &&
      Number.isFinite(viewportRange.from) &&
      Number.isFinite(viewportRange.to) &&
      eligible.length > settings.maxVisibleSignals
    ) {
      const spanMs = Math.max(3600_000, viewportRange.to - viewportRange.from);
      const padMs = Math.min(spanMs * 0.35, 24 * 3600_000);
      const vpLeft = viewportRange.from - padMs;
      const vpRight = viewportRange.to + padMs;
      const lastBarTime = bars[lastBarIdx].time;
      const inVp: VelaCryptoSignal[] = [];
      const outVp: VelaCryptoSignal[] = [];
      for (const s of eligible) {
        const sigEnd = s.closedTimeMs ?? lastBarTime;
        if (s.createdTimeMs <= vpRight && sigEnd >= vpLeft) inVp.push(s);
        else outVp.push(s);
      }
      selected = [...inVp, ...outVp].slice(0, settings.maxVisibleSignals);
    } else {
      selected = eligible.slice(0, settings.maxVisibleSignals);
    }

    const visibleSignals = selected.reverse();
    const occupiedSpans: Array<{ left: number; right: number; slot: number }> = [];
    const slotBorderPalette = ['#38BDF8', '#94A3B8', '#64748B'];
    let activePriceLines = 0;

    for (let idx = 0; idx < visibleSignals.length; idx++) {
      const sig = visibleSignals[idx];
      const isClosed = sig.status === 'WIN' || sig.status === 'LOSS' || sig.status === 'BREAKEVEN';
      const isFilled = sig.status === 'RUNNING' || isClosed;

      let baseLeft = Math.max(0, sig.createdBarIndex);
      let baseRight = isClosed
        ? Math.max(sig.closedBarIndex ?? baseLeft + 8, baseLeft + 5)
        : lastBarIdx + 12;

      let staggerSlot = 0;
      for (const prev of occupiedSpans) {
        const overlaps = baseLeft <= prev.right && baseRight >= prev.left;
        if (overlaps && prev.slot >= staggerSlot) {
          staggerSlot = (prev.slot + 1) % 3;
        }
      }
      if (staggerSlot > 0) {
        const shiftLeft = Math.min(staggerSlot * 2, Math.max(0, lastBarIdx - baseLeft));
        baseLeft = Math.min(baseLeft + shiftLeft, lastBarIdx);
        baseRight = isClosed ? Math.max(baseRight, baseLeft + 5) : lastBarIdx + 12 + staggerSlot * 4;
      }
      occupiedSpans.push({ left: baseLeft, right: baseRight, slot: staggerSlot });

      const tpTop = Math.max(sig.entry, sig.activeTarget);
      const tpBottom = Math.min(sig.entry, sig.activeTarget);
      const slTop = Math.max(sig.entry, sig.stopLoss);
      const slBottom = Math.min(sig.entry, sig.stopLoss);
      const slotAccent = slotBorderPalette[staggerSlot % slotBorderPalette.length];

      const netRVal = sig.rMultiple ?? 0;
      const simTrade = walletSim.perSignalPnl.get(sig.id);
      const usdtTag =
        settings.showNetUsdt && sig.rMultiple !== null && simTrade && !simTrade.skippedAfterBlown
          ? ` · ${formatUsdt(simTrade.netPnlUsdt)}`
          : '';
      const orderTag = sig.orderKind === 'LIMIT' ? 'LMT' : 'MKT';
      const holdTag = sig.holdHours !== null ? ` ${sig.holdHours}h` : '';
      const statusBadge = simTrade?.isLiquidated
        ? `LIQ${holdTag} (${usdtTag ? usdtTag.slice(3) : '-Margin'})`
        : sig.isTimeExit
          ? `TO ${netRVal >= 0 ? '+' : ''}${netRVal.toFixed(2)}R${holdTag}${usdtTag}`
          : sig.status === 'WIN'
            ? `WIN ${sig.targetLabel} (${netRVal >= 0 ? '+' : ''}${netRVal.toFixed(2)}R${usdtTag})`
            : sig.status === 'LOSS'
              ? `SL -${sig.slPct}% (${netRVal.toFixed(2)}R${usdtTag})`
              : sig.status === 'BREAKEVEN'
                ? `BE (${netRVal.toFixed(2)}R${usdtTag})`
                : sig.status === 'PENDING'
                  ? `${orderTag} PENDING · SL ${sig.slPct}%`
                  : `${orderTag} · SL ${sig.slPct}% · 1:${sig.rr}`;

      boxes.push({
        id: `crypto_tp_base_${sig.id}`,
        paneId: 'price',
        xloc: 'bar_index',
        left: baseLeft,
        right: baseRight,
        top: tpTop,
        bottom: tpBottom,
        extend: 'none',
        bgColor: hexToRgba(settings.tpColor, settings.tpUnfilledOpacity),
        borderColor: staggerSlot > 0 ? hexToRgba(slotAccent, 40) : undefined,
        borderWidth: staggerSlot > 0 ? 1 : 0,
        borderStyle: 'solid',
        text: sig.status === 'LOSS' ? undefined : statusBadge,
        textColor: hexToRgba('#E2E8F0', sig.status === 'WIN' ? 96 : 82),
        textSize: 'tiny',
        hAlign: 'right',
        vAlign: sig.direction === 'BUY' ? 'top' : 'bottom',
        wrap: false,
        fontFamily: 'default',
        bold: sig.status === 'WIN' || sig.status === 'RUNNING',
        italic: false,
        overlay: true,
      });

      boxes.push({
        id: `crypto_sl_base_${sig.id}`,
        paneId: 'price',
        xloc: 'bar_index',
        left: baseLeft,
        right: baseRight,
        top: slTop,
        bottom: slBottom,
        extend: 'none',
        bgColor: hexToRgba(settings.slColor, settings.slUnfilledOpacity),
        borderColor: staggerSlot > 0 ? hexToRgba(settings.slColor, 46) : undefined,
        borderWidth: staggerSlot > 0 ? 1 : 0,
        borderStyle: 'solid',
        text: sig.status === 'LOSS' ? statusBadge : undefined,
        textColor: hexToRgba('#F8FAFC', 88),
        textSize: 'tiny',
        hAlign: 'right',
        vAlign: sig.direction === 'BUY' ? 'bottom' : 'top',
        wrap: false,
        fontFamily: 'default',
        bold: sig.status === 'LOSS',
        italic: false,
        overlay: true,
      });

      if (isFilled && sig.filledBarIndex !== null && sig.filledReachPrice !== null) {
        const fillLeft = Math.max(baseLeft, Math.min(sig.filledBarIndex, baseRight - 1));
        const fillRight = isClosed ? baseRight : Math.max(fillLeft + 2, lastBarIdx);
        const isInProfitDirection =
          sig.status === 'WIN' ||
          sig.status === 'BREAKEVEN' ||
          (sig.status === 'RUNNING' &&
            (sig.direction === 'BUY'
              ? sig.filledReachPrice >= sig.entry
              : sig.filledReachPrice <= sig.entry));
        const fillTop = Math.max(sig.entry, sig.filledReachPrice);
        const fillBottom = Math.min(sig.entry, sig.filledReachPrice);

        if (fillTop > fillBottom) {
          boxes.push({
            id: `crypto_filled_${sig.id}`,
            paneId: 'price',
            xloc: 'bar_index',
            left: fillLeft,
            right: fillRight,
            top: fillTop,
            bottom: fillBottom,
            extend: 'none',
            bgColor: isInProfitDirection
              ? hexToRgba(settings.tpColor, settings.tpFilledOpacity)
              : hexToRgba(settings.slColor, settings.slFilledOpacity),
            borderColor: isInProfitDirection
              ? hexToRgba(settings.tpColor, 82)
              : hexToRgba(settings.slColor, 74),
            borderWidth: 1,
            borderStyle: 'solid',
            textSize: 'tiny',
            hAlign: 'right',
            vAlign: 'center',
            wrap: false,
            fontFamily: 'default',
            bold: false,
            italic: false,
            overlay: true,
          });
        }
      }

      lines.push({
        id: `crypto_entry_${sig.id}`,
        paneId: 'price',
        xloc: 'bar_index',
        x1: baseLeft,
        y1: sig.entry,
        x2: baseRight,
        y2: sig.entry,
        extend: 'none',
        color: isFilled ? hexToRgba('#F8FAFC', 76) : hexToRgba('#CBD5E1', 50),
        invisible: false,
        width: 1,
        style: isFilled ? 'solid' : 'dashed',
        arrowLeft: false,
        arrowRight: false,
        overlay: true,
      });

      if (!isClosed) {
        lines.push({
          id: `crypto_target_line_${sig.id}`,
          paneId: 'price',
          xloc: 'bar_index',
          x1: baseLeft,
          y1: sig.activeTarget,
          x2: baseRight,
          y2: sig.activeTarget,
          extend: 'none',
          color: hexToRgba('#E2E8F0', 72),
          invisible: false,
          width: 1,
          style: 'solid',
          arrowLeft: false,
          arrowRight: false,
          overlay: true,
        });

        if (activePriceLines < 2) {
          activePriceLines++;
          const rankTag = `#${idx + 1}`;
          priceLines.push(
            {
              id: `crypto_pl_tp_${sig.id}`,
              paneId: 'price',
              price: sig.activeTarget,
              color: settings.tpColor,
              lineStyle: 'dotted',
              width: 1,
              title: `${rankTag} ${sig.targetLabel}`,
            },
            {
              id: `crypto_pl_entry_${sig.id}`,
              paneId: 'price',
              price: sig.entry,
              color: '#94A3B8',
              lineStyle: 'dotted',
              width: 1,
              title: `${rankTag} ${orderTag}`,
            },
            {
              id: `crypto_pl_sl_${sig.id}`,
              paneId: 'price',
              price: sig.stopLoss,
              color: settings.slColor,
              lineStyle: 'dotted',
              width: 1,
              title: `${rankTag} SL`,
            }
          );
        }
      }
    }
  }

  return { boxes, lines, labels, priceLines };
}

const CRYPTO_VWAP_FIB_INPUT_SCHEMA: InputSchema[] = [
  { key: 'defaultTarget', title: 'Default Target', type: 'string', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.defaultTarget },
  { key: 'replayWrMode', title: 'Replay WR Mode', type: 'string', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.replayWrMode },
  { key: 'executionMode', title: 'Execution Mode', type: 'string', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.executionMode },
  { key: 'feePctRoundTrip', title: 'Round-Trip Fee (%)', type: 'float', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.feePctRoundTrip, min: 0, max: 0.4, step: 0.01 },
  { key: 'limitExpiryBars', title: 'Limit Expiry Bars', type: 'int', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.limitExpiryBars, min: 2, max: 12, step: 1 },
  { key: 'maxHoldHours', title: 'Max Hold Time-Stop (Hours)', type: 'int', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.maxHoldHours, min: 0, max: 48, step: 6 },
  { key: 'sizingMode', title: 'Futures Sizing Mode', type: 'string', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.sizingMode },
  { key: 'walletMode', title: 'Wallet Mode', type: 'string', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.walletMode },
  { key: 'accountCapitalUsdt', title: 'Account Capital (USDT)', type: 'float', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.accountCapitalUsdt, min: 10, max: 1000000, step: 50 },
  { key: 'marginOpenPct', title: 'Margin Open (%)', type: 'float', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.marginOpenPct, min: 1, max: 100, step: 1 },
  { key: 'riskPercent', title: 'Risk per Trade (%)', type: 'float', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.riskPercent, min: 0.25, max: 10, step: 0.25 },
  { key: 'maxLeverage', title: 'Leverage (x)', type: 'int', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.maxLeverage, min: 1, max: 50, step: 1 },
  { key: 'minSlPct', title: 'Min Stop Loss (%)', type: 'float', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.minSlPct, min: 0.3, max: 1.5, step: 0.1 },
  { key: 'maxSlPct', title: 'Max Stop Loss (%)', type: 'float', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.maxSlPct, min: 1.5, max: 8.0, step: 0.1 },
  { key: 'fibMin', title: 'Fib Retrace Min', type: 'float', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.fibMin, min: 0.35, max: 0.65, step: 0.05 },
  { key: 'fibMax', title: 'Fib Retrace Max', type: 'float', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.fibMax, min: 0.6, max: 0.82, step: 0.02 },
  { key: 'swingLookback', title: 'Swing Impulse Lookback', type: 'int', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.swingLookback, min: 16, max: 36, step: 2 },
  { key: 'requireVolume', title: 'Require Volume MA20', type: 'bool', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.requireVolume },
  { key: 'require4HTrend', title: 'Require 4H Trend Filter', type: 'bool', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.require4HTrend },
  { key: 'autoBreakeven', title: 'Auto Breakeven at +1.0R', type: 'bool', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.autoBreakeven },
  { key: 'showNetUsdt', title: 'Show Net USDT', type: 'bool', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.showNetUsdt },
  { key: 'showVwapLine', title: 'Show Daily VWAP Line', type: 'bool', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.showVwapLine },
  { key: 'showFibZone', title: 'Show Fib Golden Pocket', type: 'bool', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.showFibZone },
  { key: 'showPositionBoxes', title: 'Show Position Boxes', type: 'bool', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.showPositionBoxes },
  { key: 'showHistoricalClosedBoxes', title: 'Show Historical Boxes', type: 'bool', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.showHistoricalClosedBoxes },
  { key: 'showWrHud', title: 'Show WR HUD', type: 'bool', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.showWrHud },
  { key: 'maxVisibleSignals', title: 'Max Visible Signals', type: 'int', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.maxVisibleSignals, min: 5, max: 60, step: 1 },
  { key: 'vwapColor', title: 'VWAP Line Color', type: 'color', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.vwapColor },
  { key: 'fibZoneColor', title: 'Fib Golden Pocket Color', type: 'color', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.fibZoneColor },
  { key: 'tpColor', title: 'TP Area Color', type: 'color', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.tpColor },
  { key: 'slColor', title: 'SL Area Color', type: 'color', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.slColor },
  { key: 'tpUnfilledOpacity', title: 'TP Pending Opacity', type: 'int', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.tpUnfilledOpacity, min: 8, max: 45, step: 1 },
  { key: 'tpFilledOpacity', title: 'TP Filled Opacity', type: 'int', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.tpFilledOpacity, min: 30, max: 85, step: 1 },
  { key: 'slUnfilledOpacity', title: 'SL Pending Opacity', type: 'int', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.slUnfilledOpacity, min: 8, max: 45, step: 1 },
  { key: 'slFilledOpacity', title: 'SL Filled Opacity', type: 'int', defval: DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS.slFilledOpacity, min: 30, max: 85, step: 1 },
  { key: 'dismissedCsv', title: 'Dismissed Signals', type: 'string', defval: '' },
  { key: 'syncRevision', title: 'Sync Revision', type: 'int', defval: 0 },
];

class TradeVaultCryptoVwapFibNativeIndicator implements NativeIndicator {
  private ctx: NativeIndicatorContext | null = null;
  private settings: VelaCryptoVwapFibSettings = loadVelaCryptoVwapFibSettings();
  private dismissedIds = new Set<string>(loadDismissedVelaCryptoSignalIds());
  private replayAnchorTimeMs: number | null = null;
  private lastViewport: { from: number; to: number } | null = null;
  private lastEvaluation: VelaCryptoWalkForwardEvaluation | null = null;
  private lastComputedBarCount = 0;
  private lastComputedLastTimeMs = 0;
  private lastComputeWallMs = 0;
  private lastComputeDurationMs = 0;
  private lastEmitWallMs = 0;
  private lastEmittedViewport: { from: number; to: number } | null = null;
  private evalCache: VelaCryptoWalkForwardCache | null = null;
  private replayTimer: ReturnType<typeof setTimeout> | null = null;
  private viewportTimer: ReturnType<typeof setTimeout> | null = null;
  private suspended = false;
  private lastSimScopeSig = '';

  private clearTimers(): void {
    if (this.replayTimer !== null) {
      clearTimeout(this.replayTimer);
      this.replayTimer = null;
    }
    if (this.viewportTimer !== null) {
      clearTimeout(this.viewportTimer);
      this.viewportTimer = null;
    }
  }

  private parseDismissed(csv: unknown): Set<string> {
    if (typeof csv !== 'string' || !csv.trim()) return new Set<string>();
    return new Set(
      csv
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
    );
  }

  start(ctx: NativeIndicatorContext, initialInputs: Record<string, InputValue>): void {
    this.ctx = ctx;
    this.suspended = false;
    this.replayAnchorTimeMs = null;
    this.lastViewport = null;
    this.lastEmittedViewport = null;
    this.lastEvaluation = null;
    this.evalCache = null;
    this.lastComputedBarCount = 0;
    this.lastComputedLastTimeMs = 0;
    this.lastComputeWallMs = 0;
    this.lastComputeDurationMs = 0;
    this.lastEmitWallMs = 0;
    this.lastSimScopeSig = getSimScopeSignature(ctx.symbol, !ctx.live);
    this.clearTimers();
    this.settings = normalizeVelaCryptoVwapFibSettings(initialInputs);
    if (typeof initialInputs.dismissedCsv === 'string') {
      this.dismissedIds = this.parseDismissed(initialInputs.dismissedCsv);
    }
    this.recompute();
  }

  onBars(): void {
    if (this.suspended || !this.ctx) return;
    const bars = this.ctx.bars();
    const lastTime = bars.length > 0 ? bars[bars.length - 1].time : 0;
    const isSameLiveBar =
      this.ctx.live &&
      bars.length === this.lastComputedBarCount &&
      lastTime === this.lastComputedLastTimeMs;

    if (isSameLiveBar && Date.now() - this.lastComputeWallMs < 1500) {
      return;
    }

    if (!this.ctx.live && this.lastComputeWallMs > 0) {
      const targetCooldownMs = Math.min(
        240,
        Math.max(60, Math.ceil(this.lastComputeDurationMs * 2))
      );
      const elapsed = Date.now() - this.lastComputeWallMs;
      if (elapsed < targetCooldownMs) {
        if (this.replayTimer === null) {
          this.replayTimer = setTimeout(() => {
            this.replayTimer = null;
            if (!this.suspended && this.ctx) {
              this.recompute();
            }
          }, Math.max(16, targetCooldownMs - elapsed));
        }
        return;
      }
    }

    this.recompute();
  }

  onViewport(range: { from: number; to: number }): void {
    if (this.suspended || !this.ctx || !range) return;
    if (!Number.isFinite(range.from) || !Number.isFinite(range.to)) return;
    this.lastViewport = { from: range.from, to: range.to };
    const bars = this.ctx.bars();
    const ev = this.lastEvaluation;
    if (!ev || bars.length < 40) return;

    const needsLeft = range.from < ev.evaluatedStartTimeMs && bars[0].time < ev.evaluatedStartTimeMs;
    const needsRight =
      range.to > ev.evaluatedEndTimeMs && bars[bars.length - 1].time > ev.evaluatedEndTimeMs;

    if (needsLeft || needsRight) {
      if (this.viewportTimer !== null) clearTimeout(this.viewportTimer);
      this.viewportTimer = setTimeout(() => {
        this.viewportTimer = null;
        if (!this.suspended) this.recompute();
      }, 180);
      return;
    }

    if (ev.snapshot.signals.length > this.settings.maxVisibleSignals || this.settings.showVwapLine) {
      if (
        this.lastEmittedViewport &&
        Date.now() - this.lastEmitWallMs < 80 &&
        Math.abs(range.from - this.lastEmittedViewport.from) <
          Math.max(1, (range.to - range.from) * 0.12) &&
        Math.abs(range.to - this.lastEmittedViewport.to) <
          Math.max(1, (range.to - range.from) * 0.12)
      ) {
        return;
      }
      this.emitFromEvaluation(ev, bars);
    }
  }

  setInputs(nextInputs: Record<string, InputValue>): void {
    const prev = this.settings;
    const prevDismissedCsv = Array.from(this.dismissedIds).sort().join(',');
    const next = normalizeVelaCryptoVwapFibSettings({ ...this.settings, ...nextInputs });
    this.settings = next;
    if (typeof nextInputs.dismissedCsv === 'string') {
      this.dismissedIds = this.parseDismissed(nextInputs.dismissedCsv);
    }
    const nextDismissedCsv = Array.from(this.dismissedIds).sort().join(',');
    if (this.suspended) return;

    const engineChanged =
      prev.defaultTarget !== next.defaultTarget ||
      prev.replayWrMode !== next.replayWrMode ||
      prev.executionMode !== next.executionMode ||
      prev.feePctRoundTrip !== next.feePctRoundTrip ||
      prev.limitExpiryBars !== next.limitExpiryBars ||
      prev.maxHoldHours !== next.maxHoldHours ||
      prev.minSlPct !== next.minSlPct ||
      prev.maxSlPct !== next.maxSlPct ||
      prev.fibMin !== next.fibMin ||
      prev.fibMax !== next.fibMax ||
      prev.swingLookback !== next.swingLookback ||
      prev.requireVolume !== next.requireVolume ||
      prev.require4HTrend !== next.require4HTrend ||
      prev.autoBreakeven !== next.autoBreakeven ||
      prevDismissedCsv !== nextDismissedCsv;

    const nextSimSig = this.ctx ? getSimScopeSignature(this.ctx.symbol, !this.ctx.live) : '';
    const simScopeChanged = nextSimSig !== this.lastSimScopeSig;

    if (!engineChanged && !simScopeChanged && this.lastEvaluation && this.ctx) {
      this.emitFromEvaluation(this.lastEvaluation, this.ctx.bars());
      return;
    }

    this.recompute();
  }

  suspend(): void {
    this.suspended = true;
    this.clearTimers();
  }

  resume(): void {
    this.suspended = false;
    this.recompute();
  }

  stop(): void {
    this.suspended = true;
    this.clearTimers();
    this.ctx = null;
    this.replayAnchorTimeMs = null;
    this.lastViewport = null;
    this.lastEmittedViewport = null;
    this.lastEmitWallMs = 0;
    this.lastEvaluation = null;
    this.evalCache = null;
    this.lastComputeDurationMs = 0;
  }

  private emitFromEvaluation(
    evaluation: VelaCryptoWalkForwardEvaluation,
    bars: readonly OHLCV[]
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const { boxes, lines, labels, priceLines } = buildVelaCryptoPrimitives(
      evaluation,
      bars,
      this.settings,
      this.lastViewport
    );
    this.lastEmitWallMs = Date.now();
    this.lastEmittedViewport = this.lastViewport ? { ...this.lastViewport } : null;
    ctx.emit({
      title: 'TradeVault Crypto VWAP-Fib (Binance)',
      shortTitle: 'Crypto',
      paneHint: 'price',
      boxes,
      lines,
      labels,
      priceLines,
    });
    ctx.setStatus(ctx.live ? 'live' : 'idle');
  }

  private recompute(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    this.clearTimers();

    const bars = ctx.bars();
    const isReplay = !ctx.live;

    if (isReplay && bars.length > 0) {
      const curLastTime = bars[bars.length - 1].time;
      if (this.replayAnchorTimeMs === null || curLastTime < this.replayAnchorTimeMs) {
        this.replayAnchorTimeMs = curLastTime;
      }
    } else if (!isReplay) {
      this.replayAnchorTimeMs = null;
    }

    const computeStartMs =
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();

    const evaluation = evaluateVelaCryptoVwapFibWalkForward({
      bars,
      ticker: ctx.symbol,
      timeframe: ctx.timeframe,
      isReplay,
      replayAnchorTimeMs: this.replayAnchorTimeMs,
      settings: this.settings,
      dismissedIds: this.dismissedIds,
      viewportRange: this.lastViewport,
      cache: this.evalCache,
    });

    const computeEndMs =
      typeof performance !== 'undefined' && typeof performance.now === 'function'
        ? performance.now()
        : Date.now();
    this.lastComputeDurationMs = Math.max(0, computeEndMs - computeStartMs);

    this.lastSimScopeSig = getSimScopeSignature(ctx.symbol, isReplay);
    this.evalCache = evaluation.nextCache ?? null;
    this.lastEvaluation = evaluation;
    this.lastComputedBarCount = bars.length;
    this.lastComputedLastTimeMs = bars.length > 0 ? bars[bars.length - 1].time : 0;
    this.lastComputeWallMs = Date.now();
    publishCryptoSnapshot(evaluation.snapshot);
    this.emitFromEvaluation(evaluation, bars);
  }
}

const TRADEVAULT_CRYPTO_VWAP_FIB_DESCRIPTOR: NativeIndicatorDescriptor = {
  type: VELA_CRYPTO_VWAP_FIB_INDICATOR_TYPE,
  title: 'TradeVault Crypto VWAP-Fib (Binance)',
  shortTitle: 'Crypto',
  paneHint: 'price',
  overlay: true,
  reactsToViewport: true,
  catalog: true,
  inputsSchema: () => CRYPTO_VWAP_FIB_INPUT_SCHEMA,
  defaultInputs: () =>
    cryptoVwapFibSettingsToVelaInputs(DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS, [], 0),
  create: () => new TradeVaultCryptoVwapFibNativeIndicator(),
};

export function ensureVelaCryptoVwapFibIndicatorRegistered(): void {
  if (!getNativeIndicator(VELA_CRYPTO_VWAP_FIB_INDICATOR_TYPE)) {
    registerNativeIndicator(TRADEVAULT_CRYPTO_VWAP_FIB_DESCRIPTOR);
  }
}
