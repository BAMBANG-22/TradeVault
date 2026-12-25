/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Standalone Settings & Signal Manager popover for the `TradeVault Crypto VWAP-Fib`
 * native indicator inside Vela Chart — designed specifically for Binance USDⓈ-M Futures
 * (native USDT capital, Risk %, Leverage, Notional, Coin Qty, Maker/Taker Fee RT, SL %).
 * Completely isolated from Gold/Forex MT5 indicators.
 */

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Eye,
  MousePointerClick,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import type {
  VelaPositionTargetMode,
  VelaReplayWrMode,
} from '../../utils/velaSmcSnrIndicator';
import {
  CRYPTO_DEFAULT_FEE_RT_PCT,
  CRYPTO_MAX_HOLD_OPTIONS,
  computeCryptoExchangeSizing,
  formatCoinQty,
  formatCryptoCoinSymbol,
  formatUsdt,
  isCryptoAssetTicker,
  simulateCryptoFuturesWallet,
  type CryptoOrderExecutionMode,
  type CryptoSizingMode,
  type CryptoWalletMode,
  type VelaCryptoSignal,
  type VelaCryptoVwapFibSettings,
  type VelaCryptoVwapFibSnapshot,
} from '../../utils/velaCryptoVwapFibIndicator';

export interface VelaCryptoVwapFibSettingsPopoverProps {
  settings: VelaCryptoVwapFibSettings;
  snapshot: VelaCryptoVwapFibSnapshot | null;
  activeTicker?: string;
  isEn: boolean;
  onChange: (next: VelaCryptoVwapFibSettings) => void;
  onReset: () => void;
  onDismissSignal: (signalId: string) => void;
  onRestoreSignal: (signalId: string) => void;
  onRestoreAllSignals: () => void;
  onConvertToDrawing: (signal: VelaCryptoSignal) => void;
  onClose: () => void;
}

const CRYPTO_VWAP_PRESETS = ['#F59E0B', '#F97316', '#EAB308', '#94A3B8'];
const CRYPTO_FIB_PRESETS = ['#38BDF8', '#0EA5E9', '#818CF8', '#64748B'];
const CRYPTO_TP_PRESETS = ['#0EA5E9', '#00A878', '#1769E8', '#334155'];
const CRYPTO_SL_PRESETS = ['#6B7280', '#475569', '#E11D48', '#1E293B'];

const FIB_ZONE_PRESETS: Array<{ id: string; fibMin: number; fibMax: number }> = [
  { id: 'gp', fibMin: 0.5, fibMax: 0.786 },
  { id: 'tight', fibMin: 0.5, fibMax: 0.705 },
  { id: 'deep', fibMin: 0.618, fibMax: 0.786 },
  { id: 'shallow', fibMin: 0.382, fibMax: 0.618 },
];

const CAPITAL_PRESETS = [50, 100, 500, 1000];
const MARGIN_OPEN_PRESETS = [5, 10, 20, 25];
const RISK_PRESETS = [0.5, 1.0, 2.0];
const LEV_PRESETS = [2, 5, 10, 20, 50];

