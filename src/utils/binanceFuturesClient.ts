/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Typed browser client for `/api/binance-futures/*` (BTCUSDT USDⓈ-M Futures Demo/Live Executor).
 * Never stores credentials or session tokens in localStorage; holds optional sessionToken in React memory only.
 */

import { getApiEndpointCandidates } from './apiConfig';

export type BinanceTradingEnv = 'demo' | 'live';
export type BinanceExecMode = 'LIMIT_MAKER' | 'MARKET_TAKER';
export type BinanceTargetMode = 'TP1' | 'TP2' | 'TP_MAX';
export type BinanceSizingMode = 'MARGIN_LEVERAGE' | 'RISK_PERCENT';

export interface BinanceFuturesConfig {
  symbol: 'BTCUSDT';
  enabled: boolean;
  paused: boolean;
  dryRun: boolean;
  env: BinanceTradingEnv;
  executionMode: BinanceExecMode;
  targetMode: BinanceTargetMode;
  sizingMode: BinanceSizingMode;
  marginOpenPct: number;
  riskPercent: number;
  leverage: number;
  limitExpiryBars: number;
  maxHoldHours: number;
  autoBreakeven: boolean;
  feePctRoundTrip: number;
}

export interface BinanceActiveTrade {
  signalId: string;
  symbol: 'BTCUSDT';
  env: BinanceTradingEnv;
  dryRun: boolean;
  direction: 'BUY' | 'SELL';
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

export interface BinanceFuturesStatusPayload {
  authenticated: boolean;
  authMode: 'env' | 'claimed' | 'needs_setup';
  credentials: {
    hasApiKey: boolean;
    hasApiSecret: boolean;
    ready: boolean;
    allowLive: boolean;
  };
  config: BinanceFuturesConfig;
  activeTrade: BinanceActiveTrade | null;
  lastScanAtMs: number | null;
  lastSignalAtMs: number | null;
  lastSignalSummary: string | null;
  lastError: string | null;
  lastAccount: BinanceAccountSnapshot | null;
  logs: BinanceExecutionLogEntry[];
}

function resolveUrl(pathSuffix: string): string {
  const candidates = getApiEndpointCandidates(pathSuffix);
  return candidates[0] || pathSuffix;
}

function buildHeaders(sessionToken?: string, hasBody = false): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: 'application/json',
    'X-Requested-With': 'TradeVault-Binance',
  };
  if (hasBody) headers['Content-Type'] = 'application/json';
  if (sessionToken) headers.Authorization = `Bearer ${sessionToken}`;
  return headers;
}

async function parseJsonOrThrow<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(data?.error || `Permintaan gagal (HTTP ${res.status}).`);
  }
  return data;
}

export async function fetchBinanceFuturesStatus(
  sessionToken?: string
): Promise<BinanceFuturesStatusPayload> {
  const res = await fetch(resolveUrl('/api/binance-futures/status'), {
    method: 'GET',
    credentials: 'include',
    cache: 'no-store',
    headers: buildHeaders(sessionToken),
  });
  return parseJsonOrThrow<BinanceFuturesStatusPayload>(res);
}

export async function setupBinanceFuturesPasscode(
  passcode: string
): Promise<{ sessionToken: string; status: BinanceFuturesStatusPayload }> {
  const res = await fetch(resolveUrl('/api/binance-futures/auth/setup'), {
    method: 'POST',
    credentials: 'include',
    headers: buildHeaders(undefined, true),
    body: JSON.stringify({ passcode }),
  });
  return parseJsonOrThrow(res);
}

export async function verifyBinanceFuturesPasscode(
  passcode: string
): Promise<{ sessionToken: string; status: BinanceFuturesStatusPayload }> {
  const res = await fetch(resolveUrl('/api/binance-futures/auth/verify'), {
    method: 'POST',
    credentials: 'include',
    headers: buildHeaders(undefined, true),
    body: JSON.stringify({ passcode }),
  });
  return parseJsonOrThrow(res);
}

export async function logoutBinanceFuturesSession(): Promise<void> {
  await fetch(resolveUrl('/api/binance-futures/auth/logout'), {
    method: 'POST',
    credentials: 'include',
    headers: buildHeaders(undefined, false),
  }).catch(() => undefined);
}

export async function updateBinanceFuturesConfig(
  patch: Partial<BinanceFuturesConfig>,
  sessionToken?: string
): Promise<BinanceFuturesStatusPayload> {
  const res = await fetch(resolveUrl('/api/binance-futures/config'), {
    method: 'POST',
    credentials: 'include',
    headers: buildHeaders(sessionToken, true),
    body: JSON.stringify(patch),
  });
  return parseJsonOrThrow<BinanceFuturesStatusPayload>(res);
}

export async function triggerBinanceFuturesScan(
  sessionToken?: string
): Promise<{
  scanned: boolean;
  summary: string;
  actionTaken: boolean;
  error: string | null;
  status: BinanceFuturesStatusPayload;
}> {
  const res = await fetch(resolveUrl('/api/binance-futures/scan'), {
    method: 'POST',
    credentials: 'include',
    headers: buildHeaders(sessionToken, true),
    body: JSON.stringify({}),
  });
  return parseJsonOrThrow(res);
}

export async function emergencyCloseBinanceFutures(
  sessionToken?: string
): Promise<{ ok: boolean; message: string; status: BinanceFuturesStatusPayload }> {
  const res = await fetch(resolveUrl('/api/binance-futures/emergency-close'), {
    method: 'POST',
    credentials: 'include',
    headers: buildHeaders(sessionToken, true),
    body: JSON.stringify({}),
  });
  return parseJsonOrThrow(res);
}
