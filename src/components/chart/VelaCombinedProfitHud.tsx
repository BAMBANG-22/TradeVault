/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Standalone read-only Combined Profit HUD (SMC + SNR/SND).
 * Strictly decoupled from both indicators: displays combined realized P&L, Net R,
 * Net Pips, and combined Win Rate without duplicating or altering any method settings.
 */

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronUp, GripVertical, LocateFixed, Sigma } from 'lucide-react';
import {
  calcUsdProfitForLot,
  clampLotSize,
  formatUsdProfit,
  normalizeVelaTickerKey,
  type VelaReplayWrMode,
  type VelaSmcSnrSnapshot,
  type VelaWrSourceMode,
  type VelaWrStatsBucket,
} from '../../utils/velaSmcSnrIndicator';
import type { VelaSnrSndSnapshot } from '../../utils/velaSnrSndIndicator';
import type { VelaCryptoVwapFibSnapshot } from '../../utils/velaCryptoVwapFibIndicator';
import type { VelaMicroStepSnapshot } from '../../utils/velaMicroStepIndicator';
import {
  clampInitialCapitalUsd,
  clampRiskPercent,
  DEFAULT_VELA_CAPITAL_CONFIG,
  extractCryptoTradeInputs,
  extractMicroStepTradeInputs,
  extractSmcTradeInputs,
  extractSnrTradeInputs,
  formatEquityUsd,
  simulateVelaCapital,
  type VelaCapitalConfig,
} from '../../utils/velaCapitalSimulation';

export const VELA_COMBINED_HUD_ENABLED_STORAGE_KEY = 'tradevault_vela_combined_hud_enabled_v1';
const COMBINED_HUD_POS_STORAGE_KEY = 'tradevault_vela_combined_hud_pos_v1';
const COMBINED_HUD_COLLAPSED_STORAGE_KEY = 'tradevault_vela_combined_hud_collapsed_v1';
const HUD_EDGE_PADDING_PX = 6;
const DRAG_THRESHOLD_PX = 5;

export function loadCombinedHudEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(VELA_COMBINED_HUD_ENABLED_STORAGE_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

export function saveCombinedHudEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(VELA_COMBINED_HUD_ENABLED_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

interface HudPosition {
  x: number;
  y: number;
}

function loadSavedPos(): HudPosition | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(COMBINED_HUD_POS_STORAGE_KEY);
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
    if (pos === null) window.localStorage.removeItem(COMBINED_HUD_POS_STORAGE_KEY);
    else window.localStorage.setItem(COMBINED_HUD_POS_STORAGE_KEY, JSON.stringify(pos));
  } catch {
    // ignore storage errors
  }
}

function loadCollapsed(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(COMBINED_HUD_COLLAPSED_STORAGE_KEY);
    if (raw === null) return true;
    return raw === 'true';
  } catch {
    return true;
  }
}

