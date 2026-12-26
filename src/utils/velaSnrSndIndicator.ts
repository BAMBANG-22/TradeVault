/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Standalone native LuxAlgo Vela indicator for pure Multi-Touch SNR / SND
 * (Support & Resistance, Supply & Demand, RBS/SBR Zone Flips, and SFP Fakeouts).
 *
 * Completely independent from `TradeVault EA Scalping SMC`:
 * - Own native indicator type (`tradevault-snr-snd`) appearing separately in Vela's Indicators modal.
 * - Own localStorage keys, settings, dismissed signals, cooldowns, trade lock, and WR/PnL snapshot.
 * - Strictly zero-lookahead walk-forward evaluation: at bar `i`, only uses candles `0..i` and
 *   confirmed fractal swings (`pivotIdx = i - 2`). Confirmation entries execute at bar `i + 1`.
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
import {
  classifyMarketRegime,
  type MarketRegimeType,
  type RegimeCandle,
} from './snrRegimeEngine';
import { getTimeframeDurationMs } from './velaCandleHistoryDb';
import {
  calcUsdProfitForLot,
  clampLotSize,
  formatUsdProfit,
  getPairDollarSpec,
  getPairScalpingProfile,
  isScalpingTimeframe,
  normalizeVelaTickerKey,
  resolvePairSlLimits,
  type VelaPositionTargetMode,
  type VelaReplayWrMode,
  type VelaSignalLifecycleStatus,
  type VelaSplitOutcomeTag,
  type VelaWrStatsBucket,
} from './velaSmcSnrIndicator';
import {
  getSimScopeSignature,
  isXauSimTicker,
  loadXauSimState,
  syncAndScopeXauSnrSignals,
  type XauSimEngineMode,
} from './forwardSimWindows';

export const VELA_SNR_SND_INDICATOR_TYPE = 'tradevault-snr-snd';

export const VELA_SNR_SND_ENABLED_STORAGE_KEY = 'tradevault_vela_snr_snd_enabled_v1';
export const VELA_SNR_SND_CONFIG_STORAGE_KEY = 'tradevault_vela_snr_snd_config_v1';
export const VELA_SNR_SND_DISMISSED_STORAGE_KEY = 'tradevault_vela_snr_snd_dismissed_v1';

const MAX_EVAL_BARS = 5000;
const MAX_REPLAY_SPAN_BARS = 30000;
const CONFIRM_SWING_LAG = 2;
const ZONE_COOLDOWN_BARS = 8;
const POST_SL_COOLDOWN_BARS = 6;

export type SnrSetupType = 'BOUNCE' | 'FLIP' | 'SFP';
export type SnrRegimeFilterMode = 'ALL' | 'SIDEWAYS_ONLY';
export type SnrSessionFilterMode = 'OFF' | 'ROLLOVER_ONLY' | 'SKIP_ASIA';

export interface VelaSnrSndSettings {
  defaultTarget: VelaPositionTargetMode;
  replayWrMode: VelaReplayWrMode;
  regimeFilter: SnrRegimeFilterMode;
  sessionFilter: SnrSessionFilterMode;
  minTouches: number; // 2..5
  showBounce: boolean;
  showFlip: boolean; // RBS / SBR zone flip retests
  showSfp: boolean; // Liquidity sweep / fakeout rejections
  maxSlPips: number; // 40..90
  lotSize: number; // 0.01..100
  showProfitUsd: boolean;
  autoBreakeven: boolean; // Move SL to entry at +1.5R (non-TP1 targets)
  splitTp1Enabled: boolean; // Split 50/50: close 50% at TP1 (+1R), let 50% run to active target with BE
  multiSetupEnabled: boolean; // Option B: allow concurrent setups (2x/3x) on distinct zones with price spacing
  maxConcurrentSetups: number; // Max simultaneous active setups when multiSetupEnabled is ON (2 or 3)
  showSnrZones: boolean;
  showPositionBoxes: boolean;
  showHistoricalClosedBoxes: boolean;
  showWrHud: boolean;
  maxVisibleSignals: number; // 5..60
  supportColor: string;
  resistanceColor: string;
  tpColor: string;
  slColor: string;
  tpUnfilledOpacity: number;
  tpFilledOpacity: number;
  slUnfilledOpacity: number;
  slFilledOpacity: number;
}

export const DEFAULT_VELA_SNR_SND_SETTINGS: VelaSnrSndSettings = {
  defaultTarget: 'TP1', // 1:1 sideways mean-reversion (~54.5% WR consistent across both real XAUUSD halves)
  replayWrMode: 'SESSION_RESET',
  regimeFilter: 'ALL',
  sessionFilter: 'ROLLOVER_ONLY', // Keeps Asia sideways active; skips 21-22 UTC rollover spread
  minTouches: 4, // 4+ non-adjacent respected touches filters out M5 noise clusters
  showBounce: true,
  showFlip: true,
  showSfp: true,
  maxSlPips: 70,
  lotSize: 0.1,
  showProfitUsd: true,
  autoBreakeven: true,
  splitTp1Enabled: false,
  multiSetupEnabled: false,
  maxConcurrentSetups: 2,
  showSnrZones: true,
  showPositionBoxes: true,
  showHistoricalClosedBoxes: true,
  showWrHud: true,
  maxVisibleSignals: 25,
  supportColor: '#94A3B8', // Monochrome slate zone (matches SMC zone restraint)
  resistanceColor: '#CBD5E1', // Soft silver-slate zone
  tpColor: '#00A878', // TradeVault semantic emerald accent (distinguished from SMC blue)
  slColor: '#6B7280', // TradeVault monochrome charcoal gray
  tpUnfilledOpacity: 20,
  tpFilledOpacity: 50,
  slUnfilledOpacity: 16,
  slFilledOpacity: 42,
};

export interface VelaSnrZone {
  id: string;
  kind: 'SUPPORT' | 'RESISTANCE';
  roleLabel: 'SUP' | 'RES' | 'RBS' | 'SBR';
  isFlipped: boolean;
  low: number;
  high: number;
  center: number;
  touchCount: number;
  rejectionCount: number;
  createdBarIndex: number;
  lastTouchBarIndex: number;
  breakCloseCount: number;
  label: string;
}

export interface VelaSnrSignal {
  id: string;
  setupType: SnrSetupType;
  direction: 'BUY' | 'SELL';
  label: string;
  zoneRole: 'SUP' | 'RES' | 'RBS' | 'SBR';
  touchCount: number;
  regime: MarketRegimeType;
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
  zoneLow: number;
  zoneHigh: number;
  zoneStartBarIndex: number;
  status: VelaSignalLifecycleStatus;
  filledReachPrice: number | null;
  rMultiple: number | null;
  pips: number | null;
  profitUsdPerLot: number | null;
  splitTp1Secured?: boolean;
  splitOutcomeTag?: VelaSplitOutcomeTag;
  isDismissed: boolean;
}

export interface VelaSnrStatsByType {
  all: VelaWrStatsBucket;
  bounce: VelaWrStatsBucket;
  flip: VelaWrStatsBucket;
  sfp: VelaWrStatsBucket;
}

export interface VelaSnrSndSnapshot {
  ticker: string;
  timeframe: string;
  isScalpingTf: boolean;
  barCount: number;
  lastBarTimeMs: number | null;
  lastPrice: number | null;
  pipValuePerStdLotUsd: number;
  isReplay: boolean;
  replayAnchorTimeMs: number | null;
  replayWrMode: VelaReplayWrMode;
  activeRegime: MarketRegimeType;
  adx14: number;
  efficiencyRatio: number;
  activeZoneCount: number;
  signals: VelaSnrSignal[];
  dismissedCount: number;
  stats: VelaSnrStatsByType;
  filteredStats: VelaSnrStatsByType;
  isSimMode?: boolean;
  simEngineMode?: XauSimEngineMode;
  updatedAt: number;
}

export interface VelaSnrWalkForwardCache {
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
  minSlPips: number;
  requestedMaxSlPips: number;
  defaultTarget: VelaPositionTargetMode;
  regimeFilter: SnrRegimeFilterMode;
  sessionFilter: SnrSessionFilterMode;
  minTouches: number;
  showBounce: boolean;
  showFlip: boolean;
  showSfp: boolean;
  maxSlPips: number;
  autoBreakeven: boolean;
  splitTp1Enabled: boolean;
  multiSetupEnabled: boolean;
  maxConcurrentSetups: number;
  allowOppositeZoneTp: boolean;
  atrPrefix: number[];
  zones: InternalZone[];
  zoneSeq: number;
  settledSignals: VelaSnrSignal[];
  openTailCand: RawSnrCandidate | null;
  openTailCands: RawSnrCandidate[];
  cpActiveTradeEndIdx: number;
  cpLastMultiAcceptedIdx: number;
  cpLastLossBuyIdx: number;
  cpLastLossSellIdx: number;
  cachedRegime: MarketRegimeType;
  cachedAdx14: number;
  cachedEr: number;
  lastRegimeBar: number;
}

export interface VelaSnrWalkForwardEvaluation {
  snapshot: VelaSnrSndSnapshot;
  activeZones: VelaSnrZone[];
  evaluatedStartTimeMs: number;
  evaluatedEndTimeMs: number;
  nextCache?: VelaSnrWalkForwardCache;
}

type SnrSnapshotListener = (snapshot: VelaSnrSndSnapshot) => void;
const snrSnapshotListeners = new Set<SnrSnapshotListener>();
const snrM5SnapshotListeners = new Set<SnrSnapshotListener>();
let latestSnrSnapshot: VelaSnrSndSnapshot | null = null;
let latestSnrM5Snapshot: VelaSnrSndSnapshot | null = null;
const snrSnapshotsByTicker = new Map<string, VelaSnrSndSnapshot>();
const snrM5SnapshotsByTicker = new Map<string, VelaSnrSndSnapshot>();

export function getLatestVelaSnrSndSnapshot(ticker?: string): VelaSnrSndSnapshot | null {
  if (ticker) {
    return snrSnapshotsByTicker.get(normalizeVelaTickerKey(ticker)) ?? null;
  }
  return latestSnrSnapshot;
}

export function getLatestM5VelaSnrSnapshot(ticker?: string): VelaSnrSndSnapshot | null {
  if (ticker) {
    return snrM5SnapshotsByTicker.get(normalizeVelaTickerKey(ticker)) ?? null;
  }
  return latestSnrM5Snapshot;
}

export function subscribeVelaSnrSndSnapshot(listener: SnrSnapshotListener): () => void {
  snrSnapshotListeners.add(listener);
  return () => {
    snrSnapshotListeners.delete(listener);
  };
}

export function subscribeM5VelaSnrSnapshot(listener: SnrSnapshotListener): () => void {
  snrM5SnapshotListeners.add(listener);
  return () => {
    snrM5SnapshotListeners.delete(listener);
  };
}

function publishSnrSnapshot(snapshot: VelaSnrSndSnapshot): void {
  const key = normalizeVelaTickerKey(snapshot.ticker);
  latestSnrSnapshot = snapshot;
  snrSnapshotsByTicker.set(key, snapshot);
  for (const listener of snrSnapshotListeners) {
    try {
      listener(snapshot);
    } catch {
      // ignore subscriber errors
    }
  }
  if (snapshot.isScalpingTf && !snapshot.isReplay) {
    latestSnrM5Snapshot = snapshot;
    snrM5SnapshotsByTicker.set(key, snapshot);
    for (const listener of snrM5SnapshotListeners) {
      try {
        listener(snapshot);
      } catch {
        // ignore subscriber errors
      }
    }
  }
}

function sanitizeHexColor(val: unknown, fallback: string): string {
  if (typeof val === 'string' && /^#[0-9a-f]{6}$/i.test(val.trim())) {
    return val.trim().toUpperCase();
  }
  return fallback;
}

