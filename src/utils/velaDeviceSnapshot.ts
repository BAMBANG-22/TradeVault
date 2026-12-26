/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Exact cross-device Chart Mirror Snapshot (Settings + IndexedDB Candles).
 *
 * Purpose:
 * - Lets users export the exact candle history & indicator/simulation settings from one
 *   device (e.g. installed Android APK) and import them into another (e.g. Chrome/PC) so
 *   both charts evaluate identical bars, signals, win rate, and USD P&L.
 * - Strictly excludes sensitive credentials (never exports API keys, Supabase config, or tokens).
 */

import type { OHLCV } from '@luxalgo/vela';
import {
  MT5_PRICE_OFFSET_CHANGE_EVENT,
  MT5_PRICE_OFFSET_STORAGE_KEY,
  SIGNAL_STRATEGY_MODE_CHANGE_EVENT,
  SIGNAL_STRATEGY_MODE_STORAGE_KEY,
  TRADING_CONFLUENCE_MODE_CHANGE_EVENT,
  TRADING_CONFLUENCE_MODE_STORAGE_KEY,
} from './confluenceEngine';
import { exportFile, type ExportResult } from './fileExport';
import {
  listAllVelaHistorySummaries,
  normalizeVelaHistoryFeed,
  readVelaHistoryBars,
  replaceVelaHistoryBars,
  type VelaHistoryFeed,
} from './velaCandleHistoryDb';
import {
  normalizeVelaCapitalConfig,
  saveVelaCapitalConfig,
  VELA_CAPITAL_CONFIG_STORAGE_KEY,
  type VelaCapitalConfig,
} from './velaCapitalSimulation';
import {
  normalizeSessionSettings,
  type VelaSessionSettings,
} from './velaSessionIndicator';
import {
  gunzipJson,
  gzipJsonBytes,
  supportsGzipStreams,
  type SharedArchivePackedTuple,
} from './velaSharedMarketArchive';
import {
  loadDismissedVelaSignalIds,
  loadVelaSmcSnrEnabled,
  loadVelaSmcSnrSettings,
  normalizeVelaSmcSnrSettings,
  normalizeVelaTickerKey,
  saveDismissedVelaSignalIds,
  saveVelaSmcSnrEnabled,
  saveVelaSmcSnrSettings,
  type VelaSmcSnrSettings,
} from './velaSmcSnrIndicator';
import {
  loadDismissedVelaSnrSignalIds,
  loadVelaSnrSndEnabled,
  loadVelaSnrSndSettings,
  normalizeVelaSnrSndSettings,
  saveDismissedVelaSnrSignalIds,
  saveVelaSnrSndEnabled,
  saveVelaSnrSndSettings,
  type VelaSnrSndSettings,
} from './velaSnrSndIndicator';
import {
  loadDismissedVelaCryptoSignalIds,
  loadVelaCryptoVwapFibEnabled,
  loadVelaCryptoVwapFibSettings,
  normalizeVelaCryptoVwapFibSettings,
  saveDismissedVelaCryptoSignalIds,
  saveVelaCryptoVwapFibEnabled,
  saveVelaCryptoVwapFibSettings,
  type VelaCryptoVwapFibSettings,
} from './velaCryptoVwapFibIndicator';
import {
  getDefaultMicroStepSettingsForProfile,
  loadDismissedVelaMicroStepSignalIds,
  loadVelaMicroStepEnabled,
  loadVelaMicroStepProfiles,
  loadVelaMicroStepSettings,
  normalizeVelaMicroStepSettings,
  saveDismissedVelaMicroStepSignalIds,
  saveVelaMicroStepEnabled,
  saveVelaMicroStepProfiles,
  saveVelaMicroStepSettings,
  type VelaMicroStepProfileMap,
  type VelaMicroStepSettings,
} from './velaMicroStepIndicator';

const SNAPSHOT_MAGIC = 'TRADEVAULT_VELA_MIRROR';
const SNAPSHOT_VERSION = 1;
const MAX_SNAPSHOT_BYTES = 25 * 1024 * 1024; // 25 MB safety cap
const MAX_SERIES_COUNT = 16;
const MAX_BARS_PER_SERIES = 45_000;

