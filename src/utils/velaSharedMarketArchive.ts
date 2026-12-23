/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Shared Cross-Device Market Data Archive Helper (Supabase Storage + Edge Function).
 *
 * Design:
 * - OHLCV candles are identical public market data across all accounts and devices.
 * - Reads are allowed for everyone (same or different account, new device, or guest mode)
 *   to populate IndexedDB (`TradeVaultVelaHistoryDB`) in a single compact `.json.gz` download
 *   without spending TwelveData/Binance API quota per device.
 * - Writes/refreshes are performed strictly server-side by the `tradevault-api` Edge Function
 *   (authenticated caller + authoritative provider fetch + service_role upload).
 */

import type { OHLCV } from '@luxalgo/vela';
import {
  buildBackendAuthHeaders,
  getApiEndpointCandidates,
  isNativeAndroidOrIos,
  isNewsCycleOfflineMode,
  nativeHttpGetText,
} from './apiConfig';
import { getSupabase, getSupabaseConfig, sanitizeSupabaseUrl } from './supabaseClient';
import {
  getTimeframeDurationMs,
  mergeVelaHistoryBars,
  normalizeVelaHistoryFeed,
  readVelaHistoryBars,
  type VelaHistoryFeed,
} from './velaCandleHistoryDb';

export const SHARED_ARCHIVE_BUCKET = 'market-archives';
export const SHARED_ARCHIVE_ALLOWED_TFS = new Set([
  '1',
  '3',
  '5',
  '15',
  '30',
  '60',
  '240',
  '1D',
  '1W',
]);

const TICKER_REGEX = /^[A-Z0-9]{3,16}$/;
const ARCHIVE_PROBE_COOLDOWN_MS = 10 * 60_000; // avoid repeated cloud meta probes per pair/TF
const ARCHIVE_SYNC_COOLDOWN_MS = 5 * 60_000; // match server-side refresh cooldown

const lastMetaProbeAt = new Map<string, number>();
const lastSyncRequestAt = new Map<string, number>();

export type SharedArchivePackedTuple =
  | [number, number, number, number, number]
  | [number, number, number, number, number, number];

export interface SharedArchivePayload {
  v: 1;
  feed: VelaHistoryFeed;
  ticker: string;
  timeframe: string;
  updatedAt: number;
  bars: SharedArchivePackedTuple[];
}

export interface SharedArchiveMeta {
  archiveKey: string;
  feed: VelaHistoryFeed;
  ticker: string;
  timeframe: string;
  storagePath: string;
  publicUrl: string;
  firstBarTime: number;
  lastBarTime: number;
  barCount: number;
  sizeBytes: number;
  updatedAt: string;
}

export interface SharedArchiveHydrateResult {
  hydrated: boolean;
  barsAdded: number;
  totalLocalBars: number;
  meta: SharedArchiveMeta | null;
  reason: string;
}

export interface SharedArchiveRefreshResult {
  ok: boolean;
  status: number;
  skipped?: boolean;
  needsConfig?: boolean;
  needsAuth?: boolean;
  message: string;
  meta?: SharedArchiveMeta | null;
}

export function normalizeArchiveTicker(raw: string): string {
  return String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/^.*:/, '')
    .replace(/[^A-Z0-9]/g, '');
}

export function normalizeArchiveTimeframe(raw: string): string {
  const tf = String(raw || '').trim().toUpperCase();
  if (tf === '1' || tf === '1M' || tf === '1MIN') return '1';
  if (tf === '3' || tf === '3M' || tf === '3MIN') return '3';
  if (tf === '5' || tf === '5M' || tf === '5MIN') return '5';
  if (tf === '15' || tf === '15M' || tf === '15MIN') return '15';
  if (tf === '30' || tf === '30M' || tf === '30MIN') return '30';
  if (tf === '60' || tf === '1H' || tf === '60M') return '60';
  if (tf === '240' || tf === '4H') return '240';
  if (tf === '1D' || tf === 'D') return '1D';
  if (tf === '1W' || tf === 'W') return '1W';
  return '';
}

export function isValidSharedArchiveParams(
  feed: string,
  ticker: string,
  timeframe: string
): boolean {
  const cleanFeed = String(feed || '').trim().toLowerCase();
  if (cleanFeed !== 'twelvedata' && cleanFeed !== 'binance') return false;
  const cleanTicker = normalizeArchiveTicker(ticker);
  if (!TICKER_REGEX.test(cleanTicker)) return false;
  const cleanTf = normalizeArchiveTimeframe(timeframe);
  return SHARED_ARCHIVE_ALLOWED_TFS.has(cleanTf);
}