function saveCollapsed(collapsed: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(COMBINED_HUD_COLLAPSED_STORAGE_KEY, collapsed ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

export interface VelaCombinedProfitHudProps {
  activeTicker: string;
  smcEnabled: boolean;
  smcSnapshot: VelaSmcSnrSnapshot | null;
  smcWrSourceMode: VelaWrSourceMode;
  smcReplayWrMode?: VelaReplayWrMode;
  smcTargetLabel: string;
  smcLotSize: number;
  snrEnabled: boolean;
  snrSnapshot: VelaSnrSndSnapshot | null;
  snrReplayWrMode?: VelaReplayWrMode;
  snrTargetLabel: string;
  snrLotSize: number;
  microStepEnabled?: boolean;
  microStepSnapshot?: VelaMicroStepSnapshot | null;
  microStepReplayWrMode?: VelaReplayWrMode;
  microStepTargetLabel?: string;
  microStepLotSize?: number;
  cryptoEnabled?: boolean;
  cryptoSnapshot?: VelaCryptoVwapFibSnapshot | null;
  cryptoReplayWrMode?: VelaReplayWrMode;
  cryptoTargetLabel?: string;
  cryptoSizingLabel?: string;
  capitalConfig?: VelaCapitalConfig;
  onChangeCapitalConfig?: (next: VelaCapitalConfig) => void;
  isEn: boolean;
  viewMode?: 'floating' | 'pill' | 'detail';
  isExpanded?: boolean;
  onToggleExpanded?: () => void;
}

function formatCompactUsd(amount: number): string {
  const abs = Math.abs(amount);
  const sign = amount > 0 ? '+' : amount < 0 ? '-' : '';
  if (abs >= 1000) return `${sign}$${(abs / 1000).toFixed(1)}k`;
  return `${sign}$${Math.round(abs)}`;
}

interface MethodRowSummary {
  active: boolean;
  hasData: boolean;
  targetLabel: string;
  lotLabel: string;
  usd: number;
  netR: number;
  netPips: number;
  wins: number;
  losses: number;
  breakevens: number;
  running: number;
  wrPct: number | null;
}

function summarizeBucket(
  active: boolean,
  bucket: VelaWrStatsBucket | null,
  lotSize: number,
  targetLabel: string
): MethodRowSummary {
  const effectiveLot = clampLotSize(lotSize, 0.1);
  if (!active || !bucket) {
    return {
      active,
      hasData: false,
      targetLabel,
      lotLabel: effectiveLot.toFixed(2),
      usd: 0,
      netR: 0,
      netPips: 0,
      wins: 0,
      losses: 0,
      breakevens: 0,
      running: 0,
      wrPct: null,
    };
  }
  return {
    active: true,
    hasData: true,
    targetLabel,
    lotLabel: effectiveLot.toFixed(2),
    usd: calcUsdProfitForLot(bucket.netProfitUsdPerLot, effectiveLot),
    netR: bucket.netR,
    netPips: bucket.netPips,
    wins: bucket.wins,
    losses: bucket.losses,
    breakevens: bucket.breakevens,
    running: bucket.running,
    wrPct: bucket.winRatePct,
  };
}

function toneForNumber(val: number): string {
  if (val > 0) return 'text-[#059669] dark:text-[#00A878]';
  if (val < 0) return 'text-[#E11D48] dark:text-[#E05260]';
  return 'text-[#526071] dark:text-[#929BA9]';
}

export const VelaCombinedProfitHud: React.FC<VelaCombinedProfitHudProps> = ({
  activeTicker,
  smcEnabled,
  smcSnapshot,
  smcWrSourceMode,
  smcReplayWrMode,
  smcTargetLabel,
  smcLotSize,
  snrEnabled,
  snrSnapshot,
  snrReplayWrMode,
  snrTargetLabel,
  snrLotSize,
  microStepEnabled = false,
  microStepSnapshot = null,
  microStepReplayWrMode,
  microStepTargetLabel = '30/30p',
  microStepLotSize = 0.1,
  cryptoEnabled = false,
  cryptoSnapshot = null,
  cryptoReplayWrMode,
  cryptoTargetLabel = 'TP2',
  cryptoSizingLabel = 'USDT',
  capitalConfig,
  onChangeCapitalConfig,
  isEn,
  viewMode = 'floating',
  isExpanded = false,
  onToggleExpanded,
}) => {
  const [collapsed, setCollapsed] = useState<boolean>(() => loadCollapsed());
  const [pos, setPos] = useState<HudPosition | null>(() => loadSavedPos());
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const effectiveCapitalCfg = capitalConfig ?? DEFAULT_VELA_CAPITAL_CONFIG;
  const [capitalDraft, setCapitalDraft] = useState<string>(() =>
    String(Math.round(effectiveCapitalCfg.initialCapitalUsd))
  );
  const [riskDraft, setRiskDraft] = useState<string>(() =>
    effectiveCapitalCfg.riskPercentPerTrade.toFixed(1)
  );

  useEffect(() => {
    const parsed = Number(capitalDraft.replace(/[,$\s]/g, ''));
    if (!Number.isFinite(parsed) || Math.abs(parsed - effectiveCapitalCfg.initialCapitalUsd) >= 0.5) {
      setCapitalDraft(String(effectiveCapitalCfg.initialCapitalUsd));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveCapitalCfg.initialCapitalUsd]);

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

  const stepCapital = useCallback(
    (dir: 1 | -1) => {
      if (!onChangeCapitalConfig) return;
      const cur = effectiveCapitalCfg.initialCapitalUsd;
      const step = cur < 500 ? 50 : cur < 2000 ? 100 : cur < 10000 ? 500 : 1000;
      const next = clampInitialCapitalUsd(cur + dir * step, cur);
      setCapitalDraft(String(next));
      onChangeCapitalConfig({ ...effectiveCapitalCfg, initialCapitalUsd: next });
    },
    [effectiveCapitalCfg, onChangeCapitalConfig]
  );

  const commitCapitalDraft = useCallback(
    (rawVal: string) => {
      if (!onChangeCapitalConfig) return;
      const parsed = Number(rawVal.replace(/[,$\s]/g, ''));
      const next = clampInitialCapitalUsd(parsed, effectiveCapitalCfg.initialCapitalUsd);
      setCapitalDraft(String(next));
      if (next !== effectiveCapitalCfg.initialCapitalUsd) {
        onChangeCapitalConfig({ ...effectiveCapitalCfg, initialCapitalUsd: next });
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

  const commitRiskDraft = useCallback(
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

  const tr = (idText: string, enText: string) => (isEn ? enText : idText);

  const setCollapsedPersist = useCallback((next: boolean) => {
    setCollapsed(next);
    saveCollapsed(next);
  }, []);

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
  }, [collapsed, pos, clampPosition]);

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
          setCollapsedPersist(false);
        }
      };

      dragCleanupRef.current?.();
      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onEnd);
      window.addEventListener('pointercancel', onEnd);
      dragCleanupRef.current = cleanup;
    },
    [clampPosition, setCollapsedPersist]
  );

  // Strictly match ticker so symbol switches never mix P&L across instruments
  const cleanTicker = normalizeVelaTickerKey(activeTicker);
  const validSmcSnap =
    smcEnabled && smcSnapshot && normalizeVelaTickerKey(smcSnapshot.ticker) === cleanTicker
      ? smcSnapshot
      : null;
  const validSnrSnap =
    snrEnabled && snrSnapshot && normalizeVelaTickerKey(snrSnapshot.ticker) === cleanTicker
      ? snrSnapshot
      : null;
  const validStepSnap =
    microStepEnabled && microStepSnapshot && normalizeVelaTickerKey(microStepSnapshot.ticker) === cleanTicker
      ? microStepSnapshot
      : null;
  const validCryptoSnap =
    cryptoEnabled &&
    cryptoSnapshot &&
    cryptoSnapshot.isSupportedTicker &&
    normalizeVelaTickerKey(cryptoSnapshot.ticker) === cleanTicker
      ? cryptoSnapshot
      : null;

  const smcBucket = validSmcSnap
    ? smcWrSourceMode === 'LIVE_APP' && !validSmcSnap.isReplay
      ? validSmcSnap.liveAppStats.all
      : validSmcSnap.dismissedCount > 0
        ? validSmcSnap.filteredStats.all
        : validSmcSnap.engineStats.all
    : null;
  const snrBucket = validSnrSnap
    ? validSnrSnap.dismissedCount > 0
      ? validSnrSnap.filteredStats.all
      : validSnrSnap.stats.all
    : null;
  const stepBucket = validStepSnap
    ? validStepSnap.dismissedCount > 0
      ? validStepSnap.filteredStats.all
      : validStepSnap.stats.all
    : null;
  const cryptoBucket = validCryptoSnap
    ? validCryptoSnap.dismissedCount > 0
      ? validCryptoSnap.filteredStats.all
      : validCryptoSnap.stats.all
    : null;

  const smcRow = summarizeBucket(smcEnabled, smcBucket, smcLotSize, smcTargetLabel);
  const snrRow = summarizeBucket(snrEnabled, snrBucket, snrLotSize, snrTargetLabel);
  const stepRow = summarizeBucket(microStepEnabled, stepBucket, microStepLotSize, microStepTargetLabel);
  // Crypto bucket already stores exact Net USDT after Binance fees (no MT5 lot scaling).
  const cryptoRow: MethodRowSummary =
    cryptoEnabled && validCryptoSnap && cryptoBucket
      ? {
          active: true,
          hasData: true,
          targetLabel: `${cryptoTargetLabel} · ${cryptoSizingLabel}`,
          lotLabel: cryptoSizingLabel,
          usd: cryptoBucket.netProfitUsdPerLot,
          netR: cryptoBucket.netR,
          netPips: 0,
          wins: cryptoBucket.wins,
          losses: cryptoBucket.losses,
          breakevens: cryptoBucket.breakevens,
          running: cryptoBucket.running,
          wrPct: cryptoBucket.winRatePct,
        }
      : {
          active: cryptoEnabled && Boolean(validCryptoSnap),
          hasData: false,
          targetLabel: cryptoTargetLabel,
          lotLabel: cryptoSizingLabel,
          usd: 0,
          netR: 0,
          netPips: 0,
          wins: 0,
          losses: 0,
          breakevens: 0,
          running: 0,
          wrPct: null,
        };

  const isSmcChartMode = Boolean(
    validSmcSnap && (validSmcSnap.isReplay || smcWrSourceMode !== 'LIVE_APP')
  );
  const smcSimTrades =
    validSmcSnap && isSmcChartMode
      ? extractSmcTradeInputs({
          snapshot: validSmcSnap,
          fixedLotSize: smcLotSize,
          replayWrMode: smcReplayWrMode ?? validSmcSnap.replayWrMode,
        })
      : [];
  const snrSimTrades = validSnrSnap
    ? extractSnrTradeInputs({
        snapshot: validSnrSnap,
        fixedLotSize: snrLotSize,
        replayWrMode: snrReplayWrMode ?? validSnrSnap.replayWrMode,
      })
    : [];
  const stepSimTrades = validStepSnap
    ? extractMicroStepTradeInputs({
        snapshot: validStepSnap,
        fixedLotSize: microStepLotSize,
        replayWrMode: microStepReplayWrMode ?? validStepSnap.replayWrMode,
      })
    : [];
  const cryptoSimTrades = validCryptoSnap
    ? extractCryptoTradeInputs({
        snapshot: validCryptoSnap,
        replayWrMode: cryptoReplayWrMode ?? validCryptoSnap.replayWrMode,
      })
    : [];

  const simTrades = [...smcSimTrades, ...snrSimTrades, ...stepSimTrades, ...cryptoSimTrades];
  const canUseChronoSim =
    simTrades.length > 0 &&
    (!validSmcSnap ||
      isSmcChartMode ||
      Boolean(validSnrSnap) ||
      Boolean(validStepSnap) ||
      Boolean(validCryptoSnap));
  const refPipVal =
    validSmcSnap?.pipValuePerStdLotUsd ??
    validSnrSnap?.pipValuePerStdLotUsd ??
    validStepSnap?.pipValuePerStdLotUsd ??
    10;
  const simResult = simulateVelaCapital({
    trades: simTrades,
    config: effectiveCapitalCfg,
    referencePipValuePerStdLotUsd: refPipVal,
  });

  const isDynamicLotMode = effectiveCapitalCfg.lotSizingMode === 'RISK_PERCENT';
  const smcDisplayUsd =
    canUseChronoSim && (isDynamicLotMode || simResult.isMarginCalled) && isSmcChartMode
      ? simResult.bySource.SMC.netProfitUsd
      : smcRow.hasData
        ? smcRow.usd
        : 0;
  const snrDisplayUsd =
    canUseChronoSim && (isDynamicLotMode || simResult.isMarginCalled) && validSnrSnap
      ? simResult.bySource.SNR.netProfitUsd
      : snrRow.hasData
        ? snrRow.usd
        : 0;
  const stepDisplayUsd =
    canUseChronoSim && (isDynamicLotMode || simResult.isMarginCalled) && validStepSnap
      ? simResult.bySource.STEP.netProfitUsd
      : stepRow.hasData
        ? stepRow.usd
        : 0;
  const cryptoDisplayUsd = cryptoRow.hasData ? cryptoRow.usd : 0;

  const hasAnyData = smcRow.hasData || snrRow.hasData || stepRow.hasData || cryptoRow.hasData;
  const totalUsd = Number(
    (
      (smcRow.hasData ? smcDisplayUsd : 0) +
      (snrRow.hasData ? snrDisplayUsd : 0) +
      (stepRow.hasData ? stepDisplayUsd : 0) +
      (cryptoRow.hasData ? cryptoDisplayUsd : 0)
    ).toFixed(2)
  );
  const endingEquityUsd = canUseChronoSim
    ? Number((effectiveCapitalCfg.initialCapitalUsd + totalUsd).toFixed(2))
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

  const totalR = Number(
    (
      (smcRow.hasData ? smcRow.netR : 0) +
      (snrRow.hasData ? snrRow.netR : 0) +
      (stepRow.hasData ? stepRow.netR : 0) +
      (cryptoRow.hasData ? cryptoRow.netR : 0)
    ).toFixed(2)
  );
  const totalPips = Math.round(
    (smcRow.hasData ? smcRow.netPips : 0) +
      (snrRow.hasData ? snrRow.netPips : 0) +
      (stepRow.hasData ? stepRow.netPips : 0)
  );
  const totalWins =
    (smcRow.hasData ? smcRow.wins : 0) +
    (snrRow.hasData ? snrRow.wins : 0) +
    (stepRow.hasData ? stepRow.wins : 0) +
    (cryptoRow.hasData ? cryptoRow.wins : 0);
  const totalLosses =
    (smcRow.hasData ? smcRow.losses : 0) +
    (snrRow.hasData ? snrRow.losses : 0) +
    (stepRow.hasData ? stepRow.losses : 0) +
    (cryptoRow.hasData ? cryptoRow.losses : 0);
  const totalBe =
    (smcRow.hasData ? smcRow.breakevens : 0) +
    (snrRow.hasData ? snrRow.breakevens : 0) +
    (stepRow.hasData ? stepRow.breakevens : 0) +
    (cryptoRow.hasData ? cryptoRow.breakevens : 0);
  const totalRunning =
    (smcRow.hasData ? smcRow.running : 0) +
    (snrRow.hasData ? snrRow.running : 0) +
    (stepRow.hasData ? stepRow.running : 0) +
    (cryptoRow.hasData ? cryptoRow.running : 0);
  const decisive = totalWins + totalLosses;
  const combinedWr = decisive > 0 ? Number(((totalWins / decisive) * 100).toFixed(1)) : null;

  const positionClass = pos !== null ? '' : 'top-2.5 right-[58px] sm:right-[74px]';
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
        data-testid="vela-combined-profit-hud"
        onClick={onToggleExpanded}
        aria-expanded={isExpanded}
        className={`inline-flex items-center gap-1 h-6 px-2 rounded-md border text-[10px] font-medium select-none cursor-pointer touch-manipulation transition-colors backdrop-blur-sm whitespace-nowrap shrink-0 ${
          isExpanded
            ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
            : 'bg-white/92 dark:bg-[#0C0F14]/92 border-[#E4E4E7]/90 dark:border-[#20252D]/90 text-[#0F172A] dark:text-[#F2F4F7] hover:bg-white dark:hover:bg-[#101318]'
        }`}
      >
        <Sigma className={`h-2.5 w-2.5 stroke-[2] shrink-0 ${isExpanded ? 'opacity-85' : 'text-[#526071] dark:text-[#929BA9]'}`} />
        <span
          className={`font-mono-numbers tabular-nums font-bold ${
            isExpanded ? '' : hasAnyData ? toneForNumber(totalUsd) : 'text-[#526071] dark:text-[#929BA9]'
          }`}
        >
          {hasAnyData ? formatCompactUsd(totalUsd) : '—'}
        </span>
      </button>
    );
  }

  // Docked ultra-minimal read-only breakdown + Capital/Lot simulation card
  if (viewMode === 'detail') {
    const renderCompactRow = (
      label: string,
      row: MethodRowSummary,
      displayUsd: number,
      lotUsed: number | null
    ) => (
      <div className="flex items-center justify-between gap-2 py-1">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="font-semibold text-[10.5px]">{label}</span>
          <span className="text-[9.5px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] truncate">
            {row.hasData
              ? `${row.wrPct !== null ? `${Math.round(row.wrPct)}%` : '—'} · ${
                  isDynamicLotMode && lotUsed !== null ? `${lotUsed.toFixed(2)}L` : row.targetLabel
                }`
              : row.active
                ? tr('Muat...', '...')
                : tr('Off', 'Off')}
          </span>
        </div>
        <span
          className={`font-mono-numbers tabular-nums text-[10.5px] font-semibold shrink-0 ${
            row.hasData ? toneForNumber(displayUsd) : 'text-[#94A3B8]'
          }`}
        >
          {row.hasData ? formatUsdProfit(displayUsd) : '—'}
        </span>
      </div>
    );

    return (
      <div
        data-testid="vela-combined-profit-hud"
        className="w-[238px] rounded-lg bg-white/96 dark:bg-[#0C0F14]/96 backdrop-blur-md border border-[#E4E4E7] dark:border-[#20252D] shadow-lg text-[#0F172A] dark:text-[#F2F4F7] p-2 space-y-1.5 text-[10.5px] select-none"
      >
        {/* Slim header */}
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1 min-w-0">
            <Sigma className="h-3 w-3 stroke-[1.75] text-[#526071] dark:text-[#929BA9] shrink-0" />
            <span className="font-semibold text-[10.5px] truncate">{tr('Total', 'Total')}</span>
            <span className="text-[9.5px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] truncate">
              {cleanTicker}
            </span>
          </div>
          <button
            type="button"
            onClick={onToggleExpanded}
            aria-label={tr('Tutup detail total', 'Close total detail')}
            className="inline-flex items-center justify-center h-5 w-5 rounded text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer shrink-0"
          >
            <ChevronDown className="h-3 w-3 stroke-[1.75]" />
          </button>
        </div>

        {/* Single-line KPI + Equity / ROI / MaxDD */}
        <div className="space-y-0.5">
          <div className="flex items-baseline justify-between gap-2 font-mono-numbers tabular-nums">
            <span
              className={`text-[15px] font-bold leading-none ${
                hasAnyData ? toneForNumber(totalUsd) : 'text-[#526071] dark:text-[#929BA9]'
              }`}
            >
              {hasAnyData ? formatUsdProfit(totalUsd) : '—'}
            </span>
            {hasAnyData && (
              <span className="text-[9.5px] text-[#526071] dark:text-[#929BA9]">
                WR {combinedWr !== null ? `${combinedWr.toFixed(0)}%` : '—'} ·{' '}
                <span className={toneForNumber(totalR)}>
                  {totalR > 0 ? `+${totalR}R` : `${totalR}R`}
                </span>
              </span>
            )}
          </div>
          {canUseChronoSim && (
            <div className="flex items-center justify-between gap-1.5 text-[9.5px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]">
              <span className="truncate">
                {simResult.isMarginCalled ? (
                  <span className="font-semibold text-[#E11D48] dark:text-[#E05260]">
                    MC · Eq $0
                  </span>
                ) : (
                  <>
                    Eq {formatEquityUsd(endingEquityUsd)}{' '}
                    <span className={toneForNumber(roiPct)}>
                      ({roiPct > 0 ? `+${roiPct}%` : `${roiPct}%`})
                    </span>
                  </>
                )}
              </span>
              <span className="shrink-0">DD -{simResult.maxDrawdownPct.toFixed(1)}%</span>
            </div>
          )}
        </div>

        {/* Compact breakdown */}
        <div className="divide-y divide-[#E4E4E7]/80 dark:divide-[#20252D]/80 border-t border-[#E4E4E7]/80 dark:border-[#20252D]/80">
          {renderCompactRow('SMC', smcRow, smcDisplayUsd, simResult.bySource.SMC.lastLotUsed)}
          {renderCompactRow('SNR', snrRow, snrDisplayUsd, simResult.bySource.SNR.lastLotUsed)}
          {(microStepEnabled || stepRow.hasData) &&
            renderCompactRow('Step', stepRow, stepDisplayUsd, simResult.bySource.STEP.lastLotUsed)}
          {(cryptoEnabled || cryptoRow.hasData) &&
            renderCompactRow(
              'Crypto',
              cryptoRow,
              cryptoDisplayUsd,
              null
            )}
        </div>

        {/* Initial Capital & Dynamic Lot Sizing Controls */}
        {onChangeCapitalConfig && (
          <div className="pt-1.5 border-t border-[#E4E4E7]/80 dark:border-[#20252D]/80 space-y-1.5 text-[9.5px] font-mono-numbers tabular-nums">
            <div className="flex items-center justify-between gap-1.5">
              <span className="font-sans text-[#526071] dark:text-[#929BA9] font-medium">
                {tr('Modal', 'Capital')}
              </span>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => stepCapital(-1)}
                  aria-label={tr('Kurangi modal', 'Decrease capital')}
                  className="inline-flex items-center justify-center h-4.5 w-4.5 rounded border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#101318] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer"
                >
                  −
                </button>
                <div className="relative flex items-center">
                  <span className="pointer-events-none absolute left-1 text-[#64748B]">$</span>
                  <input
                    type="text"
                    inputMode="decimal"
                    data-testid="vela-capital-input"
                    aria-label={tr('Modal Awal USD', 'Initial Capital USD')}
                    value={capitalDraft}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!/^[0-9.]*$/.test(val)) return;
                      setCapitalDraft(val);
                      const parsed = Number(val);
                      if (Number.isFinite(parsed) && parsed >= 10 && parsed <= 10_000_000) {
                        onChangeCapitalConfig({
                          ...effectiveCapitalCfg,
                          initialCapitalUsd: Math.round(parsed * 100) / 100,
                        });
                      }
                    }}
                    onBlur={() => commitCapitalDraft(capitalDraft)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        commitCapitalDraft(capitalDraft);
                        (e.target as HTMLInputElement).blur();
                      }
                    }}
                    className="w-16 h-4.5 pl-3 pr-1 rounded border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] text-right font-semibold text-[#0F172A] dark:text-[#F2F4F7] focus:outline-none focus:border-[#0F172A] dark:focus:border-[#F2F4F7]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => stepCapital(1)}
                  aria-label={tr('Tambah modal', 'Increase capital')}
                  className="inline-flex items-center justify-center h-4.5 w-4.5 rounded border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#101318] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 p-0.5 rounded-md bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D] font-sans text-[9px]">
              <button
                type="button"
                data-testid="vela-sizing-fixed"
                onClick={() =>
                  onChangeCapitalConfig({ ...effectiveCapitalCfg, lotSizingMode: 'FIXED_LOT' })
                }
                className={`h-5 rounded font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  !isDynamicLotMode
                    ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none'
                    : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                }`}
              >
                {tr('Lot Tetap', 'Fixed Lot')}
              </button>
              <button
                type="button"
                data-testid="vela-sizing-risk"
                onClick={() =>
                  onChangeCapitalConfig({ ...effectiveCapitalCfg, lotSizingMode: 'RISK_PERCENT' })
                }
                className={`h-5 rounded font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  isDynamicLotMode
                    ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.06)] dark:shadow-none'
                    : 'text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]'
                }`}
              >
                {tr('Sesuai Modal', 'Auto Risk %')}
              </button>
            </div>

            {isDynamicLotMode && (
              <div className="flex items-center justify-between gap-1.5 text-[#526071] dark:text-[#929BA9]">
                <div className="flex items-center gap-0.5">
                  <span className="font-sans mr-0.5">Risk</span>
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
                    data-testid="vela-risk-pct-input"
                    aria-label={tr('Persentase Risiko per Trade', 'Risk % per Trade')}
                    value={riskDraft}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!/^[0-9.,]*$/.test(val)) return;
                      setRiskDraft(val);
                      const parsed = Number(val.replace(',', '.'));
                      if (Number.isFinite(parsed) && parsed >= 0.1 && parsed <= 25) {
                        onChangeCapitalConfig({
                          ...effectiveCapitalCfg,
                          riskPercentPerTrade: Math.round(parsed * 10) / 10,
                        });
                      }
                    }}
                    onBlur={() => commitRiskDraft(riskDraft)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        commitRiskDraft(riskDraft);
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
                  <span>%</span>
                </div>
                <span className="truncate text-[#0F172A] dark:text-[#F2F4F7] font-medium">
                  ~{simResult.nextEstimatedLot.toFixed(2)}L
                </span>
              </div>
            )}

            {canUseChronoSim && simResult.isMarginCalled && (
              <div className="font-sans text-[9px] text-[#E11D48] dark:text-[#E05260] leading-tight">
                {tr(
                  `MC: modal minimal aman ~$${simResult.minSafeCapitalUsd.toLocaleString('en-US')}`,
                  `MC: min safe capital ~$${simResult.minSafeCapitalUsd.toLocaleString('en-US')}`
                )}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  if (collapsed) {
    return (
      <div
        ref={cardRef}
        data-testid="vela-combined-profit-hud"
        role="button"
        tabIndex={0}
        style={positionStyle}
        onPointerDown={(e) => handlePointerDown(e, true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setCollapsedPersist(false);
          }
        }}
        title={tr(
          'Geser untuk memindahkan · Tap untuk rincian profit gabungan SMC + SNR',
          'Drag to move · Tap for combined SMC + SNR profit breakdown'
        )}
        className={`absolute ${positionClass} z-20 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_2px_10px_rgba(15,23,42,0.08)] dark:shadow-[0_6px_20px_rgba(0,0,0,0.55)] text-[11px] select-none touch-none cursor-grab active:cursor-grabbing ${dragOutlineClass}`}
      >
        <GripVertical className="h-3 w-3 stroke-[1.75] text-[#94A3B8] dark:text-[#64748B] shrink-0" />
        <Sigma className="h-3.5 w-3.5 stroke-[1.75] text-[#526071] dark:text-[#929BA9] shrink-0" />
        <span className="font-medium text-[#526071] dark:text-[#929BA9] whitespace-nowrap">
          Total
        </span>
        <span
          className={`font-mono-numbers tabular-nums font-bold whitespace-nowrap ${
            hasAnyData ? toneForNumber(totalUsd) : 'text-[#526071] dark:text-[#929BA9]'
          }`}
        >
          {hasAnyData ? formatUsdProfit(totalUsd) : '—'}
        </span>
        <ChevronDown className="h-3 w-3 stroke-[1.75] text-[#526071] dark:text-[#929BA9] shrink-0" />
      </div>
    );
  }

  const renderMethodRow = (label: string, row: MethodRowSummary) => {
    const wrStr = row.wrPct !== null ? `${row.wrPct.toFixed(1)}%` : '—';
    const rStr = row.netR > 0 ? `+${row.netR}R` : `${row.netR}R`;
    return (
      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-[11px] text-[#0F172A] dark:text-[#F2F4F7]">
              {label}
            </span>
            <span className="text-[9.5px] font-mono-numbers tabular-nums text-[#64748B] dark:text-[#929BA9] truncate">
              {row.hasData
                ? label === 'Crypto'
                  ? row.targetLabel
                  : `${row.targetLabel} · ${row.lotLabel}L`
                : row.active
                  ? tr('Memuat...', 'Loading...')
                  : tr('Nonaktif', 'Off')}
            </span>
          </div>
          {row.hasData && (
            <div className="text-[9.5px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]">
              {wrStr} · {row.wins}W{row.breakevens > 0 ? `/${row.breakevens}BE` : ''}/{row.losses}L
            </div>
          )}
        </div>
        <div className="text-right font-mono-numbers tabular-nums shrink-0">
          {row.hasData ? (
            <>
              <div className={`text-[11.5px] font-semibold leading-tight ${toneForNumber(row.usd)}`}>
                {formatUsdProfit(row.usd)}
              </div>
              <div className="text-[9.5px] text-[#526071] dark:text-[#929BA9] leading-tight">
                {rStr}
              </div>
            </>
          ) : (
            <span className="text-[11px] text-[#94A3B8] dark:text-[#64748B]">—</span>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      ref={cardRef}
      data-testid="vela-combined-profit-hud"
      style={positionStyle}
      className={`absolute ${positionClass} z-20 w-[252px] rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_6px_20px_-6px_rgba(15,23,42,0.12)] dark:shadow-[0_14px_32px_-8px_rgba(0,0,0,0.72)] text-[#0F172A] dark:text-[#F2F4F7] p-3 space-y-2.5 text-[11px] select-none ${dragOutlineClass}`}
    >
      {/* Drag Header */}
      <div
        onPointerDown={(e) => handlePointerDown(e, false)}
        onDoubleClick={handleResetPosition}
        title={tr(
          'Geser untuk pindahkan · Klik ganda untuk reset posisi',
          'Drag to move · Double-click to reset position'
        )}
        className="flex items-center justify-between gap-1 touch-none cursor-grab active:cursor-grabbing -mx-1 px-1 py-0.5 rounded-md hover:bg-[#FAFAFA] dark:hover:bg-[#161A22]/70 transition-colors"
      >
        <div className="flex items-center gap-1 min-w-0">
          <GripVertical className="h-3.5 w-3.5 stroke-[1.75] shrink-0 text-[#94A3B8] dark:text-[#64748B]" />
          <Sigma className="h-3.5 w-3.5 stroke-[1.75] shrink-0 text-[#526071] dark:text-[#929BA9]" />
          <span className="font-semibold text-[11.5px] tracking-tight truncate">
            {tr('Profit Gabungan', 'Combined P&L')}
          </span>
          <span aria-hidden="true" className="text-[#CBD5E1] dark:text-[#333B48]">
            ·
          </span>
          <span className="text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] truncate">
            {cleanTicker}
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
              aria-label={tr('Kembalikan posisi HUD gabungan', 'Reset combined HUD position')}
              title={tr('Reset posisi kartu', 'Reset card position')}
              className="inline-flex items-center justify-center h-5 w-5 rounded text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] cursor-pointer"
            >
              <LocateFixed className="h-3 w-3 stroke-[1.75]" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setCollapsedPersist(true)}
            aria-label={tr('Ciutkan HUD gabungan', 'Collapse combined HUD')}
            className="inline-flex items-center justify-center h-5 w-5 rounded text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] cursor-pointer"
          >
            <ChevronUp className="h-3.5 w-3.5 stroke-[1.75]" />
          </button>
        </div>
      </div>

      {/* Combined Total Readout */}
      <div className="flex items-baseline justify-between gap-2">
        <div className="min-w-0">
          <div
            className={`text-xl font-bold font-mono-numbers tabular-nums leading-none ${
              hasAnyData ? toneForNumber(totalUsd) : 'text-[#526071] dark:text-[#929BA9]'
            }`}
          >
            {hasAnyData ? formatUsdProfit(totalUsd) : '—'}
          </div>
          <div className="mt-1 text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]">
            {decisive > 0 || totalBe > 0
              ? `WR ${combinedWr !== null ? `${combinedWr.toFixed(1)}%` : '—'} · ${totalWins}W${totalBe > 0 ? `/${totalBe}BE` : ''}/${totalLosses}L${totalRunning > 0 ? ` · ${totalRunning} run` : ''}`
              : tr('Belum ada trade selesai', 'No closed trades yet')}
          </div>
        </div>
        {hasAnyData && (
          <div className="text-right font-mono-numbers tabular-nums shrink-0">
            <div className={`text-[12.5px] font-semibold leading-none ${toneForNumber(totalR)}`}>
              {totalR > 0 ? `+${totalR}R` : `${totalR}R`}
            </div>
            <div className="mt-1 text-[10px] text-[#526071] dark:text-[#929BA9]">
              {totalPips > 0 ? `+${totalPips}` : totalPips}p
            </div>
          </div>
        )}
      </div>

      {/* Read-only Per-Indicator Breakdown (Settings stay in each indicator) */}
      <div className="divide-y divide-[#E4E4E7] dark:divide-[#20252D] rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11]">
        {renderMethodRow('SMC', { ...smcRow, usd: smcDisplayUsd })}
        {renderMethodRow('SNR', { ...snrRow, usd: snrDisplayUsd })}
        {(microStepEnabled || stepRow.hasData) &&
          renderMethodRow('Step', { ...stepRow, usd: stepDisplayUsd })}
        {(cryptoEnabled || cryptoRow.hasData) &&
          renderMethodRow('Crypto', { ...cryptoRow, usd: cryptoDisplayUsd })}
      </div>

      {/* Quiet Footer Note */}
      <div className="text-[9.5px] text-[#64748B] dark:text-[#929BA9] leading-snug">
        {canUseChronoSim
          ? `Eq ${formatEquityUsd(endingEquityUsd)} (${roiPct > 0 ? `+${roiPct}%` : `${roiPct}%`}) · DD -${simResult.maxDrawdownPct.toFixed(1)}%`
          : tr(
              'Hanya ringkasan profit. Atur target, lot & filter di masing-masing indikator.',
              'Read-only profit summary. Adjust target, lot & filters in each indicator.'
            )}
      </div>
    </div>
  );
};
