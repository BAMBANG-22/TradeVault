/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Chart-Integrated Simulation Window Ledger for XAUUSD (M5 · SMC + SNR) and BTCUSDT (M30 · Crypto VWAP-Fib).
 *
 * Design principles:
 * - 100% Parity with Chart Indicators: Simulation does NOT generate its own fake/separate signals.
 *   It strictly records signals produced by the chart's own backtest engines (`tradevault-smc-snr`,
 *   `tradevault-snr-snd`, `tradevault-crypto-vwap-fib`) within active ON windows.
 * - Pre-Existing Setup Exclusion: Any setup confirmed at or before a window's `startMs` (plus any
 *   already-active setup captured in `excludedSignalIds` at ON time) is NEVER taken by Simulation,
 *   so Simulation waits for the next fresh setup and aligns with Backtest going forward.
 * - Lossless ON/OFF Persistence: Turning Simulation OFF closes the active window and restores the
 *   full historical Backtest on chart without erasing any previously recorded Sim trades.
 * - Strictly Isolated: Separate storage keys from historical Backtest and TradeVault's main journal.
 */

import type { VelaTrackedSignal } from './velaSmcSnrIndicator';
import type { VelaSnrSignal } from './velaSnrSndIndicator';
import type { VelaCryptoSignal } from './velaCryptoVwapFibIndicator';

export type XauSimEngineMode = 'BOTH' | 'SMC' | 'SNR';

export interface SimWindow {
  startMs: number;
  endMs: number | null;
}

export interface XauSimModeState {
  version: 1;
  enabled: boolean;
  engineMode: XauSimEngineMode;
  windows: SimWindow[];
  excludedSignalIds: string[];
  archivedSmcSignals: VelaTrackedSignal[];
  archivedSnrSignals: VelaSnrSignal[];
  updatedAtMs: number;
}

export interface BtcSimModeState {
  version: 1;
  enabled: boolean;
  windows: SimWindow[];
  excludedSignalIds: string[];
  archivedCryptoSignals: VelaCryptoSignal[];
  updatedAtMs: number;
}

export const XAU_SIM_MODE_STORAGE_KEY = 'tradevault_xau_sim_mode_v1';
export const BTC_SIM_MODE_STORAGE_KEY = 'tradevault_btc_sim_mode_v1';

const MAX_ARCHIVED_SIGNALS = 300;
const MAX_EXCLUDED_IDS = 500;

export function isXauSimTicker(ticker?: string | null): boolean {
  const clean = String(ticker || '')
    .trim()
    .toUpperCase()
    .replace(/^.*:/, '')
    .replace(/[/\s-]/g, '');
  return clean === 'XAUUSD';
}

export function isBtcSimTicker(ticker?: string | null): boolean {
  const clean = String(ticker || '')
    .trim()
    .toUpperCase()
    .replace(/^.*:/, '')
    .replace(/[/\s-]/g, '');
  return clean.includes('BTC');
}

export function resolveSignalBarDurationMs(
  sourceTfLabel?: string | null,
  fallbackMs = 5 * 60_000
): number {
  const tf = String(sourceTfLabel || '')
    .trim()
    .toUpperCase();
  if (tf === 'M1' || tf === '1') return 60_000;
  if (tf === 'M5' || tf === '5') return 5 * 60_000;
  if (tf === 'M15' || tf === '15') return 15 * 60_000;
  if (tf === 'M30' || tf === '30') return 30 * 60_000;
  if (tf === 'H1' || tf === '1H' || tf === '60') return 60 * 60_000;
  if (tf === 'H4' || tf === '4H' || tf === '240') return 4 * 60 * 60_000;
  return fallbackMs;
}

function normalizeWindows(raw: unknown): SimWindow[] {
  if (!Array.isArray(raw)) return [];
  const out: SimWindow[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const w = item as Partial<SimWindow>;
    const startMs = Number(w.startMs);
    if (!Number.isFinite(startMs) || startMs <= 0) continue;
    const endRaw = w.endMs;
    const endMs =
      endRaw === null || endRaw === undefined
        ? null
        : Number.isFinite(Number(endRaw)) && Number(endRaw) >= startMs
          ? Number(endRaw)
          : startMs;
    out.push({ startMs, endMs });
  }
  return out;
}

function normalizeExcludedIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const v of raw) {
    if (typeof v === 'string' && v.trim() && !seen.has(v)) {
      seen.add(v);
      out.push(v);
    }
  }
  return out.slice(-MAX_EXCLUDED_IDS);
}

