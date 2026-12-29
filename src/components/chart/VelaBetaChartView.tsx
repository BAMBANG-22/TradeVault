/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReplayState, Vela } from '@luxalgo/vela';
import { VelaWorkspace, type VelaWorkspaceOptions } from '@luxalgo/vela/workspace';
import {
  Activity,
  AlertTriangle,
  Bitcoin,
  ChevronDown,
  ChevronUp,
  Clock,
  CloudDownload,
  CloudUpload,
  Database,
  Download,
  GripVertical,
  Layers,
  Loader2,
  LocateFixed,
  Lock,
  Pause,
  Play,
  RotateCcw,
  Scissors,
  Settings2,
  Sigma,
  SkipForward,
  SlidersHorizontal,
  Square,
  Trash2,
  Unlock,
  Upload,
  X,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  isNativeAndroidOrIos,
  NEWS_CYCLE_OFFLINE_MODE_CHANGE_EVENT,
  NEWS_CYCLE_OFFLINE_MODE_STORAGE_KEY,
} from '../../utils/apiConfig';
import {
  collectFreshBridgeSignals,
  extractSyncableVelaDrawings,
  fetchMt5BridgeConfig,
  fetchMt5BridgeStatus,
  loadMt5BridgeAutoSend,
  loadMt5BridgeDrawingSync,
  Mt5BridgeHttpError,
  publishMt5BridgeSignals,
  saveMt5BridgeAutoSend,
  saveMt5BridgeDrawingSync,
  syncMt5BridgeDrawings,
  type Mt5BridgeConfigInfo,
  type Mt5BridgeStatusPayload,
} from '../../utils/mt5BridgeClient';
import { Mt5BridgePanel } from './Mt5BridgePanel';
import { ChartForwardSimPopover } from './ChartForwardSimPopover';
import {
  isBtcSimTicker,
  isXauSimTicker,
  loadBtcSimState,
  loadXauSimState,
  resetBtcSimState,
  resetXauSimState,
  setXauSimEngineMode,
  toggleBtcSimEnabled,
  toggleXauSimEnabled,
  type BtcSimModeState,
  type XauSimEngineMode,
  type XauSimModeState,
} from '../../utils/forwardSimWindows';
import {
  loadStoredTradingConfluenceMode,
  MT5_PRICE_OFFSET_CHANGE_EVENT,
  MT5_PRICE_OFFSET_STORAGE_KEY,
  SIGNAL_STRATEGY_MODE_CHANGE_EVENT,
  SIGNAL_STRATEGY_MODE_STORAGE_KEY,
  TRADING_CONFLUENCE_MODE_CHANGE_EVENT,
  TRADING_CONFLUENCE_MODE_STORAGE_KEY,
} from '../../utils/confluenceEngine';
import { loadStoredMt5PriceOffset } from '../../utils/snrRegimeEngine';
import {
  TWELVE_DATA_API_KEY_STORAGE_KEY,
  TWELVE_DATA_KEY_CHANGE_EVENT,
} from '../../utils/marketChartHelpers';
import {
  clearVelaHistory,
  getVelaHistorySummary,
  readVelaHistoryBars,
  VELA_HISTORY_UPDATED_EVENT,
  type VelaHistorySummary,
} from '../../utils/velaCandleHistoryDb';
import {
  hydrateFromSharedArchiveIfNewer,
  requestSharedArchiveRefresh,
} from '../../utils/velaSharedMarketArchive';
import {
  exportVelaDeviceMirror,
  importVelaDeviceMirrorFile,
} from '../../utils/velaDeviceSnapshot';
import {
  DEFAULT_VELA_SESSION_SETTINGS,
  ensureVelaSessionsIndicatorRegistered,
  normalizeSessionSettings,
  settingsToVelaInputs,
  VELA_SESSIONS_INDICATOR_TYPE,
  type VelaSessionSettings,
} from '../../utils/velaSessionIndicator';
import {
  convertVelaSignalToInteractiveDrawing,
  DEFAULT_VELA_SMC_SNR_SETTINGS,
  ensureVelaSmcSnrIndicatorRegistered,
  evaluateAndPublishBackgroundM5Snapshot,
  getLatestM5VelaSnapshot,
  getLatestVelaSmcSnrSnapshot,
  loadDismissedVelaSignalIds,
  loadVelaSmcSnrEnabled,
  loadVelaSmcSnrSettings,
  normalizeVelaSmcSnrSettings,
  normalizeVelaTickerKey,
  saveDismissedVelaSignalIds,
  saveVelaSmcSnrEnabled,
  saveVelaSmcSnrSettings,
  smcSnrSettingsToVelaInputs,
  subscribeM5VelaSnapshot,
  subscribeVelaSmcSnrSnapshot,
  VELA_SMC_SNR_INDICATOR_TYPE,
  type VelaSmcSnrSettings,
  type VelaSmcSnrSnapshot,
  type VelaTrackedSignal,
} from '../../utils/velaSmcSnrIndicator';
import {
  mapTradeVaultIntervalToVela,
  mapTradeVaultSymbolToVela,
  syncSixMonthHistoryForVela,
  TradeVaultVelaProvider,
  type SixMonthSyncProgress,
  type VelaFeedPreference,
  type VelaFeedStatus,
} from '../../utils/velaTradeVaultProvider';
import {
  convertVelaSnrSignalToDrawing,
  DEFAULT_VELA_SNR_SND_SETTINGS,
  ensureVelaSnrSndIndicatorRegistered,
  evaluateAndPublishBackgroundM5SnrSnapshot,
  getLatestM5VelaSnrSnapshot,
  getLatestVelaSnrSndSnapshot,
  loadDismissedVelaSnrSignalIds,
  loadVelaSnrSndEnabled,
  loadVelaSnrSndSettings,
  normalizeVelaSnrSndSettings,
  saveDismissedVelaSnrSignalIds,
  saveVelaSnrSndEnabled,
  saveVelaSnrSndSettings,
  snrSndSettingsToVelaInputs,
  subscribeM5VelaSnrSnapshot,
  subscribeVelaSnrSndSnapshot,
  VELA_SNR_SND_INDICATOR_TYPE,
  type VelaSnrSignal,
  type VelaSnrSndSettings,
  type VelaSnrSndSnapshot,
} from '../../utils/velaSnrSndIndicator';
import {
  convertVelaCryptoSignalToDrawing,
  DEFAULT_CRYPTO_EXEC_TIMEFRAME,
  DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS,
  ensureVelaCryptoVwapFibIndicatorRegistered,
  evaluateAndPublishBackgroundCryptoSnapshot,
  getLatestBgVelaCryptoSnapshot,
  getLatestVelaCryptoVwapFibSnapshot,
  isCryptoExecTimeframe,
  loadDismissedVelaCryptoSignalIds,
  loadVelaCryptoVwapFibEnabled,
  loadVelaCryptoVwapFibSettings,
  normalizeVelaCryptoVwapFibSettings,
  saveDismissedVelaCryptoSignalIds,
  saveVelaCryptoVwapFibEnabled,
  saveVelaCryptoVwapFibSettings,
  cryptoVwapFibSettingsToVelaInputs,
  subscribeBgVelaCryptoVwapFibSnapshot,
  subscribeVelaCryptoVwapFibSnapshot,
  VELA_CRYPTO_VWAP_FIB_INDICATOR_TYPE,
  type VelaCryptoSignal,
  type VelaCryptoVwapFibSettings,
  type VelaCryptoVwapFibSnapshot,
} from '../../utils/velaCryptoVwapFibIndicator';
import {
  convertVelaMicroStepSignalToDrawing,
  ensureVelaMicroStepIndicatorRegistered,
  evaluateAndPublishBackgroundM5MicroStepSnapshot,
  getDefaultMicroStepSettingsForProfile,
  getLatestM5VelaMicroStepSnapshot,
  getLatestVelaMicroStepSnapshot,
  isMicroStepTimeframe,
  loadDismissedVelaMicroStepSignalIds,
  loadVelaMicroStepEnabled,
  loadVelaMicroStepProfiles,
  loadVelaMicroStepSettings,
  microStepSettingsToVelaInputs,
  normalizeVelaMicroStepSettings,
  saveDismissedVelaMicroStepSignalIds,
  saveVelaMicroStepEnabled,
  saveVelaMicroStepProfiles,
  saveVelaMicroStepSettings,
  subscribeM5VelaMicroStepSnapshot,
  subscribeVelaMicroStepSnapshot,
  VELA_MICRO_STEP_INDICATOR_TYPE,
  type MicroStepEngineProfile,
  type VelaMicroStepProfileMap,
  type VelaMicroStepSettings,
  type VelaMicroStepSignal,
  type VelaMicroStepSnapshot,
} from '../../utils/velaMicroStepIndicator';
import {
  clampInitialCapitalUsd,
  clampRiskPercent,
  loadVelaCapitalConfig,
  saveVelaCapitalConfig,
  type VelaCapitalConfig,
} from '../../utils/velaCapitalSimulation';
import {
  loadCombinedHudEnabled,
  saveCombinedHudEnabled,
  VelaCombinedProfitHud,
} from './VelaCombinedProfitHud';
import { VelaCryptoVwapFibSettingsPopover } from './VelaCryptoVwapFibSettingsPopover';
import { VelaCryptoWinRateHud } from './VelaCryptoWinRateHud';
import { VelaMicroStepSettingsPopover } from './VelaMicroStepSettingsPopover';
import { VelaMicroStepWinRateHud } from './VelaMicroStepWinRateHud';
import { VelaSessionSettingsPopover } from './VelaSessionSettingsPopover';
import { VelaSmcSnrSettingsPopover } from './VelaSmcSnrSettingsPopover';
import { VelaSnrSndSettingsPopover } from './VelaSnrSndSettingsPopover';
import { VelaSnrWinRateHud } from './VelaSnrWinRateHud';
import { VelaWinRateHud } from './VelaWinRateHud';

const VELA_BACKEND_STORAGE_KEY = 'tradevault_vela_beta_backend_v1';
const VELA_FEED_STORAGE_KEY = 'tradevault_vela_beta_feed_v1';
const VELA_SESSIONS_STORAGE_KEY = 'tradevault_vela_beta_sessions_v1';
const VELA_SESSIONS_CONFIG_STORAGE_KEY = 'tradevault_vela_beta_sessions_config_v1';
const VELA_WORKSPACE_PERSIST_KEY = 'tradevault_vela_beta_workspace_v1';
const VELA_HUD_DOCK_POS_STORAGE_KEY = 'tradevault_vela_hud_dock_pos_v1';
const VELA_HUD_DOCK_MIGRATION_KEY = 'tradevault_vela_hud_dock_v1';
const HUD_DOCK_EDGE_PADDING_PX = 6;
const HUD_DOCK_DRAG_THRESHOLD_PX = 6;

interface HudDockPosition {
  x: number;
  y: number;
}

type VelaNativeBackend = NonNullable<VelaWorkspaceOptions['nativeBackend']>;
type QuickLayoutId = '1' | '2h' | '4';

const REPLAY_SPEEDS: ReadonlyArray<{ label: string; ms: number }> = [
  { label: '0.5x', ms: 1600 },
  { label: '1x', ms: 900 },
  { label: '2x', ms: 450 },
  { label: '4x', ms: 220 },
  { label: '8x', ms: 110 },
  { label: '16x', ms: 55 },
  { label: '32x', ms: 25 },
];

const INITIAL_REPLAY_STATE: ReplayState = {
  active: false,
  playing: false,
  cursorTime: null,
  remaining: 0,
  nextTime: null,
  intervalMs: 900,
};

const MIN_FOLLOW_BARS = 16;
const MAX_FOLLOW_BARS = 260;
const DEFAULT_FOLLOW_BARS = 70;

function clampFollowBars(bars: number): number {
  if (!Number.isFinite(bars)) return DEFAULT_FOLLOW_BARS;
  return Math.max(MIN_FOLLOW_BARS, Math.min(MAX_FOLLOW_BARS, Math.round(bars)));
}

function resolveVelaTimeframeMs(rawTf?: string): number {
  const tf = String(rawTf || '5').trim().toUpperCase();
  if (tf === '1' || tf === '1M' || tf === '1MIN') return 60_000;
  if (tf === '3' || tf === '3M' || tf === '3MIN') return 3 * 60_000;
  if (tf === '5' || tf === '5M' || tf === '5MIN') return 5 * 60_000;
  if (tf === '15' || tf === '15M' || tf === '15MIN') return 15 * 60_000;
  if (tf === '30' || tf === '30M' || tf === '30MIN') return 30 * 60_000;
  if (tf === '45' || tf === '45M' || tf === '45MIN') return 45 * 60_000;
  if (tf === '60' || tf === '1H' || tf === '60M') return 60 * 60_000;
  if (tf === '120' || tf === '2H') return 2 * 60 * 60_000;
  if (tf === '240' || tf === '4H') return 4 * 60 * 60_000;
  if (tf === '1D' || tf === 'D') return 24 * 60 * 60_000;
  if (tf === '1W' || tf === 'W') return 7 * 24 * 60 * 60_000;
  if (tf === '1MO' || tf === 'MO') return 30 * 24 * 60 * 60_000;
  const parsedMin = Number(tf);
  if (Number.isFinite(parsedMin) && parsedMin > 0) return parsedMin * 60_000;
  return 5 * 60_000;
}

export interface VelaBetaChartViewProps {
  symbol: string;
  interval: string;
  isDark: boolean;
  isEn: boolean;
  isImmersive?: boolean;
  headerHidden?: boolean;
  onToggleHeaderHidden?: () => void;
  onReplayActiveChange?: (active: boolean) => void;
  onSwitchToLive: () => void;
}

function loadInitialBackend(): VelaNativeBackend {
  const defaultBackend: VelaNativeBackend = isNativeAndroidOrIos() ? 'canvas2d' : 'auto';
  if (typeof window === 'undefined') return defaultBackend;
  try {
    const raw = window.localStorage.getItem(VELA_BACKEND_STORAGE_KEY);
    if (raw === 'canvas2d' || raw === 'webgl2' || raw === 'auto') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return defaultBackend;
}

function saveBackend(backend: VelaNativeBackend): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VELA_BACKEND_STORAGE_KEY, backend);
  } catch {
    // ignore storage errors
  }
}

function loadSavedHudDockPos(): HudDockPosition | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(VELA_HUD_DOCK_POS_STORAGE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<HudDockPosition>;
    if (
      typeof p?.x === 'number' &&
      Number.isFinite(p.x) &&
      typeof p?.y === 'number' &&
      Number.isFinite(p.y)
    ) {
      return { x: Math.round(p.x), y: Math.round(p.y) };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function saveHudDockPos(pos: HudDockPosition | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (pos === null) window.localStorage.removeItem(VELA_HUD_DOCK_POS_STORAGE_KEY);
    else window.localStorage.setItem(VELA_HUD_DOCK_POS_STORAGE_KEY, JSON.stringify(pos));
  } catch {
    // ignore storage errors
  }
}

function loadInitialFeedPreference(): VelaFeedPreference {
  if (typeof window === 'undefined') return 'twelvedata';
  try {
    const raw = window.localStorage.getItem(VELA_FEED_STORAGE_KEY);
    if (raw === 'twelvedata' || raw === 'binance') {
      return raw;
    }
  } catch {
    // ignore storage errors
  }
  return 'twelvedata';
}

function saveFeedPreference(feed: VelaFeedPreference): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VELA_FEED_STORAGE_KEY, feed);
  } catch {
    // ignore storage errors
  }
}

function loadInitialSessionsEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(VELA_SESSIONS_STORAGE_KEY);
    if (raw === 'false') return false;
    if (raw === 'true') return true;
  } catch {
    // ignore storage errors
  }
  return true;
}

function saveSessionsEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VELA_SESSIONS_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

function loadInitialSessionSettings(): VelaSessionSettings {
  if (typeof window === 'undefined') return DEFAULT_VELA_SESSION_SETTINGS;
  try {
    const raw = window.localStorage.getItem(VELA_SESSIONS_CONFIG_STORAGE_KEY);
    if (!raw) return DEFAULT_VELA_SESSION_SETTINGS;
    return normalizeSessionSettings(JSON.parse(raw));
  } catch {
    return DEFAULT_VELA_SESSION_SETTINGS;
  }
}

function saveSessionSettings(settings: VelaSessionSettings): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VELA_SESSIONS_CONFIG_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

function syncSmcSnrIndicatorOnChart(
  chart: Vela,
  enabled: boolean,
  settings: VelaSmcSnrSettings,
  dismissedIds: string[],
  syncRevision: number
): void {
  try {
    const existing = chart
      .indicators()
      .filter((h) => h.nativeType === VELA_SMC_SNR_INDICATOR_TYPE);
    const inputMap = smcSnrSettingsToVelaInputs(settings, dismissedIds, syncRevision);

    if (enabled) {
      if (existing.length === 0) {
        chart.addNativeIndicator(VELA_SMC_SNR_INDICATOR_TYPE, { inputs: inputMap });
      } else {
        for (const handle of existing) {
          if (!handle.visible) {
            handle.setVisible(true);
          }
          handle.setInputs(inputMap);
        }
      }
    } else {
      for (const handle of existing) {
        handle.remove();
      }
    }
  } catch (err) {
    console.warn('[VelaReplay] syncSmcSnrIndicatorOnChart error:', err);
  }
}

function syncSessionIndicatorOnChart(
  chart: Vela,
  enabled: boolean,
  settings: VelaSessionSettings
): void {
  try {
    const existing = chart
      .indicators()
      .filter((h) => h.nativeType === VELA_SESSIONS_INDICATOR_TYPE);
    const inputMap = settingsToVelaInputs(settings);

    if (enabled) {
      if (existing.length === 0) {
        chart.addNativeIndicator(VELA_SESSIONS_INDICATOR_TYPE, { inputs: inputMap });
      } else {
        for (const handle of existing) {
          if (!handle.visible) {
            handle.setVisible(true);
          }
          handle.setInputs(inputMap);
        }
      }
    } else {
      for (const handle of existing) {
        handle.remove();
      }
    }
  } catch (err) {
    console.warn('[VelaReplay] syncSessionIndicatorOnChart error:', err);
  }
}

function syncSnrSndIndicatorOnChart(
  chart: Vela,
  enabled: boolean,
  settings: VelaSnrSndSettings,
  dismissedIds: string[],
  syncRevision: number
): void {
  try {
    const existing = chart
      .indicators()
      .filter((h) => h.nativeType === VELA_SNR_SND_INDICATOR_TYPE);
    const inputMap = snrSndSettingsToVelaInputs(settings, dismissedIds, syncRevision);

    if (enabled) {
      if (existing.length === 0) {
        chart.addNativeIndicator(VELA_SNR_SND_INDICATOR_TYPE, { inputs: inputMap });
      } else {
        for (const handle of existing) {
          if (!handle.visible) {
            handle.setVisible(true);
          }
          handle.setInputs(inputMap);
        }
      }
    } else {
      for (const handle of existing) {
        handle.remove();
      }
    }
  } catch (err) {
    console.warn('[VelaReplay] syncSnrSndIndicatorOnChart error:', err);
  }
}

function syncCryptoVwapFibIndicatorOnChart(
  chart: Vela,
  enabled: boolean,
  settings: VelaCryptoVwapFibSettings,
  dismissedIds: string[],
  syncRevision: number
): void {
  try {
    const existing = chart
      .indicators()
      .filter((h) => h.nativeType === VELA_CRYPTO_VWAP_FIB_INDICATOR_TYPE);
    const inputMap = cryptoVwapFibSettingsToVelaInputs(settings, dismissedIds, syncRevision);

    if (enabled) {
      if (existing.length === 0) {
        chart.addNativeIndicator(VELA_CRYPTO_VWAP_FIB_INDICATOR_TYPE, { inputs: inputMap });
      } else {
        for (const handle of existing) {
          if (!handle.visible) {
            handle.setVisible(true);
          }
          handle.setInputs(inputMap);
        }
      }
    } else {
      for (const handle of existing) {
        handle.remove();
      }
    }
  } catch (err) {
    console.warn('[VelaReplay] syncCryptoVwapFibIndicatorOnChart error:', err);
  }
}

function syncMicroStepIndicatorOnChart(
  chart: Vela,
  enabled: boolean,
  settings: VelaMicroStepSettings,
  dismissedIds: string[],
  syncRevision: number
): void {
  try {
    const existing = chart
      .indicators()
      .filter((h) => h.nativeType === VELA_MICRO_STEP_INDICATOR_TYPE);
    const inputMap = microStepSettingsToVelaInputs(settings, dismissedIds, syncRevision);

    if (enabled) {
      if (existing.length === 0) {
        chart.addNativeIndicator(VELA_MICRO_STEP_INDICATOR_TYPE, { inputs: inputMap });
      } else {
        for (const handle of existing) {
          if (!handle.visible) {
            handle.setVisible(true);
          }
          handle.setInputs(inputMap);
        }
      }
    } else {
      for (const handle of existing) {
        handle.remove();
      }
    }
  } catch (err) {
    console.warn('[VelaReplay] syncMicroStepIndicatorOnChart error:', err);
  }
}

function formatReplayCursorWib(epochMs: number | null, isEn: boolean): string {
  if (epochMs === null || !Number.isFinite(epochMs)) return '—';
  try {
    return (
      new Date(epochMs).toLocaleString(isEn ? 'en-US' : 'id-ID', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: 'Asia/Jakarta',
      }) + ' WIB'
    );
  } catch {
    return new Date(epochMs).toISOString().slice(0, 16).replace('T', ' ');
  }
}

