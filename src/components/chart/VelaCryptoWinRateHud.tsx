/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Standalone collapsible & draggable Binance USDⓈ-M Futures HUD exclusively for
 * `TradeVault Crypto VWAP-Fib`. Simulates dynamic wallet equity, isolated margin
 * open %, leverage, compounding vs fixed capital, liquidation checks, and time-stop exits.
 * Zero MT5 lot/pip terminology, zero pill rounding.
 */

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, GripVertical, LocateFixed } from 'lucide-react';
import {
  normalizeVelaTickerKey,
  type VelaReplayWrMode,
  type VelaWrStatsBucket,
} from '../../utils/velaSmcSnrIndicator';
import {
  computeCryptoExchangeSizing,
  formatCompactUsdt,
  formatUsdt,
  simulateCryptoFuturesWallet,
  type CryptoSizingMode,
  type CryptoWalletMode,
  type VelaCryptoVwapFibSettings,
  type VelaCryptoVwapFibSnapshot,
} from '../../utils/velaCryptoVwapFibIndicator';

export interface VelaCryptoWinRateHudProps {
  snapshot: VelaCryptoVwapFibSnapshot;
  settings: VelaCryptoVwapFibSettings;
  defaultTargetLabel: string;
  accountCapitalUsdt?: number;
  riskPercent?: number;
  showNetUsdt?: boolean;
  replayWrMode?: VelaReplayWrMode;
  defaultCollapsed?: boolean;
  isEn: boolean;
  viewMode?: 'floating' | 'pill' | 'detail';
  isExpanded?: boolean;
  onToggleExpanded?: () => void;
  onChangeReplayWrMode?: (mode: VelaReplayWrMode) => void;
  onChangeCapitalUsdt?: (capitalUsdt: number) => void;
  onChangeRiskPercent?: (riskPct: number) => void;
  onPatchSettings?: (patch: Partial<VelaCryptoVwapFibSettings>) => void;
  onOpenSignalManager: () => void;
}

interface HudPosition {
  x: number;
  y: number;
}

const CRYPTO_HUD_POS_STORAGE_KEY = 'tradevault_vela_crypto_wr_hud_pos_v2';
const HUD_EDGE_PADDING_PX = 6;
const DRAG_THRESHOLD_PX = 5;

function loadSavedPos(): HudPosition | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CRYPTO_HUD_POS_STORAGE_KEY);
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
    // ignore
  }
  return null;
}

function savePos(pos: HudPosition | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (pos === null) window.localStorage.removeItem(CRYPTO_HUD_POS_STORAGE_KEY);
    else window.localStorage.setItem(CRYPTO_HUD_POS_STORAGE_KEY, JSON.stringify(pos));
  } catch {
    // ignore
  }
}

