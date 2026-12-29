/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Client helper for TradeVault Option 2: App (Master) -> Server Queue -> MT5 Bridge Executor EA.
 * - Security: Auth token is held strictly in JS/React memory (never saved to localStorage/sessionStorage);
 *   browser/WebView continuity across reloads uses an HttpOnly signed session cookie.
 * - Safety: Never publishes Replay signals or stale historical signals (> 18 min old).
 */

import { CapacitorHttp } from '@capacitor/core';
import {
  getEnvStandaloneBackendUrl,
  getStoredStandaloneBackendUrl,
  isNativeAndroidOrIos,
  sanitizeBackendBaseUrl,
} from './apiConfig';
import {
  normalizeVelaTickerKey,
  type VelaSmcSnrSnapshot,
  type VelaSmcSnrSettings,
} from './velaSmcSnrIndicator';
import type { VelaSnrSndSettings, VelaSnrSndSnapshot } from './velaSnrSndIndicator';
import type { VelaMicroStepSettings, VelaMicroStepSnapshot } from './velaMicroStepIndicator';

export interface Mt5BridgeConfigInfo {
  configured: boolean;
  envManaged: boolean;
  authenticated: boolean;
}

export interface Mt5BridgeSignalSummary {
  id: string;
  symbol: string;
  engine: 'SMC' | 'SNR' | 'STEP' | 'CRYPTO';
  direction: 'BUY' | 'SELL';
  orderKind: 'MARKET' | 'LIMIT';
  tier: string;
  label: string;
  targetLabel: string;
  entry: number;
  stopLoss: number;
  activeTarget: number;
  slPips: number;
  lotSize: number;
  status: 'PENDING' | 'DISPATCHED' | 'EXECUTED' | 'SKIPPED' | 'FAILED' | 'EXPIRED';
  mt5Ticket: number | null;
  mt5FillPrice: number | null;
  ackMessage: string | null;
  createdTimeMs: number;
  publishedAtMs: number;
  ackedAtMs: number | null;
}

export interface Mt5BridgeWorkerConfigInfo {
  enabled: boolean;
  symbols: string[];
  feedPreference: 'twelvedata' | 'binance';
  smcEnabled: boolean;
  snrEnabled: boolean;
  microStepEnabled?: boolean;
  cryptoEnabled?: boolean;
  lotSize: number;
  pollIntervalSec: number;
  tradingConfluenceMode: 'SCALP' | 'SWING';
  mt5PriceOffset: number;
  smcSettings: VelaSmcSnrSettings;
  snrSettings: VelaSnrSndSettings;
  microStepSettings?: VelaMicroStepSettings;
  cryptoSettings?: Record<string, unknown>;
}

export interface Mt5BridgeWorkerStatusInfo {
  enabled: boolean;
  running: boolean;
  inFlight: boolean;
  symbols: string[];
  feedPreference: 'twelvedata' | 'binance';
  smcEnabled: boolean;
  snrEnabled: boolean;
  microStepEnabled?: boolean;
  cryptoEnabled?: boolean;
  lotSize: number;
  pollIntervalSec: number;
  twelveDataKeyConfigured: boolean;
  lastRunAtMs: number | null;
  lastSuccessAtMs: number | null;
  lastError: string | null;
  lastSourceUsed: string | null;
  barCountsBySymbol: Record<string, number>;
  lastBarTimeBySymbol: Record<string, number | null>;
  detectedLiveSignals: number;
  enqueuedTotal: number;
}

export interface Mt5BridgeStatusPayload {
  success: boolean;
  configured: boolean;
  envManaged: boolean;
  authenticated?: boolean;
  paused: boolean;
  mt5Online: boolean;
  lastMt5PollMs: number | null;
  lastMt5Account: string | null;
  lastMt5Symbol: string | null;
  counts: {
    total: number;
    pending: number;
    executed: number;
    skipped: number;
    failed: number;
  };
  recentSignals: Mt5BridgeSignalSummary[];
  workerConfig?: Mt5BridgeWorkerConfigInfo;
  workerStatus?: Mt5BridgeWorkerStatusInfo;
  drawingsCount?: number;
  drawingsUpdatedAtMs?: number;
  error?: string;
}

export type Mt5BridgeDrawingType =
  | 'hline'
  | 'vline'
  | 'trendline'
  | 'ray'
  | 'extendedline'
  | 'box'
  | 'position'
  | 'fibretracement';