const VelaBetaChartView: React.FC<VelaBetaChartViewProps> = ({
  symbol,
  interval,
  isDark,
  isEn,
  isImmersive = false,
  headerHidden = false,
  onToggleHeaderHidden,
  onReplayActiveChange,
  onSwitchToLive,
}) => {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const workspaceRef = useRef<VelaWorkspace | null>(null);
  const providerRef = useRef<TradeVaultVelaProvider | null>(null);

  const [backend, setBackend] = useState<VelaNativeBackend>(() => loadInitialBackend());
  const [feedPreference, setFeedPreference] = useState<VelaFeedPreference>(() =>
    loadInitialFeedPreference()
  );
  const [sessionsEnabled, setSessionsEnabled] = useState<boolean>(() =>
    loadInitialSessionsEnabled()
  );
  const [sessionSettings, setSessionSettings] = useState<VelaSessionSettings>(() =>
    loadInitialSessionSettings()
  );
  const [sessionSettingsOpen, setSessionSettingsOpen] = useState<boolean>(false);
  const [workspaceOptionsOpen, setWorkspaceOptionsOpen] = useState<boolean>(false);

  // SMC / SNR + Position Boxes + Win Rate state
  const [smcSnrEnabled, setSmcSnrEnabled] = useState<boolean>(() => loadVelaSmcSnrEnabled());
  const [smcSnrSettings, setSmcSnrSettings] = useState<VelaSmcSnrSettings>(() =>
    loadVelaSmcSnrSettings()
  );
  const [dismissedSignalIds, setDismissedSignalIds] = useState<string[]>(() =>
    loadDismissedVelaSignalIds()
  );
  const initialVelaSymbol = useMemo(() => mapTradeVaultSymbolToVela(symbol), [symbol]);
  const initialVelaTimeframe = useMemo(() => mapTradeVaultIntervalToVela(interval), [interval]);
  const initialCleanTicker = useMemo(
    () => normalizeVelaTickerKey(initialVelaSymbol),
    [initialVelaSymbol]
  );
  const [chartTicker, setChartTicker] = useState<string>(initialCleanTicker);
  const activeTickerRef = useRef<string>(initialCleanTicker);
  const prevPropSymbolRef = useRef<string>(initialVelaSymbol);
  const prevPropIntervalRef = useRef<string>(initialVelaTimeframe);

  const [smcSnrSettingsOpen, setSmcSnrSettingsOpen] = useState<boolean>(false);
  const [smcSnrSnapshot, setSmcSnrSnapshot] = useState<VelaSmcSnrSnapshot | null>(() =>
    getLatestVelaSmcSnrSnapshot(initialCleanTicker)
  );
  const [m5Snapshot, setM5Snapshot] = useState<VelaSmcSnrSnapshot | null>(() =>
    getLatestM5VelaSnapshot(initialCleanTicker)
  );
  const smcSnrRevisionRef = useRef<number>(0);

  const smcSnrEnabledRef = useRef<boolean>(smcSnrEnabled);
  smcSnrEnabledRef.current = smcSnrEnabled;
  const smcSnrSettingsRef = useRef<VelaSmcSnrSettings>(smcSnrSettings);
  smcSnrSettingsRef.current = smcSnrSettings;
  const dismissedSignalIdsRef = useRef<string[]>(dismissedSignalIds);
  dismissedSignalIdsRef.current = dismissedSignalIds;

  // Standalone SNR / SND indicator state (100% isolated from SMC)
  const [snrSndEnabled, setSnrSndEnabled] = useState<boolean>(() => loadVelaSnrSndEnabled());
  const [snrSndSettings, setSnrSndSettings] = useState<VelaSnrSndSettings>(() =>
    loadVelaSnrSndSettings()
  );
  const [snrDismissedIds, setSnrDismissedIds] = useState<string[]>(() =>
    loadDismissedVelaSnrSignalIds()
  );
  const [snrSndSettingsOpen, setSnrSndSettingsOpen] = useState<boolean>(false);
  const [snrSndSnapshot, setSnrSndSnapshot] = useState<VelaSnrSndSnapshot | null>(() =>
    getLatestVelaSnrSndSnapshot(initialCleanTicker)
  );
  const [snrM5Snapshot, setSnrM5Snapshot] = useState<VelaSnrSndSnapshot | null>(() =>
    getLatestM5VelaSnrSnapshot(initialCleanTicker)
  );
  const snrSndRevisionRef = useRef<number>(0);
  const snrSndEnabledRef = useRef<boolean>(snrSndEnabled);
  snrSndEnabledRef.current = snrSndEnabled;
  const snrSndSettingsRef = useRef<VelaSnrSndSettings>(snrSndSettings);
  snrSndSettingsRef.current = snrSndSettings;
  const snrDismissedIdsRef = useRef<string[]>(snrDismissedIds);
  snrDismissedIdsRef.current = snrDismissedIds;

  // Standalone Micro-Step Scalper indicator state (100% isolated from SMC, SNR & Crypto)
  const [microStepEnabled, setMicroStepEnabled] = useState<boolean>(() =>
    loadVelaMicroStepEnabled()
  );
  const [microStepProfiles, setMicroStepProfiles] = useState<VelaMicroStepProfileMap>(() =>
    loadVelaMicroStepProfiles()
  );
  const [microStepSettings, setMicroStepSettings] = useState<VelaMicroStepSettings>(() =>
    loadVelaMicroStepSettings()
  );
  const [microStepDismissedIds, setMicroStepDismissedIds] = useState<string[]>(() =>
    loadDismissedVelaMicroStepSignalIds()
  );
  const [microStepSettingsOpen, setMicroStepSettingsOpen] = useState<boolean>(false);
  const [microStepSnapshot, setMicroStepSnapshot] = useState<VelaMicroStepSnapshot | null>(() =>
    getLatestVelaMicroStepSnapshot(initialCleanTicker)
  );
  const [microStepM5Snapshot, setMicroStepM5Snapshot] = useState<VelaMicroStepSnapshot | null>(() =>
    getLatestM5VelaMicroStepSnapshot(initialCleanTicker)
  );
  const microStepRevisionRef = useRef<number>(0);
  const microStepEnabledRef = useRef<boolean>(microStepEnabled);
  microStepEnabledRef.current = microStepEnabled;
  const microStepProfilesRef = useRef<VelaMicroStepProfileMap>(microStepProfiles);
  microStepProfilesRef.current = microStepProfiles;
  const microStepSettingsRef = useRef<VelaMicroStepSettings>(microStepSettings);
  microStepSettingsRef.current = microStepSettings;
  const microStepDismissedIdsRef = useRef<string[]>(microStepDismissedIds);
  microStepDismissedIdsRef.current = microStepDismissedIds;

  // Standalone Crypto VWAP-Fib indicator state (100% isolated from Gold/Forex SMC & SNR)
  const [cryptoVwapFibEnabled, setCryptoVwapFibEnabled] = useState<boolean>(() =>
    loadVelaCryptoVwapFibEnabled()
  );
  const [cryptoVwapFibSettings, setCryptoVwapFibSettings] = useState<VelaCryptoVwapFibSettings>(
    () => loadVelaCryptoVwapFibSettings()
  );
  const [cryptoDismissedIds, setCryptoDismissedIds] = useState<string[]>(() =>
    loadDismissedVelaCryptoSignalIds()
  );
  const [cryptoVwapFibSettingsOpen, setCryptoVwapFibSettingsOpen] = useState<boolean>(false);
  const [cryptoSnapshot, setCryptoSnapshot] = useState<VelaCryptoVwapFibSnapshot | null>(() =>
    getLatestVelaCryptoVwapFibSnapshot(initialCleanTicker)
  );
  const [cryptoBgSnapshot, setCryptoBgSnapshot] = useState<VelaCryptoVwapFibSnapshot | null>(() =>
    getLatestBgVelaCryptoSnapshot(initialCleanTicker)
  );
  const cryptoRevisionRef = useRef<number>(0);
  const cryptoEnabledRef = useRef<boolean>(cryptoVwapFibEnabled);
  cryptoEnabledRef.current = cryptoVwapFibEnabled;
  const cryptoSettingsRef = useRef<VelaCryptoVwapFibSettings>(cryptoVwapFibSettings);
  cryptoSettingsRef.current = cryptoVwapFibSettings;
  const cryptoDismissedIdsRef = useRef<string[]>(cryptoDismissedIds);
  cryptoDismissedIdsRef.current = cryptoDismissedIds;

  // MT5 Signal Bridge (Option 2: App Master -> Server Queue -> MT5 Executor)
  // Token lives strictly in React memory; browser continuity across reloads uses an HttpOnly signed cookie.
  const [mt5BridgeToken, setMt5BridgeToken] = useState<string>('');
  const [mt5BridgeConnected, setMt5BridgeConnected] = useState<boolean>(false);
  const [mt5BridgeConfig, setMt5BridgeConfig] = useState<Mt5BridgeConfigInfo | null>(null);
  const [mt5BridgeConfigLoading, setMt5BridgeConfigLoading] = useState<boolean>(true);
  const [mt5BridgePanelOpen, setMt5BridgePanelOpen] = useState<boolean>(false);
  const [btcSimPanelOpen, setBtcSimPanelOpen] = useState<boolean>(false);
  const [btcSimState, setBtcSimState] = useState<BtcSimModeState>(() => loadBtcSimState());
  const btcSimStateRef = useRef<BtcSimModeState>(btcSimState);
  btcSimStateRef.current = btcSimState;

  const [xauSimPanelOpen, setXauSimPanelOpen] = useState<boolean>(false);
  const [xauSimState, setXauSimState] = useState<XauSimModeState>(() => loadXauSimState());
  const xauSimStateRef = useRef<XauSimModeState>(xauSimState);
  xauSimStateRef.current = xauSimState;
  const [mt5BridgeAutoSend, setMt5BridgeAutoSend] = useState<boolean>(() =>
    loadMt5BridgeAutoSend()
  );
  const [mt5BridgeDrawingSync, setMt5BridgeDrawingSync] = useState<boolean>(() =>
    loadMt5BridgeDrawingSync()
  );
  const [mt5BridgeStatus, setMt5BridgeStatus] = useState<Mt5BridgeStatusPayload | null>(null);
  const [mt5BridgeError, setMt5BridgeError] = useState<string | null>(null);
  const mt5BridgeSentIdsRef = useRef<Set<string>>(new Set());
  const mt5DrawingSyncEnabledRef = useRef<boolean>(mt5BridgeDrawingSync);
  mt5DrawingSyncEnabledRef.current = mt5BridgeDrawingSync;
  const mt5BridgeConnectedRef = useRef<boolean>(mt5BridgeConnected);
  mt5BridgeConnectedRef.current = mt5BridgeConnected;
  const mt5BridgeTokenRef = useRef<string>(mt5BridgeToken);
  mt5BridgeTokenRef.current = mt5BridgeToken;
  const mt5DrawingSyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const pushActiveVelaDrawingsToMt5 = useCallback(
    async (explicitSymbol?: string) => {
      const token = mt5BridgeTokenRef.current.trim();
      if (!mt5BridgeConnectedRef.current && !token) return;
      const activeChart = workspaceRef.current?.active?.chart;
      if (!activeChart?.drawings) return;
      const rawSymbol =
        explicitSymbol || activeChart.market?.symbol || chartTicker || 'XAUUSD';
      const symbol = normalizeVelaTickerKey(rawSymbol);
      if (!symbol) return;

      try {
        const doc = activeChart.drawings.toJSON();
        const items = extractSyncableVelaDrawings(doc, symbol);
        const res = await syncMt5BridgeDrawings(symbol, items, token || undefined);
        if (!res.success) {
          setMt5BridgeError(res.error || 'Gagal menyinkronkan drawing ke MT5.');
          return;
        }
        if (res.status) {
          setMt5BridgeStatus(res.status);
        }
        setMt5BridgeError(null);
      } catch (err) {
        setMt5BridgeError(
          err instanceof Error ? err.message : 'Gagal menyinkronkan drawing ke MT5.'
        );
      }
    },
    [chartTicker]
  );

  const scheduleVelaDrawingSyncRef = useRef<(sym?: string) => void>(() => {});
  scheduleVelaDrawingSyncRef.current = (sym?: string) => {
    if (!mt5DrawingSyncEnabledRef.current) return;
    if (!mt5BridgeConnectedRef.current && !mt5BridgeTokenRef.current.trim()) return;
    if (mt5DrawingSyncTimerRef.current) {
      clearTimeout(mt5DrawingSyncTimerRef.current);
    }
    mt5DrawingSyncTimerRef.current = setTimeout(() => {
      mt5DrawingSyncTimerRef.current = null;
      void pushActiveVelaDrawingsToMt5(sym);
    }, 400);
  };

  useEffect(() => {
    return () => {
      if (mt5DrawingSyncTimerRef.current) {
        clearTimeout(mt5DrawingSyncTimerRef.current);
        mt5DrawingSyncTimerRef.current = null;
      }
    };
  }, []);

  const handleMt5AutoSendChange = useCallback((enabled: boolean) => {
    const saved = saveMt5BridgeAutoSend(enabled);
    setMt5BridgeAutoSend(saved);
  }, []);

  const handleMt5DrawingSyncChange = useCallback(
    (enabled: boolean) => {
      const saved = saveMt5BridgeDrawingSync(enabled);
      setMt5BridgeDrawingSync(saved);
      mt5DrawingSyncEnabledRef.current = saved;
      if (saved) {
        void pushActiveVelaDrawingsToMt5();
      }
    },
    [pushActiveVelaDrawingsToMt5]
  );

  const refreshMt5BridgeConfig = useCallback(async () => {
    setMt5BridgeConfigLoading(true);
    try {
      const cfg = await fetchMt5BridgeConfig();
      setMt5BridgeConfig(cfg);
      if (cfg.authenticated) {
        try {
          const st = await fetchMt5BridgeStatus(mt5BridgeToken.trim() || undefined);
          setMt5BridgeStatus(st);
          setMt5BridgeConnected(true);
          setMt5BridgeError(null);
        } catch {
          setMt5BridgeConnected(false);
          setMt5BridgeStatus(null);
        }
      } else if (!mt5BridgeToken.trim()) {
        setMt5BridgeConnected(false);
        setMt5BridgeStatus(null);
      }
    } catch (err) {
      setMt5BridgeConfig({ configured: false, envManaged: false, authenticated: false });
      if (!mt5BridgeToken.trim()) {
        setMt5BridgeConnected(false);
        setMt5BridgeStatus(null);
      }
      if (err instanceof Error && err.message) {
        setMt5BridgeError(err.message);
      }
    } finally {
      setMt5BridgeConfigLoading(false);
    }
  }, [mt5BridgeToken]);

  useEffect(() => {
    void refreshMt5BridgeConfig();
  }, [refreshMt5BridgeConfig]);

  const runMt5BridgeSync = useCallback(async () => {
    const token = mt5BridgeToken.trim();
    if (!mt5BridgeConnected && !token) return;
    const authTok = token || undefined;
    try {
      const liveSmcSnap =
        smcSnrSnapshot &&
        !smcSnrSnapshot.isScalpingTf &&
        !smcSnrSnapshot.isReplay &&
        m5Snapshot &&
        normalizeVelaTickerKey(m5Snapshot.ticker) === normalizeVelaTickerKey(smcSnrSnapshot.ticker)
          ? m5Snapshot
          : smcSnrSnapshot;
      const liveSnrSnap =
        snrSndSnapshot &&
        !snrSndSnapshot.isScalpingTf &&
        !snrSndSnapshot.isReplay &&
        snrM5Snapshot &&
        normalizeVelaTickerKey(snrM5Snapshot.ticker) === normalizeVelaTickerKey(snrSndSnapshot.ticker)
          ? snrM5Snapshot
          : snrSndSnapshot;
      const liveStepSnap =
        microStepSnapshot &&
        !microStepSnapshot.isScalpingTf &&
        !microStepSnapshot.isReplay &&
        microStepM5Snapshot &&
        normalizeVelaTickerKey(microStepM5Snapshot.ticker) ===
          normalizeVelaTickerKey(microStepSnapshot.ticker)
          ? microStepM5Snapshot
          : microStepSnapshot;

      const isAnyReplay = Boolean(
        liveSmcSnap?.isReplay || liveSnrSnap?.isReplay || liveStepSnap?.isReplay
      );
      if (mt5BridgeAutoSend && !isAnyReplay) {
        const fresh = collectFreshBridgeSignals({
          smcSnapshot: liveSmcSnap,
          smcSettings: smcSnrSettings,
          smcEnabled: smcSnrEnabled,
          snrSnapshot: liveSnrSnap,
          snrSettings: snrSndSettings,
          snrEnabled: snrSndEnabled,
          microStepSnapshot: liveStepSnap,
          microStepSettings,
          microStepEnabled,
        });
        const unsent = fresh.filter((s) => !mt5BridgeSentIdsRef.current.has(s.id));
        if (unsent.length > 0) {
          const pub = await publishMt5BridgeSignals(unsent, authTok);
          if (!pub.success) {
            setMt5BridgeError(pub.error || 'Gagal mengirim sinyal ke bridge MT5.');
            return;
          }
          for (const id of [...pub.acceptedIds, ...pub.skippedIds]) {
            mt5BridgeSentIdsRef.current.add(id);
          }
          if (pub.status) {
            setMt5BridgeStatus(pub.status);
            setMt5BridgeError(null);
            return;
          }
        }
      }
      const nextStatus = await fetchMt5BridgeStatus(authTok);
      setMt5BridgeStatus(nextStatus);
      setMt5BridgeError(null);
    } catch (err) {
      if (err instanceof Mt5BridgeHttpError && err.status === 401) {
        setMt5BridgeConnected(false);
        setMt5BridgeToken('');
        setMt5BridgeStatus(null);
        setMt5BridgeError('Sesi bridge MT5 berakhir atau token diubah. Silakan hubungkan ulang.');
        return;
      }
      setMt5BridgeError(err instanceof Error ? err.message : 'Gagal sinkronisasi bridge MT5.');
    }
  }, [
    mt5BridgeConnected,
    mt5BridgeToken,
    mt5BridgeAutoSend,
    smcSnrSnapshot,
    m5Snapshot,
    smcSnrSettings,
    smcSnrEnabled,
    snrSndSnapshot,
    snrM5Snapshot,
    snrSndSettings,
    snrSndEnabled,
    microStepSnapshot,
    microStepM5Snapshot,
    microStepSettings,
    microStepEnabled,
  ]);

  useEffect(() => {
    if (!mt5BridgeConnected && !mt5BridgeToken.trim()) {
      mt5BridgeSentIdsRef.current.clear();
      return;
    }
    void runMt5BridgeSync();
    const timer = window.setInterval(() => {
      void runMt5BridgeSync();
    }, 5000);
    return () => window.clearInterval(timer);
  }, [mt5BridgeConnected, mt5BridgeToken, runMt5BridgeSync]);

  // Standalone read-only Combined Profit HUD toggle & Capital/Dynamic Lot Simulation state
  const [combinedHudEnabled, setCombinedHudEnabled] = useState<boolean>(() =>
    loadCombinedHudEnabled()
  );
  const handleToggleCombinedHud = () => {
    const next = !combinedHudEnabled;
    saveCombinedHudEnabled(next);
    setCombinedHudEnabled(next);
  };
  const [capitalConfig, setCapitalConfig] = useState<VelaCapitalConfig>(() =>
    loadVelaCapitalConfig()
  );
  const handleCapitalConfigChange = useCallback((next: VelaCapitalConfig) => {
    saveVelaCapitalConfig(next);
    setCapitalConfig(next);
  }, []);
  const [activeHudDetail, setActiveHudDetail] = useState<'smc' | 'snr' | 'step' | 'crypto' | 'total' | null>(null);
  const [hudDockPos, setHudDockPos] = useState<HudDockPosition | null>(() => loadSavedHudDockPos());
  const [isHudDockDragging, setIsHudDockDragging] = useState<boolean>(false);
  const hudDockRef = useRef<HTMLDivElement | null>(null);
  const hudDockPosRef = useRef<HudDockPosition | null>(hudDockPos);
  hudDockPosRef.current = hudDockPos;
  const hudDockDragCleanupRef = useRef<(() => void) | null>(null);
  const hudDockJustDraggedRef = useRef<boolean>(false);

  // One-time upgrade so users who hid old bulky HUD cards see the new minimal pill dock
  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      if (window.localStorage.getItem(VELA_HUD_DOCK_MIGRATION_KEY) === '1') return;
      window.localStorage.setItem(VELA_HUD_DOCK_MIGRATION_KEY, '1');
      if (!smcSnrSettingsRef.current.showWrHud) {
        const nextSmc = { ...smcSnrSettingsRef.current, showWrHud: true };
        saveVelaSmcSnrSettings(nextSmc);
        setSmcSnrSettings(nextSmc);
      }
      if (!snrSndSettingsRef.current.showWrHud) {
        const nextSnr = { ...snrSndSettingsRef.current, showWrHud: true };
        saveVelaSnrSndSettings(nextSnr);
        setSnrSndSettings(nextSnr);
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const clampHudDockPosition = useCallback((x: number, y: number): HudDockPosition => {
    const dockEl = hudDockRef.current;
    const parentEl = dockEl?.parentElement;
    if (!dockEl || !parentEl || parentEl.clientWidth === 0 || parentEl.clientHeight === 0) {
      return {
        x: Math.max(HUD_DOCK_EDGE_PADDING_PX, Math.round(x)),
        y: Math.max(HUD_DOCK_EDGE_PADDING_PX, Math.round(y)),
      };
    }
    const maxX = Math.max(
      HUD_DOCK_EDGE_PADDING_PX,
      parentEl.clientWidth - dockEl.offsetWidth - HUD_DOCK_EDGE_PADDING_PX
    );
    const maxY = Math.max(
      HUD_DOCK_EDGE_PADDING_PX,
      parentEl.clientHeight - dockEl.offsetHeight - HUD_DOCK_EDGE_PADDING_PX
    );
    return {
      x: Math.round(Math.min(maxX, Math.max(HUD_DOCK_EDGE_PADDING_PX, x))),
      y: Math.round(Math.min(maxY, Math.max(HUD_DOCK_EDGE_PADDING_PX, y))),
    };
  }, []);

  const handleResetHudDockPos = useCallback(() => {
    setHudDockPos(null);
    saveHudDockPos(null);
  }, []);

  useLayoutEffect(() => {
    if (hudDockPos === null) return;
    const clamped = clampHudDockPosition(hudDockPos.x, hudDockPos.y);
    if (clamped.x !== hudDockPos.x || clamped.y !== hudDockPos.y) {
      setHudDockPos(clamped);
      saveHudDockPos(clamped);
    }
  }, [activeHudDetail, smcSnrEnabled, snrSndEnabled, microStepEnabled, cryptoVwapFibEnabled, combinedHudEnabled, hudDockPos, clampHudDockPosition]);

  useEffect(() => {
    const parentEl = hudDockRef.current?.parentElement;
    if (!parentEl || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      const current = hudDockPosRef.current;
      if (!current) return;
      const clamped = clampHudDockPosition(current.x, current.y);
      if (clamped.x !== current.x || clamped.y !== current.y) {
        setHudDockPos(clamped);
        saveHudDockPos(clamped);
      }
    });
    ro.observe(parentEl);
    return () => ro.disconnect();
  }, [clampHudDockPosition]);

  useEffect(() => {
    return () => {
      hudDockDragCleanupRef.current?.();
      hudDockDragCleanupRef.current = null;
    };
  }, []);

  const handleHudDockPointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const dockEl = hudDockRef.current;
      const parentEl = dockEl?.parentElement;
      if (!dockEl || !parentEl) return;

      const curPos = hudDockPosRef.current;
      let originX: number;
      let originY: number;
      if (curPos) {
        originX = curPos.x;
        originY = curPos.y;
      } else {
        const dr = dockEl.getBoundingClientRect();
        const pr = parentEl.getBoundingClientRect();
        originX = dr.left - pr.left;
        originY = dr.top - pr.top;
      }

      const pointerId = e.pointerId;
      const startX = e.clientX;
      const startY = e.clientY;
      let moved = false;
      let latestPos: HudDockPosition | null = curPos;

      const cleanup = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onEnd);
        window.removeEventListener('pointercancel', onEnd);
        hudDockDragCleanupRef.current = null;
      };

      const onMove = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!moved && Math.hypot(dx, dy) >= HUD_DOCK_DRAG_THRESHOLD_PX) {
          moved = true;
          hudDockJustDraggedRef.current = true;
          setIsHudDockDragging(true);
        }
        if (moved) {
          ev.preventDefault();
          latestPos = clampHudDockPosition(originX + dx, originY + dy);
          setHudDockPos(latestPos);
        }
      };

      const onEnd = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        cleanup();
        setIsHudDockDragging(false);
        if (moved && latestPos) {
          saveHudDockPos(latestPos);
          window.setTimeout(() => {
            hudDockJustDraggedRef.current = false;
          }, 80);
        } else {
          hudDockJustDraggedRef.current = false;
        }
      };

      hudDockDragCleanupRef.current?.();
      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onEnd);
      window.addEventListener('pointercancel', onEnd);
      hudDockDragCleanupRef.current = cleanup;
    },
    [clampHudDockPosition]
  );

  // 6-Month IndexedDB Archive state
  const [historySummary, setHistorySummary] = useState<VelaHistorySummary | null>(null);
  const [syncProgress, setSyncProgress] = useState<SixMonthSyncProgress | null>(null);
  const [isSyncingHistory, setIsSyncingHistory] = useState<boolean>(false);
  const [isCloudArchiveBusy, setIsCloudArchiveBusy] = useState<'pull' | 'sync' | null>(null);
  const [cloudArchiveStatus, setCloudArchiveStatus] = useState<{
    kind: 'ok' | 'warn' | 'error';
    message: string;
  } | null>(null);
  const [isMirrorBusy, setIsMirrorBusy] = useState<'export' | 'import' | null>(null);
  const [mirrorStatus, setMirrorStatus] = useState<{
    kind: 'ok' | 'warn' | 'error';
    message: string;
  } | null>(null);
  const mirrorFileInputRef = useRef<HTMLInputElement | null>(null);
  const syncAbortRef = useRef<AbortController | null>(null);

  const sessionsEnabledRef = useRef<boolean>(sessionsEnabled);
  sessionsEnabledRef.current = sessionsEnabled;
  const sessionSettingsRef = useRef<VelaSessionSettings>(sessionSettings);
  sessionSettingsRef.current = sessionSettings;

  const [activeLayout, setActiveLayout] = useState<string>('1');
  const [feedStatus, setFeedStatus] = useState<VelaFeedStatus | null>(null);
  const [initError, setInitError] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState<number>(0);

  // Native Vela Bar Replay UI state
  const [replayPanelOpen, setReplayPanelOpen] = useState<boolean>(false);
  const [isPickingCutPoint, setIsPickingCutPoint] = useState<boolean>(false);
  const [followLock, setFollowLock] = useState<boolean>(true);
  const [replaySpeedMs, setReplaySpeedMs] = useState<number>(900);
  const [replayState, setReplayState] = useState<ReplayState>(INITIAL_REPLAY_STATE);
  const [replayMessage, setReplayMessage] = useState<string | null>(null);
  const [replayToolsOpen, setReplayToolsOpen] = useState<boolean>(false);
  const [speedPopoverOpen, setSpeedPopoverOpen] = useState<boolean>(false);
  const [idleToolsCollapsed, setIdleToolsCollapsed] = useState<boolean>(false);

  const currentReplaySpeedLabel = useMemo(
    () => REPLAY_SPEEDS.find((s) => s.ms === replaySpeedMs)?.label ?? '1x',
    [replaySpeedMs]
  );

  useEffect(() => {
    onReplayActiveChange?.(replayState.active);
    if (!replayState.active) {
      setReplayToolsOpen(false);
      setSpeedPopoverOpen(false);
    }
  }, [replayState.active, onReplayActiveChange]);

  useEffect(() => {
    if (!isImmersive && idleToolsCollapsed) {
      setIdleToolsCollapsed(false);
    }
  }, [isImmersive, idleToolsCollapsed]);

  const followLockRef = useRef<boolean>(followLock);
  followLockRef.current = followLock;
  const isPickingCutPointRef = useRef<boolean>(isPickingCutPoint);
  isPickingCutPointRef.current = isPickingCutPoint;
  const followSpanBarsRef = useRef<number>(DEFAULT_FOLLOW_BARS);
  const savedPriceScaleConfigsRef = useRef<
    WeakMap<Vela, { priceOnly: boolean; freePan: boolean; autoscaleAnim: boolean }>
  >(new WeakMap());

  const isNativeApk = useMemo(() => isNativeAndroidOrIos(), []);

  const tr = useCallback((idText: string, enText: string) => (isEn ? enText : idText), [isEn]);

  const handleSelectBackend = (next: VelaNativeBackend) => {
    setInitError(null);
    saveBackend(next);
    setBackend(next);
  };

  const handleSelectFeed = (next: VelaFeedPreference) => {
    if (next === feedPreference) return;
    setInitError(null);
    setFeedStatus(null);
    setSyncProgress(null);
    setSmcSnrSnapshot(null);
    setM5Snapshot(null);
    saveFeedPreference(next);
    setFeedPreference(next);
  };

  const handleToggleSessions = () => {
    const next = !sessionsEnabled;
    saveSessionsEnabled(next);
    setSessionsEnabled(next);
    if (!next) {
      setSessionSettingsOpen(false);
    }
    const ws = workspaceRef.current;
    if (!ws) return;
    ensureVelaSessionsIndicatorRegistered();
    for (const cell of ws.cells()) {
      syncSessionIndicatorOnChart(cell.chart, next, sessionSettingsRef.current);
    }
  };

  const handleSessionSettingsChange = (next: VelaSessionSettings) => {
    const normalized = normalizeSessionSettings(next);
    saveSessionSettings(normalized);
    setSessionSettings(normalized);
    if (!sessionsEnabledRef.current) {
      saveSessionsEnabled(true);
      setSessionsEnabled(true);
    }
    const ws = workspaceRef.current;
    if (!ws) return;
    ensureVelaSessionsIndicatorRegistered();
    for (const cell of ws.cells()) {
      syncSessionIndicatorOnChart(cell.chart, true, normalized);
    }
  };

  const handleResetSessionSettings = () => {
    handleSessionSettingsChange(DEFAULT_VELA_SESSION_SETTINGS);
  };

  const pushSmcSnrToAllCells = useCallback(
    (enabled: boolean, settings: VelaSmcSnrSettings, dismissed: string[]) => {
      const ws = workspaceRef.current;
      if (!ws) return;
      ensureVelaSmcSnrIndicatorRegistered();
      smcSnrRevisionRef.current += 1;
      for (const cell of ws.cells()) {
        syncSmcSnrIndicatorOnChart(
          cell.chart,
          enabled,
          settings,
          dismissed,
          smcSnrRevisionRef.current
        );
      }

      const activeChart = ws.active?.chart;
      const activeTf = activeChart?.market?.timeframe ?? '5';
      if (enabled && activeTf !== '5' && !ws.replay.state.active) {
        const cleanTicker = normalizeVelaTickerKey(
          activeChart?.market?.symbol || initialVelaSymbol || 'XAUUSD'
        );
        void readVelaHistoryBars(cleanTicker, '5', Date.now(), feedPreference)
          .then(async (m5Bars) => {
            const barsToEval =
              m5Bars.length >= 45 || !providerRef.current
                ? m5Bars
                : await providerRef.current.ensureTimeframeHistoryHydrated(cleanTicker, '5', false);
            if (barsToEval.length >= 45) {
              evaluateAndPublishBackgroundM5Snapshot({
                bars: barsToEval,
                ticker: cleanTicker,
                settings,
                dismissedIds: new Set(dismissed),
              });
            }
          })
          .catch(() => {
            // background evaluation failure is non-fatal
          });
      }
    },
    [initialVelaSymbol, feedPreference]
  );

  const handleToggleSmcSnr = () => {
    const next = !smcSnrEnabled;
    saveVelaSmcSnrEnabled(next);
    setSmcSnrEnabled(next);
    if (!next) {
      setSmcSnrSettingsOpen(false);
    }
    pushSmcSnrToAllCells(next, smcSnrSettingsRef.current, dismissedSignalIdsRef.current);
  };

  const handleSmcSnrSettingsChange = (next: VelaSmcSnrSettings) => {
    const normalized = normalizeVelaSmcSnrSettings(next);
    saveVelaSmcSnrSettings(normalized);
    setSmcSnrSettings(normalized);
    if (!smcSnrEnabledRef.current) {
      saveVelaSmcSnrEnabled(true);
      setSmcSnrEnabled(true);
    }
    pushSmcSnrToAllCells(true, normalized, dismissedSignalIdsRef.current);
  };

  const handleResetSmcSnrSettings = () => {
    handleSmcSnrSettingsChange(DEFAULT_VELA_SMC_SNR_SETTINGS);
  };

  const handleDismissSignal = (signalId: string) => {
    const next = Array.from(new Set([...dismissedSignalIdsRef.current, signalId]));
    saveDismissedVelaSignalIds(next);
    setDismissedSignalIds(next);
    pushSmcSnrToAllCells(smcSnrEnabledRef.current, smcSnrSettingsRef.current, next);
  };

  const handleRestoreSignal = (signalId: string) => {
    const next = dismissedSignalIdsRef.current.filter((id) => id !== signalId);
    saveDismissedVelaSignalIds(next);
    setDismissedSignalIds(next);
    pushSmcSnrToAllCells(smcSnrEnabledRef.current, smcSnrSettingsRef.current, next);
  };

  const handleRestoreAllSignals = () => {
    saveDismissedVelaSignalIds([]);
    setDismissedSignalIds([]);
    pushSmcSnrToAllCells(smcSnrEnabledRef.current, smcSnrSettingsRef.current, []);
  };

  const handleConvertSignalToDrawing = (sig: VelaTrackedSignal) => {
    const ws = workspaceRef.current;
    if (!ws) return;
    const cells = ws.cells();
    const targetCell = cells[0];
    if (!targetCell) return;
    const ok = convertVelaSignalToInteractiveDrawing(
      targetCell.chart,
      sig,
      smcSnrSettingsRef.current
    );
    if (ok) {
      // Hide the auto-rendered copy so the user's new draggable drawing stands cleanly on its own
      handleDismissSignal(sig.id);
    }
  };

  // Standalone SNR/SND handlers
  const pushSnrSndToAllCells = useCallback(
    (enabled: boolean, settings: VelaSnrSndSettings, dismissed: string[]) => {
      const ws = workspaceRef.current;
      if (!ws) return;
      ensureVelaSnrSndIndicatorRegistered();
      snrSndRevisionRef.current += 1;
      for (const cell of ws.cells()) {
        syncSnrSndIndicatorOnChart(
          cell.chart,
          enabled,
          settings,
          dismissed,
          snrSndRevisionRef.current
        );
      }

      const activeChart = ws.active?.chart;
      const activeTf = activeChart?.market?.timeframe ?? '5';
      if (enabled && activeTf !== '5' && !ws.replay.state.active) {
        const cleanTicker = normalizeVelaTickerKey(
          activeChart?.market?.symbol || initialVelaSymbol || 'XAUUSD'
        );
        void readVelaHistoryBars(cleanTicker, '5', Date.now(), feedPreference)
          .then(async (m5Bars) => {
            const barsToEval =
              m5Bars.length >= 45 || !providerRef.current
                ? m5Bars
                : await providerRef.current.ensureTimeframeHistoryHydrated(cleanTicker, '5', false);
            if (barsToEval.length >= 45) {
              evaluateAndPublishBackgroundM5SnrSnapshot({
                bars: barsToEval,
                ticker: cleanTicker,
                settings,
                dismissedIds: new Set(dismissed),
              });
            }
          })
          .catch(() => {
            // background evaluation failure is non-fatal
          });
      }
    },
    [initialVelaSymbol, feedPreference]
  );

  const handleToggleSnrSnd = () => {
    const next = !snrSndEnabled;
    saveVelaSnrSndEnabled(next);
    setSnrSndEnabled(next);
    if (!next) setSnrSndSettingsOpen(false);
    pushSnrSndToAllCells(next, snrSndSettingsRef.current, snrDismissedIdsRef.current);
  };

  const handleSnrSndSettingsChange = (next: VelaSnrSndSettings) => {
    const normalized = normalizeVelaSnrSndSettings(next);
    saveVelaSnrSndSettings(normalized);
    setSnrSndSettings(normalized);
    if (!snrSndEnabledRef.current) {
      saveVelaSnrSndEnabled(true);
      setSnrSndEnabled(true);
    }
    pushSnrSndToAllCells(true, normalized, snrDismissedIdsRef.current);
  };

  const handleResetSnrSndSettings = () => {
    handleSnrSndSettingsChange(DEFAULT_VELA_SNR_SND_SETTINGS);
  };

  const handleDismissSnrSignal = (signalId: string) => {
    const next = Array.from(new Set([...snrDismissedIdsRef.current, signalId]));
    saveDismissedVelaSnrSignalIds(next);
    setSnrDismissedIds(next);
    pushSnrSndToAllCells(snrSndEnabledRef.current, snrSndSettingsRef.current, next);
  };

  const handleRestoreSnrSignal = (signalId: string) => {
    const next = snrDismissedIdsRef.current.filter((id) => id !== signalId);
    saveDismissedVelaSnrSignalIds(next);
    setSnrDismissedIds(next);
    pushSnrSndToAllCells(snrSndEnabledRef.current, snrSndSettingsRef.current, next);
  };

  const handleRestoreAllSnrSignals = () => {
    saveDismissedVelaSnrSignalIds([]);
    setSnrDismissedIds([]);
    pushSnrSndToAllCells(snrSndEnabledRef.current, snrSndSettingsRef.current, []);
  };

  const handleConvertSnrSignalToDrawing = (sig: VelaSnrSignal) => {
    const ws = workspaceRef.current;
    if (!ws) return;
    const targetCell = ws.cells()[0];
    if (!targetCell) return;
    const ok = convertVelaSnrSignalToDrawing(
      targetCell.chart,
      sig,
      snrSndSettingsRef.current
    );
    if (ok) {
      handleDismissSnrSignal(sig.id);
    }
  };

  // Standalone Micro-Step Scalper handlers
  const pushMicroStepToAllCells = useCallback(
    (enabled: boolean, settings: VelaMicroStepSettings, dismissed: string[]) => {
      const ws = workspaceRef.current;
      if (!ws) return;
      ensureVelaMicroStepIndicatorRegistered();
      microStepRevisionRef.current += 1;
      for (const cell of ws.cells()) {
        syncMicroStepIndicatorOnChart(
          cell.chart,
          enabled,
          settings,
          dismissed,
          microStepRevisionRef.current
        );
      }

      const activeChart = ws.active?.chart;
      const activeTf = activeChart?.market?.timeframe ?? '5';
      if (enabled && !isMicroStepTimeframe(activeTf) && !ws.replay.state.active) {
        const cleanTicker = normalizeVelaTickerKey(
          activeChart?.market?.symbol || initialVelaSymbol || 'XAUUSD'
        );
        void readVelaHistoryBars(cleanTicker, '5', Date.now(), feedPreference)
          .then(async (m5Bars) => {
            const barsToEval =
              m5Bars.length >= 45 || !providerRef.current
                ? m5Bars
                : await providerRef.current.ensureTimeframeHistoryHydrated(cleanTicker, '5', false);
            if (barsToEval.length >= 45) {
              evaluateAndPublishBackgroundM5MicroStepSnapshot({
                bars: barsToEval,
                ticker: cleanTicker,
                settings,
                dismissedIds: new Set(dismissed),
              });
            }
          })
          .catch(() => {
            // background evaluation failure is non-fatal
          });
      }
    },
    [initialVelaSymbol, feedPreference]
  );

  const handleToggleMicroStep = () => {
    const next = !microStepEnabled;
    saveVelaMicroStepEnabled(next);
    setMicroStepEnabled(next);
    if (!next) setMicroStepSettingsOpen(false);
    pushMicroStepToAllCells(
      next,
      microStepSettingsRef.current,
      microStepDismissedIdsRef.current
    );
  };

  const handleMicroStepSettingsChange = (next: VelaMicroStepSettings) => {
    const activeProfile = microStepSettingsRef.current.engineProfile;
    const normalized = normalizeVelaMicroStepSettings({
      ...next,
      engineProfile: activeProfile,
    });
    const nextProfiles: VelaMicroStepProfileMap = {
      ...microStepProfilesRef.current,
      [activeProfile]: normalized,
    };
    microStepProfilesRef.current = nextProfiles;
    saveVelaMicroStepProfiles(nextProfiles);
    saveVelaMicroStepSettings(normalized);
    setMicroStepProfiles(nextProfiles);
    setMicroStepSettings(normalized);
    if (!microStepEnabledRef.current) {
      saveVelaMicroStepEnabled(true);
      setMicroStepEnabled(true);
    }
    pushMicroStepToAllCells(true, normalized, microStepDismissedIdsRef.current);
  };

  const handleSwitchMicroStepProfile = (targetProfile: MicroStepEngineProfile) => {
    const current = microStepSettingsRef.current;
    if (current.engineProfile === targetProfile) return;
    // Save current active profile cleanly before switching to target's independent settings
    const nextProfiles: VelaMicroStepProfileMap = {
      ...microStepProfilesRef.current,
      [current.engineProfile]: normalizeVelaMicroStepSettings(current),
    };
    const targetSettings = normalizeVelaMicroStepSettings({
      ...nextProfiles[targetProfile],
      engineProfile: targetProfile,
    });
    nextProfiles[targetProfile] = targetSettings;
    microStepProfilesRef.current = nextProfiles;
    saveVelaMicroStepProfiles(nextProfiles);
    saveVelaMicroStepSettings(targetSettings);
    setMicroStepProfiles(nextProfiles);
    setMicroStepSettings(targetSettings);
    if (!microStepEnabledRef.current) {
      saveVelaMicroStepEnabled(true);
      setMicroStepEnabled(true);
    }
    pushMicroStepToAllCells(true, targetSettings, microStepDismissedIdsRef.current);
  };

  const handleResetMicroStepSettings = () => {
    const activeProfile = microStepSettingsRef.current.engineProfile;
    handleMicroStepSettingsChange(getDefaultMicroStepSettingsForProfile(activeProfile));
  };

  const handleDismissMicroStepSignal = (signalId: string) => {
    const next = Array.from(new Set([...microStepDismissedIdsRef.current, signalId]));
    saveDismissedVelaMicroStepSignalIds(next);
    setMicroStepDismissedIds(next);
    pushMicroStepToAllCells(microStepEnabledRef.current, microStepSettingsRef.current, next);
  };

  const handleRestoreMicroStepSignal = (signalId: string) => {
    const next = microStepDismissedIdsRef.current.filter((id) => id !== signalId);
    saveDismissedVelaMicroStepSignalIds(next);
    setMicroStepDismissedIds(next);
    pushMicroStepToAllCells(microStepEnabledRef.current, microStepSettingsRef.current, next);
  };

  const handleRestoreAllMicroStepSignals = () => {
    saveDismissedVelaMicroStepSignalIds([]);
    setMicroStepDismissedIds([]);
    pushMicroStepToAllCells(microStepEnabledRef.current, microStepSettingsRef.current, []);
  };

  const handleConvertMicroStepSignalToDrawing = (sig: VelaMicroStepSignal) => {
    const ws = workspaceRef.current;
    if (!ws) return;
    const targetCell = ws.cells()[0];
    if (!targetCell) return;
    const ok = convertVelaMicroStepSignalToDrawing(
      targetCell.chart,
      sig,
      microStepSettingsRef.current
    );
    if (ok) {
      handleDismissMicroStepSignal(sig.id);
    }
  };

  // Standalone Crypto VWAP-Fib handlers (strictly isolated from Gold/Forex SMC & SNR)
  const pushCryptoToAllCells = useCallback(
    (enabled: boolean, settings: VelaCryptoVwapFibSettings, dismissed: string[]) => {
      const ws = workspaceRef.current;
      if (!ws) return;
      ensureVelaCryptoVwapFibIndicatorRegistered();
      cryptoRevisionRef.current += 1;
      for (const cell of ws.cells()) {
        syncCryptoVwapFibIndicatorOnChart(
          cell.chart,
          enabled,
          settings,
          dismissed,
          cryptoRevisionRef.current
        );
      }

      const activeChart = ws.active?.chart;
      const activeTf = activeChart?.market?.timeframe ?? DEFAULT_CRYPTO_EXEC_TIMEFRAME;
      if (enabled && !isCryptoExecTimeframe(activeTf) && !ws.replay.state.active) {
        const cleanTicker = normalizeVelaTickerKey(
          activeChart?.market?.symbol || initialVelaSymbol || 'BTCUSDT'
        );
        void readVelaHistoryBars(cleanTicker, DEFAULT_CRYPTO_EXEC_TIMEFRAME, Date.now(), feedPreference)
          .then(async (bgBars) => {
            const barsToEval =
              bgBars.length >= 160 || !providerRef.current
                ? bgBars
                : await providerRef.current.ensureTimeframeHistoryHydrated(
                    cleanTicker,
                    DEFAULT_CRYPTO_EXEC_TIMEFRAME,
                    false
                  );
            if (barsToEval.length >= 160) {
              evaluateAndPublishBackgroundCryptoSnapshot({
                bars: barsToEval,
                ticker: cleanTicker,
                timeframe: DEFAULT_CRYPTO_EXEC_TIMEFRAME,
                settings,
                dismissedIds: new Set(dismissed),
              });
            }
          })
          .catch(() => {
            // background evaluation failure is non-fatal
          });
      }
    },
    [initialVelaSymbol, feedPreference]
  );

  const handleToggleCryptoVwapFib = () => {
    const next = !cryptoVwapFibEnabled;
    saveVelaCryptoVwapFibEnabled(next);
    setCryptoVwapFibEnabled(next);
    if (!next) setCryptoVwapFibSettingsOpen(false);
    pushCryptoToAllCells(next, cryptoSettingsRef.current, cryptoDismissedIdsRef.current);
  };

  const handleCryptoSettingsChange = (next: VelaCryptoVwapFibSettings) => {
    const normalized = normalizeVelaCryptoVwapFibSettings(next);
    saveVelaCryptoVwapFibSettings(normalized);
    setCryptoVwapFibSettings(normalized);
    if (!cryptoEnabledRef.current) {
      saveVelaCryptoVwapFibEnabled(true);
      setCryptoVwapFibEnabled(true);
    }
    pushCryptoToAllCells(true, normalized, cryptoDismissedIdsRef.current);
  };

  const handleResetCryptoSettings = () => {
    handleCryptoSettingsChange(DEFAULT_VELA_CRYPTO_VWAP_FIB_SETTINGS);
  };

  const handleDismissCryptoSignal = (signalId: string) => {
    const next = Array.from(new Set([...cryptoDismissedIdsRef.current, signalId]));
    saveDismissedVelaCryptoSignalIds(next);
    setCryptoDismissedIds(next);
    pushCryptoToAllCells(cryptoEnabledRef.current, cryptoSettingsRef.current, next);
  };

  const handleToggleXauSim = useCallback(
    (enabled: boolean) => {
      const xauSmc = getLatestM5VelaSnapshot('XAUUSD') ?? getLatestVelaSmcSnrSnapshot('XAUUSD');
      const xauSnr = getLatestM5VelaSnrSnapshot('XAUUSD') ?? getLatestVelaSnrSndSnapshot('XAUUSD');
      const existingSignals = [
        ...(xauSmc?.signals ?? []),
        ...(xauSnr?.signals ?? []),
      ];
      const next = toggleXauSimEnabled(xauSimStateRef.current, enabled, existingSignals);
      xauSimStateRef.current = next;
      setXauSimState(next);

      if (enabled && !smcSnrEnabledRef.current && !snrSndEnabledRef.current) {
        if (next.engineMode === 'SNR') {
          saveVelaSnrSndEnabled(true);
          setSnrSndEnabled(true);
          snrSndEnabledRef.current = true;
        } else {
          saveVelaSmcSnrEnabled(true);
          setSmcSnrEnabled(true);
          smcSnrEnabledRef.current = true;
        }
      }

      pushSmcSnrToAllCells(
        smcSnrEnabledRef.current,
        smcSnrSettingsRef.current,
        dismissedSignalIdsRef.current
      );
      pushSnrSndToAllCells(
        snrSndEnabledRef.current,
        snrSndSettingsRef.current,
        snrDismissedIdsRef.current
      );
    },
    [pushSmcSnrToAllCells, pushSnrSndToAllCells]
  );

  const handleChangeXauEngineMode = useCallback(
    (engineMode: XauSimEngineMode) => {
      const next = setXauSimEngineMode(xauSimStateRef.current, engineMode);
      xauSimStateRef.current = next;
      setXauSimState(next);
      pushSmcSnrToAllCells(
        smcSnrEnabledRef.current,
        smcSnrSettingsRef.current,
        dismissedSignalIdsRef.current
      );
      pushSnrSndToAllCells(
        snrSndEnabledRef.current,
        snrSndSettingsRef.current,
        snrDismissedIdsRef.current
      );
    },
    [pushSmcSnrToAllCells, pushSnrSndToAllCells]
  );

  const handleResetXauSim = useCallback(() => {
    const next = resetXauSimState(xauSimStateRef.current);
    xauSimStateRef.current = next;
    setXauSimState(next);
    pushSmcSnrToAllCells(
      smcSnrEnabledRef.current,
      smcSnrSettingsRef.current,
      dismissedSignalIdsRef.current
    );
    pushSnrSndToAllCells(
      snrSndEnabledRef.current,
      snrSndSettingsRef.current,
      snrDismissedIdsRef.current
    );
  }, [pushSmcSnrToAllCells, pushSnrSndToAllCells]);

  const handleToggleBtcSim = useCallback(
    (enabled: boolean) => {
      const btcSnap =
        getLatestBgVelaCryptoSnapshot('BTCUSDT') ?? getLatestVelaCryptoVwapFibSnapshot('BTCUSDT');
      const next = toggleBtcSimEnabled(
        btcSimStateRef.current,
        enabled,
        btcSnap?.signals ?? []
      );
      btcSimStateRef.current = next;
      setBtcSimState(next);

      if (enabled && !cryptoEnabledRef.current && isBtcSimTicker(activeTickerRef.current)) {
        saveVelaCryptoVwapFibEnabled(true);
        setCryptoVwapFibEnabled(true);
        cryptoEnabledRef.current = true;
      }

      pushCryptoToAllCells(
        cryptoEnabledRef.current,
        cryptoSettingsRef.current,
        cryptoDismissedIdsRef.current
      );
    },
    [pushCryptoToAllCells]
  );

  const handleResetBtcSim = useCallback(() => {
    const next = resetBtcSimState();
    btcSimStateRef.current = next;
    setBtcSimState(next);
    pushCryptoToAllCells(
      cryptoEnabledRef.current,
      cryptoSettingsRef.current,
      cryptoDismissedIdsRef.current
    );
  }, [pushCryptoToAllCells]);

  const focusChartInstrument = useCallback((symbol: string, timeframe: string) => {
    const activeChart = workspaceRef.current?.active?.chart;
    if (!activeChart) return;
    const nextSym = normalizeVelaTickerKey(symbol);
    activeTickerRef.current = nextSym;
    setChartTicker(nextSym);
    try {
      void activeChart.setMarket({ symbol, timeframe, bars: 5000 });
    } catch {
      // ignore if chart is mid-teardown
    }
  }, []);

  const handleRestoreCryptoSignal = (signalId: string) => {
    const next = cryptoDismissedIdsRef.current.filter((id) => id !== signalId);
    saveDismissedVelaCryptoSignalIds(next);
    setCryptoDismissedIds(next);
    pushCryptoToAllCells(cryptoEnabledRef.current, cryptoSettingsRef.current, next);
  };

  const handleRestoreAllCryptoSignals = () => {
    saveDismissedVelaCryptoSignalIds([]);
    setCryptoDismissedIds([]);
    pushCryptoToAllCells(cryptoEnabledRef.current, cryptoSettingsRef.current, []);
  };

  const handleConvertCryptoSignalToDrawing = (sig: VelaCryptoSignal) => {
    const ws = workspaceRef.current;
    if (!ws) return;
    const targetCell = ws.cells()[0];
    if (!targetCell) return;
    const ok = convertVelaCryptoSignalToDrawing(
      targetCell.chart,
      sig,
      cryptoSettingsRef.current
    );
    if (ok) {
      handleDismissCryptoSignal(sig.id);
    }
  };

  const activeTicker = useMemo(
    () => normalizeVelaTickerKey(chartTicker || feedStatus?.ticker || initialVelaSymbol),
    [chartTicker, feedStatus?.ticker, initialVelaSymbol]
  );
  const activeTimeframe = useMemo(
    () => feedStatus?.timeframe || initialVelaTimeframe || '15',
    [feedStatus?.timeframe, initialVelaTimeframe]
  );

  const refreshHistorySummary = useCallback(async () => {
    try {
      const sum = await getVelaHistorySummary(activeTicker, activeTimeframe, feedPreference);
      setHistorySummary(sum);
    } catch {
      // ignore
    }
  }, [activeTicker, activeTimeframe, feedPreference]);

  useEffect(() => {
    void refreshHistorySummary();
    if (typeof window === 'undefined') return;
    const onUpdated = () => void refreshHistorySummary();
    window.addEventListener(VELA_HISTORY_UPDATED_EVENT, onUpdated);
    return () => window.removeEventListener(VELA_HISTORY_UPDATED_EVENT, onUpdated);
  }, [refreshHistorySummary]);

  const handleStartSixMonthSync = async (scope: 'active' | 'core') => {
    if (isSyncingHistory) return;
    const controller = new AbortController();
    syncAbortRef.current = controller;
    setIsSyncingHistory(true);
    setSyncProgress(null);

    const timeframes =
      scope === 'core' ? ['60', '240', '1D', '15', '5'] : [activeTimeframe];

    try {
      const result = await syncSixMonthHistoryForVela({
        ticker: activeTicker,
        timeframes,
        preferredFeed: feedPreference,
        signal: controller.signal,
        onProgress: (p) => setSyncProgress(p),
      });
      setSyncProgress(result);
      await refreshHistorySummary();
      if (result.chunksFetched > 0) {
        setReloadNonce((n) => n + 1);
      }
    } finally {
      syncAbortRef.current = null;
      setIsSyncingHistory(false);
    }
  };

  const handleCancelSixMonthSync = () => {
    syncAbortRef.current?.abort();
  };

  const handleClearActiveHistory = async () => {
    await clearVelaHistory(activeTicker, activeTimeframe, feedPreference);
    setSyncProgress(null);
    setCloudArchiveStatus(null);
    await refreshHistorySummary();
    setReloadNonce((n) => n + 1);
  };

  const handlePullSharedCloudArchive = async () => {
    if (isCloudArchiveBusy || isSyncingHistory) return;
    setIsCloudArchiveBusy('pull');
    setCloudArchiveStatus(null);
    try {
      const res = await hydrateFromSharedArchiveIfNewer({
        feed: feedPreference,
        ticker: activeTicker,
        timeframe: activeTimeframe,
        force: true,
        timeoutMs: 8000,
      });
      await refreshHistorySummary();
      if (res.hydrated) {
        setCloudArchiveStatus({
          kind: 'ok',
          message: tr(
            `Berhasil tarik arsip cloud (+${res.barsAdded.toLocaleString()} bar · total ${res.totalLocalBars.toLocaleString()} bar).`,
            `Pulled cloud archive (+${res.barsAdded.toLocaleString()} bars · ${res.totalLocalBars.toLocaleString()} total).`
          ),
        });
        setReloadNonce((n) => n + 1);
      } else if (res.reason === 'local-up-to-date') {
        setCloudArchiveStatus({
          kind: 'ok',
          message: tr('Arsip lokal sudah sama atau lebih baru dari cloud.', 'Local archive is already up to date with cloud.'),
        });
      } else if (res.reason === 'cloud-empty') {
        setCloudArchiveStatus({
          kind: 'warn',
          message: tr('Arsip cloud belum tersedia untuk pair/TF ini. Klik Update Cloud dulu.', 'No cloud archive yet for this pair/TF. Run Update Cloud first.'),
        });
      } else if (res.reason === 'offline') {
        setCloudArchiveStatus({
          kind: 'warn',
          message: tr('Perangkat sedang offline.', 'Device is offline.'),
        });
      } else {
        setCloudArchiveStatus({
          kind: 'error',
          message: tr(`Gagal mengambil arsip cloud (${res.reason}).`, `Failed to pull cloud archive (${res.reason}).`),
        });
      }
    } catch {
      setCloudArchiveStatus({
        kind: 'error',
        message: tr('Gagal menghubungi arsip cloud Supabase.', 'Failed to reach Supabase cloud archive.'),
      });
    } finally {
      setIsCloudArchiveBusy(null);
    }
  };

  const handleRefreshSharedCloudArchive = async () => {
    if (isCloudArchiveBusy || isSyncingHistory) return;
    setIsCloudArchiveBusy('sync');
    setCloudArchiveStatus(null);
    try {
      const res = await requestSharedArchiveRefresh({
        feed: feedPreference,
        ticker: activeTicker,
        timeframe: activeTimeframe,
        force: true,
      });
      if (!res.ok) {
        setCloudArchiveStatus({
          kind: res.needsAuth || res.needsConfig ? 'warn' : 'error',
          message: res.message,
        });
        return;
      }
      const pullRes = await hydrateFromSharedArchiveIfNewer({
        feed: feedPreference,
        ticker: activeTicker,
        timeframe: activeTimeframe,
        force: true,
        timeoutMs: 8000,
      });
      await refreshHistorySummary();
      if (pullRes.hydrated) {
        setReloadNonce((n) => n + 1);
      }
      setCloudArchiveStatus({
        kind: 'ok',
        message: res.message,
      });
    } catch {
      setCloudArchiveStatus({
        kind: 'error',
        message: tr('Gagal memperbarui arsip cloud bersama.', 'Failed to refresh shared cloud archive.'),
      });
    } finally {
      setIsCloudArchiveBusy(null);
    }
  };

  const handleExportDeviceMirror = async () => {
    if (isMirrorBusy || isSyncingHistory || isCloudArchiveBusy) return;
    setIsMirrorBusy('export');
    setMirrorStatus(null);
    try {
      const res = await exportVelaDeviceMirror({
        ticker: activeTicker,
        feed: feedPreference,
        activeTimeframe,
      });
      if (res.exportResult.status === 'cancelled') {
        setMirrorStatus({
          kind: 'warn',
          message: tr('Ekspor mirror dibatalkan.', 'Mirror export cancelled.'),
        });
      } else {
        setMirrorStatus({
          kind: 'ok',
          message: tr(
            `Mirror ${res.ticker} diekspor (${res.timeframeCount} TF · ${res.totalBars.toLocaleString()} bar + semua setting).`,
            `Exported ${res.ticker} mirror (${res.timeframeCount} TF · ${res.totalBars.toLocaleString()} bars + all settings).`
          ),
        });
      }
    } catch (err: any) {
      setMirrorStatus({
        kind: 'error',
        message: err?.message || tr('Gagal mengekspor mirror chart.', 'Failed to export chart mirror.'),
      });
    } finally {
      setIsMirrorBusy(null);
    }
  };

  const handleImportDeviceMirror = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || isMirrorBusy || isSyncingHistory || isCloudArchiveBusy) return;

    setIsMirrorBusy('import');
    setMirrorStatus(null);
    try {
      const res = await importVelaDeviceMirrorFile(file);
      const st = res.settings;
      setFeedPreference(st.feedPreference);
      setSmcSnrEnabled(st.smcSnrEnabled);
      setSmcSnrSettings(st.smcSnrSettings);
      setDismissedSignalIds(st.smcSnrDismissedIds);
      setSnrSndEnabled(st.snrSndEnabled);
      setSnrSndSettings(st.snrSndSettings);
      setSnrDismissedIds(st.snrSndDismissedIds);
      if (typeof st.microStepEnabled === 'boolean') {
        setMicroStepEnabled(st.microStepEnabled);
      }
      if (st.microStepSettings) {
        setMicroStepSettings(st.microStepSettings);
      }
      if (st.microStepDismissedIds) {
        setMicroStepDismissedIds(st.microStepDismissedIds);
      }
      if (typeof st.cryptoVwapFibEnabled === 'boolean') {
        setCryptoVwapFibEnabled(st.cryptoVwapFibEnabled);
      }
      if (st.cryptoVwapFibSettings) {
        setCryptoVwapFibSettings(st.cryptoVwapFibSettings);
      }
      if (st.cryptoVwapFibDismissedIds) {
        setCryptoDismissedIds(st.cryptoVwapFibDismissedIds);
      }
      setCapitalConfig(st.capitalConfig);
      setSessionsEnabled(st.sessionsEnabled);
      setSessionSettings(st.sessionSettings);
      setCombinedHudEnabled(st.combinedHudEnabled);
      setSmcSnrSnapshot(null);
      setM5Snapshot(null);
      setSnrSndSnapshot(null);
      setSnrM5Snapshot(null);
      setMicroStepSnapshot(null);
      setMicroStepM5Snapshot(null);
      setCryptoSnapshot(null);
      setCryptoBgSnapshot(null);
      await refreshHistorySummary();
      setReloadNonce((n) => n + 1);
      setMirrorStatus({
        kind: 'ok',
        message: tr(
          `Mirror ${res.ticker} (${res.feed}) diterapkan: ${res.timeframeCount} TF · ${res.totalBars.toLocaleString()} bar + semua setting identik.`,
          `Applied ${res.ticker} (${res.feed}) mirror: ${res.timeframeCount} TF · ${res.totalBars.toLocaleString()} bars + exact settings.`
        ),
      });
    } catch (err: any) {
      setMirrorStatus({
        kind: 'error',
        message: err?.message || tr('Gagal mengimpor file mirror.', 'Failed to import mirror file.'),
      });
    } finally {
      setIsMirrorBusy(null);
    }
  };

  const handleQuickJumpDaysReplay = async (daysBack: number) => {
    const ws = workspaceRef.current;
    if (!ws) return;
    const bounds = ws.replay.bounds;
    if (!bounds || !Number.isFinite(bounds.first) || !Number.isFinite(bounds.last)) {
      setReplayMessage(
        tr(
          'Data candle belum siap untuk Replay.',
          'Candle data is not ready for Replay yet.'
        )
      );
      return;
    }
    const target = Math.max(bounds.first, bounds.last - daysBack * 24 * 3600_000);
    await startReplayAtTimestamp(target);
  };

  const handleSelectLayout = (layoutId: QuickLayoutId) => {
    const ws = workspaceRef.current;
    if (!ws) return;
    try {
      ws.setLayout(layoutId);
      setActiveLayout(layoutId);
    } catch (err) {
      console.warn('[VelaReplay] setLayout failed:', err);
    }
  };

  const applyFollowPriceScale = useCallback((chart: Vela, locked: boolean) => {
    try {
      const savedMap = savedPriceScaleConfigsRef.current;
      if (locked) {
        if (!savedMap.has(chart)) {
          const rawCfg = chart.renderer.getConfig() as {
            priceScale?: { priceOnly?: boolean; freePan?: boolean };
            animations?: { autoscale?: boolean };
          } | null;
          savedMap.set(chart, {
            priceOnly: Boolean(rawCfg?.priceScale?.priceOnly),
            freePan: Boolean(rawCfg?.priceScale?.freePan),
            autoscaleAnim: rawCfg?.animations?.autoscale !== false,
          });
        }
        chart.renderer.applyConfig({
          priceScale: { priceOnly: true, freePan: false },
          animations: { autoscale: false },
        });
        // Clear any pre-existing manual Y-axis lock so price never clips off top/bottom.
        if (chart.renderer.supports('autoScale')) {
          chart.renderer.set('autoScale', true);
        }
      } else {
        const prev = savedMap.get(chart);
        if (prev) {
          chart.renderer.applyConfig({
            priceScale: { priceOnly: prev.priceOnly, freePan: prev.freePan },
            animations: { autoscale: prev.autoscaleAnim },
          });
          savedMap.delete(chart);
        }
      }
    } catch {
      // ignore config races during chart teardown
    }
  }, []);

  const syncFollowViewport = useCallback(
    (cursorTimeOverride?: number | null) => {
      const ws = workspaceRef.current;
      if (!ws || !ws.replay.state.active || !followLockRef.current) return;
      const cursorTime = cursorTimeOverride ?? ws.replay.state.cursorTime;
      if (cursorTime === null || !Number.isFinite(cursorTime)) return;
      const spanBars = followSpanBarsRef.current;
      // Split visible span evenly so the active Replay candle stays centered horizontally (50% left / 50% right whitespace).
      const halfSpanBars = Math.max(Math.ceil(MIN_FOLLOW_BARS / 2), Math.round(spanBars / 2));

      for (const cell of ws.cells()) {
        try {
          if (
            cell.chart.renderer.supports('autoScale') &&
            cell.chart.renderer.get('autoScale') === false
          ) {
            cell.chart.renderer.set('autoScale', true);
          }
          const tfMs = resolveVelaTimeframeMs(
            cell.chart.market?.timeframe || initialVelaTimeframe
          );
          const from = cursorTime - halfSpanBars * tfMs;
          const to = cursorTime + halfSpanBars * tfMs;
          const curRange = cell.chart.getVisibleRange();
          if (
            curRange &&
            Number.isFinite(curRange.from) &&
            Number.isFinite(curRange.to) &&
            Math.abs(curRange.from - from) < 1 &&
            Math.abs(curRange.to - to) < 1
          ) {
            continue;
          }
          cell.chart.setVisibleRange({ from, to });
        } catch {
          // ignore mid-transition viewport calls
        }
      }
    },
    [initialVelaTimeframe]
  );

  const captureInitialFollowSpan = useCallback(() => {
    const activeChart = workspaceRef.current?.active?.chart;
    if (!activeChart) return;
    try {
      const range = activeChart.getVisibleRange();
      if (!range || !Number.isFinite(range.from) || !Number.isFinite(range.to) || range.to <= range.from) {
        return;
      }
      const tfMs = resolveVelaTimeframeMs(
        activeChart.market?.timeframe || initialVelaTimeframe
      );
      const rawBars = (range.to - range.from) / tfMs;
      if (Number.isFinite(rawBars) && rawBars >= 8) {
        followSpanBarsRef.current = Math.max(24, Math.min(160, Math.round(rawBars)));
      }
    } catch {
      // keep existing span
    }
  }, [initialVelaTimeframe]);

  const handleToggleFollowLock = () => {
    setFollowLock((prev) => !prev);
  };

  const handleFollowZoom = (factor: number) => {
    followSpanBarsRef.current = clampFollowBars(followSpanBarsRef.current * factor);
    if (!followLockRef.current) {
      setFollowLock(true);
    }
    syncFollowViewport();
  };

  const startReplayAtTimestamp = useCallback(
    async (targetEpochMs: number) => {
      const ws = workspaceRef.current;
      if (!ws) return;
      try {
        setReplayMessage(null);
        setIsPickingCutPoint(false);
        captureInitialFollowSpan();
        await ws.replay.start({ from: targetEpochMs });
        setReplayState({ ...ws.replay.state });
        if (followLockRef.current) {
          for (const cell of ws.cells()) {
            applyFollowPriceScale(cell.chart, true);
          }
          syncFollowViewport(ws.replay.state.cursorTime);
        }
      } catch (err: any) {
        const msg = err instanceof Error ? err.message : String(err || 'Replay start failed');
        setReplayMessage(msg);
      }
    },
    [applyFollowPriceScale, captureInitialFollowSpan, syncFollowViewport]
  );

  const handleQuickStartReplay = async (ratio: number) => {
    const ws = workspaceRef.current;
    if (!ws) return;
    const bounds = ws.replay.bounds;
    if (!bounds || !Number.isFinite(bounds.first) || !Number.isFinite(bounds.last)) {
      setReplayMessage(
        tr(
          'Data candle belum siap untuk Replay. Tunggu beberapa detik lalu coba lagi.',
          'Candle data is not ready for Replay yet. Wait a moment and retry.'
        )
      );
      return;
    }
    const span = Math.max(1, bounds.last - bounds.first);
    const cutTime = Math.floor(bounds.first + span * ratio);
    await startReplayAtTimestamp(cutTime);
  };

  const handleReplayPlayPause = () => {
    const ws = workspaceRef.current;
    if (!ws || !ws.replay.state.active) return;
    if (ws.replay.state.playing) {
      ws.replay.pause();
    } else {
      ws.replay.play(replaySpeedMs);
      if (followLockRef.current) {
        syncFollowViewport(ws.replay.state.cursorTime);
      }
    }
    setReplayState({ ...ws.replay.state });
  };

  const handleReplayStep = () => {
    const ws = workspaceRef.current;
    if (!ws || !ws.replay.state.active) return;
    if (ws.replay.state.playing) {
      ws.replay.pause();
    }
    ws.replay.stepUpdate();
    setReplayState({ ...ws.replay.state });
    if (followLockRef.current) {
      syncFollowViewport(ws.replay.state.cursorTime);
    }
  };

  const handleReplaySpeedChange = (nextMs: number) => {
    setReplaySpeedMs(nextMs);
    const ws = workspaceRef.current;
    if (ws && ws.replay.state.active && ws.replay.state.playing) {
      ws.replay.play(nextMs);
      setReplayState({ ...ws.replay.state });
    }
  };

  const handleReplayStop = () => {
    const ws = workspaceRef.current;
    setIsPickingCutPoint(false);
    setReplayMessage(null);
    providerRef.current?.setReplayActive(false);
    if (ws) {
      for (const cell of ws.cells()) {
        applyFollowPriceScale(cell.chart, false);
      }
      if (ws.replay.state.active) {
        ws.replay.stop();
        setReplayState({ ...ws.replay.state });
      } else {
        setReplayState(INITIAL_REPLAY_STATE);
      }
    } else {
      setReplayState(INITIAL_REPLAY_STATE);
    }
  };

  const handleToggleReplayPanel = () => {
    if (replayPanelOpen) {
      handleReplayStop();
      setReplayPanelOpen(false);
    } else {
      setReplayMessage(null);
      setWorkspaceOptionsOpen(false);
      setReplayPanelOpen(true);
    }
  };

  // Mount & recreate VelaWorkspace when renderer backend, preferred feed, or manual reload changes
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    ensureVelaSessionsIndicatorRegistered();
    ensureVelaSmcSnrIndicatorRegistered();
    ensureVelaSnrSndIndicatorRegistered();
    ensureVelaMicroStepIndicatorRegistered();
    ensureVelaCryptoVwapFibIndicatorRegistered();

    let disposed = false;
    let resizeObserver: ResizeObserver | null = null;
    let bgM5Timer: ReturnType<typeof setInterval> | null = null;
    const unsubs: Array<() => void> = [];

    setInitError(null);
    setIsPickingCutPoint(false);
    setReplayMessage(null);
    setReplayState(INITIAL_REPLAY_STATE);
    host.innerHTML = '';

    try {
      const provider = new TradeVaultVelaProvider({
        preferredFeed: feedPreference,
        onStatus: (status) => {
          if (!disposed) {
            setFeedStatus(status);
          }
        },
      });
      providerRef.current = provider;

      const TARGET_DEEP_BARS = 5000;
      const workspace = new VelaWorkspace(host, {
        layout: '1',
        symbol: initialVelaSymbol,
        timeframe: initialVelaTimeframe,
        bars: TARGET_DEEP_BARS,
        live: true,
        theme: isDark ? 'dark' : 'light',
        nativeBackend: backend,
        providers: {
          tradevault: () => provider,
        },
        persist: VELA_WORKSPACE_PERSIST_KEY,
        autofocus: false,
        symbolMenuFromKey: true,
        layoutMode: 'auto',
      });

      workspaceRef.current = workspace;
      setActiveLayout(workspace.layout?.id || '1');

      const syncActiveTickerFromChart = (rawSym?: string) => {
        if (disposed) return;
        const nextSym = normalizeVelaTickerKey(rawSym || initialVelaSymbol);
        if (nextSym !== activeTickerRef.current) {
          activeTickerRef.current = nextSym;
          setChartTicker(nextSym);
          setSmcSnrSnapshot(getLatestVelaSmcSnrSnapshot(nextSym));
          setM5Snapshot(getLatestM5VelaSnapshot(nextSym));
          setSnrSndSnapshot(getLatestVelaSnrSndSnapshot(nextSym));
          setSnrM5Snapshot(getLatestM5VelaSnrSnapshot(nextSym));
          setMicroStepSnapshot(getLatestVelaMicroStepSnapshot(nextSym));
          setMicroStepM5Snapshot(getLatestM5VelaMicroStepSnapshot(nextSym));
          setCryptoSnapshot(getLatestVelaCryptoVwapFibSnapshot(nextSym));
          setCryptoBgSnapshot(getLatestBgVelaCryptoSnapshot(nextSym));
        }
      };

      syncActiveTickerFromChart(workspace.active?.chart.market?.symbol || initialVelaSymbol);

      const syncBackgroundM5ForTicker = (rawSym?: string, forceTail = false) => {
        if (disposed) return;
        const cleanTicker = normalizeVelaTickerKey(rawSym || initialVelaSymbol || 'XAUUSD');
        void provider
          .ensureTimeframeHistoryHydrated(cleanTicker, '5', forceTail)
          .then((m5Bars) => {
            if (disposed || m5Bars.length < 45) return;
            evaluateAndPublishBackgroundM5Snapshot({
              bars: m5Bars,
              ticker: cleanTicker,
              settings: smcSnrSettingsRef.current,
              dismissedIds: new Set(dismissedSignalIdsRef.current),
            });
            if (snrSndEnabledRef.current) {
              evaluateAndPublishBackgroundM5SnrSnapshot({
                bars: m5Bars,
                ticker: cleanTicker,
                settings: snrSndSettingsRef.current,
                dismissedIds: new Set(snrDismissedIdsRef.current),
              });
            }
            if (microStepEnabledRef.current) {
              evaluateAndPublishBackgroundM5MicroStepSnapshot({
                bars: m5Bars,
                ticker: cleanTicker,
                settings: microStepSettingsRef.current,
                dismissedIds: new Set(microStepDismissedIdsRef.current),
              });
            }
          })
          .catch(() => {
            // background hydration errors are non-fatal
          });

        if (cryptoEnabledRef.current) {
          void provider
            .ensureTimeframeHistoryHydrated(cleanTicker, DEFAULT_CRYPTO_EXEC_TIMEFRAME, forceTail)
            .then((cryptoBars) => {
              if (disposed || cryptoBars.length < 160) return;
              evaluateAndPublishBackgroundCryptoSnapshot({
                bars: cryptoBars,
                ticker: cleanTicker,
                timeframe: DEFAULT_CRYPTO_EXEC_TIMEFRAME,
                settings: cryptoSettingsRef.current,
                dismissedIds: new Set(cryptoDismissedIdsRef.current),
              });
            })
            .catch(() => {
              // background crypto M30 hydration errors are non-fatal
            });
        }
      };

      const wireCellLifecycle = (cellChart: Vela) => {
        const ensureChartDepth = () => {
          try {
            const curBars = cellChart.market?.bars ?? 0;
            if (curBars < TARGET_DEEP_BARS) {
              void cellChart.setMarket({ bars: TARGET_DEEP_BARS });
            }
          } catch {
            // ignore mid-transition errors
          }
        };

        ensureChartDepth();
        syncSessionIndicatorOnChart(
          cellChart,
          sessionsEnabledRef.current,
          sessionSettingsRef.current
        );
        syncSmcSnrIndicatorOnChart(
          cellChart,
          smcSnrEnabledRef.current,
          smcSnrSettingsRef.current,
          dismissedSignalIdsRef.current,
          smcSnrRevisionRef.current
        );
        syncSnrSndIndicatorOnChart(
          cellChart,
          snrSndEnabledRef.current,
          snrSndSettingsRef.current,
          snrDismissedIdsRef.current,
          snrSndRevisionRef.current
        );
        syncMicroStepIndicatorOnChart(
          cellChart,
          microStepEnabledRef.current,
          microStepSettingsRef.current,
          microStepDismissedIdsRef.current,
          microStepRevisionRef.current
        );
        syncCryptoVwapFibIndicatorOnChart(
          cellChart,
          cryptoEnabledRef.current,
          cryptoSettingsRef.current,
          cryptoDismissedIdsRef.current,
          cryptoRevisionRef.current
        );

        const syncToolbarStatesFromChart = () => {
          if (disposed) return;
          try {
            const types = new Set(cellChart.indicators().map((h) => h.nativeType));
            const hasSmc = types.has(VELA_SMC_SNR_INDICATOR_TYPE);
            if (hasSmc !== smcSnrEnabledRef.current) {
              saveVelaSmcSnrEnabled(hasSmc);
              setSmcSnrEnabled(hasSmc);
              if (!hasSmc) setSmcSnrSettingsOpen(false);
            }
            const hasSnr = types.has(VELA_SNR_SND_INDICATOR_TYPE);
            if (hasSnr !== snrSndEnabledRef.current) {
              saveVelaSnrSndEnabled(hasSnr);
              setSnrSndEnabled(hasSnr);
              if (!hasSnr) setSnrSndSettingsOpen(false);
            }
            const hasStep = types.has(VELA_MICRO_STEP_INDICATOR_TYPE);
            if (hasStep !== microStepEnabledRef.current) {
              saveVelaMicroStepEnabled(hasStep);
              setMicroStepEnabled(hasStep);
              if (!hasStep) setMicroStepSettingsOpen(false);
            }
            const hasCrypto = types.has(VELA_CRYPTO_VWAP_FIB_INDICATOR_TYPE);
            if (hasCrypto !== cryptoEnabledRef.current) {
              saveVelaCryptoVwapFibEnabled(hasCrypto);
              setCryptoVwapFibEnabled(hasCrypto);
              if (!hasCrypto) setCryptoVwapFibSettingsOpen(false);
            }
            const hasSess = types.has(VELA_SESSIONS_INDICATOR_TYPE);
            if (hasSess !== sessionsEnabledRef.current) {
              saveSessionsEnabled(hasSess);
              setSessionsEnabled(hasSess);
              if (!hasSess) setSessionSettingsOpen(false);
            }
          } catch {
            // ignore mid-teardown reads
          }
        };

        unsubs.push(
          cellChart.on('indicator:added', syncToolbarStatesFromChart),
          cellChart.on('indicator:removed', syncToolbarStatesFromChart)
        );

        const onDrawingChanged = () => {
          if (disposed) return;
          const activeCellChart = workspaceRef.current?.active?.chart;
          if (!activeCellChart || activeCellChart === cellChart || workspace.cells().length === 1) {
            scheduleVelaDrawingSyncRef.current(cellChart.market?.symbol);
          }
        };

        unsubs.push(
          cellChart.on('drawing:created', onDrawingChanged),
          cellChart.on('drawing:edited', onDrawingChanged),
          cellChart.on('drawing:removed', onDrawingChanged),
          cellChart.on('drawing:replaced', onDrawingChanged),
          cellChart.on('drawing:history', onDrawingChanged)
        );

        unsubs.push(
          cellChart.on('market:changed', () => {
            if (disposed) return;
            ensureChartDepth();
            const activeCellChart = workspaceRef.current?.active?.chart;
            if (!activeCellChart || activeCellChart === cellChart || workspace.cells().length === 1) {
              syncActiveTickerFromChart(cellChart.market?.symbol);
              scheduleVelaDrawingSyncRef.current(cellChart.market?.symbol);
            }
            const tf = cellChart.market?.timeframe ?? '5';
            if (tf !== '5') {
              syncBackgroundM5ForTicker(cellChart.market?.symbol, true);
            }
          })
        );
      };

      for (const cell of workspace.cells()) {
        wireCellLifecycle(cell.chart);
      }

      // Keep M5 2-week+ archive & setup evaluator fed when the chart starts or switches to M15/1H/4H.
      // When already mounted on M5, the active chart's own getBars() hydrates M5 without duplicating API calls.
      const mountedTf = workspace.active?.chart.market?.timeframe ?? initialVelaTimeframe;
      if (mountedTf !== '5') {
        syncBackgroundM5ForTicker(workspace.active?.chart.market?.symbol || initialVelaSymbol);
      }
      bgM5Timer = setInterval(() => {
        if (disposed) return;
        if (typeof document !== 'undefined' && document.hidden) return;
        const activeChart = workspaceRef.current?.active?.chart;
        const tf = activeChart?.market?.timeframe ?? '5';
        if (tf !== '5' && !workspaceRef.current?.replay.state.active) {
          syncBackgroundM5ForTicker(activeChart?.market?.symbol || initialVelaSymbol, true);
        }
      }, 60_000);

      unsubs.push(
        workspace.on('cell:created', ({ id }) => {
          if (disposed) return;
          const cell = workspace.cell(id);
          if (cell) {
            wireCellLifecycle(cell.chart);
          }
        })
      );

      unsubs.push(
        workspace.on('layout:changed', (payload) => {
          if (!disposed && payload?.layout) {
            setActiveLayout(payload.layout);
          }
        })
      );

      const syncReplay = () => {
        if (!disposed) {
          const st = workspace.replay.state;
          provider.setReplayActive(Boolean(st.active));
          setReplayState({ ...st });
          if (st.active && followLockRef.current && !isPickingCutPointRef.current) {
            syncFollowViewport(st.cursorTime);
          }
        }
      };
      unsubs.push(workspace.replay.on('replay:start', syncReplay));
      unsubs.push(workspace.replay.on('replay:step', syncReplay));
      unsubs.push(workspace.replay.on('replay:tick', syncReplay));
      unsubs.push(workspace.replay.on('replay:play', syncReplay));
      unsubs.push(workspace.replay.on('replay:pause', syncReplay));
      unsubs.push(
        workspace.replay.on('replay:end', () => {
          if (!disposed) {
            provider.setReplayActive(false);
            setIsPickingCutPoint(false);
            for (const cell of workspace.cells()) {
              applyFollowPriceScale(cell.chart, false);
            }
            setReplayState({ ...workspace.replay.state });
          }
        })
      );

      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => {
          if (!disposed && workspaceRef.current) {
            try {
              workspaceRef.current.resize();
            } catch {
              // ignore resize race during teardown
            }
          }
        });
        resizeObserver.observe(host);
      }
    } catch (err: any) {
      const message =
        err instanceof Error ? err.message : String(err || 'Vela initialization error');
      console.error('[VelaReplay] Workspace initialization failed:', err);
      setInitError(message);
    }

    return () => {
      disposed = true;
      providerRef.current = null;
      if (bgM5Timer) {
        clearInterval(bgM5Timer);
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      for (const unsub of unsubs) {
        try {
          unsub();
        } catch {
          // ignore
        }
      }
      if (workspaceRef.current) {
        try {
          workspaceRef.current.destroy();
        } catch {
          // ignore teardown errors
        }
        workspaceRef.current = null;
      }
      if (host) {
        host.innerHTML = '';
      }
    };
    // Theme updates are synced live in the dedicated effect below to avoid rebuilding the chart.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [backend, feedPreference, reloadNonce]);

  // Subscribe to live SMC/SNR + Win Rate snapshots emitted by the native Vela indicator & background M5 keeper
  // Strictly isolated by activeTickerRef so switching pairs never mixes WR across symbols.
  useEffect(() => {
    const unsubMain = subscribeVelaSmcSnrSnapshot((snap) => {
      if (normalizeVelaTickerKey(snap.ticker) !== activeTickerRef.current) return;
      setSmcSnrSnapshot(snap);
      if (snap.isSimMode) setXauSimState(loadXauSimState());
    });
    const unsubM5 = subscribeM5VelaSnapshot((snap) => {
      if (normalizeVelaTickerKey(snap.ticker) !== activeTickerRef.current) return;
      setM5Snapshot(snap);
      if (snap.isSimMode) setXauSimState(loadXauSimState());
    });
    const unsubSnrMain = subscribeVelaSnrSndSnapshot((snap) => {
      if (normalizeVelaTickerKey(snap.ticker) !== activeTickerRef.current) return;
      setSnrSndSnapshot(snap);
      if (snap.isSimMode) setXauSimState(loadXauSimState());
    });
    const unsubSnrM5 = subscribeM5VelaSnrSnapshot((snap) => {
      if (normalizeVelaTickerKey(snap.ticker) !== activeTickerRef.current) return;
      setSnrM5Snapshot(snap);
      if (snap.isSimMode) setXauSimState(loadXauSimState());
    });
    const unsubStepMain = subscribeVelaMicroStepSnapshot((snap) => {
      if (normalizeVelaTickerKey(snap.ticker) !== activeTickerRef.current) return;
      setMicroStepSnapshot(snap);
    });
    const unsubStepM5 = subscribeM5VelaMicroStepSnapshot((snap) => {
      if (normalizeVelaTickerKey(snap.ticker) !== activeTickerRef.current) return;
      setMicroStepM5Snapshot(snap);
    });
    const unsubCryptoMain = subscribeVelaCryptoVwapFibSnapshot((snap) => {
      if (normalizeVelaTickerKey(snap.ticker) !== activeTickerRef.current) return;
      setCryptoSnapshot(snap);
      if (snap.isSimMode) setBtcSimState(loadBtcSimState());
    });
    const unsubCryptoBg = subscribeBgVelaCryptoVwapFibSnapshot((snap) => {
      if (normalizeVelaTickerKey(snap.ticker) !== activeTickerRef.current) return;
      setCryptoBgSnapshot(snap);
      if (snap.isSimMode) setBtcSimState(loadBtcSimState());
    });
    return () => {
      unsubMain();
      unsubM5();
      unsubSnrMain();
      unsubSnrM5();
      unsubStepMain();
      unsubStepM5();
      unsubCryptoMain();
      unsubCryptoBg();
    };
  }, []);

  // Push external MarketChartView symbol/interval prop changes into the active Vela chart cell
  useEffect(() => {
    const symbolChanged = prevPropSymbolRef.current !== initialVelaSymbol;
    const intervalChanged = prevPropIntervalRef.current !== initialVelaTimeframe;
    if (!symbolChanged && !intervalChanged) return;
    prevPropSymbolRef.current = initialVelaSymbol;
    prevPropIntervalRef.current = initialVelaTimeframe;

    if (symbolChanged) {
      const nextSym = normalizeVelaTickerKey(initialVelaSymbol);
      activeTickerRef.current = nextSym;
      setChartTicker(nextSym);
      setSmcSnrSnapshot(getLatestVelaSmcSnrSnapshot(nextSym));
      setM5Snapshot(getLatestM5VelaSnapshot(nextSym));
      setSnrSndSnapshot(getLatestVelaSnrSndSnapshot(nextSym));
      setSnrM5Snapshot(getLatestM5VelaSnrSnapshot(nextSym));
      setMicroStepSnapshot(getLatestVelaMicroStepSnapshot(nextSym));
      setMicroStepM5Snapshot(getLatestM5VelaMicroStepSnapshot(nextSym));
      setCryptoSnapshot(getLatestVelaCryptoVwapFibSnapshot(nextSym));
      setCryptoBgSnapshot(getLatestBgVelaCryptoSnapshot(nextSym));
    }

    const activeChart = workspaceRef.current?.active?.chart;
    if (!activeChart) return;
    try {
      void activeChart.setMarket({
        symbol: initialVelaSymbol,
        timeframe: initialVelaTimeframe,
        bars: 5000,
      });
    } catch {
      // ignore if chart is mid-teardown
    }
  }, [initialVelaSymbol, initialVelaTimeframe]);

  // Reload Vela cleanly when Offline Mode or Twelve Data API key changes,
  // and live-refresh SMC/SNR overlay whenever Signal page mode/offset/signals change
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const triggerReload = () => setReloadNonce((n) => n + 1);
    const triggerSmcSnrRefresh = () => {
      if (smcSnrEnabledRef.current) {
        pushSmcSnrToAllCells(
          true,
          smcSnrSettingsRef.current,
          dismissedSignalIdsRef.current
        );
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (
        e.key === NEWS_CYCLE_OFFLINE_MODE_STORAGE_KEY ||
        e.key === TWELVE_DATA_API_KEY_STORAGE_KEY
      ) {
        triggerReload();
      } else if (
        e.key === SIGNAL_STRATEGY_MODE_STORAGE_KEY ||
        e.key === MT5_PRICE_OFFSET_STORAGE_KEY ||
        e.key === TRADING_CONFLUENCE_MODE_STORAGE_KEY ||
        e.key === 'tradevault_smc_offline_signals_v1'
      ) {
        triggerSmcSnrRefresh();
      }
    };
    window.addEventListener(NEWS_CYCLE_OFFLINE_MODE_CHANGE_EVENT, triggerReload);
    window.addEventListener(TWELVE_DATA_KEY_CHANGE_EVENT, triggerReload);
    window.addEventListener(SIGNAL_STRATEGY_MODE_CHANGE_EVENT, triggerSmcSnrRefresh);
    window.addEventListener(MT5_PRICE_OFFSET_CHANGE_EVENT, triggerSmcSnrRefresh);
    window.addEventListener(TRADING_CONFLUENCE_MODE_CHANGE_EVENT, triggerSmcSnrRefresh);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(NEWS_CYCLE_OFFLINE_MODE_CHANGE_EVENT, triggerReload);
      window.removeEventListener(TWELVE_DATA_KEY_CHANGE_EVENT, triggerReload);
      window.removeEventListener(SIGNAL_STRATEGY_MODE_CHANGE_EVENT, triggerSmcSnrRefresh);
      window.removeEventListener(MT5_PRICE_OFFSET_CHANGE_EVENT, triggerSmcSnrRefresh);
      window.removeEventListener(TRADING_CONFLUENCE_MODE_CHANGE_EVENT, triggerSmcSnrRefresh);
      window.removeEventListener('storage', handleStorage);
    };
  }, [pushSmcSnrToAllCells]);

  // Click-to-cut bar picker when Bar Replay cut mode is armed
  useEffect(() => {
    if (!isPickingCutPoint) return;
    const ws = workspaceRef.current;
    if (!ws) return;

    const cleanups: Array<() => void> = [];
    for (const cell of ws.cells()) {
      const off = cell.chart.renderer.onClick((ev) => {
        if (ev && typeof ev.time === 'number' && Number.isFinite(ev.time)) {
          void startReplayAtTimestamp(ev.time);
        }
      });
      cleanups.push(off);
    }

    return () => {
      for (const off of cleanups) {
        try {
          off();
        } catch {
          // ignore
        }
      }
    };
  }, [isPickingCutPoint, activeLayout, startReplayAtTimestamp]);

  // Enforce Replay Follow Lock: lock price scale to candles only (priceOnly: true, freePan: false),
  // prevent 1-pointer horizontal/vertical pan from breaking follow, and keep pinch/wheel zoom smooth.
  useEffect(() => {
    const ws = workspaceRef.current;
    const host = hostRef.current;
    const locked = replayState.active && followLock && !isPickingCutPoint;

    if (ws) {
      for (const cell of ws.cells()) {
        applyFollowPriceScale(cell.chart, locked);
      }
      if (locked) {
        syncFollowViewport(ws.replay.state.cursorTime);
      }
    }

    if (!locked || !host) return;

    const activePointers = new Map<number, { startX: number; startY: number; x: number; y: number }>();
    let pinchStartDist = 0;
    let pinchStartSpan = followSpanBarsRef.current;
    const DRAG_SLOP = 5;

    const isCanvasTarget = (target: EventTarget | null): boolean =>
      target instanceof HTMLElement && target.tagName === 'CANVAS';

    const onPointerDown = (e: PointerEvent) => {
      if (!isCanvasTarget(e.target)) return;
      activePointers.set(e.pointerId, {
        startX: e.clientX,
        startY: e.clientY,
        x: e.clientX,
        y: e.clientY,
      });
      if (activePointers.size === 2) {
        const [a, b] = Array.from(activePointers.values());
        pinchStartDist = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
        pinchStartSpan = followSpanBarsRef.current;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const tracked = activePointers.get(e.pointerId);
      if (!tracked) return;
      tracked.x = e.clientX;
      tracked.y = e.clientY;

      if (activePointers.size >= 2) {
        const [a, b] = Array.from(activePointers.values());
        const dist = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
        if (pinchStartDist > 0) {
          followSpanBarsRef.current = clampFollowBars(pinchStartSpan * (pinchStartDist / dist));
          syncFollowViewport();
        }
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      const moved = Math.hypot(e.clientX - tracked.startX, e.clientY - tracked.startY);
      if (moved > DRAG_SLOP) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const onPointerEnd = (e: PointerEvent) => {
      activePointers.delete(e.pointerId);
      if (activePointers.size < 2) {
        pinchStartDist = 0;
      }
    };

    const onWheel = (e: WheelEvent) => {
      if (!isCanvasTarget(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.deltaY === 0) return;
      const factor = Math.exp(e.deltaY * 0.0018);
      followSpanBarsRef.current = clampFollowBars(followSpanBarsRef.current * factor);
      syncFollowViewport();
    };

    host.addEventListener('pointerdown', onPointerDown, true);
    host.addEventListener('pointermove', onPointerMove, { capture: true, passive: false });
    host.addEventListener('pointerup', onPointerEnd, true);
    host.addEventListener('pointercancel', onPointerEnd, true);
    host.addEventListener('wheel', onWheel, { capture: true, passive: false });

    return () => {
      host.removeEventListener('pointerdown', onPointerDown, true);
      host.removeEventListener('pointermove', onPointerMove, true);
      host.removeEventListener('pointerup', onPointerEnd, true);
      host.removeEventListener('pointercancel', onPointerEnd, true);
      host.removeEventListener('wheel', onWheel, true);
    };
  }, [replayState.active, followLock, isPickingCutPoint, activeLayout, applyFollowPriceScale, syncFollowViewport]);

  // Live theme sync without tearing down the Vela workspace
  useEffect(() => {
    const ws = workspaceRef.current;
    if (!ws) return;
    try {
      ws.setTheme(isDark ? 'dark' : 'light');
    } catch {
      // ignore if workspace is mid-transition
    }
  }, [isDark]);

  // Clean unboxed feed caption (Zero-Pill discipline)
  const feedCaption = useMemo(() => {
    if (!feedStatus) {
      return {
        source: tr('Memuat data', 'Loading data'),
        detail: null as string | null,
        isError: false,
      };
    }
    if (feedStatus.source === 'twelvedata') {
      return {
        source: 'TwelveData',
        detail: `${feedStatus.barCount} ${tr('bar', 'bars')}`,
        isError: false,
      };
    }
    if (feedStatus.source === 'binance') {
      return {
        source: feedStatus.note ? 'Binance Fallback' : 'Binance',
        detail: `${feedStatus.barCount} ${tr('bar', 'bars')}`,
        isError: false,
      };
    }
    if (feedStatus.source === 'indexeddb') {
      return {
        source: tr('Arsip 6B', '6M Archive'),
        detail: `${feedStatus.barCount.toLocaleString()} ${tr('bar', 'bars')}`,
        isError: false,
      };
    }
    if (feedStatus.source === 'cache') {
      return {
        source: tr('Cache Offline', 'Offline Cache'),
        detail: `${feedStatus.barCount} ${tr('bar', 'bars')}`,
        isError: false,
      };
    }
    return {
      source: tr('Data tidak tersedia', 'Data unavailable'),
      detail: null,
      isError: true,
    };
  }, [feedStatus, tr]);

  return (
    <div
      data-testid="vela-beta-chart-overlay"
      className="absolute inset-0 z-15 flex flex-col w-full h-full min-h-0 min-w-0 bg-white dark:bg-[#050607] text-[#0F172A] dark:text-[#F2F4F7] overflow-hidden"
      style={{ touchAction: 'auto' }}
    >
      {/* Active Replay Single-Line Transport Dock (Strictly 1 crisp row on mobile & desktop) */}
      {replayState.active && (
        <div
          data-testid="vela-replay-toolbar"
          className="relative shrink-0 h-9 px-2 sm:px-3 bg-white dark:bg-[#0B0D11] border-b border-[#E4E4E7] dark:border-[#20252D] flex items-center justify-between gap-1.5 text-[11px] select-none z-25"
        >
          {/* Left: Optional restore header, Play/Pause, +1, Speed */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            {headerHidden && onToggleHeaderHidden && (
              <button
                type="button"
                data-testid="vela-replay-show-header"
                onClick={onToggleHeaderHidden}
                aria-label={tr('Tampilkan bar atas', 'Show top bar')}
                title={tr('Tampilkan bar pair & mode chart', 'Show pair & mode header')}
                className="inline-flex items-center justify-center h-7 w-6 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#101318] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer touch-manipulation shrink-0"
              >
                <ChevronDown className="h-3.5 w-3.5 stroke-[1.75]" />
              </button>
            )}

            <button
              type="button"
              data-testid="vela-replay-play-pause"
              onClick={handleReplayPlayPause}
              aria-label={replayState.playing ? 'Pause' : 'Play'}
              className="inline-flex items-center justify-center gap-1 h-7 w-8 sm:w-auto sm:px-2.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white dark:bg-[#F2F4F7] dark:hover:bg-white dark:text-[#050607] font-medium cursor-pointer touch-manipulation whitespace-nowrap shrink-0"
            >
              {replayState.playing ? (
                <>
                  <Pause className="h-3.5 w-3.5 stroke-[1.75]" />
                  <span className="hidden sm:inline">Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 stroke-[1.75]" />
                  <span className="hidden sm:inline">Play</span>
                </>
              )}
            </button>

            <button
              type="button"
              data-testid="vela-replay-step"
              onClick={handleReplayStep}
              className="inline-flex items-center gap-0.5 h-7 px-1.5 sm:px-2 rounded-lg bg-[#FAFAFA] dark:bg-[#101318] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] border border-[#E4E4E7] dark:border-[#20252D] text-[#0F172A] dark:text-[#F2F4F7] font-mono-numbers tabular-nums font-medium cursor-pointer touch-manipulation shrink-0"
              title={tr('Maju 1 candle berikutnya', 'Step forward 1 bar')}
            >
              <SkipForward className="h-3 w-3 stroke-[1.75]" />
              <span>+1</span>
            </button>

            {/* Mobile compact speed dropdown button */}
            <button
              type="button"
              data-testid="vela-replay-speed-toggle"
              onClick={() => setSpeedPopoverOpen((prev) => !prev)}
              aria-expanded={speedPopoverOpen}
              aria-label={tr('Kecepatan replay', 'Replay speed')}
              className={`md:hidden inline-flex items-center gap-0.5 h-7 px-1.5 rounded-lg border font-mono-numbers tabular-nums text-[10.5px] font-medium cursor-pointer touch-manipulation shrink-0 transition-colors ${
                speedPopoverOpen
                  ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                  : 'bg-[#FAFAFA] dark:bg-[#101318] border-[#E4E4E7] dark:border-[#20252D] text-[#0F172A] dark:text-[#F2F4F7]'
              }`}
            >
              <span>{currentReplaySpeedLabel}</span>
              <ChevronDown className="h-2.5 w-2.5 stroke-[2]" />
            </button>

            {/* Desktop/tablet inline speed segmented strip */}
            <div className="hidden md:flex items-center p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D] shrink-0">
              {REPLAY_SPEEDS.map((spd) => (
                <button
                  key={spd.label}
                  type="button"
                  onClick={() => handleReplaySpeedChange(spd.ms)}
                  className={`h-6 px-2 rounded-md text-[10px] font-medium font-mono-numbers tabular-nums cursor-pointer touch-manipulation transition-colors ${
                    replaySpeedMs === spd.ms
                      ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none'
                      : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                  }`}
                >
                  {spd.label}
                </button>
              ))}
            </div>
          </div>

          {/* Middle: Compact replay progress */}
          <div className="flex items-center gap-1 min-w-0 font-mono-numbers tabular-nums text-[10px] sm:text-[11px] text-[#526071] dark:text-[#929BA9]">
            <span className="hidden sm:inline font-medium text-[#0F172A] dark:text-[#F2F4F7] whitespace-nowrap truncate">
              {formatReplayCursorWib(replayState.cursorTime, isEn)}
            </span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span className="whitespace-nowrap sm:hidden">{replayState.remaining}b</span>
            <span className="whitespace-nowrap hidden sm:inline">
              {tr(`Sisa ${replayState.remaining} bar`, `${replayState.remaining} bars left`)}
            </span>
          </div>

          {/* Right: Follow lock (+ desktop zoom), Tools drawer toggle, Stop */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <div className="inline-flex items-center h-7 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#101318] overflow-hidden shrink-0">
              <button
                type="button"
                data-testid="vela-replay-follow-lock"
                onClick={handleToggleFollowLock}
                aria-label={tr('Kunci ikuti candle aktif', 'Follow active candle lock')}
                title={
                  followLock
                    ? tr(
                        'Kamera terkunci mengikuti candle aktif. Ketuk untuk pan bebas.',
                        'Camera locked to active bar. Tap for free pan.'
                      )
                    : tr(
                        'Aktifkan kunci kamera mengikuti candle aktif',
                        'Enable camera follow lock on active bar'
                      )
                }
                className={`inline-flex items-center justify-center gap-1 h-full w-7 sm:w-auto sm:px-2 text-[10.5px] font-medium transition-colors cursor-pointer touch-manipulation whitespace-nowrap ${
                  followLock
                    ? 'bg-[#0F172A] text-white dark:bg-[#F2F4F7] dark:text-[#050607]'
                    : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                }`}
              >
                {followLock ? (
                  <Lock className="h-3 w-3 stroke-[1.75] shrink-0" />
                ) : (
                  <Unlock className="h-3 w-3 stroke-[1.75] shrink-0" />
                )}
                <span className="hidden sm:inline">Follow</span>
              </button>
              <button
                type="button"
                data-testid="vela-replay-zoom-out"
                onClick={() => handleFollowZoom(1.28)}
                aria-label={tr('Perkecil candle', 'Zoom out candles')}
                title={tr('Zoom out candle', 'Zoom out candles')}
                className="hidden sm:inline-flex items-center justify-center h-full w-6 border-l border-[#E4E4E7] dark:border-[#20252D] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] cursor-pointer touch-manipulation"
              >
                <ZoomOut className="h-3 w-3 stroke-[1.75]" />
              </button>
              <button
                type="button"
                data-testid="vela-replay-zoom-in"
                onClick={() => handleFollowZoom(0.78)}
                aria-label={tr('Perbesar candle', 'Zoom in candles')}
                title={tr('Zoom in candle', 'Zoom in candles')}
                className="hidden sm:inline-flex items-center justify-center h-full w-6 border-l border-[#E4E4E7] dark:border-[#20252D] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] cursor-pointer touch-manipulation"
              >
                <ZoomIn className="h-3 w-3 stroke-[1.75]" />
              </button>
            </div>

            <button
              type="button"
              data-testid="vela-replay-tools-toggle"
              onClick={() => {
                setSpeedPopoverOpen(false);
                setReplayToolsOpen((prev) => !prev);
              }}
              aria-expanded={replayToolsOpen}
              aria-label={tr('Tampilkan alat indikator & waktu', 'Toggle indicator tools & time')}
              title={tr('Buka SMC / SNR / Sesi / Total / Pilih Candle', 'Show SMC / SNR / Sessions / Total / Pick Bar')}
              className={`inline-flex items-center justify-center h-7 w-7 rounded-lg border transition-colors cursor-pointer touch-manipulation shrink-0 ${
                replayToolsOpen
                  ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                  : 'bg-[#FAFAFA] dark:bg-[#101318] border-[#E4E4E7] dark:border-[#20252D] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
              }`}
            >
              <SlidersHorizontal className="h-3 w-3 stroke-[1.75]" />
            </button>

            <button
              type="button"
              data-testid="vela-replay-stop"
              onClick={handleReplayStop}
              aria-label={tr('Selesai Replay', 'Stop Replay')}
              className="inline-flex items-center justify-center gap-1 h-7 w-7 sm:w-auto sm:px-2 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] text-[#E11D48] dark:text-[#E05260] font-medium cursor-pointer touch-manipulation whitespace-nowrap shrink-0"
            >
              <Square className="h-2.5 w-2.5 fill-current" />
              <span className="hidden sm:inline">{tr('Stop', 'Stop')}</span>
            </button>
          </div>

          {/* Mobile Speed Picker Popover */}
          {speedPopoverOpen && (
            <div className="md:hidden absolute top-full left-2 right-2 mt-1 z-30 p-1 rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-lg flex items-center justify-between gap-0.5">
              {REPLAY_SPEEDS.map((spd) => (
                <button
                  key={spd.label}
                  type="button"
                  onClick={() => {
                    handleReplaySpeedChange(spd.ms);
                    setSpeedPopoverOpen(false);
                  }}
                  className={`flex-1 h-7 rounded-lg text-[10.5px] font-medium font-mono-numbers tabular-nums cursor-pointer touch-manipulation transition-colors ${
                    replaySpeedMs === spd.ms
                      ? 'bg-[#0F172A] text-white dark:bg-[#F2F4F7] dark:text-[#050607]'
                      : 'text-[#526071] dark:text-[#929BA9] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22]'
                  }`}
                >
                  {spd.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Minimalist Architectural Workspace Strip (shown when idle & not collapsed, or expanded via Tools button in active Replay) */}
      {((!replayState.active && !idleToolsCollapsed) || (replayState.active && replayToolsOpen)) && (
        <div
          data-testid="vela-beta-control-strip"
          className="shrink-0 h-8 px-2.5 sm:px-4 bg-[#FAFAFA] dark:bg-[#0C0F14] border-b border-[#E4E4E7] dark:border-[#20252D] flex items-center justify-between gap-2 text-xs select-none"
        >
          {/* Left: Quiet Unboxed Feed Metadata (desktop/tablet only when idle so mobile buttons never clip) */}
          <div
            data-testid="vela-beta-feed-status"
            className="hidden sm:flex items-center gap-1.5 min-w-0 text-[11px] text-[#526071] dark:text-[#929BA9] truncate"
            title={
              feedStatus
                ? `${feedStatus.ticker} (${feedStatus.timeframe}) · ${feedCaption.source}${feedStatus.note ? ` · ${feedStatus.note}` : ''}`
                : undefined
            }
          >
            <span
              className={`font-medium truncate ${
                feedCaption.isError
                  ? 'text-[#E11D48] dark:text-[#E05260]'
                  : 'text-[#0F172A] dark:text-[#F2F4F7]'
              }`}
            >
              {feedCaption.source}
            </span>
            {feedCaption.detail && (
              <>
                <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#333B48]">
                  ·
                </span>
                <span className="font-mono-numbers tabular-nums whitespace-nowrap">
                  {feedCaption.detail}
                </span>
              </>
            )}
            {feedStatus?.ticker && (
              <span className="hidden md:inline font-mono-numbers tabular-nums text-[#94A3B8] dark:text-[#64748B] truncate">
                · {feedStatus.ticker}
              </span>
            )}
          </div>

          {/* Right/Full on mobile: Focused Monochrome Action Controls */}
          <div className="flex items-center justify-start sm:justify-end gap-1.5 w-full sm:w-auto overflow-x-auto no-scrollbar">
            {/* SMC Indicator Split Toggle + Settings */}
            <div className="inline-flex items-center h-6 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] overflow-hidden shrink-0">
              <button
                type="button"
                data-testid="vela-smc-snr-toggle"
                onClick={handleToggleSmcSnr}
                title={tr(
                  'Tampilkan atau sembunyikan indikator SMC (OB M15/M5 & FVG), kotak posisi RR & Win Rate',
                  'Toggle Pure SMC (M15/M5 OB & FVG), RR position boxes & Win Rate overlay'
                )}
                className={`inline-flex items-center gap-1 h-full px-1.5 sm:px-2 text-[10.5px] font-medium transition-colors cursor-pointer touch-manipulation whitespace-nowrap ${
                  smcSnrEnabled
                    ? 'bg-[#0F172A] text-white dark:bg-[#F2F4F7] dark:text-[#050607]'
                    : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                }`}
              >
                <Layers className="h-3 w-3 stroke-[1.75] shrink-0" />
                <span>SMC</span>
              </button>
              <button
                type="button"
                data-testid="vela-smc-snr-settings-button"
                onClick={() => {
                  setWorkspaceOptionsOpen(false);
                  setSessionSettingsOpen(false);
                  setSnrSndSettingsOpen(false);
                  setMicroStepSettingsOpen(false);
                  setCryptoVwapFibSettingsOpen(false);
                  setMt5BridgePanelOpen(false);
                  setBtcSimPanelOpen(false);
                  setXauSimPanelOpen(false);
                  setSmcSnrSettingsOpen((prev) => !prev);
                }}
                aria-label={tr('Pengaturan SMC & kelola sinyal', 'SMC settings & signal manager')}
                title={tr(
                  'Filter Tier A+/B/HR, warna, target TP2, Replay WR & hapus sinyal manual',
                  'Filter A+/B/HR tiers, colors, TP2 target, Replay WR & delete signals'
                )}
                className={`inline-flex items-center justify-center h-full w-5 sm:w-6 border-l border-[#E4E4E7] dark:border-[#20252D] transition-colors cursor-pointer touch-manipulation ${
                  smcSnrSettingsOpen
                    ? 'bg-[#F4F4F5] dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7]'
                    : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22]'
                }`}
              >
                <Settings2 className="h-3 w-3 stroke-[1.75]" />
              </button>
            </div>

            {/* Standalone SNR/SND Indicator Split Toggle + Settings */}
            <div className="inline-flex items-center h-6 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] overflow-hidden shrink-0">
              <button
                type="button"
                data-testid="vela-snr-snd-toggle"
                onClick={handleToggleSnrSnd}
                title={tr(
                  'Indikator SNR/SND terpisah (Support/Resistance, RBS/SBR, SFP & WR sendiri)',
                  'Standalone SNR/SND indicator (S/R zones, RBS/SBR flips, SFP & separate WR)'
                )}
                className={`inline-flex items-center gap-1 h-full px-1.5 sm:px-2 text-[10.5px] font-medium transition-colors cursor-pointer touch-manipulation whitespace-nowrap ${
                  snrSndEnabled
                    ? 'bg-[#0F172A] text-white dark:bg-[#F2F4F7] dark:text-[#050607]'
                    : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                }`}
              >
                <Activity className="h-3 w-3 stroke-[1.75] shrink-0" />
                <span>SNR</span>
              </button>
              <button
                type="button"
                data-testid="vela-snr-snd-settings-button"
                onClick={() => {
                  setWorkspaceOptionsOpen(false);
                  setSessionSettingsOpen(false);
                  setSmcSnrSettingsOpen(false);
                  setMicroStepSettingsOpen(false);
                  setCryptoVwapFibSettingsOpen(false);
                  setMt5BridgePanelOpen(false);
                  setBtcSimPanelOpen(false);
                  setXauSimPanelOpen(false);
                  setSnrSndSettingsOpen((prev) => !prev);
                }}
                aria-label={tr('Pengaturan SNR/SND & kelola sinyal', 'SNR/SND settings & signal manager')}
                title={tr(
                  'Atur Bounce/Flip/SFP, minimal sentuhan, filter sideways & WR SNR',
                  'Configure Bounce/Flip/SFP, min touches, sideways filter & SNR WR'
                )}
                className={`inline-flex items-center justify-center h-full w-5 sm:w-6 border-l border-[#E4E4E7] dark:border-[#20252D] transition-colors cursor-pointer touch-manipulation ${
                  snrSndSettingsOpen
                    ? 'bg-[#F4F4F5] dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7]'
                    : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22]'
                }`}
              >
                <Settings2 className="h-3 w-3 stroke-[1.75]" />
              </button>
            </div>

            {/* Standalone Micro-Step Scalper Split Toggle + Settings */}
            <div className="inline-flex items-center h-6 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] overflow-hidden shrink-0">
              <button
                type="button"
                data-testid="vela-micro-step-toggle"
                onClick={handleToggleMicroStep}
                title={tr(
                  'Indikator Micro-Step Scalper (20–50 pips SL/TP sekuensial, frekuensi tinggi tanpa hedging/grid)',
                  'Standalone Micro-Step Scalper (tight 20–50 pips sequential SL/TP, high frequency, no hedging/grid)'
                )}
                className={`inline-flex items-center gap-1 h-full px-1.5 sm:px-2 text-[10.5px] font-medium transition-colors cursor-pointer touch-manipulation whitespace-nowrap ${
                  microStepEnabled
                    ? 'bg-[#0F172A] text-white dark:bg-[#F2F4F7] dark:text-[#050607]'
                    : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                }`}
              >
                <Zap className="h-3 w-3 stroke-[1.75] shrink-0" />
                <span>Step</span>
              </button>
              <button
                type="button"
                data-testid="vela-micro-step-settings-button"
                onClick={() => {
                  setWorkspaceOptionsOpen(false);
                  setSessionSettingsOpen(false);
                  setSmcSnrSettingsOpen(false);
                  setSnrSndSettingsOpen(false);
                  setCryptoVwapFibSettingsOpen(false);
                  setMt5BridgePanelOpen(false);
                  setBtcSimPanelOpen(false);
                  setXauSimPanelOpen(false);
                  setMicroStepSettingsOpen((prev) => !prev);
                }}
                aria-label={tr('Pengaturan Micro-Step Scalper', 'Micro-Step Scalper settings & signals')}
                title={tr(
                  'Atur SL/TP 20-50p, Pullback/Step-Up/Reclaim, cooldown, batas rugi harian & WR Step',
                  'Configure 20-50p SL/TP, Pullback/Step-Up/Reclaim, cooldown, daily cap & Step WR'
                )}
                className={`inline-flex items-center justify-center h-full w-5 sm:w-6 border-l border-[#E4E4E7] dark:border-[#20252D] transition-colors cursor-pointer touch-manipulation ${
                  microStepSettingsOpen
                    ? 'bg-[#F4F4F5] dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7]'
                    : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22]'
                }`}
              >
                <Settings2 className="h-3 w-3 stroke-[1.75]" />
              </button>
            </div>

            {/* Standalone Crypto VWAP + Fibonacci Golden Pocket Split Toggle + Settings */}
            <div className="inline-flex items-center h-6 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] overflow-hidden shrink-0">
              <button
                type="button"
                data-testid="vela-crypto-vwap-fib-toggle"
                onClick={handleToggleCryptoVwapFib}
                title={tr(
                  'Indikator khusus Crypto Binance Futures (M30 + HTF 4H, Daily VWAP + Fib Golden Pocket & Fee RT)',
                  'Standalone Binance Futures Crypto indicator (M30 + 4H HTF, Daily VWAP + Fib Golden Pocket & RT Fee)'
                )}
                className={`inline-flex items-center gap-1 h-full px-1.5 sm:px-2 text-[10.5px] font-medium transition-colors cursor-pointer touch-manipulation whitespace-nowrap ${
                  cryptoVwapFibEnabled
                    ? 'bg-[#0F172A] text-white dark:bg-[#F2F4F7] dark:text-[#050607]'
                    : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                }`}
              >
                <Bitcoin className="h-3 w-3 stroke-[1.75] shrink-0" />
                <span>Crypto</span>
              </button>
              <button
                type="button"
                data-testid="vela-crypto-vwap-fib-settings-button"
                onClick={() => {
                  setWorkspaceOptionsOpen(false);
                  setSessionSettingsOpen(false);
                  setSmcSnrSettingsOpen(false);
                  setSnrSndSettingsOpen(false);
                  setMicroStepSettingsOpen(false);
                  setMt5BridgePanelOpen(false);
                  setBtcSimPanelOpen(false);
                  setXauSimPanelOpen(false);
                  setCryptoVwapFibSettingsOpen((prev) => !prev);
                }}
                aria-label={tr('Pengaturan Crypto Binance VWAP-Fib & kelola sinyal', 'Crypto Binance VWAP-Fib settings & signal manager')}
                title={tr(
                  'Atur mode Limit/Market, Fee RT %, Modal USDT, Risk %, Leverage, Filter 4H & WR Crypto',
                  'Configure Limit/Market mode, RT Fee %, Capital USDT, Risk %, Leverage, 4H filter & Crypto WR'
                )}
                className={`inline-flex items-center justify-center h-full w-5 sm:w-6 border-l border-[#E4E4E7] dark:border-[#20252D] transition-colors cursor-pointer touch-manipulation ${
                  cryptoVwapFibSettingsOpen
                    ? 'bg-[#F4F4F5] dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7]'
                    : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22]'
                }`}
              >
                <Settings2 className="h-3 w-3 stroke-[1.75]" />
              </button>
            </div>

            {/* Trading Sessions Split Toggle + Settings */}
            <div className="inline-flex items-center h-6 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] overflow-hidden shrink-0">
              <button
                type="button"
                data-testid="vela-sessions-toggle"
                onClick={handleToggleSessions}
                title={tr(
                  'Tampilkan atau sembunyikan kotak sesi Asia, London & New York',
                  'Toggle Asia, London & New York session boxes'
                )}
                className={`inline-flex items-center gap-1 h-full px-1.5 sm:px-2 text-[10.5px] font-medium transition-colors cursor-pointer touch-manipulation whitespace-nowrap ${
                  sessionsEnabled
                    ? 'bg-[#0F172A] text-white dark:bg-[#F2F4F7] dark:text-[#050607]'
                    : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                }`}
              >
                <Clock className="h-3 w-3 stroke-[1.75] shrink-0" />
                <span className="hidden sm:inline">{tr('Sesi', 'Sessions')}</span>
              </button>
              <button
                type="button"
                data-testid="vela-sessions-settings-button"
                onClick={() => {
                  setWorkspaceOptionsOpen(false);
                  setSmcSnrSettingsOpen(false);
                  setSnrSndSettingsOpen(false);
                  setMicroStepSettingsOpen(false);
                  setCryptoVwapFibSettingsOpen(false);
                  setMt5BridgePanelOpen(false);
                  setBtcSimPanelOpen(false);
                  setXauSimPanelOpen(false);
                  setSessionSettingsOpen((prev) => !prev);
                }}
                aria-label={tr('Pengaturan kotak sesi', 'Session box settings')}
                title={tr(
                  'Atur warna, opacity, garis tepi & jam WIB kotak sesi',
                  'Customize session box colors, opacity, borders & WIB hours'
                )}
                className={`inline-flex items-center justify-center h-full w-5 sm:w-6 border-l border-[#E4E4E7] dark:border-[#20252D] transition-colors cursor-pointer touch-manipulation ${
                  sessionSettingsOpen
                    ? 'bg-[#F4F4F5] dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7]'
                    : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22]'
                }`}
              >
                <Settings2 className="h-3 w-3 stroke-[1.75]" />
              </button>
            </div>

            {/* Standalone Combined Profit HUD Toggle */}
            <button
              type="button"
              data-testid="vela-combined-hud-toggle"
              onClick={handleToggleCombinedHud}
              title={tr(
                'Tampilkan atau sembunyikan HUD Profit Gabungan (SMC + SNR + Step + Crypto)',
                'Toggle standalone Combined Profit HUD (SMC + SNR + Step + Crypto)'
              )}
              className={`inline-flex items-center gap-1 h-6 px-1.5 sm:px-2 rounded-lg border text-[10.5px] font-medium transition-colors cursor-pointer touch-manipulation whitespace-nowrap shrink-0 ${
                combinedHudEnabled
                  ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                  : 'bg-white dark:bg-[#101318] border-[#E4E4E7] dark:border-[#20252D] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
              }`}
            >
              <Sigma className="h-3 w-3 stroke-[1.75] shrink-0" />
              <span>Total</span>
            </button>

            {/* MT5 Signal Bridge Live Status Indicator + Popover Trigger */}
            <button
              type="button"
              data-testid="vela-mt5-bridge-button"
              onClick={() => {
                setWorkspaceOptionsOpen(false);
                setSessionSettingsOpen(false);
                setSmcSnrSettingsOpen(false);
                setSnrSndSettingsOpen(false);
                setMicroStepSettingsOpen(false);
                setCryptoVwapFibSettingsOpen(false);
                setBtcSimPanelOpen(false);
                setXauSimPanelOpen(false);
                setMt5BridgePanelOpen((prev) => !prev);
              }}
              aria-expanded={mt5BridgePanelOpen}
              title={
                mt5BridgeError
                  ? `MT5 Bridge: ${mt5BridgeError}`
                  : mt5BridgeConnected
                    ? mt5BridgeStatus?.paused
                      ? tr('MT5 Bridge: Dijeda', 'MT5 Bridge: Paused')
                      : mt5BridgeStatus?.mt5Online
                        ? tr(
                            `MT5 Online (${mt5BridgeStatus.lastMt5Account ? `#${mt5BridgeStatus.lastMt5Account}` : 'Terhubung'})`,
                            `MT5 Online (${mt5BridgeStatus.lastMt5Account ? `#${mt5BridgeStatus.lastMt5Account}` : 'Connected'})`
                          )
                        : tr('MT5 Bridge: App Siap · Menunggu EA MT5', 'MT5 Bridge: App Ready · Waiting MT5 EA')
                    : tr('Hubungkan Signal Bridge ke MT5', 'Connect Signal Bridge to MT5')
              }
              className={`inline-flex items-center gap-1 h-6 px-1.5 sm:px-2 rounded-lg border text-[10.5px] font-medium transition-colors cursor-pointer touch-manipulation whitespace-nowrap shrink-0 ${
                mt5BridgePanelOpen
                  ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                  : mt5BridgeError
                    ? 'bg-white dark:bg-[#101318] border-[#E11D48]/50 text-[#E11D48] dark:text-[#E05260]'
                    : mt5BridgeConnected && mt5BridgeStatus?.mt5Online && !mt5BridgeStatus?.paused
                      ? 'bg-white dark:bg-[#101318] border-[#059669]/50 text-[#059669] dark:text-[#34D399]'
                      : mt5BridgeConnected
                        ? 'bg-white dark:bg-[#101318] border-[#1769E8]/50 text-[#1769E8] dark:text-[#60A5FA]'
                        : 'bg-white dark:bg-[#101318] border-[#E4E4E7] dark:border-[#20252D] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
              }`}
            >
              <span
                className={`inline-block w-1.5 h-1.5 rounded-[2px] shrink-0 ${
                  mt5BridgeError
                    ? 'bg-[#E11D48]'
                    : mt5BridgeConnected
                      ? mt5BridgeStatus?.paused
                        ? 'bg-[#D97706]'
                        : mt5BridgeStatus?.mt5Online
                          ? 'bg-[#059669]'
                          : 'bg-[#1769E8]'
                      : 'bg-[#94A3B8]'
                }`}
              />
              <span>MT5</span>
              {mt5BridgeConnected && (
                <span className="hidden md:inline text-[9.5px] opacity-85">
                  {mt5BridgeStatus?.paused
                    ? tr('Jeda', 'Pause')
                    : mt5BridgeStatus?.mt5Online
                      ? 'Live'
                      : mt5BridgeStatus?.workerConfig?.enabled
                        ? '24/7'
                        : mt5BridgeAutoSend
                          ? tr('Siap', 'Ready')
                          : 'Idle'}
                </span>
              )}
            </button>

            {/* BTC Simulation Mode (Chart-Integrated) */}
            <button
              type="button"
              data-testid="vela-btc-forward-sim-button"
              onClick={() => {
                setWorkspaceOptionsOpen(false);
                setSessionSettingsOpen(false);
                setSmcSnrSettingsOpen(false);
                setSnrSndSettingsOpen(false);
                setMicroStepSettingsOpen(false);
                setCryptoVwapFibSettingsOpen(false);
                setMt5BridgePanelOpen(false);
                setXauSimPanelOpen(false);
                setBtcSimPanelOpen((prev) => !prev);
              }}
              aria-expanded={btcSimPanelOpen}
              title={tr(
                'Simulasi Chart BTC (Sinkron backtest tanpa histori lama)',
                'BTC Chart Simulation (Synced to backtest without old history)'
              )}
              className={`inline-flex items-center gap-1 h-6 px-1.5 sm:px-2 rounded-lg border text-[10.5px] font-medium transition-colors cursor-pointer touch-manipulation whitespace-nowrap shrink-0 ${
                btcSimPanelOpen
                  ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                  : btcSimState.enabled
                    ? 'bg-white dark:bg-[#101318] border-[#059669]/50 text-[#059669] dark:text-[#34D399]'
                    : 'bg-white dark:bg-[#101318] border-[#E4E4E7] dark:border-[#20252D] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
              }`}
            >
              <Bitcoin className="h-3 w-3 stroke-[1.75] shrink-0" />
              <span>BTC Sim</span>
              {btcSimState.enabled && (
                <span className="hidden md:inline text-[9.5px] font-mono tabular-nums opacity-85">
                  ON
                </span>
              )}
            </button>

            {/* XAU Simulation Mode (Chart-Integrated SMC & SNR) */}
            <button
              type="button"
              data-testid="vela-xau-forward-sim-button"
              onClick={() => {
                setWorkspaceOptionsOpen(false);
                setSessionSettingsOpen(false);
                setSmcSnrSettingsOpen(false);
                setSnrSndSettingsOpen(false);
                setMicroStepSettingsOpen(false);
                setCryptoVwapFibSettingsOpen(false);
                setMt5BridgePanelOpen(false);
                setBtcSimPanelOpen(false);
                setXauSimPanelOpen((prev) => !prev);
              }}
              aria-expanded={xauSimPanelOpen}
              title={tr(
                'Simulasi Chart XAUUSD (Sinkron SMC & SNR tanpa histori lama)',
                'XAUUSD Chart Simulation (Synced to SMC & SNR without old history)'
              )}
              className={`inline-flex items-center gap-1 h-6 px-1.5 sm:px-2 rounded-lg border text-[10.5px] font-medium transition-colors cursor-pointer touch-manipulation whitespace-nowrap shrink-0 ${
                xauSimPanelOpen
                  ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                  : xauSimState.enabled
                    ? 'bg-white dark:bg-[#101318] border-[#059669]/50 text-[#059669] dark:text-[#34D399]'
                    : 'bg-white dark:bg-[#101318] border-[#E4E4E7] dark:border-[#20252D] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
              }`}
            >
              <span
                className={`inline-block w-1.5 h-1.5 rounded-[2px] shrink-0 ${
                  xauSimState.enabled ? 'bg-[#059669]' : 'bg-[#94A3B8]'
                }`}
              />
              <span>XAU Sim</span>
              {xauSimState.enabled && (
                <span className="hidden md:inline text-[9.5px] font-mono tabular-nums opacity-85">
                  ON
                </span>
              )}
            </button>

            {/* Bar Replay Toggle (idle) or Pick Candle (during active Replay tools drawer) */}
            {!replayState.active ? (
              <button
                type="button"
                data-testid="vela-replay-toggle"
                onClick={handleToggleReplayPanel}
                title={tr('Buka kontrol Bar Replay', 'Open Bar Replay controls')}
                className={`inline-flex items-center gap-1 h-6 px-2 rounded-lg border text-[10.5px] font-medium transition-colors cursor-pointer touch-manipulation whitespace-nowrap shrink-0 ${
                  replayPanelOpen
                    ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                    : 'bg-white dark:bg-[#101318] border-[#E4E4E7] dark:border-[#20252D] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                }`}
              >
                <Scissors className="h-3 w-3 stroke-[1.75] shrink-0" />
                <span>Replay</span>
              </button>
            ) : (
              <button
                type="button"
                data-testid="vela-replay-pick-bar"
                onClick={() => {
                  setReplayMessage(null);
                  setIsPickingCutPoint((prev) => !prev);
                }}
                className={`inline-flex items-center gap-1 h-6 px-2 rounded-lg border text-[10.5px] font-medium transition-colors cursor-pointer touch-manipulation whitespace-nowrap shrink-0 ${
                  isPickingCutPoint
                    ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                    : 'bg-white dark:bg-[#101318] border-[#E4E4E7] dark:border-[#20252D] text-[#0F172A] dark:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22]'
                }`}
              >
                <Scissors className="h-3 w-3 stroke-[1.75] shrink-0" />
                <span>{isPickingCutPoint ? tr('Tap...', 'Tap...') : tr('Pindah', 'Cut')}</span>
              </button>
            )}

            {/* Workspace Options Popover Trigger */}
            <button
              type="button"
              data-testid="vela-workspace-options-button"
              onClick={() => {
                setSessionSettingsOpen(false);
                setSmcSnrSettingsOpen(false);
                setSnrSndSettingsOpen(false);
                setMicroStepSettingsOpen(false);
                setCryptoVwapFibSettingsOpen(false);
                setMt5BridgePanelOpen(false);
                setBtcSimPanelOpen(false);
                setXauSimPanelOpen(false);
                setWorkspaceOptionsOpen((prev) => !prev);
              }}
              aria-label={tr('Opsi Workspace Vela', 'Vela Workspace Options')}
              aria-expanded={workspaceOptionsOpen}
              title={tr('Sumber Data, Arsip 6 Bulan, Multi-Chart & Renderer', 'Data Feed, 6M Archive, Multi-Chart & Renderer')}
              className={`inline-flex items-center justify-center h-6 w-6 rounded-lg border transition-colors cursor-pointer touch-manipulation shrink-0 ${
                workspaceOptionsOpen
                  ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                  : 'bg-white dark:bg-[#101318] border-[#E4E4E7] dark:border-[#20252D] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
              }`}
            >
              <SlidersHorizontal className="h-3 w-3 stroke-[1.75]" />
            </button>

            {/* Inline header-restore button when top header is hidden & toolbar is visible (zero overlap) */}
            {headerHidden && onToggleHeaderHidden && !replayState.active && (
              <button
                type="button"
                data-testid="chart-header-expand-btn"
                onClick={onToggleHeaderHidden}
                aria-label={tr('Tampilkan bar atas', 'Show top bar')}
                title={tr('Tampilkan bar pair & mode chart', 'Show pair & mode header')}
                className="inline-flex items-center gap-0.5 h-6 px-1.5 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] text-[10px] font-medium text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer touch-manipulation shrink-0"
              >
                <span className="hidden sm:inline">{normalizeVelaTickerKey(symbol)}</span>
                <ChevronDown className="h-3 w-3 stroke-[1.75]" />
              </button>
            )}

            {/* Collapse toolbar button in fullscreen idle mode */}
            {isImmersive && !replayState.active && (
              <button
                type="button"
                data-testid="vela-tools-collapse-btn"
                onClick={() => setIdleToolsCollapsed(true)}
                aria-label={tr('Sembunyikan toolbar', 'Hide toolbar')}
                title={tr('Sembunyikan toolbar untuk chart lebih luas', 'Hide toolbar for more chart space')}
                className="inline-flex items-center justify-center h-6 w-6 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer touch-manipulation shrink-0"
              >
                <ChevronUp className="h-3 w-3 stroke-[1.75]" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Compact mobile timestamp strip only when Replay Tools drawer is opened */}
      {replayState.active && replayToolsOpen && (
        <div className="sm:hidden shrink-0 px-2.5 py-1 bg-[#FAFAFA] dark:bg-[#0C0F14] border-b border-[#E4E4E7] dark:border-[#20252D] flex items-center justify-between text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]">
          <span className="font-medium text-[#0F172A] dark:text-[#F2F4F7]">
            {formatReplayCursorWib(replayState.cursorTime, isEn)}
          </span>
          <span>{tr(`Sisa ${replayState.remaining} bar`, `${replayState.remaining} bars left`)}</span>
        </div>
      )}

      {/* Pre-replay Pick Bar Strip (Single sleek row when choosing start point) */}
      {replayPanelOpen && !replayState.active && (
        <div
          data-testid="vela-replay-toolbar"
          className="shrink-0 px-2.5 sm:px-4 py-1 bg-white dark:bg-[#0B0D11] border-b border-[#E4E4E7] dark:border-[#20252D] flex items-center justify-between gap-1.5 text-[11px] select-none"
        >
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar min-w-0">
            <button
              type="button"
              data-testid="vela-replay-pick-bar"
              onClick={() => {
                setReplayMessage(null);
                setIsPickingCutPoint((prev) => !prev);
              }}
              className={`inline-flex items-center gap-1 h-7 px-2 rounded-lg border font-medium transition-colors cursor-pointer touch-manipulation whitespace-nowrap shrink-0 ${
                isPickingCutPoint
                  ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                  : 'bg-[#FAFAFA] dark:bg-[#101318] border-[#E4E4E7] dark:border-[#20252D] text-[#0F172A] dark:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22]'
              }`}
            >
              <Scissors className="h-3 w-3 stroke-[1.75] shrink-0" />
              <span>
                {isPickingCutPoint
                  ? tr('Tap Candle...', 'Tap Candle...')
                  : tr('Pilih Candle', 'Pick Bar')}
              </span>
            </button>

            {[
              { label: '50%', ratio: 0.5 },
              { label: '75%', ratio: 0.75 },
              { label: '88%', ratio: 0.88 },
            ].map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => void handleQuickStartReplay(preset.ratio)}
                className="h-7 px-2 rounded-lg bg-[#FAFAFA] dark:bg-[#101318] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] border border-[#E4E4E7] dark:border-[#20252D] text-[#0F172A] dark:text-[#F2F4F7] font-mono-numbers tabular-nums font-medium cursor-pointer touch-manipulation shrink-0"
              >
                {preset.label}
              </button>
            ))}

            {historySummary && historySummary.coverageDays >= 10 && (
              <>
                <span className="text-[#CBD5E1] dark:text-[#333B48] mx-0.5 shrink-0">|</span>
                {[
                  { label: tr('-7H', '-7D'), days: 7 },
                  { label: tr('-30H', '-30D'), days: 30 },
                  ...(historySummary.coverageDays >= 60
                    ? [{ label: tr('-90H', '-90D'), days: 90 }]
                    : []),
                ].map((jump) => (
                  <button
                    key={jump.label}
                    type="button"
                    onClick={() => void handleQuickJumpDaysReplay(jump.days)}
                    className="h-7 px-2 rounded-lg bg-[#FAFAFA] dark:bg-[#101318] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] border border-[#E4E4E7] dark:border-[#20252D] text-[#0F172A] dark:text-[#F2F4F7] font-mono-numbers tabular-nums font-medium cursor-pointer touch-manipulation shrink-0"
                    title={tr(
                      `Mulai Replay dari ${jump.days} hari ke belakang`,
                      `Start Replay from ${jump.days} days ago`
                    )}
                  >
                    {jump.label}
                  </button>
                ))}
              </>
            )}

            {replayMessage && (
              <span className="text-[#D97706] dark:text-[#F59E0B] whitespace-nowrap pl-1">
                {replayMessage}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setIsPickingCutPoint(false);
              setReplayPanelOpen(false);
            }}
            className="inline-flex items-center justify-center h-6 w-6 rounded-md text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] cursor-pointer shrink-0"
            title={tr('Tutup bar replay', 'Close replay bar')}
          >
            <X className="h-3.5 w-3.5 stroke-[1.75]" />
          </button>
        </div>
      )}

      {/* Main Vela Workspace Mount Surface */}
      <div className="relative flex-1 min-h-0 min-w-0 w-full h-full overflow-hidden">
        {/* Single unified top-right-of-candles restore pill when toolbar (and optionally header) is collapsed */}
        {!replayState.active && idleToolsCollapsed && !initError && (
          <div className="absolute top-1.5 right-[64px] sm:right-[74px] z-20 inline-flex items-center h-6 rounded-full border border-[#E4E4E7]/90 dark:border-[#20252D]/90 bg-white/90 dark:bg-[#0C0F14]/90 backdrop-blur-sm text-[10.5px] font-medium text-[#0F172A] dark:text-[#F2F4F7] shadow-sm overflow-hidden select-none">
            <button
              type="button"
              data-testid="vela-tools-expand-btn"
              onClick={() => setIdleToolsCollapsed(false)}
              aria-label={tr('Tampilkan toolbar alat chart', 'Show chart tools')}
              title={tr('Tampilkan SMC, SNR, Sesi, Total & Replay', 'Show SMC, SNR, Sessions, Total & Replay')}
              className="inline-flex items-center gap-1 h-full px-2 hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer touch-manipulation"
            >
              <SlidersHorizontal className="h-3 w-3 stroke-[1.75]" />
              <span>Tools</span>
            </button>
            {headerHidden && onToggleHeaderHidden && (
              <button
                type="button"
                data-testid="chart-header-expand-btn"
                onClick={onToggleHeaderHidden}
                aria-label={tr('Tampilkan bar atas', 'Show top bar')}
                title={tr('Tampilkan bar pair & mode chart', 'Show pair & mode header')}
                className="inline-flex items-center gap-0.5 h-full pl-1.5 pr-2 border-l border-[#E4E4E7]/80 dark:border-[#20252D]/80 text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer touch-manipulation"
              >
                <span className="hidden sm:inline">{normalizeVelaTickerKey(symbol)}</span>
                <ChevronDown className="h-3 w-3 stroke-[1.75]" />
              </button>
            )}
          </div>
        )}
        {initError ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-white dark:bg-[#050607] z-20">
            <div className="max-w-sm rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] p-5 space-y-3">
              <div className="inline-flex items-center justify-center h-10 w-10 rounded-full bg-[#E11D48]/10 text-[#E11D48] dark:bg-[#E05260]/15 dark:text-[#E05260] mx-auto">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <h3 className="text-sm font-semibold text-[#0F172A] dark:text-[#F2F4F7]">
                {tr('Vela Workspace Gagal Dimuat', 'Vela Workspace Failed to Load')}
              </h3>
              <p className="text-xs text-[#526071] dark:text-[#929BA9] leading-relaxed break-words">
                {initError}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                {backend !== 'canvas2d' && (
                  <button
                    type="button"
                    onClick={() => handleSelectBackend('canvas2d')}
                    className="h-8 px-3 rounded-lg bg-[#0F172A] text-white dark:bg-[#F2F4F7] dark:text-[#050607] text-xs font-medium cursor-pointer"
                  >
                    {tr('Gunakan Canvas2D', 'Use Canvas2D')}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onSwitchToLive}
                  className="h-8 px-3 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] text-xs font-medium cursor-pointer"
                >
                  {tr('Beralih ke Live Chart', 'Switch to Live Chart')}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <div
          ref={hostRef}
          data-testid="vela-workspace-host"
          className={`w-full h-full min-h-0 min-w-0 overflow-hidden ${
            isPickingCutPoint ? 'cursor-crosshair' : ''
          }`}
        />

        {/* Chart-Integrated BTC Simulation Popover */}
        {btcSimPanelOpen && (
          <div
            data-testid="vela-btc-forward-sim-popover"
            role="dialog"
            aria-label={tr('Simulasi Chart BTC', 'BTC Chart Simulation')}
            className="absolute top-2 right-2 z-30 select-none animate-in fade-in duration-150"
          >
            <ChartForwardSimPopover
              mode="BTC"
              isEn={isEn}
              onClose={() => setBtcSimPanelOpen(false)}
              activeTickerMatches={isBtcSimTicker(activeTicker)}
              onFocusInstrument={() => focusChartInstrument('BINANCE:BTCUSDT', '30')}
              btcState={btcSimState}
              cryptoSnapshot={cryptoBgSnapshot ?? cryptoSnapshot}
              cryptoSettings={cryptoVwapFibSettings}
              onToggleBtcSim={handleToggleBtcSim}
              onResetBtcSim={handleResetBtcSim}
            />
          </div>
        )}

        {/* Chart-Integrated XAUUSD Simulation Popover */}
        {xauSimPanelOpen && (
          <div
            data-testid="vela-xau-forward-sim-popover"
            role="dialog"
            aria-label={tr('Simulasi Chart XAUUSD', 'XAUUSD Chart Simulation')}
            className="absolute top-2 right-2 z-30 select-none animate-in fade-in duration-150"
          >
            <ChartForwardSimPopover
              mode="XAU"
              isEn={isEn}
              onClose={() => setXauSimPanelOpen(false)}
              activeTickerMatches={isXauSimTicker(activeTicker)}
              onFocusInstrument={() => focusChartInstrument('OANDA:XAUUSD', '5')}
              xauState={xauSimState}
              smcSnapshot={m5Snapshot ?? smcSnrSnapshot}
              snrSnapshot={snrM5Snapshot ?? snrSndSnapshot}
              smcLotSize={smcSnrSettings.lotSize}
              snrLotSize={snrSndSettings.lotSize}
              onToggleXauSim={handleToggleXauSim}
              onChangeXauEngineMode={handleChangeXauEngineMode}
              onResetXauSim={handleResetXauSim}
            />
          </div>
        )}

        {/* Dedicated MT5 Signal Bridge Popover */}
        {mt5BridgePanelOpen && (
          <div
            data-testid="vela-mt5-bridge-popover"
            role="dialog"
            aria-label={tr('MT5 Signal Bridge', 'MT5 Signal Bridge')}
            className="absolute top-2 right-2 z-30 w-[calc(100%-1rem)] max-w-[310px] rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_12px_32px_-8px_rgba(15,23,42,0.14)] dark:shadow-[0_16px_40px_-8px_rgba(0,0,0,0.7)] text-[#0F172A] dark:text-[#F2F4F7] text-xs select-none animate-in fade-in duration-150"
          >
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#E4E4E7] dark:border-[#20252D]">
              <h4 className="text-[12.5px] font-semibold tracking-tight">
                {tr('MT5 Signal Bridge', 'MT5 Signal Bridge')}
              </h4>
              <button
                type="button"
                onClick={() => setMt5BridgePanelOpen(false)}
                aria-label={tr('Tutup panel MT5', 'Close MT5 panel')}
                className="inline-flex items-center justify-center h-6 w-6 rounded-lg text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="p-3.5 max-h-[75vh] overflow-y-auto">
              <Mt5BridgePanel
                tr={tr}
                config={mt5BridgeConfig}
                configLoading={mt5BridgeConfigLoading}
                onRefreshConfig={refreshMt5BridgeConfig}
                connected={mt5BridgeConnected}
                bridgeToken={mt5BridgeToken}
                onConnected={(nextStatus, tok) => {
                  if (tok) setMt5BridgeToken(tok);
                  setMt5BridgeStatus(nextStatus);
                  setMt5BridgeConnected(true);
                  setMt5BridgeError(null);
                  setMt5BridgeConfig((prev) => ({
                    configured: true,
                    envManaged: prev?.envManaged ?? nextStatus.envManaged,
                    authenticated: true,
                  }));
                }}
                onDisconnected={() => {
                  handleMt5AutoSendChange(false);
                  setMt5BridgeToken('');
                  setMt5BridgeConnected(false);
                  setMt5BridgeStatus(null);
                  setMt5BridgeError(null);
                }}
                autoSend={mt5BridgeAutoSend}
                onAutoSendChange={handleMt5AutoSendChange}
                status={mt5BridgeStatus}
                onStatusChange={setMt5BridgeStatus}
                lastError={mt5BridgeError}
                onErrorChange={setMt5BridgeError}
                isReplayActive={Boolean(
                  smcSnrSnapshot?.isReplay ||
                    snrSndSnapshot?.isReplay ||
                    microStepSnapshot?.isReplay
                )}
                onManualSync={() => void runMt5BridgeSync()}
                drawingSyncEnabled={mt5BridgeDrawingSync}
                onDrawingSyncChange={handleMt5DrawingSyncChange}
                onSyncDrawingsNow={() => void pushActiveVelaDrawingsToMt5()}
                chartWorkerSnapshot={{
                  ticker: chartTicker || 'XAUUSD',
                  feedPreference,
                  smcEnabled: smcSnrEnabled,
                  snrEnabled: snrSndEnabled,
                  smcSettings: smcSnrSettings,
                  snrSettings: snrSndSettings,
                  microStepEnabled,
                  microStepSettings,
                  lotSize: smcSnrSettings.lotSize,
                  tradingConfluenceMode: loadStoredTradingConfluenceMode(),
                  mt5PriceOffset: loadStoredMt5PriceOffset(),
                }}
              />
            </div>
          </div>
        )}

        {/* Workspace Options Popover (Feed, Multi-Chart Layout, Renderer, Reload) */}
        {workspaceOptionsOpen && (
          <div
            data-testid="vela-workspace-options-popover"
            role="dialog"
            aria-label={tr('Opsi Workspace Vela', 'Vela Workspace Options')}
            className="absolute top-2 right-2 z-30 w-[calc(100%-1rem)] max-w-[300px] rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_12px_32px_-8px_rgba(15,23,42,0.14)] dark:shadow-[0_16px_40px_-8px_rgba(0,0,0,0.7)] text-[#0F172A] dark:text-[#F2F4F7] text-xs select-none animate-in fade-in duration-150"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#E4E4E7] dark:border-[#20252D]">
              <h4 className="text-[13px] font-semibold tracking-tight">
                {tr('Workspace Vela', 'Vela Workspace')}
              </h4>
              <button
                type="button"
                onClick={() => setWorkspaceOptionsOpen(false)}
                aria-label={tr('Tutup opsi workspace', 'Close workspace options')}
                className="inline-flex items-center justify-center h-7 w-7 rounded-lg text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="p-4 space-y-4 max-h-[75vh] overflow-y-auto">
              {/* Simulasi Modal Awal & Lot Otomatis */}
              <div className="space-y-2 pb-3 border-b border-[#E4E4E7] dark:border-[#20252D]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9]">
                    {tr('Simulasi Modal & Lot', 'Capital & Lot Simulation')}
                  </span>
                  <span className="font-mono-numbers tabular-nums text-[10.5px] font-semibold text-[#0F172A] dark:text-[#F2F4F7]">
                    ${capitalConfig.initialCapitalUsd.toLocaleString('en-US')}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <div className="flex-1 flex items-center h-7 px-2 rounded-lg bg-[#FAFAFA] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D]">
                    <span className="text-[10.5px] text-[#64748B] dark:text-[#929BA9] mr-1">$</span>
                    <input
                      type="number"
                      aria-label={tr('Modal Awal Simulasi ($)', 'Simulation Initial Capital ($)')}
                      value={capitalConfig.initialCapitalUsd}
                      min={10}
                      max={10000000}
                      step={100}
                      onChange={(e) => {
                        const raw = Number(e.target.value);
                        if (!Number.isFinite(raw) || raw < 10) return;
                        handleCapitalConfigChange({
                          ...capitalConfig,
                          initialCapitalUsd: clampInitialCapitalUsd(raw, capitalConfig.initialCapitalUsd),
                        });
                      }}
                      className="w-full bg-transparent text-[11px] font-mono-numbers tabular-nums font-medium text-[#0F172A] dark:text-[#F2F4F7] focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-1">
                    {[100, 500, 1000, 5000].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          handleCapitalConfigChange({
                            ...capitalConfig,
                            initialCapitalUsd: preset,
                          })
                        }
                        className={`h-7 px-1.5 rounded-md text-[10px] font-mono-numbers tabular-nums border transition-colors cursor-pointer ${
                          capitalConfig.initialCapitalUsd === preset
                            ? 'bg-[#0F172A] text-white border-[#0F172A] dark:bg-[#F2F4F7] dark:text-[#050607] dark:border-[#F2F4F7]'
                            : 'bg-[#FAFAFA] dark:bg-[#0B0D11] text-[#526071] dark:text-[#929BA9] border-[#E4E4E7] dark:border-[#20252D] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                        }`}
                      >
                        {preset >= 1000 ? `${preset / 1000}k` : preset}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D]">
                  {(
                    [
                      { id: 'FIXED_LOT', label: tr('Lot Tetap', 'Fixed Lot') },
                      { id: 'RISK_PERCENT', label: tr('Sesuai Modal', 'Auto Equity') },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`vela-workspace-lot-mode-${opt.id.toLowerCase()}`}
                      onClick={() =>
                        handleCapitalConfigChange({
                          ...capitalConfig,
                          lotSizingMode: opt.id,
                        })
                      }
                      className={`h-7 rounded-md text-[10.5px] font-medium transition-colors cursor-pointer ${
                        capitalConfig.lotSizingMode === opt.id
                          ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none'
                          : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>

                {capitalConfig.lotSizingMode === 'RISK_PERCENT' && (
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-[10.5px] text-[#526071] dark:text-[#929BA9]">
                      {tr('Risiko per Trade', 'Risk per Trade')}
                    </span>
                    <div className="flex items-center gap-1">
                      {[0.5, 1, 2].map((rPreset) => (
                        <button
                          key={rPreset}
                          type="button"
                          onClick={() =>
                            handleCapitalConfigChange({
                              ...capitalConfig,
                              riskPercentPerTrade: rPreset,
                            })
                          }
                          className={`h-6 px-1.5 rounded text-[10px] font-mono-numbers tabular-nums border transition-colors cursor-pointer ${
                            Math.abs(capitalConfig.riskPercentPerTrade - rPreset) < 0.05
                              ? 'bg-[#0F172A] text-white border-[#0F172A] dark:bg-[#F2F4F7] dark:text-[#050607] dark:border-[#F2F4F7]'
                              : 'bg-[#FAFAFA] dark:bg-[#0B0D11] text-[#526071] dark:text-[#929BA9] border-[#E4E4E7] dark:border-[#20252D]'
                          }`}
                        >
                          {rPreset}%
                        </button>
                      ))}
                      <div className="flex items-center h-6 w-14 px-1.5 rounded bg-[#FAFAFA] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D]">
                        <input
                          type="number"
                          aria-label={tr('Persentase risiko per trade', 'Risk percentage per trade')}
                          value={capitalConfig.riskPercentPerTrade}
                          min={0.1}
                          max={25}
                          step={0.1}
                          onChange={(e) => {
                            const raw = Number(e.target.value);
                            if (!Number.isFinite(raw) || raw < 0.1) return;
                            handleCapitalConfigChange({
                              ...capitalConfig,
                              riskPercentPerTrade: clampRiskPercent(
                                raw,
                                capitalConfig.riskPercentPerTrade
                              ),
                            });
                          }}
                          className="w-full bg-transparent text-[10.5px] font-mono-numbers tabular-nums font-medium text-[#0F172A] dark:text-[#F2F4F7] focus:outline-none text-right"
                        />
                        <span className="text-[9.5px] text-[#64748B] ml-0.5">%</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Data Feed */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9] block">
                  {tr('Sumber Data Utama', 'Primary Data Feed')}
                </span>
                <div
                  data-testid="vela-beta-feed-switcher"
                  className="grid grid-cols-2 p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D]"
                >
                  {(
                    [
                      { id: 'twelvedata', label: 'TwelveData' },
                      { id: 'binance', label: 'Binance' },
                    ] as Array<{ id: VelaFeedPreference; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`vela-feed-${opt.id}`}
                      onClick={() => handleSelectFeed(opt.id)}
                      className={`h-7 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                        feedPreference === opt.id
                          ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none'
                          : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Multi-Chart Layout */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9] block">
                  {tr('Tata Letak Multi-Chart', 'Multi-Chart Layout')}
                </span>
                <div className="grid grid-cols-3 p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D]">
                  {(
                    [
                      { id: '1', label: tr('1 Chart', '1 Chart') },
                      { id: '2h', label: tr('2 Panel', '2 Split') },
                      { id: '4', label: tr('4 Grid', '4 Grid') },
                    ] as Array<{ id: QuickLayoutId; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => handleSelectLayout(opt.id)}
                      className={`h-7 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                        activeLayout === opt.id
                          ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none'
                          : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Renderer Engine */}
              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9] block">
                  {tr('Engine Render', 'Renderer Engine')}
                </span>
                <div
                  data-testid="vela-beta-backend-switcher"
                  className="grid grid-cols-3 p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D]"
                >
                  {(
                    [
                      { id: 'canvas2d', label: 'Canvas2D' },
                      { id: 'webgl2', label: 'WebGL2' },
                      { id: 'auto', label: 'Auto' },
                    ] as Array<{ id: VelaNativeBackend; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`vela-backend-${opt.id}`}
                      onClick={() => handleSelectBackend(opt.id)}
                      className={`h-7 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                        backend === opt.id
                          ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none'
                          : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                {isNativeApk && backend === 'canvas2d' && (
                  <p className="text-[10px] text-[#526071] dark:text-[#929BA9]">
                    {tr('Direkomendasikan untuk stabilitas Android WebView.', 'Recommended for Android WebView stability.')}
                  </p>
                )}
              </div>

              {/* 6-Month Local IndexedDB Chart Archive */}
              <div className="space-y-2 pt-3 border-t border-[#E4E4E7] dark:border-[#20252D]">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#526071] dark:text-[#929BA9]">
                    <Database className="h-3 w-3 stroke-[1.75] text-[#526071] dark:text-[#929BA9]" />
                    <span>{tr('Arsip Histori 6 Bulan', '6-Month Local Archive')}</span>
                  </span>
                  {historySummary && (
                    <button
                      type="button"
                      onClick={() => void handleClearActiveHistory()}
                      disabled={isSyncingHistory}
                      title={tr('Hapus arsip TF aktif', 'Clear archive for active TF')}
                      className="text-[#64748B] hover:text-[#E11D48] dark:hover:text-[#E05260] cursor-pointer disabled:opacity-40"
                    >
                      <Trash2 className="h-3 w-3 stroke-[1.75]" />
                    </button>
                  )}
                </div>

                <div className="rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-[#E4E4E7] dark:border-[#20252D] p-2.5 text-[10.5px] space-y-1">
                  <div className="flex items-center justify-between font-mono-numbers tabular-nums">
                    <span className="text-[#526071] dark:text-[#929BA9]">
                      {activeTicker} · TF {activeTimeframe} ·{' '}
                      {feedPreference === 'binance' ? 'Binance' : 'TwelveData'}
                    </span>
                    <span className="font-semibold text-[#0F172A] dark:text-[#F2F4F7]">
                      {historySummary
                        ? `${historySummary.barCount.toLocaleString()} bar (${historySummary.coverageDays}H)`
                        : tr('Belum terarsip', 'Not archived')}
                    </span>
                  </div>
                  <div className="text-[10px] text-[#64748B] dark:text-[#929BA9]">
                    {historySummary
                      ? tr(
                          `Tersimpan lokal ~${historySummary.approxKb} KB · maks ${historySummary.retentionDays} hari`,
                          `Stored locally ~${historySummary.approxKb} KB · ${historySummary.retentionDays}d window`
                        )
                      : tr(
                          'Unduh histori lokal hingga 6 bulan untuk Replay jarak jauh.',
                          'Store up to 6 months locally for long-range Replay.'
                        )}
                  </div>
                  {syncProgress && (
                    <div
                      className={`pt-1 text-[10px] ${
                        syncProgress.rateLimited
                          ? 'text-[#D97706] dark:text-[#F59E0B]'
                          : 'text-[#0F172A] dark:text-[#F2F4F7]'
                      }`}
                    >
                      {syncProgress.statusMessage}
                    </div>
                  )}
                </div>

                {isSyncingHistory ? (
                  <button
                    type="button"
                    onClick={handleCancelSixMonthSync}
                    className="w-full inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#161A22] hover:bg-[#FAFAFA] dark:hover:bg-[#1D222C] text-[#E11D48] dark:text-[#E05260] text-[11px] font-medium cursor-pointer"
                  >
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>{tr('Batalkan Unduhan', 'Cancel Sync')}</span>
                  </button>
                ) : (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="vela-sync-6m-active"
                      onClick={() => void handleStartSixMonthSync('active')}
                      className="h-8 px-2 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] text-white dark:bg-[#F2F4F7] dark:hover:bg-white dark:text-[#050607] text-[10.5px] font-medium transition-colors cursor-pointer"
                    >
                      {tr(`Sync 6B (${activeTimeframe})`, `Sync 6M (${activeTimeframe})`)}
                    </button>
                    <button
                      type="button"
                      data-testid="vela-sync-6m-core"
                      onClick={() => void handleStartSixMonthSync('core')}
                      className="h-8 px-2 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C] text-[#0F172A] dark:text-[#F2F4F7] text-[10.5px] font-medium transition-colors cursor-pointer"
                    >
                      {tr('Sync 5M–1D', 'Sync 5M–1D')}
                    </button>
                  </div>
                )}

                <div className="pt-2 border-t border-[#E4E4E7]/70 dark:border-[#20252D]/80 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-[#526071] dark:text-[#929BA9]">
                    <span>{tr('Arsip Cloud Bersama (Lintas Device)', 'Shared Cloud Archive (Cross-Device)')}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="vela-cloud-archive-pull"
                      disabled={Boolean(isCloudArchiveBusy) || isSyncingHistory}
                      onClick={() => void handlePullSharedCloudArchive()}
                      className="inline-flex items-center justify-center gap-1 h-7 px-2 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C] text-[#0F172A] dark:text-[#F2F4F7] text-[10.5px] font-medium transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isCloudArchiveBusy === 'pull' ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <CloudDownload className="h-3 w-3 stroke-[1.75]" />
                      )}
                      <span>{tr('Tarik Cloud', 'Pull Cloud')}</span>
                    </button>
                    <button
                      type="button"
                      data-testid="vela-cloud-archive-sync"
                      disabled={Boolean(isCloudArchiveBusy) || isSyncingHistory}
                      onClick={() => void handleRefreshSharedCloudArchive()}
                      className="inline-flex items-center justify-center gap-1 h-7 px-2 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C] text-[#0F172A] dark:text-[#F2F4F7] text-[10.5px] font-medium transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isCloudArchiveBusy === 'sync' ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <CloudUpload className="h-3 w-3 stroke-[1.75]" />
                      )}
                      <span>{tr('Update Cloud', 'Update Cloud')}</span>
                    </button>
                  </div>
                  {cloudArchiveStatus && (
                    <p
                      data-testid="vela-cloud-archive-status"
                      className={`text-[10px] leading-snug ${
                        cloudArchiveStatus.kind === 'error'
                          ? 'text-[#E11D48] dark:text-[#E05260]'
                          : cloudArchiveStatus.kind === 'warn'
                            ? 'text-[#D97706] dark:text-[#F59E0B]'
                            : 'text-[#059669] dark:text-[#34D399]'
                      }`}
                    >
                      {cloudArchiveStatus.message}
                    </p>
                  )}
                </div>

                {/* Exact Device Mirror (Candles + All Indicator/Capital Settings) */}
                <div className="pt-2 border-t border-[#E4E4E7]/70 dark:border-[#20252D]/80 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-[#526071] dark:text-[#929BA9]">
                    <span>{tr('Mirror HP ↔ Browser (Candle + Setting)', 'Mirror Phone ↔ Browser (Candles + Settings)')}</span>
                  </div>
                  <input
                    ref={mirrorFileInputRef}
                    type="file"
                    accept=".gz,.json,application/gzip,application/json"
                    onChange={(ev) => void handleImportDeviceMirror(ev)}
                    className="hidden"
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      data-testid="vela-mirror-export"
                      disabled={Boolean(isMirrorBusy) || Boolean(isCloudArchiveBusy) || isSyncingHistory}
                      onClick={() => void handleExportDeviceMirror()}
                      className="inline-flex items-center justify-center gap-1 h-7 px-2 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C] text-[#0F172A] dark:text-[#F2F4F7] text-[10.5px] font-medium transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isMirrorBusy === 'export' ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Download className="h-3 w-3 stroke-[1.75]" />
                      )}
                      <span>{tr('Ekspor Mirror', 'Export Mirror')}</span>
                    </button>
                    <button
                      type="button"
                      data-testid="vela-mirror-import"
                      disabled={Boolean(isMirrorBusy) || Boolean(isCloudArchiveBusy) || isSyncingHistory}
                      onClick={() => mirrorFileInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-1 h-7 px-2 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C] text-[#0F172A] dark:text-[#F2F4F7] text-[10.5px] font-medium transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isMirrorBusy === 'import' ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Upload className="h-3 w-3 stroke-[1.75]" />
                      )}
                      <span>{tr('Impor Mirror', 'Import Mirror')}</span>
                    </button>
                  </div>
                  {mirrorStatus && (
                    <p
                      data-testid="vela-mirror-status"
                      className={`text-[10px] leading-snug ${
                        mirrorStatus.kind === 'error'
                          ? 'text-[#E11D48] dark:text-[#E05260]'
                          : mirrorStatus.kind === 'warn'
                            ? 'text-[#D97706] dark:text-[#F59E0B]'
                            : 'text-[#059669] dark:text-[#34D399]'
                      }`}
                    >
                      {mirrorStatus.message}
                    </p>
                  )}
                </div>

                <div className="pt-2 border-t border-[#E4E4E7]/70 dark:border-[#20252D]/80 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[10.5px] font-medium text-[#0F172A] dark:text-[#F2F4F7]">
                      {tr('MT5 Signal Bridge', 'MT5 Signal Bridge')}
                    </div>
                    <div className="text-[9.5px] text-[#526071] dark:text-[#929BA9] truncate">
                      {mt5BridgeConnected
                        ? mt5BridgeStatus?.mt5Online
                          ? tr('MT5 Online (Live)', 'MT5 Online (Live)')
                          : tr('App Siap · Menunggu MT5', 'App Ready · Waiting MT5')
                        : tr('Belum terhubung', 'Disconnected')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setWorkspaceOptionsOpen(false);
                      setMt5BridgePanelOpen(true);
                    }}
                    className="h-7 px-2.5 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C] text-[10.5px] font-medium text-[#0F172A] dark:text-[#F2F4F7] cursor-pointer shrink-0"
                  >
                    {tr('Kelola MT5', 'Manage MT5')}
                  </button>
                </div>
              </div>

              {/* Reload Action */}
              <div className="pt-3 border-t border-[#E4E4E7] dark:border-[#20252D]">
                <button
                  type="button"
                  onClick={() => {
                    setWorkspaceOptionsOpen(false);
                    setReloadNonce((n) => n + 1);
                  }}
                  className="w-full inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C] text-[11px] font-medium text-[#0F172A] dark:text-[#F2F4F7] transition-colors cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5 stroke-[1.75]" />
                  <span>{tr('Muat Ulang Workspace', 'Reload Workspace')}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Collapsible Floating Win Rate HUDs (SMC, SNR, and Standalone Combined Profit HUD) */}
        {(() => {
          const hudSnapshot =
            smcSnrSnapshot &&
            !smcSnrSnapshot.isScalpingTf &&
            !smcSnrSnapshot.isReplay &&
            m5Snapshot &&
            normalizeVelaTickerKey(m5Snapshot.ticker) === normalizeVelaTickerKey(smcSnrSnapshot.ticker)
              ? m5Snapshot
              : smcSnrSnapshot;

          const snrHudSnapshot =
            snrSndSnapshot &&
            !snrSndSnapshot.isScalpingTf &&
            !snrSndSnapshot.isReplay &&
            snrM5Snapshot &&
            normalizeVelaTickerKey(snrM5Snapshot.ticker) === normalizeVelaTickerKey(snrSndSnapshot.ticker)
              ? snrM5Snapshot
              : snrSndSnapshot;

          const stepHudSnapshot =
            microStepSnapshot &&
            !microStepSnapshot.isScalpingTf &&
            !microStepSnapshot.isReplay &&
            microStepM5Snapshot &&
            normalizeVelaTickerKey(microStepM5Snapshot.ticker) ===
              normalizeVelaTickerKey(microStepSnapshot.ticker)
              ? microStepM5Snapshot
              : microStepSnapshot;

          const cryptoHudSnapshot =
            cryptoSnapshot &&
            !cryptoSnapshot.isCryptoExecTf &&
            !cryptoSnapshot.isReplay &&
            cryptoBgSnapshot &&
            normalizeVelaTickerKey(cryptoBgSnapshot.ticker) ===
              normalizeVelaTickerKey(cryptoSnapshot.ticker)
              ? cryptoBgSnapshot
              : cryptoSnapshot;

          const smcTargetLabel =
            smcSnrSettings.defaultTarget === 'TP1'
              ? 'TP1'
              : smcSnrSettings.defaultTarget === 'TP_MAX'
                ? 'TP Max'
                : 'TP2 1:2';

          const snrTargetLabel =
            snrSndSettings.defaultTarget === 'TP1'
              ? 'TP1'
              : snrSndSettings.defaultTarget === 'TP_MAX'
                ? 'TP Max'
                : 'TP2';

          const stepTargetLabel = stepHudSnapshot
            ? `${stepHudSnapshot.effectiveSlPips}/${stepHudSnapshot.effectiveTpPips}p`
            : `${microStepSettings.slPips}/${microStepSettings.tpPips}p`;

          const cryptoTargetLabel =
            cryptoVwapFibSettings.defaultTarget === 'TP1'
              ? 'TP1'
              : cryptoVwapFibSettings.defaultTarget === 'TP_MAX'
                ? 'TP3'
                : 'TP2';

          const canShowSmcHud = Boolean(
            smcSnrEnabled && smcSnrSettings.showWrHud && hudSnapshot && !initError
          );
          const canShowSnrHud = Boolean(
            snrSndEnabled && snrSndSettings.showWrHud && snrHudSnapshot && !initError
          );
          const canShowStepHud = Boolean(
            microStepEnabled && microStepSettings.showWrHud && stepHudSnapshot && !initError
          );
          const canShowCryptoHud = Boolean(
            cryptoVwapFibEnabled &&
              cryptoVwapFibSettings.showWrHud &&
              cryptoHudSnapshot &&
              cryptoHudSnapshot.isSupportedTicker &&
              !initError
          );
          const canShowTotalHud = Boolean(
            combinedHudEnabled &&
              (smcSnrEnabled ||
                snrSndEnabled ||
                microStepEnabled ||
                (cryptoVwapFibEnabled && canShowCryptoHud)) &&
              !initError
          );
          const effectiveHudDetail =
            (activeHudDetail === 'smc' && canShowSmcHud) ||
            (activeHudDetail === 'snr' && canShowSnrHud) ||
            (activeHudDetail === 'step' && canShowStepHud) ||
            (activeHudDetail === 'crypto' && canShowCryptoHud) ||
            (activeHudDetail === 'total' && canShowTotalHud)
              ? activeHudDetail
              : null;

          const toggleHud = (id: 'smc' | 'snr' | 'step' | 'crypto' | 'total') => {
            if (hudDockJustDraggedRef.current) return;
            setActiveHudDetail((prev) => (prev === id ? null : id));
          };

          const dockParentHeight = hudDockRef.current?.parentElement?.clientHeight || 0;
          const dockInUpperHalf = Boolean(
            hudDockPos && dockParentHeight > 0 && hudDockPos.y < dockParentHeight * 0.42
          );
          const dockPositionClass = hudDockPos === null ? 'bottom-[72px] left-2' : '';
          const dockPositionStyle: React.CSSProperties | undefined =
            hudDockPos !== null ? { left: `${hudDockPos.x}px`, top: `${hudDockPos.y}px` } : undefined;

          const detailNode = (
            <>
              {effectiveHudDetail === 'smc' && hudSnapshot && (
                <div className="pointer-events-auto">
                  <VelaWinRateHud
                    viewMode="detail"
                    isExpanded
                    onToggleExpanded={() => setActiveHudDetail(null)}
                    snapshot={hudSnapshot}
                    wrSourceMode={smcSnrSettings.wrSourceMode}
                    replayWrMode={smcSnrSettings.replayWrMode}
                    activeChartTimeframe={smcSnrSnapshot?.timeframe}
                    lotSize={smcSnrSettings.lotSize}
                    showProfitUsd={smcSnrSettings.showProfitUsd}
                    defaultTargetLabel={smcTargetLabel}
                    capitalConfig={capitalConfig}
                    onChangeCapitalConfig={handleCapitalConfigChange}
                    isEn={isEn}
                    onChangeWrSource={(mode) =>
                      handleSmcSnrSettingsChange({ ...smcSnrSettings, wrSourceMode: mode })
                    }
                    onChangeReplayWrMode={(mode) =>
                      handleSmcSnrSettingsChange({ ...smcSnrSettings, replayWrMode: mode })
                    }
                    onChangeLotSize={(lot) =>
                      handleSmcSnrSettingsChange({ ...smcSnrSettings, lotSize: lot })
                    }
                    onOpenSignalManager={() => {
                      setWorkspaceOptionsOpen(false);
                      setSessionSettingsOpen(false);
                      setSnrSndSettingsOpen(false);
                      setMicroStepSettingsOpen(false);
                      setCryptoVwapFibSettingsOpen(false);
                      setSmcSnrSettingsOpen(true);
                    }}
                  />
                </div>
              )}

              {effectiveHudDetail === 'snr' && snrHudSnapshot && (
                <div className="pointer-events-auto">
                  <VelaSnrWinRateHud
                    viewMode="detail"
                    isExpanded
                    onToggleExpanded={() => setActiveHudDetail(null)}
                    snapshot={snrHudSnapshot}
                    defaultTargetLabel={snrTargetLabel}
                    lotSize={snrSndSettings.lotSize}
                    showProfitUsd={snrSndSettings.showProfitUsd}
                    replayWrMode={snrSndSettings.replayWrMode}
                    capitalConfig={capitalConfig}
                    onChangeCapitalConfig={handleCapitalConfigChange}
                    isEn={isEn}
                    onChangeReplayWrMode={(mode) =>
                      handleSnrSndSettingsChange({ ...snrSndSettings, replayWrMode: mode })
                    }
                    onChangeLotSize={(lot) =>
                      handleSnrSndSettingsChange({ ...snrSndSettings, lotSize: lot })
                    }
                    onOpenSignalManager={() => {
                      setWorkspaceOptionsOpen(false);
                      setSessionSettingsOpen(false);
                      setSmcSnrSettingsOpen(false);
                      setMicroStepSettingsOpen(false);
                      setCryptoVwapFibSettingsOpen(false);
                      setSnrSndSettingsOpen(true);
                    }}
                  />
                </div>
              )}

              {effectiveHudDetail === 'step' && stepHudSnapshot && (
                <div className="pointer-events-auto">
                  <VelaMicroStepWinRateHud
                    viewMode="detail"
                    isExpanded
                    onToggleExpanded={() => setActiveHudDetail(null)}
                    snapshot={stepHudSnapshot}
                    lotSize={microStepSettings.lotSize}
                    showProfitUsd={microStepSettings.showProfitUsd}
                    replayWrMode={microStepSettings.replayWrMode}
                    capitalConfig={capitalConfig}
                    onChangeCapitalConfig={handleCapitalConfigChange}
                    isEn={isEn}
                    onChangeReplayWrMode={(mode) =>
                      handleMicroStepSettingsChange({ ...microStepSettings, replayWrMode: mode })
                    }
                    onChangeLotSize={(lot) =>
                      handleMicroStepSettingsChange({ ...microStepSettings, lotSize: lot })
                    }
                    onOpenSignalManager={() => {
                      setWorkspaceOptionsOpen(false);
                      setSessionSettingsOpen(false);
                      setSmcSnrSettingsOpen(false);
                      setSnrSndSettingsOpen(false);
                      setCryptoVwapFibSettingsOpen(false);
                      setMicroStepSettingsOpen(true);
                    }}
                  />
                </div>
              )}

              {effectiveHudDetail === 'crypto' && cryptoHudSnapshot && (
                <div className="pointer-events-auto">
                  <VelaCryptoWinRateHud
                    viewMode="detail"
                    isExpanded
                    onToggleExpanded={() => setActiveHudDetail(null)}
                    snapshot={cryptoHudSnapshot}
                    settings={cryptoVwapFibSettings}
                    defaultTargetLabel={cryptoTargetLabel}
                    accountCapitalUsdt={cryptoVwapFibSettings.accountCapitalUsdt}
                    riskPercent={cryptoVwapFibSettings.riskPercent}
                    showNetUsdt={cryptoVwapFibSettings.showNetUsdt}
                    replayWrMode={cryptoVwapFibSettings.replayWrMode}
                    isEn={isEn}
                    onPatchSettings={(patch) =>
                      handleCryptoSettingsChange({ ...cryptoVwapFibSettings, ...patch })
                    }
                    onChangeReplayWrMode={(mode) =>
                      handleCryptoSettingsChange({ ...cryptoVwapFibSettings, replayWrMode: mode })
                    }
                    onChangeCapitalUsdt={(accountCapitalUsdt) =>
                      handleCryptoSettingsChange({ ...cryptoVwapFibSettings, accountCapitalUsdt })
                    }
                    onChangeRiskPercent={(riskPercent) =>
                      handleCryptoSettingsChange({ ...cryptoVwapFibSettings, riskPercent })
                    }
                    onOpenSignalManager={() => {
                      setWorkspaceOptionsOpen(false);
                      setSessionSettingsOpen(false);
                      setSmcSnrSettingsOpen(false);
                      setSnrSndSettingsOpen(false);
                      setMicroStepSettingsOpen(false);
                      setCryptoVwapFibSettingsOpen(true);
                    }}
                  />
                </div>
              )}

              {effectiveHudDetail === 'total' && (
                <div className="pointer-events-auto">
                  <VelaCombinedProfitHud
                    viewMode="detail"
                    isExpanded
                    onToggleExpanded={() => setActiveHudDetail(null)}
                    activeTicker={activeTicker}
                    smcEnabled={smcSnrEnabled}
                    smcSnapshot={hudSnapshot}
                    smcWrSourceMode={smcSnrSettings.wrSourceMode}
                    smcReplayWrMode={smcSnrSettings.replayWrMode}
                    smcTargetLabel={smcTargetLabel}
                    smcLotSize={smcSnrSettings.lotSize}
                    snrEnabled={snrSndEnabled}
                    snrSnapshot={snrHudSnapshot}
                    snrReplayWrMode={snrSndSettings.replayWrMode}
                    snrTargetLabel={snrTargetLabel}
                    snrLotSize={snrSndSettings.lotSize}
                    microStepEnabled={microStepEnabled}
                    microStepSnapshot={stepHudSnapshot}
                    microStepReplayWrMode={microStepSettings.replayWrMode}
                    microStepTargetLabel={stepTargetLabel}
                    microStepLotSize={microStepSettings.lotSize}
                    cryptoEnabled={cryptoVwapFibEnabled}
                    cryptoSnapshot={cryptoHudSnapshot}
                    cryptoReplayWrMode={cryptoVwapFibSettings.replayWrMode}
                    cryptoTargetLabel={cryptoTargetLabel}
                    cryptoSizingLabel={
                      cryptoVwapFibSettings.sizingMode === 'MARGIN_LEVERAGE'
                        ? `${cryptoVwapFibSettings.marginOpenPct}%·${cryptoVwapFibSettings.maxLeverage}x`
                        : `${cryptoVwapFibSettings.riskPercent}%R`
                    }
                    capitalConfig={capitalConfig}
                    onChangeCapitalConfig={handleCapitalConfigChange}
                    isEn={isEn}
                  />
                </div>
              )}
            </>
          );

          const pillStripNode = (
            <div
              onPointerDown={handleHudDockPointerDown}
              onDoubleClick={handleResetHudDockPos}
              title={tr(
                'Geser untuk mengatur posisi · Ketuk pill untuk detail · Klik ganda untuk reset posisi',
                'Drag to move · Tap pill for details · Double-click to reset position'
              )}
              className={`pointer-events-auto inline-flex flex-wrap items-center gap-1 touch-none cursor-grab active:cursor-grabbing rounded-lg transition-shadow ${
                isHudDockDragging ? 'ring-1 ring-[#0F172A]/25 dark:ring-[#F2F4F7]/30' : ''
              }`}
            >
              <span
                aria-hidden="true"
                className="inline-flex items-center justify-center h-6 w-4 rounded-md border border-[#E4E4E7]/90 dark:border-[#20252D]/90 bg-white/92 dark:bg-[#0C0F14]/92 backdrop-blur-sm text-[#94A3B8] dark:text-[#64748B] shrink-0"
              >
                <GripVertical className="h-3 w-3 stroke-[1.75]" />
              </span>

              {canShowSmcHud && hudSnapshot && (
                <VelaWinRateHud
                  viewMode="pill"
                  isExpanded={effectiveHudDetail === 'smc'}
                  onToggleExpanded={() => toggleHud('smc')}
                  snapshot={hudSnapshot}
                  wrSourceMode={smcSnrSettings.wrSourceMode}
                  replayWrMode={smcSnrSettings.replayWrMode}
                  activeChartTimeframe={smcSnrSnapshot?.timeframe}
                  lotSize={smcSnrSettings.lotSize}
                  showProfitUsd={smcSnrSettings.showProfitUsd}
                  defaultTargetLabel={smcTargetLabel}
                  capitalConfig={capitalConfig}
                  onChangeCapitalConfig={handleCapitalConfigChange}
                  isEn={isEn}
                  onChangeWrSource={(mode) =>
                    handleSmcSnrSettingsChange({ ...smcSnrSettings, wrSourceMode: mode })
                  }
                  onChangeReplayWrMode={(mode) =>
                    handleSmcSnrSettingsChange({ ...smcSnrSettings, replayWrMode: mode })
                  }
                  onChangeLotSize={(lot) =>
                    handleSmcSnrSettingsChange({ ...smcSnrSettings, lotSize: lot })
                  }
                  onOpenSignalManager={() => {
                    setWorkspaceOptionsOpen(false);
                    setSessionSettingsOpen(false);
                    setSnrSndSettingsOpen(false);
                    setMicroStepSettingsOpen(false);
                    setCryptoVwapFibSettingsOpen(false);
                    setSmcSnrSettingsOpen(true);
                  }}
                />
              )}

              {canShowSnrHud && snrHudSnapshot && (
                <VelaSnrWinRateHud
                  viewMode="pill"
                  isExpanded={effectiveHudDetail === 'snr'}
                  onToggleExpanded={() => toggleHud('snr')}
                  snapshot={snrHudSnapshot}
                  defaultTargetLabel={snrTargetLabel}
                  lotSize={snrSndSettings.lotSize}
                  showProfitUsd={snrSndSettings.showProfitUsd}
                  replayWrMode={snrSndSettings.replayWrMode}
                  capitalConfig={capitalConfig}
                  onChangeCapitalConfig={handleCapitalConfigChange}
                  isEn={isEn}
                  onChangeReplayWrMode={(mode) =>
                    handleSnrSndSettingsChange({ ...snrSndSettings, replayWrMode: mode })
                  }
                  onChangeLotSize={(lot) =>
                    handleSnrSndSettingsChange({ ...snrSndSettings, lotSize: lot })
                  }
                  onOpenSignalManager={() => {
                    setWorkspaceOptionsOpen(false);
                    setSessionSettingsOpen(false);
                    setSmcSnrSettingsOpen(false);
                    setMicroStepSettingsOpen(false);
                    setCryptoVwapFibSettingsOpen(false);
                    setSnrSndSettingsOpen(true);
                  }}
                />
              )}

              {canShowStepHud && stepHudSnapshot && (
                <VelaMicroStepWinRateHud
                  viewMode="pill"
                  isExpanded={effectiveHudDetail === 'step'}
                  onToggleExpanded={() => toggleHud('step')}
                  snapshot={stepHudSnapshot}
                  lotSize={microStepSettings.lotSize}
                  showProfitUsd={microStepSettings.showProfitUsd}
                  replayWrMode={microStepSettings.replayWrMode}
                  capitalConfig={capitalConfig}
                  onChangeCapitalConfig={handleCapitalConfigChange}
                  isEn={isEn}
                  onChangeReplayWrMode={(mode) =>
                    handleMicroStepSettingsChange({ ...microStepSettings, replayWrMode: mode })
                  }
                  onChangeLotSize={(lot) =>
                    handleMicroStepSettingsChange({ ...microStepSettings, lotSize: lot })
                  }
                  onOpenSignalManager={() => {
                    setWorkspaceOptionsOpen(false);
                    setSessionSettingsOpen(false);
                    setSmcSnrSettingsOpen(false);
                    setSnrSndSettingsOpen(false);
                    setCryptoVwapFibSettingsOpen(false);
                    setMicroStepSettingsOpen(true);
                  }}
                />
              )}

              {canShowCryptoHud && cryptoHudSnapshot && (
                <VelaCryptoWinRateHud
                  viewMode="pill"
                  isExpanded={effectiveHudDetail === 'crypto'}
                  onToggleExpanded={() => toggleHud('crypto')}
                  snapshot={cryptoHudSnapshot}
                  settings={cryptoVwapFibSettings}
                  defaultTargetLabel={cryptoTargetLabel}
                  accountCapitalUsdt={cryptoVwapFibSettings.accountCapitalUsdt}
                  riskPercent={cryptoVwapFibSettings.riskPercent}
                  showNetUsdt={cryptoVwapFibSettings.showNetUsdt}
                  replayWrMode={cryptoVwapFibSettings.replayWrMode}
                  isEn={isEn}
                  onPatchSettings={(patch) =>
                    handleCryptoSettingsChange({ ...cryptoVwapFibSettings, ...patch })
                  }
                  onChangeReplayWrMode={(mode) =>
                    handleCryptoSettingsChange({ ...cryptoVwapFibSettings, replayWrMode: mode })
                  }
                  onChangeCapitalUsdt={(accountCapitalUsdt) =>
                    handleCryptoSettingsChange({ ...cryptoVwapFibSettings, accountCapitalUsdt })
                  }
                  onChangeRiskPercent={(riskPercent) =>
                    handleCryptoSettingsChange({ ...cryptoVwapFibSettings, riskPercent })
                  }
                  onOpenSignalManager={() => {
                    setWorkspaceOptionsOpen(false);
                    setSessionSettingsOpen(false);
                    setSmcSnrSettingsOpen(false);
                    setSnrSndSettingsOpen(false);
                    setMicroStepSettingsOpen(false);
                    setCryptoVwapFibSettingsOpen(true);
                  }}
                />
              )}

              {canShowTotalHud && (
                <VelaCombinedProfitHud
                  viewMode="pill"
                  isExpanded={effectiveHudDetail === 'total'}
                  onToggleExpanded={() => toggleHud('total')}
                  activeTicker={activeTicker}
                  smcEnabled={smcSnrEnabled}
                  smcSnapshot={hudSnapshot}
                  smcWrSourceMode={smcSnrSettings.wrSourceMode}
                  smcReplayWrMode={smcSnrSettings.replayWrMode}
                  smcTargetLabel={smcTargetLabel}
                  smcLotSize={smcSnrSettings.lotSize}
                  snrEnabled={snrSndEnabled}
                  snrSnapshot={snrHudSnapshot}
                  snrReplayWrMode={snrSndSettings.replayWrMode}
                  snrTargetLabel={snrTargetLabel}
                  snrLotSize={snrSndSettings.lotSize}
                  microStepEnabled={microStepEnabled}
                  microStepSnapshot={stepHudSnapshot}
                  microStepReplayWrMode={microStepSettings.replayWrMode}
                  microStepTargetLabel={stepTargetLabel}
                  microStepLotSize={microStepSettings.lotSize}
                  cryptoEnabled={cryptoVwapFibEnabled}
                  cryptoSnapshot={cryptoHudSnapshot}
                  cryptoReplayWrMode={cryptoVwapFibSettings.replayWrMode}
                  cryptoTargetLabel={cryptoTargetLabel}
                  cryptoSizingLabel={
                    cryptoVwapFibSettings.sizingMode === 'MARGIN_LEVERAGE'
                      ? `${cryptoVwapFibSettings.marginOpenPct}%·${cryptoVwapFibSettings.maxLeverage}x`
                      : `${cryptoVwapFibSettings.riskPercent}%R`
                  }
                  capitalConfig={capitalConfig}
                  onChangeCapitalConfig={handleCapitalConfigChange}
                  isEn={isEn}
                />
              )}

              {hudDockPos !== null && (
                <button
                  type="button"
                  data-testid="vela-hud-dock-reset-pos"
                  onPointerDown={(e) => e.stopPropagation()}
                  onClick={handleResetHudDockPos}
                  aria-label={tr('Reset posisi HUD', 'Reset HUD position')}
                  title={tr('Reset ke posisi awal', 'Reset to default position')}
                  className="inline-flex items-center justify-center h-6 w-6 rounded-md border border-[#E4E4E7]/90 dark:border-[#20252D]/90 bg-white/92 dark:bg-[#0C0F14]/92 backdrop-blur-sm text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer touch-manipulation shrink-0"
                >
                  <LocateFixed className="h-3 w-3 stroke-[1.75]" />
                </button>
              )}
            </div>
          );

          return (
            <>
              {(canShowSmcHud ||
                canShowSnrHud ||
                canShowStepHud ||
                canShowCryptoHud ||
                canShowTotalHud) && (
                <div
                  ref={hudDockRef}
                  data-testid="vela-hud-dock"
                  style={dockPositionStyle}
                  className={`pointer-events-none absolute ${dockPositionClass} z-20 flex flex-col items-start gap-1.5 max-w-[calc(100%-64px)] select-none`}
                >
                  {dockInUpperHalf ? (
                    <>
                      {pillStripNode}
                      {detailNode}
                    </>
                  ) : (
                    <>
                      {detailNode}
                      {pillStripNode}
                    </>
                  )}
                </div>
              )}

              {smcSnrSettingsOpen && (
                <VelaSmcSnrSettingsPopover
                  settings={smcSnrSettings}
                  snapshot={hudSnapshot}
                  activeTicker={activeTicker}
                  isEn={isEn}
                  onChange={handleSmcSnrSettingsChange}
                  onReset={handleResetSmcSnrSettings}
                  onDismissSignal={handleDismissSignal}
                  onRestoreSignal={handleRestoreSignal}
                  onRestoreAllSignals={handleRestoreAllSignals}
                  onConvertToDrawing={handleConvertSignalToDrawing}
                  onClose={() => setSmcSnrSettingsOpen(false)}
                />
              )}

              {snrSndSettingsOpen && (
                <VelaSnrSndSettingsPopover
                  settings={snrSndSettings}
                  snapshot={snrHudSnapshot}
                  activeTicker={activeTicker}
                  isEn={isEn}
                  onChange={handleSnrSndSettingsChange}
                  onReset={handleResetSnrSndSettings}
                  onDismissSignal={handleDismissSnrSignal}
                  onRestoreSignal={handleRestoreSnrSignal}
                  onRestoreAllSignals={handleRestoreAllSnrSignals}
                  onConvertToDrawing={handleConvertSnrSignalToDrawing}
                  onClose={() => setSnrSndSettingsOpen(false)}
                />
              )}

              {microStepSettingsOpen && (
                <VelaMicroStepSettingsPopover
                  settings={microStepSettings}
                  profiles={microStepProfiles}
                  snapshot={stepHudSnapshot}
                  activeTicker={activeTicker}
                  isEn={isEn}
                  onChange={handleMicroStepSettingsChange}
                  onSwitchProfile={handleSwitchMicroStepProfile}
                  onReset={handleResetMicroStepSettings}
                  onDismissSignal={handleDismissMicroStepSignal}
                  onRestoreSignal={handleRestoreMicroStepSignal}
                  onRestoreAllSignals={handleRestoreAllMicroStepSignals}
                  onConvertToDrawing={handleConvertMicroStepSignalToDrawing}
                  onClose={() => setMicroStepSettingsOpen(false)}
                />
              )}

              {cryptoVwapFibSettingsOpen && (
                <VelaCryptoVwapFibSettingsPopover
                  settings={cryptoVwapFibSettings}
                  snapshot={cryptoHudSnapshot}
                  activeTicker={activeTicker}
                  isEn={isEn}
                  onChange={handleCryptoSettingsChange}
                  onReset={handleResetCryptoSettings}
                  onDismissSignal={handleDismissCryptoSignal}
                  onRestoreSignal={handleRestoreCryptoSignal}
                  onRestoreAllSignals={handleRestoreAllCryptoSignals}
                  onConvertToDrawing={handleConvertCryptoSignalToDrawing}
                  onClose={() => setCryptoVwapFibSettingsOpen(false)}
                />
              )}
            </>
          );
        })()}

        {sessionSettingsOpen && (
          <VelaSessionSettingsPopover
            settings={sessionSettings}
            isEn={isEn}
            onChange={handleSessionSettingsChange}
            onReset={handleResetSessionSettings}
            onClose={() => setSessionSettingsOpen(false)}
          />
        )}
      </div>
    </div>
  );
};

export default VelaBetaChartView;
