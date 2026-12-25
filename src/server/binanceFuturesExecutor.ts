/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Standalone Binance USDⓈ-M Perpetual Futures Executor (BTCUSDT only, Phase 1).
 * 100% isolated from Gold/Forex & MT5 Bridge.
 *
 * Safety-by-default guarantees:
 * - Defaults to DEMO environment (`https://demo-fapi.binance.com`), DRY_RUN=true, ENABLED=false.
 * - Refuses to sign orders against LIVE (`https://fapi.binance.com`) unless server env
 *   `BINANCE_ALLOW_LIVE=true` is explicitly set.
 * - API key & secret live exclusively in server-side `process.env`; never persisted to disk
 *   or returned to API callers.
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

export type BinanceTradingEnv = 'demo' | 'live';
export type BinanceExecMode = 'LIMIT_MAKER' | 'MARKET_TAKER';
export type BinanceTargetMode = 'TP1' | 'TP2' | 'TP_MAX';
export type BinanceSizingMode = 'MARGIN_LEVERAGE' | 'RISK_PERCENT';
export type BinanceDirection = 'BUY' | 'SELL';

export interface BinanceFuturesConfig {
  symbol: 'BTCUSDT';
  enabled: boolean;
  paused: boolean;
  dryRun: boolean;
  env: BinanceTradingEnv;
  executionMode: BinanceExecMode;
  targetMode: BinanceTargetMode;
  sizingMode: BinanceSizingMode;
  marginOpenPct: number; // 1 .. 100
  riskPercent: number; // 0.25 .. 10
  leverage: number; // 1 .. 50
  limitExpiryBars: number; // 2 .. 12
  maxHoldHours: number; // 0 | 12 | 18 | 24 | 36 | 48
  autoBreakeven: boolean;
  feePctRoundTrip: number; // 0.00 .. 0.40
}

export interface BinanceActiveTrade {
  signalId: string;
  clientOrderId: string;
  symbol: 'BTCUSDT';
  env: BinanceTradingEnv;
  dryRun: boolean;
  direction: BinanceDirection;
  executionMode: BinanceExecMode;
  status: 'PENDING_LIMIT' | 'OPEN';
  entryPrice: number;
  stopLoss: number;
  takeProfit: number;
  slPct: number;
  qty: number;
  notionalUsdt: number;
  marginUsdt: number;
  leverage: number;
  orderId: number | null;
  slOrderId: number | null;
  tpOrderId: number | null;
  movedToBe: boolean;
  createdTimeMs: number;
  filledTimeMs: number | null;
  expiresAtMs: number;
  maxHoldUntilMs: number | null;
}

export interface BinanceExecutionLogEntry {
  id: string;
  timeMs: number;
  level: 'INFO' | 'ACTION' | 'DRY_RUN' | 'WARN' | 'ERROR';
  env: BinanceTradingEnv;
  signalId?: string;
  message: string;
  detail?: Record<string, string | number | boolean | null>;
}

export interface BinanceAccountSnapshot {
  availableUsdt: number | null;
  walletBalanceUsdt: number | null;
  positionAmt: number;
  entryPrice: number;
  unrealizedPnlUsdt: number;
  leverage: number;
  marginType: string;
  fetchedAtMs: number;
}

export interface BinanceStoredTokenAuth {
  saltHex: string;
  hashHex: string;
  updatedAtMs: number;
}

export interface BinanceFuturesPersistedState {
  version: number;
  config: BinanceFuturesConfig;
  tokenAuth: BinanceStoredTokenAuth | null;
  seenSignalIds: string[];
  activeTrade: BinanceActiveTrade | null;
  lastScanAtMs: number | null;
  lastSignalAtMs: number | null;
  lastSignalSummary: string | null;
  lastError: string | null;
  lastAccount: BinanceAccountSnapshot | null;
  logs: BinanceExecutionLogEntry[];
}