export function createEmptyXauSimState(): XauSimModeState {
  return {
    version: 1,
    enabled: false,
    engineMode: 'BOTH',
    windows: [],
    excludedSignalIds: [],
    archivedSmcSignals: [],
    archivedSnrSignals: [],
    updatedAtMs: Date.now(),
  };
}

export function createEmptyBtcSimState(): BtcSimModeState {
  return {
    version: 1,
    enabled: false,
    windows: [],
    excludedSignalIds: [],
    archivedCryptoSignals: [],
    updatedAtMs: Date.now(),
  };
}

export function normalizeXauSimState(raw?: Partial<XauSimModeState> | null): XauSimModeState {
  const src = raw ?? {};
  const modeRaw = src.engineMode;
  const engineMode: XauSimEngineMode =
    modeRaw === 'SMC' || modeRaw === 'SNR' || modeRaw === 'BOTH' ? modeRaw : 'BOTH';
  const windows = normalizeWindows(src.windows);
  const enabled = Boolean(src.enabled) && windows.some((w) => w.endMs === null);
  return {
    version: 1,
    enabled,
    engineMode,
    windows,
    excludedSignalIds: normalizeExcludedIds(src.excludedSignalIds),
    archivedSmcSignals: Array.isArray(src.archivedSmcSignals)
      ? src.archivedSmcSignals.slice(0, MAX_ARCHIVED_SIGNALS)
      : [],
    archivedSnrSignals: Array.isArray(src.archivedSnrSignals)
      ? src.archivedSnrSignals.slice(0, MAX_ARCHIVED_SIGNALS)
      : [],
    updatedAtMs: Number.isFinite(Number(src.updatedAtMs)) ? Number(src.updatedAtMs) : Date.now(),
  };
}

export function normalizeBtcSimState(raw?: Partial<BtcSimModeState> | null): BtcSimModeState {
  const src = raw ?? {};
  const windows = normalizeWindows(src.windows);
  const enabled = Boolean(src.enabled) && windows.some((w) => w.endMs === null);
  return {
    version: 1,
    enabled,
    windows,
    excludedSignalIds: normalizeExcludedIds(src.excludedSignalIds),
    archivedCryptoSignals: Array.isArray(src.archivedCryptoSignals)
      ? src.archivedCryptoSignals.slice(0, MAX_ARCHIVED_SIGNALS)
      : [],
    updatedAtMs: Number.isFinite(Number(src.updatedAtMs)) ? Number(src.updatedAtMs) : Date.now(),
  };
}

export function loadXauSimState(): XauSimModeState {
  if (typeof window === 'undefined') return createEmptyXauSimState();
  try {
    const raw = window.localStorage.getItem(XAU_SIM_MODE_STORAGE_KEY);
    if (!raw) return createEmptyXauSimState();
    return normalizeXauSimState(JSON.parse(raw) as Partial<XauSimModeState>);
  } catch {
    return createEmptyXauSimState();
  }
}

export function saveXauSimState(state: XauSimModeState): XauSimModeState {
  const normalized = normalizeXauSimState(state);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(XAU_SIM_MODE_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // ignore storage errors
    }
  }
  return normalized;
}

export function loadBtcSimState(): BtcSimModeState {
  if (typeof window === 'undefined') return createEmptyBtcSimState();
  try {
    const raw = window.localStorage.getItem(BTC_SIM_MODE_STORAGE_KEY);
    if (!raw) return createEmptyBtcSimState();
    return normalizeBtcSimState(JSON.parse(raw) as Partial<BtcSimModeState>);
  } catch {
    return createEmptyBtcSimState();
  }
}

export function saveBtcSimState(state: BtcSimModeState): BtcSimModeState {
  const normalized = normalizeBtcSimState(state);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(BTC_SIM_MODE_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // ignore storage errors
    }
  }
  return normalized;
}

export function isConfirmedInSimWindows(
  signalId: string,
  createdTimeMs: number,
  barDurationMs: number,
  windows: readonly SimWindow[],
  excludedSignalIds: ReadonlySet<string> | readonly string[]
): boolean {
  if (windows.length === 0) return false;
  if (Array.isArray(excludedSignalIds)) {
    if (excludedSignalIds.includes(signalId)) return false;
  } else if ((excludedSignalIds as ReadonlySet<string>).has(signalId)) {
    return false;
  }
  const confirmedAtMs = createdTimeMs + barDurationMs;
  for (const w of windows) {
    if (confirmedAtMs > w.startMs && (w.endMs === null || confirmedAtMs <= w.endMs)) {
      return true;
    }
  }
  return false;
}

