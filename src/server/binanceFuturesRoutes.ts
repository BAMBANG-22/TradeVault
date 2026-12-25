/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Express routes for the standalone Binance USDⓈ-M Perpetual Futures Demo/Live Executor (BTCUSDT).
 * 100% isolated from MT5 Bridge & Gold/Forex routes.
 */

import crypto from 'crypto';
import type { Express, Request, Response } from 'express';
import {
  BinanceFuturesExecutor,
  getBinanceApiCredentialsStatus,
  isLiveTradingAllowedByServer,
  type BinanceFuturesConfig,
  type BinanceStoredTokenAuth,
} from './binanceFuturesExecutor';

const SESSION_COOKIE_NAME = 'tv_binance_fut_sess';
const SESSION_MAX_AGE_SEC = 30 * 24 * 60 * 60;
const MIN_PASSCODE_LEN = 6;
const IN_MEMORY_SESSION_SECRET = crypto.randomBytes(32);

function getSessionSigningKey(): Buffer {
  const envSecret = (process.env.BINANCE_BRIDGE_SESSION_SECRET || '').trim();
  if (envSecret) {
    return crypto.createHash('sha256').update(envSecret, 'utf8').digest();
  }
  return IN_MEMORY_SESSION_SECRET;
}

function hashPasscodeScrypt(passcode: string, saltHex?: string): BinanceStoredTokenAuth {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const hashHex = crypto.scryptSync(passcode, salt, 32).toString('hex');
  return { saltHex: salt, hashHex, updatedAtMs: Date.now() };
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function issueSignedSessionToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ sub: 'binance-futures', exp: Math.floor(Date.now() / 1000) + SESSION_MAX_AGE_SEC })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSigningKey()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySignedSessionToken(token: string): boolean {
  if (!token || !token.includes('.')) return false;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;
  const expected = crypto.createHmac('sha256', getSessionSigningKey()).update(payload).digest('base64url');
  if (!timingSafeEqualStr(sig, expected)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as { exp?: number };
    return typeof decoded.exp === 'number' && decoded.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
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

function isOriginAllowed(req: Request): boolean {
  const origin = req.headers.origin;
  if (!origin || typeof origin !== 'string') return true;
  try {
    const parsed = new URL(origin);
    const reqHost = String(req.headers['x-forwarded-host'] || req.headers.host || '')
      .split(',')[0]
      .trim()
      .toLowerCase();
    if (reqHost && parsed.host.toLowerCase() === reqHost) return true;
    const lower = origin.trim().toLowerCase();
    if (lower === 'https://localhost' || lower === 'capacitor://localhost' || lower === 'http://localhost') {
      return String(req.headers['x-requested-with'] || '').trim() === 'TradeVault-Binance';
    }
    return false;
  } catch {
    return false;
  }
}

function extractBearerToken(req: Request): string {
  const auth = req.headers.authorization;
  if (typeof auth === 'string' && auth.toLowerCase().startsWith('bearer ')) {
    return auth.slice(7).trim();
  }
  return '';
}

function emitSessionCookie(req: Request, res: Response, token: string): void {
  const secure = isRequestHttps(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/api/binance-futures',
    `Max-Age=${SESSION_MAX_AGE_SEC}`,
    'HttpOnly',
  ];
  if (secure) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const secure = isRequestHttps(req);
  const parts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/api/binance-futures',
    'Max-Age=0',
    'HttpOnly',
  ];
  if (secure) {
    parts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    parts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

export function registerBinanceFuturesRoutes(app: Express, baseDir: string): void {
  const executor = new BinanceFuturesExecutor(baseDir);
  executor.start();

  const getEnvPasscode = (): string => String(process.env.BINANCE_BRIDGE_TOKEN || '').trim();

  const getAuthMode = (): 'env' | 'claimed' | 'needs_setup' => {
    if (getEnvPasscode()) return 'env';
    if (executor.getTokenAuth()) return 'claimed';
    return 'needs_setup';
  };

  const isPasscodeValid = (candidate: string): boolean => {
    const clean = candidate.trim();
    if (!clean) return false;
    const envPass = getEnvPasscode();
    if (envPass) {
      return timingSafeEqualStr(clean, envPass);
    }
    const stored = executor.getTokenAuth();
    if (!stored) return false;
    const derived = hashPasscodeScrypt(clean, stored.saltHex);
    return timingSafeEqualStr(derived.hashHex, stored.hashHex);
  };

  const isRequestAuthenticated = (req: Request): boolean => {
    const bearer = extractBearerToken(req);
    if (bearer && (verifySignedSessionToken(bearer) || isPasscodeValid(bearer))) {
      return true;
    }
    const cookies = parseCookies(req.headers.cookie);
    const cookieToken = cookies[SESSION_COOKIE_NAME];
    if (cookieToken && verifySignedSessionToken(cookieToken)) {
      return true;
    }
    return false;
  };

  const buildPublicStatus = (authenticated: boolean) => {
    const st = executor.getStateSnapshot();
    const creds = getBinanceApiCredentialsStatus();
    return {
      authenticated,
      authMode: getAuthMode(),
      credentials: {
        hasApiKey: creds.hasApiKey,
        hasApiSecret: creds.hasApiSecret,
        ready: creds.ready,
        allowLive: isLiveTradingAllowedByServer(),
        diagnostics: creds.diagnostics,
      },
      config: st.config,
      activeTrade: st.activeTrade,
      lastScanAtMs: st.lastScanAtMs,
      lastSignalAtMs: st.lastSignalAtMs,
      lastSignalSummary: st.lastSignalSummary,
      lastError: st.lastError,
      lastAccount: st.lastAccount,
      logs: st.logs.slice(-40).reverse(),
    };
  };

  const requireAuthAndOrigin = (req: Request, res: Response): boolean => {
    if (!isOriginAllowed(req)) {
      res.status(403).json({ error: 'Origin tidak diizinkan.' });
      return false;
    }
    if (req.method !== 'GET') {
      const requestedWith = String(req.headers['x-requested-with'] || '').trim();
      const hasBearer = Boolean(extractBearerToken(req));
      if (!hasBearer && requestedWith !== 'TradeVault-Binance') {
        res.status(403).json({ error: 'Header X-Requested-With diperlukan.' });
        return false;
      }
    }
    if (!isRequestAuthenticated(req)) {
      res.status(401).json({ error: 'Akses terkunci. Masukkan passcode panel Binance terlebih dahulu.' });
      return false;
    }
    return true;
  };

  app.get('/api/binance-futures/status', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    if (!isOriginAllowed(req)) {
      res.status(403).json({ error: 'Origin tidak diizinkan.' });
      return;
    }
    const authed = isRequestAuthenticated(req);
    res.json(buildPublicStatus(authed));
  });

  app.post('/api/binance-futures/auth/setup', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    if (!isOriginAllowed(req)) {
      res.status(403).json({ error: 'Origin tidak diizinkan.' });
      return;
    }
    if (getAuthMode() !== 'needs_setup') {
      res.status(409).json({ error: 'Passcode sudah diatur sebelumnya.' });
      return;
    }
    const passcode = String(req.body?.passcode ?? '').trim();
    if (passcode.length < MIN_PASSCODE_LEN || passcode.length > 128) {
      res.status(400).json({ error: `Passcode minimal ${MIN_PASSCODE_LEN} karakter.` });
      return;
    }
    executor.setTokenAuth(hashPasscodeScrypt(passcode));
    const token = issueSignedSessionToken();
    emitSessionCookie(req, res, token);
    res.json({ sessionToken: token, status: buildPublicStatus(true) });
  });

  app.post('/api/binance-futures/auth/verify', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    if (!isOriginAllowed(req)) {
      res.status(403).json({ error: 'Origin tidak diizinkan.' });
      return;
    }
    if (getAuthMode() === 'needs_setup') {
      res.status(409).json({ error: 'Silakan buat passcode pertama kali terlebih dahulu.' });
      return;
    }
    const passcode = String(req.body?.passcode ?? '').trim();
    if (!isPasscodeValid(passcode)) {
      res.status(401).json({ error: 'Passcode salah.' });
      return;
    }
    const token = issueSignedSessionToken();
    emitSessionCookie(req, res, token);
    res.json({ sessionToken: token, status: buildPublicStatus(true) });
  });

  app.post('/api/binance-futures/auth/logout', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.post('/api/binance-futures/config', (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    if (!requireAuthAndOrigin(req, res)) return;
    const body = (req.body || {}) as Partial<BinanceFuturesConfig>;
    if (body.env === 'live' && !isLiveTradingAllowedByServer()) {
      res.status(403).json({
        error: 'Mode LIVE dikunci oleh server. Set BINANCE_ALLOW_LIVE=true di .env server terlebih dahulu.',
      });
      return;
    }
    executor.updateConfig(body);
    res.json(buildPublicStatus(true));
  });

  app.post('/api/binance-futures/scan', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    if (!requireAuthAndOrigin(req, res)) return;
    const result = await executor.runCycle('manual');
    res.json({ ...result, status: buildPublicStatus(true) });
  });

  app.post('/api/binance-futures/emergency-close', async (req: Request, res: Response) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    if (!requireAuthAndOrigin(req, res)) return;
    try {
      const message = await executor.emergencyClose();
      res.json({ ok: true, message, status: buildPublicStatus(true) });
    } catch (err: any) {
      res.status(500).json({
        ok: false,
        error: err instanceof Error ? err.message : 'Gagal menjalankan emergency close.',
      });
    }
  });
}
