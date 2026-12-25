/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Standalone collapsible & draggable Win Rate HUD exclusively for `TradeVault Scalping SNR/SND`.
 * Styled to match `VelaWinRateHud` (TradeVault monochrome ledger DNA with restrained semantic numerals).
 */

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  GripVertical,
  LocateFixed,
} from 'lucide-react';
import {
  calcUsdProfitForLot,
  clampLotSize,
  formatUsdProfit,
  normalizeVelaTickerKey,
  type VelaReplayWrMode,
  type VelaWrStatsBucket,
} from '../../utils/velaSmcSnrIndicator';
import type { VelaSnrSndSnapshot } from '../../utils/velaSnrSndIndicator';
import {
  clampRiskPercent,
  DEFAULT_VELA_CAPITAL_CONFIG,
  extractSnrTradeInputs,
  formatEquityUsd,
  simulateVelaCapital,
  type VelaCapitalConfig,
} from '../../utils/velaCapitalSimulation';

export interface VelaSnrWinRateHudProps {
  snapshot: VelaSnrSndSnapshot;
  defaultTargetLabel: string;
  lotSize: number;
  showProfitUsd: boolean;
  capitalConfig?: VelaCapitalConfig;
  onChangeCapitalConfig?: (next: VelaCapitalConfig) => void;
  replayWrMode?: VelaReplayWrMode;
  defaultCollapsed?: boolean;
  isEn: boolean;
  viewMode?: 'floating' | 'pill' | 'detail';
  isExpanded?: boolean;
  onToggleExpanded?: () => void;
  onChangeReplayWrMode?: (mode: VelaReplayWrMode) => void;
  onChangeLotSize: (lot: number) => void;
  onOpenSignalManager: () => void;
}

function formatCompactUsd(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount > 0 ? '+' : amount < 0 ? '-' : '';
  if (abs >= 1000) return `${sign}$${(abs / 1000).toFixed(1)}k`;
  return `${sign}$${Math.round(abs)}`;
}

interface HudPosition {
  x: number;
  y: number;
}

const SNR_HUD_POS_STORAGE_KEY = 'tradevault_vela_snr_wr_hud_pos_v1';
const HUD_EDGE_PADDING_PX = 6;
const DRAG_THRESHOLD_PX = 5;

function loadSavedPos(): HudPosition | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SNR_HUD_POS_STORAGE_KEY);
    if (!raw) return null;
    const p = JSON.parse(raw) as Partial<HudPosition>;
    if (
      typeof p?.x === 'number' &&
      Number.isFinite(p.x) &&
      typeof p?.y === 'number' &&
      Number.isFinite(p.y)
    ) {
      return { x: Math.round(p.x), y: Math.round(p.y) };
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

function savePos(pos: HudPosition | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (pos === null) window.localStorage.removeItem(SNR_HUD_POS_STORAGE_KEY);
    else window.localStorage.setItem(SNR_HUD_POS_STORAGE_KEY, JSON.stringify(pos));
  } catch {
    // ignore storage errors
  }
}

