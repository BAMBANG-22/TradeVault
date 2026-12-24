/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Client helper for TradeVault Option 2: App (Master) -> Server Queue -> MT5 Bridge Executor EA.
 * - Security: Bridge token is held strictly in JS/React memory (never saved to localStorage/sessionStorage).
 * - Safety: Never publishes Replay signals or stale historical signals (> 18 min old).
 */

import { getApiEndpointCandidates } from './apiConfig';
import {
  normalizeVelaTickerKey,
  type VelaSmcSnrSnapshot,
  type VelaSmcSnrSettings,
} from './velaSmcSnrIndicator';
import type { VelaSnrSndSettings, VelaSnrSndSnapshot } from './velaSnrSndIndicator';

export interface Mt5BridgeConfigInfo {
  configured: boolean;
  envManaged: boolean;
}

export interface Mt5BridgeSignalSummary {
  id: string;
  symbol: string;
  engine: 'SMC' | 'SNR';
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

export interface Mt5BridgeStatusPayload {
  success: boolean;
  configured: boolean;
  envManaged: boolean;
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
  error?: string;
}

export interface Mt5BridgeOutboundSignal {
  id: string;
  symbol: string;
  engine: 'SMC' | 'SNR';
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
  createdTimeMs: number;
}

const MAX_PUBLISH_AGE_MS = 18 * 60_000;

function resolveBridgeBaseUrl(): string {
  const candidates = getApiEndpointCandidates('/api/mt5-bridge/config');
  // Prefer same-origin or configured backend; never send bridge signals to Supabase Edge fallback
  const localOrCustom = candidates.find((u) => !u.includes('/functions/v1/'));
  if (!localOrCustom) return '/api/mt5-bridge/config';
  return localOrCustom;
}

function buildBridgeUrl(subPath: string): string {
  const cfgUrl = resolveBridgeBaseUrl();
  return cfgUrl.replace(/\/api\/mt5-bridge\/config$/, `/api/mt5-bridge${subPath}`);
}

export function getMt5BridgeServerOrigin(): string {
  const url = buildBridgeUrl('');
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url.replace(/\/api\/mt5-bridge$/, '');
  }
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin;
  }
  return '';
}

function buildAuthHeaders(token: string): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token.trim()}`,
  };
}

export async function fetchMt5BridgeConfig(): Promise<Mt5BridgeConfigInfo> {
  const res = await fetch(buildBridgeUrl('/config'), {
    method: 'GET',
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = await res.json();
  return {
    configured: Boolean(data?.configured),
    envManaged: Boolean(data?.envManaged),
  };
}

export async function setupMt5BridgeToken(token: string): Promise<{ success: boolean; error?: string }> {
  const res = await fetch(buildBridgeUrl('/setup-token'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ token: token.trim() }),
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    return { success: false, error: data?.error || `HTTP ${res.status}` };
  }
  return { success: true };
}

export async function fetchMt5BridgeStatus(token: string): Promise<Mt5BridgeStatusPayload> {
  const res = await fetch(buildBridgeUrl('/status'), {
    method: 'GET',
    headers: buildAuthHeaders(token),
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    throw new Error(data?.error || `HTTP ${res.status}`);
  }
  return data as Mt5BridgeStatusPayload;
}

export async function setMt5BridgePaused(
  token: string,
  paused: boolean
): Promise<{ success: boolean; paused: boolean; error?: string }> {
  const res = await fetch(buildBridgeUrl('/pause'), {
    method: 'POST',
    headers: buildAuthHeaders(token),
    body: JSON.stringify({ paused }),
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    return { success: false, paused: !paused, error: data?.error || `HTTP ${res.status}` };
  }
  return { success: true, paused: Boolean(data.paused) };
}

export async function publishMt5BridgeSignals(
  token: string,
  signals: Mt5BridgeOutboundSignal[]
): Promise<{
  success: boolean;
  acceptedIds: string[];
  skippedIds: string[];
  status?: Mt5BridgeStatusPayload;
  error?: string;
}> {
  const res = await fetch(buildBridgeUrl('/publish'), {
    method: 'POST',
    headers: buildAuthHeaders(token),
    body: JSON.stringify({ signals }),
    cache: 'no-store',
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.success) {
    return {
      success: false,
      acceptedIds: [],
      skippedIds: [],
      error: data?.error || `HTTP ${res.status}`,
    };
  }
  return {
    success: true,
    acceptedIds: Array.isArray(data.acceptedIds) ? data.acceptedIds : [],
    skippedIds: Array.isArray(data.skippedIds) ? data.skippedIds : [],
    status: data as Mt5BridgeStatusPayload,
  };
}

/**
 * Extracts strictly fresh, live (non-Replay) active SMC & SNR setups ready for MT5 execution.
 */
export function collectFreshBridgeSignals(params: {
  smcSnapshot: VelaSmcSnrSnapshot | null;
  smcSettings: VelaSmcSnrSettings;
  smcEnabled: boolean;
  snrSnapshot: VelaSnrSndSnapshot | null;
  snrSettings: VelaSnrSndSettings;
  snrEnabled: boolean;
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
        createdTimeMs: sig.createdTimeMs,
      });
    }
  }

  return out;
}