function collectNewExcludedIds<T extends { id: string; createdTimeMs: number; sourceTfLabel?: string }>(
  candidates: readonly T[],
  fallbackBarMs: number,
  priorWindows: readonly SimWindow[],
  existingExcluded: readonly string[]
): string[] {
  const existingSet = new Set(existingExcluded);
  for (const sig of candidates) {
    const barMs = resolveSignalBarDurationMs(sig.sourceTfLabel, fallbackBarMs);
    const alreadyInPriorSimWindow = isConfirmedInSimWindows(
      sig.id,
      sig.createdTimeMs,
      barMs,
      priorWindows,
      existingSet
    );
    // Any setup NOT belonging to an earlier Sim window is pre-existing history / running backtest setup
    // and must NEVER be pulled into the newly opened Sim window.
    if (!alreadyInPriorSimWindow) {
      existingSet.add(sig.id);
    }
  }
  return Array.from(existingSet).slice(-MAX_EXCLUDED_IDS);
}

export function toggleXauSimEnabled(
  prevState: XauSimModeState,
  nextEnabled: boolean,
  currentChartSignals: ReadonlyArray<{ id: string; createdTimeMs: number; sourceTfLabel?: string }> = [],
  nowMs = Date.now()
): XauSimModeState {
  if (nextEnabled) {
    if (prevState.enabled && prevState.windows.some((w) => w.endMs === null)) {
      return prevState;
    }
    const closedPrevWindows = prevState.windows.map((w) =>
      w.endMs === null ? { ...w, endMs: nowMs } : w
    );
    const excludedSignalIds = collectNewExcludedIds(
      currentChartSignals,
      5 * 60_000,
      closedPrevWindows,
      prevState.excludedSignalIds
    );
    return saveXauSimState({
      ...prevState,
      enabled: true,
      windows: [...closedPrevWindows, { startMs: nowMs, endMs: null }],
      excludedSignalIds,
      updatedAtMs: nowMs,
    });
  }

  const closedWindows = prevState.windows.map((w) =>
    w.endMs === null ? { ...w, endMs: Math.max(w.startMs, nowMs) } : w
  );
  return saveXauSimState({
    ...prevState,
    enabled: false,
    windows: closedWindows,
    updatedAtMs: nowMs,
  });
}

export function setXauSimEngineMode(
  prevState: XauSimModeState,
  engineMode: XauSimEngineMode
): XauSimModeState {
  return saveXauSimState({
    ...prevState,
    engineMode,
    updatedAtMs: Date.now(),
  });
}

export function resetXauSimState(prevState?: XauSimModeState): XauSimModeState {
  const engineMode = prevState?.engineMode ?? 'BOTH';
  return saveXauSimState({
    ...createEmptyXauSimState(),
    engineMode,
    updatedAtMs: Date.now(),
  });
}

export function toggleBtcSimEnabled(
  prevState: BtcSimModeState,
  nextEnabled: boolean,
  currentChartSignals: ReadonlyArray<{ id: string; createdTimeMs: number; sourceTfLabel?: string }> = [],
  nowMs = Date.now()
): BtcSimModeState {
  if (nextEnabled) {
    if (prevState.enabled && prevState.windows.some((w) => w.endMs === null)) {
      return prevState;
    }
    const closedPrevWindows = prevState.windows.map((w) =>
      w.endMs === null ? { ...w, endMs: nowMs } : w
    );
    const excludedSignalIds = collectNewExcludedIds(
      currentChartSignals,
      30 * 60_000,
      closedPrevWindows,
      prevState.excludedSignalIds
    );
    return saveBtcSimState({
      ...prevState,
      enabled: true,
      windows: [...closedPrevWindows, { startMs: nowMs, endMs: null }],
      excludedSignalIds,
      updatedAtMs: nowMs,
    });
  }

  const closedWindows = prevState.windows.map((w) =>
    w.endMs === null ? { ...w, endMs: Math.max(w.startMs, nowMs) } : w
  );
  return saveBtcSimState({
    ...prevState,
    enabled: false,
    windows: closedWindows,
    updatedAtMs: nowMs,
  });
}

export function resetBtcSimState(): BtcSimModeState {
  return saveBtcSimState({
    ...createEmptyBtcSimState(),
    updatedAtMs: Date.now(),
  });
}

function mergeScopedSignals<
  T extends {
    id: string;
    createdTimeMs: number;
    status: string;
    closedTimeMs: number | null;
    rMultiple: number | null;
    pips: number | null;
    sourceTfLabel?: string;
    isDismissed?: boolean;
    splitTp1Secured?: boolean;
    splitOutcomeTag?: string;
  },
