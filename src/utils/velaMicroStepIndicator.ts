/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Standalone native LuxAlgo Vela indicator: `TradeVault Micro-Step Scalper`
 * (`tradevault-micro-step`).
 *
 * Designed specifically for high-frequency tight-SL / tight-TP (20–50 pips) sequential
 * scalping WITHOUT hedging, grid layering, or martingale doubling:
 * - Strict 1-position-at-a-time sequential execution (zero simultaneous BUY + SELL).
 * - Fixed flat risk/lot per trade with hard broker-safe SL and TP (20..50p XAUUSD baseline).
 * - Three trend-microstructure triggers on closed bars: EMA8 Pullback, Step-Up Continuation,
 *   and Wick/Cross Reclaim, filtered by noise/spread/session guards, post-SL cooldown, and
 *   optional daily loss stop (-3R/-4R/-5R).
 * - Strictly zero-lookahead walk-forward evaluation + O(1) incremental Replay checkpoint cache.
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
  type SeriesPoint,
  type SeriesSpec,
  type Vela,
} from '@luxalgo/vela';
import { getTimeframeDurationMs } from './velaCandleHistoryDb';
import {
  calcUsdProfitForLot,
  clampLotSize,
  formatUsdProfit,
  getPairDollarSpec,
  getPairScalpingProfile,
  normalizeVelaTickerKey,
  type VelaReplayWrMode,
  type VelaSignalLifecycleStatus,
  type VelaWrStatsBucket,
} from './velaSmcSnrIndicator';

export const VELA_MICRO_STEP_INDICATOR_TYPE = 'tradevault-micro-step';

export const VELA_MICRO_STEP_ENABLED_STORAGE_KEY = 'tradevault_vela_micro_step_enabled_v1';
export const VELA_MICRO_STEP_CONFIG_STORAGE_KEY = 'tradevault_vela_micro_step_config_v1';
export const VELA_MICRO_STEP_PROFILES_STORAGE_KEY = 'tradevault_vela_micro_step_profiles_v1';
export const VELA_MICRO_STEP_DISMISSED_STORAGE_KEY = 'tradevault_vela_micro_step_dismissed_v1';

const MAX_EVAL_BARS = 5000;
const MAX_REPLAY_SPAN_BARS = 30000;
const WARMUP_BARS = 40;
const LIMIT_EXPIRY_BARS = 2;
const UTC_DAY_MS = 86_400_000;

export type MicroStepSetupType = 'PULLBACK' | 'STEP_UP' | 'RECLAIM';
export type MicroStepSessionFilterMode = 'OFF' | 'ROLLOVER_ONLY' | 'SKIP_ASIA';
export type MicroStepEntryMode = 'RETEST_LIMIT' | 'MARKET';
export type MicroStepEngineProfile = 'PRO_V2' | 'CLASSIC_V1';

export interface VelaMicroStepSettings {
  engineProfile: MicroStepEngineProfile; // PRO_V2 = Limit EMA8 + Chop/EMA50 filters; CLASSIC_V1 = Original V1 Market aggressive rules
  slPips: number; // 20..50 (XAUUSD baseline; scaled proportionally for FX/Crypto)
  tpPips: number; // 20..50 (XAUUSD baseline; scaled proportionally for FX/Crypto)
  spreadPips: number; // 0..10 (XAUUSD baseline broker spread simulated on Bid/Ask fills & exits; scaled proportionally)
  entryMode: MicroStepEntryMode; // RETEST_LIMIT waits up to 2 bars at midpoint(close, EMA8); MARKET enters on next bar open
  chopFilterEnabled: boolean; // Blocks tight EMA8-EMA21 sideways chop (< 0.20 * ATR)
  macroTrendFilter: boolean; // Aligns setups with EMA50 structure (close & EMA21 vs EMA50)
  showPullback: boolean;
  showStepUp: boolean;
  showReclaim: boolean;
  sessionFilter: MicroStepSessionFilterMode;
  postSlCooldownBars: number; // 0..3 bars after SL
  maxDailyLossR: number; // 0 (OFF) | 3 | 4 | 5
  autoBreakevenAt65Pct: boolean; // Move SL to entry once price reaches +65% of TP distance
  lotSize: number; // 0.01..100
  showProfitUsd: boolean;
  replayWrMode: VelaReplayWrMode;
  showEmaRibbon: boolean;
  showPositionBoxes: boolean;
  showHistoricalClosedBoxes: boolean;
  showWrHud: boolean;
  maxVisibleSignals: number; // 5..60
  tpColor: string;
  slColor: string;
  tpUnfilledOpacity: number;
  tpFilledOpacity: number;
  slUnfilledOpacity: number;
  slFilledOpacity: number;
}

export const MICRO_STEP_PROFILE_PRESETS: Record<
  MicroStepEngineProfile,
  Pick<VelaMicroStepSettings, 'engineProfile' | 'entryMode' | 'chopFilterEnabled' | 'macroTrendFilter'>
> = {
  PRO_V2: {
    engineProfile: 'PRO_V2',
    entryMode: 'RETEST_LIMIT',
    chopFilterEnabled: true,
    macroTrendFilter: true,
  },
  CLASSIC_V1: {
    engineProfile: 'CLASSIC_V1',
    entryMode: 'MARKET',
    chopFilterEnabled: false,
    macroTrendFilter: false,
  },
};

export const DEFAULT_VELA_MICRO_STEP_V2_SETTINGS: VelaMicroStepSettings = {
  engineProfile: 'PRO_V2',
  slPips: 30,
  tpPips: 30,
  spreadPips: 2,
  entryMode: 'RETEST_LIMIT',
  chopFilterEnabled: true,
  macroTrendFilter: true,
  showPullback: true,
  showStepUp: true,
  showReclaim: true,
  sessionFilter: 'ROLLOVER_ONLY',
  postSlCooldownBars: 2,
  maxDailyLossR: 4,
  autoBreakevenAt65Pct: false,
  lotSize: 0.1,
  showProfitUsd: true,
  replayWrMode: 'SESSION_RESET',
  showEmaRibbon: true,
  showPositionBoxes: true,
  showHistoricalClosedBoxes: true,
  showWrHud: true,
  maxVisibleSignals: 30,
  tpColor: '#6366F1', // Crisp indigo accent (distinct from SMC #1769E8 & SNR #00A878)
  slColor: '#6B7280', // TradeVault monochrome charcoal gray
  tpUnfilledOpacity: 20,
  tpFilledOpacity: 50,
  slUnfilledOpacity: 16,
  slFilledOpacity: 42,
};

export const DEFAULT_VELA_MICRO_STEP_V1_SETTINGS: VelaMicroStepSettings = {
  ...DEFAULT_VELA_MICRO_STEP_V2_SETTINGS,
  engineProfile: 'CLASSIC_V1',
  slPips: 40,
  tpPips: 40,
  spreadPips: 2,
  entryMode: 'MARKET',
  chopFilterEnabled: false,
  macroTrendFilter: false,
  tpColor: '#F59E0B', // Warm amber accent to visually distinguish V1 Classic from V2 Indigo
};

export const DEFAULT_VELA_MICRO_STEP_SETTINGS: VelaMicroStepSettings = {
  ...DEFAULT_VELA_MICRO_STEP_V2_SETTINGS,
};

export type VelaMicroStepProfileMap = Record<MicroStepEngineProfile, VelaMicroStepSettings>;

export function getDefaultMicroStepSettingsForProfile(
  profile: MicroStepEngineProfile
): VelaMicroStepSettings {
  return profile === 'CLASSIC_V1'
    ? { ...DEFAULT_VELA_MICRO_STEP_V1_SETTINGS }
    : { ...DEFAULT_VELA_MICRO_STEP_V2_SETTINGS };
}

export interface VelaMicroStepSignal {
  id: string;
  setupType: MicroStepSetupType;
  direction: 'BUY' | 'SELL';
  entryOrderKind: 'LIMIT' | 'MARKET';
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
  activeTarget: number;
  targetLabel: string;
  rr: number;
  slPips: number;
  tpPips: number;
  ema8AtEntry: number;
  ema21AtEntry: number;
  status: VelaSignalLifecycleStatus;
  filledReachPrice: number | null;
  rMultiple: number | null;
  pips: number | null;
  profitUsdPerLot: number | null;
  isDismissed: boolean;
}

export interface VelaMicroStepStatsByType {
  all: VelaWrStatsBucket;
  pullback: VelaWrStatsBucket;
  stepUp: VelaWrStatsBucket;
  reclaim: VelaWrStatsBucket;
}

export interface VelaMicroStepSnapshot {
  ticker: string;
  timeframe: string;
  isScalpingTf: boolean;
  barCount: number;
  lastBarTimeMs: number | null;
  lastPrice: number | null;
  pipValuePerStdLotUsd: number;
  effectiveSlPips: number;
  effectiveTpPips: number;
  effectiveSpreadPips: number;
  isReplay: boolean;
  replayAnchorTimeMs: number | null;
  replayWrMode: VelaReplayWrMode;
  dailyStoppedDaysCount: number;
  signals: VelaMicroStepSignal[];
  dismissedCount: number;
  stats: VelaMicroStepStatsByType;
  filteredStats: VelaMicroStepStatsByType;
  updatedAt: number;
}

interface RawMicroStepCandidate {
  id: string;
  setupType: MicroStepSetupType;
  direction: 'BUY' | 'SELL';
  entryOrderKind: 'LIMIT' | 'MARKET';
  label: string;
  sourceTfLabel: string;
  createdBarIndex: number;
  createdTimeMs: number;
  entry: number;
  stopLoss: number;
  activeTarget: number;
  slPips: number;
  tpPips: number;
  ema8AtEntry: number;
  ema21AtEntry: number;
}

export interface VelaMicroStepWalkForwardCache {
  ticker: string;
  timeframe: string;
  scalpingTf: boolean;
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
  cpBarOpen: number;
  cpBarHigh: number;
  cpBarLow: number;
  cpBarClose: number;
  pipUnit: number;
  pipValuePerStdLotUsd: number;
  engineProfile: MicroStepEngineProfile;
  slPips: number;
  tpPips: number;
  spreadPips: number;
  entryMode: MicroStepEntryMode;
  chopFilterEnabled: boolean;
  macroTrendFilter: boolean;
  showPullback: boolean;
  showStepUp: boolean;
  showReclaim: boolean;
  sessionFilter: MicroStepSessionFilterMode;
  postSlCooldownBars: number;
  maxDailyLossR: number;
  autoBreakevenAt65Pct: boolean;
  ema8Prefix: number[];
  ema21Prefix: number[];
  ema50Prefix: number[];
  atrPrefix: number[];
  settledSignals: VelaMicroStepSignal[];
  openTailCand: RawMicroStepCandidate | null;
  cpActiveTradeEndIdx: number;
  cpLastClosedStatus: VelaSignalLifecycleStatus | null;
  cpLastClosedDir: 'BUY' | 'SELL' | null;
  cpLastClosedPrice: number | null;
  cpConsecSameSideLosses: number;
  cpLastLossDir: 'BUY' | 'SELL' | null;
  cpLastEmaCrossIdx: number;
  cpDailyNetR: Array<[number, number]>;
}