export interface Mt5BridgeDrawingItem {
  id: string;
  symbol: string;
  type: Mt5BridgeDrawingType;
  t1: number;
  p1: number;
  t2: number;
  p2: number;
  t3: number;
  p3: number;
  color: string;
  fillColor: string;
  lineWidth: number;
  lineStyle: 'solid' | 'dashed' | 'dotted';
  direction: '' | 'BUY' | 'SELL';
  extendRight: boolean;
  label: string;
}

export interface Mt5BridgeOutboundSignal {
  id: string;
  symbol: string;
  engine: 'SMC' | 'SNR' | 'STEP' | 'CRYPTO';
  direction: 'BUY' | 'SELL';
  orderKind: 'MARKET' | 'LIMIT';
  tier: string;
  label: string;
  targetLabel: string;
  rr: number;
  entry: number;
  stopLoss: number;
  tp1: number;
  tp2: number;
  tpMax: number;
  activeTarget: number;
  slPips: number;
  lotSize: number;
  autoBreakeven: boolean;
  splitTp1?: boolean;
  maxConcurrent?: number;
  createdTimeMs: number;
}

const MAX_PUBLISH_AGE_MS = 18 * 60_000;
const BRIDGE_SERVER_URL_STORAGE_KEY = 'tradevault_mt5_bridge_server_url_v1';
const BRIDGE_AUTO_SEND_STORAGE_KEY = 'tradevault_mt5_bridge_auto_send_v1';
const BRIDGE_DRAWING_SYNC_STORAGE_KEY = 'tradevault_mt5_bridge_drawing_sync_v1';

export function sanitizeBridgeServerUrl(rawUrl: string | null | undefined): string {
  const base = sanitizeBackendBaseUrl(rawUrl);
  if (!base) return '';
  if (base.includes('/functions/v1/')) return '';
  return base.replace(/\/api\/mt5-bridge(?:\/.*)?$/i, '').replace(/\/+$/, '');
}

export function getMt5BridgeServerUrlOverride(): string {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return '';
  try {
    return sanitizeBridgeServerUrl(window.localStorage.getItem(BRIDGE_SERVER_URL_STORAGE_KEY));
  } catch {
    return '';
  }
}

export function saveMt5BridgeServerUrl(rawUrl: string): string {
  const clean = sanitizeBridgeServerUrl(rawUrl);
  if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
    try {
      if (clean) {
        window.localStorage.setItem(BRIDGE_SERVER_URL_STORAGE_KEY, clean);
      } else {
        window.localStorage.removeItem(BRIDGE_SERVER_URL_STORAGE_KEY);
      }
    } catch {
      // ignore localStorage failure
    }
  }
  return clean;
}

