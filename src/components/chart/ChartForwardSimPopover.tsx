/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Minimalist Chart-Integrated Simulation Popover for XAUUSD (MT5) & BTC (Exchange).
 * Reads directly from chart indicator snapshots + window ledger without touching Backtest or Journal.
 */

import React, { useMemo, useState } from 'react';
import { Bitcoin, RotateCcw, X } from 'lucide-react';
import {
  calcUsdProfitForLot,
  clampLotSize,
  formatUsdProfit,
  type VelaSmcSnrSnapshot,
  type VelaTrackedSignal,
} from '../../utils/velaSmcSnrIndicator';
import type { VelaSnrSignal, VelaSnrSndSnapshot } from '../../utils/velaSnrSndIndicator';
import {
  formatUsdt,
  simulateCryptoFuturesWallet,
  type VelaCryptoSignal,
  type VelaCryptoVwapFibSettings,
  type VelaCryptoVwapFibSnapshot,
} from '../../utils/velaCryptoVwapFibIndicator';
import {
  isConfirmedInSimWindows,
  resolveSignalBarDurationMs,
  type BtcSimModeState,
  type XauSimEngineMode,
  type XauSimModeState,
} from '../../utils/forwardSimWindows';

export interface ChartForwardSimPopoverProps {
  mode: 'XAU' | 'BTC';
  isEn: boolean;
  onClose: () => void;
  activeTickerMatches: boolean;
  onFocusInstrument?: () => void;
  // XAU props
  xauState?: XauSimModeState;
  smcSnapshot?: VelaSmcSnrSnapshot | null;
  snrSnapshot?: VelaSnrSndSnapshot | null;
  smcLotSize?: number;
  snrLotSize?: number;
  onToggleXauSim?: (enabled: boolean) => void;
  onChangeXauEngineMode?: (engineMode: XauSimEngineMode) => void;
  onResetXauSim?: () => void;
  // BTC props
  btcState?: BtcSimModeState;
  cryptoSnapshot?: VelaCryptoVwapFibSnapshot | null;
  cryptoSettings?: VelaCryptoVwapFibSettings;
  onToggleBtcSim?: (enabled: boolean) => void;
  onResetBtcSim?: () => void;
}

interface UnifiedSimRow {
  id: string;
  tag: string;
  direction: 'BUY' | 'SELL';
  status: string;
  entry: number;
  stopLoss: number;
  target: number;
  createdTimeMs: number;
  closedTimeMs: number | null;
  detailPrimary: string;
  pnlNum: number | null;
  pnlText: string;
}

function formatWibShort(ms: number): string {
  try {
    return new Date(ms).toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      timeZone: 'Asia/Jakarta',
    });
  } catch {
    return '';
  }
}

function statusToneClass(status: string): string {
  if (status === 'WIN') return 'text-[#059669] dark:text-[#00A878]';
  if (status === 'LOSS') return 'text-[#E11D48] dark:text-[#E05260]';
  if (status === 'BREAKEVEN') return 'text-[#D97706] dark:text-[#F59E0B]';
  if (status === 'RUNNING') return 'text-[#1769E8] dark:text-[#60A5FA]';
  return 'text-[#526071] dark:text-[#929BA9]';
}

function mergeXauDisplaySignals(
  state: XauSimModeState,
  smcSnapshot?: VelaSmcSnrSnapshot | null,
  snrSnapshot?: VelaSnrSndSnapshot | null
): { smc: VelaTrackedSignal[]; snr: VelaSnrSignal[] } {
  const excluded = new Set(state.excludedSignalIds);

  const smcById = new Map<string, VelaTrackedSignal>();
  if (state.engineMode !== 'SNR') {
    for (const s of state.archivedSmcSignals) {
      if (
        isConfirmedInSimWindows(
          s.id,
          s.createdTimeMs,
          resolveSignalBarDurationMs(s.sourceTfLabel, 5 * 60_000),
          state.windows,
          excluded
        )
      ) {
        smcById.set(s.id, s);
      }
    }
    if (state.enabled && smcSnapshot?.isSimMode) {
      for (const s of smcSnapshot.signals) {
        if (s.origin === 'CHART_ENGINE') smcById.set(s.id, s);
      }
    }
  }

  const snrById = new Map<string, VelaSnrSignal>();
  if (state.engineMode !== 'SMC') {
    for (const s of state.archivedSnrSignals) {
      if (
        isConfirmedInSimWindows(
          s.id,
          s.createdTimeMs,
          resolveSignalBarDurationMs(s.sourceTfLabel, 5 * 60_000),
          state.windows,
          excluded
        )
      ) {
        snrById.set(s.id, s);
      }
    }
    if (state.enabled && snrSnapshot?.isSimMode) {
      for (const s of snrSnapshot.signals) {
        snrById.set(s.id, s);
      }
    }
  }

  return {
    smc: Array.from(smcById.values()).sort((a, b) => b.createdTimeMs - a.createdTimeMs),
    snr: Array.from(snrById.values()).sort((a, b) => b.createdTimeMs - a.createdTimeMs),
  };
}