export function buildSharedArchiveStoragePath(
  feed: VelaHistoryFeed,
  ticker: string,
  timeframe: string
): string | null {
  const cleanFeed = normalizeVelaHistoryFeed(feed);
  const cleanTicker = normalizeArchiveTicker(ticker);
  const cleanTf = normalizeArchiveTimeframe(timeframe);
  if (!TICKER_REGEX.test(cleanTicker) || !SHARED_ARCHIVE_ALLOWED_TFS.has(cleanTf)) {
    return null;
  }
  return `${cleanFeed}/${cleanTicker}/${cleanTf}.json.gz`;
}

export function packBarsForSharedArchive(
  bars: readonly OHLCV[],
  feed: VelaHistoryFeed,
  ticker: string,
  timeframe: string,
  updatedAt: number = Date.now()
): SharedArchivePayload {
  const packed: SharedArchivePackedTuple[] = new Array(bars.length);
  for (let i = 0; i < bars.length; i++) {
    const b = bars[i];
    if (b.volume !== undefined && Number.isFinite(b.volume)) {
      packed[i] = [b.time, b.open, b.high, b.low, b.close, b.volume];
    } else {
      packed[i] = [b.time, b.open, b.high, b.low, b.close];
    }
  }
  return {
    v: 1,
    feed: normalizeVelaHistoryFeed(feed),
    ticker: normalizeArchiveTicker(ticker),
    timeframe: normalizeArchiveTimeframe(timeframe),
    updatedAt,
    bars: packed,
  };
}

