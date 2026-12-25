/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Dedicated control & monitoring panel for the standalone Binance USDⓈ-M Perpetual
 * Futures Executor (BTCUSDT only, Phase 1). Zero API key input fields in browser;
 * all exchange credentials live strictly in server-side `.env`.
 */

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Lock,
  Pause,
  Play,
  RefreshCw,
  ShieldAlert,
  Terminal,
  XCircle,
} from 'lucide-react';
import {
  emergencyCloseBinanceFutures,
  fetchBinanceFuturesStatus,
  logoutBinanceFuturesSession,
  setupBinanceFuturesPasscode,
  triggerBinanceFuturesScan,
  updateBinanceFuturesConfig,
  verifyBinanceFuturesPasscode,
  type BinanceExecMode,
  type BinanceFuturesConfig,
  type BinanceFuturesStatusPayload,
  type BinanceSizingMode,
  type BinanceTargetMode,
} from '../../utils/binanceFuturesClient';

export interface BinanceFuturesPanelProps {
  isEn?: boolean;
  onClose?: () => void;
}

const MAX_HOLD_OPTIONS = [0, 12, 18, 24, 36, 48] as const;

function fmtTime(ms: number | null): string {
  if (!ms) return '—';
  try {
    return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  } catch {
    return '—';
  }
}