export interface VelaMicroStepWalkForwardEvaluation {
  snapshot: VelaMicroStepSnapshot;
  ema8Series: SeriesPoint[];
  ema21Series: SeriesPoint[];
  evaluatedStartTimeMs: number;
  evaluatedEndTimeMs: number;
  nextCache?: VelaMicroStepWalkForwardCache;
}

type MicroStepSnapshotListener = (snapshot: VelaMicroStepSnapshot) => void;
const microStepSnapshotListeners = new Set<MicroStepSnapshotListener>();
const microStepM5SnapshotListeners = new Set<MicroStepSnapshotListener>();
let latestMicroStepSnapshot: VelaMicroStepSnapshot | null = null;
let latestMicroStepM5Snapshot: VelaMicroStepSnapshot | null = null;
const microStepSnapshotsByTicker = new Map<string, VelaMicroStepSnapshot>();
const microStepM5SnapshotsByTicker = new Map<string, VelaMicroStepSnapshot>();

export function getLatestVelaMicroStepSnapshot(ticker?: string): VelaMicroStepSnapshot | null {
  if (ticker) {
    return microStepSnapshotsByTicker.get(normalizeVelaTickerKey(ticker)) ?? null;
  }
  return latestMicroStepSnapshot;
}

export function getLatestM5VelaMicroStepSnapshot(ticker?: string): VelaMicroStepSnapshot | null {
  if (ticker) {
    return microStepM5SnapshotsByTicker.get(normalizeVelaTickerKey(ticker)) ?? null;
  }
  return latestMicroStepM5Snapshot;
}

export function subscribeVelaMicroStepSnapshot(listener: MicroStepSnapshotListener): () => void {
  microStepSnapshotListeners.add(listener);
  return () => {
    microStepSnapshotListeners.delete(listener);
  };
}

export function subscribeM5VelaMicroStepSnapshot(listener: MicroStepSnapshotListener): () => void {
  microStepM5SnapshotListeners.add(listener);
  return () => {
    microStepM5SnapshotListeners.delete(listener);
  };
}

function publishMicroStepSnapshot(snapshot: VelaMicroStepSnapshot): void {
  const key = normalizeVelaTickerKey(snapshot.ticker);
  latestMicroStepSnapshot = snapshot;
  microStepSnapshotsByTicker.set(key, snapshot);
  for (const listener of microStepSnapshotListeners) {
    try {
      listener(snapshot);
    } catch {
      // ignore subscriber errors
    }
  }
  if (snapshot.isScalpingTf && !snapshot.isReplay) {
    latestMicroStepM5Snapshot = snapshot;
    microStepM5SnapshotsByTicker.set(key, snapshot);
    for (const listener of microStepM5SnapshotListeners) {
      try {
        listener(snapshot);
      } catch {
        // ignore subscriber errors
      }
    }
  }
}

export function isMicroStepTimeframe(tf: string | undefined): boolean {
  const clean = (tf || '').trim().toUpperCase();
  return (
    clean === '1' ||
    clean === '1M' ||
    clean === '1MIN' ||
    clean === '3' ||
    clean === '3M' ||
    clean === '3MIN' ||
    clean === '5' ||
    clean === '5M' ||
    clean === '5MIN'
  );
}

function formatMicroStepTfLabel(tf: string | undefined): string {
  const clean = (tf || '5').trim().toUpperCase();
  if (clean === '1' || clean === '1M' || clean === '1MIN') return 'M1';
  if (clean === '3' || clean === '3M' || clean === '3MIN') return 'M3';
  if (clean === '5' || clean === '5M' || clean === '5MIN') return 'M5';
  if (clean === '15' || clean === '15M') return 'M15';
  if (clean === '30' || clean === '30M') return 'M30';
  if (clean === '60' || clean === '1H') return '1H';
  if (clean === '240' || clean === '4H') return '4H';
  return clean || 'M5';
}

function sanitizeHexColor(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^#[0-9a-f]{6}$/i.test(val.trim())) {
    return val.trim().toUpperCase();
  }
  return fallback;
}

function hexToRgba(hex: string, alphaPct: number): string {
  const clean = sanitizeHexColor(hex, '#6366F1').slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const a = Math.min(1, Math.max(0, alphaPct / 100));
  return `rgba(${r}, ${g}, ${b}, ${a.toFixed(2)})`;
}

function clampInt(val: unknown, fallback: number, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function roundToTicker(ticker: string, price: number): number {
  const clean = normalizeVelaTickerKey(ticker);
  if (clean.includes('JPY')) return Number(price.toFixed(3));
  if (clean.includes('XAU') || clean.includes('GOLD')) return Number(price.toFixed(2));
  if (clean.includes('XAG') || clean.includes('SILVER')) return Number(price.toFixed(3));
  if (clean.includes('BTC')) return Number(price.toFixed(2));
  if (clean.includes('ETH') || clean.includes('SOL')) return Number(price.toFixed(2));
  if (price >= 100) return Number(price.toFixed(2));
  if (price >= 10) return Number(price.toFixed(3));
  return Number(price.toFixed(5));
}

function clampFloatHalf(val: unknown, fallback: number, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n * 2) / 2));
}

export function resolveMicroStepPipsForPair(
  ticker: string,
  refPrice: number | undefined,
  slPipsSetting: number,
  tpPipsSetting: number,
  spreadPipsSetting: number = DEFAULT_VELA_MICRO_STEP_SETTINGS.spreadPips
): {
  slPips: number;
  tpPips: number;
  spreadPips: number;
  pipUnit: number;
  ratioLabel: string;
} {
  const profile = getPairScalpingProfile(ticker, refPrice);
  const ratio = profile.defaultMaxSlPips / 70;
  const cleanSlBase = clampInt(slPipsSetting, DEFAULT_VELA_MICRO_STEP_SETTINGS.slPips, 20, 50);
  const cleanTpBase = clampInt(tpPipsSetting, DEFAULT_VELA_MICRO_STEP_SETTINGS.tpPips, 20, 50);
  const cleanSpreadBase = clampFloatHalf(
    spreadPipsSetting,
    DEFAULT_VELA_MICRO_STEP_SETTINGS.spreadPips,
    0,
    10
  );
  const slPips = Math.max(6, Math.round(cleanSlBase * ratio));
  const tpPips = Math.max(6, Math.round(cleanTpBase * ratio));
  const spreadPips = Number(Math.max(0, cleanSpreadBase * ratio).toFixed(1));
  return {
    slPips,
    tpPips,
    spreadPips,
    pipUnit: profile.pipUnit,
    ratioLabel: `1:${(tpPips / slPips).toFixed(2).replace(/\.00$/, '')}`,
  };
}

export function normalizeVelaMicroStepSettings(
  partial?: Partial<VelaMicroStepSettings> | Record<string, unknown> | null
): VelaMicroStepSettings {
  const src = (partial ?? {}) as Record<string, unknown>;
  const sessRaw = src.sessionFilter;
  const sessionFilter: MicroStepSessionFilterMode =
    sessRaw === 'OFF' || sessRaw === 'ROLLOVER_ONLY' || sessRaw === 'SKIP_ASIA'
      ? sessRaw
      : DEFAULT_VELA_MICRO_STEP_SETTINGS.sessionFilter;

  const replayRaw = src.replayWrMode;
  const replayWrMode: VelaReplayWrMode =
    replayRaw === 'SESSION_RESET' || replayRaw === 'CUMULATIVE'
      ? replayRaw
      : DEFAULT_VELA_MICRO_STEP_SETTINGS.replayWrMode;

  const dailyLossRaw = Number(src.maxDailyLossR);
  const maxDailyLossR =
    dailyLossRaw === 0 || dailyLossRaw === 3 || dailyLossRaw === 4 || dailyLossRaw === 5
      ? dailyLossRaw
      : DEFAULT_VELA_MICRO_STEP_SETTINGS.maxDailyLossR;

  const entryRaw = src.entryMode;
  const entryMode: MicroStepEntryMode =
    entryRaw === 'RETEST_LIMIT' || entryRaw === 'MARKET'
      ? entryRaw
      : DEFAULT_VELA_MICRO_STEP_SETTINGS.entryMode;

  const chopFilterEnabled =
    src.chopFilterEnabled !== undefined
      ? Boolean(src.chopFilterEnabled)
      : DEFAULT_VELA_MICRO_STEP_SETTINGS.chopFilterEnabled;

  const macroTrendFilter =
    src.macroTrendFilter !== undefined
      ? Boolean(src.macroTrendFilter)
      : DEFAULT_VELA_MICRO_STEP_SETTINGS.macroTrendFilter;

  const profileRaw = src.engineProfile;
  const engineProfile: MicroStepEngineProfile =
    profileRaw === 'PRO_V2' || profileRaw === 'CLASSIC_V1'
      ? profileRaw
      : entryMode === 'MARKET' && !chopFilterEnabled && !macroTrendFilter
        ? 'CLASSIC_V1'
        : DEFAULT_VELA_MICRO_STEP_SETTINGS.engineProfile;

  return {
    engineProfile,
    slPips: clampInt(src.slPips, DEFAULT_VELA_MICRO_STEP_SETTINGS.slPips, 20, 50),
    tpPips: clampInt(src.tpPips, DEFAULT_VELA_MICRO_STEP_SETTINGS.tpPips, 20, 50),
    spreadPips: clampFloatHalf(
      src.spreadPips,
      DEFAULT_VELA_MICRO_STEP_SETTINGS.spreadPips,
      0,
      10
    ),
    entryMode,
    chopFilterEnabled,
    macroTrendFilter,
    showPullback:
      src.showPullback !== undefined
        ? Boolean(src.showPullback)
        : DEFAULT_VELA_MICRO_STEP_SETTINGS.showPullback,
    showStepUp:
      src.showStepUp !== undefined
        ? Boolean(src.showStepUp)
        : DEFAULT_VELA_MICRO_STEP_SETTINGS.showStepUp,
    showReclaim:
      src.showReclaim !== undefined
        ? Boolean(src.showReclaim)
        : DEFAULT_VELA_MICRO_STEP_SETTINGS.showReclaim,
    sessionFilter,
    postSlCooldownBars: clampInt(
      src.postSlCooldownBars,
      DEFAULT_VELA_MICRO_STEP_SETTINGS.postSlCooldownBars,
      0,
      3
    ),
    maxDailyLossR,
    autoBreakevenAt65Pct:
      src.autoBreakevenAt65Pct !== undefined
        ? Boolean(src.autoBreakevenAt65Pct)
        : DEFAULT_VELA_MICRO_STEP_SETTINGS.autoBreakevenAt65Pct,
    lotSize: clampLotSize(src.lotSize, DEFAULT_VELA_MICRO_STEP_SETTINGS.lotSize),
    showProfitUsd:
      src.showProfitUsd !== undefined
        ? Boolean(src.showProfitUsd)
        : DEFAULT_VELA_MICRO_STEP_SETTINGS.showProfitUsd,
    replayWrMode,
    showEmaRibbon:
      src.showEmaRibbon !== undefined
        ? Boolean(src.showEmaRibbon)
        : DEFAULT_VELA_MICRO_STEP_SETTINGS.showEmaRibbon,
    showPositionBoxes:
      src.showPositionBoxes !== undefined
        ? Boolean(src.showPositionBoxes)
        : DEFAULT_VELA_MICRO_STEP_SETTINGS.showPositionBoxes,
    showHistoricalClosedBoxes:
      src.showHistoricalClosedBoxes !== undefined
        ? Boolean(src.showHistoricalClosedBoxes)
        : DEFAULT_VELA_MICRO_STEP_SETTINGS.showHistoricalClosedBoxes,
    showWrHud:
      src.showWrHud !== undefined
        ? Boolean(src.showWrHud)
        : DEFAULT_VELA_MICRO_STEP_SETTINGS.showWrHud,
    maxVisibleSignals: clampInt(
      src.maxVisibleSignals,
      DEFAULT_VELA_MICRO_STEP_SETTINGS.maxVisibleSignals,
      5,
      60
    ),
    tpColor: sanitizeHexColor(src.tpColor, DEFAULT_VELA_MICRO_STEP_SETTINGS.tpColor),
    slColor: sanitizeHexColor(src.slColor, DEFAULT_VELA_MICRO_STEP_SETTINGS.slColor),
    tpUnfilledOpacity: clampInt(
      src.tpUnfilledOpacity,
      DEFAULT_VELA_MICRO_STEP_SETTINGS.tpUnfilledOpacity,
      8,
      45
    ),
    tpFilledOpacity: clampInt(
      src.tpFilledOpacity,
      DEFAULT_VELA_MICRO_STEP_SETTINGS.tpFilledOpacity,
      30,
      85
    ),
    slUnfilledOpacity: clampInt(
      src.slUnfilledOpacity,
      DEFAULT_VELA_MICRO_STEP_SETTINGS.slUnfilledOpacity,
      8,
      45
    ),
    slFilledOpacity: clampInt(
      src.slFilledOpacity,
      DEFAULT_VELA_MICRO_STEP_SETTINGS.slFilledOpacity,
      30,
      85
    ),
  };
}