const VELA_FEED_KEY = 'tradevault_vela_beta_feed_v1';
const VELA_SESSIONS_ENABLED_KEY = 'tradevault_vela_beta_sessions_v1';
const VELA_SESSIONS_CONFIG_KEY = 'tradevault_vela_beta_sessions_config_v1';
const VELA_COMBINED_HUD_ENABLED_KEY = 'tradevault_vela_combined_hud_enabled_v1';
const CANDLE_CACHE_PREFIX = 'tradevault_candle_cache_v5_';

const ALLOWED_TIMEFRAMES = new Set(['1', '3', '5', '15', '30', '60', '240', '1D', '1W']);
const TICKER_REGEX = /^[A-Z0-9]{3,16}$/;
const ALLOWED_STRATEGY_MODES = new Set(['AUTO', 'SMC', 'SNR', 'BOTH']);
const ALLOWED_CONFLUENCE_MODES = new Set(['CONSERVATIVE', 'NORMAL', 'AGGRESSIVE', 'SCALPING']);

export interface VelaDeviceMirrorSettings {
  feedPreference: VelaHistoryFeed;
  smcSnrEnabled: boolean;
  smcSnrSettings: VelaSmcSnrSettings;
  smcSnrDismissedIds: string[];
  snrSndEnabled: boolean;
  snrSndSettings: VelaSnrSndSettings;
  snrSndDismissedIds: string[];
  microStepEnabled?: boolean;
  microStepSettings?: VelaMicroStepSettings;
  microStepProfiles?: VelaMicroStepProfileMap;
  microStepDismissedIds?: string[];
  cryptoVwapFibEnabled?: boolean;
  cryptoVwapFibSettings?: VelaCryptoVwapFibSettings;
  cryptoVwapFibDismissedIds?: string[];
  capitalConfig: VelaCapitalConfig;
  sessionsEnabled: boolean;
  sessionSettings: VelaSessionSettings;
  combinedHudEnabled: boolean;
  signalStrategyMode: string | null;
  mt5PriceOffset: number | null;
  tradingConfluenceMode: string | null;
}

export interface VelaDeviceMirrorSeries {
  timeframe: string;
  bars: SharedArchivePackedTuple[];
}

export interface VelaDeviceMirrorPayload {
  magic: typeof SNAPSHOT_MAGIC;
  v: typeof SNAPSHOT_VERSION;
  exportedAt: number;
  ticker: string;
  feed: VelaHistoryFeed;
  settings: VelaDeviceMirrorSettings;
  series: VelaDeviceMirrorSeries[];
}

export interface ExportMirrorResult {
  exportResult: ExportResult;
  fileName: string;
  ticker: string;
  feed: VelaHistoryFeed;
  timeframeCount: number;
  totalBars: number;
}

export interface ImportMirrorResult {
  ticker: string;
  feed: VelaHistoryFeed;
  timeframeCount: number;
  totalBars: number;
  exportedAt: number;
  settings: VelaDeviceMirrorSettings;
}

function packOhlcv(bars: readonly OHLCV[]): SharedArchivePackedTuple[] {
  const out: SharedArchivePackedTuple[] = new Array(bars.length);
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    if (b.volume !== undefined && Number.isFinite(b.volume)) {
      out[i] = [b.time, b.open, b.high, b.low, b.close, b.volume];
    } else {
      out[i] = [b.time, b.open, b.high, b.low, b.close];
    }
  }
  return out;
}

function unpackAndValidateBars(rawBars: unknown): OHLCV[] {
  if (!Array.isArray(rawBars)) return [];
  const cap = Math.min(rawBars.length, MAX_BARS_PER_SERIES);
  const out: OHLCV[] = [];
  for (let i = 0; i < cap; i++) {
    const row = rawBars[i];
    if (!Array.isArray(row) || row.length < 5) continue;
    const time = Number(row[0]);
    const open = Number(row[1]);
    const high = Number(row[2]);
    const low = Number(row[3]);
    const close = Number(row[4]);
    if (
      !Number.isFinite(time) ||
      !Number.isFinite(open) ||
      !Number.isFinite(high) ||
      !Number.isFinite(low) ||
      !Number.isFinite(close) ||
      high < low ||
      time <= 0
    ) {
      continue;
    }
    const vol = row.length >= 6 ? Number(row[5]) : NaN;
    out.push(
      Number.isFinite(vol)
        ? { time, open, high, low, close, volume: vol }
        : { time, open, high, low, close }
    );
  }
  return out;
}

function sanitizeDismissedIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const out: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim();
    if (!trimmed || trimmed.length > 160 || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
    if (out.length >= 2000) break;
  }
  return out;
}

function readLocalCapitalConfig(): VelaCapitalConfig {
  if (typeof window === 'undefined') return normalizeVelaCapitalConfig(null);
  try {
    const raw = window.localStorage.getItem(VELA_CAPITAL_CONFIG_STORAGE_KEY);
    return normalizeVelaCapitalConfig(raw ? JSON.parse(raw) : null);
  } catch {
    return normalizeVelaCapitalConfig(null);
  }
}

function readLocalBool(key: string, fallback: boolean): boolean {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === 'true') return true;
    if (raw === 'false') return false;
  } catch {
    // ignore storage errors
  }
  return fallback;
}

function readLocalSessionSettings(): VelaSessionSettings {
  if (typeof window === 'undefined') return normalizeSessionSettings(null);
  try {
    const raw = window.localStorage.getItem(VELA_SESSIONS_CONFIG_KEY);
    return normalizeSessionSettings(raw ? JSON.parse(raw) : null);
  } catch {
    return normalizeSessionSettings(null);
  }
}

function readLocalMt5Offset(): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(MT5_PRICE_OFFSET_STORAGE_KEY);
    if (raw === null || raw.trim() === '') return null;
    const n = Number(raw);
    return Number.isFinite(n) && Math.abs(n) <= 5000 ? n : null;
  } catch {
    return null;
  }
}

function clearLegacyCandleCachesForTicker(ticker: string, feed: VelaHistoryFeed): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return;
  try {
    const cleanTicker = normalizeVelaTickerKey(ticker);
    const keysToDelete: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (!k || !k.startsWith(CANDLE_CACHE_PREFIX)) continue;
      const upper = k.toUpperCase();
      if (!upper.includes(cleanTicker)) continue;
      const isBinKey = upper.startsWith(`${CANDLE_CACHE_PREFIX.toUpperCase()}BINANCE_`);
      if ((feed === 'binance' && isBinKey) || (feed === 'twelvedata' && !isBinKey)) {
        keysToDelete.push(k);
      }
    }
    for (const k of keysToDelete) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // ignore storage errors
  }
}