>(
  liveSignals: readonly T[],
  archivedSignals: readonly T[],
  windows: readonly SimWindow[],
  excludedIds: readonly string[],
  fallbackBarMs: number
): { merged: T[]; archiveChanged: boolean; nextArchive: T[] } {
  const excludedSet = new Set(excludedIds);
  const byId = new Map<string, T>();

  for (const s of archivedSignals) {
    const barMs = resolveSignalBarDurationMs(s.sourceTfLabel, fallbackBarMs);
    if (isConfirmedInSimWindows(s.id, s.createdTimeMs, barMs, windows, excludedSet)) {
      byId.set(s.id, s);
    }
  }

  let archiveChanged = byId.size !== archivedSignals.length;
  for (const s of liveSignals) {
    const barMs = resolveSignalBarDurationMs(s.sourceTfLabel, fallbackBarMs);
    if (!isConfirmedInSimWindows(s.id, s.createdTimeMs, barMs, windows, excludedSet)) continue;
    const prev = byId.get(s.id);
    if (
      !prev ||
      prev.status !== s.status ||
      prev.closedTimeMs !== s.closedTimeMs ||
      prev.rMultiple !== s.rMultiple ||
      prev.pips !== s.pips ||
      Boolean(prev.isDismissed) !== Boolean(s.isDismissed) ||
      Boolean(prev.splitTp1Secured) !== Boolean(s.splitTp1Secured) ||
      prev.splitOutcomeTag !== s.splitOutcomeTag
    ) {
      archiveChanged = true;
    }
    byId.set(s.id, s);
  }

  const merged = Array.from(byId.values())
    .sort((a, b) => b.createdTimeMs - a.createdTimeMs)
    .slice(0, MAX_ARCHIVED_SIGNALS);

  return { merged, archiveChanged, nextArchive: merged };
}

export function syncAndScopeXauSmcSignals(
  liveChartEngineSignals: readonly VelaTrackedSignal[],
  state: XauSimModeState,
  defaultBarMs: number
): VelaTrackedSignal[] {
  if (!state.enabled) return [];
  if (state.engineMode === 'SNR') return [];

  const { merged, archiveChanged, nextArchive } = mergeScopedSignals(
    liveChartEngineSignals,
    state.archivedSmcSignals,
    state.windows,
    state.excludedSignalIds,
    defaultBarMs
  );

  if (archiveChanged) {
    saveXauSimState({
      ...state,
      archivedSmcSignals: nextArchive,
      updatedAtMs: Date.now(),
    });
  }

  return merged;
}

export function syncAndScopeXauSnrSignals(
  liveSignals: readonly VelaSnrSignal[],
  state: XauSimModeState,
  defaultBarMs: number
): VelaSnrSignal[] {
  if (!state.enabled) return [];
  if (state.engineMode === 'SMC') return [];

  const { merged, archiveChanged, nextArchive } = mergeScopedSignals(
    liveSignals,
    state.archivedSnrSignals,
    state.windows,
    state.excludedSignalIds,
    defaultBarMs
  );

  if (archiveChanged) {
    saveXauSimState({
      ...state,
      archivedSnrSignals: nextArchive,
      updatedAtMs: Date.now(),
    });
  }

  return merged;
}

export function syncAndScopeBtcCryptoSignals(
  liveSignals: readonly VelaCryptoSignal[],
  state: BtcSimModeState,
  defaultBarMs: number
): VelaCryptoSignal[] {
  if (!state.enabled) return [];

  const { merged, archiveChanged, nextArchive } = mergeScopedSignals(
    liveSignals,
    state.archivedCryptoSignals,
    state.windows,
    state.excludedSignalIds,
    defaultBarMs
  );

  if (archiveChanged) {
    saveBtcSimState({
      ...state,
      archivedCryptoSignals: nextArchive,
      updatedAtMs: Date.now(),
    });
  }

  return merged;
}

export function getSimScopeSignature(ticker?: string | null, isReplay = false): string {
  if (isReplay) return 'replay';
  if (isXauSimTicker(ticker)) {
    const st = loadXauSimState();
    if (!st.enabled) return 'xau:off';
    const lastWin = st.windows[st.windows.length - 1];
    return `xau:on:${st.engineMode}:${st.windows.length}:${lastWin?.startMs ?? 0}`;
  }
  if (isBtcSimTicker(ticker)) {
    const st = loadBtcSimState();
    if (!st.enabled) return 'btc:off';
    const lastWin = st.windows[st.windows.length - 1];
    return `btc:on:${st.windows.length}:${lastWin?.startMs ?? 0}`;
  }
  return 'default';
}