function readLegacyActiveMicroStepSettings(): VelaMicroStepSettings | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(VELA_MICRO_STEP_CONFIG_STORAGE_KEY);
    if (!raw) return null;
    return normalizeVelaMicroStepSettings(JSON.parse(raw) as Record<string, unknown>);
  } catch {
    return null;
  }
}

export function loadVelaMicroStepProfiles(): VelaMicroStepProfileMap {
  const defaults: VelaMicroStepProfileMap = {
    PRO_V2: { ...DEFAULT_VELA_MICRO_STEP_V2_SETTINGS },
    CLASSIC_V1: { ...DEFAULT_VELA_MICRO_STEP_V1_SETTINGS },
  };
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(VELA_MICRO_STEP_PROFILES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Record<MicroStepEngineProfile, unknown>>;
      const v2 = parsed?.PRO_V2
        ? normalizeVelaMicroStepSettings({
            ...DEFAULT_VELA_MICRO_STEP_V2_SETTINGS,
            ...(parsed.PRO_V2 as Record<string, unknown>),
            engineProfile: 'PRO_V2',
          })
        : defaults.PRO_V2;
      const v1 = parsed?.CLASSIC_V1
        ? normalizeVelaMicroStepSettings({
            ...DEFAULT_VELA_MICRO_STEP_V1_SETTINGS,
            ...(parsed.CLASSIC_V1 as Record<string, unknown>),
            engineProfile: 'CLASSIC_V1',
          })
        : defaults.CLASSIC_V1;
      return { PRO_V2: v2, CLASSIC_V1: v1 };
    }
  } catch {
    // fall through to legacy seed
  }
  const legacy = readLegacyActiveMicroStepSettings();
  if (legacy) {
    if (legacy.engineProfile === 'CLASSIC_V1') {
      defaults.CLASSIC_V1 = legacy;
    } else {
      defaults.PRO_V2 = legacy;
    }
  }
  return defaults;
}

export function saveVelaMicroStepProfiles(profiles: VelaMicroStepProfileMap): void {
  if (typeof window === 'undefined') return;
  try {
    const clean: VelaMicroStepProfileMap = {
      PRO_V2: normalizeVelaMicroStepSettings({
        ...profiles.PRO_V2,
        engineProfile: 'PRO_V2',
      }),
      CLASSIC_V1: normalizeVelaMicroStepSettings({
        ...profiles.CLASSIC_V1,
        engineProfile: 'CLASSIC_V1',
      }),
    };
    window.localStorage.setItem(VELA_MICRO_STEP_PROFILES_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // ignore storage errors
  }
}

export function loadVelaMicroStepProfileSettings(
  profile: MicroStepEngineProfile
): VelaMicroStepSettings {
  const profiles = loadVelaMicroStepProfiles();
  return { ...profiles[profile] };
}

export function loadVelaMicroStepSettings(): VelaMicroStepSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_VELA_MICRO_STEP_V2_SETTINGS };
  const legacy = readLegacyActiveMicroStepSettings();
  const activeProfile: MicroStepEngineProfile = legacy?.engineProfile ?? 'PRO_V2';
  const profiles = loadVelaMicroStepProfiles();
  return { ...profiles[activeProfile] };
}

