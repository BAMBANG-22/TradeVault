/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Standalone Settings & Signal Manager popover for the `TradeVault Scalping SNR/SND`
 * native indicator inside Vela Chart. Completely separate from SMC settings.
 */

import React, { useEffect, useState } from 'react';
import {
  Eye,
  MousePointerClick,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import {
  calcUsdProfitForLot,
  clampLotSize,
  formatUsdProfit,
  getPairDollarSpec,
  getPairScalpingProfile,
  resolvePairSlLimits,
  type VelaPositionTargetMode,
  type VelaReplayWrMode,
} from '../../utils/velaSmcSnrIndicator';
import type {
  SnrRegimeFilterMode,
  SnrSessionFilterMode,
  VelaSnrSignal,
  VelaSnrSndSettings,
  VelaSnrSndSnapshot,
} from '../../utils/velaSnrSndIndicator';

export interface VelaSnrSndSettingsPopoverProps {
  settings: VelaSnrSndSettings;
  snapshot: VelaSnrSndSnapshot | null;
  activeTicker?: string;
  isEn: boolean;
  onChange: (next: VelaSnrSndSettings) => void;
  onReset: () => void;
  onDismissSignal: (signalId: string) => void;
  onRestoreSignal: (signalId: string) => void;
  onRestoreAllSignals: () => void;
  onConvertToDrawing: (signal: VelaSnrSignal) => void;
  onClose: () => void;
}

const SNR_TP_PRESETS = ['#00A878', '#059669', '#1769E8', '#334155'];
const SNR_SL_PRESETS = ['#6B7280', '#475569', '#E11D48', '#1E293B'];

export const VelaSnrSndSettingsPopover: React.FC<VelaSnrSndSettingsPopoverProps> = ({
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

  const displayTicker = snapshot?.ticker || activeTicker || 'XAUUSD';
  const pairProfile = getPairScalpingProfile(displayTicker, snapshot?.lastPrice ?? undefined);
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

  const previewBucket = snapshot
    ? snapshot.dismissedCount > 0
      ? snapshot.filteredStats.all
      : snapshot.stats.all
    : null;
  const previewProfitUsd = previewBucket
    ? calcUsdProfitForLot(previewBucket.netProfitUsdPerLot, effectiveLot)
    : null;

  const pairSlLimits = resolvePairSlLimits(pairProfile, settings.maxSlPips);
  const pairMinPips = Math.max(
    pairSlLimits.minSlPips + 2,
    Math.round(pairProfile.defaultMaxSlPips * (40 / 70))
  );
  const pairMaxPips = Math.round(pairProfile.defaultMaxSlPips * (90 / 70));

  const signals = snapshot?.signals ?? [];
  const dismissedCount = snapshot?.dismissedCount ?? 0;

  const update = (patch: Partial<VelaSnrSndSettings>) => {
    onChange({ ...settings, ...patch });
  };

  const commitLotDraft = (raw: string) => {
    const parsed = Number(raw.replace(',', '.'));
    const next = clampLotSize(parsed, effectiveLot);
    setLotDraft(next.toFixed(2));
    if (next !== effectiveLot) update({ lotSize: next });
  };

  const formatStatusText = (sig: VelaSnrSignal) => {
    const usdPart =
      settings.showProfitUsd && sig.profitUsdPerLot !== null
        ? ` · ${formatUsdProfit(calcUsdProfitForLot(sig.profitUsdPerLot, effectiveLot))}`
        : '';
    if (sig.status === 'WIN') {
      const tag =
        sig.splitOutcomeTag === 'TP1_BE'
          ? 'WIN TP1+BE'
          : sig.splitOutcomeTag === 'TP1_FULL'
            ? `WIN TP1+${sig.targetLabel}`
            : 'WIN';
      return {
        text: `${tag} +${sig.rMultiple ?? sig.rr}R${usdPart}`,
        cls: 'text-[#059669] dark:text-[#00A878]',
      };
    }
    if (sig.status === 'LOSS') {
      return { text: `SL -1R${usdPart}`, cls: 'text-[#E11D48] dark:text-[#E05260]' };
    }
    if (sig.status === 'BREAKEVEN') {
      return {
        text: `${sig.splitOutcomeTag === 'TP1_SL' ? 'BE TP1/SL' : 'BE'} 0R${usdPart}`,
        cls: 'text-[#D97706] dark:text-[#F59E0B]',
      };
    }
    if (sig.status === 'RUNNING') {
      return {
        text: sig.splitOutcomeTag === 'TP1_RUN' ? 'TP1 OK · 50%' : 'FILLED',
        cls:
          sig.splitOutcomeTag === 'TP1_RUN'
            ? 'text-[#059669] dark:text-[#00A878]'
            : 'text-[#0F172A] dark:text-[#F2F4F7]',
      };
    }
    return { text: 'PENDING', cls: 'text-[#526071] dark:text-[#929BA9]' };
  };

  return (
    <div
      data-testid="vela-snr-snd-settings-popover"
      role="dialog"
      aria-label={tr('Pengaturan Indikator SNR/SND', 'SNR/SND Indicator Settings')}
      className="absolute top-2 right-2 z-30 w-[calc(100%-1rem)] max-w-[344px] max-h-[calc(100%-1rem)] flex flex-col rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_12px_32px_-8px_rgba(15,23,42,0.14)] dark:shadow-[0_16px_40px_-8px_rgba(0,0,0,0.75)] text-[#0F172A] dark:text-[#F2F4F7] text-xs select-none overflow-hidden animate-in fade-in duration-150"
    >
      {/* Header */}
      <div className="shrink-0 flex items-center justify-between px-4 py-2.5 border-b border-[#E4E4E7] dark:border-[#20252D]">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5 stroke-[1.75] text-[#526071] dark:text-[#929BA9]" />
          <h4 className="text-[13px] font-semibold tracking-tight">
            {tr('Indikator SNR/SND', 'SNR/SND Indicator')}{' '}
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
            {/* Setup Types */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9] block">
                {tr('Jenis Sinyal SNR/SND', 'SNR/SND Setup Types')}
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { key: 'showBounce', label: 'Bounce' },
                    { key: 'showFlip', label: 'RBS / SBR' },
                    { key: 'showSfp', label: 'SFP Sweep' },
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
                  'Berjalan murni terpisah dari SMC: WR, cooldown, & kotak posisi dihitung sendiri.',
                  'Runs completely separate from SMC: independent WR, cooldowns & position boxes.'
                )}
              </p>
            </div>

            {/* Target Mode */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9] block">
                {tr('Target Posisi & Basis WR', 'Target & WR Basis')}
              </span>
              <div className="grid grid-cols-3 p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D]">
                {(
                  [
                    { id: 'TP1', label: 'TP1 (1:1)' },
                    { id: 'TP2', label: 'TP2 (1:2)' },
                    { id: 'TP_MAX', label: 'TP Max (1:3)' },
                  ] as Array<{ id: VelaPositionTargetMode; label: string }>
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => update({ defaultTarget: opt.id })}
                    className={`h-7 rounded-md text-[10.5px] font-medium transition-colors cursor-pointer ${
                      settings.defaultTarget === opt.id
                        ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none'
                        : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Position Management: Single 100% vs Split 50/50 (TP1 + Runner) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9]">
                  {tr('Manajemen Lot & TP', 'Position Management')}
                </span>
                {settings.splitTp1Enabled && settings.defaultTarget === 'TP1' && (
                  <span className="text-[9.5px] font-mono-numbers text-[#D97706] dark:text-[#F59E0B]">
                    {tr('Pilih TP2/Max', 'Use TP2/Max')}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D]">
                {(
                  [
                    { id: 'SINGLE', enabled: false, label: tr('Single 100%', 'Single 100%') },
                    { id: 'SPLIT', enabled: true, label: tr('Split 50/50 (TP1)', 'Split 50/50 (TP1)') },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    data-testid={`vela-snr-split-${opt.id.toLowerCase()}`}
                    onClick={() => update({ splitTp1Enabled: opt.enabled })}
                    className={`h-7 rounded-md text-[10.5px] font-medium transition-colors cursor-pointer ${
                      Boolean(settings.splitTp1Enabled) === opt.enabled
                        ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none'
                        : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
              <p className="text-[10px] text-[#64748B] dark:text-[#929BA9] leading-snug">
                {tr(
                  `Tutup ${(effectiveLot * 0.5).toFixed(2)} lot di TP1 (+1R), sisa ${(effectiveLot * 0.5).toFixed(2)} lot lanjut ${settings.defaultTarget === 'TP_MAX' ? 'TP Max' : 'TP2'} · BE +1.5R kunci +0.5R.`,
                  `Close ${(effectiveLot * 0.5).toFixed(2)} lot at TP1 (+1R), run ${(effectiveLot * 0.5).toFixed(2)} lot to ${settings.defaultTarget === 'TP_MAX' ? 'TP Max' : 'TP2'} · +1.5R BE locks +0.5R.`
                )}
              </p>
            </div>

            {/* Option B: Multi-Setup Concurrent Capacity (OFF / 2x / 3x) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9]">
                  {tr('Multi-Setup Aktif (Opsi B)', 'Concurrent Setups (Option B)')}
                </span>
                <span className="text-[9.5px] font-mono-numbers text-[#64748B] dark:text-[#929BA9]">
                  {settings.multiSetupEnabled
                    ? tr(`Maks ${settings.maxConcurrentSetups}x`, `Max ${settings.maxConcurrentSetups}x`)
                    : tr('Terkunci 1x', 'Single Lock')}
                </span>
              </div>
              <div className="grid grid-cols-3 p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D]">
                {(
                  [
                    { id: 'OFF', enabled: false, max: settings.maxConcurrentSetups, label: tr('OFF (1x)', 'OFF (1x)') },
                    { id: '2X', enabled: true, max: 2, label: 'Multi 2x' },
                    { id: '3X', enabled: true, max: 3, label: 'Multi 3x' },
                  ] as const
                ).map((opt) => {
                  const isActive =
                    opt.enabled === false
                      ? !settings.multiSetupEnabled
                      : settings.multiSetupEnabled && settings.maxConcurrentSetups === opt.max;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`vela-snr-multi-${opt.id.toLowerCase()}`}
                      onClick={() =>
                        update({
                          multiSetupEnabled: opt.enabled,
                          ...(opt.enabled ? { maxConcurrentSetups: opt.max } : {}),
                        })
                      }
                      className={`h-7 rounded-md text-[10.5px] font-medium transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none'
                          : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
              <p className="text-[10px] text-[#64748B] dark:text-[#929BA9] leading-snug">
                {settings.multiSetupEnabled
                  ? tr(
                      `Opsi B ON: maks ${settings.maxConcurrentSetups} setup paralel · beda zona S/R, jarak minimal harga & jeda 3 candle.`,
                      `Option B ON: up to ${settings.maxConcurrentSetups} parallel setups · distinct S/R zones, min price gap & 3-bar gap.`
                    )
                  : tr(
                      'OFF: mode default 1 posisi aktif sampai selesai (hasil sinyal sebelumnya tetap utuh 100%).',
                      'OFF: default single-position lock until trade closes (preserves prior signals 100%).'
                    )}
              </p>
            </div>

            {/* Min Touches */}
            <div className="space-y-1.5">
              <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9] block">
                {tr('Minimal Sentuhan Zona (Validasi)', 'Minimum Zone Touches')}
              </span>
              <div className="grid grid-cols-4 gap-1">
                {[2, 3, 4, 5].map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => update({ minTouches: cnt })}
                    className={`h-7 rounded-md border font-mono-numbers text-[11px] font-medium transition-colors cursor-pointer ${
                      settings.minTouches === cnt
                        ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                        : 'border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11] text-[#526071] dark:text-[#929BA9]'
                    }`}
                  >
                    {cnt}x+
                  </button>
                ))}
              </div>
            </div>

            {/* Regime & Session Filters */}
            <div className="space-y-2 pt-3 border-t border-[#E4E4E7] dark:border-[#20252D]">
              <div className="space-y-1.5">
                <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9] block">
                  {tr('Filter Regime Market', 'Market Regime Filter')}
                </span>
                <div className="grid grid-cols-2 p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D]">
                  {(
                    [
                      { id: 'ALL', label: tr('Semua Regime', 'All Regimes') },
                      { id: 'SIDEWAYS_ONLY', label: tr('Sideways Saja', 'Sideways Only') },
                    ] as Array<{ id: SnrRegimeFilterMode; label: string }>
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => update({ regimeFilter: opt.id })}
                      className={`h-7 rounded-md text-[10.5px] font-medium transition-colors cursor-pointer ${
                        settings.regimeFilter === opt.id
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
                  {tr('Filter Sesi', 'Session Filter')}
                </span>
                <div className="grid grid-cols-3 p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D]">
                  {(
                    [
                      { id: 'OFF', label: tr('Mati', 'Off') },
                      { id: 'ROLLOVER_ONLY', label: 'Rollover' },
                      { id: 'SKIP_ASIA', label: tr('Skip Asia', 'Skip Asia') },
                    ] as Array<{ id: SnrSessionFilterMode; label: string }>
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

            {/* Execution Parameters */}
            <div className="space-y-2 pt-3 border-t border-[#E4E4E7] dark:border-[#20252D]">
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#526071] dark:text-[#929BA9]">
                    {tr(`Maks SL (${displayTicker})`, `Max SL (${displayTicker})`)}
                  </span>
                  <span className="font-mono-numbers tabular-nums font-semibold">
                    {pairSlLimits.requestedMaxSlPips}p{' '}
                    <span className="font-normal text-[#64748B] dark:text-[#929BA9]">
                      ({pairSlLimits.ratioPct}%)
                    </span>
                  </span>
                </div>
                <input
                  type="range"
                  min={40}
                  max={90}
                  step={5}
                  value={settings.maxSlPips}
                  onChange={(e) => update({ maxSlPips: Number(e.target.value) })}
                  className="w-full h-1.5 accent-[#0F172A] dark:accent-[#F2F4F7] cursor-pointer"
                />
                <div className="flex items-center justify-between text-[9.5px] font-mono-numbers tabular-nums text-[#64748B] dark:text-[#929BA9]">
                  <span>{pairMinPips}p</span>
                  <span>{pairProfile.defaultMaxSlPips}p (100%)</span>
                  <span>{pairMaxPips}p</span>
                </div>
              </div>

              <label className="flex items-center justify-between gap-2 py-0.5 cursor-pointer">
                <span className="text-[11px]">
                  {tr('Auto-Breakeven (+1.5R → Entry)', 'Auto-Breakeven (+1.5R → Entry)')}
                </span>
                <input
                  type="checkbox"
                  checked={settings.autoBreakeven}
                  onChange={(e) => update({ autoBreakeven: e.target.checked })}
                  className="h-3.5 w-3.5 accent-[#0F172A] dark:accent-[#F2F4F7] rounded cursor-pointer"
                />
              </label>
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
                {tr('Lapisan Chart SNR', 'SNR Chart Layers')}
              </span>
              {(
                [
                  { key: 'showSnrZones', label: tr('Zona S/R & RBS/SBR', 'S/R & RBS/SBR Zones') },
                  { key: 'showPositionBoxes', label: tr('Kotak Posisi RR', 'RR Position Boxes') },
                  { key: 'showHistoricalClosedBoxes', label: tr('Kotak Historis WIN / SL', 'Historical WIN / SL Boxes') },
                  { key: 'showWrHud', label: tr('Kartu Win Rate SNR (HUD)', 'SNR Win Rate Card (HUD)') },
                ] as Array<{ key: keyof VelaSnrSndSettings; label: string }>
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

            {/* Colors */}
            <div className="space-y-2.5 pt-3 border-t border-[#E4E4E7] dark:border-[#20252D]">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#526071] dark:text-[#929BA9]">
                  {tr('Warna Area TP', 'TP Area Color')}
                </span>
                <div className="flex items-center gap-1.5">
                  {SNR_TP_PRESETS.map((hex) => (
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
                      aria-label={`SNR TP color ${hex}`}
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
                  {SNR_SL_PRESETS.map((hex) => (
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
                      aria-label={`SNR SL color ${hex}`}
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

              {/* Filled Opacity Slider */}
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
                  min={32}
                  max={82}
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
                <span>{tr('Reset SNR ke Default', 'Reset SNR to Defaults')}</span>
              </button>
            </div>
          </>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[10.5px] text-[#526071] dark:text-[#929BA9] leading-snug">
                {tr(
                  'Kelola sinyal SNR/SND tanpa mempengaruhi sinyal SMC.',
                  'Manage SNR/SND signals independently from SMC.'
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
                  'Belum ada sinyal SNR di rentang candle ini.',
                  'No SNR signals detected in this candle range.'
                )}
              </div>
            ) : (
              <div className="divide-y divide-[#E4E4E7] dark:divide-[#20252D] rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11]">
                {signals.slice(0, 50).map((sig) => {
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
                            {sig.targetLabel} {sig.activeTarget}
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