function hexToRgba(hex: string, alphaPct: number): string {
  const clean = sanitizeHexColor(hex, '#00A878').slice(1);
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

function getLocalPipUnit(ticker: string, price: number): number {
  return getPairScalpingProfile(ticker, price).pipUnit;
}

export function normalizeVelaSnrSndSettings(
  partial?: Partial<VelaSnrSndSettings> | Record<string, unknown> | null
): VelaSnrSndSettings {
  const src = (partial ?? {}) as Record<string, unknown>;
  const targetRaw = src.defaultTarget;
  const defaultTarget: VelaPositionTargetMode =
    targetRaw === 'TP1' || targetRaw === 'TP2' || targetRaw === 'TP_MAX'
      ? targetRaw
      : DEFAULT_VELA_SNR_SND_SETTINGS.defaultTarget;

  const replayRaw = src.replayWrMode;
  const replayWrMode: VelaReplayWrMode =
    replayRaw === 'SESSION_RESET' || replayRaw === 'CUMULATIVE'
      ? replayRaw
      : DEFAULT_VELA_SNR_SND_SETTINGS.replayWrMode;

  const regimeRaw = src.regimeFilter;
  const regimeFilter: SnrRegimeFilterMode =
    regimeRaw === 'ALL' || regimeRaw === 'SIDEWAYS_ONLY'
      ? regimeRaw
      : DEFAULT_VELA_SNR_SND_SETTINGS.regimeFilter;

  const sessRaw = src.sessionFilter;
  const sessionFilter: SnrSessionFilterMode =
    sessRaw === 'OFF' || sessRaw === 'ROLLOVER_ONLY' || sessRaw === 'SKIP_ASIA'
      ? sessRaw
      : DEFAULT_VELA_SNR_SND_SETTINGS.sessionFilter;

  return {
    defaultTarget,
    replayWrMode,
    regimeFilter,
    sessionFilter,
    minTouches: clampInt(src.minTouches, DEFAULT_VELA_SNR_SND_SETTINGS.minTouches, 2, 5),
    showBounce:
      src.showBounce !== undefined ? Boolean(src.showBounce) : DEFAULT_VELA_SNR_SND_SETTINGS.showBounce,
    showFlip:
      src.showFlip !== undefined ? Boolean(src.showFlip) : DEFAULT_VELA_SNR_SND_SETTINGS.showFlip,
    showSfp:
      src.showSfp !== undefined ? Boolean(src.showSfp) : DEFAULT_VELA_SNR_SND_SETTINGS.showSfp,
    maxSlPips: clampInt(src.maxSlPips, DEFAULT_VELA_SNR_SND_SETTINGS.maxSlPips, 40, 90),
    lotSize: clampLotSize(src.lotSize, DEFAULT_VELA_SNR_SND_SETTINGS.lotSize),
    showProfitUsd:
      src.showProfitUsd !== undefined
        ? Boolean(src.showProfitUsd)
        : DEFAULT_VELA_SNR_SND_SETTINGS.showProfitUsd,
    autoBreakeven:
      src.autoBreakeven !== undefined
        ? Boolean(src.autoBreakeven)
        : DEFAULT_VELA_SNR_SND_SETTINGS.autoBreakeven,
    splitTp1Enabled:
      src.splitTp1Enabled !== undefined
        ? Boolean(src.splitTp1Enabled)
        : DEFAULT_VELA_SNR_SND_SETTINGS.splitTp1Enabled,
    multiSetupEnabled:
      src.multiSetupEnabled !== undefined
        ? Boolean(src.multiSetupEnabled)
        : DEFAULT_VELA_SNR_SND_SETTINGS.multiSetupEnabled,
    maxConcurrentSetups: clampInt(
      src.maxConcurrentSetups,
      DEFAULT_VELA_SNR_SND_SETTINGS.maxConcurrentSetups,
      2,
      3
    ),
    showSnrZones:
      src.showSnrZones !== undefined
        ? Boolean(src.showSnrZones)
        : DEFAULT_VELA_SNR_SND_SETTINGS.showSnrZones,
    showPositionBoxes:
      src.showPositionBoxes !== undefined
        ? Boolean(src.showPositionBoxes)
        : DEFAULT_VELA_SNR_SND_SETTINGS.showPositionBoxes,
    showHistoricalClosedBoxes:
      src.showHistoricalClosedBoxes !== undefined
        ? Boolean(src.showHistoricalClosedBoxes)
        : DEFAULT_VELA_SNR_SND_SETTINGS.showHistoricalClosedBoxes,
    showWrHud:
      src.showWrHud !== undefined ? Boolean(src.showWrHud) : DEFAULT_VELA_SNR_SND_SETTINGS.showWrHud,
    maxVisibleSignals: clampInt(
      src.maxVisibleSignals,
      DEFAULT_VELA_SNR_SND_SETTINGS.maxVisibleSignals,
      5,
      60
    ),
    supportColor: sanitizeHexColor(src.supportColor, DEFAULT_VELA_SNR_SND_SETTINGS.supportColor),
    resistanceColor: sanitizeHexColor(
      src.resistanceColor,
      DEFAULT_VELA_SNR_SND_SETTINGS.resistanceColor
    ),
    tpColor: sanitizeHexColor(src.tpColor, DEFAULT_VELA_SNR_SND_SETTINGS.tpColor),
    slColor: sanitizeHexColor(src.slColor, DEFAULT_VELA_SNR_SND_SETTINGS.slColor),
    tpUnfilledOpacity: clampInt(
      src.tpUnfilledOpacity,
      DEFAULT_VELA_SNR_SND_SETTINGS.tpUnfilledOpacity,
      8,
      45
    ),
    tpFilledOpacity: clampInt(
      src.tpFilledOpacity,
      DEFAULT_VELA_SNR_SND_SETTINGS.tpFilledOpacity,
      30,
      85
    ),
    slUnfilledOpacity: clampInt(
      src.slUnfilledOpacity,
      DEFAULT_VELA_SNR_SND_SETTINGS.slUnfilledOpacity,
      8,
      45
    ),
    slFilledOpacity: clampInt(
      src.slFilledOpacity,
      DEFAULT_VELA_SNR_SND_SETTINGS.slFilledOpacity,
      30,
      85
    ),
  };
}

export function loadVelaSnrSndSettings(): VelaSnrSndSettings {
  if (typeof window === 'undefined') return { ...DEFAULT_VELA_SNR_SND_SETTINGS };
  try {
    const raw = window.localStorage.getItem(VELA_SNR_SND_CONFIG_STORAGE_KEY);
    if (!raw) return { ...DEFAULT_VELA_SNR_SND_SETTINGS };
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    // One-time visual migration from old loud v1 defaults (#0D9488 / #D97706 / #E11D48) to TradeVault monochrome ledger theme
    if (!parsed.themeV2) {
      if (String(parsed.supportColor || '').toUpperCase() === '#0D9488') {
        parsed.supportColor = DEFAULT_VELA_SNR_SND_SETTINGS.supportColor;
      }
      if (String(parsed.resistanceColor || '').toUpperCase() === '#D97706') {
        parsed.resistanceColor = DEFAULT_VELA_SNR_SND_SETTINGS.resistanceColor;
      }
      if (String(parsed.tpColor || '').toUpperCase() === '#0D9488') {
        parsed.tpColor = DEFAULT_VELA_SNR_SND_SETTINGS.tpColor;
      }
      if (String(parsed.slColor || '').toUpperCase() === '#E11D48') {
        parsed.slColor = DEFAULT_VELA_SNR_SND_SETTINGS.slColor;
      }
      parsed.tpUnfilledOpacity = DEFAULT_VELA_SNR_SND_SETTINGS.tpUnfilledOpacity;
      parsed.slUnfilledOpacity = DEFAULT_VELA_SNR_SND_SETTINGS.slUnfilledOpacity;
      parsed.slFilledOpacity = DEFAULT_VELA_SNR_SND_SETTINGS.slFilledOpacity;
    }
    return normalizeVelaSnrSndSettings(parsed);
  } catch {
    return { ...DEFAULT_VELA_SNR_SND_SETTINGS };
  }
}

export function saveVelaSnrSndSettings(settings: VelaSnrSndSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      VELA_SNR_SND_CONFIG_STORAGE_KEY,
      JSON.stringify({ ...settings, themeV2: true })
    );
  } catch {
    // ignore storage errors
  }
}

export function loadVelaSnrSndEnabled(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(VELA_SNR_SND_ENABLED_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveVelaSnrSndEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VELA_SNR_SND_ENABLED_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export function loadDismissedVelaSnrSignalIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(VELA_SNR_SND_DISMISSED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((s) => typeof s === 'string') : [];
  } catch {
    return [];
  }
}

export function saveDismissedVelaSnrSignalIds(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VELA_SNR_SND_DISMISSED_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // ignore storage errors
  }
}

