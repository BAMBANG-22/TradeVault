import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import type { Express, Request, Response } from 'express';
import {
  createDefaultWorkerConfig,
  Mt5BridgeBackgroundWorker,
  normalizeWorkerConfig,
  type Mt5BridgeWorkerConfig,
} from './mt5BridgeWorker';

export type Mt5BridgeEngine = 'SMC' | 'SNR' | 'STEP' | 'CRYPTO';
export type Mt5BridgeDirection = 'BUY' | 'SELL';
export type Mt5BridgeOrderKind = 'MARKET' | 'LIMIT';
export type Mt5BridgeStatus =
  | 'PENDING'
  | 'DISPATCHED'
  | 'EXECUTED'
  | 'SKIPPED'
  | 'FAILED'
  | 'EXPIRED';

export interface Mt5BridgeSignal {
  id: string;
  symbol: string;
  engine: Mt5BridgeEngine;
  direction: Mt5BridgeDirection;
  orderKind: Mt5BridgeOrderKind;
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
  publishedAtMs: number;
  expiresAtMs: number;
  status: Mt5BridgeStatus;
  mt5Ticket: number | null;
  mt5FillPrice: number | null;
  ackMessage: string | null;
  ackedAtMs: number | null;
}

interface StoredTokenAuth {
  saltHex: string;
  hashHex: string;
  updatedAtMs: number;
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

export interface Mt5BridgeDrawing {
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

interface Mt5BridgePersistedState {
  version: number;
  paused: boolean;
  tokenAuth: StoredTokenAuth | null;
  lastMt5PollMs: number | null;
  lastMt5Account: string | null;
  lastMt5Symbol: string | null;
  seenIds: string[];
  signals: Mt5BridgeSignal[];
  drawings: Mt5BridgeDrawing[];
  drawingsUpdatedAtMs: number;
  workerConfig: Mt5BridgeWorkerConfig;
}

const MAX_SEEN_IDS = 500;
const MAX_SIGNALS_KEPT = 120;
const MARKET_EXPIRY_MS = 10 * 60_000;
const LIMIT_EXPIRY_MS = 40 * 60_000;
const MAX_SIGNAL_AGE_MS = 20 * 60_000;
const SESSION_COOKIE_NAME = 'tv_mt5_bridge_sess';
const SESSION_MAX_AGE_SEC = 30 * 24 * 60 * 60; // 30 days

const SYMBOL_REGEX = /^[A-Z0-9._-]{3,16}$/;
const SIGNAL_ID_REGEX = /^[A-Za-z0-9._:-]{6,140}$/;
const ALLOWED_ENGINES = new Set<string>(['SMC', 'SNR', 'STEP', 'CRYPTO']);
const ALLOWED_DIRECTIONS = new Set<string>(['BUY', 'SELL']);
const ALLOWED_ORDER_KINDS = new Set<string>(['MARKET', 'LIMIT']);
const ALLOWED_ACK_STATUS = new Set<string>(['EXECUTED', 'SKIPPED', 'FAILED']);
const MAX_DRAWINGS_PER_SYMBOL = 150;
const MAX_DRAWING_SYMBOLS = 10;
const DRAWING_ID_REGEX = /^[A-Za-z0-9._:-]{1,96}$/;
const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;
const ALLOWED_DRAWING_TYPES = new Set<string>([
  'hline',
  'vline',
  'trendline',
  'ray',
  'extendedline',
  'box',
  'position',
  'fibretracement',
]);
const ALLOWED_LINE_STYLES = new Set<string>(['solid', 'dashed', 'dotted']);

// Ephemeral fallback signing key in memory when MT5_BRIDGE_SESSION_SECRET env is unset.
const IN_MEMORY_SESSION_SECRET = crypto.randomBytes(32);

function getSessionSigningKey(): Buffer {
  const envSecret = (process.env.MT5_BRIDGE_SESSION_SECRET || '').trim();
  if (envSecret) {
    return crypto.createHash('sha256').update(envSecret, 'utf8').digest();
  }
  return IN_MEMORY_SESSION_SECRET;
}

function hashTokenScrypt(token: string, saltHex?: string): StoredTokenAuth {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(token, salt, 32).toString('hex');
  return { saltHex: salt, hashHex: derived, updatedAtMs: Date.now() };
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function extractRequestToken(req: Request): string {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  const customHeader = req.headers['x-bridge-token'];
  if (typeof customHeader === 'string') {
    return customHeader.trim();
  }
  return '';
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  if (!cookieHeader) return out;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

function isRequestHttps(req: Request): boolean {
  if (req.secure) return true;
  const proto = String(req.headers['x-forwarded-proto'] || '')
    .split(',')[0]
    .trim()
    .toLowerCase();
  return proto === 'https';
}

function isCapacitorOrigin(origin: string): boolean {
  const lower = origin.trim().toLowerCase();
  return (
    lower === 'https://localhost' ||
    lower === 'capacitor://localhost' ||
    lower === 'http://localhost'
  );
}

function sanitizeSymbol(raw: unknown): string {
  const clean = String(raw ?? '')
    .trim()
    .toUpperCase()
    .replace(/^.*:/, '')
    .replace(/[/\s-]/g, '');
  return SYMBOL_REGEX.test(clean) ? clean : '';
}

function sanitizeShortText(raw: unknown, maxLen: number): string {
  return String(raw ?? '')
    .replace(/[\r\n\t|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function isFinitePositive(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val > 0;
}

function sanitizeHexColor(raw: unknown, fallback: string): string {
  const s = String(raw ?? '').trim();
  return HEX_COLOR_REGEX.test(s) ? s.toUpperCase() : fallback;
}

function sanitizeEpochSec(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0) return 0;
  // Convert ms to sec defensively if a caller sends epoch ms
  const sec = n > 10_000_000_000 ? n / 1000 : n;
  return Math.max(0, Math.min(4_102_444_800, Math.floor(sec)));
}

function sanitizeDrawingRecord(raw: unknown, fallbackSymbol: string): Mt5BridgeDrawing | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const id = String(obj.id ?? '').trim();
  const symbol = sanitizeSymbol(obj.symbol || fallbackSymbol);
  const type = String(obj.type ?? '').trim().toLowerCase();
  if (!DRAWING_ID_REGEX.test(id) || !symbol || !ALLOWED_DRAWING_TYPES.has(type)) {
    return null;
  }

  const p1 = Number(obj.p1);
  const p2 = Number(obj.p2 ?? 0);
  const p3 = Number(obj.p3 ?? 0);
  if (!Number.isFinite(p1) || p1 <= 0) return null;
  if (!Number.isFinite(p2) || p2 < 0) return null;
  if (!Number.isFinite(p3) || p3 < 0) return null;

  const t1 = sanitizeEpochSec(obj.t1);
  const t2 = sanitizeEpochSec(obj.t2);
  const t3 = sanitizeEpochSec(obj.t3);

  const rawLineStyle = String(obj.lineStyle ?? 'solid').trim().toLowerCase();
  const lineStyle: 'solid' | 'dashed' | 'dotted' = ALLOWED_LINE_STYLES.has(rawLineStyle)
    ? (rawLineStyle as 'solid' | 'dashed' | 'dotted')
    : 'solid';

  const rawDir = String(obj.direction ?? '').trim().toUpperCase();
  const direction: '' | 'BUY' | 'SELL' =
    rawDir === 'BUY' || rawDir === 'SELL' ? rawDir : '';

  const rawWidth = Number(obj.lineWidth);
  const lineWidth = Number.isFinite(rawWidth) ? Math.max(1, Math.min(5, Math.round(rawWidth))) : 1;

  const color = sanitizeHexColor(obj.color, '#2962FF');
  const rawFill = String(obj.fillColor ?? '').trim();
  const fillColor = rawFill ? sanitizeHexColor(rawFill, '') : '';

  return {
    id,
    symbol,
    type: type as Mt5BridgeDrawingType,
    t1,
    p1: Number(p1.toFixed(6)),
    t2,
    p2: Number(p2.toFixed(6)),
    t3,
    p3: Number(p3.toFixed(6)),
    color,
    fillColor,
    lineWidth,
    lineStyle,
    direction,
    extendRight: Boolean(obj.extendRight),
    label: sanitizeShortText(obj.label ?? '', 48),
  };
}

function isOriginAllowedForBridge(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin || typeof origin !== 'string') {
    // Non-browser callers such as MT5 WebRequest or CapacitorHttp omit Origin header.
    return true;
  }
  try {
    const parsed = new URL(origin);
    const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    if (Boolean(reqHost) && parsed.host.toLowerCase() === reqHost) {
      return true;
    }
    // Allow Capacitor native Android/iOS WebView origin only when preflight or protected custom header/token is sent.
    if (isCapacitorOrigin(origin)) {
      if (req.method === 'OPTIONS') return true;
      const requestedWith = String(req.headers['x-requested-with'] || '').trim();
      return requestedWith === 'TradeVault-Bridge' || Boolean(extractRequestToken(req));
    }
    return false;
  } catch {
    return false;
  }
}

export function registerMt5BridgeRoutes(app: Express, baseDir: string): void {
  const dataDir = path.resolve(baseDir, 'data');
  const stateFilePath = path.resolve(dataDir, 'mt5_bridge_state.json');

  if (!stateFilePath.startsWith(dataDir + path.sep)) {
    throw new Error('Invalid MT5 bridge storage path');
  }

  const createEmptyState = (): Mt5BridgePersistedState => ({
    version: 1,
    paused: false,
    tokenAuth: null,
    lastMt5PollMs: null,
    lastMt5Account: null,
    lastMt5Symbol: null,
    seenIds: [],
    signals: [],
    drawings: [],
    drawingsUpdatedAtMs: 0,
    workerConfig: createDefaultWorkerConfig(),
  });

  const loadState = (): Mt5BridgePersistedState => {
    try {
      if (!fs.existsSync(stateFilePath)) return createEmptyState();
      const raw = fs.readFileSync(stateFilePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<Mt5BridgePersistedState>;
      const loadedDrawings: Mt5BridgeDrawing[] = Array.isArray(parsed.drawings)
        ? parsed.drawings
            .map((d) => sanitizeDrawingRecord(d, ''))
            .filter((d): d is Mt5BridgeDrawing => d !== null)
            .slice(-MAX_DRAWINGS_PER_SYMBOL * MAX_DRAWING_SYMBOLS)
        : [];
      return {
        version: 1,
        paused: Boolean(parsed.paused),
        tokenAuth:
          parsed.tokenAuth &&
          typeof parsed.tokenAuth.saltHex === 'string' &&
          typeof parsed.tokenAuth.hashHex === 'string'
            ? parsed.tokenAuth
            : null,
        lastMt5PollMs:
          typeof parsed.lastMt5PollMs === 'number' && Number.isFinite(parsed.lastMt5PollMs)
            ? parsed.lastMt5PollMs
            : null,
        lastMt5Account:
          typeof parsed.lastMt5Account === 'string' ? parsed.lastMt5Account.slice(0, 64) : null,
        lastMt5Symbol:
          typeof parsed.lastMt5Symbol === 'string' ? parsed.lastMt5Symbol.slice(0, 24) : null,
        seenIds: Array.isArray(parsed.seenIds)
          ? parsed.seenIds.filter((s): s is string => typeof s === 'string').slice(-MAX_SEEN_IDS)
          : [],
        signals: Array.isArray(parsed.signals)
          ? parsed.signals.slice(-MAX_SIGNALS_KEPT)
          : [],
        drawings: loadedDrawings,
        drawingsUpdatedAtMs:
          typeof parsed.drawingsUpdatedAtMs === 'number' &&
          Number.isFinite(parsed.drawingsUpdatedAtMs)
            ? parsed.drawingsUpdatedAtMs
            : 0,
        workerConfig: normalizeWorkerConfig(parsed.workerConfig),
      };
    } catch {
      return createEmptyState();
    }
  };

  let state: Mt5BridgePersistedState = loadState();

  const saveState = (): void => {
    try {
      fs.mkdirSync(dataDir, { recursive: true });
      const tmpPath = `${stateFilePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(state, null, 2), 'utf8');
      fs.renameSync(tmpPath, stateFilePath);
    } catch (err) {
      console.error('[MT5 Bridge] Failed to persist bridge state:', err);
    }
  };

  const getEnvToken = (): string => (process.env.MT5_BRIDGE_TOKEN || '').trim();

  const isTokenConfigured = (): boolean => Boolean(getEnvToken() || state.tokenAuth);

  const getCurrentTokenFingerprint = (): string => {
    const envToken = getEnvToken();
    if (envToken) {
      return crypto.createHash('sha256').update(envToken, 'utf8').digest('hex').slice(0, 16);
    }
    if (state.tokenAuth?.hashHex) {
      return crypto
        .createHash('sha256')
        .update(state.tokenAuth.hashHex, 'utf8')
        .digest('hex')
        .slice(0, 16);
    }
    return '';
  };

  const createSignedSessionValue = (): string => {
    const v = getCurrentTokenFingerprint();
    if (!v) return '';
    const now = Date.now();
    const payload = JSON.stringify({
      iat: now,
      exp: now + SESSION_MAX_AGE_SEC * 1000,
      v,
    });
    const payloadB64 = Buffer.from(payload, 'utf8').toString('base64url');
    const sigHex = crypto
      .createHmac('sha256', getSessionSigningKey())
      .update(payloadB64)
      .digest('hex');
    return `${payloadB64}.${sigHex}`;
  };

  const setSessionCookie = (req: Request, res: Response): void => {
    const value = createSignedSessionValue();
    if (!value) return;
    const https = isRequestHttps(req);
    const attrs = [
      `${SESSION_COOKIE_NAME}=${encodeURIComponent(value)}`,
      'Path=/api/mt5-bridge',
      `Max-Age=${SESSION_MAX_AGE_SEC}`,
      'HttpOnly',
      https ? 'SameSite=None' : 'SameSite=Lax',
    ];
    if (https) {
      attrs.push('Secure', 'Partitioned');
    }
    res.setHeader('Set-Cookie', attrs.join('; '));
  };

  const clearSessionCookie = (req: Request, res: Response): void => {
    const https = isRequestHttps(req);
    const attrs = [
      `${SESSION_COOKIE_NAME}=`,
      'Path=/api/mt5-bridge',
      'Max-Age=0',
      'HttpOnly',
      https ? 'SameSite=None' : 'SameSite=Lax',
    ];
    if (https) {
      attrs.push('Secure', 'Partitioned');
    }
    res.setHeader('Set-Cookie', attrs.join('; '));
  };

  const verifyRawTokenValue = (provided: string): boolean => {
    if (!provided || provided.length < 8 || provided.length > 256) return false;
    const envToken = getEnvToken();
    if (envToken) {
      return timingSafeStringEqual(provided, envToken);
    }
    if (!state.tokenAuth) return false;
    try {
      const candidate = crypto.scryptSync(provided, state.tokenAuth.saltHex, 32).toString('hex');
      return timingSafeStringEqual(candidate, state.tokenAuth.hashHex);
    } catch {
      return false;
    }
  };

  const verifySessionCookie = (req: Request): boolean => {
    const expectedV = getCurrentTokenFingerprint();
    if (!expectedV) return false;
    const cookies = parseCookies(req.headers.cookie);
    const raw = cookies[SESSION_COOKIE_NAME];
    if (!raw) return false;
    const dotIdx = raw.indexOf('.');
    if (dotIdx <= 0) return false;
    const payloadB64 = raw.slice(0, dotIdx);
    const sigHex = raw.slice(dotIdx + 1);
    if (!payloadB64 || !sigHex) return false;
    const expectedSig = crypto
      .createHmac('sha256', getSessionSigningKey())
      .update(payloadB64)
      .digest('hex');
    if (!timingSafeStringEqual(sigHex, expectedSig)) return false;
    try {
      const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
        exp?: number;
        v?: string;
      };
      if (typeof parsed.exp !== 'number' || parsed.exp <= Date.now()) return false;
      if (typeof parsed.v !== 'string' || !timingSafeStringEqual(parsed.v, expectedV)) return false;
      return true;
    } catch {
      return false;
    }
  };

  const verifyBridgeRequest = (req: Request): boolean => {
    const provided = extractRequestToken(req);
    if (provided) {
      return verifyRawTokenValue(provided);
    }
    return verifySessionCookie(req);
  };

  const pruneAndExpireSignals = (nowMs: number): boolean => {
    let changed = false;
    for (const sig of state.signals) {
      if ((sig.status === 'PENDING' || sig.status === 'DISPATCHED') && nowMs > sig.expiresAtMs) {
        sig.status = 'EXPIRED';
        sig.ackMessage = 'Expired before MT5 execution';
        sig.ackedAtMs = nowMs;
        changed = true;
      }
    }
    if (state.signals.length > MAX_SIGNALS_KEPT) {
      state.signals = state.signals.slice(-MAX_SIGNALS_KEPT);
      changed = true;
    }
    if (state.seenIds.length > MAX_SEEN_IDS) {
      state.seenIds = state.seenIds.slice(-MAX_SEEN_IDS);
      changed = true;
    }
    return changed;
  };

  const enqueueSignalsInternal = (
    rawList: readonly any[]
  ): { acceptedIds: string[]; skippedIds: string[] } => {
    const now = Date.now();
    pruneAndExpireSignals(now);

    if (state.paused) {
      return { acceptedIds: [], skippedIds: [] };
    }

    const acceptedIds: string[] = [];
    const skippedIds: string[] = [];
    let mutated = false;

    for (const item of rawList) {
      if (!item || typeof item !== 'object') continue;
      const id = String(item.id ?? '').trim();
      const symbol = sanitizeSymbol(item.symbol);
      const engine = String(item.engine ?? '').toUpperCase();
      const direction = String(item.direction ?? '').toUpperCase();
      const orderKind = String(item.orderKind ?? 'MARKET').toUpperCase();

      if (
        !SIGNAL_ID_REGEX.test(id) ||
        !symbol ||
        !ALLOWED_ENGINES.has(engine) ||
        !ALLOWED_DIRECTIONS.has(direction) ||
        !ALLOWED_ORDER_KINDS.has(orderKind)
      ) {
        skippedIds.push(id || 'invalid');
        continue;
      }

      if (state.seenIds.includes(id)) {
        skippedIds.push(id);
        continue;
      }

      const entry = Number(item.entry);
      const stopLoss = Number(item.stopLoss);
      const tp1 = Number(item.tp1);
      const tp2 = Number(item.tp2);
      const tpMax = Number(item.tpMax);
      const activeTarget = Number(item.activeTarget);
      const createdTimeMs = Number(item.createdTimeMs);
      const rr = Number(item.rr);
      const slPips = Number(item.slPips);
      const lotSize = Number(item.lotSize);

      if (
        !isFinitePositive(entry) ||
        !isFinitePositive(stopLoss) ||
        !isFinitePositive(activeTarget) ||
        !Number.isFinite(createdTimeMs) ||
        createdTimeMs <= 0
      ) {
        skippedIds.push(id);
        continue;
      }

      // Direction/SL/TP sanity validation
      const isBuy = direction === 'BUY';
      const validGeometry = isBuy
        ? stopLoss < entry && activeTarget > entry
        : stopLoss > entry && activeTarget < entry;
      if (!validGeometry) {
        skippedIds.push(id);
        continue;
      }

      // Reject stale signals so old history never fires live orders on MT5
      if (now - createdTimeMs > MAX_SIGNAL_AGE_MS || createdTimeMs > now + 5 * 60_000) {
        skippedIds.push(id);
        continue;
      }

      const safeLot =
        Number.isFinite(lotSize) && lotSize >= 0.01 && lotSize <= 100
          ? Number(lotSize.toFixed(2))
          : 0.1;

      const targetLabel = sanitizeShortText(item.targetLabel || 'TP2', 16);
      const sig: Mt5BridgeSignal = {
        id,
        symbol,
        engine: engine as Mt5BridgeEngine,
        direction: direction as Mt5BridgeDirection,
        orderKind: orderKind as Mt5BridgeOrderKind,
        tier: sanitizeShortText(item.tier || 'STANDARD', 24),
        label: sanitizeShortText(item.label || `${engine} ${direction}`, 64),
        targetLabel,
        rr: Number.isFinite(rr) && rr > 0 && rr <= 20 ? Number(rr.toFixed(2)) : 2,
        entry,
        stopLoss,
        tp1: isFinitePositive(tp1) ? tp1 : activeTarget,
        tp2: isFinitePositive(tp2) ? tp2 : activeTarget,
        tpMax: isFinitePositive(tpMax) ? tpMax : activeTarget,
        activeTarget,
        slPips: Number.isFinite(slPips) && slPips > 0 && slPips <= 1000 ? Math.round(slPips) : 50,
        lotSize: safeLot,
        autoBreakeven: Boolean(item.autoBreakeven),
        splitTp1: Boolean(item.splitTp1) && targetLabel !== 'TP1',
        maxConcurrent: Math.max(1, Math.min(3, Math.round(Number(item.maxConcurrent) || 1))),
        createdTimeMs,
        publishedAtMs: now,
        expiresAtMs: now + (orderKind === 'LIMIT' ? LIMIT_EXPIRY_MS : MARKET_EXPIRY_MS),
        status: 'PENDING',
        mt5Ticket: null,
        mt5FillPrice: null,
        ackMessage: null,
        ackedAtMs: null,
      };

      state.seenIds.push(id);
      state.signals.push(sig);
      acceptedIds.push(id);
      mutated = true;
    }

    if (mutated) {
      pruneAndExpireSignals(now);
      saveState();
    }

    return { acceptedIds, skippedIds };
  };

  const worker = new Mt5BridgeBackgroundWorker({
    dataDir,
    initialConfig: state.workerConfig,
    onEnqueueSignals: (signals) => enqueueSignalsInternal(signals),
  });
  if (state.workerConfig.enabled) {
    worker.start();
  }

  const buildPublicStatus = () => {
    const now = Date.now();
    const pendingCount = state.signals.filter(
      (s) => s.status === 'PENDING' || s.status === 'DISPATCHED'
    ).length;
    const executedCount = state.signals.filter((s) => s.status === 'EXECUTED').length;
    const skippedCount = state.signals.filter((s) => s.status === 'SKIPPED').length;
    const failedCount = state.signals.filter((s) => s.status === 'FAILED').length;
    const mt5Online =
      state.lastMt5PollMs !== null && now - state.lastMt5PollMs <= 20_000;
    return {
      configured: isTokenConfigured(),
      envManaged: Boolean(getEnvToken()),
      paused: state.paused,
      mt5Online,
      lastMt5PollMs: state.lastMt5PollMs,
      lastMt5Account: state.lastMt5Account,
      lastMt5Symbol: state.lastMt5Symbol,
      counts: {
        total: state.signals.length,
        pending: pendingCount,
        executed: executedCount,
        skipped: skippedCount,
        failed: failedCount,
      },
      recentSignals: state.signals
        .slice(-15)
        .reverse()
        .map((s) => ({
          id: s.id,
          symbol: s.symbol,
          engine: s.engine,
          direction: s.direction,
          orderKind: s.orderKind,
          tier: s.tier,
          label: s.label,
          targetLabel: s.targetLabel,
          entry: s.entry,
          stopLoss: s.stopLoss,
          activeTarget: s.activeTarget,
          slPips: s.slPips,
          lotSize: s.lotSize,
          status: s.status,
          mt5Ticket: s.mt5Ticket,
          mt5FillPrice: s.mt5FillPrice,
          ackMessage: s.ackMessage,
          createdTimeMs: s.createdTimeMs,
          publishedAtMs: s.publishedAtMs,
          ackedAtMs: s.ackedAtMs,
        })),
      workerConfig: worker.getConfig(),
      workerStatus: worker.getStatus(),
      drawingsCount: state.drawings.length,
      drawingsUpdatedAtMs: state.drawingsUpdatedAtMs,
    };
  };

  // Restrict CORS, allow credentials only for verified same-origin / Capacitor origins, disable caching
  app.use('/api/mt5-bridge', (req: Request, res: Response, next) => {
    res.removeHeader('Access-Control-Allow-Origin');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    res.setHeader('Vary', 'Origin');
    if (!isOriginAllowedForBridge(req)) {
      res.status(403).json({ success: false, error: 'Origin tidak diizinkan untuk bridge MT5.' });
      return;
    }
    const origin = req.headers.origin;
    if (origin && typeof origin === 'string') {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Bridge-Token, X-Requested-With'
    );
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // Unauthenticated readiness probe (exposes NO signals or secrets)
  app.get('/api/mt5-bridge/config', (req: Request, res: Response) => {
    res.json({
      success: true,
      configured: isTokenConfigured(),
      envManaged: Boolean(getEnvToken()),
      authenticated: isTokenConfigured() && verifyBridgeRequest(req),
    });
  });

  // One-time first-run token claim (locked once MT5_BRIDGE_TOKEN env or stored hash exists)
  app.post('/api/mt5-bridge/setup-token', (req: Request, res: Response) => {
    if (isTokenConfigured()) {
      res.status(409).json({
        success: false,
        error:
          'Token bridge sudah dibuat di server ini. Masukkan token yang sama pada kolom "Hubungkan Perangkat".',
      });
      return;
    }
    const rawToken = typeof req.body?.token === 'string' ? req.body.token.trim() : '';
    if (rawToken.length < 16 || rawToken.length > 128) {
      res.status(400).json({
        success: false,
        error: 'Token bridge harus minimal 16 karakter (maks 128).',
      });
      return;
    }
    state.tokenAuth = hashTokenScrypt(rawToken);
    saveState();
    setSessionCookie(req, res);
    res.json({
      success: true,
      authenticated: true,
      message: 'Token bridge MT5 berhasil disimpan & perangkat terhubung.',
      ...buildPublicStatus(),
    });
  });

  // Connect device with existing server token and persist an HttpOnly session cookie
  app.post('/api/mt5-bridge/connect', (req: Request, res: Response) => {
    if (!isTokenConfigured()) {
      res.status(404).json({
        success: false,
        error: 'Token bridge belum dibuat di server ini.',
      });
      return;
    }
    const rawToken =
      typeof req.body?.token === 'string' ? req.body.token.trim() : extractRequestToken(req);
    if (!verifyRawTokenValue(rawToken)) {
      res.status(401).json({
        success: false,
        error: 'Token bridge tidak cocok dengan token yang tersimpan di server.',
      });
      return;
    }
    if (pruneAndExpireSignals(Date.now())) saveState();
    setSessionCookie(req, res);
    res.json({
      success: true,
      authenticated: true,
      ...buildPublicStatus(),
    });
  });

  // Disconnect current browser/WebView session (clears HttpOnly cookie)
  app.post('/api/mt5-bridge/disconnect', (req: Request, res: Response) => {
    clearSessionCookie(req, res);
    res.json({ success: true, authenticated: false });
  });

  // Rotate/change token while authenticated (blocked when MT5_BRIDGE_TOKEN env manages the token)
  app.post('/api/mt5-bridge/change-token', (req: Request, res: Response) => {
    if (!verifyBridgeRequest(req)) {
      res.status(401).json({ success: false, error: 'Sesi atau token tidak valid.' });
      return;
    }
    if (getEnvToken()) {
      res.status(409).json({
        success: false,
        error: 'Token dikelola oleh variabel environment MT5_BRIDGE_TOKEN di server.',
      });
      return;
    }
    const newToken = typeof req.body?.newToken === 'string' ? req.body.newToken.trim() : '';
    if (newToken.length < 16 || newToken.length > 128) {
      res.status(400).json({
        success: false,
        error: 'Token baru harus minimal 16 karakter (maks 128).',
      });
      return;
    }
    state.tokenAuth = hashTokenScrypt(newToken);
    saveState();
    setSessionCookie(req, res);
    res.json({
      success: true,
      authenticated: true,
      message: 'Token bridge diperbarui. Perbarui InpBridgeToken di EA MT5 Anda.',
      ...buildPublicStatus(),
    });
  });

  // Authenticated status endpoint for App UI & monitoring
  app.get('/api/mt5-bridge/status', (req: Request, res: Response) => {
    if (!verifyBridgeRequest(req)) {
      res.status(401).json({ success: false, error: 'Token bridge tidak valid.' });
      return;
    }
    if (pruneAndExpireSignals(Date.now())) saveState();
    res.json({ success: true, ...buildPublicStatus() });
  });

  // Toggle pause/resume publishing/dispatching
  app.post('/api/mt5-bridge/pause', (req: Request, res: Response) => {
    if (!verifyBridgeRequest(req)) {
      res.status(401).json({ success: false, error: 'Token bridge tidak valid.' });
      return;
    }
    const nextPaused = Boolean(req.body?.paused);
    state.paused = nextPaused;
    saveState();
    res.json({ success: true, paused: state.paused });
  });

  // Configure and toggle the 24/7 server-side signal worker
  app.post('/api/mt5-bridge/worker-config', (req: Request, res: Response) => {
    if (!verifyBridgeRequest(req)) {
      res.status(401).json({ success: false, error: 'Token bridge tidak valid.' });
      return;
    }
    const nextConfig = normalizeWorkerConfig(req.body ?? {}, state.workerConfig);
    state.workerConfig = nextConfig;
    saveState();
    worker.updateConfig(nextConfig);
    res.json({
      success: true,
      ...buildPublicStatus(),
    });
  });

  // Trigger an immediate server-side scan pass
  app.post('/api/mt5-bridge/worker-run-now', async (req: Request, res: Response) => {
    if (!verifyBridgeRequest(req)) {
      res.status(401).json({ success: false, error: 'Token bridge tidak valid.' });
      return;
    }
    await worker.runOnce();
    res.json({
      success: true,
      ...buildPublicStatus(),
    });
  });

  // App publishes live SMC / SNR signals here
  app.post('/api/mt5-bridge/publish', (req: Request, res: Response) => {
    if (!verifyBridgeRequest(req)) {
      res.status(401).json({ success: false, error: 'Token bridge tidak valid.' });
      return;
    }
    const rawList = Array.isArray(req.body?.signals) ? req.body.signals : [];
    if (rawList.length > 20) {
      res.status(400).json({ success: false, error: 'Maksimal 20 sinyal per permintaan.' });
      return;
    }

    const { acceptedIds, skippedIds } = enqueueSignalsInternal(rawList);
    res.json({
      success: true,
      acceptedIds,
      skippedIds,
      ...buildPublicStatus(),
    });
  });

  // MT5 Executor polls this endpoint for pending signals.
  // Supports `?format=tsv` so MQL5 can parse cleanly without fragile JSON parsing!
  app.get('/api/mt5-bridge/pending', (req: Request, res: Response) => {
    if (!verifyBridgeRequest(req)) {
      res.status(401).send('ERR|UNAUTHORIZED');
      return;
    }
    const now = Date.now();
    const expiredChanged = pruneAndExpireSignals(now);
    const reqSymbol = sanitizeSymbol(req.query.symbol);
    const accountTag = sanitizeShortText(req.query.account || '', 64);

    state.lastMt5PollMs = now;
    if (accountTag) state.lastMt5Account = accountTag;
    if (reqSymbol) state.lastMt5Symbol = reqSymbol;

    const matchSymbol = (sigSym: string): boolean => {
      if (!reqSymbol) return true;
      return reqSymbol === sigSym || reqSymbol.startsWith(sigSym) || sigSym.startsWith(reqSymbol);
    };

    const pending = state.paused
      ? []
      : state.signals.filter(
          (s) =>
            (s.status === 'PENDING' || s.status === 'DISPATCHED') &&
            now <= s.expiresAtMs &&
            matchSymbol(s.symbol)
        );

    let dispatchedNow = false;
    for (const s of pending) {
      if (s.status === 'PENDING') {
        s.status = 'DISPATCHED';
        dispatchedNow = true;
      }
    }

    if (expiredChanged || dispatchedNow || reqSymbol || accountTag) {
      saveState();
    }

    const fmt = String(req.query.format || 'json').toLowerCase();
    if (fmt === 'tsv') {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      if (state.paused) {
        res.send('PAUSED\n');
        return;
      }
      if (pending.length === 0) {
        res.send('EMPTY\n');
        return;
      }
      const lines = pending.map((s) =>
        [
          'SIG',
          s.id,
          s.symbol,
          s.engine,
          s.direction,
          s.orderKind,
          s.entry.toFixed(5),
          s.stopLoss.toFixed(5),
          s.activeTarget.toFixed(5),
          s.lotSize.toFixed(2),
          s.autoBreakeven ? '1' : '0',
          s.targetLabel === 'TP1' ? '1' : '0',
          String(s.expiresAtMs),
          s.label,
          s.splitTp1 && s.targetLabel !== 'TP1' ? '1' : '0',
          s.tp1.toFixed(5),
          String(Math.max(1, Math.min(3, Math.round(Number(s.maxConcurrent) || 1)))),
        ].join('|')
      );
      res.send(`${lines.join('\n')}\n`);
      return;
    }

    res.json({
      success: true,
      paused: state.paused,
      serverTimeMs: now,
      signals: pending,
    });
  });

  // MT5 Executor acknowledges execution/skip/error for a signal
  app.post('/api/mt5-bridge/ack', (req: Request, res: Response) => {
    if (!verifyBridgeRequest(req)) {
      res.status(401).json({ success: false, error: 'Token bridge tidak valid.' });
      return;
    }
    const id = String(req.body?.id ?? '').trim();
    const status = String(req.body?.status ?? '').toUpperCase();
    if (!SIGNAL_ID_REGEX.test(id) || !ALLOWED_ACK_STATUS.has(status)) {
      res.status(400).json({ success: false, error: 'Payload ack tidak valid.' });
      return;
    }
    const target = state.signals.find((s) => s.id === id);
    if (!target) {
      res.status(404).json({ success: false, error: 'Sinyal tidak ditemukan.' });
      return;
    }
    target.status = status as Mt5BridgeStatus;
    const rawTicket = Number(req.body?.ticket);
    target.mt5Ticket =
      Number.isFinite(rawTicket) && rawTicket > 0 ? Math.floor(rawTicket) : target.mt5Ticket;
    const rawFill = Number(req.body?.fillPrice);
    target.mt5FillPrice = isFinitePositive(rawFill) ? rawFill : target.mt5FillPrice;
    target.ackMessage = sanitizeShortText(req.body?.message || status, 120);
    target.ackedAtMs = Date.now();
    state.lastMt5PollMs = Date.now();
    saveState();
    res.json({ success: true, id: target.id, status: target.status });
  });

  // Replace the synced Vela drawings snapshot for a given symbol (mirror only, never places orders)
  app.post('/api/mt5-bridge/drawings/sync', (req: Request, res: Response) => {
    if (!verifyBridgeRequest(req)) {
      res.status(401).json({ success: false, error: 'Token bridge tidak valid.' });
      return;
    }
    const symbol = sanitizeSymbol(req.body?.symbol);
    if (!symbol) {
      res.status(400).json({ success: false, error: 'Simbol drawing tidak valid.' });
      return;
    }
    const rawList = Array.isArray(req.body?.drawings) ? req.body.drawings : [];
    if (rawList.length > MAX_DRAWINGS_PER_SYMBOL) {
      res.status(400).json({
        success: false,
        error: `Maksimal ${MAX_DRAWINGS_PER_SYMBOL} drawing per simbol.`,
      });
      return;
    }

    const sanitizedForSymbol: Mt5BridgeDrawing[] = [];
    for (const item of rawList) {
      const rec = sanitizeDrawingRecord(item, symbol);
      if (rec) sanitizedForSymbol.push(rec);
    }

    // Keep drawings for other symbols, bounded to MAX_DRAWING_SYMBOLS
    const others = state.drawings.filter((d) => d.symbol !== symbol);
    const otherSymbols = Array.from(new Set(others.map((d) => d.symbol)));
    const keptSymbols = new Set(otherSymbols.slice(-(MAX_DRAWING_SYMBOLS - 1)));
    const keptOthers = others.filter((d) => keptSymbols.has(d.symbol));

    state.drawings = [...keptOthers, ...sanitizedForSymbol];
    state.drawingsUpdatedAtMs = Date.now();
    saveState();

    res.json({
      success: true,
      symbol,
      syncedCount: sanitizedForSymbol.length,
      ...buildPublicStatus(),
    });
  });

  // MT5 Drawing Mirror polls this endpoint to paint Vela drawings directly on the MT5 chart
  app.get('/api/mt5-bridge/drawings', (req: Request, res: Response) => {
    if (!verifyBridgeRequest(req)) {
      const fmt = String(req.query.format || 'json').toLowerCase();
      if (fmt === 'tsv') {
        res.status(401).send('ERR|UNAUTHORIZED');
        return;
      }
      res.status(401).json({ success: false, error: 'Token bridge tidak valid.' });
      return;
    }

    const now = Date.now();
    const reqSymbol = sanitizeSymbol(req.query.symbol);
    const accountTag = sanitizeShortText(req.query.account || '', 64);

    if (accountTag || reqSymbol) {
      state.lastMt5PollMs = now;
      if (accountTag) state.lastMt5Account = accountTag;
      if (reqSymbol) state.lastMt5Symbol = reqSymbol;
    }

    const matchSymbol = (drawSym: string): boolean => {
      if (!reqSymbol) return true;
      return (
        reqSymbol === drawSym || reqSymbol.startsWith(drawSym) || drawSym.startsWith(reqSymbol)
      );
    };

    const matched = state.drawings.filter((d) => matchSymbol(d.symbol));
    const fmt = String(req.query.format || 'json').toLowerCase();

    if (fmt === 'tsv') {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      const lines = [`REV|${state.drawingsUpdatedAtMs}`];
      for (const d of matched) {
        lines.push(
          [
            'DRW',
            d.id,
            d.symbol,
            d.type,
            String(d.t1),
            d.p1.toFixed(5),
            String(d.t2),
            d.p2.toFixed(5),
            String(d.t3),
            d.p3.toFixed(5),
            d.color,
            d.fillColor,
            String(d.lineWidth),
            d.lineStyle,
            d.direction,
            d.extendRight ? '1' : '0',
            d.label,
          ].join('|')
        );
      }
      res.send(`${lines.join('\n')}\n`);
      return;
    }

    res.json({
      success: true,
      symbol: reqSymbol || null,
      drawingsUpdatedAtMs: state.drawingsUpdatedAtMs,
      drawings: matched,
    });
  });
}