interface KlineBar {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

interface ExchangeFilters {
  tickSize: number;
  stepSize: number;
  minQty: number;
  minNotional: number;
  fetchedAtMs: number;
}

export interface CandidateCryptoSignal {
  signalId: string;
  symbol: 'BTCUSDT';
  direction: BinanceDirection;
  executionMode: BinanceExecMode;
  entry: number;
  stopLoss: number;
  takeProfit: number;
  risk: number;
  slPct: number;
  rr: number;
  targetLabel: string;
  signalBarTimeMs: number;
  isRecentUnexpired: boolean;
}

const SYMBOL = 'BTCUSDT' as const;
const TF_MINUTES = 30;
const BAR_MS = TF_MINUTES * 60_000;
const DAY_MS = 86_400_000;
const H4_MS = 4 * 3_600_000;
const POST_SL_COOLDOWN_BARS = 4;
const SWING_LOOKBACK = 24;
const MIN_IMPULSE_ATR_MULT = 3.0;
const MIN_SL_PCT = 0.6;
const MAX_SL_PCT = 4.5;
const FIB_MIN = 0.5;
const FIB_MAX = 0.786;
const MAX_SEEN_IDS = 300;
const MAX_LOGS = 80;
const POLL_INTERVAL_MS = 60_000;
const FILTERS_TTL_MS = 6 * 3_600_000;

const DEMO_FAPI_BASE = 'https://demo-fapi.binance.com';
const LIVE_FAPI_BASE = 'https://fapi.binance.com';
const MARKET_DATA_KLINES_URLS = [
  'https://fapi.binance.com/fapi/v1/klines',
  'https://demo-fapi.binance.com/fapi/v1/klines',
];

const DEFAULT_FILTERS: ExchangeFilters = {
  tickSize: 0.1,
  stepSize: 0.001,
  minQty: 0.001,
  minNotional: 100,
  fetchedAtMs: 0,
};

export function createDefaultBinanceConfig(): BinanceFuturesConfig {
  const envFromProc = String(process.env.BINANCE_TRADING_ENV || '')
    .trim()
    .toLowerCase();
  const initialEnv: BinanceTradingEnv =
    envFromProc === 'live' && isLiveTradingAllowedByServer() ? 'live' : 'demo';

  return {
    symbol: SYMBOL,
    enabled: false,
    paused: false,
    dryRun: true,
    env: initialEnv,
    executionMode: 'LIMIT_MAKER',
    targetMode: 'TP2',
    sizingMode: 'MARGIN_LEVERAGE',
    marginOpenPct: 10,
    riskPercent: 1.0,
    leverage: 10,
    limitExpiryBars: 6,
    maxHoldHours: 36,
    autoBreakeven: false,
    feePctRoundTrip: 0.04,
  };
}

export function isLiveTradingAllowedByServer(): boolean {
  return String(process.env.BINANCE_ALLOW_LIVE || '').trim().toLowerCase() === 'true';
}

export interface BinanceCredentialsDiagnostics {
  envVarNames: string[];
  apiKeyLen: number;
  apiSecretLen: number;
  apiKeyAlnumOnly: boolean;
  apiSecretAlnumOnly: boolean;
  apiKeyHasOuterQuotes: boolean;
  apiSecretHasOuterQuotes: boolean;
  apiKeyHasHiddenChars: boolean;
  apiSecretHasHiddenChars: boolean;
  apiKeyHasEquals: boolean;
  apiSecretHasEquals: boolean;
  apiKeyEqualsSecret: boolean;
  tradingEnvRaw: string;
}

export function getBinanceApiCredentialsStatus(): {
  hasApiKey: boolean;
  hasApiSecret: boolean;
  ready: boolean;
  allowLive: boolean;
  diagnostics: BinanceCredentialsDiagnostics;
} {
  const rawKey = String(process.env.BINANCE_API_KEY || '');
  const rawSecret = String(process.env.BINANCE_API_SECRET || '');
  const key = rawKey.trim();
  const secret = rawSecret.trim();
  const hasOuterQuotes = (v: string): boolean =>
    v.length >= 2 &&
    ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'")));
  const hasHidden = (v: string): boolean => /[\s\u200B-\u200D\uFEFF\u00A0]/.test(v);
  const envVarNames = Object.keys(process.env)
    .filter((k) => k.toUpperCase().includes('BINANCE'))
    .sort();
  return {
    hasApiKey: Boolean(key),
    hasApiSecret: Boolean(secret),
    ready: Boolean(key && secret),
    allowLive: isLiveTradingAllowedByServer(),
    diagnostics: {
      envVarNames,
      apiKeyLen: rawKey.length,
      apiSecretLen: rawSecret.length,
      apiKeyAlnumOnly: key.length > 0 && /^[A-Za-z0-9]+$/.test(key),
      apiSecretAlnumOnly: secret.length > 0 && /^[A-Za-z0-9]+$/.test(secret),
      apiKeyHasOuterQuotes: hasOuterQuotes(key),
      apiSecretHasOuterQuotes: hasOuterQuotes(secret),
      apiKeyHasHiddenChars: hasHidden(rawKey),
      apiSecretHasHiddenChars: hasHidden(rawSecret),
      apiKeyHasEquals: rawKey.includes('='),
      apiSecretHasEquals: rawSecret.includes('='),
      apiKeyEqualsSecret: key.length > 0 && key === secret,
      tradingEnvRaw: String(process.env.BINANCE_TRADING_ENV || '').trim().toLowerCase() || '(unset)',
    },
  };
}

function getBaseUrlForEnv(env: BinanceTradingEnv): string {
  if (env === 'live') {
    if (!isLiveTradingAllowedByServer()) {
      throw new Error(
        'Mode LIVE dikunci oleh server. Set BINANCE_ALLOW_LIVE=true di .env server jika benar-benar siap memakai uang asli.'
      );
    }
    return LIVE_FAPI_BASE;
  }
  return DEMO_FAPI_BASE;
}

function clampNum(val: unknown, fallback: number, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function normalizeBinanceConfig(
  raw: Partial<BinanceFuturesConfig> | undefined,
  base: BinanceFuturesConfig = createDefaultBinanceConfig()
): BinanceFuturesConfig {
  const src = raw || {};
  const executionMode: BinanceExecMode =
    src.executionMode === 'MARKET_TAKER' ? 'MARKET_TAKER' : 'LIMIT_MAKER';
  const targetMode: BinanceTargetMode =
    src.targetMode === 'TP1' || src.targetMode === 'TP_MAX' ? src.targetMode : 'TP2';
  const sizingMode: BinanceSizingMode =
    src.sizingMode === 'RISK_PERCENT' ? 'RISK_PERCENT' : 'MARGIN_LEVERAGE';
  const requestedEnv: BinanceTradingEnv = src.env === 'live' ? 'live' : 'demo';
  const env: BinanceTradingEnv =
    requestedEnv === 'live' && isLiveTradingAllowedByServer() ? 'live' : 'demo';

  const allowedHold = [0, 12, 18, 24, 36, 48];
  const rawHold = Math.round(Number(src.maxHoldHours ?? base.maxHoldHours));
  const maxHoldHours = allowedHold.includes(rawHold) ? rawHold : 36;

  const defaultFee = executionMode === 'MARKET_TAKER' ? 0.1 : 0.04;

  return {
    symbol: SYMBOL,
    enabled: typeof src.enabled === 'boolean' ? src.enabled : base.enabled,
    paused: typeof src.paused === 'boolean' ? src.paused : base.paused,
    dryRun: typeof src.dryRun === 'boolean' ? src.dryRun : base.dryRun,
    env,
    executionMode,
    targetMode,
    sizingMode,
    marginOpenPct: Math.round(clampNum(src.marginOpenPct, base.marginOpenPct, 1, 100)),
    riskPercent: Number(clampNum(src.riskPercent, base.riskPercent, 0.25, 10).toFixed(2)),
    leverage: Math.round(clampNum(src.leverage, base.leverage, 1, 50)),
    limitExpiryBars: Math.round(clampNum(src.limitExpiryBars, base.limitExpiryBars, 2, 12)),
    maxHoldHours,
    autoBreakeven: typeof src.autoBreakeven === 'boolean' ? src.autoBreakeven : base.autoBreakeven,
    feePctRoundTrip: Number(clampNum(src.feePctRoundTrip, defaultFee, 0, 0.4).toFixed(3)),
  };
}

function roundToStep(value: number, step: number, mode: 'floor' | 'round' = 'floor'): number {
  if (!Number.isFinite(value) || step <= 0) return value;
  const inv = 1 / step;
  const scaled = value * inv;
  const rounded = mode === 'floor' ? Math.floor(scaled + 1e-9) : Math.round(scaled);
  const decimals = Math.max(0, Math.min(8, Math.ceil(-Math.log10(step))));
  return Number((rounded / inv).toFixed(decimals));
}

function formatPriceByTick(price: number, tickSize: number): string {
  const decimals = Math.max(0, Math.min(8, Math.ceil(-Math.log10(tickSize))));
  return roundToStep(price, tickSize, 'round').toFixed(decimals);
}

function formatQtyByStep(qty: number, stepSize: number): string {
  const decimals = Math.max(0, Math.min(8, Math.ceil(-Math.log10(stepSize))));
  return roundToStep(qty, stepSize, 'floor').toFixed(decimals);
}

function buildClientOrderId(signalId: string, suffix: string): string {
  const hash = crypto.createHash('sha1').update(`${signalId}:${suffix}`).digest('hex').slice(0, 18);
  return `tvvf_${suffix}_${hash}`;
}

function resolveTargetMult(targetMode: BinanceTargetMode): { mult: number; label: string } {
  if (targetMode === 'TP1') return { mult: 1.5, label: 'TP1' };
  if (targetMode === 'TP_MAX') return { mult: 2.5, label: 'TP3' };
  return { mult: 2.0, label: 'TP2' };
}

/**
 * Exact causal VWAP-Fib signal evaluator for BTCUSDT M30
 * Mirrors src/utils/velaCryptoVwapFibIndicator.ts (zero lookahead, closed 4H EMA20/50 >= 35).
 */
export function detectLatestBtcVwapFibSignal(
  bars: readonly KlineBar[],
  config: BinanceFuturesConfig
): { signal: CandidateCryptoSignal | null; summary: string } {
  const n = bars.length;
  if (n < 320) {
    return { signal: null, summary: `Menunggu histori candle BTCUSDT (${n}/320 bar M30).` };
  }

  const atr14 = new Array<number>(n).fill(0);
  const vwapArr = new Array<number>(n).fill(0);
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
    const b = bars[i];
    const tp = (b.high + b.low + b.close) / 3;
    const day = Math.floor(b.time / DAY_MS);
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
      const prevClose = bars[i - 1].close;
      const tr = Math.max(
        b.high - b.low,
        Math.abs(b.high - prevClose),
        Math.abs(b.low - prevClose)
      );
      if (i < 14) {
        atrSum += tr;
        atr14[i] = i === 13 ? (atrSum + (bars[0].high - bars[0].low)) / 14 : tr;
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

  const targetMeta = resolveTargetMult(config.targetMode);
  const maxHoldBars =
    config.maxHoldHours > 0 ? Math.max(1, Math.round((config.maxHoldHours * 3_600_000) / BAR_MS)) : Infinity;
  const isLimitMode = config.executionMode === 'LIMIT_MAKER';

  let activeUntil = -1;
  let lastSlBar = -999;
  let latestCandidate: CandidateCryptoSignal | null = null;

  for (let i = Math.max(SWING_LOOKBACK + 2, 200); i <= n - 2; i++) {
    if (i <= activeUntil) continue;
    if (i - lastSlBar < POST_SL_COOLDOWN_BARS) continue;

    const bar = bars[i];
    const prev = bars[i - 1];
    const atr = atr14[i];
    if (atr <= 0) continue;

    if (volMa20[i] > 0 && bar.volume < volMa20[i] * 0.8) continue;

    const hIdx = h4IdxMap[i];
    if (hIdx < 35 || hIdx >= h4Count) continue;
    const htfBull = h4Ema20[hIdx] > h4Ema50[hIdx];
    const htfBear = h4Ema20[hIdx] < h4Ema50[hIdx];
    if (!htfBull && !htfBear) continue;

    const bullBias = htfBull && bar.close > vwapArr[i];
    const bearBias = htfBear && bar.close < vwapArr[i];
    if (!bullBias && !bearBias) continue;

    let swHi = -Infinity;
    let swLo = Infinity;
    let hiIdx = i - 1;
    let loIdx = i - 1;
    for (let k = Math.max(0, i - SWING_LOOKBACK); k < i; k++) {
      if (bars[k].high > swHi) {
        swHi = bars[k].high;
        hiIdx = k;
      }
      if (bars[k].low < swLo) {
        swLo = bars[k].low;
        loIdx = k;
      }
    }

    const leg = swHi - swLo;
    if (leg < atr * MIN_IMPULSE_ATR_MULT) continue;

    let direction: BinanceDirection | null = null;
    if (bullBias && loIdx < hiIdx) {
      const fibMinLvl = swHi - leg * FIB_MIN;
      const fibMaxLvl = swHi - leg * FIB_MAX;
      if (
        prev.low <= fibMinLvl &&
        bar.low >= fibMaxLvl - atr * 0.3 &&
        bar.close > bar.open &&
        bar.close > prev.high
      ) {
        direction = 'BUY';
      }
    } else if (bearBias && hiIdx < loIdx) {
      const fibMinLvl = swLo + leg * FIB_MIN;
      const fibMaxLvl = swLo + leg * FIB_MAX;
      if (
        prev.high >= fibMinLvl &&
        bar.high <= fibMaxLvl + atr * 0.3 &&
        bar.close < bar.open &&
        bar.close < prev.low
      ) {
        direction = 'SELL';
      }
    }
    if (!direction) continue;

    const isBuy = direction === 'BUY';
    const entry = Number((isLimitMode ? (bar.open + bar.close) / 2 : bars[i + 1].open).toFixed(2));
    const pbLow = Math.min(prev.low, bar.low);
    const pbHigh = Math.max(prev.high, bar.high);
    const rawDist = isBuy ? entry - pbLow + atr * 0.35 : pbHigh - entry + atr * 0.35;
    const minDist = Math.max(entry * (MIN_SL_PCT / 100), atr * 1.8);
    const maxDist = entry * (MAX_SL_PCT / 100);
    if (minDist > maxDist || rawDist > maxDist || entry <= 0) continue;

    const riskDist = Math.min(maxDist, Math.max(minDist, rawDist));
    const stopLoss = Number((isBuy ? entry - riskDist : entry + riskDist).toFixed(2));
    const risk = Math.abs(entry - stopLoss);
    if (risk <= 0) continue;
    const takeProfit = Number((isBuy ? entry + risk * targetMeta.mult : entry - risk * targetMeta.mult).toFixed(2));
    const slPct = Number(((risk / entry) * 100).toFixed(2));

    const signalId = `crypto_vf_M30_${SYMBOL}_${direction}_${isLimitMode ? 'LIMIT' : 'MARKET'}_${bar.time}`;

    // Only treat the LAST closed candle (`n - 2`) as an actionable live entry trigger
    if (i === n - 2) {
      latestCandidate = {
        signalId,
        symbol: SYMBOL,
        direction,
        executionMode: config.executionMode,
        entry,
        stopLoss,
        takeProfit,
        risk,
        slPct,
        rr: targetMeta.mult,
        targetLabel: targetMeta.label,
        signalBarTimeMs: bar.time,
        isRecentUnexpired: true,
      };
    }

    // Track state causally so cooldown / active trade mirrors App history
    let fillBar: number | null = isLimitMode ? null : i + 1;
    if (isLimitMode) {
      const lastWait = Math.min(n - 1, i + config.limitExpiryBars);
      for (let m = i + 1; m <= lastWait; m++) {
        if (isBuy ? bars[m].low <= entry : bars[m].high >= entry) {
          fillBar = m;
          break;
        }
      }
      if (fillBar === null) {
        if (i + config.limitExpiryBars > n - 1) activeUntil = n - 1;
        continue;
      }
    }

    if (fillBar === null) continue;
    let closed = false;
    for (let j = fillBar; j < n; j++) {
      const cb = bars[j];
      if (isBuy ? cb.low <= stopLoss : cb.high >= stopLoss) {
        lastSlBar = j;
        activeUntil = j;
        closed = true;
        break;
      }
      if (isBuy ? cb.high >= takeProfit : cb.low <= takeProfit) {
        activeUntil = j;
        closed = true;
        break;
      }
      if (j >= fillBar + maxHoldBars) {
        const diff = isBuy ? cb.close - entry : entry - cb.close;
        if (diff < 0) lastSlBar = j;
        activeUntil = j;
        closed = true;
        break;
      }
    }
    if (!closed) activeUntil = n - 1;
  }

  const lastClosed = bars[n - 2];
  const lastHIdx = h4IdxMap[n - 2];
  const biasText =
    lastHIdx >= 35
      ? h4Ema20[lastHIdx] > h4Ema50[lastHIdx]
        ? '4H BULL'
        : h4Ema20[lastHIdx] < h4Ema50[lastHIdx]
          ? '4H BEAR'
          : '4H FLAT'
      : '4H WARMUP';
  const pxVsVwap = lastClosed.close >= vwapArr[n - 2] ? 'di atas VWAP' : 'di bawah VWAP';

  if (latestCandidate) {
    return {
      signal: latestCandidate,
      summary: `SINYAL ${latestCandidate.direction} ${latestCandidate.executionMode} @ ${latestCandidate.entry} | SL ${latestCandidate.stopLoss} (${latestCandidate.slPct}%) | ${latestCandidate.targetLabel} ${latestCandidate.takeProfit}`,
    };
  }

  return {
    signal: null,
    summary: `Scan OK · ${biasText} · BTC ${lastClosed.close.toFixed(1)} (${pxVsVwap}) · Tidak ada trigger baru di candle closed.`,
  };
}

export class BinanceFuturesExecutor {
  private readonly stateFilePath: string;
  private readonly dataDir: string;
  private state: BinanceFuturesPersistedState;
  private timer: NodeJS.Timeout | null = null;
  private runningCycle = false;
  private filtersCache: ExchangeFilters = { ...DEFAULT_FILTERS };
  private timeOffsetMs = 0;
  private lastTimeSyncMs = 0;
  private lastDiagAtMs = 0;

  constructor(baseDir: string) {
    this.dataDir = path.resolve(baseDir, 'data');
    this.stateFilePath = path.resolve(this.dataDir, 'binance_futures_state.json');
    if (!this.stateFilePath.startsWith(this.dataDir + path.sep)) {
      throw new Error('Invalid Binance Futures state storage path');
    }
    this.state = this.loadState();
  }

  private createEmptyState(): BinanceFuturesPersistedState {
    return {
      version: 1,
      config: createDefaultBinanceConfig(),
      tokenAuth: null,
      seenSignalIds: [],
      activeTrade: null,
      lastScanAtMs: null,
      lastSignalAtMs: null,
      lastSignalSummary: null,
      lastError: null,
      lastAccount: null,
      logs: [],
    };
  }

  private loadState(): BinanceFuturesPersistedState {
    try {
      if (!fs.existsSync(this.stateFilePath)) return this.createEmptyState();
      const raw = fs.readFileSync(this.stateFilePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<BinanceFuturesPersistedState>;
      return {
        version: 1,
        config: normalizeBinanceConfig(parsed.config),
        tokenAuth:
          parsed.tokenAuth &&
          typeof parsed.tokenAuth.saltHex === 'string' &&
          typeof parsed.tokenAuth.hashHex === 'string'
            ? parsed.tokenAuth
            : null,
        seenSignalIds: Array.isArray(parsed.seenSignalIds)
          ? parsed.seenSignalIds.filter((s): s is string => typeof s === 'string').slice(-MAX_SEEN_IDS)
          : [],
        activeTrade: parsed.activeTrade && typeof parsed.activeTrade.signalId === 'string' ? parsed.activeTrade : null,
        lastScanAtMs: typeof parsed.lastScanAtMs === 'number' ? parsed.lastScanAtMs : null,
        lastSignalAtMs: typeof parsed.lastSignalAtMs === 'number' ? parsed.lastSignalAtMs : null,
        lastSignalSummary: typeof parsed.lastSignalSummary === 'string' ? parsed.lastSignalSummary : null,
        lastError: typeof parsed.lastError === 'string' ? parsed.lastError : null,
        lastAccount: parsed.lastAccount || null,
        logs: Array.isArray(parsed.logs) ? parsed.logs.slice(-MAX_LOGS) : [],
      };
    } catch {
      return this.createEmptyState();
    }
  }

  private saveState(): void {
    fs.mkdirSync(this.dataDir, { recursive: true });
    const tmp = `${this.stateFilePath}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(this.state, null, 2), { encoding: 'utf8', mode: 0o600 });
    fs.renameSync(tmp, this.stateFilePath);
  }

  private pushLog(
    level: BinanceExecutionLogEntry['level'],
    message: string,
    extra?: { signalId?: string; detail?: Record<string, string | number | boolean | null> }
  ): void {
    this.state.logs.push({
      id: `${Date.now()}_${crypto.randomBytes(3).toString('hex')}`,
      timeMs: Date.now(),
      level,
      env: this.state.config.env,
      signalId: extra?.signalId,
      message,
      detail: extra?.detail,
    });
    if (this.state.logs.length > MAX_LOGS) {
      this.state.logs = this.state.logs.slice(-MAX_LOGS);
    }
  }

  getStateSnapshot(): BinanceFuturesPersistedState {
    return this.state;
  }

  getTokenAuth(): BinanceStoredTokenAuth | null {
    return this.state.tokenAuth;
  }

  setTokenAuth(auth: BinanceStoredTokenAuth): void {
    this.state.tokenAuth = auth;
    this.saveState();
  }

  updateConfig(patch: Partial<BinanceFuturesConfig>): BinanceFuturesConfig {
    const prev = this.state.config;
    const next = normalizeBinanceConfig({ ...prev, ...patch }, prev);
    this.state.config = next;
    this.pushLog('INFO', `Konfigurasi diperbarui: env=${next.env.toUpperCase()}, dryRun=${next.dryRun}, enabled=${next.enabled}, paused=${next.paused}, mode=${next.executionMode}, sizing=${next.sizingMode}, lev=${next.leverage}x, maxHold=${next.maxHoldHours}h`);
    this.saveState();
    return next;
  }

  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => {
      if (this.state.config.enabled && !this.state.config.paused) {
        void this.runCycle('poll');
      }
    }, POLL_INTERVAL_MS);
    this.timer.unref?.();
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private async fetchWithTimeout(url: string, init: RequestInit = {}, timeoutMs = 10_000): Promise<Response> {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), timeoutMs);
    try {
      return await fetch(url, { ...init, signal: ctrl.signal });
    } finally {
      clearTimeout(t);
    }
  }

  private async syncServerTime(baseUrl: string): Promise<void> {
    if (Date.now() - this.lastTimeSyncMs < 10 * 60_000) return;
    try {
      const res = await this.fetchWithTimeout(`${baseUrl}/fapi/v1/time`, {}, 6000);
      if (res.ok) {
        const data = (await res.json()) as { serverTime?: number };
        if (typeof data.serverTime === 'number' && Number.isFinite(data.serverTime)) {
          this.timeOffsetMs = data.serverTime - Date.now();
          this.lastTimeSyncMs = Date.now();
        }
      }
    } catch {
      // keep previous offset
    }
  }

  private async signedRequest<T>(
    env: BinanceTradingEnv,
    method: 'GET' | 'POST' | 'DELETE',
    endpointPath: string,
    params: Record<string, string | number | boolean> = {}
  ): Promise<T> {
    const stripOuterQuotes = (val: string): string => {
      const trimmed = val.trim();
      if (
        trimmed.length >= 2 &&
        ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
          (trimmed.startsWith("'") && trimmed.endsWith("'")))
      ) {
        return trimmed.slice(1, -1).trim();
      }
      return trimmed;
    };
    const apiKey = stripOuterQuotes(String(process.env.BINANCE_API_KEY || ''));
    const apiSecret = stripOuterQuotes(String(process.env.BINANCE_API_SECRET || ''));
    if (!apiKey || !apiSecret) {
      throw new Error('BINANCE_API_KEY / BINANCE_API_SECRET belum diatur di .env server.');
    }

    const baseUrl = getBaseUrlForEnv(env);
    await this.syncServerTime(baseUrl);

    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      qs.set(k, String(v));
    }
    qs.set('recvWindow', '5000');
    qs.set('timestamp', String(Math.round(Date.now() + this.timeOffsetMs)));

    const queryStr = qs.toString();
    const signature = crypto.createHmac('sha256', apiSecret).update(queryStr).digest('hex');
    const fullUrl = `${baseUrl}${endpointPath}?${queryStr}&signature=${signature}`;

    const headers: Record<string, string> = {
      'X-MBX-APIKEY': apiKey,
    };
    if (method !== 'GET') {
      headers['Content-Type'] = 'application/x-www-form-urlencoded';
    }

    const res = await this.fetchWithTimeout(fullUrl, {
      method,
      headers,
    });
    const text = await res.text();
    let parsed: any = null;
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = { msg: text.slice(0, 200) };
    }
    if (!res.ok) {
      const code = parsed?.code !== undefined ? ` (${parsed.code})` : '';
      const msg = parsed?.msg || `HTTP ${res.status}`;
      const err = new Error(`Binance API error${code} [${endpointPath}]: ${msg}`) as Error & { binanceCode?: number };
      if (typeof parsed?.code === 'number') err.binanceCode = parsed.code;
      throw err;
    }
    return parsed as T;
  }

  private async fetchBtcFilters(env: BinanceTradingEnv): Promise<ExchangeFilters> {
    if (Date.now() - this.filtersCache.fetchedAtMs < FILTERS_TTL_MS) {
      return this.filtersCache;
    }
    const baseUrl = env === 'live' ? LIVE_FAPI_BASE : DEMO_FAPI_BASE;
    try {
      const res = await this.fetchWithTimeout(`${baseUrl}/fapi/v1/exchangeInfo?symbol=${SYMBOL}`, {}, 8000);
      if (res.ok) {
        const data = (await res.json()) as {
          symbols?: Array<{ symbol: string; filters?: Array<Record<string, string>> }>;
        };
        const symInfo = data.symbols?.find((s) => s.symbol === SYMBOL);
        if (symInfo?.filters) {
          let tickSize = DEFAULT_FILTERS.tickSize;
          let stepSize = DEFAULT_FILTERS.stepSize;
          let minQty = DEFAULT_FILTERS.minQty;
          let minNotional = DEFAULT_FILTERS.minNotional;
          for (const f of symInfo.filters) {
            if (f.filterType === 'PRICE_FILTER' && f.tickSize) tickSize = parseFloat(f.tickSize) || tickSize;
            if (f.filterType === 'LOT_SIZE') {
              if (f.stepSize) stepSize = parseFloat(f.stepSize) || stepSize;
              if (f.minQty) minQty = parseFloat(f.minQty) || minQty;
            }
            if ((f.filterType === 'MIN_NOTIONAL' || f.filterType === 'NOTIONAL') && f.notional) {
              minNotional = parseFloat(f.notional) || minNotional;
            }
          }
          this.filtersCache = { tickSize, stepSize, minQty, minNotional, fetchedAtMs: Date.now() };
        }
      }
    } catch {
      // fall back to safe BTCUSDT defaults
    }
    return this.filtersCache;
  }

  private async fetchBtcM30Klines(limit = 600): Promise<KlineBar[]> {
    const qs = new URLSearchParams({
      symbol: SYMBOL,
      interval: '30m',
      limit: String(Math.min(1000, Math.max(350, limit))),
    });
    for (const base of MARKET_DATA_KLINES_URLS) {
      try {
        const res = await this.fetchWithTimeout(`${base}?${qs.toString()}`, {}, 9000);
        if (!res.ok) continue;
        const raw = (await res.json()) as any[];
        if (!Array.isArray(raw) || raw.length === 0) continue;
        return raw.map((row) => ({
          time: Number(row[0]),
          open: parseFloat(row[1]),
          high: parseFloat(row[2]),
          low: parseFloat(row[3]),
          close: parseFloat(row[4]),
          volume: parseFloat(row[5]),
        }));
      } catch {
        // try next endpoint
      }
    }
    throw new Error('Gagal mengambil candle M30 BTCUSDT dari Binance Futures.');
  }

  async refreshAccountSnapshot(): Promise<BinanceAccountSnapshot | null> {
    const creds = getBinanceApiCredentialsStatus();
    if (!creds.ready) return null;
    const env = this.state.config.env;
    const [balances, positions] = await Promise.all([
      this.signedRequest<Array<{ asset: string; balance: string; availableBalance: string }>>(
        env,
        'GET',
        '/fapi/v2/balance'
      ),
      this.signedRequest<
        Array<{
          symbol: string;
          positionAmt: string;
          entryPrice: string;
          unRealizedProfit: string;
          leverage: string;
          marginType: string;
        }>
      >(env, 'GET', '/fapi/v2/positionRisk', { symbol: SYMBOL }),
    ]);

    const usdt = balances.find((b) => b.asset === 'USDT');
    const pos = positions.find((p) => p.symbol === SYMBOL);
    const snap: BinanceAccountSnapshot = {
      walletBalanceUsdt: usdt ? parseFloat(usdt.balance) : null,
      availableUsdt: usdt ? parseFloat(usdt.availableBalance) : null,
      positionAmt: pos ? parseFloat(pos.positionAmt) : 0,
      entryPrice: pos ? parseFloat(pos.entryPrice) : 0,
      unrealizedPnlUsdt: pos ? parseFloat(pos.unRealizedProfit) : 0,
      leverage: pos ? parseInt(pos.leverage, 10) || this.state.config.leverage : this.state.config.leverage,
      marginType: pos?.marginType || 'isolated',
      fetchedAtMs: Date.now(),
    };
    this.state.lastAccount = snap;
    return snap;
  }

  private async diagnoseDemoAuthMismatch(): Promise<string> {
    this.lastDiagAtMs = Date.now();
    const stripOuterQuotes = (val: string): string => {
      const trimmed = val.trim();
      if (
        trimmed.length >= 2 &&
        ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
          (trimmed.startsWith("'") && trimmed.endsWith("'")))
      ) {
        return trimmed.slice(1, -1).trim();
      }
      return trimmed;
    };
    const apiKey = stripOuterQuotes(String(process.env.BINANCE_API_KEY || ''));
    const apiSecret = stripOuterQuotes(String(process.env.BINANCE_API_SECRET || ''));
    if (!apiKey || !apiSecret) return 'BINANCE_API_KEY/SECRET kosong di server.';

    const probe = async (
      label: string,
      baseUrl: string,
      endpoint: string,
      key: string,
      secret: string
    ): Promise<{ label: string; ok: boolean; status: number; code?: number }> => {
      try {
        let ts = Date.now();
        try {
          const tRes = await this.fetchWithTimeout(`${baseUrl}/fapi/v1/time`, {}, 5000);
          if (tRes.ok) {
            const tData = (await tRes.json()) as { serverTime?: number };
            if (typeof tData.serverTime === 'number') ts = tData.serverTime;
          }
        } catch {
          // keep local ts
        }
        const qs = new URLSearchParams({ recvWindow: '5000', timestamp: String(Math.round(ts)) });
        const queryStr = qs.toString();
        const sig = crypto.createHmac('sha256', secret).update(queryStr).digest('hex');
        const res = await this.fetchWithTimeout(
          `${baseUrl}${endpoint}?${queryStr}&signature=${sig}`,
          { method: 'GET', headers: { 'X-MBX-APIKEY': key } },
          6000
        );
        if (res.ok) return { label, ok: true, status: res.status };
        const txt = await res.text();
        let code: number | undefined;
        try {
          const parsed = JSON.parse(txt) as { code?: number };
          if (typeof parsed.code === 'number') code = parsed.code;
        } catch {
          // non-json error
        }
        return { label, ok: false, status: res.status, code };
      } catch {
        return { label, ok: false, status: 0 };
      }
    };

    const [v3Demo, legacyTestnet, swappedDemo] = await Promise.all([
      probe('demo-v3', DEMO_FAPI_BASE, '/fapi/v3/balance', apiKey, apiSecret),
      probe('testnet', 'https://testnet.binancefuture.com', '/fapi/v2/balance', apiKey, apiSecret),
      probe('demo-swapped', DEMO_FAPI_BASE, '/fapi/v2/balance', apiSecret, apiKey),
    ]);

    if (v3Demo.ok) {
      return 'Koneksi BERHASIL di demo-fapi /fapi/v3/balance! Endpoint v2 perlu dialihkan ke v3.';
    }
    if (legacyTestnet.ok) {
      return 'Koneksi BERHASIL di testnet.binancefuture.com (key ini berasal dari Testnet lama, bukan demo.binance.com).';
    }
    if (swappedDemo.ok) {
      return 'TERDETEKSI TERTUKAR: BINANCE_API_KEY dan BINANCE_API_SECRET saling tertukar posisi di Secrets server!';
    }

    const fmt = (r: { label: string; status: number; code?: number }) =>
      `${r.label}=${r.code ?? `HTTP${r.status}`}`;
    return `Semua uji demo gagal (${fmt(v3Demo)}, ${fmt(legacyTestnet)}, ${fmt(swappedDemo)}) — artinya pasangan API Key & Secret di Secrets server tidak cocok atau berasal dari akun live/sudah dicabut.`;
  }

  private async ensureIsolatedAndLeverage(env: BinanceTradingEnv, leverage: number): Promise<void> {
    try {
      await this.signedRequest(env, 'POST', '/fapi/v1/marginType', {
        symbol: SYMBOL,
        marginType: 'ISOLATED',
      });
    } catch (err: any) {
      // -4046: "No need to change margin type."
      if (err?.binanceCode !== -4046) {
        throw err;
      }
    }
    await this.signedRequest(env, 'POST', '/fapi/v1/leverage', {
      symbol: SYMBOL,
      leverage,
    });
  }

  private computeOrderSize(
    availableUsdt: number,
    entry: number,
    slPct: number,
    config: BinanceFuturesConfig,
    filters: ExchangeFilters
  ): { qty: number; notionalUsdt: number; marginUsdt: number } {
    const safeCap = Math.max(0, availableUsdt);
    const rawNotional =
      config.sizingMode === 'MARGIN_LEVERAGE'
        ? safeCap * (config.marginOpenPct / 100) * config.leverage
        : Math.min(
            slPct > 0 ? (safeCap * (config.riskPercent / 100)) / (slPct / 100) : 0,
            safeCap * config.leverage
          );
    const rawQty = entry > 0 ? rawNotional / entry : 0;
    const qty = roundToStep(rawQty, filters.stepSize, 'floor');
    const notionalUsdt = Number((qty * entry).toFixed(2));
    const marginUsdt = Number((notionalUsdt / config.leverage).toFixed(2));
    return { qty, notionalUsdt, marginUsdt };
  }

  private async placeProtectionOrders(
    env: BinanceTradingEnv,
    trade: BinanceActiveTrade,
    filters: ExchangeFilters
  ): Promise<void> {
    const closeSide = trade.direction === 'BUY' ? 'SELL' : 'BUY';
    const slPriceStr = formatPriceByTick(trade.stopLoss, filters.tickSize);
    const tpPriceStr = formatPriceByTick(trade.takeProfit, filters.tickSize);

    const slRes = await this.signedRequest<{ orderId: number }>(env, 'POST', '/fapi/v1/order', {
      symbol: SYMBOL,
      side: closeSide,
      type: 'STOP_MARKET',
      stopPrice: slPriceStr,
      closePosition: 'true',
      workingType: 'MARK_PRICE',
      newClientOrderId: buildClientOrderId(trade.signalId, 'sl'),
    });
    const tpRes = await this.signedRequest<{ orderId: number }>(env, 'POST', '/fapi/v1/order', {
      symbol: SYMBOL,
      side: closeSide,
      type: 'TAKE_PROFIT_MARKET',
      stopPrice: tpPriceStr,
      closePosition: 'true',
      workingType: 'MARK_PRICE',
      newClientOrderId: buildClientOrderId(trade.signalId, 'tp'),
    });
    trade.slOrderId = slRes.orderId;
    trade.tpOrderId = tpRes.orderId;
  }

  private async cancelAllBtcOrders(env: BinanceTradingEnv): Promise<void> {
    await this.signedRequest(env, 'DELETE', '/fapi/v1/allOpenOrders', { symbol: SYMBOL });
  }

  private async manageActiveTrade(bars: KlineBar[]): Promise<void> {
    const trade = this.state.activeTrade;
    if (!trade) return;

    const nowMs = Date.now();
    const lastPrice = bars[bars.length - 1]?.close ?? trade.entryPrice;
    const cfg = this.state.config;

    // 1. DRY_RUN lifecycle simulation
    if (trade.dryRun) {
      if (trade.status === 'PENDING_LIMIT') {
        const lastBar = bars[bars.length - 1];
        const touched = trade.direction === 'BUY' ? lastBar.low <= trade.entryPrice : lastBar.high >= trade.entryPrice;
        if (touched) {
          trade.status = 'OPEN';
          trade.filledTimeMs = nowMs;
          trade.maxHoldUntilMs = cfg.maxHoldHours > 0 ? nowMs + cfg.maxHoldHours * 3_600_000 : null;
          this.pushLog('DRY_RUN', `[DRY-RUN] Limit ${trade.direction} terisi @ ${trade.entryPrice} | SL ${trade.stopLoss} | TP ${trade.takeProfit}`, { signalId: trade.signalId });
        } else if (nowMs >= trade.expiresAtMs) {
          this.pushLog('DRY_RUN', `[DRY-RUN] Pending Limit ${trade.direction} kedaluwarsa & dibatalkan.`, { signalId: trade.signalId });
          this.state.activeTrade = null;
        }
        return;
      }

      const hitSl = trade.direction === 'BUY' ? lastPrice <= trade.stopLoss : lastPrice >= trade.stopLoss;
      const hitTp = trade.direction === 'BUY' ? lastPrice >= trade.takeProfit : lastPrice <= trade.takeProfit;
      const hitTime = trade.maxHoldUntilMs !== null && nowMs >= trade.maxHoldUntilMs;
      if (hitSl || hitTp || hitTime) {
        const reason = hitSl ? 'SL' : hitTp ? 'TP' : `TIME-STOP ${cfg.maxHoldHours}h`;
        this.pushLog('DRY_RUN', `[DRY-RUN] Posisi ${trade.direction} ditutup (${reason}) @ ${lastPrice}.`, { signalId: trade.signalId });
        this.state.activeTrade = null;
      }
      return;
    }

    // 2. Real DEMO / LIVE exchange order management
    const creds = getBinanceApiCredentialsStatus();
    if (!creds.ready) return;
    const filters = await this.fetchBtcFilters(trade.env);
    const snap = await this.refreshAccountSnapshot();
    const hasOpenPos = snap !== null && Math.abs(snap.positionAmt) > 0;

    if (trade.status === 'PENDING_LIMIT') {
      if (hasOpenPos) {
        if (snap.entryPrice > 0 && Number.isFinite(snap.entryPrice)) {
          trade.entryPrice = snap.entryPrice;
        }
        trade.status = 'OPEN';
        trade.filledTimeMs = nowMs;
        trade.maxHoldUntilMs = cfg.maxHoldHours > 0 ? nowMs + cfg.maxHoldHours * 3_600_000 : null;
        await this.placeProtectionOrders(trade.env, trade, filters);
        this.pushLog('ACTION', `Limit ${trade.direction} terisi di Binance ${trade.env.toUpperCase()} — SL & TP terpasang.`, {
          signalId: trade.signalId,
          detail: { entry: snap.entryPrice, sl: trade.stopLoss, tp: trade.takeProfit },
        });
      } else if (nowMs >= trade.expiresAtMs) {
        await this.cancelAllBtcOrders(trade.env);
        this.pushLog('INFO', `Pending Limit ${trade.direction} kedaluwarsa (${cfg.limitExpiryBars} bar) — order dibatalkan.`, {
          signalId: trade.signalId,
        });
        this.state.activeTrade = null;
      }
      return;
    }

    if (!hasOpenPos) {
      await this.cancelAllBtcOrders(trade.env).catch(() => undefined);
      this.pushLog('INFO', `Posisi ${trade.direction} BTCUSDT sudah tertutup di Binance (SL/TP/manual).`, {
        signalId: trade.signalId,
      });
      this.state.activeTrade = null;
      return;
    }

    // Hard Time-Stop exit
    if (trade.maxHoldUntilMs !== null && nowMs >= trade.maxHoldUntilMs) {
      await this.emergencyCloseInternal(trade.env, `TIME-STOP ${cfg.maxHoldHours}h`);
      return;
    }

    // Optional Auto-BE at +1.0R
    if (cfg.autoBreakeven && !trade.movedToBe) {
      const risk = Math.abs(trade.entryPrice - trade.stopLoss);
      const reachedBe =
        trade.direction === 'BUY'
          ? lastPrice >= trade.entryPrice + risk
          : lastPrice <= trade.entryPrice - risk;
      if (reachedBe && risk > 0) {
        const closeSide = trade.direction === 'BUY' ? 'SELL' : 'BUY';
        if (trade.slOrderId) {
          await this.signedRequest(trade.env, 'DELETE', '/fapi/v1/order', {
            symbol: SYMBOL,
            orderId: trade.slOrderId,
          }).catch(() => undefined);
        }
        const beRes = await this.signedRequest<{ orderId: number }>(trade.env, 'POST', '/fapi/v1/order', {
          symbol: SYMBOL,
          side: closeSide,
          type: 'STOP_MARKET',
          stopPrice: formatPriceByTick(trade.entryPrice, filters.tickSize),
          closePosition: 'true',
          workingType: 'MARK_PRICE',
          newClientOrderId: buildClientOrderId(trade.signalId, 'be'),
        });
        trade.slOrderId = beRes.orderId;
        trade.stopLoss = trade.entryPrice;
        trade.movedToBe = true;
        this.pushLog('ACTION', `Auto-BE +1.0R aktif — SL dipindah ke entry ${trade.entryPrice}.`, { signalId: trade.signalId });
      }
    }
  }

  private async emergencyCloseInternal(env: BinanceTradingEnv, reason: string): Promise<string> {
    const trade = this.state.activeTrade;
    if (trade?.dryRun) {
      this.state.activeTrade = null;
      this.pushLog('DRY_RUN', `[DRY-RUN] Emergency close: ${reason}.`, { signalId: trade.signalId });
      this.saveState();
      return `[DRY-RUN] Posisi simulasi BTCUSDT ditutup (${reason}).`;
    }

    const creds = getBinanceApiCredentialsStatus();
    if (!creds.ready) {
      this.state.activeTrade = null;
      this.saveState();
      return 'API key server belum diatur — state lokal dibersihkan.';
    }

    await this.cancelAllBtcOrders(env);
    const snap = await this.refreshAccountSnapshot();
    const posAmt = snap?.positionAmt ?? 0;
    if (Math.abs(posAmt) > 0) {
      const filters = await this.fetchBtcFilters(env);
      const closeSide = posAmt > 0 ? 'SELL' : 'BUY';
      const qtyStr = formatQtyByStep(Math.abs(posAmt), filters.stepSize);
      await this.signedRequest(env, 'POST', '/fapi/v1/order', {
        symbol: SYMBOL,
        side: closeSide,
        type: 'MARKET',
        quantity: qtyStr,
        reduceOnly: 'true',
      });
      this.pushLog('ACTION', `Posisi BTCUSDT ditutup (${reason}): ${closeSide} ${qtyStr} BTC.`, {
        signalId: trade?.signalId,
      });
    } else {
      this.pushLog('INFO', `Order terbuka dibatalkan (${reason}); tidak ada posisi aktif.`, {
        signalId: trade?.signalId,
      });
    }
    this.state.activeTrade = null;
    await this.refreshAccountSnapshot().catch(() => undefined);
    this.saveState();
    return `Order dibatalkan & posisi BTCUSDT ditutup (${reason}).`;
  }

  async emergencyClose(): Promise<string> {
    return this.emergencyCloseInternal(this.state.config.env, 'Manual Emergency Close');
  }

  async runCycle(reason: 'poll' | 'manual'): Promise<{
    scanned: boolean;
    summary: string;
    actionTaken: boolean;
    error: string | null;
  }> {
    if (this.runningCycle) {
      return {
        scanned: false,
        summary: 'Siklus scan sebelumnya masih berjalan.',
        actionTaken: false,
        error: null,
      };
    }
    this.runningCycle = true;
    let actionTaken = false;

    try {
      const cfg = this.state.config;
      const bars = await this.fetchBtcM30Klines(600);
      this.state.lastScanAtMs = Date.now();
      this.state.lastError = null;

      if (this.state.activeTrade) {
        await this.manageActiveTrade(bars);
      } else if (getBinanceApiCredentialsStatus().ready) {
        try {
          await this.refreshAccountSnapshot();
        } catch (acctErr: unknown) {
          const baseMsg =
            acctErr instanceof Error
              ? acctErr.message
              : 'Gagal membaca saldo akun Binance Demo.';
          const code = (acctErr as { binanceCode?: number })?.binanceCode;
          let hint = '';
          if (
            cfg.env === 'demo' &&
            (code === -1022 || code === -2015) &&
            (reason === 'manual' || Date.now() - this.lastDiagAtMs > 5 * 60_000)
          ) {
            hint = await this.diagnoseDemoAuthMismatch();
          }
          const msg = hint ? `${baseMsg} | Diagnosa: ${hint}` : baseMsg;
          this.state.lastError = msg;
          const lastLog = this.state.logs[0];
          if (reason === 'manual' || !lastLog || lastLog.message !== msg) {
            this.pushLog('ERROR', msg);
          }
        }
      }

      const { signal, summary } = detectLatestBtcVwapFibSignal(bars, cfg);
      this.state.lastSignalSummary = summary;

      if (signal && !this.state.seenSignalIds.includes(signal.signalId)) {
        this.state.lastSignalAtMs = Date.now();
        this.state.seenSignalIds.push(signal.signalId);
        if (this.state.seenSignalIds.length > MAX_SEEN_IDS) {
          this.state.seenSignalIds = this.state.seenSignalIds.slice(-MAX_SEEN_IDS);
        }

        if (this.state.activeTrade) {
          this.pushLog('INFO', `Sinyal baru dilewati karena posisi BTCUSDT masih aktif.`, { signalId: signal.signalId });
        } else if (!cfg.enabled || cfg.paused) {
          this.pushLog('INFO', `Sinyal terdeteksi (bot belum aktif / pause): ${summary}`, { signalId: signal.signalId });
        } else {
          const filters = await this.fetchBtcFilters(cfg.env);
          const nowMs = Date.now();
          const estBalance = this.state.lastAccount?.availableUsdt ?? 1000;
          const sizing = this.computeOrderSize(estBalance, signal.entry, signal.slPct, cfg, filters);

          if (sizing.qty < filters.minQty || sizing.notionalUsdt < filters.minNotional) {
            this.pushLog('WARN', `Ukuran order (${sizing.qty} BTC / $${sizing.notionalUsdt}) di bawah minimum Binance (minQty=${filters.minQty}, minNotional=$${filters.minNotional}).`, {
              signalId: signal.signalId,
            });
          } else if (cfg.dryRun) {
            this.state.activeTrade = {
              signalId: signal.signalId,
              clientOrderId: buildClientOrderId(signal.signalId, 'ent'),
              symbol: SYMBOL,
              env: cfg.env,
              dryRun: true,
              direction: signal.direction,
              executionMode: signal.executionMode,
              status: signal.executionMode === 'LIMIT_MAKER' ? 'PENDING_LIMIT' : 'OPEN',
              entryPrice: signal.entry,
              stopLoss: signal.stopLoss,
              takeProfit: signal.takeProfit,
              slPct: signal.slPct,
              qty: sizing.qty,
              notionalUsdt: sizing.notionalUsdt,
              marginUsdt: sizing.marginUsdt,
              leverage: cfg.leverage,
              orderId: null,
              slOrderId: null,
              tpOrderId: null,
              movedToBe: false,
              createdTimeMs: nowMs,
              filledTimeMs: signal.executionMode === 'MARKET_TAKER' ? nowMs : null,
              expiresAtMs: nowMs + cfg.limitExpiryBars * BAR_MS,
              maxHoldUntilMs:
                signal.executionMode === 'MARKET_TAKER' && cfg.maxHoldHours > 0
                  ? nowMs + cfg.maxHoldHours * 3_600_000
                  : null,
            };
            actionTaken = true;
            this.pushLog(
              'DRY_RUN',
              `[DRY-RUN] ${signal.direction} ${signal.executionMode} ${sizing.qty} BTC ($${sizing.notionalUsdt}, Margin $${sizing.marginUsdt}, ${cfg.leverage}x) @ ${signal.entry} | SL ${signal.stopLoss} | TP ${signal.takeProfit}`,
              { signalId: signal.signalId }
            );
          } else {
            const creds = getBinanceApiCredentialsStatus();
            if (!creds.ready) {
              throw new Error('BINANCE_API_KEY / BINANCE_API_SECRET belum diset di .env server.');
            }
            const snap = await this.refreshAccountSnapshot();
            if (snap && Math.abs(snap.positionAmt) > 0) {
              this.pushLog('WARN', `Posisi BTCUSDT sudah terbuka di akun (${snap.positionAmt} BTC) — sinyal baru dilewati.`, {
                signalId: signal.signalId,
              });
            } else {
              await this.ensureIsolatedAndLeverage(cfg.env, cfg.leverage);
              const liveAvail = snap?.availableUsdt ?? estBalance;
              const liveSizing = this.computeOrderSize(liveAvail, signal.entry, signal.slPct, cfg, filters);
              if (liveSizing.qty < filters.minQty || liveSizing.notionalUsdt < filters.minNotional) {
                throw new Error(`Saldo tersedia ($${liveAvail.toFixed(2)}) terlalu kecil untuk minNotional $${filters.minNotional}.`);
              }

              const clientOrderId = buildClientOrderId(signal.signalId, 'ent');
              const isLimit = signal.executionMode === 'LIMIT_MAKER';
              const orderParams: Record<string, string | number | boolean> = {
                symbol: SYMBOL,
                side: signal.direction,
                type: isLimit ? 'LIMIT' : 'MARKET',
                quantity: formatQtyByStep(liveSizing.qty, filters.stepSize),
                newClientOrderId: clientOrderId,
              };
              if (isLimit) {
                orderParams.price = formatPriceByTick(signal.entry, filters.tickSize);
                orderParams.timeInForce = 'GTX'; // Post-Only Maker
              }

              const orderRes = await this.signedRequest<{ orderId: number; avgPrice?: string }>(
                cfg.env,
                'POST',
                '/fapi/v1/order',
                orderParams
              );
              const fillPx = !isLimit && orderRes.avgPrice && parseFloat(orderRes.avgPrice) > 0
                ? parseFloat(orderRes.avgPrice)
                : signal.entry;

              const trade: BinanceActiveTrade = {
                signalId: signal.signalId,
                clientOrderId,
                symbol: SYMBOL,
                env: cfg.env,
                dryRun: false,
                direction: signal.direction,
                executionMode: signal.executionMode,
                status: isLimit ? 'PENDING_LIMIT' : 'OPEN',
                entryPrice: fillPx,
                stopLoss: signal.stopLoss,
                takeProfit: signal.takeProfit,
                slPct: signal.slPct,
                qty: liveSizing.qty,
                notionalUsdt: liveSizing.notionalUsdt,
                marginUsdt: liveSizing.marginUsdt,
                leverage: cfg.leverage,
                orderId: orderRes.orderId,
                slOrderId: null,
                tpOrderId: null,
                movedToBe: false,
                createdTimeMs: nowMs,
                filledTimeMs: isLimit ? null : nowMs,
                expiresAtMs: nowMs + cfg.limitExpiryBars * BAR_MS,
                maxHoldUntilMs: !isLimit && cfg.maxHoldHours > 0 ? nowMs + cfg.maxHoldHours * 3_600_000 : null,
              };
              if (!isLimit) {
                await this.placeProtectionOrders(cfg.env, trade, filters);
              }
              this.state.activeTrade = trade;
              actionTaken = true;
              this.pushLog(
                'ACTION',
                `Order ${cfg.env.toUpperCase()} terkirim: ${signal.direction} ${orderParams.type} ${liveSizing.qty} BTC @ ${fillPx} (OrderID #${orderRes.orderId})`,
                { signalId: signal.signalId }
              );
            }
          }
        }
      } else if (reason === 'manual') {
        this.pushLog('INFO', summary);
      }

      this.saveState();
      return { scanned: true, summary, actionTaken, error: null };
    } catch (err: any) {
      const msg = err instanceof Error ? err.message : 'Gagal menjalankan siklus Binance Futures.';
      this.state.lastError = msg;
      this.pushLog('ERROR', msg);
      this.saveState();
      return { scanned: false, summary: msg, actionTaken: false, error: msg };
    } finally {
      this.runningCycle = false;
    }
  }
}