export function snrSndSettingsToVelaInputs(
  settings: VelaSnrSndSettings,
  dismissedIds: string[],
  syncRevision: number
): Record<string, InputValue> {
  return {
    defaultTarget: settings.defaultTarget,
    replayWrMode: settings.replayWrMode,
    regimeFilter: settings.regimeFilter,
    sessionFilter: settings.sessionFilter,
    minTouches: settings.minTouches,
    showBounce: settings.showBounce,
    showFlip: settings.showFlip,
    showSfp: settings.showSfp,
    maxSlPips: settings.maxSlPips,
    lotSize: settings.lotSize,
    showProfitUsd: settings.showProfitUsd,
    autoBreakeven: settings.autoBreakeven,
    splitTp1Enabled: settings.splitTp1Enabled,
    multiSetupEnabled: settings.multiSetupEnabled,
    maxConcurrentSetups: settings.maxConcurrentSetups,
    showSnrZones: settings.showSnrZones,
    showPositionBoxes: settings.showPositionBoxes,
    showHistoricalClosedBoxes: settings.showHistoricalClosedBoxes,
    showWrHud: settings.showWrHud,
    maxVisibleSignals: settings.maxVisibleSignals,
    supportColor: settings.supportColor,
    resistanceColor: settings.resistanceColor,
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

function computeStatsBucket(signals: VelaSnrSignal[]): VelaWrStatsBucket {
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

function buildStatsByType(signals: VelaSnrSignal[]): VelaSnrStatsByType {
  return {
    all: computeStatsBucket(signals),
    bounce: computeStatsBucket(signals.filter((s) => s.setupType === 'BOUNCE')),
    flip: computeStatsBucket(signals.filter((s) => s.setupType === 'FLIP')),
    sfp: computeStatsBucket(signals.filter((s) => s.setupType === 'SFP')),
  };
}

function pickSnrTarget(
  cand: { tp1: number; tp2: number; tpMax: number },
  targetMode: VelaPositionTargetMode
): { price: number; label: string } {
  if (targetMode === 'TP1') return { price: cand.tp1, label: 'TP1' };
  if (targetMode === 'TP_MAX') return { price: cand.tpMax, label: 'TP Max' };
  return { price: cand.tp2, label: 'TP2' };
}

function isCrypto24x7Symbol(ticker: string): boolean {
  return getPairScalpingProfile(ticker).is24x7;
}

function isBarBlockedBySession(
  timeMs: number,
  ticker: string,
  sessionFilter: SnrSessionFilterMode
): boolean {
  if (sessionFilter === 'OFF') return false;
  if (isCrypto24x7Symbol(ticker)) return false;
  const hourUtc = new Date(timeMs).getUTCHours();
  // Dead rollover / wide-spread window: 21:00..22:59 UTC
  if (hourUtc === 21 || hourUtc === 22) return true;
  if (sessionFilter === 'SKIP_ASIA' && hourUtc >= 0 && hourUtc <= 6) {
    return true;
  }
  return false;
}

function resampleM5ToM15RegimeCandles(
  bars: readonly OHLCV[],
  upToIdx: number,
  maxM15Bars = 80
): RegimeCandle[] {
  const m15Ms = 15 * 60 * 1000;
  const startIdx = Math.max(0, upToIdx - maxM15Bars * 3 - 6);
  const out: RegimeCandle[] = [];
  let curBucket = -1;
  let cur: RegimeCandle | null = null;

  for (let i = startIdx; i <= upToIdx; i++) {
    const b = bars[i];
    const bucket = Math.floor(b.time / m15Ms) * m15Ms;
    if (bucket !== curBucket) {
      if (cur) out.push(cur);
      curBucket = bucket;
      cur = {
        time: bucket,
        open: b.open,
        high: b.high,
        low: b.low,
        close: b.close,
        volume: b.volume ?? 0,
      };
    } else if (cur) {
      if (b.high > cur.high) cur.high = b.high;
      if (b.low < cur.low) cur.low = b.low;
      cur.close = b.close;
      cur.volume = (cur.volume ?? 0) + (b.volume ?? 0);
    }
  }
  if (cur) out.push(cur);
  return out.length > maxM15Bars ? out.slice(-maxM15Bars) : out;
}

interface InternalZone {
  id: string;
  kind: 'SUPPORT' | 'RESISTANCE';
  isFlipped: boolean;
  low: number;
  high: number;
  center: number;
  touchCount: number;
  rejectionCount: number;
  createdBarIndex: number;
  lastTouchBarIndex: number;
  lastSignalBarIndex: number;
  breakCloseCount: number;
  alive: boolean;
}

interface RawSnrCandidate {
  id: string;
  setupType: SnrSetupType;
  direction: 'BUY' | 'SELL';
  label: string;
  zoneRole: 'SUP' | 'RES' | 'RBS' | 'SBR';
  zoneId: string;
  touchCount: number;
  regime: MarketRegimeType;
  sourceTfLabel: string;
  createdBarIndex: number;
  createdTimeMs: number;
  entry: number;
  stopLoss: number;
  tp1: number;
  tp2: number;
  tpMax: number;
  zoneLow: number;
  zoneHigh: number;
  zoneStartBarIndex: number;
}

export function evaluateSnrConfirmationLifecycle(
  cand: RawSnrCandidate,
  bars: readonly OHLCV[],
  targetMode: VelaPositionTargetMode,
  ticker: string,
  autoBreakeven: boolean,
  isDismissed: boolean,
  pipValuePerStdLotUsd: number,
  splitTp1Enabled: boolean = false
): VelaSnrSignal {
  const { price: activeTarget, label: targetLabel } = pickSnrTarget(cand, targetMode);
  const risk = Math.max(1e-6, Math.abs(cand.entry - cand.stopLoss));
  const reward = Math.max(1e-6, Math.abs(activeTarget - cand.entry));
  const rr = Number((reward / risk).toFixed(2));
  const pipUnit = getLocalPipUnit(ticker, cand.entry);
  const slPips = Math.round(risk / pipUnit);
  const splitActive = Boolean(splitTp1Enabled) && targetMode !== 'TP1';
  const tp1Reward = Math.max(1e-6, Math.abs(cand.tp1 - cand.entry));
  const tp1Rr = Number((tp1Reward / risk).toFixed(2));
  const tp1PipsExact = tp1Reward / pipUnit;
  const fullPipsExact = reward / pipUnit;
  const slPipsExact = risk / pipUnit;

  let status: VelaSignalLifecycleStatus = 'PENDING';
  let filledBarIndex: number | null = null;
  let filledTimeMs: number | null = null;
  let closedBarIndex: number | null = null;
  let closedTimeMs: number | null = null;
  let filledReachPrice: number | null = null;
  let rMultiple: number | null = null;
  let pips: number | null = null;
  let breakevenArmed = false;
  let tp1Banked = false;
  let splitOutcomeTag: VelaSplitOutcomeTag | undefined;

  const isBuy = cand.direction === 'BUY';
  const startScan = cand.createdBarIndex + 1;

  for (let j = startScan; j < bars.length; j++) {
    const bar = bars[j];
    if (filledBarIndex === null) {
      // Confirmation candle closed at createdBarIndex -> enter at next bar open
      filledBarIndex = j;
      filledTimeMs = bar.time;
      status = 'RUNNING';
      filledReachPrice = bar.close;

      const hitSlFill = isBuy ? bar.low <= cand.stopLoss : bar.high >= cand.stopLoss;
      const hitTpFill = isBuy ? bar.high >= activeTarget : bar.low <= activeTarget;
      if (hitSlFill) {
        status = 'LOSS';
        closedBarIndex = j;
        closedTimeMs = bar.time;
        filledReachPrice = cand.stopLoss;
        rMultiple = -1.0;
        pips = -slPips;
        break;
      }
      if (splitActive) {
        const hitTp1Fill = isBuy ? bar.high >= cand.tp1 : bar.low <= cand.tp1;
        if (hitTp1Fill) tp1Banked = true;
      }
      if (hitTpFill) {
        status = 'WIN';
        closedBarIndex = j;
        closedTimeMs = bar.time;
        filledReachPrice = activeTarget;
        if (splitActive) {
          tp1Banked = true;
          rMultiple = Number((0.5 * tp1Rr + 0.5 * rr).toFixed(2));
          pips = Math.round(0.5 * tp1PipsExact + 0.5 * fullPipsExact);
          splitOutcomeTag = 'TP1_FULL';
        } else {
          rMultiple = rr;
          pips = Math.round(fullPipsExact);
        }
        break;
      }
      if (autoBreakeven && targetMode !== 'TP1') {
        const beTrigger = isBuy ? cand.entry + risk * 1.5 : cand.entry - risk * 1.5;
        if (isBuy ? bar.high >= beTrigger : bar.low <= beTrigger) {
          breakevenArmed = true;
        }
      }
      continue;
    }

    const effectiveStop = breakevenArmed ? cand.entry : cand.stopLoss;
    const hitStop = isBuy ? bar.low <= effectiveStop : bar.high >= effectiveStop;
    const hitTp = isBuy ? bar.high >= activeTarget : bar.low <= activeTarget;

    // Conservative same-candle rule: stop always takes precedence over TP / TP1
    if (hitStop) {
      if (splitActive && tp1Banked) {
        if (breakevenArmed) {
          status = 'WIN';
          rMultiple = Number((0.5 * tp1Rr).toFixed(2));
          pips = Math.round(0.5 * tp1PipsExact);
          filledReachPrice = cand.entry;
          splitOutcomeTag = 'TP1_BE';
        } else {
          status = 'BREAKEVEN';
          rMultiple = Number((0.5 * (tp1Rr - 1)).toFixed(2));
          pips = Math.round(0.5 * (tp1PipsExact - slPipsExact));
          filledReachPrice = cand.stopLoss;
          splitOutcomeTag = 'TP1_SL';
        }
      } else if (breakevenArmed) {
        status = 'BREAKEVEN';
        rMultiple = 0;
        pips = 0;
        filledReachPrice = cand.entry;
      } else {
        status = 'LOSS';
        rMultiple = -1.0;
        pips = -slPips;
        filledReachPrice = cand.stopLoss;
      }
      closedBarIndex = j;
      closedTimeMs = bar.time;
      break;
    }

    if (splitActive && !tp1Banked) {
      const hitTp1 = isBuy ? bar.high >= cand.tp1 : bar.low <= cand.tp1;
      if (hitTp1) tp1Banked = true;
    }

    if (hitTp) {
      status = 'WIN';
      closedBarIndex = j;
      closedTimeMs = bar.time;
      filledReachPrice = activeTarget;
      if (splitActive) {
        tp1Banked = true;
        rMultiple = Number((0.5 * tp1Rr + 0.5 * rr).toFixed(2));
        pips = Math.round(0.5 * tp1PipsExact + 0.5 * fullPipsExact);
        splitOutcomeTag = 'TP1_FULL';
      } else {
        rMultiple = rr;
        pips = Math.round(fullPipsExact);
      }
      break;
    }

    if (isBuy) {
      if (filledReachPrice === null || bar.high > filledReachPrice) {
        filledReachPrice = bar.high;
      }
    } else if (filledReachPrice === null || bar.low < filledReachPrice) {
      filledReachPrice = bar.low;
    }

    if (autoBreakeven && !breakevenArmed && targetMode !== 'TP1') {
      const beTrigger = isBuy ? cand.entry + risk * 1.5 : cand.entry - risk * 1.5;
      if (isBuy ? bar.high >= beTrigger : bar.low <= beTrigger) {
        breakevenArmed = true;
      }
    }
  }

  if (status === 'RUNNING' && splitActive && tp1Banked) {
    splitOutcomeTag = 'TP1_RUN';
  }

  const profitUsdPerLot =
    pips !== null ? Number((pips * pipValuePerStdLotUsd).toFixed(2)) : null;

  return {
    id: cand.id,
    setupType: cand.setupType,
    direction: cand.direction,
    label: cand.label,
    zoneRole: cand.zoneRole,
    touchCount: cand.touchCount,
    regime: cand.regime,
    sourceTfLabel: cand.sourceTfLabel,
    createdBarIndex: cand.createdBarIndex,
    createdTimeMs: cand.createdTimeMs,
    filledBarIndex,
    filledTimeMs,
    closedBarIndex,
    closedTimeMs,
    entry: cand.entry,
    stopLoss: cand.stopLoss,
    tp1: cand.tp1,
    tp2: cand.tp2,
    tpMax: cand.tpMax,
    activeTarget,
    targetLabel,
    rr,
    slPips,
    zoneLow: cand.zoneLow,
    zoneHigh: cand.zoneHigh,
    zoneStartBarIndex: cand.zoneStartBarIndex,
    status,
    filledReachPrice,
    rMultiple,
    pips,
    profitUsdPerLot,
    splitTp1Secured: splitActive && tp1Banked ? true : undefined,
    splitOutcomeTag,
    isDismissed,
  };
}

function findBarIndexAtOrBeforeSnr(bars: readonly OHLCV[], targetMs: number): number {
  let lo = 0;
  let hi = bars.length - 1;
  let ans = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (bars[mid].time <= targetMs) {
      ans = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return ans;
}

function resolveEvalWindow(
  bars: readonly OHLCV[],
  isReplay: boolean,
  replayAnchorTimeMs: number | null,
  viewportRange?: { from: number; to: number } | null,
  prevCache?: VelaSnrWalkForwardCache | null
): { startIdx: number; endIdx: number } {
  const n = bars.length;
  if (!isReplay) {
    if (n <= MAX_EVAL_BARS) {
      return { startIdx: 0, endIdx: n - 1 };
    }
    if (viewportRange && Number.isFinite(viewportRange.from) && Number.isFinite(viewportRange.to)) {
      const firstTime = bars[0].time;
      const lastTime = bars[n - 1].time;
      // If zoomed out or near the live right edge, right-anchor so newest candles are never clipped
      if (viewportRange.to >= lastTime - 6 * 3600_000 || viewportRange.to - viewportRange.from >= (lastTime - firstTime) * 0.7) {
        return { startIdx: n - MAX_EVAL_BARS, endIdx: n - 1 };
      }
      let rightIdx = n - 1;
      while (rightIdx > 0 && bars[rightIdx].time > viewportRange.to) {
        rightIdx--;
      }
      const endIdx = Math.min(n - 1, rightIdx + 120);
      const startIdx = Math.max(0, endIdx - MAX_EVAL_BARS + 1);
      return { startIdx, endIdx };
    }
    return { startIdx: n - MAX_EVAL_BARS, endIdx: n - 1 };
  }

  // In Replay mode, keep startIdx anchored to replayAnchorTimeMs (up to MAX_REPLAY_SPAN_BARS = 30000)
  // so crossing 5,000 bars never discards earlier zones, signals, or cumulative profits.
  let rawStart = Math.max(0, n - MAX_EVAL_BARS);
  if (replayAnchorTimeMs !== null) {
    const anchorIdx = findBarIndexAtOrBeforeSnr(bars, replayAnchorTimeMs);
    rawStart = Math.max(0, anchorIdx + 1 - MAX_EVAL_BARS);
  } else if (
    prevCache != null &&
    prevCache.isReplay &&
    prevCache.startIdx >= 0 &&
    prevCache.startIdx < n
  ) {
    rawStart = prevCache.startIdx;
  }
  const anchoredStart = Math.max(rawStart, n - MAX_REPLAY_SPAN_BARS);

  if (
    viewportRange &&
    Number.isFinite(viewportRange.from) &&
    Number.isFinite(viewportRange.to) &&
    n > MAX_EVAL_BARS &&
    viewportRange.from < bars[anchoredStart].time &&
    viewportRange.to < bars[n - 1].time - 24 * 3600_000
  ) {
    let rightIdx = n - 1;
    while (rightIdx > 0 && bars[rightIdx].time > viewportRange.to) {
      rightIdx--;
    }
    const endIdx = Math.min(n - 1, rightIdx + 120);
    const startIdx = Math.max(0, endIdx - MAX_EVAL_BARS + 1);
    return { startIdx, endIdx };
  }

  return { startIdx: anchoredStart, endIdx: n - 1 };
}

function roundToTicker(ticker: string, price: number): number {
  const upper = normalizeVelaTickerKey(ticker);
  if (upper.includes('XAU') || upper.includes('GOLD') || upper.includes('JPY')) {
    return Number(price.toFixed(2));
  }
  if (upper.includes('BTC') || upper.includes('US30') || upper.includes('NAS')) {
    return Number(price.toFixed(1));
  }
  return Number(price.toFixed(5));
}

function computeCausalAtrSeries(bars: readonly OHLCV[], period = 14): number[] {
  const n = bars.length;
  const out = new Array<number>(n).fill(0);
  if (n === 0) return out;
  let trSum = 0;
  let prevAtr = Math.max(1e-6, bars[0].high - bars[0].low);
  out[0] = prevAtr;
  for (let i = 1; i < n; i++) {
    const tr = Math.max(
      bars[i].high - bars[i].low,
      Math.abs(bars[i].high - bars[i - 1].close),
      Math.abs(bars[i].low - bars[i - 1].close)
    );
    if (i < period) {
      trSum += tr;
      prevAtr = (trSum + (bars[0].high - bars[0].low)) / (i + 1);
    } else if (i === period) {
      trSum += tr;
      prevAtr = trSum / period;
    } else {
      prevAtr = (prevAtr * (period - 1) + tr) / period;
    }
    out[i] = Math.max(1e-6, prevAtr);
  }
  return out;
}

function extendCausalAtrSeries(
  prevAtrPrefix: readonly number[],
  bars: readonly OHLCV[],
  startIndex: number,
  period = 14
): number[] {
  const n = bars.length;
  if (startIndex <= period || prevAtrPrefix.length < startIndex) {
    return computeCausalAtrSeries(bars, period);
  }
  const out = new Array<number>(n).fill(0);
  for (let i = 0; i < startIndex; i++) {
    out[i] = prevAtrPrefix[i];
  }
  let prevAtr = out[startIndex - 1];
  for (let i = startIndex; i < n; i++) {
    const tr = Math.max(
      bars[i].high - bars[i].low,
      Math.abs(bars[i].high - bars[i - 1].close),
      Math.abs(bars[i].low - bars[i - 1].close)
    );
    prevAtr = (prevAtr * (period - 1) + tr) / period;
    out[i] = Math.max(1e-6, prevAtr);
  }
  return out;
}

/**
 * Pure zero-lookahead walk-forward evaluator for Multi-Touch SNR/SND, RBS/SBR flips, and SFP sweeps.
 */
export function evaluateVelaSnrSndWalkForward(params: {
  bars: readonly OHLCV[];
  ticker: string;
  timeframe: string;
  isReplay: boolean;
  replayAnchorTimeMs: number | null;
  settings: VelaSnrSndSettings;
  dismissedIds: Set<string>;
  viewportRange?: { from: number; to: number } | null;
  allowOppositeZoneTp?: boolean;
  cache?: VelaSnrWalkForwardCache | null;
}): VelaSnrWalkForwardEvaluation {
  const {
    bars,
    ticker,
    timeframe,
    isReplay,
    replayAnchorTimeMs,
    settings,
    dismissedIds,
    viewportRange,
    cache: prevCache,
  } = params;

  const cleanTicker = normalizeVelaTickerKey(ticker);
  const lastPrice = bars.length > 0 ? bars[bars.length - 1].close : null;
  const pipUnit = getLocalPipUnit(cleanTicker, lastPrice ?? 3000);
  const dollarSpec = getPairDollarSpec(cleanTicker, lastPrice);
  const pipValuePerStdLotUsd = dollarSpec.pipValuePerStdLotUsd;
  const pairProfile = getPairScalpingProfile(cleanTicker, lastPrice ?? undefined);
  const slLimits = resolvePairSlLimits(pairProfile, settings.maxSlPips);
  const scalpingTf = isScalpingTimeframe(timeframe);
  const allowOppositeZoneTp = Boolean(params.allowOppositeZoneTp);

  if (bars.length < 40) {
    const emptyStats = buildStatsByType([]);
    return {
      snapshot: {
        ticker: cleanTicker,
        timeframe,
        isScalpingTf: scalpingTf,
        barCount: bars.length,
        lastBarTimeMs: bars.length > 0 ? bars[bars.length - 1].time : null,
        lastPrice,
        pipValuePerStdLotUsd,
        isReplay,
        replayAnchorTimeMs,
        replayWrMode: settings.replayWrMode,
        activeRegime: 'TRANSITION',
        adx14: 0,
        efficiencyRatio: 0,
        activeZoneCount: 0,
        signals: [],
        dismissedCount: 0,
        stats: emptyStats,
        filteredStats: emptyStats,
        isSimMode: !isReplay && isXauSimTicker(cleanTicker) && loadXauSimState().enabled,
        simEngineMode:
          !isReplay && isXauSimTicker(cleanTicker) ? loadXauSimState().engineMode : undefined,
        updatedAt: Date.now(),
      },
      activeZones: [],
      evaluatedStartTimeMs: bars.length > 0 ? bars[0].time : 0,
      evaluatedEndTimeMs: bars.length > 0 ? bars[bars.length - 1].time : 0,
    };
  }

  const { startIdx, endIdx } = resolveEvalWindow(
    bars,
    isReplay,
    replayAnchorTimeMs,
    viewportRange,
    prevCache
  );
  const winBars = bars.slice(startIdx, endIdx + 1);
  const n = winBars.length;
  const currentCp = n - 2;
  const tfLabel = String(timeframe || '5').toUpperCase().replace(/^(\d+)$/, 'M$1');

  const canResume =
    prevCache != null &&
    n >= 40 &&
    prevCache.n >= 40 &&
    prevCache.cp === prevCache.n - 2 &&
    prevCache.cp >= 15 &&
    startIdx === prevCache.startIdx &&
    endIdx >= prevCache.endIdx &&
    n >= prevCache.n &&
    prevCache.ticker === cleanTicker &&
    prevCache.timeframe === timeframe &&
    prevCache.scalpingTf === scalpingTf &&
    prevCache.pipUnit === pipUnit &&
    prevCache.pipValuePerStdLotUsd === pipValuePerStdLotUsd &&
    prevCache.minSlPips === slLimits.minSlPips &&
    prevCache.requestedMaxSlPips === slLimits.requestedMaxSlPips &&
    prevCache.defaultTarget === settings.defaultTarget &&
    prevCache.regimeFilter === settings.regimeFilter &&
    prevCache.sessionFilter === settings.sessionFilter &&
    prevCache.minTouches === settings.minTouches &&
    prevCache.showBounce === settings.showBounce &&
    prevCache.showFlip === settings.showFlip &&
    prevCache.showSfp === settings.showSfp &&
    prevCache.maxSlPips === settings.maxSlPips &&
    prevCache.autoBreakeven === settings.autoBreakeven &&
    prevCache.splitTp1Enabled === settings.splitTp1Enabled &&
    prevCache.multiSetupEnabled === settings.multiSetupEnabled &&
    prevCache.maxConcurrentSetups === settings.maxConcurrentSetups &&
    prevCache.allowOppositeZoneTp === allowOppositeZoneTp &&
    winBars[0].time === prevCache.startBarTimeMs &&
    winBars[0].close === prevCache.startBarClose &&
    winBars[prevCache.midIdx]?.time === prevCache.midBarTimeMs &&
    winBars[prevCache.midIdx]?.close === prevCache.midBarClose &&
    winBars[prevCache.cp]?.time === prevCache.cpBarTimeMs &&
    winBars[prevCache.cp]?.open === prevCache.cpBarOpen &&
    winBars[prevCache.cp]?.high === prevCache.cpBarHigh &&
    winBars[prevCache.cp]?.low === prevCache.cpBarLow &&
    winBars[prevCache.cp]?.close === prevCache.cpBarClose;

  const atrSeries = canResume
    ? extendCausalAtrSeries(prevCache!.atrPrefix, winBars, prevCache!.cp + 1, 14)
    : computeCausalAtrSeries(winBars, 14);

  // Track active SNR/SND zones incrementally (zero lookahead!)
  const zones: InternalZone[] = canResume
    ? prevCache!.zones.map((z) => ({ ...z }))
    : [];
  let zoneSeq = canResume ? prevCache!.zoneSeq : 0;

  const acceptedSignals: VelaSnrSignal[] = canResume
    ? prevCache!.settledSignals.map((s) => {
        const dis = dismissedIds.has(s.id);
        return s.isDismissed === dis ? s : { ...s, isDismissed: dis };
      })
    : [];
  const useMultiSetup = Boolean(settings.multiSetupEnabled);
  const maxConcurrentCap = useMultiSetup
    ? Math.max(2, Math.min(3, Math.round(settings.maxConcurrentSetups || 2)))
    : 1;
  const MIN_CONCURRENT_ENTRY_GAP_BARS = 3;

  let activeTradeEndIdx = canResume ? prevCache!.cpActiveTradeEndIdx : -1;
  let lastLossBuyIdx = canResume ? prevCache!.cpLastLossBuyIdx : -999;
  let lastLossSellIdx = canResume ? prevCache!.cpLastLossSellIdx : -999;
  let lastLossBuyBeforeTail = lastLossBuyIdx;
  let lastLossSellBeforeTail = lastLossSellIdx;
  let lastAcceptedCand: RawSnrCandidate | null = null;

  const multiActiveSlots: Array<{
    zoneId: string;
    direction: 'BUY' | 'SELL';
    entry: number;
    createdIdx: number;
    untilIdx: number;
  }> = [];
  let lastMultiAcceptedIdx = canResume ? prevCache!.cpLastMultiAcceptedIdx : -999;
  const multiCandById = new Map<string, RawSnrCandidate>();

  // Cache regime classification every 3 M5 bars (1 M15 bar) for speed + causality
  let cachedRegime: MarketRegimeType = canResume ? prevCache!.cachedRegime : 'TRANSITION';
  let cachedAdx14 = canResume ? prevCache!.cachedAdx14 : 0;
  let cachedEr = canResume ? prevCache!.cachedEr : 0;
  let lastRegimeBar = canResume ? prevCache!.lastRegimeBar : -10;

  if (canResume && useMultiSetup && prevCache!.openTailCands.length > 0) {
    for (const tailCand of prevCache!.openTailCands) {
      multiCandById.set(tailCand.id, tailCand);
      const evaluatedTail = evaluateSnrConfirmationLifecycle(
        tailCand,
        bars,
        settings.defaultTarget,
        cleanTicker,
        settings.autoBreakeven,
        dismissedIds.has(tailCand.id),
        pipValuePerStdLotUsd,
        settings.splitTp1Enabled
      );
      acceptedSignals.push(evaluatedTail);
      const cIdx = tailCand.createdBarIndex - startIdx;
      if (evaluatedTail.closedBarIndex !== null) {
        const untilIdx = evaluatedTail.closedBarIndex - startIdx;
        multiActiveSlots.push({
          zoneId: tailCand.zoneId,
          direction: tailCand.direction,
          entry: tailCand.entry,
          createdIdx: cIdx,
          untilIdx,
        });
        if (evaluatedTail.status === 'LOSS') {
          if (tailCand.direction === 'BUY') lastLossBuyIdx = Math.max(lastLossBuyIdx, untilIdx);
          else lastLossSellIdx = Math.max(lastLossSellIdx, untilIdx);
        }
      } else {
        multiActiveSlots.push({
          zoneId: tailCand.zoneId,
          direction: tailCand.direction,
          entry: tailCand.entry,
          createdIdx: cIdx,
          untilIdx: n,
        });
      }
    }
  } else if (canResume && !useMultiSetup && prevCache!.openTailCand !== null) {
    const tailCand = prevCache!.openTailCand;
    lastAcceptedCand = tailCand;
    lastLossBuyBeforeTail = lastLossBuyIdx;
    lastLossSellBeforeTail = lastLossSellIdx;
    const evaluatedTail = evaluateSnrConfirmationLifecycle(
      tailCand,
      bars,
      settings.defaultTarget,
      cleanTicker,
      settings.autoBreakeven,
      dismissedIds.has(tailCand.id),
      pipValuePerStdLotUsd,
      settings.splitTp1Enabled
    );
    acceptedSignals.push(evaluatedTail);
    if (evaluatedTail.closedBarIndex !== null) {
      activeTradeEndIdx = evaluatedTail.closedBarIndex - startIdx;
      if (evaluatedTail.status === 'LOSS') {
        if (tailCand.direction === 'BUY') lastLossBuyIdx = activeTradeEndIdx;
        else lastLossSellIdx = activeTradeEndIdx;
      }
    } else {
      activeTradeEndIdx = n;
    }
  }

  const updateZoneWithPivot = (
    kind: 'SUPPORT' | 'RESISTANCE',
    pivotPrice: number,
    pivotBarIdx: number,
    hasRejectionWick: boolean,
    atr: number
  ) => {
    const clusterTol = Math.max(pipUnit * 10, Math.min(atr * 0.65, pipUnit * 40));
    const halfPad = Math.max(pipUnit * 4, Math.min(atr * 0.24, pipUnit * 18));

    let matched: InternalZone | null = null;
    let bestDist = Infinity;
    for (const z of zones) {
      if (!z.alive || z.kind !== kind) continue;
      const dist = Math.abs(pivotPrice - z.center);
      if (dist <= clusterTol && dist < bestDist) {
        bestDist = dist;
        matched = z;
      }
    }

    if (matched) {
      if (pivotBarIdx - matched.lastTouchBarIndex >= 4) {
        matched.touchCount += 1;
        matched.lastTouchBarIndex = pivotBarIdx;
        if (hasRejectionWick) matched.rejectionCount += 1;
      }
      // Refine bounds conservatively without blowing out zone width
      const nextLow = Math.min(matched.low, pivotPrice - halfPad * 0.6);
      const nextHigh = Math.max(matched.high, pivotPrice + halfPad * 0.6);
      const maxWidth = Math.max(pipUnit * 14, atr * 1.15);
      if (nextHigh - nextLow <= maxWidth) {
        matched.low = nextLow;
        matched.high = nextHigh;
        matched.center = (nextLow + nextHigh) / 2;
      }
      return;
    }

    zoneSeq += 1;
    zones.push({
      id: `z_${zoneSeq}`,
      kind,
      isFlipped: false,
      low: pivotPrice - halfPad,
      high: pivotPrice + halfPad,
      center: pivotPrice,
      touchCount: 1,
      rejectionCount: hasRejectionWick ? 1 : 0,
      createdBarIndex: pivotBarIdx,
      lastTouchBarIndex: pivotBarIdx,
      lastSignalBarIndex: -999,
      breakCloseCount: 0,
      alive: true,
    });

    // Cap live zone pool cleanly so memory/CPU stay O(1)
    if (zones.length > 48) {
      const aliveZones = zones.filter((z) => z.alive);
      if (aliveZones.length > 36) {
        aliveZones.sort((a, b) => a.lastTouchBarIndex - b.lastTouchBarIndex);
        aliveZones[0].alive = false;
      }
      for (let k = zones.length - 1; k >= 0; k--) {
        if (!zones[k].alive) zones.splice(k, 1);
      }
    }
  };

  type CheckpointState = {
    zones: InternalZone[];
    zoneSeq: number;
    settledSignals: VelaSnrSignal[];
    openTailCand: RawSnrCandidate | null;
    openTailCands: RawSnrCandidate[];
    cpActiveTradeEndIdx: number;
    cpLastMultiAcceptedIdx: number;
    cpLastLossBuyIdx: number;
    cpLastLossSellIdx: number;
    cachedRegime: MarketRegimeType;
    cachedAdx14: number;
    cachedEr: number;
    lastRegimeBar: number;
  };
  let checkpointState: CheckpointState | null = null;
  if (canResume && currentCp === prevCache!.cp) {
    checkpointState = {
      zones: prevCache!.zones,
      zoneSeq: prevCache!.zoneSeq,
      settledSignals: prevCache!.settledSignals,
      openTailCand: prevCache!.openTailCand,
      openTailCands: prevCache!.openTailCands,
      cpActiveTradeEndIdx: prevCache!.cpActiveTradeEndIdx,
      cpLastMultiAcceptedIdx: prevCache!.cpLastMultiAcceptedIdx,
      cpLastLossBuyIdx: prevCache!.cpLastLossBuyIdx,
      cpLastLossSellIdx: prevCache!.cpLastLossSellIdx,
      cachedRegime: prevCache!.cachedRegime,
      cachedAdx14: prevCache!.cachedAdx14,
      cachedEr: prevCache!.cachedEr,
      lastRegimeBar: prevCache!.lastRegimeBar,
    };
  }

  const startLoopIdx = canResume ? prevCache!.cp + 1 : 15;
  for (let i = startLoopIdx; i < n; i++) {
    const bar = winBars[i];
    const prev = winBars[i - 1];
    const atr = atrSeries[i];

    // 1. Confirm fractal swing at pivotIdx = i - 2 (strictly causal — bar i already closed!)
    const p = i - CONFIRM_SWING_LAG;
    if (p >= 2) {
      const pb = winBars[p];
      const pSpan = Math.max(1e-6, pb.high - pb.low);
      const pBodyHi = Math.max(pb.open, pb.close);
      const pBodyLo = Math.min(pb.open, pb.close);

      const isSwingHigh =
        pb.high >= winBars[p - 1].high &&
        pb.high >= winBars[p - 2].high &&
        pb.high >= winBars[p + 1].high &&
        pb.high >= winBars[p + 2].high;
      const isSwingLow =
        pb.low <= winBars[p - 1].low &&
        pb.low <= winBars[p - 2].low &&
        pb.low <= winBars[p + 1].low &&
        pb.low <= winBars[p + 2].low;

      if (isSwingHigh) {
        const hasWick = (pb.high - pBodyHi) / pSpan >= 0.30;
        updateZoneWithPivot('RESISTANCE', pb.high, p, hasWick, atr);
      }
      if (isSwingLow) {
        const hasWick = (pBodyLo - pb.low) / pSpan >= 0.30;
        updateZoneWithPivot('SUPPORT', pb.low, p, hasWick, atr);
      }
    }

    // 2. Maintain non-adjacent touches & break/flip states on all alive zones
    const breakBuf = atr * 0.42;
    const touchMargin = atr * 0.22;
    for (const z of zones) {
      if (!z.alive) continue;
      // Expire very stale zones older than 420 bars (~35h on M5) with zero recent touch
      if (i - z.lastTouchBarIndex > 420) {
        z.alive = false;
        continue;
      }

      if (z.kind === 'SUPPORT') {
        if (bar.close < z.low - breakBuf) {
          z.breakCloseCount += 1;
          if (z.breakCloseCount >= 2) {
            if (!z.isFlipped && z.touchCount >= 2) {
              // Flip Support -> Resistance (SBR)
              z.kind = 'RESISTANCE';
              z.isFlipped = true;
              z.breakCloseCount = 0;
              z.lastTouchBarIndex = i;
              z.lastSignalBarIndex = -999;
            } else {
              z.alive = false;
            }
            continue;
          }
        } else {
          z.breakCloseCount = 0;
          if (
            bar.low <= z.high + touchMargin &&
            bar.low >= z.low - touchMargin * 1.6 &&
            bar.close >= z.low - atr * 0.15 &&
            i - z.lastTouchBarIndex >= 4
          ) {
            z.touchCount += 1;
            z.lastTouchBarIndex = i;
            const span = Math.max(1e-6, bar.high - bar.low);
            if ((Math.min(bar.open, bar.close) - bar.low) / span >= 0.30) {
              z.rejectionCount += 1;
            }
          }
        }
      } else {
        if (bar.close > z.high + breakBuf) {
          z.breakCloseCount += 1;
          if (z.breakCloseCount >= 2) {
            if (!z.isFlipped && z.touchCount >= 2) {
              // Flip Resistance -> Support (RBS)
              z.kind = 'SUPPORT';
              z.isFlipped = true;
              z.breakCloseCount = 0;
              z.lastTouchBarIndex = i;
              z.lastSignalBarIndex = -999;
            } else {
              z.alive = false;
            }
            continue;
          }
        } else {
          z.breakCloseCount = 0;
          if (
            bar.high >= z.low - touchMargin &&
            bar.high <= z.high + touchMargin * 1.6 &&
            bar.close <= z.high + atr * 0.15 &&
            i - z.lastTouchBarIndex >= 4
          ) {
            z.touchCount += 1;
            z.lastTouchBarIndex = i;
            const span = Math.max(1e-6, bar.high - bar.low);
            if ((bar.high - Math.max(bar.open, bar.close)) / span >= 0.30) {
              z.rejectionCount += 1;
            }
          }
        }
      }
    }

    // Update causal M15 regime periodically (or on final bar for live HUD display)
    if (i >= 45 && (i - lastRegimeBar >= 3 || i === n - 1)) {
      const m15Candles = resampleM5ToM15RegimeCandles(winBars, i, 70);
      if (m15Candles.length >= 18) {
        const reg = classifyMarketRegime({
          primaryCandles: m15Candles,
          timeframeLabel: '15min',
          requestedStrategy: 'SNR',
        });
        cachedRegime = reg.regime;
        cachedAdx14 = reg.adx14;
        cachedEr = reg.efficiencyRatio;
        lastRegimeBar = i;
      }
    }

    // Skip signal generation on higher non-scalping TFs (still display zones!) or on last unclosed bar
    let blockSignalThisBar = false;
    if (!scalpingTf || i < 45 || i >= n - 1) blockSignalThisBar = true;

    if (useMultiSetup) {
      for (let k = multiActiveSlots.length - 1; k >= 0; k--) {
        if (multiActiveSlots[k].untilIdx < i) {
          multiActiveSlots.splice(k, 1);
        }
      }
      if (!blockSignalThisBar && multiActiveSlots.length >= maxConcurrentCap) {
        blockSignalThisBar = true;
      }
      if (
        !blockSignalThisBar &&
        multiActiveSlots.length > 0 &&
        i - lastMultiAcceptedIdx < MIN_CONCURRENT_ENTRY_GAP_BARS
      ) {
        blockSignalThisBar = true;
      }
    } else {
      // Sequential single-trade lock (independent of SMC!)
      if (!blockSignalThisBar && i <= activeTradeEndIdx) blockSignalThisBar = true;
    }

    // Session filter
    if (!blockSignalThisBar && isBarBlockedBySession(bar.time, cleanTicker, settings.sessionFilter)) {
      blockSignalThisBar = true;
    }

    // Optional sideways-only regime filter
    const isSidewaysRegime = cachedRegime === 'RANGING' || cachedRegime === 'TRANSITION';
    if (!blockSignalThisBar && settings.regimeFilter === 'SIDEWAYS_ONLY' && !isSidewaysRegime) {
      blockSignalThisBar = true;
    }

    const span = Math.max(1e-6, bar.high - bar.low);
    const bodyHi = Math.max(bar.open, bar.close);
    const bodyLo = Math.min(bar.open, bar.close);
    const lowerWickRatio = (bodyLo - bar.low) / span;
    const upperWickRatio = (bar.high - bodyHi) / span;
    const isBullBar = bar.close > bar.open;
    const isBearBar = bar.close < bar.open;
    const isBullEngulf = isBullBar && prev.close < prev.open && bar.close >= prev.open;
    const isBearEngulf = isBearBar && prev.close > prev.open && bar.close <= prev.open;
    const minCandleRange = atr * 0.45;
    if (!blockSignalThisBar && span < minCandleRange) blockSignalThisBar = true;

    // Score candidate zones touched by bar `i`
    let bestCand: { zone: InternalZone; setupType: SnrSetupType; score: number } | null = null;

    if (!blockSignalThisBar) {
      const minMultiPriceSpacing = useMultiSetup
        ? Math.max(
            atr * 0.85,
            pipUnit * Math.min(25, Math.max(12, Math.round(pairProfile.defaultMaxSlPips * 0.3)))
          )
        : 0;
      const candPrice = roundToTicker(cleanTicker, bar.close);

      for (const z of zones) {
      if (!z.alive) continue;
      if (z.touchCount < settings.minTouches) continue;
      if (i - z.createdBarIndex < 6) continue;
      if (i - z.lastSignalBarIndex < ZONE_COOLDOWN_BARS) continue;
      if (useMultiSetup && multiActiveSlots.length > 0) {
        const candDir: 'BUY' | 'SELL' = z.kind === 'SUPPORT' ? 'BUY' : 'SELL';
        const blockedBySlot = multiActiveSlots.some((slot) => {
          if (slot.zoneId === z.id) return true;
          if (slot.direction !== candDir) return false;
          return Math.abs(candPrice - slot.entry) < minMultiPriceSpacing;
        });
        if (blockedBySlot) continue;
      }

      if (z.kind === 'SUPPORT') {
        if (i - lastLossBuyIdx < POST_SL_COOLDOWN_BARS) continue;
        const sweptBelow = bar.low < z.low - pipUnit * 2 && bar.close > z.high - atr * 0.1;
        const touchedZone =
          bar.low <= z.high + touchMargin &&
          bar.low >= z.low - atr * 0.35 &&
          bar.close > z.center;

        let setupType: SnrSetupType | null = null;
        if (
          sweptBelow &&
          lowerWickRatio >= 0.38 &&
          isBullBar &&
          settings.showSfp
        ) {
          setupType = 'SFP';
        } else if (
          z.isFlipped &&
          touchedZone &&
          (lowerWickRatio >= 0.32 || isBullEngulf) &&
          bar.close >= z.high &&
          settings.showFlip
        ) {
          setupType = 'FLIP';
        } else if (
          !z.isFlipped &&
          touchedZone &&
          ((lowerWickRatio >= 0.36 && isBullBar) || (isBullEngulf && bar.close > z.high)) &&
          settings.showBounce
        ) {
          setupType = 'BOUNCE';
        }

        if (setupType) {
          const score =
            z.touchCount * 10 +
            z.rejectionCount * 4 +
            (setupType === 'SFP' ? 12 : setupType === 'FLIP' ? 8 : 5);
          if (!bestCand || score > bestCand.score) {
            bestCand = { zone: z, setupType, score };
          }
        }
      } else {
        if (i - lastLossSellIdx < POST_SL_COOLDOWN_BARS) continue;
        const sweptAbove = bar.high > z.high + pipUnit * 2 && bar.close < z.low + atr * 0.1;
        const touchedZone =
          bar.high >= z.low - touchMargin &&
          bar.high <= z.high + atr * 0.35 &&
          bar.close < z.center;

        let setupType: SnrSetupType | null = null;
        if (
          sweptAbove &&
          upperWickRatio >= 0.38 &&
          isBearBar &&
          settings.showSfp
        ) {
          setupType = 'SFP';
        } else if (
          z.isFlipped &&
          touchedZone &&
          (upperWickRatio >= 0.32 || isBearEngulf) &&
          bar.close <= z.low &&
          settings.showFlip
        ) {
          setupType = 'FLIP';
        } else if (
          !z.isFlipped &&
          touchedZone &&
          ((upperWickRatio >= 0.36 && isBearBar) || (isBearEngulf && bar.close < z.low)) &&
          settings.showBounce
        ) {
          setupType = 'BOUNCE';
        }

        if (setupType) {
          const score =
            z.touchCount * 10 +
            z.rejectionCount * 4 +
            (setupType === 'SFP' ? 12 : setupType === 'FLIP' ? 8 : 5);
          if (!bestCand || score > bestCand.score) {
            bestCand = { zone: z, setupType, score };
          }
        }
      }
    }

    if (bestCand) {
      const { zone, setupType } = bestCand;
      const isBuy = zone.kind === 'SUPPORT';
      const entry = roundToTicker(cleanTicker, bar.close);
      const slBuffer = Math.max(pipUnit * 5, atr * 0.28);
      const rawSl = isBuy
        ? Math.min(zone.low, bar.low) - slBuffer
        : Math.max(zone.high, bar.high) + slBuffer;
      const rawRisk = Math.abs(entry - rawSl);
      const rawSlPips = rawRisk / pipUnit;

      // Disciplined SL envelope: skip setups whose structural SL is too tiny or exceeds pair cap
      const minSlPips = Math.max(12, Math.min(slLimits.minSlPips, slLimits.requestedMaxSlPips * 0.45));
      if (rawSlPips <= slLimits.requestedMaxSlPips) {
        const clampedRisk = rawSlPips < minSlPips ? minSlPips * pipUnit : rawRisk;
        const stopLoss = roundToTicker(cleanTicker, isBuy ? entry - clampedRisk : entry + clampedRisk);

        const tp1 = roundToTicker(cleanTicker, isBuy ? entry + clampedRisk * 1.0 : entry - clampedRisk * 1.0);
        let tp2Dist = clampedRisk * 2.0;
        if (params.allowOppositeZoneTp) {
          // Optional cap inside opposite S/R wall when at least 1.5R away
          let nearestOppDist = Infinity;
          for (const oz of zones) {
            if (!oz.alive || oz.kind === zone.kind || oz.touchCount < 2) continue;
            const dist = isBuy ? oz.low - entry : entry - oz.high;
            if (dist >= clampedRisk * 1.5 && dist < nearestOppDist) {
              nearestOppDist = dist;
            }
          }
          if (Number.isFinite(nearestOppDist) && nearestOppDist < tp2Dist) {
            tp2Dist = nearestOppDist;
          }
        }
        const tp2 = roundToTicker(cleanTicker, isBuy ? entry + tp2Dist : entry - tp2Dist);
        const tpMax = roundToTicker(
          cleanTicker,
          isBuy ? entry + clampedRisk * 3.0 : entry - clampedRisk * 3.0
        );

        const zoneRole: 'SUP' | 'RES' | 'RBS' | 'SBR' = zone.isFlipped
          ? isBuy
            ? 'RBS'
            : 'SBR'
          : isBuy
            ? 'SUP'
            : 'RES';

        const label =
          setupType === 'SFP'
            ? `SFP ${zoneRole} ${zone.touchCount}x`
            : setupType === 'FLIP'
              ? `${zoneRole} Retest ${zone.touchCount}x`
              : `${zoneRole} Bounce ${zone.touchCount}x`;

        const sigId = `snr_${cleanTicker}_${bar.time}_${isBuy ? 'B' : 'S'}_${setupType}`;
        const cand: RawSnrCandidate = {
          id: sigId,
          setupType,
          direction: isBuy ? 'BUY' : 'SELL',
          label,
          zoneRole,
          zoneId: zone.id,
          touchCount: zone.touchCount,
          regime: cachedRegime,
          sourceTfLabel: tfLabel,
          createdBarIndex: startIdx + i,
          createdTimeMs: bar.time,
          entry,
          stopLoss,
          tp1,
          tp2,
          tpMax,
          zoneLow: roundToTicker(cleanTicker, zone.low),
          zoneHigh: roundToTicker(cleanTicker, zone.high),
          zoneStartBarIndex: startIdx + zone.createdBarIndex,
        };

        lastAcceptedCand = cand;
        lastLossBuyBeforeTail = lastLossBuyIdx;
        lastLossSellBeforeTail = lastLossSellIdx;

        const evaluated = evaluateSnrConfirmationLifecycle(
          cand,
          bars,
          settings.defaultTarget,
          cleanTicker,
          settings.autoBreakeven,
          dismissedIds.has(sigId),
          pipValuePerStdLotUsd,
          settings.splitTp1Enabled
        );

        acceptedSignals.push(evaluated);
        zone.lastSignalBarIndex = i;

        if (useMultiSetup) {
          multiCandById.set(cand.id, cand);
          lastMultiAcceptedIdx = i;
          const untilIdx =
            evaluated.closedBarIndex !== null ? evaluated.closedBarIndex - startIdx : n;
          multiActiveSlots.push({
            zoneId: cand.zoneId,
            direction: cand.direction,
            entry: cand.entry,
            createdIdx: i,
            untilIdx,
          });
          if (evaluated.closedBarIndex !== null && evaluated.status === 'LOSS') {
            if (isBuy) lastLossBuyIdx = Math.max(lastLossBuyIdx, untilIdx);
            else lastLossSellIdx = Math.max(lastLossSellIdx, untilIdx);
          }
        } else {
          if (evaluated.closedBarIndex !== null) {
            activeTradeEndIdx = evaluated.closedBarIndex - startIdx;
            if (evaluated.status === 'LOSS') {
              if (isBuy) lastLossBuyIdx = activeTradeEndIdx;
              else lastLossSellIdx = activeTradeEndIdx;
            }
          } else {
            // Still running at the right edge of bars
            activeTradeEndIdx = n;
          }
        }
      }
    }
    }

    if (i === currentCp && checkpointState === null) {
      if (useMultiSetup) {
        const settledAtCp: VelaSnrSignal[] = [];
        const openTailCands: RawSnrCandidate[] = [];
        let cpLossBuy = prevCache && canResume ? prevCache.cpLastLossBuyIdx : -999;
        let cpLossSell = prevCache && canResume ? prevCache.cpLastLossSellIdx : -999;
        for (const sig of acceptedSignals) {
          if (sig.closedBarIndex !== null && sig.closedBarIndex <= startIdx + currentCp) {
            settledAtCp.push(sig);
            if (sig.status === 'LOSS') {
              const relEnd = sig.closedBarIndex - startIdx;
              if (sig.direction === 'BUY') cpLossBuy = Math.max(cpLossBuy, relEnd);
              else cpLossSell = Math.max(cpLossSell, relEnd);
            }
          } else {
            const rawCand = multiCandById.get(sig.id);
            if (rawCand) openTailCands.push(rawCand);
          }
        }
        checkpointState = {
          zones: zones.map((z) => ({ ...z })),
          zoneSeq,
          settledSignals: settledAtCp,
          openTailCand: null,
          openTailCands,
          cpActiveTradeEndIdx: -1,
          cpLastMultiAcceptedIdx: lastMultiAcceptedIdx,
          cpLastLossBuyIdx: cpLossBuy,
          cpLastLossSellIdx: cpLossSell,
          cachedRegime,
          cachedAdx14,
          cachedEr,
          lastRegimeBar,
        };
      } else {
        const lastSig =
          acceptedSignals.length > 0 ? acceptedSignals[acceptedSignals.length - 1] : null;
        const hasOpenOrPostCpTail =
          lastSig !== null &&
          lastAcceptedCand !== null &&
          lastAcceptedCand.id === lastSig.id &&
          (lastSig.closedBarIndex === null || lastSig.closedBarIndex > startIdx + currentCp);
        checkpointState = {
          zones: zones.map((z) => ({ ...z })),
          zoneSeq,
          settledSignals: hasOpenOrPostCpTail
            ? acceptedSignals.slice(0, -1)
            : acceptedSignals.slice(),
          openTailCand: hasOpenOrPostCpTail ? lastAcceptedCand : null,
          openTailCands: [],
          cpActiveTradeEndIdx: hasOpenOrPostCpTail ? -1 : activeTradeEndIdx,
          cpLastMultiAcceptedIdx: -999,
          cpLastLossBuyIdx: hasOpenOrPostCpTail ? lastLossBuyBeforeTail : lastLossBuyIdx,
          cpLastLossSellIdx: hasOpenOrPostCpTail ? lastLossSellBeforeTail : lastLossSellIdx,
          cachedRegime,
          cachedAdx14,
          cachedEr,
          lastRegimeBar,
        };
      }
    }
  }

  // Sort newest first (matches SMC panel ordering)
  const orderedSignals = [...acceptedSignals].sort((a, b) => b.createdTimeMs - a.createdTimeMs);

  // Replay session WR reset option: only count trades created or closed from replay anchor forward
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

  // Build cleanest active zones (nearest above/below current price, multi-touch first)
  const curPrice = lastPrice ?? winBars[n - 1].close;
  const activeZones: VelaSnrZone[] = zones
    .filter((z) => z.alive && z.touchCount >= settings.minTouches)
    .map((z) => {
      const roleLabel: 'SUP' | 'RES' | 'RBS' | 'SBR' = z.isFlipped
        ? z.kind === 'SUPPORT'
          ? 'RBS'
          : 'SBR'
        : z.kind === 'SUPPORT'
          ? 'SUP'
          : 'RES';
      return {
        id: z.id,
        kind: z.kind,
        roleLabel,
        isFlipped: z.isFlipped,
        low: roundToTicker(cleanTicker, z.low),
        high: roundToTicker(cleanTicker, z.high),
        center: roundToTicker(cleanTicker, z.center),
        touchCount: z.touchCount,
        rejectionCount: z.rejectionCount,
        createdBarIndex: startIdx + z.createdBarIndex,
        lastTouchBarIndex: startIdx + z.lastTouchBarIndex,
        breakCloseCount: z.breakCloseCount,
        label: `${roleLabel} · ${z.touchCount}x`,
      };
    })
    .sort((a, b) => {
      const distA = Math.abs(a.center - curPrice);
      const distB = Math.abs(b.center - curPrice);
      return distA - distB;
    })
    .slice(0, 8);

  let nextCache: VelaSnrWalkForwardCache | undefined;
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
      minSlPips: slLimits.minSlPips,
      requestedMaxSlPips: slLimits.requestedMaxSlPips,
      defaultTarget: settings.defaultTarget,
      regimeFilter: settings.regimeFilter,
      sessionFilter: settings.sessionFilter,
      minTouches: settings.minTouches,
      showBounce: settings.showBounce,
      showFlip: settings.showFlip,
      showSfp: settings.showSfp,
      maxSlPips: settings.maxSlPips,
      autoBreakeven: settings.autoBreakeven,
      splitTp1Enabled: settings.splitTp1Enabled,
      multiSetupEnabled: settings.multiSetupEnabled,
      maxConcurrentSetups: settings.maxConcurrentSetups,
      allowOppositeZoneTp,
      atrPrefix: atrSeries.slice(0, currentCp + 1),
      zones: checkpointState.zones,
      zoneSeq: checkpointState.zoneSeq,
      settledSignals: checkpointState.settledSignals,
      openTailCand: checkpointState.openTailCand,
      openTailCands: checkpointState.openTailCands,
      cpActiveTradeEndIdx: checkpointState.cpActiveTradeEndIdx,
      cpLastMultiAcceptedIdx: checkpointState.cpLastMultiAcceptedIdx,
      cpLastLossBuyIdx: checkpointState.cpLastLossBuyIdx,
      cpLastLossSellIdx: checkpointState.cpLastLossSellIdx,
      cachedRegime: checkpointState.cachedRegime,
      cachedAdx14: checkpointState.cachedAdx14,
      cachedEr: checkpointState.cachedEr,
      lastRegimeBar: checkpointState.lastRegimeBar,
    };
  }

  const xauSimState = !isReplay && isXauSimTicker(cleanTicker) ? loadXauSimState() : null;
  const simActive = Boolean(xauSimState?.enabled);
  const simScopedSignals =
    simActive && xauSimState
      ? syncAndScopeXauSnrSignals(
          orderedSignals,
          xauSimState,
          getTimeframeDurationMs(timeframe || '5')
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
      isScalpingTf: scalpingTf,
      barCount: bars.length,
      lastBarTimeMs: bars[bars.length - 1].time,
      lastPrice,
      pipValuePerStdLotUsd,
      isReplay,
      replayAnchorTimeMs,
      replayWrMode: settings.replayWrMode,
      activeRegime: cachedRegime,
      adx14: Number(cachedAdx14.toFixed(1)),
      efficiencyRatio: Number(cachedEr.toFixed(2)),
      activeZoneCount: activeZones.length,
      signals: finalSignals,
      dismissedCount: finalDismissedCount,
      stats: buildStatsByType(finalForWr),
      filteredStats: buildStatsByType(finalNonDismissedForWr),
      isSimMode: simActive,
      simEngineMode: simActive ? xauSimState?.engineMode : undefined,
      updatedAt: Date.now(),
    },
    activeZones,
    evaluatedStartTimeMs: winBars[0].time,
    evaluatedEndTimeMs: winBars[n - 1].time,
    nextCache,
  };
}

export function evaluateAndPublishBackgroundM5SnrSnapshot(params: {
  bars: readonly OHLCV[];
  ticker: string;
  settings: VelaSnrSndSettings;
  dismissedIds: Set<string>;
}): VelaSnrSndSnapshot {
  const evaluation = evaluateVelaSnrSndWalkForward({
    bars: params.bars,
    ticker: params.ticker,
    timeframe: '5',
    isReplay: false,
    replayAnchorTimeMs: null,
    settings: params.settings,
    dismissedIds: params.dismissedIds,
  });
  publishSnrSnapshot(evaluation.snapshot);
  return evaluation.snapshot;
}

export function convertVelaSnrSignalToDrawing(
  chart: Vela,
  signal: VelaSnrSignal,
  settings: VelaSnrSndSettings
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
    console.warn('[VelaSnrSnd] convertVelaSnrSignalToDrawing failed:', err);
    return false;
  }
}