function mergeBtcDisplaySignals(
  state: BtcSimModeState,
  cryptoSnapshot?: VelaCryptoVwapFibSnapshot | null
): VelaCryptoSignal[] {
  const excluded = new Set(state.excludedSignalIds);
  const byId = new Map<string, VelaCryptoSignal>();

  for (const s of state.archivedCryptoSignals) {
    if (
      isConfirmedInSimWindows(
        s.id,
        s.createdTimeMs,
        resolveSignalBarDurationMs(s.sourceTfLabel, 30 * 60_000),
        state.windows,
        excluded
      )
    ) {
      byId.set(s.id, s);
    }
  }
  if (state.enabled && cryptoSnapshot?.isSimMode) {
    for (const s of cryptoSnapshot.signals) {
      byId.set(s.id, s);
    }
  }

  return Array.from(byId.values()).sort((a, b) => b.createdTimeMs - a.createdTimeMs);
}

export const ChartForwardSimPopover: React.FC<ChartForwardSimPopoverProps> = ({
  mode,
  isEn,
  onClose,
  activeTickerMatches,
  onFocusInstrument,
  xauState,
  smcSnapshot,
  snrSnapshot,
  smcLotSize = 0.1,
  snrLotSize = 0.1,
  onToggleXauSim,
  onChangeXauEngineMode,
  onResetXauSim,
  btcState,
  cryptoSnapshot,
  cryptoSettings,
  onToggleBtcSim,
  onResetBtcSim,
}) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const tr = (idText: string, enText: string) => (isEn ? enText : idText);

  const isXau = mode === 'XAU';
  const enabled = isXau ? Boolean(xauState?.enabled) : Boolean(btcState?.enabled);
  const hasHistory = isXau
    ? Boolean(
        xauState &&
          (xauState.windows.length > 0 ||
            xauState.archivedSmcSignals.length > 0 ||
            xauState.archivedSnrSignals.length > 0)
      )
    : Boolean(btcState && (btcState.windows.length > 0 || btcState.archivedCryptoSignals.length > 0));

  const xauData = useMemo(() => {
    if (!isXau || !xauState) return null;
    const { smc, snr } = mergeXauDisplaySignals(xauState, smcSnapshot, snrSnapshot);
    const effSmcLot = clampLotSize(smcLotSize, 0.1);
    const effSnrLot = clampLotSize(snrLotSize, 0.1);

    let wins = 0;
    let losses = 0;
    let be = 0;
    let running = 0;
    let pending = 0;
    let netR = 0;
    let netPips = 0;
    let netUsd = 0;

    const rows: UnifiedSimRow[] = [];

    for (const s of smc) {
      if (s.status === 'WIN') wins++;
      else if (s.status === 'LOSS') losses++;
      else if (s.status === 'BREAKEVEN') be++;
      else if (s.status === 'RUNNING') running++;
      else if (s.status === 'PENDING') pending++;

      const usd =
        s.profitUsdPerLot !== null && (s.status === 'WIN' || s.status === 'LOSS' || s.status === 'BREAKEVEN')
          ? calcUsdProfitForLot(s.profitUsdPerLot, effSmcLot)
          : null;
      if (s.status === 'WIN' || s.status === 'LOSS' || s.status === 'BREAKEVEN') {
        netR += s.rMultiple ?? 0;
        netPips += s.pips ?? 0;
        netUsd += usd ?? 0;
      }

      rows.push({
        id: `smc_${s.id}`,
        tag: `SMC · ${effSmcLot.toFixed(2)}L${s.splitOutcomeTag ? ' · 50/50' : ''}`,
        direction: s.direction,
        status: s.status,
        entry: s.entry,
        stopLoss: s.stopLoss,
        target: s.activeTarget,
        createdTimeMs: s.createdTimeMs,
        closedTimeMs: s.closedTimeMs,
        detailPrimary: `SL ${s.slPips}p · 1:${s.rr}`,
        pnlNum: usd,
        pnlText:
          usd !== null
            ? `${s.splitOutcomeTag === 'TP1_BE' ? 'TP1+BE ' : ''}${formatUsdProfit(usd)} (${(s.rMultiple ?? 0) >= 0 ? '+' : ''}${(s.rMultiple ?? 0).toFixed(2).replace(/\.00$/, '.0')}R)`
            : s.status === 'RUNNING'
              ? s.splitOutcomeTag === 'TP1_RUN'
                ? tr('TP1 OK · Run 50%', 'TP1 OK · Run 50%')
                : tr('Aktif', 'Active')
              : 'Pending',
      });
    }

    for (const s of snr) {
      if (s.status === 'WIN') wins++;
      else if (s.status === 'LOSS') losses++;
      else if (s.status === 'BREAKEVEN') be++;
      else if (s.status === 'RUNNING') running++;
      else if (s.status === 'PENDING') pending++;

      const usd =
        s.profitUsdPerLot !== null && (s.status === 'WIN' || s.status === 'LOSS' || s.status === 'BREAKEVEN')
          ? calcUsdProfitForLot(s.profitUsdPerLot, effSnrLot)
          : null;
      if (s.status === 'WIN' || s.status === 'LOSS' || s.status === 'BREAKEVEN') {
        netR += s.rMultiple ?? 0;
        netPips += s.pips ?? 0;
        netUsd += usd ?? 0;
      }

      rows.push({
        id: `snr_${s.id}`,
        tag: `SNR · ${effSnrLot.toFixed(2)}L${s.splitOutcomeTag ? ' · 50/50' : ''}`,
        direction: s.direction,
        status: s.status,
        entry: s.entry,
        stopLoss: s.stopLoss,
        target: s.activeTarget,
        createdTimeMs: s.createdTimeMs,
        closedTimeMs: s.closedTimeMs,
        detailPrimary: `SL ${s.slPips}p · 1:${s.rr}`,
        pnlNum: usd,
        pnlText:
          usd !== null
            ? `${s.splitOutcomeTag === 'TP1_BE' ? 'TP1+BE ' : ''}${formatUsdProfit(usd)} (${(s.rMultiple ?? 0) >= 0 ? '+' : ''}${(s.rMultiple ?? 0).toFixed(2).replace(/\.00$/, '.0')}R)`
            : s.status === 'RUNNING'
              ? s.splitOutcomeTag === 'TP1_RUN'
                ? tr('TP1 OK · Run 50%', 'TP1 OK · Run 50%')
                : tr('Aktif', 'Active')
              : 'Pending',
      });
    }

    rows.sort((a, b) => {
      const aActive = a.status === 'RUNNING' || a.status === 'PENDING' ? 1 : 0;
      const bActive = b.status === 'RUNNING' || b.status === 'PENDING' ? 1 : 0;
      if (aActive !== bActive) return bActive - aActive;
      return b.createdTimeMs - a.createdTimeMs;
    });

    const resolved = wins + losses;
    const winRatePct = resolved > 0 ? Number(((wins / resolved) * 100).toFixed(1)) : null;

    return {
      wins,
      losses,
      be,
      running,
      pending,
      netR: Number(netR.toFixed(2)),
      netPips: Math.round(netPips),
      netUsd: Number(netUsd.toFixed(2)),
      winRatePct,
      effSmcLot,
      effSnrLot,
      rows,
    };
  }, [isXau, xauState, smcSnapshot, snrSnapshot, smcLotSize, snrLotSize, isEn]);

  const btcData = useMemo(() => {
    if (isXau || !btcState || !cryptoSettings) return null;
    const signals = mergeBtcDisplaySignals(btcState, cryptoSnapshot);
    const wallet = simulateCryptoFuturesWallet({
      signals,
      settings: cryptoSettings,
      includeDismissed: true,
    });

    let running = 0;
    let pending = 0;
    let wins = 0;
    let losses = 0;
    let be = 0;
    let netR = 0;

    for (const s of signals) {
      if (s.status === 'WIN') wins++;
      else if (s.status === 'LOSS') losses++;
      else if (s.status === 'BREAKEVEN') be++;
      else if (s.status === 'RUNNING') running++;
      else if (s.status === 'PENDING') pending++;
      if (s.rMultiple !== null && (s.status === 'WIN' || s.status === 'LOSS' || s.status === 'BREAKEVEN')) {
        netR += s.rMultiple;
      }
    }

    const rows: UnifiedSimRow[] = signals.map((s) => {
      const simTrade = wallet.perSignalPnl.get(s.id);
      const isClosed = s.status === 'WIN' || s.status === 'LOSS' || s.status === 'BREAKEVEN';
      const pnlUsdt = isClosed && simTrade ? simTrade.netPnlUsdt : null;
      return {
        id: s.id,
        tag: `${s.orderKind === 'LIMIT' ? 'LMT' : 'MKT'} · ${cryptoSettings.maxLeverage}x`,
        direction: s.direction,
        status: s.status,
        entry: s.entry,
        stopLoss: s.stopLoss,
        target: s.activeTarget,
        createdTimeMs: s.createdTimeMs,
        closedTimeMs: s.closedTimeMs,
        detailPrimary: `SL ${s.slPct}% · 1:${s.rr}`,
        pnlNum: pnlUsdt,
        pnlText:
          pnlUsdt !== null
            ? `${formatUsdt(pnlUsdt)} (${(s.rMultiple ?? 0) >= 0 ? '+' : ''}${(s.rMultiple ?? 0).toFixed(2)}R)`
            : s.status === 'RUNNING'
              ? tr('Aktif', 'Active')
              : 'Pending',
      };
    });

    rows.sort((a, b) => {
      const aActive = a.status === 'RUNNING' || a.status === 'PENDING' ? 1 : 0;
      const bActive = b.status === 'RUNNING' || b.status === 'PENDING' ? 1 : 0;
      if (aActive !== bActive) return bActive - aActive;
      return b.createdTimeMs - a.createdTimeMs;
    });

    const resolved = wins + losses;
    const winRatePct = resolved > 0 ? Number(((wins / resolved) * 100).toFixed(1)) : null;

    return {
      wins,
      losses,
      be,
      running,
      pending,
      netR: Number(netR.toFixed(2)),
      winRatePct,
      wallet,
      rows,
    };
  }, [isXau, btcState, cryptoSnapshot, cryptoSettings, isEn]);

  const rows = isXau ? (xauData?.rows ?? []) : (btcData?.rows ?? []);
  const activeCount = isXau
    ? (xauData?.running ?? 0) + (xauData?.pending ?? 0)
    : (btcData?.running ?? 0) + (btcData?.pending ?? 0);

  return (
    <div
      data-testid={isXau ? 'xau-sim-popover' : 'btc-sim-popover'}
      className="w-[332px] max-w-[calc(100vw-20px)] rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_12px_36px_rgba(15,23,42,0.12)] dark:shadow-[0_16px_42px_rgba(0,0,0,0.65)] text-[#0F172A] dark:text-[#F2F4F7] overflow-hidden text-[11px]"
    >
      {/* Header */}
      <div className="px-3.5 py-2.5 border-b border-[#E4E4E7] dark:border-[#20252D] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {isXau ? (
            <span
              className={`w-2 h-2 rounded-[2px] shrink-0 ${
                enabled ? 'bg-[#059669] dark:bg-[#00A878]' : 'bg-[#94A3B8]'
              }`}
            />
          ) : (
            <Bitcoin
              className={`h-3.5 w-3.5 stroke-[1.9] shrink-0 ${
                enabled ? 'text-[#F59E0B]' : 'text-[#64748B] dark:text-[#929BA9]'
              }`}
            />
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 font-semibold text-[12px] tracking-[-0.01em] truncate">
              <span>{isXau ? 'Simulasi XAUUSD' : 'Simulasi BTC'}</span>
              <span className="text-[10px] font-normal text-[#526071] dark:text-[#929BA9]">
                · {enabled ? tr('Aktif', 'On') : tr('Nonaktif', 'Off')}
              </span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={tr('Tutup panel simulasi', 'Close simulation panel')}
          className="inline-flex items-center justify-center h-6 w-6 rounded-md text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] transition-colors cursor-pointer shrink-0"
        >
          <X className="h-3.5 w-3.5 stroke-[1.75]" />
        </button>
      </div>

      <div className="p-3.5 space-y-3">
        {/* Primary ON / OFF Control + Instrument Focus Hint */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid={isXau ? 'xau-sim-toggle-btn' : 'btc-sim-toggle-btn'}
            onClick={() => {
              setConfirmReset(false);
              if (isXau) onToggleXauSim?.(!enabled);
              else onToggleBtcSim?.(!enabled);
            }}
            className={`flex-1 h-8 px-3 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
              enabled
                ? 'bg-[#0F172A] text-white hover:bg-[#1E293B] dark:bg-[#F2F4F7] dark:text-[#050607] dark:hover:bg-white'
                : 'border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C]'
            }`}
          >
            {enabled
              ? tr('Matikan Simulasi (Kembali Backtest)', 'Turn Off Sim (Restore Backtest)')
              : hasHistory
                ? tr('Lanjutkan Simulasi', 'Resume Simulation')
                : tr('Aktifkan Simulasi', 'Turn On Simulation')}
          </button>
          {!activeTickerMatches && onFocusInstrument && (
            <button
              type="button"
              onClick={onFocusInstrument}
              className="h-8 px-2.5 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] text-[10.5px] font-medium text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] transition-colors cursor-pointer shrink-0"
            >
              {isXau ? 'Chart XAU' : 'Chart BTC'}
            </button>
          )}
        </div>

        {/* Concise Mechanics Note */}
        <p className="text-[10px] leading-relaxed text-[#526071] dark:text-[#929BA9]">
          {tr(
            'Saat aktif, histori backtest di chart disembunyikan. Setup yang sudah berjalan sebelum ON tidak diambil — simulasi menunggu setup baru berikutnya agar identik dengan backtest. Mematikan simulasi menyimpan histori yang sudah masuk.',
            'While active, historical backtest boxes are hidden. Setups already active before turning ON are skipped so simulation waits for the next new setup matching backtest. Turning OFF keeps recorded history.'
          )}
        </p>

        {/* XAU Engine Selector (SMC + SNR | SMC | SNR) */}
        {isXau && xauState && onChangeXauEngineMode && (
          <div className="grid grid-cols-3 gap-0.5 p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#0B0D11] border border-[#E4E4E7] dark:border-[#20252D]">
            {(
              [
                { id: 'BOTH', label: 'SMC + SNR' },
                { id: 'SMC', label: 'SMC' },
                { id: 'SNR', label: 'SNR' },
              ] as Array<{ id: XauSimEngineMode; label: string }>
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeXauEngineMode(opt.id)}
                className={`h-6 rounded-md text-[10px] font-medium transition-colors cursor-pointer ${
                  xauState.engineMode === opt.id
                    ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none'
                    : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        )}

        {/* 4-Cell Summary Grid */}
        {isXau && xauData ? (
          <div className="grid grid-cols-2 gap-px rounded-lg overflow-hidden border border-[#E4E4E7] dark:border-[#20252D] bg-[#E4E4E7] dark:bg-[#20252D]">
            <div className="bg-[#FAFAFA] dark:bg-[#0B0D11] px-2.5 py-2">
              <div className="text-[9.5px] text-[#526071] dark:text-[#929BA9]">Win Rate</div>
              <div className="text-[13px] font-mono-numbers tabular-nums font-semibold">
                {xauData.winRatePct !== null ? `${xauData.winRatePct.toFixed(1)}%` : '—'}
              </div>
            </div>
            <div className="bg-[#FAFAFA] dark:bg-[#0B0D11] px-2.5 py-2">
              <div className="text-[9.5px] text-[#526071] dark:text-[#929BA9]">W / L / BE</div>
              <div className="text-[13px] font-mono-numbers tabular-nums font-semibold">
                {xauData.wins} / {xauData.losses} / {xauData.be}
              </div>
            </div>
            <div className="bg-[#FAFAFA] dark:bg-[#0B0D11] px-2.5 py-2">
              <div className="text-[9.5px] text-[#526071] dark:text-[#929BA9]">Net R · Pips</div>
              <div
                className={`text-[12px] font-mono-numbers tabular-nums font-semibold ${
                  xauData.netR > 0
                    ? 'text-[#059669] dark:text-[#00A878]'
                    : xauData.netR < 0
                      ? 'text-[#E11D48] dark:text-[#E05260]'
                      : ''
                }`}
              >
                {xauData.netR >= 0 ? `+${xauData.netR}` : xauData.netR}R ·{' '}
                {xauData.netPips >= 0 ? `+${xauData.netPips}` : xauData.netPips}p
              </div>
            </div>
            <div className="bg-[#FAFAFA] dark:bg-[#0B0D11] px-2.5 py-2">
              <div className="text-[9.5px] text-[#526071] dark:text-[#929BA9]">
                MT5 · {xauData.effSmcLot.toFixed(2)}L
              </div>
              <div
                className={`text-[12px] font-mono-numbers tabular-nums font-semibold ${
                  xauData.netUsd > 0
                    ? 'text-[#059669] dark:text-[#00A878]'
                    : xauData.netUsd < 0
                      ? 'text-[#E11D48] dark:text-[#E05260]'
                      : ''
                }`}
              >
                {formatUsdProfit(xauData.netUsd)}
              </div>
            </div>
          </div>
        ) : btcData && cryptoSettings ? (
          <div className="grid grid-cols-2 gap-px rounded-lg overflow-hidden border border-[#E4E4E7] dark:border-[#20252D] bg-[#E4E4E7] dark:bg-[#20252D]">
            <div className="bg-[#FAFAFA] dark:bg-[#0B0D11] px-2.5 py-2">
              <div className="text-[9.5px] text-[#526071] dark:text-[#929BA9]">Win Rate</div>
              <div className="text-[13px] font-mono-numbers tabular-nums font-semibold">
                {btcData.winRatePct !== null ? `${btcData.winRatePct.toFixed(1)}%` : '—'}
              </div>
            </div>
            <div className="bg-[#FAFAFA] dark:bg-[#0B0D11] px-2.5 py-2">
              <div className="text-[9.5px] text-[#526071] dark:text-[#929BA9]">W / L / BE</div>
              <div className="text-[13px] font-mono-numbers tabular-nums font-semibold">
                {btcData.wins} / {btcData.losses} / {btcData.be}
              </div>
            </div>
            <div className="bg-[#FAFAFA] dark:bg-[#0B0D11] px-2.5 py-2">
              <div className="text-[9.5px] text-[#526071] dark:text-[#929BA9]">
                {tr('Saldo', 'Equity')} · {cryptoSettings.maxLeverage}x
              </div>
              <div className="text-[12px] font-mono-numbers tabular-nums font-semibold">
                ${btcData.wallet.endingEquityUsdt.toFixed(2)}
              </div>
            </div>
            <div className="bg-[#FAFAFA] dark:bg-[#0B0D11] px-2.5 py-2">
              <div className="text-[9.5px] text-[#526071] dark:text-[#929BA9]">
                Net USDT · {btcData.netR >= 0 ? `+${btcData.netR}` : btcData.netR}R
              </div>
              <div
                className={`text-[12px] font-mono-numbers tabular-nums font-semibold ${
                  btcData.wallet.netProfitUsdt > 0
                    ? 'text-[#059669] dark:text-[#00A878]'
                    : btcData.wallet.netProfitUsdt < 0
                      ? 'text-[#E11D48] dark:text-[#E05260]'
                      : ''
                }`}
              >
                {formatUsdt(btcData.wallet.netProfitUsdt)} ({btcData.wallet.roiPct >= 0 ? '+' : ''}
                {btcData.wallet.roiPct.toFixed(1)}%)
              </div>
            </div>
          </div>
        ) : null}

        {/* Trade Ledger (Ongoing + Settled Sim Trades Only) */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[10px] text-[#526071] dark:text-[#929BA9]">
            <span className="font-medium">
              {tr('Daftar Setup Simulasi', 'Simulation Setups')} ({rows.length})
            </span>
            <span className="font-mono-numbers tabular-nums">
              {activeCount > 0 ? `${activeCount} On Going` : tr('Menunggu setup baru', 'Awaiting next setup')}
            </span>
          </div>

          <div className="max-h-48 overflow-y-auto rounded-lg border border-[#E4E4E7] dark:border-[#20252D] divide-y divide-[#E4E4E7]/70 dark:divide-[#20252D]/70 bg-[#FAFAFA] dark:bg-[#0B0D11]">
            {rows.length === 0 ? (
              <div className="px-3 py-4 text-center text-[10.5px] text-[#526071] dark:text-[#929BA9]">
                {enabled
                  ? tr(
                      'Belum ada setup baru sejak simulasi diaktifkan.',
                      'No new setup confirmed since simulation was turned on.'
                    )
                  : tr(
                      'Belum ada riwayat simulasi tersimpan.',
                      'No saved simulation history yet.'
                    )}
              </div>
            ) : (
              rows.map((r) => (
                <div key={r.id} className="px-2.5 py-2 space-y-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`font-semibold text-[10px] ${
                          r.direction === 'BUY'
                            ? 'text-[#059669] dark:text-[#00A878]'
                            : 'text-[#E11D48] dark:text-[#E05260]'
                        }`}
                      >
                        {r.direction}
                      </span>
                      <span className="text-[10px] text-[#526071] dark:text-[#929BA9] truncate">
                        {r.tag}
                      </span>
                    </div>
                    <span className={`font-mono-numbers tabular-nums font-semibold text-[10px] ${statusToneClass(r.status)}`}>
                      {r.status}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 font-mono-numbers tabular-nums text-[10px] text-[#0F172A] dark:text-[#F2F4F7]">
                    <span className="truncate">
                      E {r.entry} · SL {r.stopLoss} · TP {r.target}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 text-[9.5px] text-[#526071] dark:text-[#929BA9] font-mono-numbers tabular-nums">
                    <span>
                      {formatWibShort(r.createdTimeMs)} · {r.detailPrimary}
                    </span>
                    <span
                      className={`font-medium ${
                        r.pnlNum !== null
                          ? r.pnlNum > 0
                            ? 'text-[#059669] dark:text-[#00A878]'
                            : r.pnlNum < 0
                              ? 'text-[#E11D48] dark:text-[#E05260]'
                              : ''
                          : statusToneClass(r.status)
                      }`}
                    >
                      {r.pnlText}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Footer: Settings mirror info + 2-Step Reset */}
        <div className="pt-2 border-t border-[#E4E4E7] dark:border-[#20252D] flex items-center justify-between gap-2">
          <span className="text-[9.5px] text-[#526071] dark:text-[#929BA9] truncate">
            {isXau
              ? tr('Lot/SL/TP ikut setting indikator chart', 'Lot/SL/TP mirror chart settings')
              : tr('Modal/Lev/Fee ikut setting Crypto chart', 'Capital/Lev/Fee mirror Crypto settings')}
          </span>
          {hasHistory && (
            <button
              type="button"
              data-testid={isXau ? 'xau-sim-reset-btn' : 'btc-sim-reset-btn'}
              onClick={() => {
                if (!confirmReset) {
                  setConfirmReset(true);
                  return;
                }
                setConfirmReset(false);
                if (isXau) onResetXauSim?.();
                else onResetBtcSim?.();
              }}
              onBlur={() => setConfirmReset(false)}
              className={`inline-flex items-center gap-1 h-6 px-2 rounded-md border text-[10px] font-medium transition-colors cursor-pointer shrink-0 ${
                confirmReset
                  ? 'border-[#E11D48]/50 bg-[#E11D48]/10 text-[#E11D48] dark:text-[#E05260]'
                  : 'border-[#E4E4E7] dark:border-[#20252D] text-[#526071] dark:text-[#929BA9] hover:text-[#E11D48] dark:hover:text-[#E05260]'
              }`}
            >
              <RotateCcw className="h-3 w-3 stroke-[1.75]" />
              <span>{confirmReset ? tr('Konfirmasi Reset?', 'Confirm Reset?') : tr('Reset Sim', 'Reset Sim')}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