function clampNumber(val: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

export const VelaCryptoVwapFibSettingsPopover: React.FC<VelaCryptoVwapFibSettingsPopoverProps> = ({
  settings,
  snapshot,
  activeTicker,
  isEn,
  onChange,
  onReset,
  onDismissSignal,
  onRestoreSignal,
  onRestoreAllSignals,
  onConvertToDrawing,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<'settings' | 'signals'>('settings');
  const [convertedId, setConvertedId] = useState<string | null>(null);
  const tr = (idText: string, enText: string) => (isEn ? enText : idText);

  const displayTicker = snapshot?.ticker || activeTicker || 'BTCUSDT';
  const coinSymbol = formatCryptoCoinSymbol(displayTicker);
  const supportedTicker = snapshot?.isSupportedTicker ?? isCryptoAssetTicker(displayTicker);
  const activeTfLabel = snapshot?.timeframe === '15' ? 'M15' : 'M30';

  const [capitalDraft, setCapitalDraft] = useState<string>(() =>
    String(Math.round(settings.accountCapitalUsdt))
  );
  const [marginDraft, setMarginDraft] = useState<string>(() =>
    settings.marginOpenPct.toFixed(1).replace(/\.0$/, '')
  );
  const [riskDraft, setRiskDraft] = useState<string>(() => settings.riskPercent.toFixed(2).replace(/\.?0+$/, ''));
  const [feeDraft, setFeeDraft] = useState<string>(() => settings.feePctRoundTrip.toFixed(2));

  useEffect(() => {
    const parsed = Number(capitalDraft.replace(/[,$\s]/g, ''));
    if (!Number.isFinite(parsed) || Math.abs(parsed - settings.accountCapitalUsdt) >= 1) {
      setCapitalDraft(String(Math.round(settings.accountCapitalUsdt)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.accountCapitalUsdt]);

  useEffect(() => {
    const parsed = Number(marginDraft.replace(',', '.'));
    if (!Number.isFinite(parsed) || Math.abs(parsed - settings.marginOpenPct) >= 0.1) {
      setMarginDraft(settings.marginOpenPct.toFixed(1).replace(/\.0$/, ''));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.marginOpenPct]);

  useEffect(() => {
    const parsed = Number(riskDraft.replace(',', '.'));
    if (!Number.isFinite(parsed) || Math.abs(parsed - settings.riskPercent) >= 0.01) {
      setRiskDraft(settings.riskPercent.toFixed(2).replace(/\.?0+$/, ''));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.riskPercent]);

  useEffect(() => {
    const parsed = Number(feeDraft.replace(',', '.'));
    if (!Number.isFinite(parsed) || Math.abs(parsed - settings.feePctRoundTrip) >= 0.005) {
      setFeeDraft(settings.feePctRoundTrip.toFixed(2));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.feePctRoundTrip]);

  const previewMetrics = snapshot
    ? snapshot.dismissedCount > 0
      ? snapshot.filteredMetrics
      : snapshot.metrics
    : null;

  const walletSim = snapshot
    ? simulateCryptoFuturesWallet({
        signals: snapshot.signals,
        settings,
        isReplay: snapshot.isReplay,
        replayAnchorTimeMs: snapshot.replayAnchorTimeMs,
        includeDismissed: snapshot.dismissedCount === 0,
      })
    : null;

  const sampleEntry =
    snapshot?.lastPrice && snapshot.lastPrice > 0
      ? snapshot.lastPrice
      : coinSymbol === 'BTC'
        ? 90000
        : coinSymbol === 'ETH'
          ? 3000
          : 150;
  const sampleSlPct =
    previewMetrics && previewMetrics.avgSlPct > 0 ? previewMetrics.avgSlPct : 1.2;
  const exampleSizing = computeCryptoExchangeSizing({
    entry: sampleEntry,
    slPct: sampleSlPct,
    accountCapitalUsdt: settings.accountCapitalUsdt,
    riskPercent: settings.riskPercent,
    feePctRoundTrip: settings.feePctRoundTrip,
    maxLeverage: settings.maxLeverage,
    sizingMode: settings.sizingMode,
    marginOpenPct: settings.marginOpenPct,
  });

  const signals = snapshot?.signals ?? [];
  const dismissedCount = snapshot?.dismissedCount ?? 0;

  const update = (patch: Partial<VelaCryptoVwapFibSettings>) => {
    onChange({ ...settings, ...patch });
  };

  const handleOrderModeChange = (mode: CryptoOrderExecutionMode) => {
    update({
      executionMode: mode,
      feePctRoundTrip: CRYPTO_DEFAULT_FEE_RT_PCT[mode],
    });
  };

  const commitCapitalDraft = (raw: string) => {
    const parsed = Number(raw.replace(/[,$\s]/g, ''));
    const next = Math.round(clampNumber(parsed, 10, 1_000_000, settings.accountCapitalUsdt));
    setCapitalDraft(String(next));
    if (next !== settings.accountCapitalUsdt) update({ accountCapitalUsdt: next });
  };

  const commitMarginDraft = (raw: string) => {
    const parsed = Number(raw.replace(',', '.'));
    const next = Number(clampNumber(parsed, 1, 100, settings.marginOpenPct).toFixed(1));
    setMarginDraft(next.toFixed(1).replace(/\.0$/, ''));
    if (next !== settings.marginOpenPct) update({ marginOpenPct: next });
  };

  const commitRiskDraft = (raw: string) => {
    const parsed = Number(raw.replace(',', '.'));
    const next = Number(clampNumber(parsed, 0.25, 10, settings.riskPercent).toFixed(2));
    setRiskDraft(next.toFixed(2).replace(/\.?0+$/, ''));
    if (next !== settings.riskPercent) update({ riskPercent: next });
  };

  const commitFeeDraft = (raw: string) => {
    const parsed = Number(raw.replace(',', '.'));
    const next = Number(clampNumber(parsed, 0, 0.4, settings.feePctRoundTrip).toFixed(3));
    setFeeDraft(next.toFixed(2));
    if (next !== settings.feePctRoundTrip) update({ feePctRoundTrip: next });
  };

  const formatStatusText = (sig: VelaCryptoSignal) => {
    const simTrade = walletSim?.perSignalPnl.get(sig.id);
    const netRVal = sig.rMultiple;
    const netRStr =
      netRVal !== null
        ? `${netRVal > 0 ? `+${netRVal.toFixed(2)}` : netRVal.toFixed(2)}R`
        : '';
    const usdtVal = simTrade && !simTrade.skippedAfterBlown ? simTrade.netPnlUsdt : null;
    const usdtPart =
      settings.showNetUsdt && usdtVal !== null
        ? ` · ${formatUsdt(usdtVal)}`
        : '';
    if (simTrade?.skippedAfterBlown) {
      return { text: 'SKIP (REKT)', cls: 'text-[#64748B]' };
    }
    if (simTrade?.isLiquidated) {
      return { text: `LIQ${usdtPart}`, cls: 'text-[#E11D48] dark:text-[#E05260]' };
    }
    if (sig.isTimeExit) {
      return {
        text: `TO ${netRStr}${usdtPart}`,
        cls:
          (netRVal ?? 0) > 0
            ? 'text-[#059669] dark:text-[#00A878]'
            : (netRVal ?? 0) < 0
              ? 'text-[#E11D48] dark:text-[#E05260]'
              : 'text-[#D97706] dark:text-[#F59E0B]',
      };
    }
    if (sig.status === 'WIN') {
      return { text: `WIN ${netRStr}${usdtPart}`, cls: 'text-[#059669] dark:text-[#00A878]' };
    }
    if (sig.status === 'LOSS') {
      return { text: `SL ${netRStr}${usdtPart}`, cls: 'text-[#E11D48] dark:text-[#E05260]' };
    }
    if (sig.status === 'BREAKEVEN') {
      return { text: `BE ${netRStr}${usdtPart}`, cls: 'text-[#D97706] dark:text-[#F59E0B]' };
    }
    if (sig.status === 'RUNNING') {
      return { text: 'RUNNING', cls: 'text-[#0F172A] dark:text-[#F2F4F7]' };
    }
    return { text: 'PENDING LIMIT', cls: 'text-[#526071] dark:text-[#929BA9]' };
  };

  return (
    <div
      data-testid="vela-crypto-vwap-fib-settings-popover"
      role="dialog"
      aria-label={tr('Pengaturan Indikator Crypto Binance', 'Crypto Binance Settings')}
      className="absolute top-2 right-2 z-30 w-[calc(100%-1rem)] max-w-[356px] max-h-[calc(100%-1rem)] flex flex-col rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_12px_32px_-8px_rgba(15,23,42,0.14)] dark:shadow-[0_16px_40px_-8px_rgba(0,0,0,0.75)] text-[#0F172A] dark:text-[#F2F4F7] text-xs select-none overflow-hidden animate-in fade-in duration-150"
    >
      {/* Header */}
      <div className="shrink-0 flex items-center justify-between px-4 py-2.5 border-b border-[#E4E4E7] dark:border-[#20252D]">
        <div className="flex items-center gap-2 min-w-0">
          <SlidersHorizontal className="h-3.5 w-3.5 stroke-[1.75] text-[#F59E0B] shrink-0" />
          <h4 className="text-[13px] font-semibold tracking-tight truncate">
            {tr('Crypto VWAP-Fib', 'Crypto VWAP-Fib')}{' '}
            <span className="font-mono-numbers text-[10.5px] font-normal text-[#526071] dark:text-[#929BA9]">
              · Binance {activeTfLabel}
            </span>
          </h4>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={tr('Tutup pengaturan', 'Close settings')}
          className="inline-flex items-center justify-center h-7 w-7 rounded-lg text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] cursor-pointer shrink-0"
        >
          <X className="h-3.5 w-3.5 stroke-[1.75]" />
        </button>
      </div>

      {/* Tabs */}
      <div className="shrink-0 px-3 pt-2.5 pb-2 border-b border-[#E4E4E7] dark:border-[#20252D]">
        <div className="grid grid-cols-2 p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D]">
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`h-7 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
              activeTab === 'settings'
                ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none'
                : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
            }`}
          >
            {tr('Pengaturan', 'Settings')}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('signals')}
            className={`h-7 rounded-md text-[11px] font-medium transition-colors cursor-pointer flex items-center justify-center gap-1 font-mono-numbers tabular-nums ${
              activeTab === 'signals'
                ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none'
                : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
            }`}
          >
            <span>{tr('Kelola Sinyal', 'Signals')}</span>
            <span className="opacity-70">({signals.length})</span>
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5">
        {activeTab === 'settings' ? (
          <>
            {!supportedTicker && (
              <div className="rounded-lg border border-[#F59E0B]/40 bg-[#F59E0B]/10 px-2.5 py-2 text-[10.5px] text-[#92400E] dark:text-[#FCD34D]">
                {tr(
                  `${displayTicker} adalah aset non-crypto. Indikator Binance Crypto otomatis siaga (tidak mengganggu Gold/FX MT5).`,
                  `${displayTicker} is non-crypto. Binance Crypto engine stays dormant so Gold/FX MT5 remains untouched.`
                )}
              </div>
            )}

            {/* Philosophy & Execution Summary */}
            <div className="rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11] px-2.5 py-2 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-[#0F172A] dark:text-[#F2F4F7]">
                  Binance USDⓈ-M · {activeTfLabel} / HTF 4H
                </span>
                <span className="text-[9.5px] font-mono-numbers px-1.5 py-0.5 rounded bg-[#F59E0B]/15 text-[#B45309] dark:text-[#FCD34D] font-semibold">
                  {tr('Non-MT5', 'Non-MT5')}
                </span>
              </div>
              <p className="text-[10px] text-[#64748B] dark:text-[#929BA9] leading-snug">
                {tr(
                  'Eksekusi native exchange (USDT, Qty koin, SL %, fee Maker/Taker). Tren 4H EMA20/50 + Daily VWAP + Pullback Golden Pocket.',
                  'Native exchange execution (USDT, coin Qty, SL %, Maker/Taker fees). 4H EMA20/50 + Daily VWAP + Golden Pocket pullback.'
                )}
              </p>
            </div>

            {/* Order Mode & Fee RT */}
            <div className="space-y-2">
              <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9] block">
                {tr('Mode Order & Biaya Exchange (RT)', 'Order Execution & RT Fee')}
              </span>
              <div className="grid grid-cols-2 p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D]">
                {(
                  [
                    {
                      id: 'LIMIT_MAKER',
                      label: tr('Limit Maker (0.04%)', 'Limit Maker (0.04%)'),
                    },
                    {
                      id: 'MARKET_TAKER',
                      label: tr('Market Taker (0.10%)', 'Market Taker (0.10%)'),
                    },
                  ] as Array<{ id: CryptoOrderExecutionMode; label: string }>
                ).map((mode) => {
                  const active = settings.executionMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => handleOrderModeChange(mode.id)}
                      className={`h-7 px-1.5 rounded-md text-[10px] font-medium font-mono-numbers transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none'
                          : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                      }`}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <span className="text-[10px] text-[#526071] dark:text-[#929BA9] block">
                    {tr('Fee Round-Trip (%)', 'Round-Trip Fee (%)')}
                  </span>
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={feeDraft}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (!/^[0-9.,]*$/.test(val)) return;
                        setFeeDraft(val);
                        const parsed = Number(val.replace(',', '.'));
                        if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 0.4) {
                          update({ feePctRoundTrip: Number(parsed.toFixed(3)) });
                        }
                      }}
                      onBlur={() => commitFeeDraft(feeDraft)}
                      className="w-full h-7 px-2 rounded-md border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11] font-mono-numbers tabular-nums text-[11px] font-semibold focus:outline-none"
                    />
                    <span className="text-[10px] text-[#64748B]">%</span>
                  </div>
                </div>

                {settings.executionMode === 'LIMIT_MAKER' ? (
                  <div className="space-y-1">
                    <span className="text-[10px] text-[#526071] dark:text-[#929BA9] block">
                      {tr('Batas Retest Limit', 'Limit Expiry')}
                    </span>
                    <div className="flex items-center justify-between gap-1 h-7 px-2 rounded-md border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11] font-mono-numbers text-[11px]">
                      <button
                        type="button"
                        onClick={() =>
                          update({ limitExpiryBars: Math.max(2, settings.limitExpiryBars - 1) })
                        }
                        className="px-1 text-[#526071] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer"
                      >
                        −
                      </button>
                      <span className="font-semibold">
                        {settings.limitExpiryBars} {tr('bar', 'bars')}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          update({ limitExpiryBars: Math.min(12, settings.limitExpiryBars + 1) })
                        }
                        className="px-1 text-[#526071] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-end pb-1 text-[9.5px] leading-snug text-[#64748B] dark:text-[#929BA9]">
                    {tr(
                      'Masuk di open candle berikutnya (termasuk slippage & fee taker).',
                      'Enters on next candle open (includes taker fee).'
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Target Mode */}
            <div className="space-y-1.5 pt-1 border-t border-[#E4E4E7] dark:border-[#20252D]">
              <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9] block">
                {tr('Target R:R & Basis Win Rate', 'Target R:R & WR Basis')}
              </span>
              <div className="grid grid-cols-3 p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D]">
                {(
                  [
                    { id: 'TP1', label: 'TP1 (1:1.5)' },
                    { id: 'TP2', label: 'TP2 (1:2.0)' },
                    { id: 'TP_MAX', label: 'TP3 (1:2.5)' },
                  ] as Array<{ id: VelaPositionTargetMode; label: string }>
                ).map((t) => {
                  const active = settings.defaultTarget === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => update({ defaultTarget: t.id })}
                      className={`h-7 rounded-md text-[10.5px] font-medium font-mono-numbers tabular-nums transition-colors cursor-pointer ${
                        active
                          ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none'
                          : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-[10.5px] text-[#526071] dark:text-[#929BA9]">
                  {tr('Mode WR Bar Replay', 'Bar Replay WR')}
                </span>
                <div className="grid grid-cols-2 p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D]">
                  {(
                    [
                      { id: 'SESSION_RESET', label: tr('Sesi Baru', 'Session') },
                      { id: 'CUMULATIVE', label: tr('Kumulatif', 'Cumulative') },
                    ] as Array<{ id: VelaReplayWrMode; label: string }>
                  ).map((m) => {
                    const active = settings.replayWrMode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => update({ replayWrMode: m.id })}
                        className={`h-6 px-2 rounded-md text-[10px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7]'
                            : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                        }`}
                      >
                        {m.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Max Hold Hard Time-Stop */}
              <div className="space-y-1 pt-1.5">
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="text-[#526071] dark:text-[#929BA9]">
                    {tr('Batas Hold (Time-Stop)', 'Max Hold (Time-Stop)')}
                  </span>
                  <span className="font-mono-numbers text-[9.5px] text-[#059669] dark:text-[#00A878] font-medium">
                    {settings.maxHoldHours === 0
                      ? tr('Tanpa batas', 'Unlimited')
                      : tr(`Maks ${settings.maxHoldHours} jam`, `Max ${settings.maxHoldHours}h`)}
                  </span>
                </div>
                <div className="grid grid-cols-6 gap-1">
                  {CRYPTO_MAX_HOLD_OPTIONS.map((hrs) => {
                    const active = settings.maxHoldHours === hrs;
                    return (
                      <button
                        key={hrs}
                        type="button"
                        onClick={() => update({ maxHoldHours: hrs })}
                        className={`h-6.5 rounded-md border font-mono-numbers tabular-nums text-[9.5px] font-medium cursor-pointer transition-colors ${
                          active
                            ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                            : 'border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11] text-[#526071] dark:text-[#929BA9]'
                        }`}
                      >
                        {hrs === 0 ? 'Off' : `${hrs}h`}
                      </button>
                    );
                  })}
                </div>
                <p className="text-[9.5px] text-[#64748B] dark:text-[#929BA9] leading-snug">
                  {tr(
                    'Otomatis tutup di harga close jika belum TP/SL melewati batas jam (mencegah posisi nyangkut berhari-hari). Rekomendasi 36h.',
                    'Closes at candle close if TP/SL not hit past hold limit. Prevents multi-day zombie trades. 36h optimal.'
                  )}
                </p>
              </div>
            </div>

            {/* Native Binance Futures Open Order Ticket */}
            <div className="space-y-2 pt-1 border-t border-[#E4E4E7] dark:border-[#20252D]">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9]">
                  {tr('Simulasi Open Futures (Binance)', 'Futures Order Sizing (Binance)')}
                </span>
                <label className="inline-flex items-center gap-1.5 text-[10px] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.showNetUsdt}
                    onChange={(e) => update({ showNetUsdt: e.target.checked })}
                    className="h-3.5 w-3.5 rounded accent-[#0F172A] dark:accent-[#F2F4F7] cursor-pointer"
                  />
                  <span>USDT</span>
                </label>
              </div>

              {/* Sizing Mode & Wallet Mode Toggles */}
              <div className="grid grid-cols-2 gap-1.5">
                <div className="grid grid-cols-2 p-0.5 rounded-md bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D] text-[9.5px]">
                  {(
                    [
                      { id: 'MARGIN_LEVERAGE', label: 'Margin×Lev' },
                      { id: 'RISK_PERCENT', label: 'Risk %' },
                    ] as Array<{ id: CryptoSizingMode; label: string }>
                  ).map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => update({ sizingMode: m.id })}
                      className={`h-6 rounded font-medium cursor-pointer transition-colors whitespace-nowrap ${
                        settings.sizingMode === m.id
                          ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7]'
                          : 'text-[#526071] dark:text-[#929BA9]'
                      }`}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <div className="grid grid-cols-2 p-0.5 rounded-md bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D] text-[9.5px]">
                  {(
                    [
                      { id: 'COMPOUND', label: 'Compound' },
                      { id: 'FIXED', label: 'Fixed' },
                    ] as Array<{ id: CryptoWalletMode; label: string }>
                  ).map((w) => (
                    <button
                      key={w.id}
                      type="button"
                      onClick={() => update({ walletMode: w.id })}
                      className={`h-6 rounded font-medium cursor-pointer transition-colors whitespace-nowrap ${
                        settings.walletMode === w.id
                          ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7]'
                          : 'text-[#526071] dark:text-[#929BA9]'
                      }`}
                    >
                      {w.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Capital USDT */}
              <div className="space-y-1">
                <span className="text-[10px] text-[#526071] dark:text-[#929BA9] block">
                  {tr('Modal Wallet (USDT)', 'Wallet Capital (USDT)')}
                </span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    inputMode="numeric"
                    value={capitalDraft}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!/^[0-9]*$/.test(val)) return;
                      setCapitalDraft(val);
                      const parsed = Number(val);
                      if (Number.isFinite(parsed) && parsed >= 10 && parsed <= 1_000_000) {
                        update({ accountCapitalUsdt: Math.round(parsed) });
                      }
                    }}
                    onBlur={() => commitCapitalDraft(capitalDraft)}
                    className="w-20 h-7 px-2 rounded-md border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11] font-mono-numbers tabular-nums text-[11px] font-semibold focus:outline-none"
                  />
                  <div className="flex-1 grid grid-cols-4 gap-1">
                    {CAPITAL_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => update({ accountCapitalUsdt: preset })}
                        className={`h-7 rounded-md border font-mono-numbers tabular-nums text-[10px] cursor-pointer ${
                          Math.abs(settings.accountCapitalUsdt - preset) < 1
                            ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                            : 'border-[#E4E4E7] dark:border-[#20252D] text-[#526071] dark:text-[#929BA9]'
                        }`}
                      >
                        ${preset >= 1000 ? `${preset / 1000}k` : preset}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Margin Open % (MARGIN_LEVERAGE) OR Risk % (RISK_PERCENT) */}
              {settings.sizingMode === 'MARGIN_LEVERAGE' ? (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-[#526071] dark:text-[#929BA9]">
                      {tr('Margin Open per Posisi (%)', 'Margin Open per Trade (%)')}
                    </span>
                    <span className="font-mono-numbers font-semibold text-[#0F172A] dark:text-[#F2F4F7]">
                      {formatUsdt(exampleSizing.marginUsdt, false)} margin
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={marginDraft}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (!/^[0-9.,]*$/.test(val)) return;
                        setMarginDraft(val);
                        const parsed = Number(val.replace(',', '.'));
                        if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 100) {
                          update({ marginOpenPct: Number(parsed.toFixed(1)) });
                        }
                      }}
                      onBlur={() => commitMarginDraft(marginDraft)}
                      className="w-16 h-7 px-2 rounded-md border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11] font-mono-numbers tabular-nums text-[11px] font-semibold focus:outline-none"
                    />
                    <div className="flex-1 grid grid-cols-4 gap-1">
                      {MARGIN_OPEN_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => update({ marginOpenPct: preset })}
                          className={`h-7 rounded-md border font-mono-numbers tabular-nums text-[10px] cursor-pointer ${
                            Math.abs(settings.marginOpenPct - preset) < 0.1
                              ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                              : 'border-[#E4E4E7] dark:border-[#20252D] text-[#526071] dark:text-[#929BA9]'
                          }`}
                        >
                          {preset}%
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-[#526071] dark:text-[#929BA9]">
                      {tr('Risiko Tetap per SL (%)', 'Fixed Risk per SL (%)')}
                    </span>
                    <span className="font-mono-numbers font-semibold text-[#0F172A] dark:text-[#F2F4F7]">
                      {formatUsdt(exampleSizing.riskUsdt, false)} / SL
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      inputMode="decimal"
                      value={riskDraft}
                      onChange={(e) => {
                        const val = e.target.value;
                        if (!/^[0-9.,]*$/.test(val)) return;
                        setRiskDraft(val);
                        const parsed = Number(val.replace(',', '.'));
                        if (Number.isFinite(parsed) && parsed >= 0.25 && parsed <= 10) {
                          update({ riskPercent: Number(parsed.toFixed(2)) });
                        }
                      }}
                      onBlur={() => commitRiskDraft(riskDraft)}
                      className="w-20 h-7 px-2 rounded-md border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11] font-mono-numbers tabular-nums text-[11px] font-semibold focus:outline-none"
                    />
                    <div className="flex-1 grid grid-cols-3 gap-1">
                      {RISK_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => update({ riskPercent: preset })}
                          className={`h-7 rounded-md border font-mono-numbers tabular-nums text-[10px] cursor-pointer ${
                            Math.abs(settings.riskPercent - preset) < 0.01
                              ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                              : 'border-[#E4E4E7] dark:border-[#20252D] text-[#526071] dark:text-[#929BA9]'
                          }`}
                        >
                          {preset}%
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Isolated Leverage */}
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10.5px]">
                  <span className="text-[#526071] dark:text-[#929BA9]">
                    {settings.sizingMode === 'MARGIN_LEVERAGE'
                      ? tr('Leverage Isolated', 'Isolated Leverage')
                      : tr('Batas Max Leverage', 'Max Leverage Cap')}
                  </span>
                  <span className="font-mono-numbers tabular-nums font-semibold">
                    {settings.maxLeverage}x · Liq ~{exampleSizing.liqDistPct.toFixed(1)}%
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {LEV_PRESETS.map((lev) => (
                    <button
                      key={lev}
                      type="button"
                      onClick={() => update({ maxLeverage: lev })}
                      className={`h-6 rounded-md border font-mono-numbers tabular-nums text-[9.5px] font-medium cursor-pointer ${
                        settings.maxLeverage === lev
                          ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                          : 'border-[#E4E4E7] dark:border-[#20252D] text-[#526071] dark:text-[#929BA9]'
                      }`}
                    >
                      {lev}x
                    </button>
                  ))}
                </div>
                <input
                  type="range"
                  min={1}
                  max={50}
                  step={1}
                  value={settings.maxLeverage}
                  onChange={(e) => update({ maxLeverage: Number(e.target.value) })}
                  className="w-full accent-[#0F172A] dark:accent-[#F2F4F7] cursor-pointer"
                />
              </div>

              {/* Live Sizing Simulation Card */}
              <div className="rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11] p-2 space-y-1 font-mono-numbers tabular-nums text-[10px]">
                <div className="flex items-center justify-between text-[#526071] dark:text-[#929BA9]">
                  <span>
                    {tr('Preview @ avg SL', 'Preview @ avg SL')} {sampleSlPct.toFixed(2)}%
                  </span>
                  <span className="text-[#0F172A] dark:text-[#F2F4F7] font-semibold">
                    {formatCoinQty(exampleSizing.coinQty)} {coinSymbol}
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-1 pt-0.5 text-[9.5px]">
                  <div>
                    <div className="text-[#64748B]">Margin</div>
                    <div className="font-semibold">
                      ${exampleSizing.marginUsdt.toFixed(1)}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#64748B]">Notional</div>
                    <div className="font-semibold">
                      ${exampleSizing.notionalUsdt.toLocaleString('en-US', { maximumFractionDigits: 0 })}
                    </div>
                  </div>
                  <div>
                    <div className="text-[#64748B]">Risk / SL</div>
                    <div className="font-semibold text-[#0F172A] dark:text-[#F2F4F7]">
                      {exampleSizing.effectiveRiskPct.toFixed(1)}% (${exampleSizing.riskUsdt.toFixed(1)})
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[9px] text-[#64748B] pt-0.5 border-t border-[#E4E4E7]/60 dark:border-[#20252D]/60">
                  <span>Fee RT: -${exampleSizing.estFeeUsdt.toFixed(2)} ({exampleSizing.feeR.toFixed(2)}R)</span>
                  <span className={exampleSizing.willLiquidateAtSl ? 'text-[#E11D48] dark:text-[#E05260] font-semibold' : ''}>
                    Liq ~{exampleSizing.liqDistPct.toFixed(1)}%
                  </span>
                </div>
                {(exampleSizing.willLiquidateAtSl || exampleSizing.exceedsMaxLeverage) && (
                  <div className="flex items-center gap-1 pt-1 text-[9.5px] font-sans text-[#E11D48] dark:text-[#E05260]">
                    <AlertTriangle className="h-3 w-3 shrink-0" />
                    <span>
                      {exampleSizing.willLiquidateAtSl
                        ? tr(
                            `Likuidasi ~${exampleSizing.liqDistPct.toFixed(1)}% lebih sempit dari avg SL ${sampleSlPct.toFixed(2)}%. Turunkan leverage!`,
                            `Liq ~${exampleSizing.liqDistPct.toFixed(1)}% is tighter than avg SL ${sampleSlPct.toFixed(2)}%. Lower leverage!`
                          )
                        : tr(
                            `Leverage dibutuhkan ${exampleSizing.impliedLeverage.toFixed(1)}x > cap ${settings.maxLeverage}x (posisi dipangkas).`,
                            `Required ${exampleSizing.impliedLeverage.toFixed(1)}x > ${settings.maxLeverage}x cap (size capped).`
                          )}
                    </span>
                  </div>
                )}
              </div>

              {/* Dynamic Simulated Wallet Summary */}
              {walletSim && previewMetrics && (
                <div className="rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11] px-2.5 py-2 font-mono-numbers tabular-nums text-[10px] space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[#526071] dark:text-[#929BA9]">
                      {settings.walletMode === 'COMPOUND' ? 'Compound' : 'Fixed'} Eq
                    </span>
                    <span className="font-bold text-[#0F172A] dark:text-[#F2F4F7]">
                      {formatUsdt(walletSim.endingEquityUsdt, false)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#526071] dark:text-[#929BA9]">
                      ROI / Net P&amp;L
                    </span>
                    <span
                      className={
                        walletSim.netProfitUsdt >= 0
                          ? 'text-[#059669] dark:text-[#00A878] font-semibold'
                          : 'text-[#E11D48] dark:text-[#E05260] font-semibold'
                      }
                    >
                      {formatUsdt(walletSim.netProfitUsdt)} ({walletSim.roiPct > 0 ? `+${walletSim.roiPct}` : walletSim.roiPct}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[9.5px] text-[#526071] dark:text-[#929BA9]">
                    <span>
                      DD -{walletSim.maxDrawdownPct.toFixed(1)}% · Fee -{formatUsdt(walletSim.totalFeeUsdt, false)}
                    </span>
                    <span>
                      TO:{walletSim.timeExits} · LIQ:{walletSim.liquidations}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[9.5px] text-[#526071] dark:text-[#929BA9]">
                    <span>
                      Hold med {walletSim.medianHoldHours}h · max {walletSim.maxHoldHoursObserved}h
                    </span>
                    <span>
                      PF {previewMetrics.profitFactor.toFixed(2)} · Net {previewMetrics.netR > 0 ? `+${previewMetrics.netR}` : previewMetrics.netR}R
                    </span>
                  </div>
                  {walletSim.isBlown && (
                    <div className="text-[9.5px] font-sans font-semibold text-[#E11D48] dark:text-[#E05260]">
                      {tr(
                        `REKT / MC: equity turun di bawah $5 (${walletSim.tradesSkippedAfterBlown} trade dilewati).`,
                        `REKT / MC: equity fell below $5 (${walletSim.tradesSkippedAfterBlown} trades skipped).`
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Golden Pocket Preset + Swing Lookback + Min/Max SL % */}
            <div className="space-y-2 pt-1 border-t border-[#E4E4E7] dark:border-[#20252D]">
              <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9] block">
                {tr('Zona Fibonacci & Batas SL Struktural', 'Fibonacci Zone & Structural SL Limits')}
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {FIB_ZONE_PRESETS.map((preset) => {
                  const active =
                    Math.abs(settings.fibMin - preset.fibMin) < 0.01 &&
                    Math.abs(settings.fibMax - preset.fibMax) < 0.01;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => update({ fibMin: preset.fibMin, fibMax: preset.fibMax })}
                      className={`h-7 px-2 rounded-lg border text-[10px] font-mono-numbers tabular-nums font-medium transition-colors cursor-pointer truncate ${
                        active
                          ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                          : 'border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11] text-[#526071] dark:text-[#929BA9]'
                      }`}
                    >
                      {preset.fibMin}–{preset.fibMax}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between text-[10.5px] pt-1">
                <span className="text-[#526071] dark:text-[#929BA9]">
                  {tr('Swing Impulse Window', 'Swing Impulse Lookback')}
                </span>
                <span className="font-mono-numbers tabular-nums font-semibold">
                  {settings.swingLookback} {tr(`bar ${activeTfLabel}`, `${activeTfLabel} bars`)}
                </span>
              </div>
              <input
                type="range"
                min={16}
                max={36}
                step={2}
                value={settings.swingLookback}
                onChange={(e) => update({ swingLookback: Number(e.target.value) })}
                className="w-full accent-[#0F172A] dark:accent-[#F2F4F7] cursor-pointer"
              />

              <div className="flex items-center justify-between text-[10.5px]">
                <span className="text-[#526071] dark:text-[#929BA9]">
                  {tr('Min SL Struktural (%)', 'Min Structural SL (%)')}
                </span>
                <span className="font-mono-numbers tabular-nums font-semibold">
                  {settings.minSlPct.toFixed(1)}%
                </span>
              </div>
              <input
                type="range"
                min={0.3}
                max={1.5}
                step={0.1}
                value={settings.minSlPct}
                onChange={(e) => update({ minSlPct: Number(e.target.value) })}
                className="w-full accent-[#0F172A] dark:accent-[#F2F4F7] cursor-pointer"
              />

              <div className="flex items-center justify-between text-[10.5px]">
                <span className="text-[#526071] dark:text-[#929BA9]">
                  {tr('Max SL Struktural (%)', 'Max Structural SL (%)')}
                </span>
                <span className="font-mono-numbers tabular-nums font-semibold">
                  {settings.maxSlPct.toFixed(1)}%
                </span>
              </div>
              <input
                type="range"
                min={1.5}
                max={8.0}
                step={0.5}
                value={settings.maxSlPct}
                onChange={(e) => update({ maxSlPct: Number(e.target.value) })}
                className="w-full accent-[#0F172A] dark:accent-[#F2F4F7] cursor-pointer"
              />
            </div>

            {/* Confirmation Filters */}
            <div className="space-y-1.5 pt-1 border-t border-[#E4E4E7] dark:border-[#20252D]">
              <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9] block">
                {tr('Filter Konfirmasi Crypto', 'Crypto Confluence Filters')}
              </span>
              {(
                [
                  {
                    key: 'require4HTrend',
                    label: tr(
                      'Filter Tren 4H (EMA20 vs EMA50 tertutup)',
                      '4H Trend Filter (closed EMA20 vs EMA50)'
                    ),
                  },
                  {
                    key: 'requireVolume',
                    label: tr(
                      'Konfirmasi Volume (Vol >= 0.8x MA20)',
                      'Volume Confirmation (Vol >= 0.8x MA20)'
                    ),
                  },
                  {
                    key: 'autoBreakeven',
                    label: tr(
                      'Auto Breakeven di +1.0R (untuk TP2/TP3)',
                      'Auto Breakeven at +1.0R (TP2/TP3)'
                    ),
                  },
                ] as const
              ).map((item) => {
                const checked = Boolean(settings[item.key]);
                return (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-2 py-1 cursor-pointer"
                  >
                    <span className="text-[11px] text-[#0F172A] dark:text-[#F2F4F7]">
                      {item.label}
                    </span>
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => update({ [item.key]: e.target.checked })}
                      className="h-3.5 w-3.5 rounded accent-[#0F172A] dark:accent-[#F2F4F7] cursor-pointer"
                    />
                  </label>
                );
              })}
            </div>

            {/* Visual Layers & Colors */}
            <div className="space-y-1.5 pt-1 border-t border-[#E4E4E7] dark:border-[#20252D]">
              <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9] block">
                {tr('Lapisan Chart & Warna', 'Chart Layers & Colors')}
              </span>
              {(
                [
                  { key: 'showVwapLine', label: tr('Garis Daily VWAP', 'Daily VWAP Curve') },
                  {
                    key: 'showFibZone',
                    label: tr('Zona Fibonacci Golden Pocket', 'Fibonacci Golden Pocket Box'),
                  },
                  { key: 'showPositionBoxes', label: tr('Kotak Posisi TP/SL', 'TP/SL Position Boxes') },
                  {
                    key: 'showHistoricalClosedBoxes',
                    label: tr('Tampilkan Posisi Riwayat', 'Show Historical Boxes'),
                  },
                  { key: 'showWrHud', label: tr('Tampilkan Kartu WR Crypto', 'Show Crypto WR HUD') },
                ] as const
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-2 py-0.5 cursor-pointer"
                >
                  <span className="text-[11px] text-[#0F172A] dark:text-[#F2F4F7]">
                    {item.label}
                  </span>
                  <input
                    type="checkbox"
                    checked={Boolean(settings[item.key])}
                    onChange={(e) => update({ [item.key]: e.target.checked })}
                    className="h-3.5 w-3.5 rounded accent-[#0F172A] dark:accent-[#F2F4F7] cursor-pointer"
                  />
                </label>
              ))}

              <div className="grid grid-cols-2 gap-2 pt-1.5">
                {(
                  [
                    { key: 'vwapColor', label: 'VWAP', presets: CRYPTO_VWAP_PRESETS },
                    { key: 'fibZoneColor', label: 'Fib GP', presets: CRYPTO_FIB_PRESETS },
                    { key: 'tpColor', label: 'TP Box', presets: CRYPTO_TP_PRESETS },
                    { key: 'slColor', label: 'SL Box', presets: CRYPTO_SL_PRESETS },
                  ] as const
                ).map((c) => (
                  <div key={c.key} className="space-y-1">
                    <span className="text-[10px] text-[#526071] dark:text-[#929BA9] block">
                      {c.label}
                    </span>
                    <div className="flex items-center gap-1">
                      {c.presets.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => update({ [c.key]: hex })}
                          aria-label={`${c.label} ${hex}`}
                          className={`h-5 w-5 rounded-md border cursor-pointer ${
                            settings[c.key].toUpperCase() === hex.toUpperCase()
                              ? 'ring-2 ring-[#0F172A] dark:ring-[#F2F4F7] border-white'
                              : 'border-[#E4E4E7] dark:border-[#20252D]'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Footer Reset */}
            <div className="pt-2 border-t border-[#E4E4E7] dark:border-[#20252D] flex items-center justify-between">
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] text-[11px] font-medium text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer"
              >
                <RotateCcw className="h-3 w-3 stroke-[1.75]" />
                <span>{tr('Reset Default', 'Reset Default')}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-7 px-3 rounded-lg bg-[#0F172A] text-white dark:bg-[#F2F4F7] dark:text-[#050607] text-[11px] font-medium cursor-pointer"
              >
                {tr('Selesai', 'Done')}
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-2.5">
            {dismissedCount > 0 && (
              <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-[#E4E4E7] dark:border-[#20252D] text-[10.5px]">
                <span className="text-[#526071] dark:text-[#929BA9]">
                  {dismissedCount} {tr('sinyal disembunyikan', 'hidden')}
                </span>
                <button
                  type="button"
                  onClick={onRestoreAllSignals}
                  className="font-medium text-[#0F172A] dark:text-[#F2F4F7] hover:underline cursor-pointer"
                >
                  {tr('Pulihkan Semua', 'Restore All')}
                </button>
              </div>
            )}

            {signals.length === 0 ? (
              <div className="py-8 text-center text-[11px] text-[#526071] dark:text-[#929BA9]">
                {supportedTicker
                  ? tr(
                      `Belum ada sinyal VWAP-Fib pada jendela ${activeTfLabel} ini.`,
                      `No VWAP-Fib signals detected in this ${activeTfLabel} window yet.`
                    )
                  : tr(
                      'Pilih pair Crypto (BTC/ETH/SOL) timeframe M30 atau M15.',
                      'Switch to a Crypto pair (BTC/ETH/SOL) on M30 or M15 timeframe.'
                    )}
              </div>
            ) : (
              <div className="space-y-1.5">
                {signals.slice(0, 40).map((sig) => {
                  const st = formatStatusText(sig);
                  const isConverted = convertedId === sig.id;
                  const simTrade = walletSim?.perSignalPnl.get(sig.id);
                  const fallbackSizing = computeCryptoExchangeSizing({
                    entry: sig.entry,
                    slPct: sig.slPct,
                    accountCapitalUsdt: settings.accountCapitalUsdt,
                    riskPercent: settings.riskPercent,
                    feePctRoundTrip: sig.feePctRT,
                    maxLeverage: settings.maxLeverage,
                    sizingMode: settings.sizingMode,
                    marginOpenPct: settings.marginOpenPct,
                  });
                  const qtyDisplay = simTrade && !simTrade.skippedAfterBlown ? simTrade.coinQty : fallbackSizing.coinQty;
                  const notionalDisplay = simTrade && !simTrade.skippedAfterBlown ? simTrade.notionalUsdt : fallbackSizing.notionalUsdt;
                  const marginDisplay = simTrade && !simTrade.skippedAfterBlown ? simTrade.marginUsdt : fallbackSizing.marginUsdt;
                  return (
                    <div
                      key={sig.id}
                      className={`p-2 rounded-lg border transition-colors ${
                        sig.isDismissed
                          ? 'opacity-55 border-dashed border-[#E4E4E7] dark:border-[#20252D]'
                          : 'border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA]/70 dark:bg-[#0B0D11]/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <div className="flex items-center gap-1 min-w-0">
                          <span
                            className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                              sig.direction === 'BUY'
                                ? 'bg-[#059669]/12 text-[#059669] dark:text-[#00A878]'
                                : 'bg-[#E11D48]/12 text-[#E11D48] dark:text-[#E05260]'
                            }`}
                          >
                            {sig.direction}
                          </span>
                          <span className="text-[9px] font-mono-numbers px-1 py-0.5 rounded border border-[#E4E4E7] dark:border-[#20252D] text-[#526071] dark:text-[#929BA9] shrink-0">
                            {sig.orderKind === 'LIMIT' ? 'LMT' : 'MKT'}
                          </span>
                          {sig.isTimeExit && (
                            <span className="text-[9px] font-mono-numbers px-1 py-0.5 rounded bg-[#F59E0B]/15 text-[#B45309] dark:text-[#FCD34D] shrink-0">
                              TO
                            </span>
                          )}
                          {simTrade?.isLiquidated && (
                            <span className="text-[9px] font-mono-numbers px-1 py-0.5 rounded bg-[#E11D48]/15 text-[#E11D48] dark:text-[#E05260] font-bold shrink-0">
                              LIQ
                            </span>
                          )}
                          <span className="font-mono-numbers tabular-nums text-[10.5px] font-medium truncate">
                            {sig.entry.toLocaleString('en-US')}
                          </span>
                        </div>
                        <span
                          className={`font-mono-numbers tabular-nums text-[10px] font-semibold shrink-0 ${st.cls}`}
                        >
                          {st.text}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-1 text-[9.5px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]">
                        <span>
                          M ${marginDisplay.toFixed(1)} · Pos ${notionalDisplay.toLocaleString('en-US', { maximumFractionDigits: 0 })} ({formatCoinQty(qtyDisplay)} {coinSymbol})
                        </span>
                        <span>
                          SL {sig.slPct}%{sig.holdHours !== null ? ` · ${sig.holdHours}h` : ''}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-1.5 pt-1.5 border-t border-[#E4E4E7]/60 dark:border-[#20252D]/60 text-[10px] text-[#526071] dark:text-[#929BA9]">
                        <span className="font-mono-numbers tabular-nums">
                          {new Date(sig.createdTimeMs).toLocaleDateString([], {
                            month: 'short',
                            day: 'numeric',
                          })}{' '}
                          {new Date(sig.createdTimeMs).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                          {' · '}4H {sig.htfTrendBias}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onConvertToDrawing(sig);
                              setConvertedId(sig.id);
                              setTimeout(() => setConvertedId(null), 1500);
                            }}
                            title={tr('Pin sebagai drawing chart', 'Pin to chart drawings')}
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-[#E4E4E7] dark:border-[#20252D] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer"
                          >
                            <MousePointerClick className="h-2.5 w-2.5" />
                            <span>{isConverted ? tr('Pinned', 'Pinned') : 'Pin'}</span>
                          </button>
                          {sig.isDismissed ? (
                            <button
                              type="button"
                              onClick={() => onRestoreSignal(sig.id)}
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-[#E4E4E7] dark:border-[#20252D] text-[#059669] dark:text-[#00A878] cursor-pointer"
                            >
                              <Eye className="h-2.5 w-2.5" />
                              <span>{tr('Tampilkan', 'Show')}</span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onDismissSignal(sig.id)}
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded border border-[#E4E4E7] dark:border-[#20252D] hover:text-[#E11D48] cursor-pointer"
                            >
                              <Trash2 className="h-2.5 w-2.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