export function unpackSharedArchivePayload(raw: unknown): OHLCV[] {
  if (!raw || typeof raw !== 'object') return [];
  const doc = raw as { bars?: unknown };
  if (!Array.isArray(doc.bars)) return [];
  const out: OHLCV[] = [];
  for (let i = 0; i < doc.bars.length; i++) {
    const row = doc.bars[i];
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
      high < low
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

export function supportsGzipStreams(): boolean {
  return (
    typeof CompressionStream !== 'undefined' &&
    typeof DecompressionStream !== 'undefined' &&
    typeof Response !== 'undefined'
  );
}

export async function gzipJsonBytes(data: unknown): Promise<Uint8Array> {
  const jsonText = JSON.stringify(data);
  const inputStream = new Blob([jsonText], { type: 'application/json' }).stream();
  const compressedStream = inputStream.pipeThrough(new CompressionStream('gzip'));
  const buf = await new Response(compressedStream).arrayBuffer();
  return new Uint8Array(buf);
}

export async function gunzipJson<T>(bytes: ArrayBuffer | Uint8Array): Promise<T | null> {
  if (!supportsGzipStreams()) return null;
  try {
    const slice =
      bytes instanceof Uint8Array
        ? bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
        : bytes;
    const inputStream = new Blob([slice as ArrayBuffer]).stream();
    const decompressedStream = inputStream.pipeThrough(new DecompressionStream('gzip'));
    const text = await new Response(decompressedStream).text();
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

/**
 * Pure deterministic decision rule determining whether a device should download
 * the shared cloud archive bundle given its local IndexedDB bars and cloud metadata.
 */
export function shouldDownloadSharedArchive(params: {
  localBars: readonly OHLCV[];
  cloudMeta: SharedArchiveMeta | null;
  timeframe: string;
}): { shouldDownload: boolean; reason: string } {
  const { localBars, cloudMeta, timeframe } = params;
  if (!cloudMeta || cloudMeta.barCount <= 0 || !cloudMeta.publicUrl) {
    return { shouldDownload: false, reason: 'cloud-empty' };
  }
  if (!/^https:\/\//i.test(cloudMeta.publicUrl)) {
    return { shouldDownload: false, reason: 'invalid-url' };
  }
  if (localBars.length === 0) {
    return { shouldDownload: true, reason: 'local-empty' };
  }

  const barMs = getTimeframeDurationMs(timeframe);
  const localFirst = localBars[0].time;
  const localLast = localBars[localBars.length - 1].time;

  if (cloudMeta.firstBarTime < localFirst - barMs * 24) {
    return { shouldDownload: true, reason: 'cloud-deeper-history' };
  }
  if (cloudMeta.barCount > localBars.length + 100) {
    return { shouldDownload: true, reason: 'cloud-more-bars' };
  }
  if (cloudMeta.lastBarTime > localLast + barMs) {
    return { shouldDownload: true, reason: 'cloud-newer-tail' };
  }

  return { shouldDownload: false, reason: 'local-up-to-date' };
}

function mapRowToMeta(row: any, supabaseUrl: string): SharedArchiveMeta | null {
  if (!row || typeof row !== 'object') return null;
  const storagePath = String(row.storage_path || row.storagePath || '').trim();
  const feed = normalizeVelaHistoryFeed(row.feed);
  const ticker = normalizeArchiveTicker(row.ticker);
  const timeframe = normalizeArchiveTimeframe(row.timeframe);
  if (!storagePath || !isValidSharedArchiveParams(feed, ticker, timeframe)) {
    return null;
  }
  const cleanOrigin = sanitizeSupabaseUrl(supabaseUrl);
  const explicitUrl = typeof row.publicUrl === 'string' ? row.publicUrl.trim() : '';
  const publicUrl =
    explicitUrl && /^https:\/\//i.test(explicitUrl)
      ? explicitUrl
      : cleanOrigin
        ? `${cleanOrigin}/storage/v1/object/public/${SHARED_ARCHIVE_BUCKET}/${storagePath}`
        : '';
  if (!publicUrl) return null;

  return {
    archiveKey: String(row.archive_key || row.archiveKey || `${feed.toUpperCase()}|${ticker}|${timeframe}`),
    feed,
    ticker,
    timeframe,
    storagePath,
    publicUrl,
    firstBarTime: Number(row.first_bar_time ?? row.firstBarTime ?? 0),
    lastBarTime: Number(row.last_bar_time ?? row.lastBarTime ?? 0),
    barCount: Number(row.bar_count ?? row.barCount ?? 0),
    sizeBytes: Number(row.size_bytes ?? row.sizeBytes ?? 0),
    updatedAt: String(row.updated_at || row.updatedAt || ''),
  };
}

export async function fetchSharedArchiveMeta(
  feed: VelaHistoryFeed,
  ticker: string,
  timeframe: string,
  timeoutMs: number = 5000
): Promise<SharedArchiveMeta | null> {
  const cleanFeed = normalizeVelaHistoryFeed(feed);
  const cleanTicker = normalizeArchiveTicker(ticker);
  const cleanTf = normalizeArchiveTimeframe(timeframe);
  if (!isValidSharedArchiveParams(cleanFeed, cleanTicker, cleanTf)) {
    return null;
  }

  const cfg = getSupabaseConfig();
  const supabaseOrigin = sanitizeSupabaseUrl(cfg.url || '');
  const archiveKey = `${cleanFeed.toUpperCase()}|${cleanTicker}|${cleanTf}`;

  // 1. Direct Supabase PostgREST read (fastest, zero Edge Function cold start)
  if (supabaseOrigin && cfg.anonKey) {
    const restUrl = `${supabaseOrigin}/rest/v1/market_archive_meta?archive_key=eq.${encodeURIComponent(
      archiveKey
    )}&select=archive_key,feed,ticker,timeframe,storage_path,first_bar_time,last_bar_time,bar_count,size_bytes,updated_at&limit=1`;
    try {
      if (isNativeAndroidOrIos()) {
        const text = await nativeHttpGetText(restUrl, timeoutMs, 'application/json', {
          apikey: cfg.anonKey,
          Authorization: `Bearer ${cfg.anonKey}`,
        });
        if (text) {
          const rows = JSON.parse(text);
          if (Array.isArray(rows) && rows.length > 0) {
            return mapRowToMeta(rows[0], supabaseOrigin);
          }
          return null;
        }
      } else {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);
        try {
          const res = await fetch(restUrl, {
            method: 'GET',
            cache: 'no-store',
            headers: {
              Accept: 'application/json',
              apikey: cfg.anonKey,
              Authorization: `Bearer ${cfg.anonKey}`,
            },
            signal: controller.signal,
          });
          if (res.ok) {
            const rows = await res.json();
            if (Array.isArray(rows) && rows.length > 0) {
              return mapRowToMeta(rows[0], supabaseOrigin);
            }
            return null;
          }
        } finally {
          clearTimeout(timer);
        }
      }
    } catch {
      // fall through to Edge Function endpoint
    }
  }

  // 2. Fallback to Edge Function /api/market-archive
  const qs = new URLSearchParams({
    feed: cleanFeed,
    ticker: cleanTicker,
    timeframe: cleanTf,
  });
  const candidates = getApiEndpointCandidates('/api/market-archive');
  for (const base of candidates) {
    const url = `${base}?${qs.toString()}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
          ...buildBackendAuthHeaders(url),
        },
        signal: controller.signal,
      });
      if (!res.ok) continue;
      const json = await res.json();
      if (json?.success && json?.exists && json?.meta) {
        return mapRowToMeta(json.meta, supabaseOrigin);
      }
      if (json?.success && json?.exists === false) {
        return null;
      }
    } catch {
      // try next candidate
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

async function downloadGzipArchiveBytes(
  publicUrl: string,
  timeoutMs: number = 12_000
): Promise<ArrayBuffer | null> {
  if (!/^https:\/\//i.test(publicUrl)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(publicUrl, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
    });
    if (!res.ok) return null;
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    // Some CDNs auto-decompress gzip transparently when Content-Encoding: gzip is set
    if (contentType.includes('application/json')) {
      const json = await res.json();
      const encoded = new TextEncoder().encode(JSON.stringify(json));
      return encoded.buffer;
    }
    return await res.arrayBuffer();
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

function decodeArchiveBytesFallback(bytes: ArrayBuffer): SharedArchivePayload | null {
  try {
    const text = new TextDecoder().decode(bytes);
    if (text.trim().startsWith('{')) {
      return JSON.parse(text) as SharedArchivePayload;
    }
  } catch {
    // binary gzip, cannot parse as plain JSON
  }
  return null;
}

/**
 * Checks the shared Supabase market archive and downloads/merges its compressed `.json.gz`
 * bars into local IndexedDB if the cloud copy is deeper or newer than this device's archive.
 */
export async function hydrateFromSharedArchiveIfNewer(params: {
  feed: VelaHistoryFeed;
  ticker: string;
  timeframe: string;
  force?: boolean;
  timeoutMs?: number;
}): Promise<SharedArchiveHydrateResult> {
  const { feed, ticker, timeframe, force = false, timeoutMs = 5500 } = params;
  const cleanFeed = normalizeVelaHistoryFeed(feed);
  const cleanTicker = normalizeArchiveTicker(ticker);
  const cleanTf = normalizeArchiveTimeframe(timeframe);

  if (!isValidSharedArchiveParams(cleanFeed, cleanTicker, cleanTf)) {
    return { hydrated: false, barsAdded: 0, totalLocalBars: 0, meta: null, reason: 'invalid-params' };
  }
  if (isNewsCycleOfflineMode() || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return { hydrated: false, barsAdded: 0, totalLocalBars: 0, meta: null, reason: 'offline' };
  }

  const probeKey = `${cleanFeed}|${cleanTicker}|${cleanTf}`;
  const nowMs = Date.now();
  if (!force) {
    const prevProbe = lastMetaProbeAt.get(probeKey) ?? 0;
    if (nowMs - prevProbe < ARCHIVE_PROBE_COOLDOWN_MS) {
      return { hydrated: false, barsAdded: 0, totalLocalBars: 0, meta: null, reason: 'cooldown' };
    }
  }
  lastMetaProbeAt.set(probeKey, nowMs);

  const localBars = await readVelaHistoryBars(cleanTicker, cleanTf, nowMs, cleanFeed);
  const meta = await fetchSharedArchiveMeta(cleanFeed, cleanTicker, cleanTf, timeoutMs);
  const decision = shouldDownloadSharedArchive({ localBars, cloudMeta: meta, timeframe: cleanTf });
  if (!decision.shouldDownload || !meta) {
    return {
      hydrated: false,
      barsAdded: 0,
      totalLocalBars: localBars.length,
      meta,
      reason: decision.reason,
    };
  }

  const rawBytes = await downloadGzipArchiveBytes(meta.publicUrl, Math.max(timeoutMs, 12_000));
  if (!rawBytes || rawBytes.byteLength === 0) {
    return {
      hydrated: false,
      barsAdded: 0,
      totalLocalBars: localBars.length,
      meta,
      reason: 'download-failed',
    };
  }

  const decoded =
    (await gunzipJson<SharedArchivePayload>(rawBytes)) ?? decodeArchiveBytesFallback(rawBytes);
  const bars = unpackSharedArchivePayload(decoded);
  if (bars.length === 0) {
    return {
      hydrated: false,
      barsAdded: 0,
      totalLocalBars: localBars.length,
      meta,
      reason: 'empty-or-corrupt-payload',
    };
  }

  const merged = await mergeVelaHistoryBars(cleanTicker, cleanTf, bars, cleanFeed, nowMs);
  const barsAdded = Math.max(0, merged.length - localBars.length);
  return {
    hydrated: true,
    barsAdded,
    totalLocalBars: merged.length,
    meta,
    reason: decision.reason,
  };
}

/**
 * Triggers the authenticated Edge Function (`POST /api/market-archive/sync`) so the server
 * authoritatively fetches fresh Binance/TwelveData candles, compresses them, and updates the
 * global shared archive for all devices and accounts.
 */
export async function requestSharedArchiveRefresh(params: {
  feed: VelaHistoryFeed;
  ticker: string;
  timeframe: string;
  force?: boolean;
}): Promise<SharedArchiveRefreshResult> {
  const { feed, ticker, timeframe, force = false } = params;
  const cleanFeed = normalizeVelaHistoryFeed(feed);
  const cleanTicker = normalizeArchiveTicker(ticker);
  const cleanTf = normalizeArchiveTimeframe(timeframe);

  if (!isValidSharedArchiveParams(cleanFeed, cleanTicker, cleanTf)) {
    return { ok: false, status: 400, message: 'Parameter pair/timeframe tidak valid.' };
  }

  const syncKey = `${cleanFeed}|${cleanTicker}|${cleanTf}`;
  const nowMs = Date.now();
  if (!force) {
    const prev = lastSyncRequestAt.get(syncKey) ?? 0;
    if (nowMs - prev < ARCHIVE_SYNC_COOLDOWN_MS) {
      return {
        ok: true,
        status: 200,
        skipped: true,
        message: 'Arsip cloud baru saja diperbarui.',
      };
    }
  }

  const supabase = getSupabase();
  let accessToken = '';
  try {
    const sessionRes = await supabase?.auth.getSession();
    accessToken = sessionRes?.data?.session?.access_token?.trim() || '';
  } catch {
    accessToken = '';
  }

  if (!accessToken) {
    return {
      ok: false,
      status: 401,
      needsAuth: true,
      message: 'Login akun Supabase diperlukan untuk memperbarui arsip cloud bersama.',
    };
  }

  const cfg = getSupabaseConfig();
  const supabaseOrigin = sanitizeSupabaseUrl(cfg.url || '');
  const candidates = getApiEndpointCandidates('/api/market-archive/sync');
  let lastError = 'Endpoint sync arsip cloud tidak dapat dijangkau.';
  let lastStatus = 502;

  for (const url of candidates) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 25_000);
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        ...buildBackendAuthHeaders(url),
        Authorization: `Bearer ${accessToken}`,
      };
      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          feed: cleanFeed,
          ticker: cleanTicker,
          timeframe: cleanTf,
        }),
        signal: controller.signal,
      });
      lastStatus = res.status;
      const json = await res.json().catch(() => null);

      if (res.ok && json?.success) {
        lastSyncRequestAt.set(syncKey, nowMs);
        lastMetaProbeAt.delete(syncKey);
        return {
          ok: true,
          status: res.status,
          skipped: Boolean(json?.skipped),
          meta: json?.meta ? mapRowToMeta(json.meta, supabaseOrigin) : null,
          message:
            typeof json?.message === 'string' && json.message
              ? json.message
              : 'Arsip pasar bersama berhasil diperbarui di Supabase.',
        };
      }

      if (res.status === 401) {
        return {
          ok: false,
          status: 401,
          needsAuth: true,
          message: json?.error || 'Sesi login tidak valid untuk update arsip cloud.',
        };
      }
      if (res.status === 503) {
        return {
          ok: false,
          status: 503,
          needsConfig: true,
          message:
            json?.error ||
            'Server arsip cloud belum dikonfigurasi (cek SQL bucket market-archives & secret API).',
        };
      }
      if (res.status === 429) {
        return {
          ok: false,
          status: 429,
          message: json?.error || 'Terlalu sering sync — coba lagi beberapa menit lagi.',
        };
      }
      if (json?.error) {
        lastError = String(json.error);
      }
    } catch (err: any) {
      lastError = err?.message || lastError;
    } finally {
      clearTimeout(timer);
    }
  }

  return { ok: false, status: lastStatus, message: lastError };
}