export function clearMt5BridgeServerUrl(): void {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return;
  try {
    window.localStorage.removeItem(BRIDGE_SERVER_URL_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function loadMt5BridgeAutoSend(): boolean {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return false;
  try {
    return window.localStorage.getItem(BRIDGE_AUTO_SEND_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveMt5BridgeAutoSend(enabled: boolean): boolean {
  const val = Boolean(enabled);
  if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
    try {
      window.localStorage.setItem(BRIDGE_AUTO_SEND_STORAGE_KEY, val ? 'true' : 'false');
    } catch {
      // ignore
    }
  }
  return val;
}

export function loadMt5BridgeDrawingSync(): boolean {
  if (typeof window === 'undefined' || typeof window.localStorage === 'undefined') return false;
  try {
    return window.localStorage.getItem(BRIDGE_DRAWING_SYNC_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveMt5BridgeDrawingSync(enabled: boolean): boolean {
  const val = Boolean(enabled);
  if (typeof window !== 'undefined' && typeof window.localStorage !== 'undefined') {
    try {
      window.localStorage.setItem(BRIDGE_DRAWING_SYNC_STORAGE_KEY, val ? 'true' : 'false');
    } catch {
      // ignore
    }
  }
  return val;
}

export function isEphemeralAiStudioHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = (window.location?.hostname || '').toLowerCase();
  return (
    host.startsWith('ais-dev-') ||
    host.startsWith('ais-pre-') ||
    host.endsWith('.scf.usercontent.goog') ||
    host.includes('aistudio.google.com')
  );
}

/**
 * Resolves the bridge origin (empty string means relative same-origin on Web).
 * Returns `null` when inside native Capacitor APK with no Bridge Server URL configured.
 */
export function resolveMt5BridgeOrigin(): { origin: string; isCustom: boolean; missingForApk: boolean } {
  const bridgeOverride = getMt5BridgeServerUrlOverride();
  if (bridgeOverride) {
    return { origin: bridgeOverride, isCustom: true, missingForApk: false };
  }

  const standaloneStored = sanitizeBridgeServerUrl(getStoredStandaloneBackendUrl());
  if (standaloneStored) {
    return { origin: standaloneStored, isCustom: true, missingForApk: false };
  }

  const standaloneEnv = sanitizeBridgeServerUrl(getEnvStandaloneBackendUrl());
  if (standaloneEnv) {
    return { origin: standaloneEnv, isCustom: true, missingForApk: false };
  }

  if (isNativeAndroidOrIos()) {
    return { origin: '', isCustom: false, missingForApk: true };
  }

  return {
    origin: typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '',
    isCustom: false,
    missingForApk: false,
  };
}

export function getMt5BridgeServerOrigin(): string {
  return resolveMt5BridgeOrigin().origin;
}

function buildBridgeUrl(subPath: string): string {
  const resolved = resolveMt5BridgeOrigin();
  if (resolved.missingForApk) {
    throw new Error(
      'URL Server Bridge belum diatur. Tempel URL server TradeVault (PC/VPS/Tunnel) agar APK bisa terhubung ke MT5.'
    );
  }
  const normalizedSub = subPath.startsWith('/') ? subPath : `/${subPath}`;
  if (resolved.isCustom && resolved.origin) {
    return `${resolved.origin}/api/mt5-bridge${normalizedSub}`;
  }
  return `/api/mt5-bridge${normalizedSub}`;
}

export class Mt5BridgeHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function bridgeRequest<T = any>(
  subPath: string,
  options: {
    method: 'GET' | 'POST';
    token?: string;
    body?: Record<string, unknown>;
  }
): Promise<T> {
  const url = buildBridgeUrl(subPath);
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Requested-With': 'TradeVault-Bridge',
  };
  if (options.method === 'POST') {
    headers['Content-Type'] = 'application/json';
  }
  const cleanToken = options.token?.trim();
  if (cleanToken) {
    headers.Authorization = `Bearer ${cleanToken}`;
  }

  // In native Capacitor Android/iOS, plain http:// LAN URLs would be blocked as mixed-content by HTTPS WebView.
  // Use CapacitorHttp for plain http:// external servers; keep WebView fetch (credentials: 'include') for https:// so HttpOnly cookies persist!
  const useNativeHttp = isNativeAndroidOrIos() && url.startsWith('http://');

  if (useNativeHttp) {
    const res =
      options.method === 'GET'
        ? await CapacitorHttp.get({
            url,
            connectTimeout: 8000,
            readTimeout: 8000,
            headers,
          })
        : await CapacitorHttp.post({
            url,
            connectTimeout: 10000,
            readTimeout: 10000,
            headers,
            data: options.body ?? {},
          });
    const status = Number(res.status || 0);
    let parsed: any = res.data;
    if (typeof res.data === 'string') {
      try {
        parsed = JSON.parse(res.data);
      } catch {
        parsed = null;
      }
    }
    if (status < 200 || status >= 300 || !parsed?.success) {
      throw new Mt5BridgeHttpError(
        status,
        parsed?.error || `HTTP ${status || 'Network Error'}`
      );
    }
    return parsed as T;
  }

  const res = await fetch(url, {
    method: options.method,
    headers,
    credentials: 'include',
    cache: 'no-store',
    body: options.method === 'POST' ? JSON.stringify(options.body ?? {}) : undefined,
  });

  const text = await res.text().catch(() => '');
  let parsed: any = null;
  if (text) {
    try {
      parsed = JSON.parse(text);
    } catch {
      parsed = null;
    }
  }
  if (!res.ok || !parsed?.success) {
    throw new Mt5BridgeHttpError(
      res.status,
      parsed?.error || `HTTP ${res.status}`
    );
  }
  return parsed as T;
}

export async function fetchMt5BridgeConfig(): Promise<Mt5BridgeConfigInfo> {
  const data = await bridgeRequest<{
    success: boolean;
    configured?: boolean;
    envManaged?: boolean;
    authenticated?: boolean;
  }>('/config', { method: 'GET' });
  return {
    configured: Boolean(data?.configured),
    envManaged: Boolean(data?.envManaged),
    authenticated: Boolean(data?.authenticated),
  };
}

export async function setupMt5BridgeToken(
  token: string
): Promise<{ success: boolean; status?: Mt5BridgeStatusPayload; error?: string }> {
  try {
    const data = await bridgeRequest<Mt5BridgeStatusPayload>('/setup-token', {
      method: 'POST',
      body: { token: token.trim() },
    });
    return { success: true, status: data };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Gagal menyimpan token.',
    };
  }
}

export async function connectMt5Bridge(
  token: string
): Promise<{ success: boolean; status?: Mt5BridgeStatusPayload; error?: string }> {
  try {
    const data = await bridgeRequest<Mt5BridgeStatusPayload>('/connect', {
      method: 'POST',
      body: { token: token.trim() },
    });
    return { success: true, status: data };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Token tidak cocok.',
    };
  }
}

export async function disconnectMt5Bridge(): Promise<void> {
  try {
    await bridgeRequest('/disconnect', { method: 'POST', body: {} });
  } catch {
    // Best-effort clear of server session cookie
  }
}

export async function changeMt5BridgeToken(
  newToken: string,
  currentToken?: string
): Promise<{ success: boolean; status?: Mt5BridgeStatusPayload; message?: string; error?: string }> {
  try {
    const data = await bridgeRequest<Mt5BridgeStatusPayload & { message?: string }>(
      '/change-token',
      {
        method: 'POST',
        token: currentToken,
        body: { newToken: newToken.trim() },
      }
    );
    return { success: true, status: data, message: data.message };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Gagal memperbarui token.',
    };
  }
}

export async function fetchMt5BridgeStatus(token?: string): Promise<Mt5BridgeStatusPayload> {
  return bridgeRequest<Mt5BridgeStatusPayload>('/status', {
    method: 'GET',
    token,
  });
}

export async function setMt5BridgePaused(
  paused: boolean,
  token?: string
): Promise<{ success: boolean; paused: boolean; error?: string }> {
  try {
    const data = await bridgeRequest<{ success: boolean; paused: boolean }>('/pause', {
      method: 'POST',
      token,
      body: { paused },
    });
    return { success: true, paused: Boolean(data.paused) };
  } catch (err) {
    return {
      success: false,
      paused: !paused,
      error: err instanceof Error ? err.message : 'Gagal mengubah status jeda.',
    };
  }
}

export async function updateMt5BridgeWorkerConfig(
  config: Partial<Mt5BridgeWorkerConfigInfo>,
  token?: string
): Promise<{ success: boolean; status?: Mt5BridgeStatusPayload; error?: string }> {
  try {
    const data = await bridgeRequest<Mt5BridgeStatusPayload>('/worker-config', {
      method: 'POST',
      token,
      body: config as Record<string, unknown>,
    });
    return { success: true, status: data };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Gagal menyimpan pengaturan worker server.',
    };
  }
}

export async function triggerMt5BridgeWorkerNow(
  token?: string
): Promise<{ success: boolean; status?: Mt5BridgeStatusPayload; error?: string }> {
  try {
    const data = await bridgeRequest<Mt5BridgeStatusPayload>('/worker-run-now', {
      method: 'POST',
      token,
      body: {},
    });
    return { success: true, status: data };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Gagal memicu scan server.',
    };
  }
}

export async function publishMt5BridgeSignals(
  signals: Mt5BridgeOutboundSignal[],
  token?: string
): Promise<{
  success: boolean;
  acceptedIds: string[];
  skippedIds: string[];
  status?: Mt5BridgeStatusPayload;
  error?: string;
}> {
  try {
    const data = await bridgeRequest<
      Mt5BridgeStatusPayload & { acceptedIds?: string[]; skippedIds?: string[] }
    >('/publish', {
      method: 'POST',
      token,
      body: { signals },
    });
    return {
      success: true,
      acceptedIds: Array.isArray(data.acceptedIds) ? data.acceptedIds : [],
      skippedIds: Array.isArray(data.skippedIds) ? data.skippedIds : [],
      status: data,
    };
  } catch (err) {
    return {
      success: false,
      acceptedIds: [],
      skippedIds: [],
      error: err instanceof Error ? err.message : 'Gagal mengirim sinyal ke bridge MT5.',
    };
  }
}

function normalizeColorToHex6(raw: unknown, fallback: string): string {
  const s = String(raw ?? '').trim();
  if (!s) return fallback;
  if (/^#[0-9A-Fa-f]{6}$/.test(s)) return s.toUpperCase();
  if (/^#[0-9A-Fa-f]{8}$/.test(s)) return s.slice(0, 7).toUpperCase();
  if (/^#[0-9A-Fa-f]{3}$/.test(s)) {
    const r = s[1];
    const g = s[2];
    const b = s[3];
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  const rgbaMatch = s.match(/rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/i);
  if (rgbaMatch) {
    const toHex = (v: string) =>
      Math.max(0, Math.min(255, Number(v) || 0))
        .toString(16)
        .padStart(2, '0');
    return `#${toHex(rgbaMatch[1])}${toHex(rgbaMatch[2])}${toHex(rgbaMatch[3])}`.toUpperCase();
  }
  return fallback;
}

function toEpochSec(rawTime: unknown): number {
  const n = Number(rawTime);
  if (!Number.isFinite(n) || n <= 0) return 0;
  return Math.floor(n > 10_000_000_000 ? n / 1000 : n);
}

function sanitizeClientDrawingLabel(raw: unknown, maxLen = 48): string {
  return String(raw ?? '')
    .replace(/[\r\n\t|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

/**
 * Converts a Vela `chart.drawings.toJSON()` document into MT5-mirrorable drawing records.
 */
export function extractSyncableVelaDrawings(
  doc: unknown,
  rawSymbol: string
): Mt5BridgeDrawingItem[] {
  const symbol = normalizeVelaTickerKey(rawSymbol);
  if (!symbol || !doc || typeof doc !== 'object') return [];
  const rawDrawings = Array.isArray((doc as { drawings?: unknown }).drawings)
    ? (doc as { drawings: Array<Record<string, unknown>> }).drawings
    : [];

  const out: Mt5BridgeDrawingItem[] = [];
  for (const d of rawDrawings) {
    if (!d || typeof d !== 'object') continue;
    if (d.visible === false) continue;

    const id = String(d.id ?? '').trim();
    if (!id) continue;
    const rawType = String(d.type ?? '').trim().toLowerCase();

    let mappedType: Mt5BridgeDrawingType | null = null;
    if (
      rawType === 'hline' ||
      rawType === 'vline' ||
      rawType === 'trendline' ||
      rawType === 'ray' ||
      rawType === 'extendedline' ||
      rawType === 'box' ||
      rawType === 'position' ||
      rawType === 'fibretracement'
    ) {
      mappedType = rawType;
    } else if (rawType === 'orderblock' || rawType === 'fairvaluegap' || rawType === 'liquidity') {
      mappedType = 'box';
    }
    if (!mappedType) continue;

    const anchors = Array.isArray(d.anchors)
      ? (d.anchors as Array<{ time?: number; price?: number }>)
      : [];
    const a1 = anchors[0];
    const a2 = anchors[1];
    const a3 = anchors[2];
    const p1 = Number(a1?.price);
    if (!Number.isFinite(p1) || p1 <= 0) continue;

    const t1 = toEpochSec(a1?.time);
    const t2 = toEpochSec(a2?.time);
    const t3 = toEpochSec(a3?.time);
    const p2 = Number.isFinite(Number(a2?.price)) && Number(a2?.price) > 0 ? Number(a2?.price) : 0;
    const p3 = Number.isFinite(Number(a3?.price)) && Number(a3?.price) > 0 ? Number(a3?.price) : 0;

    const style = (d.style && typeof d.style === 'object' ? d.style : {}) as Record<string, unknown>;
    const props = (d.props && typeof d.props === 'object' ? d.props : {}) as Record<string, unknown>;
    const textObj = (d.text && typeof d.text === 'object' ? d.text : {}) as Record<string, unknown>;

    const rawLineStyle = String(style.lineStyle ?? 'solid').toLowerCase();
    const lineStyle: 'solid' | 'dashed' | 'dotted' =
      rawLineStyle === 'dashed' || rawLineStyle === 'dotted' ? rawLineStyle : 'solid';
    const rawWidth = Number(style.lineWidth);
    const lineWidth = Number.isFinite(rawWidth) ? Math.max(1, Math.min(5, Math.round(rawWidth))) : 1;

    let color = normalizeColorToHex6(style.lineColor, '#2962FF');
    let fillColor = style.fillColor ? normalizeColorToHex6(style.fillColor, color) : '';
    let direction: '' | 'BUY' | 'SELL' = '';
    let label = sanitizeClientDrawingLabel(textObj.value ?? props.label ?? '');
    let extendRight = Boolean(style.extendRight) || mappedType === 'ray' || mappedType === 'extendedline';

    if (mappedType === 'position') {
      if (p2 <= 0 || p3 <= 0) continue;
      direction = p3 >= p1 ? 'BUY' : 'SELL';
      color = normalizeColorToHex6(props.profitColor, '#059669');
      fillColor = normalizeColorToHex6(props.lossColor, '#E11D48');
      const risk = Math.abs(p1 - p2);
      const reward = Math.abs(p3 - p1);
      const rrText = risk > 1e-9 ? (reward / risk).toFixed(2) : '0';
      if (!label) {
        label = `${direction} 1:${rrText}`;
      }
      extendRight = false;
    } else if (mappedType === 'box') {
      if (p2 <= 0) continue;
      if (!fillColor) fillColor = color;
      if (!label && rawType !== 'box') {
        label = rawType === 'orderblock' ? 'OB' : rawType === 'fairvaluegap' ? 'FVG' : 'LIQ';
      }
    } else if (
      mappedType === 'trendline' ||
      mappedType === 'ray' ||
      mappedType === 'extendedline' ||
      mappedType === 'fibretracement'
    ) {
      if (p2 <= 0 || t2 <= 0) continue;
    }

    out.push({
      id: id.replace(/[^A-Za-z0-9._:-]/g, '_').slice(0, 96),
      symbol,
      type: mappedType,
      t1,
      p1,
      t2,
      p2,
      t3,
      p3,
      color,
      fillColor,
      lineWidth,
      lineStyle,
      direction,
      extendRight,
      label,
    });
  }

  return out.slice(-150);
}

export async function syncMt5BridgeDrawings(
  symbol: string,
  drawings: Mt5BridgeDrawingItem[],
  token?: string
): Promise<{
  success: boolean;
  syncedCount: number;
  status?: Mt5BridgeStatusPayload;
  error?: string;
}> {
  try {
    const cleanSymbol = normalizeVelaTickerKey(symbol);
    const data = await bridgeRequest<Mt5BridgeStatusPayload & { syncedCount?: number }>(
      '/drawings/sync',
      {
        method: 'POST',
        token,
        body: { symbol: cleanSymbol, drawings },
      }
    );
    return {
      success: true,
      syncedCount: Number(data.syncedCount ?? drawings.length),
      status: data,
    };
  } catch (err) {
    return {
      success: false,
      syncedCount: 0,
      error: err instanceof Error ? err.message : 'Gagal menyinkronkan drawing ke bridge MT5.',
    };
  }
}

/**
 * Extracts strictly fresh, live (non-Replay) active SMC, SNR & Micro-Step setups ready for MT5 execution.
 */
export function collectFreshBridgeSignals(params: {
  smcSnapshot: VelaSmcSnrSnapshot | null;
  smcSettings: VelaSmcSnrSettings;
  smcEnabled: boolean;
  snrSnapshot: VelaSnrSndSnapshot | null;
  snrSettings: VelaSnrSndSettings;
  snrEnabled: boolean;
  microStepSnapshot?: VelaMicroStepSnapshot | null;
  microStepSettings?: VelaMicroStepSettings;
  microStepEnabled?: boolean;
  lotSizeOverride?: number | null;
  nowMs?: number;
}): Mt5BridgeOutboundSignal[] {
  const nowMs = params.nowMs ?? Date.now();
  const out: Mt5BridgeOutboundSignal[] = [];

  if (params.smcEnabled && params.smcSnapshot && !params.smcSnapshot.isReplay) {
    const symbol = normalizeVelaTickerKey(params.smcSnapshot.ticker);
    const lot = Number((params.lotSizeOverride || params.smcSettings.lotSize || 0.1).toFixed(2));
    for (const sig of params.smcSnapshot.signals) {
      if (sig.isDismissed) continue;
      if (sig.status !== 'PENDING' && sig.status !== 'RUNNING') continue;
      if (sig.origin !== 'CHART_ENGINE') continue;
      if (nowMs - sig.createdTimeMs > MAX_PUBLISH_AGE_MS) continue;
      if (sig.method !== 'SMC') continue;
      out.push({
        id: sig.id,
        symbol,
        engine: 'SMC',
        direction: sig.direction,
        orderKind: sig.tier === 'A_PLUS' && sig.status === 'PENDING' ? 'LIMIT' : 'MARKET',
        tier: sig.tier,
        label: sig.label,
        targetLabel: sig.targetLabel,
        rr: sig.rr,
        entry: sig.entry,
        stopLoss: sig.stopLoss,
        tp1: sig.tp1,
        tp2: sig.tp2,
        tpMax: sig.tpMax,
        activeTarget: sig.activeTarget,
        slPips: sig.slPips,
        lotSize: Math.max(0.01, Math.min(100, lot)),
        autoBreakeven: Boolean(params.smcSettings.autoBreakevenAt1R),
        splitTp1: Boolean(
          params.smcSettings.splitTp1Enabled && params.smcSettings.defaultTarget !== 'TP1'
        ),
        maxConcurrent: params.smcSettings.multiSetupEnabled
          ? Math.max(2, Math.min(3, Math.round(params.smcSettings.maxConcurrentSetups || 2)))
          : 1,
        createdTimeMs: sig.createdTimeMs,
      });
    }
  }

  if (params.snrEnabled && params.snrSnapshot && !params.snrSnapshot.isReplay) {
    const symbol = normalizeVelaTickerKey(params.snrSnapshot.ticker);
    const lot = Number((params.lotSizeOverride || params.snrSettings.lotSize || 0.1).toFixed(2));
    for (const sig of params.snrSnapshot.signals) {
      if (sig.isDismissed) continue;
      if (sig.status !== 'PENDING' && sig.status !== 'RUNNING') continue;
      if (nowMs - sig.createdTimeMs > MAX_PUBLISH_AGE_MS) continue;
      out.push({
        id: sig.id,
        symbol,
        engine: 'SNR',
        direction: sig.direction,
        orderKind: 'MARKET',
        tier: sig.setupType,
        label: sig.label,
        targetLabel: sig.targetLabel,
        rr: sig.rr,
        entry: sig.entry,
        stopLoss: sig.stopLoss,
        tp1: sig.tp1,
        tp2: sig.tp2,
        tpMax: sig.tpMax,
        activeTarget: sig.activeTarget,
        slPips: sig.slPips,
        lotSize: Math.max(0.01, Math.min(100, lot)),
        autoBreakeven: Boolean(params.snrSettings.autoBreakeven),
        splitTp1: Boolean(
          params.snrSettings.splitTp1Enabled && params.snrSettings.defaultTarget !== 'TP1'
        ),
        maxConcurrent: params.snrSettings.multiSetupEnabled
          ? Math.max(2, Math.min(3, Math.round(params.snrSettings.maxConcurrentSetups || 2)))
          : 1,
        createdTimeMs: sig.createdTimeMs,
      });
    }
  }

  if (params.microStepEnabled && params.microStepSnapshot && !params.microStepSnapshot.isReplay) {
    const symbol = normalizeVelaTickerKey(params.microStepSnapshot.ticker);
    const lot = Number(
      (params.lotSizeOverride || params.microStepSettings?.lotSize || 0.1).toFixed(2)
    );
    for (const sig of params.microStepSnapshot.signals) {
      if (sig.isDismissed) continue;
      if (sig.status !== 'PENDING' && sig.status !== 'RUNNING') continue;
      if (nowMs - sig.createdTimeMs > MAX_PUBLISH_AGE_MS) continue;
      out.push({
        id: sig.id,
        symbol,
        engine: 'STEP',
        direction: sig.direction,
        orderKind: sig.entryOrderKind === 'LIMIT' && sig.status === 'PENDING' ? 'LIMIT' : 'MARKET',
        tier: sig.setupType,
        label: sig.label,
        targetLabel: sig.targetLabel,
        rr: sig.rr,
        entry: sig.entry,
        stopLoss: sig.stopLoss,
        tp1: sig.activeTarget,
        tp2: sig.activeTarget,
        tpMax: sig.activeTarget,
        activeTarget: sig.activeTarget,
        slPips: sig.slPips,
        lotSize: Math.max(0.01, Math.min(100, lot)),
        autoBreakeven: Boolean(params.microStepSettings?.autoBreakevenAt65Pct),
        splitTp1: false,
        maxConcurrent: 1,
        createdTimeMs: sig.createdTimeMs,
      });
    }
  }

  return out;
}
