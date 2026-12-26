/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Standalone Settings & Signal Manager popover for the `TradeVault Micro-Step Scalper`
 * (`tradevault-micro-step`) native indicator inside Vela Chart.
 * Completely independent from SMC and SNR/SND settings.
 */

import React, { useEffect, useState } from 'react';
import {
  Eye,
  MousePointerClick,
  RotateCcw,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import {
  calcUsdProfitForLot,
  clampLotSize,
  formatUsdProfit,
  getPairDollarSpec,
  type VelaReplayWrMode,
} from '../../utils/velaSmcSnrIndicator';
import {
  applyMicroStepEngineProfile,
  resolveMicroStepPipsForPair,
  type MicroStepEngineProfile,
  type MicroStepEntryMode,
  type MicroStepSessionFilterMode,
  type VelaMicroStepProfileMap,
  type VelaMicroStepSettings,
  type VelaMicroStepSignal,
  type VelaMicroStepSnapshot,
} from '../../utils/velaMicroStepIndicator';

export interface VelaMicroStepSettingsPopoverProps {
  settings: VelaMicroStepSettings;
  profiles?: VelaMicroStepProfileMap;
  snapshot: VelaMicroStepSnapshot | null;
  activeTicker?: string;
  isEn: boolean;
  onChange: (next: VelaMicroStepSettings) => void;
  onSwitchProfile?: (profile: MicroStepEngineProfile) => void;
  onReset: () => void;
  onDismissSignal: (signalId: string) => void;
  onRestoreSignal: (signalId: string) => void;
  onRestoreAllSignals: () => void;
  onConvertToDrawing: (signal: VelaMicroStepSignal) => void;
  onClose: () => void;
}

const STEP_TP_PRESETS = ['#6366F1', '#4F46E5', '#1769E8', '#00A878'];
const STEP_SL_PRESETS = ['#6B7280', '#475569', '#E11D48', '#1E293B'];

const SL_TP_QUICK_PRESETS: Array<{ id: string; sl: number; tp: number; label: string }> = [
  { id: '20-20', sl: 20, tp: 20, label: '20/20' },
  { id: '25-25', sl: 25, tp: 25, label: '25/25' },
  { id: '30-30', sl: 30, tp: 30, label: '30/30' },
  { id: '40-40', sl: 40, tp: 40, label: '40/40' },
  { id: '50-50', sl: 50, tp: 50, label: '50/50' },
  { id: '30-45', sl: 30, tp: 45, label: '30/45' },
];

export const VelaMicroStepSettingsPopover: React.FC<VelaMicroStepSettingsPopoverProps> = ({
  settings,
  profiles,
  snapshot,
  activeTicker,
  isEn,
  onChange,
  onSwitchProfile,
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

  const displayTicker = snapshot?.ticker || activeTicker || 'XAUUSD';
  const pairDollarSpec = getPairDollarSpec(displayTicker, snapshot?.lastPrice ?? null);
  const effectiveLot = clampLotSize(settings.lotSize, 0.1);
  const [lotDraft, setLotDraft] = useState<string>(() => effectiveLot.toFixed(2));

  useEffect(() => {
    const parsed = Number(lotDraft.replace(',', '.'));
    if (!Number.isFinite(parsed) || Math.abs(parsed - effectiveLot) >= 0.005) {
      setLotDraft(effectiveLot.toFixed(2));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveLot]);

  const pipValPerStdLot = snapshot?.pipValuePerStdLotUsd ?? pairDollarSpec.pipValuePerStdLotUsd;
  const pipValAtLot = pipValPerStdLot * effectiveLot;
  const pipValAtLotLabel =
    pipValAtLot >= 1 ? `$${pipValAtLot.toFixed(2)}` : `$${pipValAtLot.toFixed(3)}`;
  const pipValStdLabel =
    pipValPerStdLot >= 1 ? `$${pipValPerStdLot.toFixed(2)}` : `$${pipValPerStdLot.toFixed(3)}`;

  const resolvedPips = resolveMicroStepPipsForPair(
    displayTicker,
    snapshot?.lastPrice ?? undefined,
    settings.slPips,
    settings.tpPips,
    settings.spreadPips
  );

  const previewBucket = snapshot
    ? snapshot.dismissedCount > 0
      ? snapshot.filteredStats.all
      : snapshot.stats.all
    : null;
  const previewProfitUsd = previewBucket
    ? calcUsdProfitForLot(previewBucket.netProfitUsdPerLot, effectiveLot)
    : null;

  const signals = (snapshot?.signals ?? []).filter(
    (s) => s.status !== 'EXPIRED' && s.status !== 'INVALIDATED'
  );
  const dismissedCount = snapshot?.dismissedCount ?? 0;

  const update = (patch: Partial<VelaMicroStepSettings>) => {
    onChange({ ...settings, ...patch });
  };

  const commitLotDraft = (raw: string) => {
    const parsed = Number(raw.replace(',', '.'));
    const next = clampLotSize(parsed, effectiveLot);
    setLotDraft(next.toFixed(2));
    if (next !== effectiveLot) update({ lotSize: next });
  };

  const formatStatusText = (sig: VelaMicroStepSignal) => {
    const usdPart =
      settings.showProfitUsd && sig.profitUsdPerLot !== null
        ? ` · ${formatUsdProfit(calcUsdProfitForLot(sig.profitUsdPerLot, effectiveLot))}`
        : '';
    if (sig.status === 'WIN') {
      return {
        text: `WIN +${sig.rMultiple ?? sig.rr}R${usdPart}`,
        cls: 'text-[#059669] dark:text-[#00A878]',
      };
    }
    if (sig.status === 'LOSS') {
      return { text: `SL -1R${usdPart}`, cls: 'text-[#E11D48] dark:text-[#E05260]' };
    }
    if (sig.status === 'BREAKEVEN') {
      return {
        text: `BE ${sig.rMultiple && sig.rMultiple > 0 ? `+${sig.rMultiple}R` : '0R'}${usdPart}`,
        cls: 'text-[#D97706] dark:text-[#F59E0B]',
      };
    }
    if (sig.status === 'RUNNING') {
      return {
        text: 'FILLED',
        cls: 'text-[#6366F1] dark:text-[#818CF8]',
      };
    }
    return {
      text: sig.entryOrderKind === 'LIMIT' ? 'LIMIT' : 'PENDING',
      cls: 'text-[#526071] dark:text-[#929BA9]',
    };
  };

  return (
    <div
      data-testid="vela-micro-step-settings-popover"
      role="dialog"
      aria-label={tr('Pengaturan Micro-Step Scalper', 'Micro-Step Scalper Settings')}
      className="absolute top-2 right-2 z-30 w-[calc(100%-1rem)] max-w-[344px] max-h-[calc(100%-1rem)] flex flex-col rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_12px_32px_-8px_rgba(15,23,42,0.14)] dark:shadow-[0_16px_40px_-8px_rgba(0,0,0,0.75)] text-[#0F172A] dark:text-[#F2F4F7] text-xs select-none overflow-hidden animate-in fade-in duration-150"
    >
      {/* Header */}
      <div className="shrink-0 flex items-center justify-between px-4 py-2.5 border-b border-[#E4E4E7] dark:border-[#20252D]">
        <div className="flex items-center gap-2">
          <Zap className="h-3.5 w-3.5 stroke-[1.75] text-[#6366F1] dark:text-[#818CF8]" />
          <h4 className="text-[13px] font-semibold tracking-tight">
            {tr('Micro-Step Scalper', 'Micro-Step Scalper')}{' '}
            <span className="font-mono-numbers text-[11px] font-normal text-[#526071] dark:text-[#929BA9]">
              · {displayTicker}
            </span>
          </h4>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={tr('Tutup pengaturan', 'Close settings')}
          className="inline-flex items-center justify-center h-7 w-7 rounded-lg text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] cursor-pointer"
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
            {/* 2-Option Engine Profile Switcher (Completely Independent Saved Settings) */}
            <div className="space-y-1.5 pb-3 border-b border-[#E4E4E7] dark:border-[#20252D]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9] block">
                  {tr('Pilih Versi (Setting Terpisah)', 'Engine Version (Independent)')}
                </span>
                <span className="text-[9.5px] font-mono-numbers text-[#64748B] dark:text-[#929BA9]">
                  {settings.engineProfile === 'CLASSIC_V1' ? 'V1' : 'V2'}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    {
                      id: 'PRO_V2',
                      title: tr('V2 Aman', 'V2 Safe'),
                      defaultSub: tr('Limit + Filter', 'Limit + Filters'),
                    },
                    {
                      id: 'CLASSIC_V1',
                      title: tr('V1 Awal', 'V1 Classic'),
                      defaultSub: tr('Market Agresif', 'Aggressive Market'),
                    },
                  ] as Array<{ id: MicroStepEngineProfile; title: string; defaultSub: string }>
                ).map((prof) => {
                  const active = settings.engineProfile === prof.id;
                  const savedCfg = active ? settings : profiles?.[prof.id];
                  const subText = savedCfg
                    ? `${savedCfg.slPips}/${savedCfg.tpPips}p · ${savedCfg.entryMode === 'RETEST_LIMIT' ? 'LMT' : 'MKT'} · ${clampLotSize(savedCfg.lotSize, 0.1).toFixed(2)}L`
                    : prof.defaultSub;
                  return (
                    <button
                      key={prof.id}
                      type="button"
                      onClick={() => {
                        if (onSwitchProfile) {
                          onSwitchProfile(prof.id);
                        } else {
                          onChange(applyMicroStepEngineProfile(settings, prof.id));
                        }
                      }}
                      className={`px-2.5 py-1.5 rounded-lg border text-left transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                          : 'border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11] text-[#0F172A] dark:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22]'
                      }`}
                    >
                      <div className="text-[11px] font-semibold leading-tight">{prof.title}</div>
                      <div
                        className={`text-[9.5px] font-mono-numbers tabular-nums leading-tight mt-0.5 ${
                          active ? 'opacity-85' : 'text-[#64748B] dark:text-[#929BA9]'
                        }`}
                      >
                        {subText}
                      </div>
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-[#64748B] dark:text-[#929BA9] leading-snug">
                {settings.engineProfile === 'CLASSIC_V1'
                  ? tr(
                      'Semua pengaturan di bawah tersimpan khusus untuk V1 Awal (tidak mengubah V2 Aman).',
                      'All settings below are saved exclusively for V1 Classic (never changes V2 Safe).'
                    )
                  : tr(
                      'Semua pengaturan di bawah tersimpan khusus untuk V2 Aman (tidak mengubah V1 Awal).',
                      'All settings below are saved exclusively for V2 Safe (never changes V1 Classic).'
                    )}
              </p>
            </div>

            {/* Trigger Types */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9] block">
                {tr('Pemicu Entry Sekuensial (1 Posisi / No Hedging)', 'Sequential Triggers (1-Pos / No Hedge)')}
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { key: 'showPullback', label: 'Pullback' },
                    { key: 'showStepUp', label: 'Step-Up' },
                    { key: 'showReclaim', label: 'Reclaim' },
                  ] as const
                ).map((t) => {
                  const active = Boolean(settings[t.key]);
                  return (
                    <button
                      key={t.key}
                      type="button"
                      onClick={() => update({ [t.key]: !active })}
                      className={`h-7 rounded-lg border text-[10.5px] font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                          : 'border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-[#64748B] dark:text-[#929BA9] leading-snug">
                {tr(
                  'Aman broker: 1 posisi aktif tiap waktu dengan SL/TP tipis (tanpa hedging, grid, atau martingale).',
                  'Broker-safe: strictly 1 active position at a time with fixed SL/TP (zero hedging, grid, or martingale).'
                )}
              </p>

              <div className="space-y-1.5 pt-2">
                <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9] block">
                  {tr('Mode Eksekusi Entry', 'Entry Execution Mode')}
                </span>
                <div className="grid grid-cols-2 p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D]">
                  {(
                    [
                      { id: 'RETEST_LIMIT', label: tr('Limit EMA8', 'Limit EMA8') },
                      { id: 'MARKET', label: tr('Market Open', 'Market Open') },
                    ] as Array<{ id: MicroStepEntryMode; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => update({ entryMode: opt.id })}
                      className={`h-7 rounded-md text-[10.5px] font-medium transition-colors cursor-pointer ${
                        settings.entryMode === opt.id
                          ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none'
                          : 'text-[#526071] dark:text-[#929BA9]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <p className="text-[10px] text-[#64748B] dark:text-[#929BA9] leading-snug">
                  {settings.entryMode === 'RETEST_LIMIT'
                    ? tr(
                        'Menunggu retest ke area tengah EMA 8 (maks 2 bar, ikut spread). TP & BE baru dicek mulai bar berikutnya agar bebas ilusi OHLC.',
                        'Waits up to 2 bars for an EMA 8 midpoint retest (with spread). TP & BE are deferred until the next bar to avoid OHLC fill illusion.'
                      )
                    : tr(
                        'Masuk di open candle berikutnya (+ spread broker untuk BUY), bukan close candle sinyal.',
                        'Enters at the next bar open (+ broker spread for BUY), not the signal candle close.'
                      )}
                </p>
              </div>
            </div>

            {/* Tight SL & TP Target Presets + Sliders (20..50p) */}
            <div className="space-y-2.5 pt-3 border-t border-[#E4E4E7] dark:border-[#20252D]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9]">
                  {tr('Jarak SL / TP Ketat (Pips)', 'Tight SL / TP Distance')}
                </span>
                <span className="text-[10px] font-mono-numbers tabular-nums font-semibold text-[#6366F1] dark:text-[#818CF8]">
                  RR {resolvedPips.ratioLabel}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1">
                {SL_TP_QUICK_PRESETS.map((preset) => {
                  const active = settings.slPips === preset.sl && settings.tpPips === preset.tp;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => update({ slPips: preset.sl, tpPips: preset.tp })}
                      className={`h-7 rounded-md border font-mono-numbers tabular-nums text-[10.5px] font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                          : 'border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11] text-[#526071] dark:text-[#929BA9]'
                      }`}
                    >
                      {preset.label}p
                    </button>
                  );
                })}
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#526071] dark:text-[#929BA9]">
                    {tr('Stop Loss (SL)', 'Stop Loss (SL)')}
                  </span>
                  <span className="font-mono-numbers tabular-nums font-semibold">
                    {settings.slPips}p
                    {resolvedPips.slPips !== settings.slPips && (
                      <span className="font-normal text-[#64748B] dark:text-[#929BA9]">
                        {' '}
                        ({displayTicker}: {resolvedPips.slPips}p)
                      </span>
                    )}
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={50}
                  step={5}
                  value={settings.slPips}
                  onChange={(e) => update({ slPips: Number(e.target.value) })}
                  className="w-full h-1.5 accent-[#0F172A] dark:accent-[#F2F4F7] cursor-pointer"
                />
                <div className="flex items-center justify-between text-[9.5px] font-mono-numbers tabular-nums text-[#64748B] dark:text-[#929BA9]">
                  <span>20p</span>
                  <span>30p</span>
                  <span>50p</span>
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#526071] dark:text-[#929BA9]">
                    {tr('Take Profit (TP)', 'Take Profit (TP)')}
                  </span>
                  <span className="font-mono-numbers tabular-nums font-semibold">
                    {settings.tpPips}p
                    {resolvedPips.tpPips !== settings.tpPips && (
                      <span className="font-normal text-[#64748B] dark:text-[#929BA9]">
                        {' '}
                        ({displayTicker}: {resolvedPips.tpPips}p)
                      </span>
                    )}
                  </span>
                </div>
                <input
                  type="range"
                  min={20}
                  max={50}
                  step={5}
                  value={settings.tpPips}
                  onChange={(e) => update({ tpPips: Number(e.target.value) })}
                  className="w-full h-1.5 accent-[#0F172A] dark:accent-[#F2F4F7] cursor-pointer"
                />
                <div className="flex items-center justify-between text-[9.5px] font-mono-numbers tabular-nums text-[#64748B] dark:text-[#929BA9]">
                  <span>20p</span>
                  <span>30p</span>
                  <span>50p</span>
                </div>
              </div>

              <div className="space-y-1 pt-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#526071] dark:text-[#929BA9]">
                    {tr('Spread Simulasi (Realistis)', 'Simulated Broker Spread')}
                  </span>
                  <span className="font-mono-numbers tabular-nums font-semibold">
                    {settings.spreadPips.toFixed(1)}p
                    {resolvedPips.spreadPips !== settings.spreadPips && (
                      <span className="font-normal text-[#64748B] dark:text-[#929BA9]">
                        {' '}
                        ({displayTicker}: {resolvedPips.spreadPips.toFixed(1)}p)
                      </span>
                    )}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={10}
                  step={0.5}
                  value={settings.spreadPips}
                  onChange={(e) => update({ spreadPips: Number(e.target.value) })}
                  className="w-full h-1.5 accent-[#0F172A] dark:accent-[#F2F4F7] cursor-pointer"
                />
                <div className="flex items-center justify-between text-[9.5px] font-mono-numbers tabular-nums text-[#64748B] dark:text-[#929BA9]">
                  <span>0p (raw)</span>
                  <span>2.0p (ECN)</span>
                  <span>10p</span>
                </div>
              </div>
            </div>

            {/* Safeguards: Session, Cooldown, Daily Loss Cap, Auto-BE, Replay Mode */}
            <div className="space-y-2.5 pt-3 border-t border-[#E4E4E7] dark:border-[#20252D]">
              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9] block">
                  {tr('Filter Sesi (Hindari Spread Lebar)', 'Session Filter (Spread Guard)')}
                </span>
                <div className="grid grid-cols-3 p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D]">
                  {(
                    [
                      { id: 'OFF', label: tr('Mati', 'Off') },
                      { id: 'ROLLOVER_ONLY', label: 'Rollover' },
                      { id: 'SKIP_ASIA', label: tr('Skip Asia', 'Skip Asia') },
                    ] as Array<{ id: MicroStepSessionFilterMode; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => update({ sessionFilter: opt.id })}
                      className={`h-7 rounded-md text-[10.5px] font-medium transition-colors cursor-pointer ${
                        settings.sessionFilter === opt.id
                          ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none'
                          : 'text-[#526071] dark:text-[#929BA9]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9] block">
                  {tr('Jeda Setelah Kena SL', 'Post-SL Cooldown')}
                </span>
                <div className="grid grid-cols-4 gap-1">
                  {[0, 1, 2, 3].map((bars) => (
                    <button
                      key={bars}
                      type="button"
                      onClick={() => update({ postSlCooldownBars: bars })}
                      className={`h-7 rounded-md border font-mono-numbers text-[10.5px] font-medium transition-colors cursor-pointer ${
                        settings.postSlCooldownBars === bars
                          ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                          : 'border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11] text-[#526071] dark:text-[#929BA9]'
                      }`}
                    >
                      {bars === 0 ? tr('0 bar', '0 bar') : `${bars} bar`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9] block">
                  {tr('Batas Rugi Harian (Circuit Breaker)', 'Daily Loss Circuit Breaker')}
                </span>
                <div className="grid grid-cols-4 gap-1">
                  {[
                    { val: 0, label: tr('Mati', 'Off') },
                    { val: 3, label: '-3R' },
                    { val: 4, label: '-4R' },
                    { val: 5, label: '-5R' },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => update({ maxDailyLossR: opt.val })}
                      className={`h-7 rounded-md border font-mono-numbers text-[10.5px] font-medium transition-colors cursor-pointer ${
                        settings.maxDailyLossR === opt.val
                          ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                          : 'border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11] text-[#526071] dark:text-[#929BA9]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <label className="flex items-center justify-between gap-2 py-0.5 cursor-pointer">
                <span className="text-[11px]">
                  {tr('Filter Chop (Anti-Sideways)', 'Chop Guard (Skip Flat Range)')}
                </span>
                <input
                  type="checkbox"
                  checked={settings.chopFilterEnabled}
                  onChange={(e) => update({ chopFilterEnabled: e.target.checked })}
                  className="h-3.5 w-3.5 accent-[#0F172A] dark:accent-[#F2F4F7] rounded cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-2 py-0.5 cursor-pointer">
                <span className="text-[11px]">
                  {tr('Filter Trend EMA 50 (Searah)', 'EMA 50 Macro Alignment')}
                </span>
                <input
                  type="checkbox"
                  checked={settings.macroTrendFilter}
                  onChange={(e) => update({ macroTrendFilter: e.target.checked })}
                  className="h-3.5 w-3.5 accent-[#0F172A] dark:accent-[#F2F4F7] rounded cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between gap-2 py-0.5 cursor-pointer">
                <span className="text-[11px]">
                  {tr('Auto-BE di +65% TP (+0.05R)', 'Auto-BE at +65% TP (+0.05R)')}
                </span>
                <input
                  type="checkbox"
                  checked={settings.autoBreakevenAt65Pct}
                  onChange={(e) => update({ autoBreakevenAt65Pct: e.target.checked })}
                  className="h-3.5 w-3.5 accent-[#0F172A] dark:accent-[#F2F4F7] rounded cursor-pointer"
                />
              </label>

              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9] block">
                  {tr('Hitungan WR Saat Replay', 'Replay WR Mode')}
                </span>
                <div className="grid grid-cols-2 p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D]">
                  {(
                    [
                      { id: 'SESSION_RESET', label: tr('Sesi Replay', 'Replay Session') },
                      { id: 'CUMULATIVE', label: tr('Kumulatif', 'Cumulative') },
                    ] as Array<{ id: VelaReplayWrMode; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => update({ replayWrMode: opt.id })}
                      className={`h-7 rounded-md text-[10.5px] font-medium transition-colors cursor-pointer ${
                        settings.replayWrMode === opt.id
                          ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none'
                          : 'text-[#526071] dark:text-[#929BA9]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Lot Sizing */}
            <div className="space-y-2 pt-3 border-t border-[#E4E4E7] dark:border-[#20252D]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9]">
                  {tr('Lot & Total Profit ($)', 'Lot & Total Profit ($)')}
                </span>
                <span className="text-[10px] font-mono-numbers tabular-nums text-[#64748B] dark:text-[#929BA9]">
                  1.00 lot = {pipValStdLabel}/pip
                </span>
              </div>

              <label className="flex items-center justify-between gap-2 py-0.5 cursor-pointer">
                <span className="text-[11px]">
                  {tr('Tampilkan Total Profit ($)', 'Show Total Profit ($)')}
                </span>
                <input
                  type="checkbox"
                  checked={settings.showProfitUsd}
                  onChange={(e) => update({ showProfitUsd: e.target.checked })}
                  className="h-3.5 w-3.5 accent-[#0F172A] dark:accent-[#F2F4F7] rounded cursor-pointer"
                />
              </label>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] text-[#526071] dark:text-[#929BA9]">
                  {tr('Lot Custom', 'Custom Lot')}
                </span>
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-mono-numbers tabular-nums text-[#64748B] dark:text-[#929BA9]">
                    {pipValAtLotLabel}/pip
                  </span>
                  <input
                    type="text"
                    inputMode="decimal"
                    value={lotDraft}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!/^[0-9.,]*$/.test(val)) return;
                      setLotDraft(val);
                      const parsed = Number(val.replace(',', '.'));
                      if (Number.isFinite(parsed) && parsed >= 0.01 && parsed <= 100) {
                        update({ lotSize: Math.round(parsed * 100) / 100 });
                      }
                    }}
                    onBlur={() => commitLotDraft(lotDraft)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        commitLotDraft(lotDraft);
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                    className="w-16 h-7 px-2 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11] text-right font-mono-numbers tabular-nums text-[11px] font-semibold focus:outline-none focus:border-[#0F172A] dark:focus:border-[#F2F4F7]"
                  />
                </div>
              </div>

              {settings.showProfitUsd && previewBucket && previewProfitUsd !== null && (
                <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-[#E4E4E7] dark:border-[#20252D] font-mono-numbers tabular-nums text-[10.5px]">
                  <span className="text-[#526071] dark:text-[#929BA9]">
                    {previewBucket.netPips > 0 ? `+${previewBucket.netPips}` : previewBucket.netPips}p ·{' '}
                    {effectiveLot.toFixed(2)} lot
                  </span>
                  <span
                    className={`font-bold ${
                      previewProfitUsd > 0
                        ? 'text-[#059669] dark:text-[#00A878]'
                        : previewProfitUsd < 0
                          ? 'text-[#E11D48] dark:text-[#E05260]'
                          : 'text-[#526071] dark:text-[#929BA9]'
                    }`}
                  >
                    {formatUsdProfit(previewProfitUsd)}
                  </span>
                </div>
              )}
            </div>

            {/* Layers */}
            <div className="space-y-1.5 pt-3 border-t border-[#E4E4E7] dark:border-[#20252D]">
              <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9] block">
                {tr('Lapisan Chart Micro-Step', 'Micro-Step Chart Layers')}
              </span>
              {(
                [
                  { key: 'showEmaRibbon', label: tr('Garis EMA 8 / EMA 21', 'EMA 8 / EMA 21 Ribbon') },
                  { key: 'showPositionBoxes', label: tr('Kotak Posisi RR', 'RR Position Boxes') },
                  { key: 'showHistoricalClosedBoxes', label: tr('Kotak Historis WIN / SL', 'Historical WIN / SL Boxes') },
                  { key: 'showWrHud', label: tr('Kartu Win Rate Step (HUD)', 'Step Win Rate Card (HUD)') },
                ] as Array<{ key: keyof VelaMicroStepSettings; label: string }>
              ).map((item) => (
                <label
                  key={item.key}
                  className="flex items-center justify-between gap-2 py-1 cursor-pointer"
                >
                  <span className="text-[11px]">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={Boolean(settings[item.key])}
                    onChange={(e) => update({ [item.key]: e.target.checked })}
                    className="h-3.5 w-3.5 accent-[#0F172A] dark:accent-[#F2F4F7] rounded cursor-pointer"
                  />
                </label>
              ))}
            </div>

            {/* Colors & Opacity */}
            <div className="space-y-2.5 pt-3 border-t border-[#E4E4E7] dark:border-[#20252D]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9]">
                  {tr('Warna Area TP', 'TP Area Color')}
                </span>
                <div className="flex items-center gap-1.5">
                  {STEP_TP_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => update({ tpColor: hex })}
                      className={`h-4 w-4 rounded-full border cursor-pointer ${
                        settings.tpColor.toUpperCase() === hex
                          ? 'ring-2 ring-offset-1 ring-[#0F172A] dark:ring-[#F2F4F7] dark:ring-offset-[#101318] border-white'
                          : 'border-[#E4E4E7] dark:border-[#20252D]'
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Micro-Step TP color ${hex}`}
                    />
                  ))}
                  <input
                    type="color"
                    value={settings.tpColor}
                    onChange={(e) => update({ tpColor: e.target.value })}
                    className="h-5 w-6 bg-transparent border-0 p-0 cursor-pointer"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9]">
                  {tr('Warna Area SL', 'SL Area Color')}
                </span>
                <div className="flex items-center gap-1.5">
                  {STEP_SL_PRESETS.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => update({ slColor: hex })}
                      className={`h-4 w-4 rounded-full border cursor-pointer ${
                        settings.slColor.toUpperCase() === hex
                          ? 'ring-2 ring-offset-1 ring-[#0F172A] dark:ring-[#F2F4F7] dark:ring-offset-[#101318] border-white'
                          : 'border-[#E4E4E7] dark:border-[#20252D]'
                      }`}
                      style={{ backgroundColor: hex }}
                      aria-label={`Micro-Step SL color ${hex}`}
                    />
                  ))}
                  <input
                    type="color"
                    value={settings.slColor}
                    onChange={(e) => update({ slColor: e.target.value })}
                    className="h-5 w-6 bg-transparent border-0 p-0 cursor-pointer"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#526071] dark:text-[#929BA9]">
                    {tr('Opacity Area Filled', 'Filled Opacity')}
                  </span>
                  <span className="font-mono-numbers tabular-nums font-medium">
                    {settings.tpFilledOpacity}%
                  </span>
                </div>
                <input
                  type="range"
                  min={30}
                  max={84}
                  step={2}
                  value={settings.tpFilledOpacity}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    update({ tpFilledOpacity: v, slFilledOpacity: Math.max(30, v - 8) });
                  }}
                  className="w-full h-1.5 accent-[#0F172A] dark:accent-[#F2F4F7] cursor-pointer"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#526071] dark:text-[#929BA9]">
                    {tr('Maks Kotak Posisi', 'Max Position Boxes')}
                  </span>
                  <span className="font-mono-numbers tabular-nums font-medium">
                    {settings.maxVisibleSignals}
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={60}
                  step={1}
                  value={settings.maxVisibleSignals}
                  onChange={(e) => update({ maxVisibleSignals: Number(e.target.value) })}
                  className="w-full h-1.5 accent-[#0F172A] dark:accent-[#F2F4F7] cursor-pointer"
                />
              </div>
            </div>

            {/* Reset */}
            <div className="pt-3 border-t border-[#E4E4E7] dark:border-[#20252D]">
              <button
                type="button"
                onClick={onReset}
                className="w-full inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C] text-[11px] font-medium transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5 stroke-[1.75]" />
                <span>
                  {settings.engineProfile === 'CLASSIC_V1'
                    ? tr('Reset V1 Awal ke Default', 'Reset V1 Classic to Defaults')
                    : tr('Reset V2 Aman ke Default', 'Reset V2 Safe to Defaults')}
                </span>
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10.5px] text-[#526071] dark:text-[#929BA9] leading-snug">
                {tr(
                  'Kelola sinyal Micro-Step tanpa mempengaruhi SMC atau SNR.',
                  'Manage Micro-Step signals independently from SMC and SNR.'
                )}
              </p>
              {dismissedCount > 0 && (
                <button
                  type="button"
                  onClick={onRestoreAllSignals}
                  className="shrink-0 h-6 px-2 rounded-md border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] text-[10px] font-medium cursor-pointer whitespace-nowrap"
                >
                  {tr(`Pulihkan (${dismissedCount})`, `Restore (${dismissedCount})`)}
                </button>
              )}
            </div>

            {signals.length === 0 ? (
              <div className="py-8 text-center text-[11px] text-[#526071] dark:text-[#929BA9] border border-dashed border-[#E4E4E7] dark:border-[#20252D] rounded-lg">
                {tr(
                  'Belum ada sinyal Micro-Step di rentang candle ini.',
                  'No Micro-Step signals detected in this candle range.'
                )}
              </div>
            ) : (
              <div className="divide-y divide-[#E4E4E7] dark:divide-[#20252D] rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11]">
                {signals.slice(0, 60).map((sig) => {
                  const statusTone = formatStatusText(sig);
                  const isBuy = sig.direction === 'BUY';
                  const timeTag = Number.isFinite(sig.createdTimeMs)
                    ? new Date(sig.createdTimeMs).toLocaleString(isEn ? 'en-US' : 'id-ID', {
                        timeZone: 'Asia/Jakarta',
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: false,
                      })
                    : '';
                  return (
                    <div
                      key={sig.id}
                      className={`px-2.5 py-2 transition-opacity ${
                        sig.isDismissed ? 'opacity-50' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className={`text-[10.5px] font-bold tracking-tight shrink-0 ${
                              isBuy
                                ? 'text-[#059669] dark:text-[#00A878]'
                                : 'text-[#E11D48] dark:text-[#E05260]'
                            }`}
                          >
                            {sig.direction}
                          </span>
                          <span className="text-[11px] font-medium truncate">{sig.label}</span>
                          {timeTag && (
                            <span className="shrink-0 text-[10px] font-mono-numbers tabular-nums text-[#64748B] dark:text-[#929BA9]">
                              · {timeTag}
                            </span>
                          )}
                        </div>
                        <span
                          className={`shrink-0 text-[10px] font-mono-numbers tabular-nums font-semibold ${statusTone.cls}`}
                        >
                          {statusTone.text}
                        </span>
                      </div>

                      <div className="mt-1.5 flex items-center justify-between gap-2 text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]">
                        <div className="truncate">
                          <span>E {sig.entry}</span>
                          <span className="mx-1">·</span>
                          <span>
                            SL {sig.stopLoss} ({sig.slPips}p)
                          </span>
                          <span className="mx-1">·</span>
                          <span className="text-[#0F172A] dark:text-[#F2F4F7] font-medium">
                            {sig.targetLabel} {sig.activeTarget} ({sig.tpPips}p)
                          </span>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          {!sig.isDismissed && (
                            <button
                              type="button"
                              onClick={() => {
                                onConvertToDrawing(sig);
                                setConvertedId(sig.id);
                                setTimeout(() => setConvertedId(null), 1600);
                              }}
                              title={tr(
                                'Jadikan Drawing Posisi Manual',
                                'Convert to manual Position drawing'
                              )}
                              className={`inline-flex items-center justify-center h-6 w-6 rounded border cursor-pointer transition-colors ${
                                convertedId === sig.id
                                  ? 'border-[#059669] text-[#059669] bg-white dark:bg-[#161A22]'
                                  : 'border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] text-[#526071] dark:text-[#929BA9]'
                              }`}
                            >
                              <MousePointerClick className="h-3 w-3 stroke-[1.75]" />
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() =>
                              sig.isDismissed
                                ? onRestoreSignal(sig.id)
                                : onDismissSignal(sig.id)
                            }
                            title={
                              sig.isDismissed
                                ? tr('Tampilkan kembali', 'Restore signal')
                                : tr('Hapus dari chart', 'Remove from chart')
                            }
                            className={`inline-flex items-center justify-center h-6 w-6 rounded border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] cursor-pointer transition-colors ${
                              sig.isDismissed
                                ? 'text-[#0F172A] dark:text-[#F2F4F7]'
                                : 'text-[#526071] dark:text-[#929BA9] hover:text-[#E11D48]'
                            }`}
                          >
                            {sig.isDismissed ? (
                              <Eye className="h-3 w-3 stroke-[1.75]" />
                            ) : (
                              <Trash2 className="h-3 w-3 stroke-[1.75]" />
                            )}
                          </button>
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