function formatDateTag(epochMs: number): string {
  const d = new Date(epochMs);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}_${pad(d.getHours())}${pad(d.getMinutes())}`;
}

export async function exportVelaDeviceMirror(params: {
  ticker: string;
  feed: VelaHistoryFeed;
  activeTimeframe?: string;
}): Promise<ExportMirrorResult> {
  const cleanTicker = normalizeVelaTickerKey(params.ticker);
  const cleanFeed = normalizeVelaHistoryFeed(params.feed);
  const nowMs = Date.now();

  const summaries = await listAllVelaHistorySummaries(cleanTicker, cleanFeed);
  const tfSet = new Set<string>(summaries.map((s) => s.timeframe));
  if (params.activeTimeframe && ALLOWED_TIMEFRAMES.has(params.activeTimeframe.toUpperCase())) {
    tfSet.add(params.activeTimeframe.toUpperCase());
  }
  tfSet.add('5'); // Always include M5 if present because SMC/SNR run on M5

  const series: VelaDeviceMirrorSeries[] = [];
  let totalBars = 0;

  for (const tf of Array.from(tfSet).sort()) {
    if (!ALLOWED_TIMEFRAMES.has(tf)) continue;
    if (series.length >= MAX_SERIES_COUNT) break;
    const bars = await readVelaHistoryBars(cleanTicker, tf, nowMs, cleanFeed);
    if (bars.length === 0) continue;
    series.push({ timeframe: tf, bars: packOhlcv(bars) });
    totalBars += bars.length;
  }

  let strategyMode: string | null = null;
  let confluenceMode: string | null = null;
  if (typeof window !== 'undefined') {
    try {
      const sRaw = window.localStorage.getItem(SIGNAL_STRATEGY_MODE_STORAGE_KEY);
      if (sRaw && ALLOWED_STRATEGY_MODES.has(sRaw.toUpperCase())) strategyMode = sRaw.toUpperCase();
      const cRaw = window.localStorage.getItem(TRADING_CONFLUENCE_MODE_STORAGE_KEY);
      if (cRaw && ALLOWED_CONFLUENCE_MODES.has(cRaw.toUpperCase())) confluenceMode = cRaw.toUpperCase();
    } catch {
      // ignore storage errors
    }
  }

  const payload: VelaDeviceMirrorPayload = {
    magic: SNAPSHOT_MAGIC,
    v: SNAPSHOT_VERSION,
    exportedAt: nowMs,
    ticker: cleanTicker,
    feed: cleanFeed,
    settings: {
      feedPreference: cleanFeed,
      smcSnrEnabled: loadVelaSmcSnrEnabled(),
      smcSnrSettings: loadVelaSmcSnrSettings(),
      smcSnrDismissedIds: loadDismissedVelaSignalIds(),
      snrSndEnabled: loadVelaSnrSndEnabled(),
      snrSndSettings: loadVelaSnrSndSettings(),
      snrSndDismissedIds: loadDismissedVelaSnrSignalIds(),
      microStepEnabled: loadVelaMicroStepEnabled(),
      microStepSettings: loadVelaMicroStepSettings(),
      microStepProfiles: loadVelaMicroStepProfiles(),
      microStepDismissedIds: loadDismissedVelaMicroStepSignalIds(),
      cryptoVwapFibEnabled: loadVelaCryptoVwapFibEnabled(),
      cryptoVwapFibSettings: loadVelaCryptoVwapFibSettings(),
      cryptoVwapFibDismissedIds: loadDismissedVelaCryptoSignalIds(),
      capitalConfig: readLocalCapitalConfig(),
      sessionsEnabled: readLocalBool(VELA_SESSIONS_ENABLED_KEY, true),
      sessionSettings: readLocalSessionSettings(),
      combinedHudEnabled: readLocalBool(VELA_COMBINED_HUD_ENABLED_KEY, true),
      signalStrategyMode: strategyMode,
      mt5PriceOffset: readLocalMt5Offset(),
      tradingConfluenceMode: confluenceMode,
    },
    series,
  };

  const baseName = `TradeVault_Mirror_${cleanTicker}_${cleanFeed}_${formatDateTag(nowMs)}`;
  let fileName: string;
  let data: Uint8Array | string;
  let mimeType: string;

  if (supportsGzipStreams()) {
    data = await gzipJsonBytes(payload);
    fileName = `${baseName}.json.gz`;
    mimeType = 'application/gzip';
  } else {
    data = JSON.stringify(payload);
    fileName = `${baseName}.json`;
    mimeType = 'application/json';
  }

  const exportResult = await exportFile({ data, fileName, mimeType });
  return {
    exportResult,
    fileName,
    ticker: cleanTicker,
    feed: cleanFeed,
    timeframeCount: series.length,
    totalBars,
  };
}

function validateMirrorPayload(raw: unknown): VelaDeviceMirrorPayload {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Format file mirror tidak valid.');
  }
  const doc = raw as Record<string, unknown>;
  if (doc.magic !== SNAPSHOT_MAGIC || doc.v !== SNAPSHOT_VERSION) {
    throw new Error('File ini bukan snapshot Mirror TradeVault yang didukung.');
  }

  const ticker = normalizeVelaTickerKey(typeof doc.ticker === 'string' ? doc.ticker : '');
  if (!TICKER_REGEX.test(ticker)) {
    throw new Error('Pair/ticker di dalam file mirror tidak valid.');
  }

  const feed = normalizeVelaHistoryFeed(typeof doc.feed === 'string' ? doc.feed : 'twelvedata');
  const exportedAt = Number(doc.exportedAt);
  const rawSettings = (doc.settings ?? {}) as Record<string, unknown>;

  const rawStrategy =
    typeof rawSettings.signalStrategyMode === 'string'
      ? rawSettings.signalStrategyMode.toUpperCase()
      : null;
  const rawConfluence =
    typeof rawSettings.tradingConfluenceMode === 'string'
      ? rawSettings.tradingConfluenceMode.toUpperCase()
      : null;
  const rawOffset = rawSettings.mt5PriceOffset;
  const mt5PriceOffset =
    typeof rawOffset === 'number' && Number.isFinite(rawOffset) && Math.abs(rawOffset) <= 5000
      ? rawOffset
      : null;

  const settings: VelaDeviceMirrorSettings = {
    feedPreference: normalizeVelaHistoryFeed(
      typeof rawSettings.feedPreference === 'string' ? rawSettings.feedPreference : feed
    ),
    smcSnrEnabled: rawSettings.smcSnrEnabled !== false,
    smcSnrSettings: normalizeVelaSmcSnrSettings(
      (rawSettings.smcSnrSettings as Record<string, unknown>) ?? null
    ),
    smcSnrDismissedIds: sanitizeDismissedIds(rawSettings.smcSnrDismissedIds),
    snrSndEnabled: rawSettings.snrSndEnabled !== false,
    snrSndSettings: normalizeVelaSnrSndSettings(
      (rawSettings.snrSndSettings as Record<string, unknown>) ?? null
    ),
    snrSndDismissedIds: sanitizeDismissedIds(rawSettings.snrSndDismissedIds),
    microStepEnabled: rawSettings.microStepEnabled === true,
    microStepSettings: normalizeVelaMicroStepSettings(
      (rawSettings.microStepSettings as Record<string, unknown>) ?? null
    ),
    microStepProfiles:
      rawSettings.microStepProfiles && typeof rawSettings.microStepProfiles === 'object'
        ? {
            PRO_V2: normalizeVelaMicroStepSettings({
              ...getDefaultMicroStepSettingsForProfile('PRO_V2'),
              ...(((rawSettings.microStepProfiles as Record<string, unknown>).PRO_V2 as Record<
                string,
                unknown
              >) ?? {}),
              engineProfile: 'PRO_V2',
            }),
            CLASSIC_V1: normalizeVelaMicroStepSettings({
              ...getDefaultMicroStepSettingsForProfile('CLASSIC_V1'),
              ...(((rawSettings.microStepProfiles as Record<string, unknown>)
                .CLASSIC_V1 as Record<string, unknown>) ?? {}),
              engineProfile: 'CLASSIC_V1',
            }),
          }
        : undefined,
    microStepDismissedIds: sanitizeDismissedIds(rawSettings.microStepDismissedIds),
    cryptoVwapFibEnabled: rawSettings.cryptoVwapFibEnabled === true,
    cryptoVwapFibSettings: normalizeVelaCryptoVwapFibSettings(
      (rawSettings.cryptoVwapFibSettings as Record<string, unknown>) ?? null
    ),
    cryptoVwapFibDismissedIds: sanitizeDismissedIds(rawSettings.cryptoVwapFibDismissedIds),
    capitalConfig: normalizeVelaCapitalConfig(
      (rawSettings.capitalConfig as Record<string, unknown>) ?? null
    ),
    sessionsEnabled: rawSettings.sessionsEnabled !== false,
    sessionSettings: normalizeSessionSettings(
      (rawSettings.sessionSettings as Record<string, unknown>) ?? null
    ),
    combinedHudEnabled: rawSettings.combinedHudEnabled !== false,
    signalStrategyMode: rawStrategy && ALLOWED_STRATEGY_MODES.has(rawStrategy) ? rawStrategy : null,
    mt5PriceOffset,
    tradingConfluenceMode:
      rawConfluence && ALLOWED_CONFLUENCE_MODES.has(rawConfluence) ? rawConfluence : null,
  };

  const rawSeries = Array.isArray(doc.series) ? doc.series : [];
  const series: VelaDeviceMirrorSeries[] = [];
  for (const item of rawSeries) {
    if (!item || typeof item !== 'object') continue;
    if (series.length >= MAX_SERIES_COUNT) break;
    const s = item as Record<string, unknown>;
    const tf = String(s.timeframe || '').trim().toUpperCase();
    if (!ALLOWED_TIMEFRAMES.has(tf)) continue;
    const validBars = unpackAndValidateBars(s.bars);
    if (validBars.length === 0) continue;
    series.push({ timeframe: tf, bars: packOhlcv(validBars) });
  }

  return {
    magic: SNAPSHOT_MAGIC,
    v: SNAPSHOT_VERSION,
    exportedAt: Number.isFinite(exportedAt) && exportedAt > 0 ? exportedAt : Date.now(),
    ticker,
    feed,
    settings,
    series,
  };
}

export async function importVelaDeviceMirrorFile(file: File): Promise<ImportMirrorResult> {
  if (!file) {
    throw new Error('Tidak ada file yang dipilih.');
  }
  if (file.size === 0 || file.size > MAX_SNAPSHOT_BYTES) {
    throw new Error('Ukuran file mirror tidak valid (maks 25 MB).');
  }

  const bytes = await file.arrayBuffer();
  const view = new Uint8Array(bytes);
  const isGzipMagic = view.length >= 2 && view[0] === 0x1f && view[1] === 0x8b;

  let parsed: unknown = null;
  if (isGzipMagic) {
    parsed = await gunzipJson<unknown>(bytes);
    if (!parsed) {
      throw new Error('Gagal membuka file mirror terkompresi (.gz).');
    }
  } else {
    try {
      const text = new TextDecoder().decode(bytes);
      parsed = JSON.parse(text);
    } catch {
      throw new Error('Isi file mirror bukan JSON yang valid.');
    }
  }

  const payload = validateMirrorPayload(parsed);
  const nowMs = Date.now();

  // 1. Replace exact IndexedDB candle series (no leftover mismatched bars or gaps)
  clearLegacyCandleCachesForTicker(payload.ticker, payload.feed);
  let totalBars = 0;
  for (const s of payload.series) {
    const validBars = unpackAndValidateBars(s.bars);
    const saved = await replaceVelaHistoryBars(
      payload.ticker,
      s.timeframe,
      validBars,
      payload.feed,
      nowMs
    );
    totalBars += saved.length;
  }

  // 2. Apply exact whitelisted indicator & simulation settings
  const st = payload.settings;
  saveVelaSmcSnrEnabled(st.smcSnrEnabled);
  saveVelaSmcSnrSettings(st.smcSnrSettings);
  saveDismissedVelaSignalIds(st.smcSnrDismissedIds);
  saveVelaSnrSndEnabled(st.snrSndEnabled);
  saveVelaSnrSndSettings(st.snrSndSettings);
  saveDismissedVelaSnrSignalIds(st.snrSndDismissedIds);
  if (typeof st.microStepEnabled === 'boolean') {
    saveVelaMicroStepEnabled(st.microStepEnabled);
  }
  if (st.microStepProfiles) {
    saveVelaMicroStepProfiles(st.microStepProfiles);
  }
  if (st.microStepSettings) {
    saveVelaMicroStepSettings(st.microStepSettings);
  }
  if (st.microStepDismissedIds) {
    saveDismissedVelaMicroStepSignalIds(st.microStepDismissedIds);
  }
  if (typeof st.cryptoVwapFibEnabled === 'boolean') {
    saveVelaCryptoVwapFibEnabled(st.cryptoVwapFibEnabled);
  }
  if (st.cryptoVwapFibSettings) {
    saveVelaCryptoVwapFibSettings(st.cryptoVwapFibSettings);
  }
  if (st.cryptoVwapFibDismissedIds) {
    saveDismissedVelaCryptoSignalIds(st.cryptoVwapFibDismissedIds);
  }
  saveVelaCapitalConfig(st.capitalConfig);

  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(VELA_FEED_KEY, st.feedPreference);
      window.localStorage.setItem(VELA_SESSIONS_ENABLED_KEY, st.sessionsEnabled ? 'true' : 'false');
      window.localStorage.setItem(VELA_SESSIONS_CONFIG_KEY, JSON.stringify(st.sessionSettings));
      window.localStorage.setItem(
        VELA_COMBINED_HUD_ENABLED_KEY,
        st.combinedHudEnabled ? 'true' : 'false'
      );

      if (st.signalStrategyMode) {
        window.localStorage.setItem(SIGNAL_STRATEGY_MODE_STORAGE_KEY, st.signalStrategyMode);
        window.dispatchEvent(new Event(SIGNAL_STRATEGY_MODE_CHANGE_EVENT));
      }
      if (st.mt5PriceOffset !== null) {
        window.localStorage.setItem(MT5_PRICE_OFFSET_STORAGE_KEY, String(st.mt5PriceOffset));
        window.dispatchEvent(new Event(MT5_PRICE_OFFSET_CHANGE_EVENT));
      }
      if (st.tradingConfluenceMode) {
        window.localStorage.setItem(TRADING_CONFLUENCE_MODE_STORAGE_KEY, st.tradingConfluenceMode);
        window.dispatchEvent(new Event(TRADING_CONFLUENCE_MODE_CHANGE_EVENT));
      }
    } catch {
      // ignore storage errors
    }
  }

  return {
    ticker: payload.ticker,
    feed: payload.feed,
    timeframeCount: payload.series.length,
    totalBars,
    exportedAt: payload.exportedAt,
    settings: st,
  };
}