export function saveVelaMicroStepSettings(settings: VelaMicroStepSettings): void {
  if (typeof window === 'undefined') return;
  try {
    const normalized = normalizeVelaMicroStepSettings(settings);
    const profiles = loadVelaMicroStepProfiles();
    profiles[normalized.engineProfile] = normalized;
    saveVelaMicroStepProfiles(profiles);
    window.localStorage.setItem(VELA_MICRO_STEP_CONFIG_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // ignore storage errors
  }
}

export function loadVelaMicroStepEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(VELA_MICRO_STEP_ENABLED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveVelaMicroStepEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VELA_MICRO_STEP_ENABLED_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export function loadDismissedVelaMicroStepSignalIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(VELA_MICRO_STEP_DISMISSED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((s) => typeof s === 'string') : [];
  } catch {
    return [];
  }
}

export function saveDismissedVelaMicroStepSignalIds(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VELA_MICRO_STEP_DISMISSED_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

export function applyMicroStepEngineProfile(
  current: VelaMicroStepSettings,
  profile: MicroStepEngineProfile
): VelaMicroStepSettings {
  if (current.engineProfile === profile) return normalizeVelaMicroStepSettings(current);
  // Load target profile's own independent saved settings (never bleed current profile's settings over)
  if (typeof window !== 'undefined') {
    return loadVelaMicroStepProfileSettings(profile);
  }
  return getDefaultMicroStepSettingsForProfile(profile);
}

export function microStepSettingsToVelaInputs(
  settings: VelaMicroStepSettings,
  dismissedIds: string[],
  syncRevision: number
): Record<string, InputValue> {
  return {
    engineProfile: settings.engineProfile,
    slPips: settings.slPips,
    tpPips: settings.tpPips,
    spreadPips: settings.spreadPips,
    entryMode: settings.entryMode,
    chopFilterEnabled: settings.chopFilterEnabled,
    macroTrendFilter: settings.macroTrendFilter,
    showPullback: settings.showPullback,
    showStepUp: settings.showStepUp,
    showReclaim: settings.showReclaim,
    sessionFilter: settings.sessionFilter,
    postSlCooldownBars: settings.postSlCooldownBars,
    maxDailyLossR: settings.maxDailyLossR,
    autoBreakevenAt65Pct: settings.autoBreakevenAt65Pct,
    lotSize: settings.lotSize,
    showProfitUsd: settings.showProfitUsd,
    replayWrMode: settings.replayWrMode,
    showEmaRibbon: settings.showEmaRibbon,
    showPositionBoxes: settings.showPositionBoxes,
    showHistoricalClosedBoxes: settings.showHistoricalClosedBoxes,
    showWrHud: settings.showWrHud,
    maxVisibleSignals: settings.maxVisibleSignals,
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

function computeStatsBucket(signals: readonly VelaMicroStepSignal[]): VelaWrStatsBucket {
  const b = emptyStatsBucket();
  b.totalDetected = signals.length;
  for (const s of signals) {
    if (s.status === 'WIN') {
      b.filled++;
      b.wins++;
      b.netR += s.rMultiple ?? 0;
      b.netPips += s.pips ?? 0;
      b.netProfitUsdPerLot += s.profitUsdPerLot ?? 0;
    } else if (s.status === 'LOSS') {
      b.filled++;
      b.losses++;
      b.netR += s.rMultiple ?? -1;
      b.netPips += s.pips ?? -s.slPips;
      b.netProfitUsdPerLot += s.profitUsdPerLot ?? 0;
    } else if (s.status === 'BREAKEVEN') {
      b.filled++;
      b.breakevens++;
      b.netR += s.rMultiple ?? 0;
      b.netPips += s.pips ?? 0;
      b.netProfitUsdPerLot += s.profitUsdPerLot ?? 0;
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
  b.netProfitUsdPerLot = Number(b.netProfitUsdPerLot.toFixed(2));
  return b;
}

function buildStatsByType(signals: readonly VelaMicroStepSignal[]): VelaMicroStepStatsByType {
  return {
    all: computeStatsBucket(signals),
    pullback: computeStatsBucket(signals.filter((s) => s.setupType === 'PULLBACK')),
    stepUp: computeStatsBucket(signals.filter((s) => s.setupType === 'STEP_UP')),
    reclaim: computeStatsBucket(signals.filter((s) => s.setupType === 'RECLAIM')),
  };
}

function isBarBlockedBySession(
  timeMs: number,
  ticker: string,
  sessionFilter: MicroStepSessionFilterMode
): boolean {
  if (sessionFilter === 'OFF') return false;
  if (getPairScalpingProfile(ticker).is24x7) return false;
  const hourUtc = new Date(timeMs).getUTCHours();
  if (hourUtc === 21 || hourUtc === 22) return true;
  if (sessionFilter === 'SKIP_ASIA' && hourUtc >= 0 && hourUtc <= 6) {
    return true;
  }
  return false;
}

function getUtcDayKey(timeMs: number): number {
  return Math.floor(timeMs / UTC_DAY_MS);
}

/**
 * Evaluates closed-bar signal forward onto bars[createdBarIndex + 1 .. bars.length - 1].
 * Strictly causal & forward-test realistic:
 * - Bid/Ask spread is modeled on fills & exits (BUY enters Ask, exits Bid; SELL enters Bid, exits Ask).
 * - MARKET orders fill at next bar OPEN (+spread for BUY) with SL/TP re-anchored to real fill price.
 * - LIMIT orders require spread-adjusted touch (BUY: low+spread <= entry; SELL: high >= entry) and
 *   NEVER award same-bar TP or BE arming on the fill bar (eliminates OHLC intra-bar ordering illusion).
 * - Conservative SL-first evaluation on every bar.
 */
export function evaluateMicroStepLifecycle(
  cand: RawMicroStepCandidate,
  bars: readonly OHLCV[],
  autoBreakevenAt65Pct: boolean,
  isDismissed: boolean,
  pipValuePerStdLotUsd: number,
  spreadPx: number = 0,
  ticker: string = 'XAUUSD'
): VelaMicroStepSignal {
  let actualEntry = cand.entry;
  let actualStopLoss = cand.stopLoss;
  let actualTarget = cand.activeTarget;
  const slDist = Math.max(1e-6, Math.abs(cand.entry - cand.stopLoss));
  const tpDist = Math.max(1e-6, Math.abs(cand.activeTarget - cand.entry));
  const rr = Number((tpDist / slDist).toFixed(2));
  const cleanSpread = Math.max(0, Number.isFinite(spreadPx) ? spreadPx : 0);

  let status: VelaSignalLifecycleStatus = 'PENDING';
  let filledBarIndex: number | null = null;
  let filledTimeMs: number | null = null;
  let closedBarIndex: number | null = null;
  let closedTimeMs: number | null = null;
  let filledReachPrice: number | null = null;
  let rMultiple: number | null = null;
  let pips: number | null = null;
  let breakevenArmed = false;

  const isBuy = cand.direction === 'BUY';
  let beTrigger = isBuy ? actualEntry + tpDist * 0.65 : actualEntry - tpDist * 0.65;
  const startScan = cand.createdBarIndex + 1;
  const maxPendingEnd = cand.createdBarIndex + LIMIT_EXPIRY_BARS;

  for (let j = startScan; j < bars.length; j++) {
    const bar = bars[j];
    if (filledBarIndex === null) {
      if (cand.entryOrderKind === 'LIMIT') {
        if (j > maxPendingEnd) {
          status = 'EXPIRED';
          closedBarIndex = j;
          closedTimeMs = bar.time;
          break;
        }
        // Bid chart OHLC: BUY LIMIT fills when Ask (low + spread) <= entry; SELL LIMIT fills when Bid high >= entry
        const touchedEntry = isBuy ? bar.low + cleanSpread <= actualEntry : bar.high >= actualEntry;
        const ranAwayBeforeFill =
          !touchedEntry &&
          (isBuy ? bar.high >= actualTarget : bar.low + cleanSpread <= actualTarget);
        if (ranAwayBeforeFill) {
          status = 'EXPIRED';
          closedBarIndex = j;
          closedTimeMs = bar.time;
          break;
        }
        if (!touchedEntry) {
          if (j === maxPendingEnd) {
            status = 'EXPIRED';
            closedBarIndex = j;
            closedTimeMs = bar.time;
            break;
          }
          continue;
        }
      } else {
        // MARKET fills at next bar OPEN (with Bid/Ask spread: BUY at Ask open+spread, SELL at Bid open)
        const rawFill = isBuy ? bar.open + cleanSpread : bar.open;
        actualEntry = roundToTicker(ticker, rawFill);
        actualStopLoss = roundToTicker(ticker, isBuy ? actualEntry - slDist : actualEntry + slDist);
        actualTarget = roundToTicker(ticker, isBuy ? actualEntry + tpDist : actualEntry - tpDist);
        beTrigger = isBuy ? actualEntry + tpDist * 0.65 : actualEntry - tpDist * 0.65;
      }

      filledBarIndex = j;
      filledTimeMs = bar.time;
      status = 'RUNNING';
      filledReachPrice = actualEntry;

      // Conservative SL check on fill bar (BUY exits Bid, SELL exits Ask)
      const hitSlFill = isBuy
        ? bar.low <= actualStopLoss
        : bar.high + cleanSpread >= actualStopLoss;
      if (hitSlFill) {
        status = 'LOSS';
        closedBarIndex = j;
        closedTimeMs = bar.time;
        filledReachPrice = actualStopLoss;
        rMultiple = -1.0;
        pips = -cand.slPips;
        break;
      }

      // Only MARKET orders know they filled right at bar open; LIMIT defers TP/BE checks to next bar
      // to avoid OHLC intra-bar ordering illusion (TP before pullback fill).
      if (cand.entryOrderKind === 'MARKET') {
        const hitTpFill = isBuy
          ? bar.high >= actualTarget
          : bar.low + cleanSpread <= actualTarget;
        if (hitTpFill) {
          status = 'WIN';
          closedBarIndex = j;
          closedTimeMs = bar.time;
          filledReachPrice = actualTarget;
          rMultiple = rr;
          pips = cand.tpPips;
          break;
        }
        if (autoBreakevenAt65Pct) {
          if (isBuy ? bar.high >= beTrigger : bar.low + cleanSpread <= beTrigger) {
            breakevenArmed = true;
          }
        }
      }
      continue;
    }

    const effectiveStop = breakevenArmed ? actualEntry : actualStopLoss;
    const hitStop = isBuy
      ? bar.low <= effectiveStop
      : bar.high + cleanSpread >= effectiveStop;
    const hitTp = isBuy
      ? bar.high >= actualTarget
      : bar.low + cleanSpread <= actualTarget;

    if (hitStop) {
      if (breakevenArmed) {
        status = 'BREAKEVEN';
        rMultiple = 0;
        pips = 0;
        filledReachPrice = actualEntry;
      } else {
        status = 'LOSS';
        rMultiple = -1.0;
        pips = -cand.slPips;
        filledReachPrice = actualStopLoss;
      }
      closedBarIndex = j;
      closedTimeMs = bar.time;
      break;
    }

    if (hitTp) {
      status = 'WIN';
      closedBarIndex = j;
      closedTimeMs = bar.time;
      filledReachPrice = actualTarget;
      rMultiple = rr;
      pips = cand.tpPips;
      break;
    }

    if (isBuy) {
      if (filledReachPrice === null || bar.high > filledReachPrice) {
        filledReachPrice = bar.high;
      }
    } else {
      const askLow = bar.low + cleanSpread;
      if (filledReachPrice === null || askLow < filledReachPrice) {
        filledReachPrice = askLow;
      }
    }

    if (autoBreakevenAt65Pct && !breakevenArmed) {
      if (isBuy ? bar.high >= beTrigger : bar.low + cleanSpread <= beTrigger) {
        breakevenArmed = true;
      }
    }
  }

  const profitUsdPerLot =
    pips !== null ? Number((pips * pipValuePerStdLotUsd).toFixed(2)) : null;

  return {
    id: cand.id,
    setupType: cand.setupType,
    direction: cand.direction,
    entryOrderKind: cand.entryOrderKind,
    label: cand.label,
    sourceTfLabel: cand.sourceTfLabel,
    createdBarIndex: cand.createdBarIndex,
    createdTimeMs: cand.createdTimeMs,
    filledBarIndex,
    filledTimeMs,
    closedBarIndex,
    closedTimeMs,
    entry: actualEntry,
    stopLoss: actualStopLoss,
    activeTarget: actualTarget,
    targetLabel: `${cand.tpPips}p`,
    rr,
    slPips: cand.slPips,
    tpPips: cand.tpPips,
    ema8AtEntry: cand.ema8AtEntry,
    ema21AtEntry: cand.ema21AtEntry,
    status,
    filledReachPrice,
    rMultiple,
    pips,
    profitUsdPerLot,
    isDismissed,
  };
}

function emptyEvaluation(
  cleanTicker: string,
  timeframe: string,
  scalpingTf: boolean,
  bars: readonly OHLCV[],
  isReplay: boolean,
  replayAnchorTimeMs: number | null,
  settings: VelaMicroStepSettings
): VelaMicroStepWalkForwardEvaluation {
  const lastPrice = bars.length > 0 ? bars[bars.length - 1].close : null;
  const pairDollar = getPairDollarSpec(cleanTicker, lastPrice);
  const resolvedPips = resolveMicroStepPipsForPair(
    cleanTicker,
    lastPrice ?? undefined,
    settings.slPips,
    settings.tpPips,
    settings.spreadPips
  );
  const empty = buildStatsByType([]);
  return {
    snapshot: {
      ticker: cleanTicker,
      timeframe,
      isScalpingTf: scalpingTf,
      barCount: bars.length,
      lastBarTimeMs: bars.length > 0 ? bars[bars.length - 1].time : null,
      lastPrice,
      pipValuePerStdLotUsd: pairDollar.pipValuePerStdLotUsd,
      effectiveSlPips: resolvedPips.slPips,
      effectiveTpPips: resolvedPips.tpPips,
      effectiveSpreadPips: resolvedPips.spreadPips,
      isReplay,
      replayAnchorTimeMs,
      replayWrMode: settings.replayWrMode,
      dailyStoppedDaysCount: 0,
      signals: [],
      dismissedCount: 0,
      stats: empty,
      filteredStats: empty,
      updatedAt: Date.now(),
    },
    ema8Series: [],
    ema21Series: [],
    evaluatedStartTimeMs: bars[0]?.time ?? 0,
    evaluatedEndTimeMs: bars[bars.length - 1]?.time ?? 0,
  };
}

export function evaluateVelaMicroStepWalkForward(params: {
  bars: readonly OHLCV[];
  ticker: string;
  timeframe: string;
  isReplay: boolean;
  replayAnchorTimeMs: number | null;
  settings: VelaMicroStepSettings;
  dismissedIds: Set<string>;
  viewportRange?: { from: number; to: number } | null;
  cache?: VelaMicroStepWalkForwardCache | null;
}): VelaMicroStepWalkForwardEvaluation {
  const { bars, ticker, timeframe, isReplay, replayAnchorTimeMs, settings, dismissedIds, viewportRange } =
    params;
  const cleanTicker = normalizeVelaTickerKey(ticker || 'XAUUSD');
  const scalpingTf = isMicroStepTimeframe(timeframe);
  const tfLabel = formatMicroStepTfLabel(timeframe);

  if (bars.length < 36) {
    return emptyEvaluation(
      cleanTicker,
      timeframe,
      scalpingTf,
      bars,
      isReplay,
      replayAnchorTimeMs,
      settings
    );
  }

  // Anchor evaluation window consistently across live & Replay
  let endIdx = bars.length - 1;
  let startIdx = Math.max(0, bars.length - MAX_EVAL_BARS);

  if (isReplay) {
    const anchorMs = replayAnchorTimeMs ?? bars[bars.length - 1].time;
    let anchorPos = bars.length - 1;
    while (anchorPos > 0 && bars[anchorPos].time > anchorMs) {
      anchorPos--;
    }
    const earliestFromHistory = Math.max(0, anchorPos - (MAX_EVAL_BARS - 1));
    const maxReplayStart = Math.max(0, bars.length - MAX_REPLAY_SPAN_BARS);
    startIdx = Math.max(earliestFromHistory, maxReplayStart);
  } else if (
    viewportRange &&
    Number.isFinite(viewportRange.to) &&
    bars.length > MAX_EVAL_BARS
  ) {
    const rightTime = viewportRange.to;
    if (rightTime < bars[bars.length - 1].time) {
      let lo = 0;
      let hi = bars.length - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (bars[mid].time <= rightTime) lo = mid;
        else hi = mid - 1;
      }
      endIdx = Math.min(bars.length - 1, Math.max(MAX_EVAL_BARS - 1, lo + 250));
      startIdx = Math.max(0, endIdx - MAX_EVAL_BARS + 1);
    }
  }

  const winBars =
    startIdx === 0 && endIdx === bars.length - 1 ? bars : bars.slice(startIdx, endIdx + 1);
  const n = winBars.length;
  if (n < 36) {
    return emptyEvaluation(
      cleanTicker,
      timeframe,
      scalpingTf,
      bars,
      isReplay,
      replayAnchorTimeMs,
      settings
    );
  }

  const lastPrice = winBars[n - 1].close;
  const refPrice = winBars[Math.min(n - 1, WARMUP_BARS)].close;
  const pairDollar = getPairDollarSpec(cleanTicker, lastPrice);
  const pipValuePerStdLotUsd = pairDollar.pipValuePerStdLotUsd;
  const pipSpec = resolveMicroStepPipsForPair(
    cleanTicker,
    refPrice,
    settings.slPips,
    settings.tpPips,
    settings.spreadPips
  );
  const pipUnit = pipSpec.pipUnit;
  const slDist = pipSpec.slPips * pipUnit;
  const tpDist = pipSpec.tpPips * pipUnit;
  const spreadPx = pipSpec.spreadPips * pipUnit;

  // Check incremental Replay cache parity (never reuse when viewport shifts or settings change)
  const prevCache = params.cache ?? null;
  const canResume = Boolean(
    prevCache &&
      endIdx === bars.length - 1 &&
      prevCache.ticker === cleanTicker &&
      prevCache.timeframe === timeframe &&
      prevCache.scalpingTf === scalpingTf &&
      prevCache.isReplay === isReplay &&
      prevCache.startIdx === startIdx &&
      n > prevCache.cp + 2 &&
      prevCache.cp < n &&
      prevCache.pipUnit === pipUnit &&
      prevCache.engineProfile === settings.engineProfile &&
      prevCache.slPips === settings.slPips &&
      prevCache.tpPips === settings.tpPips &&
      prevCache.spreadPips === settings.spreadPips &&
      prevCache.entryMode === settings.entryMode &&
      prevCache.chopFilterEnabled === settings.chopFilterEnabled &&
      prevCache.macroTrendFilter === settings.macroTrendFilter &&
      prevCache.showPullback === settings.showPullback &&
      prevCache.showStepUp === settings.showStepUp &&
      prevCache.showReclaim === settings.showReclaim &&
      prevCache.sessionFilter === settings.sessionFilter &&
      prevCache.postSlCooldownBars === settings.postSlCooldownBars &&
      prevCache.maxDailyLossR === settings.maxDailyLossR &&
      prevCache.autoBreakevenAt65Pct === settings.autoBreakevenAt65Pct &&
      winBars[0].time === prevCache.startBarTimeMs &&
      winBars[0].close === prevCache.startBarClose &&
      winBars[prevCache.midIdx]?.time === prevCache.midBarTimeMs &&
      winBars[prevCache.midIdx]?.close === prevCache.midBarClose &&
      winBars[prevCache.cp].time === prevCache.cpBarTimeMs &&
      winBars[prevCache.cp].open === prevCache.cpBarOpen &&
      winBars[prevCache.cp].high === prevCache.cpBarHigh &&
      winBars[prevCache.cp].low === prevCache.cpBarLow &&
      winBars[prevCache.cp].close === prevCache.cpBarClose
  );

  // Build causal EMA8, EMA21, EMA50, and ATR14
  const ema8Arr = new Array<number>(n);
  const ema21Arr = new Array<number>(n);
  const ema50Arr = new Array<number>(n);
  const atrArr = new Array<number>(n);
  const k8 = 2 / (8 + 1);
  const k21 = 2 / (21 + 1);
  const k50 = 2 / (50 + 1);

  const resumeStart = canResume && prevCache ? prevCache.cp + 1 : 0;
  if (canResume && prevCache) {
    for (let k = 0; k <= prevCache.cp; k++) {
      ema8Arr[k] = prevCache.ema8Prefix[k];
      ema21Arr[k] = prevCache.ema21Prefix[k];
      ema50Arr[k] = prevCache.ema50Prefix[k];
      atrArr[k] = prevCache.atrPrefix[k];
    }
  } else {
    ema8Arr[0] = winBars[0].close;
    ema21Arr[0] = winBars[0].close;
    ema50Arr[0] = winBars[0].close;
    atrArr[0] = Math.max(pipUnit * 4, winBars[0].high - winBars[0].low);
  }

  for (let i = Math.max(1, resumeStart); i < n; i++) {
    const b = winBars[i];
    const prev = winBars[i - 1];
    ema8Arr[i] = b.close * k8 + ema8Arr[i - 1] * (1 - k8);
    ema21Arr[i] = b.close * k21 + ema21Arr[i - 1] * (1 - k21);
    ema50Arr[i] = b.close * k50 + ema50Arr[i - 1] * (1 - k50);
    const tr = Math.max(
      b.high - b.low,
      Math.abs(b.high - prev.close),
      Math.abs(b.low - prev.close)
    );
    atrArr[i] = (atrArr[i - 1] * 13 + tr) / 14;
  }

  // Checkpoint before live/replay right edge so appended bars resume in O(1)
  const currentCp = n >= 20 ? n - 2 : -1;
  const closedEnd = n - 2; // Strictly evaluate only CLOSED bars (fill occurs on bar i + 1)

  const acceptedSignals: VelaMicroStepSignal[] = [];
  let activeTradeEndIdx = -1;
  let lastClosedStatus: VelaSignalLifecycleStatus | null = null;
  let lastClosedDir: 'BUY' | 'SELL' | null = null;
  let lastClosedPrice: number | null = null;
  let consecSameSideLosses = 0;
  let lastLossDir: 'BUY' | 'SELL' | null = null;
  let lastEmaCrossIdx = -999;
  const dailyNetR = new Map<number, number>();
  let lastAcceptedCand: RawMicroStepCandidate | null = null;

  const recordClosedOutcome = (
    sig: VelaMicroStepSignal,
    relCloseIdx: number,
    entryPx: number
  ) => {
    activeTradeEndIdx = relCloseIdx;
    if (sig.status === 'EXPIRED' || sig.status === 'INVALIDATED') {
      return;
    }
    lastClosedStatus = sig.status;
    lastClosedDir = sig.direction;
    lastClosedPrice =
      sig.status === 'WIN'
        ? sig.activeTarget
        : sig.status === 'LOSS'
          ? sig.stopLoss
          : entryPx;
    if (sig.status === 'LOSS') {
      if (lastLossDir === sig.direction) consecSameSideLosses += 1;
      else consecSameSideLosses = 1;
      lastLossDir = sig.direction;
    } else if (sig.status === 'WIN') {
      consecSameSideLosses = 0;
      lastLossDir = null;
    }
    if (sig.closedTimeMs !== null && sig.rMultiple !== null) {
      const dayKey = getUtcDayKey(sig.closedTimeMs);
      dailyNetR.set(dayKey, Number(((dailyNetR.get(dayKey) ?? 0) + sig.rMultiple).toFixed(4)));
    }
  };

  if (canResume && prevCache) {
    for (const s of prevCache.settledSignals) {
      acceptedSignals.push(
        s.isDismissed === dismissedIds.has(s.id)
          ? s
          : { ...s, isDismissed: dismissedIds.has(s.id) }
      );
    }
    activeTradeEndIdx = prevCache.cpActiveTradeEndIdx;
    lastClosedStatus = prevCache.cpLastClosedStatus;
    lastClosedDir = prevCache.cpLastClosedDir;
    lastClosedPrice = prevCache.cpLastClosedPrice;
    consecSameSideLosses = prevCache.cpConsecSameSideLosses;
    lastLossDir = prevCache.cpLastLossDir;
    lastEmaCrossIdx = prevCache.cpLastEmaCrossIdx;
    for (const [day, net] of prevCache.cpDailyNetR) {
      dailyNetR.set(day, net);
    }

    if (prevCache.openTailCand) {
      const cand = prevCache.openTailCand;
      lastAcceptedCand = cand;
      const reEval = evaluateMicroStepLifecycle(
        cand,
        winBars,
        settings.autoBreakevenAt65Pct,
        dismissedIds.has(cand.id),
        pipValuePerStdLotUsd,
        spreadPx,
        cleanTicker
      );
      acceptedSignals.push(reEval);
      if (reEval.closedBarIndex !== null) {
        recordClosedOutcome(reEval, reEval.closedBarIndex - startIdx, reEval.entry);
      } else {
        activeTradeEndIdx = n;
      }
    }
  }

  let checkpointState: {
    settledSignals: VelaMicroStepSignal[];
    openTailCand: RawMicroStepCandidate | null;
    cpActiveTradeEndIdx: number;
    cpLastClosedStatus: VelaSignalLifecycleStatus | null;
    cpLastClosedDir: 'BUY' | 'SELL' | null;
    cpLastClosedPrice: number | null;
    cpConsecSameSideLosses: number;
    cpLastLossDir: 'BUY' | 'SELL' | null;
    cpLastEmaCrossIdx: number;
    cpDailyNetR: Array<[number, number]>;
  } | null = null;

  let lastClosedSnapForCp: {
    activeTradeEndIdx: number;
    lastClosedStatus: VelaSignalLifecycleStatus | null;
    lastClosedDir: 'BUY' | 'SELL' | null;
    lastClosedPrice: number | null;
    consecSameSideLosses: number;
    lastLossDir: 'BUY' | 'SELL' | null;
    dailyNetR: Array<[number, number]>;
  } = {
    activeTradeEndIdx,
    lastClosedStatus,
    lastClosedDir,
    lastClosedPrice,
    consecSameSideLosses,
    lastLossDir,
    dailyNetR: Array.from(dailyNetR.entries()),
  };

  const loopStart = canResume && prevCache ? prevCache.cp + 1 : 1;

  for (let i = loopStart; i <= closedEnd; i++) {
    // Track EMA8/EMA21 crossover bar strictly causally
    const crossUp = ema8Arr[i] > ema21Arr[i] && ema8Arr[i - 1] <= ema21Arr[i - 1];
    const crossDown = ema8Arr[i] < ema21Arr[i] && ema8Arr[i - 1] >= ema21Arr[i - 1];
    if (crossUp || crossDown) {
      lastEmaCrossIdx = i;
    }

    const canScanThisBar = i >= WARMUP_BARS && i > activeTradeEndIdx;

    if (canScanThisBar) {
      const bar = winBars[i];
      const prev = winBars[i - 1];
      const atr = atrArr[i];
      const ema8 = ema8Arr[i];
      const ema21 = ema21Arr[i];
      const ema50 = ema50Arr[i];
      const ema8Prev1 = ema8Arr[i - 1];
      const ema8Prev2 = ema8Arr[i - 2];

      const span = bar.high - bar.low;
      const minSpan = Math.max(pipUnit * 4, atr * 0.35);
      const maxSpan = Math.max(atr * 2.4, tpDist * 1.6);

      const utcDay = getUtcDayKey(bar.time);
      const dayNetR = dailyNetR.get(utcDay) ?? 0;
      const blockedByDailyCap = settings.maxDailyLossR > 0 && dayNetR <= -settings.maxDailyLossR;
      const emaGap = Math.abs(ema8 - ema21);
      const passedChopGuard = !settings.chopFilterEnabled || emaGap >= atr * 0.2;

      if (
        !blockedByDailyCap &&
        passedChopGuard &&
        !isBarBlockedBySession(bar.time, cleanTicker, settings.sessionFilter) &&
        span >= minSpan &&
        span <= maxSpan
      ) {
        const bullMacro = !settings.macroTrendFilter || (bar.close > ema50 && ema21 > ema50);
        const bearMacro = !settings.macroTrendFilter || (bar.close < ema50 && ema21 < ema50);
        const bullTrend = ema8 > ema21 && ema8 > ema8Prev2 && bar.close > ema21 && bullMacro;
        const bearTrend = ema8 < ema21 && ema8 < ema8Prev2 && bar.close < ema21 && bearMacro;
        const body = Math.abs(bar.close - bar.open);
        const closePosFromLow = (bar.close - bar.low) / span;
        const closePosFromHigh = (bar.high - bar.close) / span;
        const lowerWickPct = (Math.min(bar.open, bar.close) - bar.low) / span;
        const upperWickPct = (bar.high - Math.max(bar.open, bar.close)) / span;

        let detectedType: MicroStepSetupType | null = null;
        let detectedDir: 'BUY' | 'SELL' | null = null;

        // Pattern 3 (priority 1): Reclaim (fresh EMA8/21 cross or 3-bar sweep snapback)
        if (settings.showReclaim) {
          const freshBullCross =
            ema8 > ema21 &&
            ema8 > ema8Prev1 &&
            bar.close > ema8 &&
            bar.close > bar.open &&
            closePosFromLow >= 0.45 &&
            (!settings.macroTrendFilter || bar.close > ema50) &&
            (ema8Arr[i - 1] <= ema21Arr[i - 1] ||
              ema8Arr[i - 2] <= ema21Arr[i - 2] ||
              ema8Arr[i - 3] <= ema21Arr[i - 3]);
          const minPrev3Low = Math.min(winBars[i - 1].low, winBars[i - 2].low, winBars[i - 3].low);
          const bullSweepSnap =
            bullTrend &&
            bar.low < minPrev3Low &&
            lowerWickPct >= 0.3 &&
            closePosFromLow >= 0.6 &&
            bar.close > ema8;

          const freshBearCross =
            ema8 < ema21 &&
            ema8 < ema8Prev1 &&
            bar.close < ema8 &&
            bar.close < bar.open &&
            closePosFromHigh >= 0.45 &&
            (!settings.macroTrendFilter || bar.close < ema50) &&
            (ema8Arr[i - 1] >= ema21Arr[i - 1] ||
              ema8Arr[i - 2] >= ema21Arr[i - 2] ||
              ema8Arr[i - 3] >= ema21Arr[i - 3]);
          const maxPrev3High = Math.max(
            winBars[i - 1].high,
            winBars[i - 2].high,
            winBars[i - 3].high
          );
          const bearSweepSnap =
            bearTrend &&
            bar.high > maxPrev3High &&
            upperWickPct >= 0.3 &&
            closePosFromHigh >= 0.6 &&
            bar.close < ema8;

          if (freshBullCross || bullSweepSnap) {
            detectedType = 'RECLAIM';
            detectedDir = 'BUY';
          } else if (freshBearCross || bearSweepSnap) {
            detectedType = 'RECLAIM';
            detectedDir = 'SELL';
          }
        }

        // Pattern 1 (priority 2): EMA8 Micro-Pullback
        if (!detectedType && settings.showPullback) {
          const bullPullback =
            bullTrend &&
            bar.low <= ema8 + atr * 0.15 &&
            bar.close > ema8 &&
            bar.close > bar.open &&
            closePosFromLow >= 0.45;
          const bearPullback =
            bearTrend &&
            bar.high >= ema8 - atr * 0.15 &&
            bar.close < ema8 &&
            bar.close < bar.open &&
            closePosFromHigh >= 0.45;
          if (bullPullback) {
            detectedType = 'PULLBACK';
            detectedDir = 'BUY';
          } else if (bearPullback) {
            detectedType = 'PULLBACK';
            detectedDir = 'SELL';
          }
        }

        // Pattern 2 (priority 3): Step-Up Continuation breakout
        if (!detectedType && settings.showStepUp) {
          const stepUpMaxExtAtr = settings.engineProfile === 'CLASSIC_V1' ? 1.6 : 1.1;
          const bullStep =
            bullTrend &&
            bar.close > prev.high &&
            body >= span * 0.45 &&
            closePosFromLow >= 0.7 &&
            bar.close - ema8 <= atr * stepUpMaxExtAtr;
          const bearStep =
            bearTrend &&
            bar.close < prev.low &&
            body >= span * 0.45 &&
            closePosFromHigh >= 0.7 &&
            ema8 - bar.close <= atr * stepUpMaxExtAtr;
          if (bullStep) {
            detectedType = 'STEP_UP';
            detectedDir = 'BUY';
          } else if (bearStep) {
            detectedType = 'STEP_UP';
            detectedDir = 'SELL';
          }
        }

        // Cooldown & consecutive-loss anti-chop checks
        if (detectedType && detectedDir) {
          let allowedByCooldown = true;

          if (lastClosedStatus === 'WIN' && i === activeTradeEndIdx + 1) {
            const steppedEnough =
              lastClosedPrice !== null && Math.abs(bar.close - lastClosedPrice) >= tpDist * 0.25;
            if (detectedType === 'STEP_UP' && !steppedEnough) {
              allowedByCooldown = false;
            }
          }

          if (lastClosedStatus === 'LOSS') {
            if (i <= activeTradeEndIdx + settings.postSlCooldownBars) {
              allowedByCooldown = false;
            } else if (consecSameSideLosses >= 2 && lastLossDir === detectedDir) {
              const hadCrossAfterLastLoss = lastEmaCrossIdx > activeTradeEndIdx;
              if (!hadCrossAfterLastLoss && i <= activeTradeEndIdx + Math.max(settings.postSlCooldownBars, 4)) {
                allowedByCooldown = false;
              }
            }
          }

          if (allowedByCooldown) {
            const isBuy = detectedDir === 'BUY';
            const entryOrderKind: 'LIMIT' | 'MARKET' =
              settings.entryMode === 'RETEST_LIMIT' ? 'LIMIT' : 'MARKET';
            const rawMidDiscount = (bar.close + ema8) * 0.5;
            const rawEntry =
              entryOrderKind === 'LIMIT'
                ? isBuy
                  ? Math.min(bar.close - pipUnit * 0.5, rawMidDiscount)
                  : Math.max(bar.close + pipUnit * 0.5, rawMidDiscount)
                : bar.close;
            const entry = roundToTicker(cleanTicker, rawEntry);
            const stopLoss = roundToTicker(cleanTicker, isBuy ? entry - slDist : entry + slDist);
            const activeTarget = roundToTicker(cleanTicker, isBuy ? entry + tpDist : entry - tpDist);
            const sigId = `step_${cleanTicker}_${bar.time}_${isBuy ? 'B' : 'S'}_${detectedType}`;
            const label =
              detectedType === 'PULLBACK'
                ? 'Step Pullback'
                : detectedType === 'STEP_UP'
                  ? 'Step-Up'
                  : 'Step Reclaim';

            const cand: RawMicroStepCandidate = {
              id: sigId,
              setupType: detectedType,
              direction: detectedDir,
              entryOrderKind,
              label,
              sourceTfLabel: tfLabel,
              createdBarIndex: startIdx + i,
              createdTimeMs: bar.time,
              entry,
              stopLoss,
              activeTarget,
              slPips: pipSpec.slPips,
              tpPips: pipSpec.tpPips,
              ema8AtEntry: roundToTicker(cleanTicker, ema8),
              ema21AtEntry: roundToTicker(cleanTicker, ema21),
            };

            lastClosedSnapForCp = {
              activeTradeEndIdx,
              lastClosedStatus,
              lastClosedDir,
              lastClosedPrice,
              consecSameSideLosses,
              lastLossDir,
              dailyNetR: Array.from(dailyNetR.entries()),
            };
            lastAcceptedCand = cand;

            const evaluated = evaluateMicroStepLifecycle(
              cand,
              bars,
              settings.autoBreakevenAt65Pct,
              dismissedIds.has(sigId),
              pipValuePerStdLotUsd,
              spreadPx,
              cleanTicker
            );
            acceptedSignals.push(evaluated);

            if (evaluated.closedBarIndex !== null) {
              recordClosedOutcome(evaluated, evaluated.closedBarIndex - startIdx, evaluated.entry);
            } else {
              activeTradeEndIdx = n;
            }
          }
        }
      }
    }

    if (i === currentCp && checkpointState === null) {
      const lastSig =
        acceptedSignals.length > 0 ? acceptedSignals[acceptedSignals.length - 1] : null;
      const hasOpenOrPostCpTail =
        lastSig !== null &&
        lastAcceptedCand !== null &&
        lastAcceptedCand.id === lastSig.id &&
        (lastSig.closedBarIndex === null || lastSig.closedBarIndex > startIdx + currentCp);

      checkpointState = {
        settledSignals: hasOpenOrPostCpTail ? acceptedSignals.slice(0, -1) : acceptedSignals.slice(),
        openTailCand: hasOpenOrPostCpTail ? lastAcceptedCand : null,
        cpActiveTradeEndIdx: hasOpenOrPostCpTail
          ? lastClosedSnapForCp.activeTradeEndIdx
          : activeTradeEndIdx,
        cpLastClosedStatus: hasOpenOrPostCpTail
          ? lastClosedSnapForCp.lastClosedStatus
          : lastClosedStatus,
        cpLastClosedDir: hasOpenOrPostCpTail ? lastClosedSnapForCp.lastClosedDir : lastClosedDir,
        cpLastClosedPrice: hasOpenOrPostCpTail
          ? lastClosedSnapForCp.lastClosedPrice
          : lastClosedPrice,
        cpConsecSameSideLosses: hasOpenOrPostCpTail
          ? lastClosedSnapForCp.consecSameSideLosses
          : consecSameSideLosses,
        cpLastLossDir: hasOpenOrPostCpTail ? lastClosedSnapForCp.lastLossDir : lastLossDir,
        cpLastEmaCrossIdx: lastEmaCrossIdx,
        cpDailyNetR: hasOpenOrPostCpTail
          ? lastClosedSnapForCp.dailyNetR
          : Array.from(dailyNetR.entries()),
      };
    }
  }

  let dailyStoppedDaysCount = 0;
  if (settings.maxDailyLossR > 0) {
    for (const netR of dailyNetR.values()) {
      if (netR <= -settings.maxDailyLossR) dailyStoppedDaysCount += 1;
    }
  }

  const orderedSignals = [...acceptedSignals].sort((a, b) => b.createdTimeMs - a.createdTimeMs);

  const forWr =
    isReplay && settings.replayWrMode === 'SESSION_RESET' && replayAnchorTimeMs !== null
      ? orderedSignals.filter(
          (s) =>
            s.createdTimeMs >= replayAnchorTimeMs ||
            (s.closedTimeMs !== null && s.closedTimeMs >= replayAnchorTimeMs)
        )
      : orderedSignals;

  const nonDismissedForWr = forWr.filter((s) => !s.isDismissed);
  const dismissedCount = orderedSignals.filter((s) => s.isDismissed).length;

  const ema8Series: SeriesPoint[] = new Array(n);
  const ema21Series: SeriesPoint[] = new Array(n);
  for (let i = 0; i < n; i++) {
    const t = winBars[i].time;
    ema8Series[i] = { time: t, value: ema8Arr[i] };
    ema21Series[i] = { time: t, value: ema21Arr[i] };
  }

  let nextCache: VelaMicroStepWalkForwardCache | undefined;
  if (checkpointState && currentCp >= 15 && endIdx === bars.length - 1) {
    const midIdx = Math.floor(currentCp / 2);
    const cpBar = winBars[currentCp];
    nextCache = {
      ticker: cleanTicker,
      timeframe,
      scalpingTf,
      isReplay,
      startIdx,
      endIdx,
      n,
      cp: currentCp,
      startBarTimeMs: winBars[0].time,
      startBarClose: winBars[0].close,
      midIdx,
      midBarTimeMs: winBars[midIdx].time,
      midBarClose: winBars[midIdx].close,
      cpBarTimeMs: cpBar.time,
      cpBarOpen: cpBar.open,
      cpBarHigh: cpBar.high,
      cpBarLow: cpBar.low,
      cpBarClose: cpBar.close,
      pipUnit,
      pipValuePerStdLotUsd,
      engineProfile: settings.engineProfile,
      slPips: settings.slPips,
      tpPips: settings.tpPips,
      spreadPips: settings.spreadPips,
      entryMode: settings.entryMode,
      chopFilterEnabled: settings.chopFilterEnabled,
      macroTrendFilter: settings.macroTrendFilter,
      showPullback: settings.showPullback,
      showStepUp: settings.showStepUp,
      showReclaim: settings.showReclaim,
      sessionFilter: settings.sessionFilter,
      postSlCooldownBars: settings.postSlCooldownBars,
      maxDailyLossR: settings.maxDailyLossR,
      autoBreakevenAt65Pct: settings.autoBreakevenAt65Pct,
      ema8Prefix: ema8Arr.slice(0, currentCp + 1),
      ema21Prefix: ema21Arr.slice(0, currentCp + 1),
      ema50Prefix: ema50Arr.slice(0, currentCp + 1),
      atrPrefix: atrArr.slice(0, currentCp + 1),
      settledSignals: checkpointState.settledSignals,
      openTailCand: checkpointState.openTailCand,
      cpActiveTradeEndIdx: checkpointState.cpActiveTradeEndIdx,
      cpLastClosedStatus: checkpointState.cpLastClosedStatus,
      cpLastClosedDir: checkpointState.cpLastClosedDir,
      cpLastClosedPrice: checkpointState.cpLastClosedPrice,
      cpConsecSameSideLosses: checkpointState.cpConsecSameSideLosses,
      cpLastLossDir: checkpointState.cpLastLossDir,
      cpLastEmaCrossIdx: checkpointState.cpLastEmaCrossIdx,
      cpDailyNetR: checkpointState.cpDailyNetR,
    };
  }

  return {
    snapshot: {
      ticker: cleanTicker,
      timeframe,
      isScalpingTf: scalpingTf,
      barCount: bars.length,
      lastBarTimeMs: bars[bars.length - 1].time,
      lastPrice,
      pipValuePerStdLotUsd,
      effectiveSlPips: pipSpec.slPips,
      effectiveTpPips: pipSpec.tpPips,
      effectiveSpreadPips: pipSpec.spreadPips,
      isReplay,
      replayAnchorTimeMs,
      replayWrMode: settings.replayWrMode,
      dailyStoppedDaysCount,
      signals: orderedSignals,
      dismissedCount,
      stats: buildStatsByType(forWr),
      filteredStats: buildStatsByType(nonDismissedForWr),
      updatedAt: Date.now(),
    },
    ema8Series,
    ema21Series,
    evaluatedStartTimeMs: winBars[0].time,
    evaluatedEndTimeMs: winBars[n - 1].time,
    nextCache,
  };
}

export function evaluateAndPublishBackgroundM5MicroStepSnapshot(params: {
  bars: readonly OHLCV[];
  ticker: string;
  settings: VelaMicroStepSettings;
  dismissedIds: Set<string>;
}): VelaMicroStepSnapshot {
  const evaluation = evaluateVelaMicroStepWalkForward({
    bars: params.bars,
    ticker: params.ticker,
    timeframe: '5',
    isReplay: false,
    replayAnchorTimeMs: null,
    settings: params.settings,
    dismissedIds: params.dismissedIds,
  });
  publishMicroStepSnapshot(evaluation.snapshot);
  return evaluation.snapshot;
}

export function convertVelaMicroStepSignalToDrawing(
  chart: Vela,
  signal: VelaMicroStepSignal,
  settings: VelaMicroStepSettings
): boolean {
  try {
    if (!chart.drawings?.supported) return false;
    const barStepMs = getTimeframeDurationMs(signal.sourceTfLabel || '5');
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
    console.warn('[VelaMicroStep] convertVelaMicroStepSignalToDrawing failed:', err);
    return false;
  }
}

export function buildVelaMicroStepPrimitives(
  evaluation: VelaMicroStepWalkForwardEvaluation,
  bars: readonly OHLCV[],
  settings: VelaMicroStepSettings,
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

  if (bars.length === 0 || !settings.showPositionBoxes) {
    return { boxes, lines, labels, priceLines };
  }

  const lastBarIdx = bars.length - 1;
  const effectiveLot = clampLotSize(settings.lotSize, 0.1);

  const eligible = evaluation.snapshot.signals
    .filter((s) => !s.isDismissed && s.status !== 'EXPIRED' && s.status !== 'INVALIDATED')
    .filter(
      (s) =>
        settings.showHistoricalClosedBoxes ||
        s.status === 'PENDING' ||
        s.status === 'RUNNING'
    );

  let selected: VelaMicroStepSignal[];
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
    const inVp: VelaMicroStepSignal[] = [];
    const outVp: VelaMicroStepSignal[] = [];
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
  let activePriceLines = 0;

  for (let idx = 0; idx < visibleSignals.length; idx++) {
    const sig = visibleSignals[idx];
    const isClosed = sig.status === 'WIN' || sig.status === 'LOSS' || sig.status === 'BREAKEVEN';
    const isFilled = sig.status === 'RUNNING' || isClosed;

    // Anchor box honestly at actual fill bar (or next bar while PENDING) — never backwards onto the signal candle
    const baseLeft =
      isFilled && sig.filledBarIndex !== null
        ? Math.max(0, sig.filledBarIndex)
        : Math.min(lastBarIdx, Math.max(0, sig.createdBarIndex + 1));
    const baseRight = isClosed
      ? Math.max(sig.closedBarIndex ?? baseLeft + 2, baseLeft + 2)
      : lastBarIdx + 10;

    const tpTop = Math.max(sig.entry, sig.activeTarget);
    const tpBottom = Math.min(sig.entry, sig.activeTarget);
    const slTop = Math.max(sig.entry, sig.stopLoss);
    const slBottom = Math.min(sig.entry, sig.stopLoss);

    const tpBaseBg = hexToRgba(settings.tpColor, settings.tpUnfilledOpacity);
    const slBaseBg = hexToRgba(settings.slColor, settings.slUnfilledOpacity);

    const usdTag =
      settings.showProfitUsd && sig.profitUsdPerLot !== null
        ? ` · ${formatUsdProfit(calcUsdProfitForLot(sig.profitUsdPerLot, effectiveLot))}`
        : '';

    const statusBadge =
      sig.status === 'WIN'
        ? `WIN +${sig.pips ?? sig.tpPips}p${usdTag}`
        : sig.status === 'LOSS'
          ? `SL -${sig.slPips}p${usdTag}`
          : sig.status === 'BREAKEVEN'
            ? `BE 0p${usdTag}`
            : sig.status === 'RUNNING'
              ? `${sig.label} · TP ${sig.tpPips}p / SL ${sig.slPips}p`
              : `${sig.label} · 1:${sig.rr}`;

    boxes.push({
      id: `step_tp_base_${sig.id}`,
      paneId: 'price',
      xloc: 'bar_index',
      left: baseLeft,
      right: baseRight,
      top: tpTop,
      bottom: tpBottom,
      extend: 'none',
      bgColor: tpBaseBg,
      borderWidth: 0,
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
      id: `step_sl_base_${sig.id}`,
      paneId: 'price',
      xloc: 'bar_index',
      left: baseLeft,
      right: baseRight,
      top: slTop,
      bottom: slBottom,
      extend: 'none',
      bgColor: slBaseBg,
      borderWidth: 0,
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
          id: `step_filled_${sig.id}`,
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
      id: `step_entry_${sig.id}`,
      paneId: 'price',
      xloc: 'bar_index',
      x1: baseLeft,
      y1: sig.entry,
      x2: baseRight,
      y2: sig.entry,
      extend: 'none',
      color: isFilled ? hexToRgba('#F8FAFC', 76) : hexToRgba('#CBD5E1', 42),
      invisible: false,
      width: 1,
      style: isFilled ? 'solid' : 'dotted',
      arrowLeft: false,
      arrowRight: false,
      overlay: true,
    });

    if (!isClosed) {
      lines.push({
        id: `step_target_${sig.id}`,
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

      if (activePriceLines < 1) {
        activePriceLines++;
        priceLines.push(
          {
            id: `step_pl_tp_${sig.id}`,
            paneId: 'price',
            price: sig.activeTarget,
            color: settings.tpColor,
            lineStyle: 'dotted',
            width: 1,
            title: `STEP TP (${sig.tpPips}p)`,
          },
          {
            id: `step_pl_entry_${sig.id}`,
            paneId: 'price',
            price: sig.entry,
            color: '#94A3B8',
            lineStyle: 'dotted',
            width: 1,
            title: 'STEP Entry',
          },
          {
            id: `step_pl_sl_${sig.id}`,
            paneId: 'price',
            price: sig.stopLoss,
            color: settings.slColor,
            lineStyle: 'dotted',
            width: 1,
            title: `STEP SL (${sig.slPips}p)`,
          }
        );
      }
    }
  }

  return { boxes, lines, labels, priceLines };
}

const MICRO_STEP_INPUT_SCHEMA: InputSchema[] = [
  { key: 'engineProfile', title: 'Engine Profile', type: 'string', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.engineProfile },
  { key: 'slPips', title: 'SL Pips', type: 'int', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.slPips, min: 20, max: 50, step: 5 },
  { key: 'tpPips', title: 'TP Pips', type: 'int', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.tpPips, min: 20, max: 50, step: 5 },
  { key: 'spreadPips', title: 'Spread Sim (Pips)', type: 'float', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.spreadPips, min: 0, max: 10, step: 0.5 },
  { key: 'entryMode', title: 'Entry Mode', type: 'string', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.entryMode },
  { key: 'chopFilterEnabled', title: 'Chop Guard Filter', type: 'bool', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.chopFilterEnabled },
  { key: 'macroTrendFilter', title: 'EMA50 Macro Trend Filter', type: 'bool', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.macroTrendFilter },
  { key: 'showPullback', title: 'Enable EMA8 Pullback', type: 'bool', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.showPullback },
  { key: 'showStepUp', title: 'Enable Step-Up Breakout', type: 'bool', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.showStepUp },
  { key: 'showReclaim', title: 'Enable Reclaim', type: 'bool', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.showReclaim },
  { key: 'sessionFilter', title: 'Session Filter', type: 'string', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.sessionFilter },
  { key: 'postSlCooldownBars', title: 'Cooldown After SL (bars)', type: 'int', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.postSlCooldownBars, min: 0, max: 3, step: 1 },
  { key: 'maxDailyLossR', title: 'Max Daily Loss (R)', type: 'int', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.maxDailyLossR, min: 0, max: 5, step: 1 },
  { key: 'autoBreakevenAt65Pct', title: 'Auto-BE at +65% TP', type: 'bool', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.autoBreakevenAt65Pct },
  { key: 'lotSize', title: 'Lot Size', type: 'float', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.lotSize, min: 0.01, max: 100, step: 0.01 },
  { key: 'showProfitUsd', title: 'Show Profit ($)', type: 'bool', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.showProfitUsd },
  { key: 'replayWrMode', title: 'Replay WR Mode', type: 'string', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.replayWrMode },
  { key: 'showEmaRibbon', title: 'Show EMA 8/21 Lines', type: 'bool', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.showEmaRibbon },
  { key: 'showPositionBoxes', title: 'Show Position Boxes', type: 'bool', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.showPositionBoxes },
  { key: 'showHistoricalClosedBoxes', title: 'Show Historical Boxes', type: 'bool', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.showHistoricalClosedBoxes },
  { key: 'showWrHud', title: 'Show WR HUD', type: 'bool', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.showWrHud },
  { key: 'maxVisibleSignals', title: 'Max Visible Signals', type: 'int', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.maxVisibleSignals, min: 5, max: 60, step: 1 },
  { key: 'tpColor', title: 'TP Area Color', type: 'color', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.tpColor },
  { key: 'slColor', title: 'SL Area Color', type: 'color', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.slColor },
  { key: 'tpUnfilledOpacity', title: 'TP Pending Opacity', type: 'int', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.tpUnfilledOpacity, min: 8, max: 45, step: 1 },
  { key: 'tpFilledOpacity', title: 'TP Filled Opacity', type: 'int', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.tpFilledOpacity, min: 30, max: 85, step: 1 },
  { key: 'slUnfilledOpacity', title: 'SL Pending Opacity', type: 'int', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.slUnfilledOpacity, min: 8, max: 45, step: 1 },
  { key: 'slFilledOpacity', title: 'SL Filled Opacity', type: 'int', defval: DEFAULT_VELA_MICRO_STEP_SETTINGS.slFilledOpacity, min: 30, max: 85, step: 1 },
  { key: 'dismissedCsv', title: 'Dismissed Signals', type: 'string', defval: '' },
  { key: 'syncRevision', title: 'Sync Revision', type: 'int', defval: 0 },
];

class TradeVaultMicroStepNativeIndicator implements NativeIndicator {
  private ctx: NativeIndicatorContext | null = null;
  private settings: VelaMicroStepSettings = loadVelaMicroStepSettings();
  private dismissedIds = new Set<string>(loadDismissedVelaMicroStepSignalIds());
  private replayAnchorTimeMs: number | null = null;
  private lastViewport: { from: number; to: number } | null = null;
  private lastEvaluation: VelaMicroStepWalkForwardEvaluation | null = null;
  private lastComputedBarCount = 0;
  private lastComputedLastTimeMs = 0;
  private lastComputeWallMs = 0;
  private lastComputeDurationMs = 0;
  private lastEmitWallMs = 0;
  private lastEmittedViewport: { from: number; to: number } | null = null;
  private evalCache: VelaMicroStepWalkForwardCache | null = null;
  private replayTimer: ReturnType<typeof setTimeout> | null = null;
  private viewportTimer: ReturnType<typeof setTimeout> | null = null;
  private suspended = false;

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
    this.clearTimers();
    this.settings = normalizeVelaMicroStepSettings(initialInputs);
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
      const targetCooldownMs = Math.min(220, Math.max(55, Math.ceil(this.lastComputeDurationMs * 2)));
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
    if (!ev || bars.length < 36) return;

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

    if (ev.snapshot.signals.length > this.settings.maxVisibleSignals) {
      if (!this.ctx.live && this.replayTimer !== null && Date.now() - this.lastComputeWallMs < 60) {
        return;
      }
      if (
        this.lastEmittedViewport &&
        Date.now() - this.lastEmitWallMs < 80 &&
        Math.abs(range.from - this.lastEmittedViewport.from) < Math.max(1, (range.to - range.from) * 0.12) &&
        Math.abs(range.to - this.lastEmittedViewport.to) < Math.max(1, (range.to - range.from) * 0.12)
      ) {
        return;
      }
      this.emitFromEvaluation(ev, bars);
    }
  }

  setInputs(nextInputs: Record<string, InputValue>): void {
    const prev = this.settings;
    const prevDismissedCsv = Array.from(this.dismissedIds).sort().join(',');
    const next = normalizeVelaMicroStepSettings({ ...this.settings, ...nextInputs });
    this.settings = next;
    if (typeof nextInputs.dismissedCsv === 'string') {
      this.dismissedIds = this.parseDismissed(nextInputs.dismissedCsv);
    }
    const nextDismissedCsv = Array.from(this.dismissedIds).sort().join(',');
    if (this.suspended) return;

    const engineChanged =
      prev.engineProfile !== next.engineProfile ||
      prev.slPips !== next.slPips ||
      prev.tpPips !== next.tpPips ||
      prev.spreadPips !== next.spreadPips ||
      prev.entryMode !== next.entryMode ||
      prev.chopFilterEnabled !== next.chopFilterEnabled ||
      prev.macroTrendFilter !== next.macroTrendFilter ||
      prev.showPullback !== next.showPullback ||
      prev.showStepUp !== next.showStepUp ||
      prev.showReclaim !== next.showReclaim ||
      prev.sessionFilter !== next.sessionFilter ||
      prev.postSlCooldownBars !== next.postSlCooldownBars ||
      prev.maxDailyLossR !== next.maxDailyLossR ||
      prev.autoBreakevenAt65Pct !== next.autoBreakevenAt65Pct ||
      prev.replayWrMode !== next.replayWrMode ||
      prevDismissedCsv !== nextDismissedCsv;

    if (!engineChanged && this.lastEvaluation && this.ctx) {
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
    evaluation: VelaMicroStepWalkForwardEvaluation,
    bars: readonly OHLCV[]
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const { boxes, lines, labels, priceLines } = buildVelaMicroStepPrimitives(
      evaluation,
      bars,
      this.settings,
      this.lastViewport
    );
    const series: SeriesSpec[] = this.settings.showEmaRibbon
      ? [
          {
            id: 'step_ema8',
            title: 'EMA 8',
            paneId: 'price',
            overlay: true,
            kind: 'line',
            points: evaluation.ema8Series,
            style: {
              color: hexToRgba(this.settings.tpColor, 85),
              width: 1,
              lineStyle: 'solid',
            },
          },
          {
            id: 'step_ema21',
            title: 'EMA 21',
            paneId: 'price',
            overlay: true,
            kind: 'line',
            points: evaluation.ema21Series,
            style: {
              color: hexToRgba('#94A3B8', 75),
              width: 1,
              lineStyle: 'dashed',
            },
          },
        ]
      : [];

    this.lastEmitWallMs = Date.now();
    this.lastEmittedViewport = this.lastViewport ? { ...this.lastViewport } : null;
    ctx.emit({
      title: 'TradeVault Micro-Step Scalper',
      shortTitle: 'Step',
      paneHint: 'price',
      series,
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

    const evaluation = evaluateVelaMicroStepWalkForward({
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

    this.evalCache = evaluation.nextCache ?? null;
    this.lastEvaluation = evaluation;
    this.lastComputedBarCount = bars.length;
    this.lastComputedLastTimeMs = bars.length > 0 ? bars[bars.length - 1].time : 0;
    this.lastComputeWallMs = Date.now();
    publishMicroStepSnapshot(evaluation.snapshot);
    this.emitFromEvaluation(evaluation, bars);
  }
}

const TRADEVAULT_MICRO_STEP_DESCRIPTOR: NativeIndicatorDescriptor = {
  type: VELA_MICRO_STEP_INDICATOR_TYPE,
  title: 'TradeVault Micro-Step Scalper',
  shortTitle: 'Step',
  paneHint: 'price',
  overlay: true,
  reactsToViewport: true,
  catalog: true,
  inputsSchema: () => MICRO_STEP_INPUT_SCHEMA,
  defaultInputs: () =>
    microStepSettingsToVelaInputs(DEFAULT_VELA_MICRO_STEP_SETTINGS, [], 0),
  create: () => new TradeVaultMicroStepNativeIndicator(),
};

export function ensureVelaMicroStepIndicatorRegistered(): void {
  if (!getNativeIndicator(VELA_MICRO_STEP_INDICATOR_TYPE)) {
    registerNativeIndicator(TRADEVAULT_MICRO_STEP_DESCRIPTOR);
  }
}