export const BinanceFuturesPanel: React.FC<BinanceFuturesPanelProps> = ({ isEn = false }) => {
  const [status, setStatus] = useState<BinanceFuturesStatusPayload | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [sessionToken, setSessionToken] = useState<string>('');
  const [passcodeInput, setPasscodeInput] = useState<string>('');
  const [confirmClose, setConfirmClose] = useState<boolean>(false);

  const loadStatus = useCallback(
    async (tok?: string) => {
      try {
        const res = await fetchBinanceFuturesStatus(tok ?? sessionToken);
        setStatus(res);
        setError(null);
      } catch (err: any) {
        setError(err instanceof Error ? err.message : 'Gagal memuat status Binance Futures.');
      } finally {
        setLoading(false);
      }
    },
    [sessionToken]
  );

  useEffect(() => {
    void loadStatus();
    const t = setInterval(() => {
      void loadStatus();
    }, 15_000);
    return () => clearInterval(t);
  }, [loadStatus]);

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = passcodeInput.trim();
    if (!clean) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res =
        status?.authMode === 'needs_setup'
          ? await setupBinanceFuturesPasscode(clean)
          : await verifyBinanceFuturesPasscode(clean);
      setSessionToken(res.sessionToken);
      setStatus(res.status);
      setPasscodeInput('');
      setNotice(
        status?.authMode === 'needs_setup'
          ? isEn
            ? 'Passcode created & panel unlocked.'
            : 'Passcode dibuat & panel terbuka.'
          : isEn
            ? 'Panel unlocked.'
            : 'Panel terbuka.'
      );
    } catch (err: any) {
      setError(err instanceof Error ? err.message : 'Gagal memverifikasi passcode.');
    } finally {
      setBusy(false);
    }
  };

  const handleLock = async () => {
    await logoutBinanceFuturesSession();
    setSessionToken('');
    await loadStatus('');
  };

  const patchConfig = async (patch: Partial<BinanceFuturesConfig>) => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const updated = await updateBinanceFuturesConfig(patch, sessionToken);
      setStatus(updated);
    } catch (err: any) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan konfigurasi.');
    } finally {
      setBusy(false);
    }
  };

  const handleScanNow = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await triggerBinanceFuturesScan(sessionToken);
      setStatus(res.status);
      if (res.error) setError(res.error);
      else setNotice(res.summary);
    } catch (err: any) {
      setError(err instanceof Error ? err.message : 'Gagal menjalankan scan.');
    } finally {
      setBusy(false);
    }
  };

  const handleEmergencyClose = async () => {
    setBusy(true);
    setError(null);
    setNotice(null);
    setConfirmClose(false);
    try {
      const res = await emergencyCloseBinanceFutures(sessionToken);
      setStatus(res.status);
      setNotice(res.message);
    } catch (err: any) {
      setError(err instanceof Error ? err.message : 'Gagal menutup posisi.');
    } finally {
      setBusy(false);
    }
  };

  if (loading && !status) {
    return (
      <div className="p-4 text-xs text-slate-400">
        {isEn ? 'Loading Binance Futures status...' : 'Memuat status Binance Futures...'}
      </div>
    );
  }

  const cfg = status?.config;
  const creds = status?.credentials;
  const acct = status?.lastAccount;
  const active = status?.activeTrade;

  return (
    <div className="flex flex-col gap-3 p-3 text-xs text-slate-200 max-h-[72vh] overflow-y-auto">
      {/* Header status strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border border-slate-700/70 bg-slate-900/80 px-2.5 py-2 rounded-md">
        <div className="flex items-center gap-2">
          <span className="font-semibold tracking-tight text-slate-100">BTCUSDT · M30</span>
          <span
            className={`px-1.5 py-0.5 text-[10px] font-semibold uppercase border rounded-sm ${
              cfg?.env === 'live'
                ? 'border-rose-500/60 bg-rose-500/15 text-rose-300'
                : 'border-sky-500/50 bg-sky-500/15 text-sky-300'
            }`}
          >
            {cfg?.env === 'live' ? 'LIVE' : 'DEMO'}
          </span>
          {cfg?.dryRun && (
            <span className="px-1.5 py-0.5 text-[10px] font-semibold uppercase border border-amber-500/50 bg-amber-500/15 text-amber-300 rounded-sm">
              DRY-RUN
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`text-[10px] font-medium ${
              creds?.ready ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            {creds?.ready
              ? isEn
                ? 'Server API Ready'
                : 'API Server Siap'
              : isEn
                ? 'API Missing in .env'
                : 'API Belum di .env'}
          </span>
          {status?.authenticated && (
            <button
              type="button"
              onClick={() => void handleLock()}
              className="px-1.5 py-0.5 text-[10px] border border-slate-600 hover:bg-slate-800 rounded-sm text-slate-300"
            >
              {isEn ? 'Lock' : 'Kunci'}
            </button>
          )}
        </div>
      </div>

      {/* Feedback messages */}
      {error && (
        <div className="flex items-start gap-2 border border-rose-500/50 bg-rose-500/10 px-2.5 py-2 text-[11px] text-rose-200 rounded-md">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-rose-400" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-1.5 text-[11px] text-emerald-200 rounded-md">
          {notice}
        </div>
      )}

      {/* Missing .env instructions */}
      {!creds?.ready && (
        <div className="border border-amber-500/40 bg-amber-500/10 px-2.5 py-2 text-[11px] text-amber-200 rounded-md space-y-1">
          <p className="font-semibold">
            {isEn ? 'Demo API keys stay strictly on the server:' : 'API Key Demo hanya disimpan di server (.env):'}
          </p>
          <p className="text-amber-100/90 leading-relaxed">
            {isEn
              ? 'Create a key at demo.binance.com and add BINANCE_API_KEY and BINANCE_API_SECRET to your server .env (DRY-RUN works even without keys).'
              : 'Buat key di demo.binance.com lalu isi BINANCE_API_KEY dan BINANCE_API_SECRET di file .env server. Mode DRY-RUN tetap bisa dites tanpa API key.'}
          </p>
        </div>
      )}

      {/* Auth gate */}
      {!status?.authenticated ? (
        <form
          onSubmit={(e) => void handleAuthSubmit(e)}
          className="border border-slate-700/80 bg-slate-900/70 p-3 rounded-md space-y-2.5"
        >
          <div className="flex items-center gap-1.5 text-slate-200 font-semibold">
            <Lock className="w-3.5 h-3.5 text-sky-400" />
            <span>
              {status?.authMode === 'needs_setup'
                ? isEn
                  ? 'First-Run Setup: Create Panel Passcode'
                  : 'Setup Awal: Buat Passcode Panel Binance'
                : isEn
                  ? 'Unlock Binance Executor Panel'
                  : 'Buka Kunci Panel Binance'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400">
            {status?.authMode === 'needs_setup'
              ? isEn
                ? 'Choose a passcode (min 6 chars) to protect bot controls. Stored hashed on the server.'
                : 'Buat passcode (minimal 6 karakter) untuk mengunci kontrol bot. Disimpan ter-hash di server.'
              : isEn
                ? 'Enter your Binance panel passcode (or BINANCE_BRIDGE_TOKEN from server .env).'
                : 'Masukkan passcode panel Binance (atau BINANCE_BRIDGE_TOKEN dari .env server).'}
          </p>
          <div className="flex gap-2">
            <input
              type="password"
              value={passcodeInput}
              onChange={(e) => setPasscodeInput(e.target.value)}
              placeholder={isEn ? 'Passcode...' : 'Passcode...'}
              className="flex-1 bg-slate-950 border border-slate-700 px-2.5 py-1.5 text-xs text-slate-100 rounded-sm focus:outline-none focus:border-sky-500"
            />
            <button
              type="submit"
              disabled={busy || passcodeInput.trim().length < (status?.authMode === 'needs_setup' ? 6 : 1)}
              className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white font-semibold rounded-sm"
            >
              {status?.authMode === 'needs_setup' ? (isEn ? 'Set' : 'Simpan') : isEn ? 'Unlock' : 'Buka'}
            </button>
          </div>
        </form>
      ) : (
        cfg && (
          <>
            {/* Quick action buttons */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
              <button
                type="button"
                disabled={busy}
                onClick={() => void patchConfig({ enabled: !cfg.enabled, paused: false })}
                className={`flex items-center justify-center gap-1.5 px-2 py-1.5 font-semibold border rounded-sm ${
                  cfg.enabled && !cfg.paused
                    ? 'border-emerald-500/60 bg-emerald-500/20 text-emerald-200'
                    : 'border-slate-600 bg-slate-800 hover:bg-slate-700 text-slate-200'
                }`}
              >
                <Play className="w-3 h-3" />
                <span>{cfg.enabled ? (isEn ? 'Bot ON' : 'Bot ON') : isEn ? 'Start Bot' : 'Aktifkan'}</span>
              </button>

              <button
                type="button"
                disabled={busy || !cfg.enabled}
                onClick={() => void patchConfig({ paused: !cfg.paused })}
                className={`flex items-center justify-center gap-1.5 px-2 py-1.5 font-semibold border rounded-sm disabled:opacity-40 ${
                  cfg.paused
                    ? 'border-amber-500/60 bg-amber-500/20 text-amber-200'
                    : 'border-slate-600 bg-slate-800 hover:bg-slate-700 text-slate-200'
                }`}
              >
                <Pause className="w-3 h-3" />
                <span>{cfg.paused ? (isEn ? 'Paused' : 'Dijeda') : isEn ? 'Pause' : 'Jeda'}</span>
              </button>

              <button
                type="button"
                disabled={busy}
                onClick={() => void handleScanNow()}
                className="flex items-center justify-center gap-1.5 px-2 py-1.5 font-semibold border border-sky-500/50 bg-sky-500/15 hover:bg-sky-500/25 text-sky-200 rounded-sm"
              >
                <RefreshCw className={`w-3 h-3 ${busy ? 'animate-spin' : ''}`} />
                <span>{isEn ? 'Scan Now' : 'Scan'}</span>
              </button>

              {!confirmClose ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setConfirmClose(true)}
                  className="flex items-center justify-center gap-1.5 px-2 py-1.5 font-semibold border border-rose-500/50 bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 rounded-sm"
                >
                  <XCircle className="w-3 h-3" />
                  <span>{isEn ? 'Close All' : 'Tutup Semua'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleEmergencyClose()}
                  className="flex items-center justify-center gap-1.5 px-2 py-1.5 font-semibold border border-rose-400 bg-rose-600 hover:bg-rose-500 text-white rounded-sm"
                >
                  <ShieldAlert className="w-3 h-3" />
                  <span>{isEn ? 'Confirm Close' : 'Konfirmasi!'}</span>
                </button>
              )}
            </div>

            {/* Settings grid */}
            <div className="border border-slate-700/80 bg-slate-900/70 p-2.5 rounded-md space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <label className="text-slate-300 font-medium">
                  {isEn ? 'Simulation Mode (DRY-RUN)' : 'Mode Simulasi (DRY-RUN)'}
                </label>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void patchConfig({ dryRun: !cfg.dryRun })}
                  className={`px-2 py-1 text-[10px] font-semibold border rounded-sm ${
                    cfg.dryRun
                      ? 'border-amber-500/60 bg-amber-500/20 text-amber-200'
                      : 'border-sky-500/60 bg-sky-500/20 text-sky-200'
                  }`}
                >
                  {cfg.dryRun
                    ? isEn
                      ? 'DRY-RUN (Log Only)'
                      : 'DRY-RUN (Log Saja)'
                    : isEn
                      ? 'SEND DEMO ORDER'
                      : 'KIRIM ORDER DEMO'}
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <div>
                  <div className="text-[10px] text-slate-400 mb-1">Order Mode</div>
                  <select
                    disabled={busy}
                    value={cfg.executionMode}
                    onChange={(e) => void patchConfig({ executionMode: e.target.value as BinanceExecMode })}
                    className="w-full bg-slate-950 border border-slate-700 px-2 py-1 text-[11px] rounded-sm"
                  >
                    <option value="LIMIT_MAKER">LIMIT_MAKER (GTX)</option>
                    <option value="MARKET_TAKER">MARKET_TAKER</option>
                  </select>
                </div>

                <div>
                  <div className="text-[10px] text-slate-400 mb-1">Target R:R</div>
                  <select
                    disabled={busy}
                    value={cfg.targetMode}
                    onChange={(e) => void patchConfig({ targetMode: e.target.value as BinanceTargetMode })}
                    className="w-full bg-slate-950 border border-slate-700 px-2 py-1 text-[11px] rounded-sm"
                  >
                    <option value="TP1">TP1 (1.5R)</option>
                    <option value="TP2">TP2 (2.0R)</option>
                    <option value="TP_MAX">TP3 (2.5R)</option>
                  </select>
                </div>

                <div>
                  <div className="text-[10px] text-slate-400 mb-1">Sizing</div>
                  <select
                    disabled={busy}
                    value={cfg.sizingMode}
                    onChange={(e) => void patchConfig({ sizingMode: e.target.value as BinanceSizingMode })}
                    className="w-full bg-slate-950 border border-slate-700 px-2 py-1 text-[11px] rounded-sm"
                  >
                    <option value="MARGIN_LEVERAGE">Margin × Lev</option>
                    <option value="RISK_PERCENT">Risk % / SL</option>
                  </select>
                </div>

                <div>
                  <div className="text-[10px] text-slate-400 mb-1">
                    {cfg.sizingMode === 'MARGIN_LEVERAGE' ? 'Margin Open %' : 'Risk % per SL'}
                  </div>
                  <input
                    type="number"
                    disabled={busy}
                    step={cfg.sizingMode === 'MARGIN_LEVERAGE' ? 1 : 0.25}
                    min={cfg.sizingMode === 'MARGIN_LEVERAGE' ? 1 : 0.25}
                    max={cfg.sizingMode === 'MARGIN_LEVERAGE' ? 100 : 10}
                    value={cfg.sizingMode === 'MARGIN_LEVERAGE' ? cfg.marginOpenPct : cfg.riskPercent}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isFinite(val)) return;
                      void patchConfig(
                        cfg.sizingMode === 'MARGIN_LEVERAGE'
                          ? { marginOpenPct: val }
                          : { riskPercent: val }
                      );
                    }}
                    className="w-full bg-slate-950 border border-slate-700 px-2 py-1 text-[11px] rounded-sm"
                  />
                </div>

                <div>
                  <div className="text-[10px] text-slate-400 mb-1">Leverage (Isolated)</div>
                  <input
                    type="number"
                    disabled={busy}
                    min={1}
                    max={50}
                    value={cfg.leverage}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (Number.isFinite(val)) void patchConfig({ leverage: val });
                    }}
                    className="w-full bg-slate-950 border border-slate-700 px-2 py-1 text-[11px] rounded-sm"
                  />
                </div>

                <div>
                  <div className="text-[10px] text-slate-400 mb-1">Time-Stop</div>
                  <select
                    disabled={busy}
                    value={cfg.maxHoldHours}
                    onChange={(e) => void patchConfig({ maxHoldHours: Number(e.target.value) })}
                    className="w-full bg-slate-950 border border-slate-700 px-2 py-1 text-[11px] rounded-sm"
                  >
                    {MAX_HOLD_OPTIONS.map((h) => (
                      <option key={h} value={h}>
                        {h === 0 ? 'Off' : `${h}h`}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 text-[11px] border-t border-slate-800">
                <label className="flex items-center gap-1.5 cursor-pointer text-slate-300">
                  <input
                    type="checkbox"
                    disabled={busy}
                    checked={cfg.autoBreakeven}
                    onChange={(e) => void patchConfig({ autoBreakeven: e.target.checked })}
                  />
                  <span>Auto-BE (+1.0R)</span>
                </label>
                <span className="text-[10px] text-slate-500">
                  {creds?.allowLive
                    ? 'LIVE unlocked by server'
                    : isEn
                      ? 'LIVE locked by server'
                      : 'LIVE dikunci server'}
                </span>
              </div>
            </div>

            {/* Account & Active Trade Summary */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="border border-slate-700/80 bg-slate-900/60 p-2.5 rounded-md space-y-1">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  {isEn ? 'Demo Account' : 'Akun Binance'}
                </div>
                {acct ? (
                  <div className="space-y-0.5 text-[11px]">
                    <div>
                      Saldo USDT: <span className="font-semibold text-slate-100">${acct.availableUsdt?.toFixed(2) ?? '—'}</span>
                    </div>
                    <div>
                      Posisi: <span className="font-semibold text-slate-100">{acct.positionAmt} BTC</span>
                    </div>
                    <div>
                      uPnL:{' '}
                      <span className={acct.unrealizedPnlUsdt >= 0 ? 'text-emerald-400 font-semibold' : 'text-rose-400 font-semibold'}>
                        {acct.unrealizedPnlUsdt >= 0 ? '+' : ''}${acct.unrealizedPnlUsdt.toFixed(2)}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-400">
                    {status.lastError ? (
                      <span className="text-rose-300">{status.lastError}</span>
                    ) : creds?.ready ? (
                      isEn
                        ? 'Click Scan to sync Demo account balance.'
                        : 'Klik Scan untuk sinkron saldo akun Demo.'
                    ) : isEn ? (
                      'Connect Demo API in .env to view live balance.'
                    ) : (
                      'Isi API Demo di .env untuk melihat saldo live.'
                    )}
                  </div>
                )}
              </div>

              <div className="border border-slate-700/80 bg-slate-900/60 p-2.5 rounded-md space-y-1">
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  {isEn ? 'Active Order / Trade' : 'Posisi / Order Aktif'}
                </div>
                {active ? (
                  <div className="space-y-0.5 text-[11px]">
                    <div className="font-semibold text-slate-100">
                      {active.direction} · {active.status} {active.dryRun ? '(DRY)' : ''}
                    </div>
                    <div>
                      Entry: {active.entryPrice} | SL: {active.stopLoss} | TP: {active.takeProfit}
                    </div>
                    <div className="text-slate-400">
                      {active.qty} BTC · ${active.notionalUsdt} ({active.leverage}x)
                    </div>
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-400">
                    {isEn ? 'No active BTCUSDT trade.' : 'Tidak ada posisi BTCUSDT aktif.'}
                  </div>
                )}
              </div>
            </div>

            {/* Latest scan line */}
            <div className="text-[11px] text-slate-400 border border-slate-800 bg-slate-950/60 px-2.5 py-1.5 rounded-sm">
              <span className="text-slate-500 mr-1.5">[{fmtTime(status.lastScanAtMs)}]</span>
              <span>{status.lastSignalSummary || (isEn ? 'Waiting for first scan.' : 'Menunggu scan pertama.')}</span>
            </div>

            {/* Logs */}
            <div className="border border-slate-800 bg-slate-950/70 rounded-md p-2 space-y-1">
              <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-400 pb-1 border-b border-slate-800">
                <Terminal className="w-3 h-3" />
                <span>{isEn ? 'Execution Log' : 'Log Eksekusi'}</span>
              </div>
              <div className="max-h-40 overflow-y-auto space-y-1 pr-1">
                {status.logs.length === 0 ? (
                  <div className="text-[11px] text-slate-500 py-1">
                    {isEn ? 'No logs yet.' : 'Belum ada log.'}
                  </div>
                ) : (
                  status.logs.map((entry) => (
                    <div key={entry.id} className="text-[10.5px] leading-snug border-b border-slate-900 pb-1">
                      <span className="text-slate-500 mr-1">{fmtTime(entry.timeMs)}</span>
                      <span
                        className={`mr-1.5 font-semibold ${
                          entry.level === 'ERROR'
                            ? 'text-rose-400'
                            : entry.level === 'WARN'
                              ? 'text-amber-400'
                              : entry.level === 'ACTION'
                                ? 'text-emerald-400'
                                : entry.level === 'DRY_RUN'
                                  ? 'text-sky-400'
                                  : 'text-slate-400'
                        }`}
                      >
                        [{entry.level}]
                      </span>
                      <span className="text-slate-200">{entry.message}</span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
};