export function buildVelaSnrPrimitives(
  evaluation: VelaSnrWalkForwardEvaluation,
  bars: readonly OHLCV[],
  settings: VelaSnrSndSettings,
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

  if (bars.length === 0) {
    return { boxes, lines, labels, priceLines };
  }

  const lastBarIdx = bars.length - 1;
  const effectiveLot = clampLotSize(settings.lotSize, 0.1);

  // 1. Render subtle multi-touch SNR / SND / RBS / SBR zones (matches SMC monochrome zone restraint)
  if (settings.showSnrZones) {
    for (const z of evaluation.activeZones) {
      const hex = z.kind === 'SUPPORT' ? settings.supportColor : settings.resistanceColor;
      const rightIdx = lastBarIdx + 8;
      const leftIdx = Math.max(0, z.createdBarIndex);
      boxes.push({
        id: `snr_only_zone_${z.id}`,
        paneId: 'price',
        xloc: 'bar_index',
        left: leftIdx,
        right: rightIdx,
        top: z.high,
        bottom: z.low,
        extend: 'none',
        bgColor: hexToRgba(hex, z.isFlipped ? 9 : 6),
        borderColor: hexToRgba(hex, z.isFlipped ? 48 : 38),
        borderWidth: 1,
        borderStyle: z.isFlipped ? 'dashed' : 'solid',
        text: z.label,
        textColor: hexToRgba('#CBD5E1', 78),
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
        id: `snr_only_mid_${z.id}`,
        paneId: 'price',
        xloc: 'bar_index',
        x1: leftIdx,
        y1: z.center,
        x2: rightIdx,
        y2: z.center,
        extend: 'none',
        color: hexToRgba(hex, 46),
        invisible: false,
        width: 1,
        style: 'dashed',
        arrowLeft: false,
        arrowRight: false,
        overlay: true,
      });
    }
  }

  // 2. Render clean SMC-style Position Boxes (no cluttered floating DrawingLabel bubbles!)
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

    let selected: VelaSnrSignal[];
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
      const inVp: VelaSnrSignal[] = [];
      const outVp: VelaSnrSignal[] = [];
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
    const slotBorderPalette = ['#94A3B8', '#CBD5E1', '#64748B'];
    let activePriceLines = 0;

    for (let idx = 0; idx < visibleSignals.length; idx++) {
      const sig = visibleSignals[idx];
      const isClosed = sig.status === 'WIN' || sig.status === 'LOSS' || sig.status === 'BREAKEVEN';
      const isFilled = sig.status === 'RUNNING' || isClosed;

      let baseLeft = Math.max(0, sig.createdBarIndex);
      let baseRight = isClosed
        ? Math.max(sig.closedBarIndex ?? baseLeft + 8, baseLeft + 5)
        : lastBarIdx + 14;

      let staggerSlot = 0;
      for (const prev of occupiedSpans) {
        const overlaps = baseLeft <= prev.right && baseRight >= prev.left;
        if (overlaps && prev.slot >= staggerSlot) {
          staggerSlot = (prev.slot + 1) % 3;
        }
      }

      if (staggerSlot > 0) {
        const shiftLeft = Math.min(staggerSlot * 3, Math.max(0, lastBarIdx - baseLeft));
        baseLeft = Math.min(baseLeft + shiftLeft, lastBarIdx);
        if (!isClosed) {
          baseRight = lastBarIdx + 14 + staggerSlot * 5;
        } else {
          baseRight = Math.max(baseRight, baseLeft + 5);
        }
      }

      occupiedSpans.push({ left: baseLeft, right: baseRight, slot: staggerSlot });

      const tpTop = Math.max(sig.entry, sig.activeTarget);
      const tpBottom = Math.min(sig.entry, sig.activeTarget);
      const slTop = Math.max(sig.entry, sig.stopLoss);
      const slBottom = Math.min(sig.entry, sig.stopLoss);
      const slotAccent = slotBorderPalette[staggerSlot % slotBorderPalette.length];

      const tpBaseBg = hexToRgba(settings.tpColor, settings.tpUnfilledOpacity);
      const slBaseBg = hexToRgba(settings.slColor, settings.slUnfilledOpacity);

      const usdTag =
        settings.showProfitUsd && sig.profitUsdPerLot !== null
          ? ` · ${formatUsdProfit(calcUsdProfitForLot(sig.profitUsdPerLot, effectiveLot))}`
          : '';
      const statusBadge =
        sig.status === 'WIN'
          ? sig.splitOutcomeTag === 'TP1_BE'
            ? `WIN TP1+BE +${sig.pips ?? 0}p (+${sig.rMultiple ?? 0.5}R${usdTag})`
            : sig.splitOutcomeTag === 'TP1_FULL'
              ? `WIN TP1+${sig.targetLabel} +${sig.pips ?? 0}p (+${sig.rMultiple ?? sig.rr}R${usdTag})`
              : `WIN ${sig.targetLabel} +${sig.pips ?? 0}p (+${sig.rMultiple ?? sig.rr}R${usdTag})`
          : sig.status === 'LOSS'
            ? `SL -${sig.slPips}p (-1R${usdTag})`
            : sig.status === 'BREAKEVEN'
              ? sig.splitOutcomeTag === 'TP1_SL'
                ? `BE TP1/SL 0p (0R${usdTag})`
                : `BE 0p (0R${usdTag})`
              : sig.status === 'RUNNING'
                ? sig.splitOutcomeTag === 'TP1_RUN'
                  ? `TP1 OK · RUN 50% · ${sig.zoneRole} · 1:${sig.rr}`
                  : `FILLED · ${sig.zoneRole} · SL ${sig.slPips}p · 1:${sig.rr}`
                : `#${idx + 1} ${sig.label} · SL ${sig.slPips}p · 1:${sig.rr}`;

      // Layer 1A: Base Unfilled TP Box (inline crisp text when non-LOSS)
      boxes.push({
        id: `snr_tp_base_${sig.id}`,
        paneId: 'price',
        xloc: 'bar_index',
        left: baseLeft,
        right: baseRight,
        top: tpTop,
        bottom: tpBottom,
        extend: 'none',
        bgColor: tpBaseBg,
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

      // Layer 1B: Base Unfilled SL Box (inline crisp text when LOSS)
      boxes.push({
        id: `snr_sl_base_${sig.id}`,
        paneId: 'price',
        xloc: 'bar_index',
        left: baseLeft,
        right: baseRight,
        top: slTop,
        bottom: slBottom,
        extend: 'none',
        bgColor: slBaseBg,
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

      // Layer 2: Dynamic "Filled" Progress Shading once Entry triggers (matches SMC detail box)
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
            id: `snr_filled_${sig.id}`,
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

      // Clean horizontal Entry anchor line
      lines.push({
        id: `snr_entry_${sig.id}`,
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
          id: `snr_target_line_${sig.id}`,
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
              id: `snr_pl_tp_${sig.id}`,
              paneId: 'price',
              price: sig.activeTarget,
              color: settings.tpColor,
              lineStyle: 'dotted',
              width: 1,
              title: `${rankTag} ${sig.targetLabel}`,
            },
            {
              id: `snr_pl_entry_${sig.id}`,
              paneId: 'price',
              price: sig.entry,
              color: '#94A3B8',
              lineStyle: 'dotted',
              width: 1,
              title: `${rankTag} Entry`,
            },
            {
              id: `snr_pl_sl_${sig.id}`,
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

const SNR_SND_INPUT_SCHEMA: InputSchema[] = [
  { key: 'defaultTarget', title: 'Default Target', type: 'string', defval: DEFAULT_VELA_SNR_SND_SETTINGS.defaultTarget },
  { key: 'replayWrMode', title: 'Replay WR Mode', type: 'string', defval: DEFAULT_VELA_SNR_SND_SETTINGS.replayWrMode },
  { key: 'regimeFilter', title: 'Regime Filter', type: 'string', defval: DEFAULT_VELA_SNR_SND_SETTINGS.regimeFilter },
  { key: 'sessionFilter', title: 'Session Filter', type: 'string', defval: DEFAULT_VELA_SNR_SND_SETTINGS.sessionFilter },
  { key: 'minTouches', title: 'Min Zone Touches', type: 'int', defval: DEFAULT_VELA_SNR_SND_SETTINGS.minTouches, min: 2, max: 5, step: 1 },
  { key: 'showBounce', title: 'Enable Bounce Setups', type: 'bool', defval: DEFAULT_VELA_SNR_SND_SETTINGS.showBounce },
  { key: 'showFlip', title: 'Enable RBS/SBR Flip', type: 'bool', defval: DEFAULT_VELA_SNR_SND_SETTINGS.showFlip },
  { key: 'showSfp', title: 'Enable SFP Fakeouts', type: 'bool', defval: DEFAULT_VELA_SNR_SND_SETTINGS.showSfp },
  { key: 'maxSlPips', title: 'Max Scalping SL (Pips)', type: 'int', defval: DEFAULT_VELA_SNR_SND_SETTINGS.maxSlPips, min: 40, max: 90, step: 5 },
  { key: 'lotSize', title: 'Lot Size', type: 'float', defval: DEFAULT_VELA_SNR_SND_SETTINGS.lotSize, min: 0.01, max: 100, step: 0.01 },
  { key: 'showProfitUsd', title: 'Show Profit ($)', type: 'bool', defval: DEFAULT_VELA_SNR_SND_SETTINGS.showProfitUsd },
  { key: 'autoBreakeven', title: 'Auto Breakeven at +1.5R', type: 'bool', defval: DEFAULT_VELA_SNR_SND_SETTINGS.autoBreakeven },
  { key: 'splitTp1Enabled', title: 'Split 50/50 TP1 + Runner', type: 'bool', defval: DEFAULT_VELA_SNR_SND_SETTINGS.splitTp1Enabled },
  { key: 'multiSetupEnabled', title: 'Multi-Setup Concurrent Mode', type: 'bool', defval: DEFAULT_VELA_SNR_SND_SETTINGS.multiSetupEnabled },
  { key: 'maxConcurrentSetups', title: 'Max Concurrent Setups', type: 'int', defval: DEFAULT_VELA_SNR_SND_SETTINGS.maxConcurrentSetups, min: 2, max: 3, step: 1 },
  { key: 'showSnrZones', title: 'Show SNR/SND Zones', type: 'bool', defval: DEFAULT_VELA_SNR_SND_SETTINGS.showSnrZones },
  { key: 'showPositionBoxes', title: 'Show Position Boxes', type: 'bool', defval: DEFAULT_VELA_SNR_SND_SETTINGS.showPositionBoxes },
  { key: 'showHistoricalClosedBoxes', title: 'Show Historical Boxes', type: 'bool', defval: DEFAULT_VELA_SNR_SND_SETTINGS.showHistoricalClosedBoxes },
  { key: 'showWrHud', title: 'Show WR HUD', type: 'bool', defval: DEFAULT_VELA_SNR_SND_SETTINGS.showWrHud },
  { key: 'maxVisibleSignals', title: 'Max Visible Signals', type: 'int', defval: DEFAULT_VELA_SNR_SND_SETTINGS.maxVisibleSignals, min: 5, max: 60, step: 1 },
  { key: 'supportColor', title: 'Support / RBS Color', type: 'color', defval: DEFAULT_VELA_SNR_SND_SETTINGS.supportColor },
  { key: 'resistanceColor', title: 'Resistance / SBR Color', type: 'color', defval: DEFAULT_VELA_SNR_SND_SETTINGS.resistanceColor },
  { key: 'tpColor', title: 'TP Area Color', type: 'color', defval: DEFAULT_VELA_SNR_SND_SETTINGS.tpColor },
  { key: 'slColor', title: 'SL Area Color', type: 'color', defval: DEFAULT_VELA_SNR_SND_SETTINGS.slColor },
  { key: 'tpUnfilledOpacity', title: 'TP Pending Opacity', type: 'int', defval: DEFAULT_VELA_SNR_SND_SETTINGS.tpUnfilledOpacity, min: 8, max: 45, step: 1 },
  { key: 'tpFilledOpacity', title: 'TP Filled Opacity', type: 'int', defval: DEFAULT_VELA_SNR_SND_SETTINGS.tpFilledOpacity, min: 30, max: 85, step: 1 },
  { key: 'slUnfilledOpacity', title: 'SL Pending Opacity', type: 'int', defval: DEFAULT_VELA_SNR_SND_SETTINGS.slUnfilledOpacity, min: 8, max: 45, step: 1 },
  { key: 'slFilledOpacity', title: 'SL Filled Opacity', type: 'int', defval: DEFAULT_VELA_SNR_SND_SETTINGS.slFilledOpacity, min: 30, max: 85, step: 1 },
  { key: 'dismissedCsv', title: 'Dismissed Signals', type: 'string', defval: '' },
  { key: 'syncRevision', title: 'Sync Revision', type: 'int', defval: 0 },
];

class TradeVaultSnrSndNativeIndicator implements NativeIndicator {
  private ctx: NativeIndicatorContext | null = null;
  private settings: VelaSnrSndSettings = loadVelaSnrSndSettings();
  private dismissedIds = new Set<string>(loadDismissedVelaSnrSignalIds());
  private replayAnchorTimeMs: number | null = null;
  private lastViewport: { from: number; to: number } | null = null;
  private lastEvaluation: VelaSnrWalkForwardEvaluation | null = null;
  private lastComputedBarCount = 0;
  private lastComputedLastTimeMs = 0;
  private lastComputeWallMs = 0;
  private lastComputeDurationMs = 0;
  private lastEmitWallMs = 0;
  private lastEmittedViewport: { from: number; to: number } | null = null;
  private evalCache: VelaSnrWalkForwardCache | null = null;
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
    this.settings = normalizeVelaSnrSndSettings(initialInputs);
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
      const targetCooldownMs = Math.min(240, Math.max(60, Math.ceil(this.lastComputeDurationMs * 2)));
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
    const next = normalizeVelaSnrSndSettings({ ...this.settings, ...nextInputs });
    this.settings = next;
    if (typeof nextInputs.dismissedCsv === 'string') {
      this.dismissedIds = this.parseDismissed(nextInputs.dismissedCsv);
    }
    const nextDismissedCsv = Array.from(this.dismissedIds).sort().join(',');
    if (this.suspended) return;

    const engineChanged =
      prev.defaultTarget !== next.defaultTarget ||
      prev.replayWrMode !== next.replayWrMode ||
      prev.regimeFilter !== next.regimeFilter ||
      prev.sessionFilter !== next.sessionFilter ||
      prev.minTouches !== next.minTouches ||
      prev.showBounce !== next.showBounce ||
      prev.showFlip !== next.showFlip ||
      prev.showSfp !== next.showSfp ||
      prev.maxSlPips !== next.maxSlPips ||
      prev.autoBreakeven !== next.autoBreakeven ||
      prev.splitTp1Enabled !== next.splitTp1Enabled ||
      prev.multiSetupEnabled !== next.multiSetupEnabled ||
      prev.maxConcurrentSetups !== next.maxConcurrentSetups ||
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

  private emitFromEvaluation(evaluation: VelaSnrWalkForwardEvaluation, bars: readonly OHLCV[]): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const { boxes, lines, labels, priceLines } = buildVelaSnrPrimitives(
      evaluation,
      bars,
      this.settings,
      this.lastViewport
    );
    this.lastEmitWallMs = Date.now();
    this.lastEmittedViewport = this.lastViewport ? { ...this.lastViewport } : null;
    ctx.emit({
      title: 'TradeVault Scalping SNR/SND',
      shortTitle: 'SNR',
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

    const evaluation = evaluateVelaSnrSndWalkForward({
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
    publishSnrSnapshot(evaluation.snapshot);
    this.emitFromEvaluation(evaluation, bars);
  }
}

const TRADEVAULT_SNR_SND_DESCRIPTOR: NativeIndicatorDescriptor = {
  type: VELA_SNR_SND_INDICATOR_TYPE,
  title: 'TradeVault Scalping SNR/SND',
  shortTitle: 'SNR',
  paneHint: 'price',
  overlay: true,
  reactsToViewport: true,
  catalog: true,
  inputsSchema: () => SNR_SND_INPUT_SCHEMA,
  defaultInputs: () => snrSndSettingsToVelaInputs(DEFAULT_VELA_SNR_SND_SETTINGS, [], 0),
  create: () => new TradeVaultSnrSndNativeIndicator(),
};

export function ensureVelaSnrSndIndicatorRegistered(): void {
  if (!getNativeIndicator(VELA_SNR_SND_INDICATOR_TYPE)) {
    registerNativeIndicator(TRADEVAULT_SNR_SND_DESCRIPTOR);
  }
}