export const VelaSnrWinRateHud: React.FC<VelaSnrWinRateHudProps> = ({
  snapshot,
  defaultTargetLabel,
  lotSize,
  showProfitUsd,
  capitalConfig,
  onChangeCapitalConfig,
  replayWrMode,
  defaultCollapsed = true,
  isEn,
  viewMode = 'floating',
  isExpanded = false,
  onToggleExpanded,
  onChangeReplayWrMode,
  onChangeLotSize,
  onOpenSignalManager,
}) => {
  const [collapsed, setCollapsed] = useState<boolean>(viewMode !== 'detail' && defaultCollapsed);
  const [setupTab, setSetupTab] = useState<'all' | 'bounce' | 'flip' | 'sfp'>('all');
  const [pos, setPos] = useState<HudPosition | null>(() => loadSavedPos());
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const effectiveLot = clampLotSize(lotSize, 0.1);
  const [lotDraft, setLotDraft] = useState<string>(() => effectiveLot.toFixed(2));
  const effectiveCapitalCfg = capitalConfig ?? DEFAULT_VELA_CAPITAL_CONFIG;
  const [riskDraft, setRiskDraft] = useState<string>(() =>
    effectiveCapitalCfg.riskPercentPerTrade.toFixed(1)
  );

  useEffect(() => {
    const parsed = Number(lotDraft.replace(',', '.'));
    if (!Number.isFinite(parsed) || Math.abs(parsed - effectiveLot) >= 0.005) {
      setLotDraft(effectiveLot.toFixed(2));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveLot]);

  useEffect(() => {
    const parsed = Number(riskDraft.replace(',', '.'));
    if (!Number.isFinite(parsed) || Math.abs(parsed - effectiveCapitalCfg.riskPercentPerTrade) >= 0.05) {
      setRiskDraft(effectiveCapitalCfg.riskPercentPerTrade.toFixed(1));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveCapitalCfg.riskPercentPerTrade]);

  const cardRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef<HudPosition | null>(pos);
  posRef.current = pos;
  const dragCleanupRef = useRef<(() => void) | null>(null);

  const tr = (idText: string, enText: string) => (isEn ? enText : idText);

  const commitLotValue = useCallback(
    (rawVal: string) => {
      const parsed = Number(rawVal.replace(',', '.'));
      const next = clampLotSize(parsed, effectiveLot);
      setLotDraft(next.toFixed(2));
      if (next !== effectiveLot) onChangeLotSize(next);
    },
    [effectiveLot, onChangeLotSize]
  );

  const stepLot = useCallback(
    (delta: number) => {
      const next = clampLotSize(effectiveLot + delta, effectiveLot);
      setLotDraft(next.toFixed(2));
      onChangeLotSize(next);
    },
    [effectiveLot, onChangeLotSize]
  );

  const commitRiskValue = useCallback(
    (rawVal: string) => {
      if (!onChangeCapitalConfig) return;
      const parsed = Number(rawVal.replace(',', '.'));
      const next = clampRiskPercent(parsed, effectiveCapitalCfg.riskPercentPerTrade);
      setRiskDraft(next.toFixed(1));
      if (next !== effectiveCapitalCfg.riskPercentPerTrade) {
        onChangeCapitalConfig({ ...effectiveCapitalCfg, riskPercentPerTrade: next });
      }
    },
    [effectiveCapitalCfg, onChangeCapitalConfig]
  );

  const stepRisk = useCallback(
    (delta: number) => {
      if (!onChangeCapitalConfig) return;
      const next = clampRiskPercent(
        effectiveCapitalCfg.riskPercentPerTrade + delta,
        effectiveCapitalCfg.riskPercentPerTrade
      );
      setRiskDraft(next.toFixed(1));
      onChangeCapitalConfig({ ...effectiveCapitalCfg, riskPercentPerTrade: next });
    },
    [effectiveCapitalCfg, onChangeCapitalConfig]
  );

  const clampPosition = useCallback((x: number, y: number): HudPosition => {
    const cardEl = cardRef.current;
    const parentEl = cardEl?.parentElement;
    if (!cardEl || !parentEl || parentEl.clientWidth === 0 || parentEl.clientHeight === 0) {
      return {
        x: Math.max(HUD_EDGE_PADDING_PX, Math.round(x)),
        y: Math.max(HUD_EDGE_PADDING_PX, Math.round(y)),
      };
    }
    const maxX = Math.max(
      HUD_EDGE_PADDING_PX,
      parentEl.clientWidth - cardEl.offsetWidth - HUD_EDGE_PADDING_PX
    );
    const maxY = Math.max(
      HUD_EDGE_PADDING_PX,
      parentEl.clientHeight - cardEl.offsetHeight - HUD_EDGE_PADDING_PX
    );
    return {
      x: Math.round(Math.min(maxX, Math.max(HUD_EDGE_PADDING_PX, x))),
      y: Math.round(Math.min(maxY, Math.max(HUD_EDGE_PADDING_PX, y))),
    };
  }, []);

  const handleResetPosition = useCallback(() => {
    setPos(null);
    savePos(null);
  }, []);

  useLayoutEffect(() => {
    if (pos === null) return;
    const clamped = clampPosition(pos.x, pos.y);
    if (clamped.x !== pos.x || clamped.y !== pos.y) {
      setPos(clamped);
      savePos(clamped);
    }
  }, [collapsed, showProfitUsd, pos, clampPosition]);

  useEffect(() => {
    const parentEl = cardRef.current?.parentElement;
    if (!parentEl || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => {
      const current = posRef.current;
      if (!current) return;
      const clamped = clampPosition(current.x, current.y);
      if (clamped.x !== current.x || clamped.y !== current.y) {
        setPos(clamped);
        savePos(clamped);
      }
    });
    ro.observe(parentEl);
    return () => ro.disconnect();
  }, [clampPosition]);

  useEffect(() => {
    return () => {
      dragCleanupRef.current?.();
      dragCleanupRef.current = null;
    };
  }, []);

  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLElement>, fromCollapsed: boolean) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      const cardEl = cardRef.current;
      const parentEl = cardEl?.parentElement;
      if (!cardEl || !parentEl) return;

      const curPos = posRef.current;
      let originX: number;
      let originY: number;
      if (curPos) {
        originX = curPos.x;
        originY = curPos.y;
      } else {
        const cr = cardEl.getBoundingClientRect();
        const pr = parentEl.getBoundingClientRect();
        originX = cr.left - pr.left;
        originY = cr.top - pr.top;
      }

      const pointerId = e.pointerId;
      const startX = e.clientX;
      const startY = e.clientY;
      let moved = false;
      let latestPos: HudPosition | null = curPos;

      const cleanup = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onEnd);
        window.removeEventListener('pointercancel', onEnd);
        dragCleanupRef.current = null;
      };

      const onMove = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;
        if (!moved && Math.hypot(dx, dy) >= DRAG_THRESHOLD_PX) {
          moved = true;
          setIsDragging(true);
        }
        if (moved) {
          ev.preventDefault();
          latestPos = clampPosition(originX + dx, originY + dy);
          setPos(latestPos);
        }
      };

      const onEnd = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        cleanup();
        setIsDragging(false);
        if (moved && latestPos) {
          savePos(latestPos);
        } else if (fromCollapsed && ev.type === 'pointerup') {
          setCollapsed(false);
        }
      };

      dragCleanupRef.current?.();
      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onEnd);
      window.addEventListener('pointercancel', onEnd);
      dragCleanupRef.current = cleanup;
    },
    [clampPosition]
  );

  const displayTicker = normalizeVelaTickerKey(snapshot.ticker);
  const isReplay = snapshot.isReplay;
  const effectiveReplayWrMode = replayWrMode ?? snapshot.replayWrMode;
  const statsGroup = snapshot.dismissedCount > 0 ? snapshot.filteredStats : snapshot.stats;
  const bucket: VelaWrStatsBucket = statsGroup[setupTab];
  const resolved = bucket.wins + bucket.losses;
  const wrDisplay = bucket.winRatePct !== null ? `${bucket.winRatePct.toFixed(1)}%` : '—';
  const isDynamicLotMode = effectiveCapitalCfg.lotSizingMode === 'RISK_PERCENT';
  const simTrades = showProfitUsd
    ? extractSnrTradeInputs({
        snapshot,
        fixedLotSize: effectiveLot,
        setupTab,
        replayWrMode: effectiveReplayWrMode,
      })
    : [];
  const simResult = simulateVelaCapital({
    trades: simTrades,
    config: effectiveCapitalCfg,
    referencePipValuePerStdLotUsd: snapshot.pipValuePerStdLotUsd || 10,
  });
  const hasSimTrades = simTrades.length > 0;
  const totalProfitUsd =
    hasSimTrades && (isDynamicLotMode || simResult.isMarginCalled)
      ? simResult.netProfitUsd
      : calcUsdProfitForLot(bucket.netProfitUsdPerLot, effectiveLot);
  const endingEquityUsd = hasSimTrades
    ? isDynamicLotMode || simResult.isMarginCalled
      ? simResult.endingEquityUsd
      : Number((effectiveCapitalCfg.initialCapitalUsd + totalProfitUsd).toFixed(2))
    : effectiveCapitalCfg.initialCapitalUsd;
  const roiPct =
    effectiveCapitalCfg.initialCapitalUsd > 0
      ? Number(
          (
            ((endingEquityUsd - effectiveCapitalCfg.initialCapitalUsd) /
              effectiveCapitalCfg.initialCapitalUsd) *
            100
          ).toFixed(1)
        )
      : 0;
  const profitUsdStr = formatUsdProfit(totalProfitUsd);
  const displayLotForPip = isDynamicLotMode ? simResult.nextEstimatedLot : effectiveLot;
  const pipValAtLot = (snapshot.pipValuePerStdLotUsd || 10) * displayLotForPip;
  const pipValText = pipValAtLot >= 1 ? `$${pipValAtLot.toFixed(2)}` : `$${pipValAtLot.toFixed(3)}`;

  // Match SMC tone rule: positive Net R or >=50% WR is positive emerald (not misleading red on 1:3 TP Max!)
  const wrToneClass =
    bucket.winRatePct === null
      ? 'text-[#0F172A] dark:text-[#F2F4F7]'
      : bucket.netR > 0 || bucket.winRatePct >= 50
        ? 'text-[#059669] dark:text-[#00A878]'
        : bucket.netR === 0
          ? 'text-[#D97706] dark:text-[#F59E0B]'
          : 'text-[#E11D48] dark:text-[#E05260]';

  const netRToneClass =
    bucket.netR > 0
      ? 'text-[#059669] dark:text-[#00A878]'
      : bucket.netR < 0
        ? 'text-[#E11D48] dark:text-[#E05260]'
        : 'text-[#526071] dark:text-[#929BA9]';

  const profitToneClass =
    totalProfitUsd > 0
      ? 'text-[#059669] dark:text-[#00A878]'
      : totalProfitUsd < 0
        ? 'text-[#E11D48] dark:text-[#E05260]'
        : 'text-[#526071] dark:text-[#929BA9]';

  const positionClass =
    pos !== null ? '' : defaultCollapsed ? 'bottom-9 right-[58px] sm:right-[74px]' : 'bottom-9 left-2.5';
  const positionStyle: React.CSSProperties | undefined =
    pos !== null ? { left: `${pos.x}px`, top: `${pos.y}px` } : undefined;
  const dragOutlineClass = isDragging
    ? 'ring-1 ring-[#0F172A]/25 dark:ring-[#F2F4F7]/30'
    : '';

  // Docked ultra-minimal pill (zero overlap inside unified bottom HUD dock)
  if (viewMode === 'pill') {
    return (
      <button
        type="button"
        data-testid="vela-snr-wr-hud"
        onClick={onToggleExpanded}
        aria-expanded={isExpanded}
        className={`inline-flex items-center gap-1 h-6 px-2 rounded-md border text-[10px] font-medium select-none cursor-pointer touch-manipulation transition-colors backdrop-blur-sm whitespace-nowrap shrink-0 ${
          isExpanded
            ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
            : 'bg-white/92 dark:bg-[#0C0F14]/92 border-[#E4E4E7]/90 dark:border-[#20252D]/90 text-[#0F172A] dark:text-[#F2F4F7] hover:bg-white dark:hover:bg-[#101318]'
        }`}
      >
        <span className={isExpanded ? 'opacity-80' : 'text-[#526071] dark:text-[#929BA9]'}>
          {snapshot.isSimMode ? 'SNR·SIM' : 'SNR'}
        </span>
        <span className={`font-mono-numbers tabular-nums font-bold ${isExpanded ? '' : wrToneClass}`}>
          {bucket.winRatePct !== null ? `${Math.round(bucket.winRatePct)}%` : '—'}
        </span>
        {showProfitUsd && resolved > 0 && (
          <span
            className={`font-mono-numbers tabular-nums font-semibold ${isExpanded ? 'opacity-90' : profitToneClass}`}
          >
            {formatCompactUsd(totalProfitUsd)}
          </span>
        )}
      </button>
    );
  }

  // Docked ultra-minimal detail card (compact, zero overlap, sits cleanly above the pill dock)
  if (viewMode === 'detail') {
    return (
      <div
        data-testid="vela-snr-wr-hud"
        className="w-[228px] rounded-lg bg-white/96 dark:bg-[#0C0F14]/96 backdrop-blur-md border border-[#E4E4E7] dark:border-[#20252D] shadow-lg text-[#0F172A] dark:text-[#F2F4F7] p-2 space-y-1.5 text-[10.5px] select-none"
      >
        {/* Slim header */}
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1 min-w-0">
            <span className="font-semibold text-[10.5px] truncate">
              {snapshot.isSimMode ? 'SNR · SIM' : 'SNR'}
            </span>
            <span className="text-[9.5px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] truncate">
              {displayTicker} · {defaultTargetLabel}
            </span>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            {isReplay && onChangeReplayWrMode && (
              <button
                type="button"
                onClick={() =>
                  onChangeReplayWrMode(
                    effectiveReplayWrMode === 'SESSION_RESET' ? 'CUMULATIVE' : 'SESSION_RESET'
                  )
                }
                className="h-5 px-1.5 rounded border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#101318] text-[9px] font-medium text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer"
              >
                {effectiveReplayWrMode === 'SESSION_RESET' ? tr('Sesi', 'Run') : tr('Kum', 'All')}
              </button>
            )}
            <button
              type="button"
              onClick={onToggleExpanded}
              aria-label={tr('Tutup detail SNR', 'Close SNR detail')}
              className="inline-flex items-center justify-center h-5 w-5 rounded text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer shrink-0"
            >
              <ChevronDown className="h-3 w-3 stroke-[1.75]" />
            </button>
          </div>
        </div>

        {/* Single-line KPI */}
        <div className="space-y-0.5">
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-1.5 min-w-0 font-mono-numbers tabular-nums">
              <span className={`text-[15px] font-bold leading-none ${wrToneClass}`}>
                {wrDisplay}
              </span>
              <span className="text-[9.5px] text-[#526071] dark:text-[#929BA9] truncate">
                {bucket.wins}W{bucket.breakevens > 0 ? `/${bucket.breakevens}B` : ''}/{bucket.losses}L
              </span>
            </div>
            <div className="text-right font-mono-numbers tabular-nums shrink-0">
              {showProfitUsd ? (
                <div className={`text-[12px] font-bold leading-none ${profitToneClass}`}>
                  {profitUsdStr}
                </div>
              ) : (
                <div className={`text-[11px] font-semibold leading-none ${netRToneClass}`}>
                  {bucket.netR > 0 ? `+${bucket.netR}R` : `${bucket.netR}R`}
                </div>
              )}
            </div>
          </div>
          {showProfitUsd && hasSimTrades && (
            <div className="flex items-center justify-between gap-1.5 text-[9px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]">
              <span className="truncate">
                {simResult.isMarginCalled ? (
                  <span className="font-semibold text-[#E11D48] dark:text-[#E05260]">
                    MC · Eq $0
                  </span>
                ) : (
                  <>
                    Eq {formatEquityUsd(endingEquityUsd)}{' '}
                    <span className={profitToneClass}>
                      ({roiPct > 0 ? `+${roiPct}%` : `${roiPct}%`})
                    </span>
                  </>
                )}
              </span>
              <span className="shrink-0">DD -{simResult.maxDrawdownPct.toFixed(1)}%</span>
            </div>
          )}
        </div>

        {/* Ultra-slim lot / risk row + net R */}
        <div className="flex items-center justify-between gap-1.5 pt-0.5 text-[9.5px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]">
          {showProfitUsd ? (
            <div className="flex items-center gap-0.5">
              {onChangeCapitalConfig && (
                <button
                  type="button"
                  onClick={() =>
                    onChangeCapitalConfig({
                      ...effectiveCapitalCfg,
                      lotSizingMode: isDynamicLotMode ? 'FIXED_LOT' : 'RISK_PERCENT',
                    })
                  }
                  title={tr(
                    'Ganti antara Lot Tetap vs Lot Otomatis sesuai Modal',
                    'Switch between Fixed Lot vs Auto Lot by Capital'
                  )}
                  className="h-4.5 px-1 rounded border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#101318] text-[8.5px] font-sans font-medium text-[#0F172A] dark:text-[#F2F4F7] cursor-pointer mr-0.5"
                >
                  {isDynamicLotMode ? 'Auto' : 'Lot'}
                </button>
              )}
              {isDynamicLotMode ? (
                <>
                  <button
                    type="button"
                    onClick={() => stepRisk(-0.5)}
                    aria-label={tr('Kurangi risiko', 'Decrease risk')}
                    className="inline-flex items-center justify-center h-4.5 w-4.5 rounded border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#101318] cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label={tr('Risiko % per Trade', 'Risk % per Trade')}
                    value={riskDraft}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!/^[0-9.,]*$/.test(val)) return;
                      setRiskDraft(val);
                      const parsed = Number(val.replace(',', '.'));
                      if (onChangeCapitalConfig && Number.isFinite(parsed) && parsed >= 0.1 && parsed <= 25) {
                        onChangeCapitalConfig({
                          ...effectiveCapitalCfg,
                          riskPercentPerTrade: Math.round(parsed * 10) / 10,
                        });
                      }
                    }}
                    onBlur={() => commitRiskValue(riskDraft)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        commitRiskValue(riskDraft);
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                    className="w-9 h-4.5 px-0.5 rounded border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] text-center font-semibold text-[#0F172A] dark:text-[#F2F4F7] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => stepRisk(0.5)}
                    aria-label={tr('Tambah risiko', 'Increase risk')}
                    className="inline-flex items-center justify-center h-4.5 w-4.5 rounded border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#101318] cursor-pointer"
                  >
                    +
                  </button>
                  <span className="ml-0.5">%</span>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => stepLot(effectiveLot > 0.1 ? -0.05 : -0.01)}
                    aria-label={tr('Kurangi lot', 'Decrease lot')}
                    className="inline-flex items-center justify-center h-4.5 w-4.5 rounded border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#101318] cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label={tr('Ukuran Lot Custom', 'Custom Lot Size')}
                    value={lotDraft}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!/^[0-9.,]*$/.test(val)) return;
                      setLotDraft(val);
                      const parsed = Number(val.replace(',', '.'));
                      if (Number.isFinite(parsed) && parsed >= 0.01 && parsed <= 100) {
                        onChangeLotSize(Math.round(parsed * 100) / 100);
                      }
                    }}
                    onBlur={() => commitLotValue(lotDraft)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        commitLotValue(lotDraft);
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                    className="w-10 h-4.5 px-0.5 rounded border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] text-center font-semibold text-[#0F172A] dark:text-[#F2F4F7] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => stepLot(effectiveLot >= 0.1 ? 0.05 : 0.01)}
                    aria-label={tr('Tambah lot', 'Increase lot')}
                    className="inline-flex items-center justify-center h-4.5 w-4.5 rounded border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#101318] cursor-pointer"
                  >
                    +
                  </button>
                  {!onChangeCapitalConfig && <span className="ml-0.5">L</span>}
                </>
              )}
            </div>
          ) : (
            <span>{bucket.netPips > 0 ? `+${bucket.netPips}` : bucket.netPips}p</span>
          )}
          <span className={netRToneClass}>
            {isDynamicLotMode
              ? `~${simResult.nextEstimatedLot.toFixed(2)}L · ${bucket.netR > 0 ? `+${bucket.netR}R` : `${bucket.netR}R`}`
              : `${bucket.netR > 0 ? `+${bucket.netR}R` : `${bucket.netR}R`} · ${bucket.netPips > 0 ? `+${bucket.netPips}` : bucket.netPips}p`}
          </span>
        </div>

        {/* Compact setup tabs */}
        <div className="grid grid-cols-4 gap-1 text-[9px]">
          {(
            [
              { id: 'all', label: tr('All', 'All') },
              { id: 'bounce', label: 'Bnc' },
              { id: 'flip', label: 'Flip' },
              { id: 'sfp', label: 'SFP' },
            ] as const
          ).map((tab) => {
            const b = statsGroup[tab.id];
            const active = setupTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSetupTab(tab.id)}
                className={`py-0.5 px-1 rounded border text-center cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                    : 'border-[#E4E4E7] dark:border-[#20252D] text-[#526071] dark:text-[#929BA9]'
                }`}
              >
                <span className="font-medium">{tab.label}</span>{' '}
                <span className="font-mono-numbers tabular-nums opacity-80">
                  {b.winRatePct !== null ? `${Math.round(b.winRatePct)}%` : '—'}
                </span>
              </button>
            );
          })}
        </div>

        {/* Ultra-slim footer */}
        <div className="pt-1 border-t border-[#E4E4E7]/80 dark:border-[#20252D]/80 flex items-center justify-between gap-1 text-[9.5px] text-[#526071] dark:text-[#929BA9]">
          <span className="font-mono-numbers tabular-nums truncate">
            {snapshot.activeRegime} · ADX {snapshot.adx14} · {snapshot.activeZoneCount}Z
          </span>
          <button
            type="button"
            onClick={onOpenSignalManager}
            className="font-medium text-[#0F172A] dark:text-[#F2F4F7] hover:underline cursor-pointer shrink-0"
          >
            {tr('Kelola', 'Manage')}
          </button>
        </div>
      </div>
    );
  }

  if (collapsed) {
    return (
      <div
        ref={cardRef}
        data-testid="vela-snr-wr-hud"
        role="button"
        tabIndex={0}
        style={positionStyle}
        onPointerDown={(e) => handlePointerDown(e, true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setCollapsed(false);
          }
        }}
        title={tr(
          'Geser untuk memindahkan · Tap untuk membuka ringkasan WR SNR/SND',
          'Drag to move · Tap to expand SNR/SND WR card'
        )}
        className={`absolute ${positionClass} z-20 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_2px_10px_rgba(15,23,42,0.08)] dark:shadow-[0_6px_20px_rgba(0,0,0,0.55)] text-[11px] select-none touch-none cursor-grab active:cursor-grabbing ${dragOutlineClass}`}
      >
        <GripVertical className="h-3 w-3 stroke-[1.75] text-[#94A3B8] dark:text-[#64748B] shrink-0" />
        <Activity className="h-3.5 w-3.5 stroke-[1.75] text-[#526071] dark:text-[#929BA9] shrink-0" />
        <span className="font-medium text-[#526071] dark:text-[#929BA9] whitespace-nowrap">
          SNR WR
        </span>
        <span className={`font-mono-numbers tabular-nums font-bold ${wrToneClass}`}>
          {wrDisplay}
        </span>
        {showProfitUsd && resolved > 0 && (
          <span
            className={`hidden sm:inline font-mono-numbers tabular-nums font-semibold text-[10.5px] whitespace-nowrap ${profitToneClass}`}
          >
            {profitUsdStr}
          </span>
        )}
        <ChevronUp className="h-3 w-3 stroke-[1.75] text-[#526071] dark:text-[#929BA9] shrink-0" />
      </div>
    );
  }

  return (
    <div
      ref={cardRef}
      data-testid="vela-snr-wr-hud"
      style={positionStyle}
      className={`absolute ${positionClass} z-20 w-[256px] rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_6px_20px_-6px_rgba(15,23,42,0.12)] dark:shadow-[0_14px_32px_-8px_rgba(0,0,0,0.72)] text-[#0F172A] dark:text-[#F2F4F7] p-3 space-y-2.5 text-[11px] select-none ${dragOutlineClass}`}
    >
      {/* Top Drag Handle Row (Exact match to VelaWinRateHud) */}
      <div
        onPointerDown={(e) => handlePointerDown(e, false)}
        onDoubleClick={handleResetPosition}
        title={tr(
          'Geser untuk pindahkan · Klik ganda untuk kembali ke posisi awal',
          'Drag to move · Double-click to reset position'
        )}
        className="flex items-center justify-between gap-1 touch-none cursor-grab active:cursor-grabbing -mx-1 px-1 py-0.5 rounded-md hover:bg-[#FAFAFA] dark:hover:bg-[#161A22]/70 transition-colors"
      >
        <div className="flex items-center gap-1 min-w-0">
          <GripVertical className="h-3.5 w-3.5 stroke-[1.75] shrink-0 text-[#94A3B8] dark:text-[#64748B]" />
          <Activity className="h-3.5 w-3.5 stroke-[1.75] shrink-0 text-[#526071] dark:text-[#929BA9]" />
          <span className="font-semibold text-[11.5px] tracking-tight truncate">
            SNR WR
          </span>
          <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#333B48]">
            ·
          </span>
          <span className="text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] whitespace-nowrap truncate">
            {displayTicker} {defaultTargetLabel}
          </span>
        </div>
        <div
          className="flex items-center gap-0.5 shrink-0"
          onPointerDown={(e) => e.stopPropagation()}
        >
          {pos !== null && (
            <button
              type="button"
              onClick={handleResetPosition}
              aria-label={tr('Kembalikan posisi kartu SNR', 'Reset SNR card position')}
              title={tr('Reset posisi kartu', 'Reset card position')}
              className="inline-flex items-center justify-center h-5 w-5 rounded text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] cursor-pointer"
            >
              <LocateFixed className="h-3 w-3 stroke-[1.75]" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            aria-label={tr('Ciutkan kartu WR SNR', 'Collapse SNR WR card')}
            className="inline-flex items-center justify-center h-5 w-5 rounded text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] cursor-pointer"
          >
            <ChevronDown className="h-3.5 w-3.5 stroke-[1.75]" />
          </button>
        </div>
      </div>

      {/* Replay Mode Switcher */}
      {isReplay && onChangeReplayWrMode && (
        <div className="grid grid-cols-2 p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D] text-[10px]">
          <button
            type="button"
            onClick={() => onChangeReplayWrMode('SESSION_RESET')}
            className={`h-6 rounded-md font-medium cursor-pointer transition-colors ${
              effectiveReplayWrMode === 'SESSION_RESET'
                ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none'
                : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
            }`}
          >
            {tr('Sesi Replay', 'Replay Session')}
          </button>
          <button
            type="button"
            onClick={() => onChangeReplayWrMode('CUMULATIVE')}
            className={`h-6 rounded-md font-medium cursor-pointer transition-colors ${
              effectiveReplayWrMode === 'CUMULATIVE'
                ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none'
                : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
            }`}
          >
            {tr('Kumulatif', 'Cumulative')}
          </button>
        </div>
      )}

      {/* Main WR + P&L Readout */}
      <div className="flex items-baseline justify-between gap-2">
        <div>
          <div className={`text-xl font-bold font-mono-numbers tabular-nums leading-none ${wrToneClass}`}>
            {wrDisplay}
          </div>
          <div className="mt-1 text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]">
            {resolved > 0 || bucket.breakevens > 0
              ? `${bucket.wins}W${bucket.breakevens > 0 ? ` · ${bucket.breakevens}BE` : ''} · ${bucket.losses}L${bucket.running > 0 ? ` · ${bucket.running} run` : ''}`
              : bucket.running > 0
                ? tr(`${bucket.running} berjalan`, `${bucket.running} running`)
                : tr('Belum ada hasil close', 'No closed fills yet')}
          </div>
        </div>
        <div className="text-right font-mono-numbers tabular-nums">
          {showProfitUsd ? (
            <>
              <div className={`text-[13.5px] font-bold leading-none ${profitToneClass}`}>
                {profitUsdStr}
              </div>
              <div className="mt-1 text-[10px] text-[#526071] dark:text-[#929BA9]">
                <span className={netRToneClass}>
                  {bucket.netR > 0 ? `+${bucket.netR}R` : `${bucket.netR}R`}
                </span>
                {' · '}
                {bucket.netPips > 0 ? `+${bucket.netPips}` : bucket.netPips}p
              </div>
            </>
          ) : (
            <>
              <div className={`text-[12.5px] font-semibold leading-none ${netRToneClass}`}>
                {bucket.netR > 0 ? `+${bucket.netR}R` : `${bucket.netR}R`}
              </div>
              <div className="mt-1 text-[10px] text-[#526071] dark:text-[#929BA9]">
                {bucket.netPips > 0 ? `+${bucket.netPips}` : bucket.netPips} pips
              </div>
            </>
          )}
        </div>
      </div>

      {/* Inline Custom Lot / Risk % Control (Monochrome Ledger Strip) */}
      {showProfitUsd && hasSimTrades && (
        <div className="flex items-center justify-between text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]">
          <span>
            {tr('Modal', 'Cap')} {formatEquityUsd(effectiveCapitalCfg.initialCapitalUsd)}
          </span>
          <span>
            {simResult.isMarginCalled ? (
              <span className="font-semibold text-[#E11D48] dark:text-[#E05260]">MC · Eq $0</span>
            ) : (
              <>
                Eq {formatEquityUsd(endingEquityUsd)}{' '}
                <span className={profitToneClass}>
                  ({roiPct > 0 ? `+${roiPct}%` : `${roiPct}%`})
                </span>
                {' · '}DD -{simResult.maxDrawdownPct.toFixed(1)}%
              </>
            )}
          </span>
        </div>
      )}

      {showProfitUsd && (
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0D11] border border-[#E4E4E7] dark:border-[#20252D] text-[10px]"
        >
          <div className="flex items-center gap-1">
            {onChangeCapitalConfig ? (
              <button
                type="button"
                onClick={() =>
                  onChangeCapitalConfig({
                    ...effectiveCapitalCfg,
                    lotSizingMode: isDynamicLotMode ? 'FIXED_LOT' : 'RISK_PERCENT',
                  })
                }
                className="px-1 h-5 rounded border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] text-[9px] font-medium text-[#0F172A] dark:text-[#F2F4F7] cursor-pointer"
              >
                {isDynamicLotMode ? 'Auto%' : 'Lot'}
              </button>
            ) : (
              <span className="text-[#526071] dark:text-[#929BA9] font-medium">Lot</span>
            )}
            {isDynamicLotMode ? (
              <>
                <button
                  type="button"
                  onClick={() => stepRisk(-0.5)}
                  aria-label={tr('Kurangi risiko', 'Decrease risk')}
                  className="inline-flex items-center justify-center h-5 w-5 rounded border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer"
                >
                  −
                </button>
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label={tr('Risiko % per Trade', 'Risk % per Trade')}
                  value={riskDraft}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!/^[0-9.,]*$/.test(val)) return;
                    setRiskDraft(val);
                    const parsed = Number(val.replace(',', '.'));
                    if (onChangeCapitalConfig && Number.isFinite(parsed) && parsed >= 0.1 && parsed <= 25) {
                      onChangeCapitalConfig({
                        ...effectiveCapitalCfg,
                        riskPercentPerTrade: Math.round(parsed * 10) / 10,
                      });
                    }
                  }}
                  onBlur={() => commitRiskValue(riskDraft)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      commitRiskValue(riskDraft);
                      (e.target as HTMLInputElement).blur();
                    }
                  }}
                  className="w-10 h-5 px-1 rounded border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] text-center font-mono-numbers tabular-nums font-semibold text-[#0F172A] dark:text-[#F2F4F7] focus:outline-none focus:border-[#0F172A] dark:focus:border-[#F2F4F7]"
                />
                <button
                  type="button"
                  onClick={() => stepRisk(0.5)}
                  aria-label={tr('Tambah risiko', 'Increase risk')}
                  className="inline-flex items-center justify-center h-5 w-5 rounded border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer"
                >
                  +
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => stepLot(effectiveLot > 0.1 ? -0.05 : -0.01)}
                  aria-label={tr('Kurangi lot', 'Decrease lot')}
                  className="inline-flex items-center justify-center h-5 w-5 rounded border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer"
                >
                  −
                </button>
                <input
                  type="text"
                  inputMode="decimal"
                  aria-label={tr('Ukuran Lot Custom', 'Custom Lot Size')}
                  value={lotDraft}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!/^[0-9.,]*$/.test(val)) return;
                    setLotDraft(val);
                    const parsed = Number(val.replace(',', '.'));
                    if (Number.isFinite(parsed) && parsed >= 0.01 && parsed <= 100) {
                      onChangeLotSize(Math.round(parsed * 100) / 100);
                    }
                  }}
                  onBlur={() => commitLotValue(lotDraft)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      commitLotValue(lotDraft);
                      (e.target as HTMLInputElement).blur();
                    }
                  }}
                  className="w-12 h-5 px-1 rounded border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] text-center font-mono-numbers tabular-nums font-semibold text-[#0F172A] dark:text-[#F2F4F7] focus:outline-none focus:border-[#0F172A] dark:focus:border-[#F2F4F7]"
                />
                <button
                  type="button"
                  onClick={() => stepLot(effectiveLot >= 0.1 ? 0.05 : 0.01)}
                  aria-label={tr('Tambah lot', 'Increase lot')}
                  className="inline-flex items-center justify-center h-5 w-5 rounded border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer"
                >
                  +
                </button>
              </>
            )}
          </div>
          <span className="font-mono-numbers tabular-nums text-[#64748B] dark:text-[#929BA9] whitespace-nowrap">
            {isDynamicLotMode ? `~${simResult.nextEstimatedLot.toFixed(2)}L` : `${pipValText}/pip`}
          </span>
        </div>
      )}

      {/* Setup Breakdown Tabs (Monochrome Segmented Selector) */}
      <div className="grid grid-cols-4 gap-1 text-[10px]">
        {(
          [
            { id: 'all', label: tr('Semua', 'All') },
            { id: 'bounce', label: 'Bnc' },
            { id: 'flip', label: 'Flip' },
            { id: 'sfp', label: 'SFP' },
          ] as const
        ).map((tab) => {
          const b = statsGroup[tab.id];
          const active = setupTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSetupTab(tab.id)}
              className={`py-1 px-1 rounded-md border text-center cursor-pointer transition-colors ${
                active
                  ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
                  : 'border-[#E4E4E7] dark:border-[#20252D] bg-transparent text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
              }`}
            >
              <div className="font-medium leading-tight">{tab.label}</div>
              <div
                className={`font-mono-numbers tabular-nums text-[9px] ${
                  active ? 'opacity-85' : 'text-[#64748B]'
                }`}
              >
                {b.winRatePct !== null ? `${Math.round(b.winRatePct)}%` : '—'} ({b.wins + b.losses})
              </div>
            </button>
          );
        })}
      </div>

      {/* Footer */}
      <div className="pt-2 border-t border-[#E4E4E7] dark:border-[#20252D] flex items-center justify-between gap-1 text-[10px] text-[#526071] dark:text-[#929BA9]">
        <span className="font-mono-numbers tabular-nums truncate">
          {snapshot.activeRegime} · ADX {snapshot.adx14} · {snapshot.activeZoneCount}Z
        </span>
        <button
          type="button"
          onClick={onOpenSignalManager}
          className="font-medium text-[#0F172A] dark:text-[#F2F4F7] hover:underline cursor-pointer shrink-0"
        >
          {tr('Kelola', 'Manage')}
        </button>
      </div>
    </div>
  );
};