export const VelaCryptoWinRateHud: React.FC<VelaCryptoWinRateHudProps> = ({
  snapshot,
  settings,
  defaultTargetLabel,
  accountCapitalUsdt,
  riskPercent,
  showNetUsdt,
  replayWrMode,
  defaultCollapsed = true,
  isEn,
  viewMode = 'floating',
  isExpanded = false,
  onToggleExpanded,
  onChangeReplayWrMode,
  onChangeCapitalUsdt,
  onChangeRiskPercent,
  onPatchSettings,
  onOpenSignalManager,
}) => {
  const [collapsed, setCollapsed] = useState<boolean>(viewMode !== 'detail' && defaultCollapsed);
  const [dirTab, setDirTab] = useState<'all' | 'long' | 'short'>('all');
  const [pos, setPos] = useState<HudPosition | null>(() => loadSavedPos());
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const effCapital = accountCapitalUsdt ?? settings.accountCapitalUsdt;
  const effRiskPct = riskPercent ?? settings.riskPercent;
  const effShowNetUsdt = showNetUsdt ?? settings.showNetUsdt;
  const effReplayWrMode = replayWrMode ?? settings.replayWrMode ?? snapshot.replayWrMode;
  const effSizingMode = settings.sizingMode;
  const effWalletMode = settings.walletMode;
  const effMarginOpenPct = settings.marginOpenPct;
  const effLeverage = settings.maxLeverage;

  const [capDraft, setCapDraft] = useState<string>(() => String(Math.round(effCapital)));
  const [marginDraft, setMarginDraft] = useState<string>(() =>
    effMarginOpenPct.toFixed(1).replace(/\.0$/, '')
  );
  const [riskDraft, setRiskDraft] = useState<string>(() =>
    effRiskPct.toFixed(2).replace(/\.?0+$/, '')
  );
  const [levDraft, setLevDraft] = useState<string>(() => String(Math.round(effLeverage)));

  useEffect(() => {
    const parsed = Number(capDraft.replace(/[,$\s]/g, ''));
    if (!Number.isFinite(parsed) || Math.abs(parsed - effCapital) >= 1) {
      setCapDraft(String(Math.round(effCapital)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effCapital]);

  useEffect(() => {
    const parsed = Number(marginDraft.replace(',', '.'));
    if (!Number.isFinite(parsed) || Math.abs(parsed - effMarginOpenPct) >= 0.1) {
      setMarginDraft(effMarginOpenPct.toFixed(1).replace(/\.0$/, ''));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effMarginOpenPct]);

  useEffect(() => {
    const parsed = Number(riskDraft.replace(',', '.'));
    if (!Number.isFinite(parsed) || Math.abs(parsed - effRiskPct) >= 0.01) {
      setRiskDraft(effRiskPct.toFixed(2).replace(/\.?0+$/, ''));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effRiskPct]);

  useEffect(() => {
    const parsed = Number(levDraft);
    if (!Number.isFinite(parsed) || Math.round(parsed) !== Math.round(effLeverage)) {
      setLevDraft(String(Math.round(effLeverage)));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effLeverage]);

  const patch = useCallback(
    (next: Partial<VelaCryptoVwapFibSettings>) => {
      if (onPatchSettings) {
        onPatchSettings(next);
        return;
      }
      if (next.accountCapitalUsdt !== undefined && onChangeCapitalUsdt) {
        onChangeCapitalUsdt(next.accountCapitalUsdt);
      }
      if (next.riskPercent !== undefined && onChangeRiskPercent) {
        onChangeRiskPercent(next.riskPercent);
      }
      if (next.replayWrMode !== undefined && onChangeReplayWrMode) {
        onChangeReplayWrMode(next.replayWrMode);
      }
    },
    [onPatchSettings, onChangeCapitalUsdt, onChangeRiskPercent, onChangeReplayWrMode]
  );

  const cardRef = useRef<HTMLDivElement | null>(null);
  const posRef = useRef<HudPosition | null>(pos);
  posRef.current = pos;
  const dragCleanupRef = useRef<(() => void) | null>(null);

  const tr = (idText: string, enText: string) => (isEn ? enText : idText);

  const commitCapital = useCallback(
    (raw: string) => {
      const parsed = Number(raw.replace(/[,$\s]/g, ''));
      const next = Number.isFinite(parsed)
        ? Math.min(1_000_000, Math.max(10, Math.round(parsed)))
        : effCapital;
      setCapDraft(String(next));
      if (next !== effCapital) patch({ accountCapitalUsdt: next });
    },
    [effCapital, patch]
  );

  const stepCapital = useCallback(
    (dir: 1 | -1) => {
      const step = effCapital < 200 ? 25 : effCapital < 1000 ? 100 : effCapital < 5000 ? 250 : 500;
      const next = Math.min(1_000_000, Math.max(10, Math.round(effCapital + dir * step)));
      setCapDraft(String(next));
      patch({ accountCapitalUsdt: next });
    },
    [effCapital, patch]
  );

  const commitMarginPct = useCallback(
    (raw: string) => {
      const parsed = Number(raw.replace(',', '.'));
      const next = Number.isFinite(parsed)
        ? Number(Math.min(100, Math.max(1, parsed)).toFixed(1))
        : effMarginOpenPct;
      setMarginDraft(next.toFixed(1).replace(/\.0$/, ''));
      if (next !== effMarginOpenPct) patch({ marginOpenPct: next });
    },
    [effMarginOpenPct, patch]
  );

  const stepMarginPct = useCallback(
    (delta: number) => {
      const next = Number(Math.min(100, Math.max(1, effMarginOpenPct + delta)).toFixed(1));
      setMarginDraft(next.toFixed(1).replace(/\.0$/, ''));
      patch({ marginOpenPct: next });
    },
    [effMarginOpenPct, patch]
  );

  const commitRisk = useCallback(
    (raw: string) => {
      const parsed = Number(raw.replace(',', '.'));
      const next = Number.isFinite(parsed)
        ? Number(Math.min(10, Math.max(0.25, parsed)).toFixed(2))
        : effRiskPct;
      setRiskDraft(next.toFixed(2).replace(/\.?0+$/, ''));
      if (next !== effRiskPct) patch({ riskPercent: next });
    },
    [effRiskPct, patch]
  );

  const stepRisk = useCallback(
    (delta: number) => {
      const next = Number(Math.min(10, Math.max(0.25, effRiskPct + delta)).toFixed(2));
      setRiskDraft(next.toFixed(2).replace(/\.?0+$/, ''));
      patch({ riskPercent: next });
    },
    [effRiskPct, patch]
  );

  const commitLeverage = useCallback(
    (raw: string) => {
      const parsed = Number(raw);
      const next = Number.isFinite(parsed)
        ? Math.min(50, Math.max(1, Math.round(parsed)))
        : effLeverage;
      setLevDraft(String(next));
      if (next !== effLeverage) patch({ maxLeverage: next });
    },
    [effLeverage, patch]
  );

  const stepLeverage = useCallback(
    (dir: 1 | -1) => {
      const step = effLeverage < 10 ? 1 : effLeverage < 20 ? 2 : 5;
      const next = Math.min(50, Math.max(1, Math.round(effLeverage + dir * step)));
      setLevDraft(String(next));
      patch({ maxLeverage: next });
    },
    [effLeverage, patch]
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
    if (viewMode !== 'floating') return;
    if (posRef.current === null) return;
    const clamped = clampPosition(posRef.current.x, posRef.current.y);
    if (clamped.x !== posRef.current.x || clamped.y !== posRef.current.y) {
      setPos(clamped);
      savePos(clamped);
    }
  }, [collapsed, dirTab, snapshot.ticker, clampPosition, viewMode]);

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

  const isReplay = snapshot.isReplay;
  const activeStats = snapshot.dismissedCount > 0 ? snapshot.filteredStats : snapshot.stats;
  const metrics = snapshot.dismissedCount > 0 ? snapshot.filteredMetrics : snapshot.metrics;
  const bucket: VelaWrStatsBucket =
    dirTab === 'long'
      ? activeStats.long
      : dirTab === 'short'
        ? activeStats.short
        : activeStats.all;

  const wallet = useMemo(
    () =>
      simulateCryptoFuturesWallet({
        signals: snapshot.signals,
        settings: {
          sizingMode: effSizingMode,
          walletMode: effWalletMode,
          accountCapitalUsdt: effCapital,
          marginOpenPct: effMarginOpenPct,
          riskPercent: effRiskPct,
          maxLeverage: effLeverage,
          replayWrMode: effReplayWrMode,
        },
        directionFilter: dirTab,
        isReplay,
        replayAnchorTimeMs: snapshot.replayAnchorTimeMs,
        includeDismissed: snapshot.dismissedCount === 0,
      }),
    [
      snapshot.signals,
      snapshot.replayAnchorTimeMs,
      snapshot.dismissedCount,
      effSizingMode,
      effWalletMode,
      effCapital,
      effMarginOpenPct,
      effRiskPct,
      effLeverage,
      effReplayWrMode,
      dirTab,
      isReplay,
    ]
  );

  const sampleSlPct = metrics.avgSlPct > 0 ? metrics.avgSlPct : 1.2;
  const previewSizing = useMemo(
    () =>
      computeCryptoExchangeSizing({
        entry: snapshot.lastPrice && snapshot.lastPrice > 0 ? snapshot.lastPrice : 100,
        slPct: sampleSlPct,
        accountCapitalUsdt: effCapital,
        riskPercent: effRiskPct,
        feePctRoundTrip: snapshot.feePctRoundTrip,
        maxLeverage: effLeverage,
        sizingMode: effSizingMode,
        marginOpenPct: effMarginOpenPct,
      }),
    [
      snapshot.lastPrice,
      snapshot.feePctRoundTrip,
      sampleSlPct,
      effCapital,
      effRiskPct,
      effLeverage,
      effSizingMode,
      effMarginOpenPct,
    ]
  );

  const displayTicker = normalizeVelaTickerKey(snapshot.ticker);
  const tfTag = snapshot.timeframe === '15' ? 'M15' : 'M30';
  const orderTag = snapshot.executionMode === 'LIMIT_MAKER' ? 'LMT' : 'MKT';
  const holdLimitTag = snapshot.maxHoldHours > 0 ? `${snapshot.maxHoldHours}h` : '∞';
  const resolved = bucket.wins + bucket.losses;
  const wrDisplay = bucket.winRatePct !== null ? `${bucket.winRatePct.toFixed(1)}%` : '—';

  const netUsdt = wallet.netProfitUsdt;
  const netUsdtStr = formatUsdt(netUsdt);
  const roiStr = `${wallet.roiPct > 0 ? '+' : ''}${wallet.roiPct.toFixed(1)}%`;
  const netR = bucket.netR;

  const wrToneClass =
    bucket.winRatePct === null
      ? 'text-[#0F172A] dark:text-[#F2F4F7]'
      : netR > 0 || bucket.winRatePct >= 45
        ? 'text-[#059669] dark:text-[#00A878]'
        : netR === 0
          ? 'text-[#D97706] dark:text-[#F59E0B]'
          : 'text-[#E11D48] dark:text-[#E05260]';

  const netRToneClass =
    netR > 0
      ? 'text-[#059669] dark:text-[#00A878]'
      : netR < 0
        ? 'text-[#E11D48] dark:text-[#E05260]'
        : 'text-[#526071] dark:text-[#929BA9]';

  const profitToneClass =
    netUsdt > 0
      ? 'text-[#059669] dark:text-[#00A878]'
      : netUsdt < 0
        ? 'text-[#E11D48] dark:text-[#E05260]'
        : 'text-[#526071] dark:text-[#929BA9]';

  const positionClass =
    pos !== null ? '' : defaultCollapsed ? 'bottom-16 right-[58px] sm:right-[74px]' : 'bottom-9 left-2.5';
  const positionStyle: React.CSSProperties | undefined =
    pos !== null ? { left: `${pos.x}px`, top: `${pos.y}px` } : undefined;
  const dragOutlineClass = isDragging
    ? 'ring-1 ring-[#0F172A]/25 dark:ring-[#F2F4F7]/30'
    : '';

  if (viewMode === 'pill') {
    return (
      <button
        type="button"
        data-testid="vela-crypto-wr-hud"
        onClick={onToggleExpanded}
        aria-expanded={isExpanded}
        className={`inline-flex items-center gap-1 h-6 px-2 rounded-md border text-[10px] font-medium select-none cursor-pointer touch-manipulation transition-colors backdrop-blur-sm whitespace-nowrap shrink-0 ${
          isExpanded
            ? 'bg-[#0F172A] border-[#0F172A] text-white dark:bg-[#F2F4F7] dark:border-[#F2F4F7] dark:text-[#050607]'
            : 'bg-white/92 dark:bg-[#0C0F14]/92 border-[#E4E4E7]/90 dark:border-[#20252D]/90 text-[#0F172A] dark:text-[#F2F4F7] hover:bg-white dark:hover:bg-[#101318]'
        }`}
      >
        <span className={isExpanded ? 'opacity-80' : 'text-[#F59E0B]'}>
          {snapshot.isSimMode ? 'Crypto·SIM' : 'Crypto'}
        </span>
        <span className={`font-mono-numbers tabular-nums font-bold ${isExpanded ? '' : wrToneClass}`}>
          {bucket.winRatePct !== null ? `${Math.round(bucket.winRatePct)}%` : '—'}
        </span>
        {effShowNetUsdt && resolved > 0 && (
          <span
            className={`font-mono-numbers tabular-nums font-semibold ${
              isExpanded ? 'opacity-90' : wallet.isBlown ? 'text-[#E11D48] dark:text-[#E05260]' : profitToneClass
            }`}
          >
            {wallet.isBlown ? 'REKT' : formatCompactUsdt(netUsdt)}
          </span>
        )}
      </button>
    );
  }

  if (viewMode === 'detail') {
    return (
      <div
        data-testid="vela-crypto-wr-hud"
        className="w-[272px] rounded-lg bg-white/96 dark:bg-[#0C0F14]/96 backdrop-blur-md border border-[#E4E4E7] dark:border-[#20252D] shadow-lg text-[#0F172A] dark:text-[#F2F4F7] p-2.5 space-y-1.5 text-[10.5px] select-none"
      >
        {/* Slim header */}
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1 min-w-0">
            <span className="font-semibold text-[10.5px] text-[#D97706] dark:text-[#F59E0B] truncate">
              {snapshot.isSimMode ? 'Binance · SIM' : 'Binance'}
            </span>
            <span className="text-[9.5px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] truncate">
              {displayTicker} · {tfTag} · {orderTag} · {holdLimitTag}
            </span>
          </div>
          <div className="flex items-center gap-0.5 shrink-0">
            {isReplay && onChangeReplayWrMode && (
              <button
                type="button"
                onClick={() =>
                  patch({
                    replayWrMode:
                      effReplayWrMode === 'SESSION_RESET' ? 'CUMULATIVE' : 'SESSION_RESET',
                  })
                }
                className="h-5 px-1.5 rounded border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#101318] text-[9px] font-medium text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer"
              >
                {effReplayWrMode === 'SESSION_RESET' ? tr('Sesi', 'Run') : tr('Kum', 'All')}
              </button>
            )}
            <button
              type="button"
              onClick={onToggleExpanded}
              aria-label={tr('Tutup detail Crypto', 'Close Crypto detail')}
              className="inline-flex items-center justify-center h-5 w-5 rounded text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer shrink-0"
            >
              <ChevronDown className="h-3 w-3 stroke-[1.75]" />
            </button>
          </div>
        </div>

        {/* KPI Row */}
        <div className="space-y-0.5">
          <div className="flex items-baseline justify-between gap-2 font-mono-numbers tabular-nums">
            <div className="flex items-baseline gap-1.5 min-w-0">
              <span className={`text-[15px] font-bold leading-none ${wrToneClass}`}>
                {wrDisplay}
              </span>
              <span className="text-[9.5px] text-[#526071] dark:text-[#929BA9] truncate">
                {bucket.wins}W{bucket.breakevens > 0 ? `/${bucket.breakevens}B` : ''}/{bucket.losses}L · {defaultTargetLabel}
              </span>
            </div>
            <div className="text-right shrink-0">
              {effShowNetUsdt ? (
                <div className="flex items-baseline gap-1 justify-end">
                  <span className={`text-[12.5px] font-bold leading-none ${profitToneClass}`}>
                    {netUsdtStr}
                  </span>
                  <span className={`text-[9.5px] font-semibold leading-none ${profitToneClass}`}>
                    ({roiStr})
                  </span>
                </div>
              ) : (
                <div className={`text-[11px] font-semibold leading-none ${netRToneClass}`}>
                  {netR > 0 ? `+${netR}R` : `${netR}R`}
                </div>
              )}
            </div>
          </div>

          {/* Equity / DD / Fee / Liq / Time-Exit Row */}
          <div className="flex items-center justify-between gap-1 text-[9px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]">
            <span className="truncate">
              {wallet.isBlown ? (
                <span className="font-bold text-[#E11D48] dark:text-[#E05260]">
                  REKT · Eq {formatUsdt(wallet.endingEquityUsdt, false)}
                </span>
              ) : (
                <>
                  Eq <span className="text-[#0F172A] dark:text-[#F2F4F7] font-semibold">{formatUsdt(wallet.endingEquityUsdt, false)}</span>
                </>
              )}
              {' · '}DD -{wallet.maxDrawdownPct.toFixed(1)}%
            </span>
            <span className="shrink-0 flex items-center gap-1">
              <span>Fee -{formatUsdt(wallet.totalFeeUsdt, false)}</span>
              {wallet.liquidations > 0 && (
                <span className="px-1 py-0.2 rounded bg-[#E11D48]/15 text-[#E11D48] dark:text-[#E05260] font-bold">
                  LIQ {wallet.liquidations}
                </span>
              )}
            </span>
          </div>

          {/* Hold Time & Trend Bias */}
          <div className="flex items-center justify-between gap-1 text-[9px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]">
            <span>
              Hold {wallet.medianHoldHours}h/{wallet.maxHoldHoursObserved}h · TO:{wallet.timeExits}
            </span>
            <span>
              PF {metrics.profitFactor.toFixed(2)} · 4H {snapshot.htfTrendBias === 'BULLISH' ? 'BULL' : snapshot.htfTrendBias === 'BEARISH' ? 'BEAR' : 'FLAT'}
            </span>
          </div>
        </div>

        {/* Inline Binance Futures Order Controls */}
        <div className="pt-1.5 border-t border-[#E4E4E7]/80 dark:border-[#20252D]/80 space-y-1.5">
          {/* Mode + Wallet toggles */}
          <div className="flex items-center gap-1 text-[9px]">
            <div className="flex-1 grid grid-cols-2 p-0.5 rounded bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D]">
              {(
                [
                  { id: 'MARGIN_LEVERAGE', label: tr('Margin×Lev', 'Margin×Lev') },
                  { id: 'RISK_PERCENT', label: tr('Risk %', 'Risk %') },
                ] as Array<{ id: CryptoSizingMode; label: string }>
              ).map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => patch({ sizingMode: m.id })}
                  className={`h-4.5 rounded font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    effSizingMode === m.id
                      ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7]'
                      : 'text-[#526071] dark:text-[#929BA9]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 p-0.5 rounded bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D]">
              {(
                [
                  { id: 'COMPOUND', label: 'Comp' },
                  { id: 'FIXED', label: 'Fix' },
                ] as Array<{ id: CryptoWalletMode; label: string }>
              ).map((w) => (
                <button
                  key={w.id}
                  type="button"
                  onClick={() => patch({ walletMode: w.id })}
                  className={`h-4.5 px-1.5 rounded font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    effWalletMode === w.id
                      ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7]'
                      : 'text-[#526071] dark:text-[#929BA9]'
                  }`}
                >
                  {w.label}
                </button>
              ))}
            </div>
          </div>

          {/* 3-Column Futures Ticket Inputs: Modal $ | Margin% or Risk% | Lev x */}
          <div className="grid grid-cols-3 gap-1 font-mono-numbers tabular-nums text-[9.5px]">
            {/* Modal ($) */}
            <div className="space-y-0.5">
              <span className="block font-sans text-[8.5px] text-[#64748B] dark:text-[#929BA9]">
                {tr('Modal $', 'Capital $')}
              </span>
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => stepCapital(-1)}
                  className="inline-flex items-center justify-center h-5 w-4 rounded-l border border-r-0 border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#101318] cursor-pointer"
                >
                  −
                </button>
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="Modal USDT"
                  value={capDraft}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!/^[0-9]*$/.test(val)) return;
                    setCapDraft(val);
                    const parsed = Number(val);
                    if (Number.isFinite(parsed) && parsed >= 10 && parsed <= 1_000_000) {
                      patch({ accountCapitalUsdt: Math.round(parsed) });
                    }
                  }}
                  onBlur={() => commitCapital(capDraft)}
                  className="w-full min-w-0 h-5 px-0.5 border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] text-center font-semibold text-[#0F172A] dark:text-[#F2F4F7] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => stepCapital(1)}
                  className="inline-flex items-center justify-center h-5 w-4 rounded-r border border-l-0 border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#101318] cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            {/* Margin Open % OR Risk % */}
            {effSizingMode === 'MARGIN_LEVERAGE' ? (
              <div className="space-y-0.5">
                <span className="block font-sans text-[8.5px] text-[#64748B] dark:text-[#929BA9]">
                  {tr('Open %', 'Margin %')}
                </span>
                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={() => stepMarginPct(-5)}
                    className="inline-flex items-center justify-center h-5 w-4 rounded-l border border-r-0 border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#101318] cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label="Margin Open %"
                    value={marginDraft}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!/^[0-9.,]*$/.test(val)) return;
                      setMarginDraft(val);
                      const parsed = Number(val.replace(',', '.'));
                      if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 100) {
                        patch({ marginOpenPct: Number(parsed.toFixed(1)) });
                      }
                    }}
                    onBlur={() => commitMarginPct(marginDraft)}
                    className="w-full min-w-0 h-5 px-0.5 border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] text-center font-semibold text-[#0F172A] dark:text-[#F2F4F7] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => stepMarginPct(5)}
                    className="inline-flex items-center justify-center h-5 w-4 rounded-r border border-l-0 border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#101318] cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-0.5">
                <span className="block font-sans text-[8.5px] text-[#64748B] dark:text-[#929BA9]">
                  Risk %
                </span>
                <div className="flex items-center">
                  <button
                    type="button"
                    onClick={() => stepRisk(-0.25)}
                    className="inline-flex items-center justify-center h-5 w-4 rounded-l border border-r-0 border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#101318] cursor-pointer"
                  >
                    −
                  </button>
                  <input
                    type="text"
                    inputMode="decimal"
                    aria-label="Risk %"
                    value={riskDraft}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (!/^[0-9.,]*$/.test(val)) return;
                      setRiskDraft(val);
                      const parsed = Number(val.replace(',', '.'));
                      if (Number.isFinite(parsed) && parsed >= 0.25 && parsed <= 10) {
                        patch({ riskPercent: Number(parsed.toFixed(2)) });
                      }
                    }}
                    onBlur={() => commitRisk(riskDraft)}
                    className="w-full min-w-0 h-5 px-0.5 border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] text-center font-semibold text-[#0F172A] dark:text-[#F2F4F7] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => stepRisk(0.25)}
                    className="inline-flex items-center justify-center h-5 w-4 rounded-r border border-l-0 border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#101318] cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {/* Leverage (x) */}
            <div className="space-y-0.5">
              <span className="block font-sans text-[8.5px] text-[#64748B] dark:text-[#929BA9]">
                Lev (x)
              </span>
              <div className="flex items-center">
                <button
                  type="button"
                  onClick={() => stepLeverage(-1)}
                  className="inline-flex items-center justify-center h-5 w-4 rounded-l border border-r-0 border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#101318] cursor-pointer"
                >
                  −
                </button>
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="Leverage x"
                  value={levDraft}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!/^[0-9]*$/.test(val)) return;
                    setLevDraft(val);
                    const parsed = Number(val);
                    if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 50) {
                      patch({ maxLeverage: Math.round(parsed) });
                    }
                  }}
                  onBlur={() => commitLeverage(levDraft)}
                  className="w-full min-w-0 h-5 px-0.5 border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] text-center font-semibold text-[#0F172A] dark:text-[#F2F4F7] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => stepLeverage(1)}
                  className="inline-flex items-center justify-center h-5 w-4 rounded-r border border-l-0 border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#101318] cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>
          </div>

          {/* Live Order Calculation Strip */}
          <div className="flex items-center justify-between gap-1 text-[8.8px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]">
            <span className="truncate">
              Pos ${previewSizing.notionalUsdt.toFixed(0)} · SL {previewSizing.effectiveRiskPct.toFixed(1)}% (${previewSizing.riskUsdt.toFixed(1)})
            </span>
            <span className="shrink-0 flex items-center gap-1">
              <span className={previewSizing.willLiquidateAtSl ? 'text-[#E11D48] dark:text-[#E05260] font-semibold' : ''}>
                Liq ~{previewSizing.liqDistPct.toFixed(1)}%
              </span>
              <button
                type="button"
                onClick={onOpenSignalManager}
                className="text-[9.5px] font-sans font-medium text-[#0F172A] dark:text-[#F2F4F7] hover:underline cursor-pointer shrink-0 ml-1"
              >
                {tr('Atur', 'Setup')}
              </button>
            </span>
          </div>

          {previewSizing.willLiquidateAtSl && (
            <div className="flex items-center gap-1 text-[8.8px] text-[#E11D48] dark:text-[#E05260]">
              <AlertTriangle className="h-2.5 w-2.5 shrink-0" />
              <span>
                {tr(
                  `Liq ~${previewSizing.liqDistPct.toFixed(1)}% lebih dekat dari avg SL ${sampleSlPct.toFixed(2)}% (turunkan lev!)`,
                  `Liq ~${previewSizing.liqDistPct.toFixed(1)}% is tighter than avg SL ${sampleSlPct.toFixed(2)}%`
                )}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Legacy floating fallback card
  if (collapsed) {
    return (
      <div
        ref={cardRef}
        data-testid="vela-crypto-wr-hud"
        onPointerDown={(e) => handlePointerDown(e, true)}
        style={positionStyle}
        className={`absolute ${positionClass} z-20 inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white/92 dark:bg-[#0C0F14]/92 backdrop-blur-md border border-[#E4E4E7] dark:border-[#20252D] shadow-sm text-[10.5px] text-[#0F172A] dark:text-[#F2F4F7] select-none cursor-grab active:cursor-grabbing touch-none ${dragOutlineClass}`}
      >
        <GripVertical className="h-3 w-3 text-[#94A3B8] shrink-0" />
        <span className="font-semibold text-[#D97706] dark:text-[#F59E0B]">Crypto</span>
        <span className={`font-mono-numbers tabular-nums font-bold ${wrToneClass}`}>{wrDisplay}</span>
        {effShowNetUsdt && resolved > 0 && (
          <span className={`font-mono-numbers tabular-nums font-semibold ${profitToneClass}`}>
            {wallet.isBlown ? 'REKT' : formatCompactUsdt(netUsdt)}
          </span>
        )}
        <ChevronUp className="h-3 w-3 text-[#526071] dark:text-[#929BA9]" />
      </div>
    );
  }

  return (
    <div
      ref={cardRef}
      data-testid="vela-crypto-wr-hud"
      style={positionStyle}
      className={`absolute ${positionClass} z-20 w-[264px] rounded-xl bg-white/95 dark:bg-[#0C0F14]/95 backdrop-blur-md border border-[#E4E4E7] dark:border-[#20252D] shadow-lg text-[#0F172A] dark:text-[#F2F4F7] p-2.5 space-y-2 text-[10.5px] select-none ${dragOutlineClass}`}
    >
      <div
        onPointerDown={(e) => handlePointerDown(e, false)}
        className="flex items-center justify-between gap-1 cursor-grab active:cursor-grabbing touch-none"
      >
        <div className="flex items-center gap-1 min-w-0">
          <GripVertical className="h-3 w-3 text-[#94A3B8] shrink-0" />
          <span className="font-semibold text-[#D97706] dark:text-[#F59E0B]">Binance</span>
          <span className="font-mono-numbers tabular-nums text-[9.5px] text-[#526071] dark:text-[#929BA9] truncate">
            {displayTicker} · {tfTag} · {orderTag} · {holdLimitTag}
          </span>
        </div>
        <div className="flex items-center gap-0.5">
          {pos !== null && (
            <button
              type="button"
              onClick={handleResetPosition}
              className="inline-flex items-center justify-center h-5 w-5 rounded text-[#526071] dark:text-[#929BA9] cursor-pointer"
            >
              <LocateFixed className="h-3 w-3" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setCollapsed(true)}
            className="inline-flex items-center justify-center h-5 w-5 rounded text-[#526071] dark:text-[#929BA9] cursor-pointer"
          >
            <ChevronDown className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 p-0.5 rounded-md bg-[#F4F4F5] dark:bg-[#050607] border border-[#E4E4E7] dark:border-[#20252D] text-[9.5px]">
        {(
          [
            { id: 'all', label: tr('Semua', 'All') },
            { id: 'long', label: 'Long' },
            { id: 'short', label: 'Short' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setDirTab(t.id)}
            className={`h-5 rounded font-medium cursor-pointer ${
              dirTab === t.id
                ? 'bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7]'
                : 'text-[#526071] dark:text-[#929BA9]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex items-baseline justify-between font-mono-numbers tabular-nums">
        <div>
          <span className={`text-[16px] font-bold ${wrToneClass}`}>{wrDisplay}</span>
          <span className="ml-1.5 text-[10px] text-[#526071] dark:text-[#929BA9]">
            {bucket.wins}W/{bucket.losses}L
          </span>
        </div>
        <span className={`text-[12px] font-bold ${profitToneClass}`}>
          {netUsdtStr} ({roiStr})
        </span>
      </div>

      <div className="flex items-center justify-between text-[9.5px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]">
        <span>
          Eq {formatUsdt(wallet.endingEquityUsdt, false)} · DD -{wallet.maxDrawdownPct.toFixed(1)}%
        </span>
        <button
          type="button"
          onClick={onOpenSignalManager}
          className="font-sans font-medium text-[#0F172A] dark:text-[#F2F4F7] hover:underline cursor-pointer"
        >
          {tr('Kelola Sinyal', 'Manage')}
        </button>
      </div>
    </div>
  );
};
