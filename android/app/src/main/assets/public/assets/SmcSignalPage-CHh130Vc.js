import { o as __toESM } from "./rolldown-runtime-DpEnGzO4.js";
import { h as setNewsCycleOfflineMode, on as createLucideIcon, sn as require_react, t as require_jsx_runtime } from "./jsx-runtime-CHQ_9HGC.js";
import { Mr as RefreshCw, Qr as CircleCheck, Tr as SlidersHorizontal, Zr as CircleX, fi as ArrowDownRight, jr as RotateCcw, mr as WifiOff, pi as require_react_dom, pr as X, qn as useLanguage, qr as Compass, ri as ChevronDown, si as Calendar, ui as ArrowUpRight, yr as Trash2 } from "./index-CYVE3QuW.js";
import { t as Wifi } from "./wifi-BEUUW1VR.js";
import { S as saveStoredTradingConfluenceMode, _ as loadStoredManualAmdOverride, a as SESSION_HOURS_WIB_CHANGE_EVENT, f as evaluateSmcSignalEngine, n as MANUAL_AMD_OVERRIDE_CHANGE_EVENT, s as TRADING_CONFLUENCE_MODE_CHANGE_EVENT, v as loadStoredSessionHoursWib, y as loadStoredTradingConfluenceMode } from "./confluenceEngine-CcSzLoW_.js";
import { n as useCycleConfluenceData } from "./useCycleConfluenceData-Mykjt461.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var BookmarkCheck = createLucideIcon("bookmark-check", [["path", {
	d: "m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2Z",
	key: "169p4p"
}], ["path", {
	d: "m9 10 2 2 4-4",
	key: "1gnqz4"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Bookmark = createLucideIcon("bookmark", [["path", {
	d: "m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z",
	key: "1fy3hk"
}]]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CirclePlus = createLucideIcon("circle-plus", [
	["circle", {
		cx: "12",
		cy: "12",
		r: "10",
		key: "1mglay"
	}],
	["path", {
		d: "M8 12h8",
		key: "1wcyev"
	}],
	["path", {
		d: "M12 8v8",
		key: "napkw2"
	}]
]);
// src/utils/smcSignalHistory.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_react_dom = require_react_dom();
var DEFAULT_AUTO_RESURFACE_MIN_ELAPSE_MS = 6e4;
var SIGNAL_SETUP_MATCH_TOLERANCE_USD = 4.5;
var SIGNAL_CROSS_TIER_MATCH_TOLERANCE_USD = 2.5;
function getWibDateKey(date = /* @__PURE__ */ new Date()) {
	try {
		const parts = new Intl.DateTimeFormat("en-CA", {
			timeZone: "Asia/Jakarta",
			year: "numeric",
			month: "2-digit",
			day: "2-digit"
		}).formatToParts(date);
		return `${parts.find((p) => p.type === "year")?.value ?? "2026"}-${parts.find((p) => p.type === "month")?.value ?? "01"}-${parts.find((p) => p.type === "day")?.value ?? "01"}`;
	} catch {
		const wibMs = date.getTime() + 252e5;
		return new Date(wibMs).toISOString().slice(0, 10);
	}
}
function getWibDateKeyFromIso(isoStr, fallbackDateKey) {
	if (!isoStr) return fallbackDateKey;
	const dt = new Date(isoStr);
	if (!Number.isFinite(dt.getTime())) return fallbackDateKey;
	return getWibDateKey(dt);
}
/**
* Resolves the effective WIB date key for a closed TP/SL history record:
* uses explicit `closedDateKey` or derives WIB date from `closedAtIso`, falling back to `dateKey`.
*/
function getSignalHistoryEffectiveDateKey(record) {
	if (record.closedDateKey && /^\d{4}-\d{2}-\d{2}$/.test(record.closedDateKey)) return record.closedDateKey;
	return getWibDateKeyFromIso(record.closedAtIso, record.dateKey);
}
function getAvailableHistoryDates(records, tradingMode, todayDateKey) {
	const dateSet = /* @__PURE__ */ new Set([todayDateKey]);
	for (const r of records) if (r.tradingMode === tradingMode && r.status !== "ACTIVE") dateSet.add(getSignalHistoryEffectiveDateKey(r));
	return Array.from(dateSet).sort((a, b) => a > b ? -1 : a < b ? 1 : 0);
}
function filterSignalHistoryRecords(params) {
	const { records, tradingMode, filterMode, customDateKey, todayDateKey, directionFilter = "ALL" } = params;
	const closedForMode = records.filter((r) => r.tradingMode === tradingMode && r.status !== "ACTIVE" && (directionFilter === "ALL" || r.direction === directionFilter));
	return [...filterMode === "ALL" ? closedForMode : filterMode === "TODAY" ? closedForMode.filter((r) => getSignalHistoryEffectiveDateKey(r) === todayDateKey) : closedForMode.filter((r) => getSignalHistoryEffectiveDateKey(r) === customDateKey)].sort((a, b) => (b.closedAtIso || b.createdAtIso).localeCompare(a.closedAtIso || a.createdAtIso));
}
function groupHistoryRecordsByDate(records) {
	const groups = /* @__PURE__ */ new Map();
	for (const item of records) {
		const key = getSignalHistoryEffectiveDateKey(item);
		const existing = groups.get(key);
		if (existing) existing.push(item);
		else groups.set(key, [item]);
	}
	return Array.from(groups.entries()).sort((a, b) => a[0] > b[0] ? -1 : a[0] < b[0] ? 1 : 0);
}
function computeSignalHistorySummary(records) {
	let tpCount = 0;
	let slCount = 0;
	let netPips = 0;
	for (const item of records) {
		if (item.status === "HIT_SL") slCount++;
		else tpCount++;
		netPips += item.resultPips ?? 0;
	}
	const totalClosed = tpCount + slCount;
	const winRate = totalClosed > 0 ? Math.round(tpCount / totalClosed * 100) : 0;
	return {
		tpCount,
		slCount,
		totalClosed,
		winRate,
		netPips
	};
}
function buildDeletedSignalSignatureKey(params) {
	return `${params.tradingMode}|${params.direction}|${params.tier}|${params.entryLimit.toFixed(1)}`;
}
function isMatchingSignalSetup(a, b, toleranceUsd = SIGNAL_SETUP_MATCH_TOLERANCE_USD, crossTierToleranceUsd = SIGNAL_CROSS_TIER_MATCH_TOLERANCE_USD) {
	if (a.tradingMode !== b.tradingMode || a.direction !== b.direction) return false;
	const diff = Math.abs(a.entryLimit - b.entryLimit);
	if (a.tier === b.tier) return diff < toleranceUsd;
	return diff <= crossTierToleranceUsd;
}
/**
* Records a deleted ACTIVE signal (ON_GOING or PREVIOUS) so later market scans
* can either re-surface it if the same setup appears again or keep it suppressed.
* Closed HISTORY items (HIT_TP* / HIT_SL) are intentionally excluded.
*/
function recordDeletedActiveSignal(deletedList, record, deletedAtIso = (/* @__PURE__ */ new Date()).toISOString()) {
	if (!record || record.status !== "ACTIVE") return deletedList;
	const originalBatchStatus = record.batchStatus === "PREVIOUS" ? "PREVIOUS" : "ON_GOING";
	return [{
		signatureKey: buildDeletedSignalSignatureKey({
			tradingMode: record.tradingMode,
			direction: record.direction,
			tier: record.tier,
			entryLimit: record.entryLimit
		}),
		tradingMode: record.tradingMode,
		direction: record.direction,
		tier: record.tier,
		headerTitle: record.headerTitle,
		entryLimit: record.entryLimit,
		originalBatchStatus,
		originalDateKey: record.dateKey,
		deletedAtIso
	}, ...deletedList.filter((d) => !isMatchingSignalSetup(d, {
		tradingMode: record.tradingMode,
		direction: record.direction,
		tier: record.tier,
		entryLimit: record.entryLimit
	}))].slice(0, 120);
}
/**
* Unified pure engine reconciling newly evaluated market setups against stored active signals
* and previously deleted (ON_GOING / PREVIOUS) signals.
*
* Modes:
* - `'FULL_PULL'` (`+ Tarik Sinyal Baru` or initial daily capture):
*   Rotates unmatched ON_GOING signals to PREVIOUS, keeps/promotes matching ACTIVE signals in ON_GOING
*   without duplicating or demoting them, and re-surfaces (or suppresses) matching deleted signals
*   depending on `resurfaceDeletedSignals`.
* - `'AUTO_RESURFACE_ONLY'` (background market analysis e.g. 1h/6h later):
*   Leaves untouched existing ON_GOING / PREVIOUS signals completely intact, and ONLY checks
*   whether any previously deleted signal re-appeared in the new market scan (when `resurfaceDeletedSignals` is true
*   and elapsed time since deletion >= `minAutoResurfaceElapseMs`).
*/
function reconcileIncomingSignalsWithDeleted(params) {
	const { storedSignals, deletedSignals, incomingGroups, tradingMode, currentDayKey, nowIso, nowWib, spotPrice, dominantBias, pdZone, positionPct, recommendedSide, resurfaceDeletedSignals, mode, isManualTrigger = false, minAutoResurfaceElapseMs = DEFAULT_AUTO_RESURFACE_MIN_ELAPSE_MS } = params;
	if (!spotPrice || spotPrice <= 0) return {
		nextSignals: storedSignals,
		nextDeletedSignals: deletedSignals,
		addedCount: 0,
		resurfacedCount: 0,
		promotedCount: 0,
		keptInOnGoingCount: 0,
		promotedFromPreviousCount: 0,
		archivedToPreviousCount: 0,
		suppressedCount: 0
	};
	const nowMs = new Date(nowIso).getTime();
	const existingForTodayMode = storedSignals.filter((r) => r.dateKey === currentDayKey && r.tradingMode === tradingMode);
	if (mode === "FULL_PULL" && !isManualTrigger && existingForTodayMode.length > 0) return {
		nextSignals: storedSignals,
		nextDeletedSignals: deletedSignals,
		addedCount: 0,
		resurfacedCount: 0,
		promotedCount: 0,
		keptInOnGoingCount: 0,
		promotedFromPreviousCount: 0,
		archivedToPreviousCount: 0,
		suppressedCount: 0
	};
	if (mode === "AUTO_RESURFACE_ONLY" && !resurfaceDeletedSignals) return {
		nextSignals: storedSignals,
		nextDeletedSignals: deletedSignals,
		addedCount: 0,
		resurfacedCount: 0,
		promotedCount: 0,
		keptInOnGoingCount: 0,
		promotedFromPreviousCount: 0,
		archivedToPreviousCount: 0,
		suppressedCount: 0
	};
	const existingActiveForMode = storedSignals.filter((r) => r.tradingMode === tradingMode && r.status === "ACTIVE");
	const deletedForMode = deletedSignals.filter((d) => d.tradingMode === tradingMode);
	const validIncoming = incomingGroups.map((group, idx) => ({
		group,
		idx
	})).filter(({ group }) => Boolean(group.entryLimit && group.entryLimit > 0));
	const activePairs = [];
	for (const { group, idx } of validIncoming) {
		const incomingCandidate = {
			tradingMode,
			direction: group.direction,
			tier: group.tier,
			entryLimit: group.entryLimit
		};
		for (const existing of existingActiveForMode) if (isMatchingSignalSetup(existing, incomingCandidate)) activePairs.push({
			incomingIdx: idx,
			existing,
			priceDiff: Math.abs(existing.entryLimit - group.entryLimit),
			sameTier: existing.tier === group.tier,
			isOnGoing: (existing.batchStatus || "ON_GOING") === "ON_GOING"
		});
	}
	activePairs.sort((a, b) => {
		if (Math.abs(a.priceDiff - b.priceDiff) > .25) return a.priceDiff - b.priceDiff;
		if (a.isOnGoing !== b.isOnGoing) return a.isOnGoing ? -1 : 1;
		if (a.existing.isTaken !== b.existing.isTaken) return a.existing.isTaken ? -1 : 1;
		if (a.sameTier !== b.sameTier) return a.sameTier ? -1 : 1;
		return b.existing.createdAtIso.localeCompare(a.existing.createdAtIso);
	});
	const matchedIncomingIndices = /* @__PURE__ */ new Set();
	const matchedExistingUids = /* @__PURE__ */ new Set();
	let promotedCount = 0;
	let keptInOnGoingCount = 0;
	let promotedFromPreviousCount = 0;
	for (const pair of activePairs) {
		if (matchedIncomingIndices.has(pair.incomingIdx) || matchedExistingUids.has(pair.existing.uid)) continue;
		matchedIncomingIndices.add(pair.incomingIdx);
		matchedExistingUids.add(pair.existing.uid);
		if (mode === "FULL_PULL") {
			promotedCount++;
			if (pair.isOnGoing) keptInOnGoingCount++;
			else promotedFromPreviousCount++;
		}
	}
	if (mode === "FULL_PULL") {
		for (const pair of activePairs) if (pair.isOnGoing && !matchedExistingUids.has(pair.existing.uid)) {
			matchedExistingUids.add(pair.existing.uid);
			keptInOnGoingCount++;
			promotedCount++;
		}
	}
	const deletedPairs = [];
	for (const { group, idx } of validIncoming) {
		if (matchedIncomingIndices.has(idx)) continue;
		const incomingCandidate = {
			tradingMode,
			direction: group.direction,
			tier: group.tier,
			entryLimit: group.entryLimit
		};
		for (const del of deletedForMode) if (isMatchingSignalSetup(del, incomingCandidate)) deletedPairs.push({
			incomingIdx: idx,
			deleted: del,
			priceDiff: Math.abs(del.entryLimit - group.entryLimit),
			sameTier: del.tier === group.tier
		});
	}
	deletedPairs.sort((a, b) => {
		if (Math.abs(a.priceDiff - b.priceDiff) > .25) return a.priceDiff - b.priceDiff;
		if (a.sameTier !== b.sameTier) return a.sameTier ? -1 : 1;
		return b.deleted.deletedAtIso.localeCompare(a.deleted.deletedAtIso);
	});
	const matchedDeletedByIncomingIdx = /* @__PURE__ */ new Map();
	const usedDeletedKeys = /* @__PURE__ */ new Set();
	for (const pair of deletedPairs) {
		if (matchedDeletedByIncomingIdx.has(pair.incomingIdx) || usedDeletedKeys.has(pair.deleted.signatureKey)) continue;
		matchedDeletedByIncomingIdx.set(pair.incomingIdx, pair.deleted);
		usedDeletedKeys.add(pair.deleted.signatureKey);
	}
	const consumedDeletedSignatures = /* @__PURE__ */ new Set();
	const newRecords = [];
	let resurfacedCount = 0;
	let suppressedCount = 0;
	for (const { group, idx } of validIncoming) {
		if (matchedIncomingIndices.has(idx)) continue;
		const matchingDeleted = matchedDeletedByIncomingIdx.get(idx);
		if (mode === "AUTO_RESURFACE_ONLY") {
			if (!matchingDeleted) continue;
			const deletedMs = new Date(matchingDeleted.deletedAtIso).getTime();
			if (!(Number.isFinite(nowMs) && Number.isFinite(deletedMs) ? nowMs - deletedMs >= minAutoResurfaceElapseMs : true)) continue;
		} else if (matchingDeleted && !resurfaceDeletedSignals) {
			suppressedCount++;
			continue;
		}
		const isResurfaced = Boolean(matchingDeleted && resurfaceDeletedSignals);
		if (matchingDeleted && isResurfaced) {
			consumedDeletedSignatures.add(matchingDeleted.signatureKey);
			resurfacedCount++;
		}
		const uidBase = Number.isFinite(nowMs) ? nowMs : Date.now();
		newRecords.push({
			uid: `${currentDayKey}-${tradingMode}-${group.direction}-${group.tier}-${uidBase}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
			dateKey: currentDayKey,
			createdAtIso: nowIso,
			createdTimeWib: nowWib,
			tradingMode,
			spotPriceAtCapture: spotPrice,
			dominantBias,
			pdZone,
			positionPct,
			recommendedSide,
			direction: group.direction,
			tier: group.tier,
			headerTitle: group.headerTitle,
			entryLimit: group.entryLimit,
			stopLoss: group.stopLoss,
			slPips: group.slPips,
			slPoints: group.slPoints,
			tp1: group.tp1,
			tp1Pips: group.tp1Pips,
			tp2: group.tp2,
			tpMax: group.tpMax,
			tpMaxRrLabel: group.tpMaxRrLabel,
			isTaken: false,
			status: "ACTIVE",
			batchStatus: "ON_GOING",
			promotedDateKey: currentDayKey,
			closedAtIso: null,
			closedDateKey: null,
			closedTimeWib: null,
			resultPips: null,
			resurfacedFromBatch: isResurfaced ? matchingDeleted.originalBatchStatus : null,
			resurfacedAtIso: isResurfaced ? nowIso : null
		});
	}
	let archivedToPreviousCount = 0;
	const updatedPrev = mode === "FULL_PULL" ? storedSignals.map((rec) => {
		if (rec.tradingMode !== tradingMode || rec.status !== "ACTIVE") return rec;
		if (matchedExistingUids.has(rec.uid)) return {
			...rec,
			batchStatus: "ON_GOING",
			promotedDateKey: currentDayKey,
			dominantBias,
			pdZone,
			positionPct,
			recommendedSide
		};
		if ((rec.batchStatus || "ON_GOING") === "ON_GOING") archivedToPreviousCount++;
		return {
			...rec,
			batchStatus: "PREVIOUS",
			promotedDateKey: null
		};
	}) : storedSignals;
	const nextDeletedSignals = consumedDeletedSignatures.size > 0 ? deletedSignals.filter((d) => !consumedDeletedSignatures.has(d.signatureKey)) : deletedSignals;
	return {
		nextSignals: newRecords.length > 0 ? [...newRecords, ...updatedPrev] : updatedPrev,
		nextDeletedSignals,
		addedCount: newRecords.length,
		resurfacedCount,
		promotedCount,
		keptInOnGoingCount,
		promotedFromPreviousCount,
		archivedToPreviousCount,
		suppressedCount
	};
}
// src/pages/SmcSignalPage.tsx
/**
* @license
* SPDX-License-Identifier: Apache-2.0
*/
var import_jsx_runtime = require_jsx_runtime();
var OFFLINE_SIGNALS_STORAGE_KEY = "tradevault_smc_offline_signals_v1";
var DELETED_SIGNALS_STORAGE_KEY = "tradevault_smc_deleted_signals_v1";
var RESURFACE_DELETED_OPTION_STORAGE_KEY = "tradevault_smc_resurface_deleted_v1";
/**
* Returns YYYY-MM-DD in WIB (UTC+7) so daily signal sheets follow Indonesian trading days.
*/
function getCurrentWibDateKey(date = /* @__PURE__ */ new Date()) {
	return getWibDateKey(date);
}
function getCurrentWibTimeLabel(date = /* @__PURE__ */ new Date()) {
	try {
		return `${new Intl.DateTimeFormat("id-ID", {
			timeZone: "Asia/Jakarta",
			hour: "2-digit",
			minute: "2-digit",
			hour12: false
		}).format(date).replace(".", ":")} WIB`;
	} catch {
		return "WIB";
	}
}
function formatDateKeyHuman(dateKey, todayKey) {
	if (!dateKey) return "—";
	try {
		const [y, m, d] = dateKey.split("-").map(Number);
		const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1));
		const formatted = new Intl.DateTimeFormat("id-ID", {
			day: "2-digit",
			month: "short",
			year: "numeric",
			timeZone: "UTC"
		}).format(dt);
		return dateKey === todayKey ? `Hari Ini · ${formatted}` : formatted;
	} catch {
		return dateKey;
	}
}
function normalizeSignalRecordsForDay(records, todayKey) {
	return records.map((item) => {
		const isPastActive = item.status === "ACTIVE" && item.dateKey < todayKey && item.promotedDateKey !== todayKey;
		return {
			...item,
			batchStatus: isPastActive ? "PREVIOUS" : item.batchStatus === "PREVIOUS" ? "PREVIOUS" : "ON_GOING"
		};
	});
}
function loadStoredOfflineSignals() {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return [];
	try {
		const raw = window.localStorage.getItem(OFFLINE_SIGNALS_STORAGE_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed)) return [];
		const todayKey = getCurrentWibDateKey();
		return normalizeSignalRecordsForDay(parsed.filter((item) => item && typeof item.uid === "string" && typeof item.dateKey === "string" && typeof item.entryLimit === "number" && item.entryLimit > 0), todayKey);
	} catch {
		return [];
	}
}
function saveStoredOfflineSignals(records) {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return;
	try {
		window.localStorage.setItem(OFFLINE_SIGNALS_STORAGE_KEY, JSON.stringify(records));
	} catch {}
}
function loadStoredDeletedSignals() {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return [];
	try {
		const raw = window.localStorage.getItem(DELETED_SIGNALS_STORAGE_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed)) return [];
		return parsed.filter((item) => Boolean(item && typeof item.signatureKey === "string" && typeof item.entryLimit === "number" && item.entryLimit > 0));
	} catch {
		return [];
	}
}
function saveStoredDeletedSignals(records) {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return;
	try {
		window.localStorage.setItem(DELETED_SIGNALS_STORAGE_KEY, JSON.stringify(records));
	} catch {}
}
function loadResurfaceDeletedOption() {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return true;
	try {
		return window.localStorage.getItem(RESURFACE_DELETED_OPTION_STORAGE_KEY) !== "false";
	} catch {
		return true;
	}
}
function saveResurfaceDeletedOption(enabled) {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return;
	try {
		window.localStorage.setItem(RESURFACE_DELETED_OPTION_STORAGE_KEY, enabled ? "true" : "false");
	} catch {}
}
var TIER_SORT_WEIGHT = {
	A_PLUS: 1,
	B_STANDARD: 2,
	HIGH_RISK: 3
};
var MemoSignalCard = import_react.memo(({ group, todayDateKey, tr, onToggleTake, onToggleBatch, onDelete, onRequestOutcome }) => {
	const isTierAPlus = group.tier === "A_PLUS";
	const isTierB = group.tier === "B_STANDARD";
	const isPreviousBatch = (group.batchStatus || "ON_GOING") === "PREVIOUS";
	const cardDateLabel = formatDateKeyHuman(group.dateKey, todayDateKey);
	const isBuy = group.direction === "BUY";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		"data-testid": `smc-group-card-${group.uid}`,
		style: { contain: "layout style" },
		className: `rounded-xl border bg-white dark:bg-[#101318] p-4 sm:p-[18px] font-mono-numbers tabular-nums transition-colors duration-150 flex flex-col justify-between ${group.isTaken ? "border-[#0F172A] dark:border-white/75" : isPreviousBatch ? "border-[#E4E4E7]/85 dark:border-[#20252D]/85" : "border-[#E4E4E7] dark:border-[#20252D]"}`,
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "pb-3 mb-3 border-b border-[#E4E4E7]/80 dark:border-[#20252D]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-baseline justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-baseline gap-2 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `text-[11px] font-sans font-bold uppercase tracking-[0.08em] shrink-0 ${isBuy ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
						children: group.direction
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-[13px] sm:text-sm font-sans font-bold text-[#0F172A] dark:text-[#F2F4F7] truncate",
						children: group.headerTitle
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: `text-[10px] font-sans font-semibold uppercase tracking-[0.06em] shrink-0 ${isTierAPlus ? "text-[#0F172A] dark:text-[#F2F4F7]" : isTierB ? "text-[#526071] dark:text-[#929BA9]" : "text-[#E11D48] dark:text-[#E05260]"}`,
					children: isTierAPlus ? "A+" : isTierB ? "Setup B" : "High Risk"
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "mt-1 flex items-center justify-between gap-2 text-[11px] text-[#526071] dark:text-[#929BA9] font-sans",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-x-1.5 gap-y-0.5 min-w-0",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "truncate",
							children: [
								cardDateLabel,
								" · ",
								group.createdTimeWib
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							"aria-hidden": "true",
							children: "·"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[#0F172A] dark:text-[#CBD5E1] font-medium",
							children: isPreviousBatch ? "Previous" : "On Going"
						}),
						group.isTaken && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							"aria-hidden": "true",
							children: "·"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold text-[#0F172A] dark:text-white",
							children: tr("Diambil", "Taken")
						})] }),
						group.resurfacedFromBatch && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							"data-testid": `smc-resurfaced-badge-${group.uid}`,
							className: "text-[#526071] dark:text-[#929BA9]",
							children: ["· ", group.resurfacedFromBatch === "PREVIOUS" ? tr("Muncul lagi", "Re-shown") : tr("Muncul lagi", "Re-shown")]
						})
					]
				}), isPreviousBatch && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					onClick: () => onToggleBatch(group.uid, "ON_GOING"),
					className: "text-[11px] font-medium text-[#0F172A] dark:text-[#F2F4F7] underline underline-offset-2 decoration-[#CBD5E1] dark:decoration-[#3A4250] hover:decoration-current transition-colors shrink-0 cursor-pointer",
					children: tr("Ke On Going", "To On Going")
				})]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-2 text-xs",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-baseline justify-between gap-2 pb-2 border-b border-[#E4E4E7]/70 dark:border-[#20252D]/80",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-baseline gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] text-[#526071] dark:text-[#929BA9] font-sans font-medium",
							children: "Entry Limit"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-[10px] text-[#526071]/80 dark:text-[#929BA9]/80",
							children: ["Spot ", group.spotPriceAtCapture.toFixed(1)]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-base sm:text-[17px] font-bold tracking-tight text-[#0F172A] dark:text-[#F2F4F7]",
						children: group.entryLimit.toFixed(1)
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-2 py-0.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] font-sans font-semibold text-[#E11D48] dark:text-[#E05260]",
						children: "SL"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-[13px] font-bold text-[#E11D48] dark:text-[#E05260]",
						children: [
							group.stopLoss.toFixed(1),
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-[10px] font-normal opacity-80",
								children: [
									"(",
									group.slPips,
									"p + ",
									group.slPoints,
									"pt)"
								]
							})
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pt-1.5 border-t border-[#E4E4E7]/60 dark:border-[#20252D]/70 space-y-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-sans font-medium text-[#526071] dark:text-[#929BA9]",
								children: "TP 1"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-[13px] font-semibold text-[#059669] dark:text-[#00A878]",
								children: [
									group.tp1.toFixed(1),
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10px] font-normal opacity-80",
										children: "(1:1)"
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-sans font-medium text-[#526071] dark:text-[#929BA9]",
								children: "TP 2"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-[13px] font-semibold text-[#059669] dark:text-[#00A878]",
								children: [
									group.tp2.toFixed(1),
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10px] font-normal opacity-80",
										children: "(1:2)"
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-sans font-semibold text-[#059669] dark:text-[#00A878]",
								children: "TP Max"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-[13px] font-bold text-[#059669] dark:text-[#00A878]",
								children: [
									group.tpMax.toFixed(1),
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[10px] font-normal opacity-80",
										children: [
											"(",
											group.tpMaxRrLabel,
											")"
										]
									})
								]
							})]
						})
					]
				})
			]
		})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-4 pt-3 border-t border-[#E4E4E7]/80 dark:border-[#20252D] space-y-2.5 font-sans",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-center gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					"data-testid": `smc-take-signal-${group.uid}`,
					onClick: () => onToggleTake(group.uid),
					className: `flex-1 h-9 px-4 rounded-full text-xs font-semibold transition-colors duration-150 flex items-center justify-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35 ${group.isTaken ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "bg-[#FAFAFA] dark:bg-[#161A22] border border-[#E4E4E7] dark:border-[#20252D] text-[#0F172A] dark:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#1E2430]"}`,
					children: [group.isTaken ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(BookmarkCheck, { className: "w-3.5 h-3.5 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Bookmark, { className: "w-3.5 h-3.5 shrink-0 opacity-70" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "truncate",
						children: group.isTaken ? tr("Sedang Diambil", "Signal Taken") : tr("Ambil Sinyal", "Take Signal")
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "button",
					title: tr("Hapus sinyal ini", "Delete this signal"),
					"aria-label": tr("Hapus sinyal ini", "Delete this signal"),
					onClick: () => onDelete(group.uid),
					className: "h-9 w-9 rounded-full shrink-0 inline-flex items-center justify-center border border-[#E4E4E7] dark:border-[#20252D] text-[#526071] dark:text-[#929BA9] hover:text-[#E11D48] dark:hover:text-[#E05260] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
				})]
			}), group.isTaken && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pt-2 border-t border-dashed border-[#E4E4E7] dark:border-[#20252D] space-y-1.5 animate-in fade-in slide-in-from-top-1 duration-150",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "flex items-center justify-between text-[10px] font-medium text-[#526071] dark:text-[#929BA9]",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Catat hasil ke riwayat", "Record outcome") })
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-4 gap-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"data-testid": `smc-hit-tp1-${group.uid}`,
							onClick: () => onRequestOutcome(group, "HIT_TP1"),
							className: "h-8 px-1.5 rounded-full border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] text-[11px] font-semibold text-[#059669] dark:text-[#00A878] hover:border-[#059669]/50 dark:hover:border-[#00A878]/50 transition-colors duration-150 cursor-pointer",
							children: "TP 1"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"data-testid": `smc-hit-tp2-${group.uid}`,
							onClick: () => onRequestOutcome(group, "HIT_TP2"),
							className: "h-8 px-1.5 rounded-full border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] text-[11px] font-semibold text-[#059669] dark:text-[#00A878] hover:border-[#059669]/50 dark:hover:border-[#00A878]/50 transition-colors duration-150 cursor-pointer",
							children: "TP 2"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"data-testid": `smc-hit-tpmax-${group.uid}`,
							onClick: () => onRequestOutcome(group, "HIT_TP_MAX"),
							className: "h-8 px-1.5 rounded-full border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] text-[11px] font-semibold text-[#059669] dark:text-[#00A878] hover:border-[#059669]/50 dark:hover:border-[#00A878]/50 transition-colors duration-150 cursor-pointer",
							children: "Max"
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"data-testid": `smc-hit-sl-${group.uid}`,
							onClick: () => onRequestOutcome(group, "HIT_SL"),
							className: "h-8 px-1.5 rounded-full border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] text-[11px] font-semibold text-[#E11D48] dark:text-[#E05260] hover:border-[#E11D48]/50 dark:hover:border-[#E05260]/50 transition-colors duration-150 cursor-pointer",
							children: "SL"
						})
					]
				})]
			})]
		})]
	});
});
var MemoHistorySignalCard = import_react.memo(({ item, todayDateKey, tr, onRestore, onDelete }) => {
	const isWin = item.status !== "HIT_SL";
	const statusBadgeLabel = item.status === "HIT_TP1" ? "HIT TP 1" : item.status === "HIT_TP2" ? "HIT TP 2" : item.status === "HIT_TP_MAX" ? `HIT MAX (${item.tpMaxRrLabel})` : "HIT SL";
	const effectiveClosedDateKey = getSignalHistoryEffectiveDateKey(item);
	const isBuy = item.direction === "BUY";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("article", {
		"data-testid": `smc-history-card-${item.uid}`,
		style: { contain: "layout style" },
		className: "rounded-xl border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] p-4 sm:p-[18px] font-mono-numbers tabular-nums flex flex-col justify-between",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "pb-3 mb-3 border-b border-[#E4E4E7]/80 dark:border-[#20252D]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex items-baseline justify-between gap-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-baseline gap-2 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `text-[11px] font-sans font-bold uppercase tracking-[0.08em] shrink-0 ${isBuy ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
						children: item.direction
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-[13px] sm:text-sm font-sans font-bold text-[#0F172A] dark:text-[#F2F4F7] truncate",
						children: item.headerTitle
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: `inline-flex items-center gap-1 text-[10px] font-sans font-bold uppercase tracking-[0.05em] shrink-0 ${isWin ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
					children: [isWin ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleCheck, { className: "w-3 h-3 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleX, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: statusBadgeLabel })]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
				className: "mt-1 text-[11px] text-[#526071] dark:text-[#929BA9] font-sans truncate",
				children: [
					formatDateKeyHuman(item.dateKey, todayDateKey),
					" ",
					item.createdTimeWib,
					" →",
					" ",
					formatDateKeyHuman(effectiveClosedDateKey, todayDateKey),
					" ",
					item.closedTimeWib || "—"
				]
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "space-y-1.5 text-xs",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-baseline justify-between gap-2 pb-1.5 border-b border-[#E4E4E7]/70 dark:border-[#20252D]/80",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] text-[#526071] dark:text-[#929BA9] font-sans font-medium",
						children: "Entry Limit"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-base font-bold tracking-tight text-[#0F172A] dark:text-[#F2F4F7]",
						children: item.entryLimit.toFixed(1)
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-2 pt-0.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] font-sans font-semibold text-[#E11D48] dark:text-[#E05260]",
						children: "SL"
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "text-[13px] font-bold text-[#E11D48] dark:text-[#E05260]",
						children: [
							item.stopLoss.toFixed(1),
							" ",
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-[10px] opacity-80 font-normal",
								children: [
									"(",
									item.slPips,
									"p + ",
									item.slPoints,
									"pt)"
								]
							})
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pt-1.5 border-t border-[#E4E4E7]/60 dark:border-[#20252D]/70 space-y-1.5",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] text-[#526071] dark:text-[#929BA9] font-sans",
								children: "TP 1"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-[13px] font-semibold text-[#059669] dark:text-[#00A878]",
								children: [
									item.tp1.toFixed(1),
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10px] opacity-80 font-normal",
										children: "(1:1)"
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] text-[#526071] dark:text-[#929BA9] font-sans",
								children: "TP 2"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-[13px] font-semibold text-[#059669] dark:text-[#00A878]",
								children: [
									item.tp2.toFixed(1),
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10px] opacity-80 font-normal",
										children: "(1:2)"
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-sans font-semibold text-[#059669] dark:text-[#00A878]",
								children: "TP Max"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-[13px] font-bold text-[#059669] dark:text-[#00A878]",
								children: [
									item.tpMax.toFixed(1),
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[10px] opacity-80 font-normal",
										children: [
											"(",
											item.tpMaxRrLabel,
											")"
										]
									})
								]
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center justify-between gap-2 pt-2 border-t border-[#E4E4E7]/70 dark:border-[#20252D]/80",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] text-[#526071] dark:text-[#929BA9] font-sans font-medium",
						children: tr("Hasil", "Result")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `text-sm font-bold ${(item.resultPips ?? 0) >= 0 ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
						children: (item.resultPips ?? 0) >= 0 ? `+${item.resultPips} pips` : `${item.resultPips} pips`
					})]
				})
			]
		})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "mt-4 pt-3 border-t border-[#E4E4E7]/80 dark:border-[#20252D] flex items-center gap-2 font-sans",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
				type: "button",
				onClick: () => onRestore(item.uid),
				className: "flex-1 h-9 px-4 rounded-full text-xs font-semibold bg-[#FAFAFA] dark:bg-[#161A22] border border-[#E4E4E7] dark:border-[#20252D] text-[#0F172A] dark:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#1E2430] inline-flex items-center justify-center gap-1.5 transition-colors duration-150 cursor-pointer",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5 shrink-0 opacity-75" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "truncate",
					children: tr("Kembalikan ke Aktif", "Restore to Active")
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				title: tr("Hapus riwayat ini", "Delete this history item"),
				"aria-label": tr("Hapus riwayat ini", "Delete this history item"),
				onClick: () => onDelete(item.uid),
				className: "h-9 w-9 rounded-full shrink-0 inline-flex items-center justify-center border border-[#E4E4E7] dark:border-[#20252D] text-[#526071] dark:text-[#929BA9] hover:text-[#E11D48] dark:hover:text-[#E05260] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] transition-colors duration-150 cursor-pointer",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" })
			})]
		})]
	});
});
var SmcSignalPage = ({ isActive = true, onNavigate }) => {
	const { tr } = useLanguage();
	const todayDateKey = getCurrentWibDateKey();
	const [tradingMode, setTradingModeState] = (0, import_react.useState)(() => loadStoredTradingConfluenceMode("SCALP"));
	const setTradingMode = (0, import_react.useCallback)((mode) => {
		setTradingModeState(mode);
		saveStoredTradingConfluenceMode(mode);
	}, []);
	const [selectedSide, setSelectedSide] = (0, import_react.useState)("BUY");
	const [hasUserToggledSide, setHasUserToggledSide] = (0, import_react.useState)(false);
	const hasUserToggledSideRef = (0, import_react.useRef)(false);
	hasUserToggledSideRef.current = hasUserToggledSide;
	const [selectedDateKey, setSelectedDateKey] = (0, import_react.useState)(todayDateKey);
	const [previousDateFilter, setPreviousDateFilter] = (0, import_react.useState)("ALL");
	const [historyDateFilterMode, setHistoryDateFilterMode] = (0, import_react.useState)("ALL");
	const [historyDirectionFilter, setHistoryDirectionFilter] = (0, import_react.useState)("ALL");
	const [historyCustomDateKey, setHistoryCustomDateKey] = (0, import_react.useState)(todayDateKey);
	const [viewSection, setViewSection] = (0, import_react.useState)("ACTIVE");
	const [batchFilter, setBatchFilter] = (0, import_react.useState)("ALL");
	const [captureFeedback, setCaptureFeedback] = (0, import_react.useState)(null);
	const [pendingOutcomeConfirm, setPendingOutcomeConfirm] = (0, import_react.useState)(null);
	const [recentOutcomeUndo, setRecentOutcomeUndo] = (0, import_react.useState)(null);
	const undoTimerRef = (0, import_react.useRef)(null);
	const [isOptionsMenuOpen, setIsOptionsMenuOpen] = (0, import_react.useState)(false);
	const [isDateFilterOpen, setIsDateFilterOpen] = (0, import_react.useState)(false);
	const [isChochDetailOpen, setIsChochDetailOpen] = (0, import_react.useState)(false);
	const optionsMenuRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (!pendingOutcomeConfirm) return;
		const handleEsc = (e) => {
			if (e.key === "Escape") setPendingOutcomeConfirm(null);
		};
		window.addEventListener("keydown", handleEsc);
		return () => window.removeEventListener("keydown", handleEsc);
	}, [pendingOutcomeConfirm]);
	(0, import_react.useEffect)(() => {
		return () => {
			if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
		};
	}, []);
	(0, import_react.useEffect)(() => {
		if (!isOptionsMenuOpen) return;
		const handleKeyDown = (e) => {
			if (e.key === "Escape") setIsOptionsMenuOpen(false);
		};
		const handleClickOutside = (e) => {
			if (optionsMenuRef.current && !optionsMenuRef.current.contains(e.target)) setIsOptionsMenuOpen(false);
		};
		window.addEventListener("keydown", handleKeyDown);
		document.addEventListener("mousedown", handleClickOutside);
		return () => {
			window.removeEventListener("keydown", handleKeyDown);
			document.removeEventListener("mousedown", handleClickOutside);
		};
	}, [isOptionsMenuOpen]);
	const [storedSignals, setStoredSignals] = (0, import_react.useState)(() => loadStoredOfflineSignals());
	const [deletedSignals, setDeletedSignals] = (0, import_react.useState)(() => loadStoredDeletedSignals());
	const [resurfaceDeletedSignals, setResurfaceDeletedSignals] = (0, import_react.useState)(() => loadResurfaceDeletedOption());
	const storedSignalsRef = (0, import_react.useRef)(storedSignals);
	storedSignalsRef.current = storedSignals;
	const deletedSignalsRef = (0, import_react.useRef)(deletedSignals);
	deletedSignalsRef.current = deletedSignals;
	const resurfaceOptionRef = (0, import_react.useRef)(resurfaceDeletedSignals);
	resurfaceOptionRef.current = resurfaceDeletedSignals;
	(0, import_react.useEffect)(() => {
		saveStoredOfflineSignals(storedSignals);
	}, [storedSignals]);
	(0, import_react.useEffect)(() => {
		saveStoredDeletedSignals(deletedSignals);
	}, [deletedSignals]);
	(0, import_react.useEffect)(() => {
		saveResurfaceDeletedOption(resurfaceDeletedSignals);
	}, [resurfaceDeletedSignals]);
	const lastTodayRef = (0, import_react.useRef)(todayDateKey);
	(0, import_react.useEffect)(() => {
		const checkDayRollover = () => {
			const currentKey = getCurrentWibDateKey();
			if (currentKey !== lastTodayRef.current) {
				const previousTodayKey = lastTodayRef.current;
				lastTodayRef.current = currentKey;
				setSelectedDateKey(currentKey);
				setHistoryCustomDateKey((prev) => prev === previousTodayKey ? currentKey : prev);
				setStoredSignals((prev) => normalizeSignalRecordsForDay(prev, currentKey));
			}
		};
		const interval = window.setInterval(checkDayRollover, 3e4);
		return () => window.clearInterval(interval);
	}, []);
	const [sessionConfig, setSessionConfig] = (0, import_react.useState)(() => loadStoredSessionHoursWib());
	const [manualAmdOverride, setManualAmdOverride] = (0, import_react.useState)(() => loadStoredManualAmdOverride());
	(0, import_react.useEffect)(() => {
		const syncAll = () => {
			setManualAmdOverride(loadStoredManualAmdOverride());
			setSessionConfig(loadStoredSessionHoursWib());
			setTradingModeState(loadStoredTradingConfluenceMode("SCALP"));
		};
		const handleStorage = (e) => {
			if (e.key === "tradevault_manual_amd_override_v1" || e.key === "tradevault_cycle_session_wib_v1" || e.key === "tradevault_trading_confluence_mode_v1") syncAll();
			else if (e.key === OFFLINE_SIGNALS_STORAGE_KEY) setStoredSignals(loadStoredOfflineSignals());
			else if (e.key === DELETED_SIGNALS_STORAGE_KEY) setDeletedSignals(loadStoredDeletedSignals());
			else if (e.key === RESURFACE_DELETED_OPTION_STORAGE_KEY) setResurfaceDeletedSignals(loadResurfaceDeletedOption());
		};
		window.addEventListener(MANUAL_AMD_OVERRIDE_CHANGE_EVENT, syncAll);
		window.addEventListener(SESSION_HOURS_WIB_CHANGE_EVENT, syncAll);
		window.addEventListener(TRADING_CONFLUENCE_MODE_CHANGE_EVENT, syncAll);
		window.addEventListener("storage", handleStorage);
		return () => {
			window.removeEventListener(MANUAL_AMD_OVERRIDE_CHANGE_EVENT, syncAll);
			window.removeEventListener(SESSION_HOURS_WIB_CHANGE_EVENT, syncAll);
			window.removeEventListener(TRADING_CONFLUENCE_MODE_CHANGE_EVENT, syncAll);
			window.removeEventListener("storage", handleStorage);
		};
	}, []);
	const { livePrice, macroBias, rawMacroContext, candlesByTf, isLoading, isRefreshing, lastUpdatedAt, isOfflineMode, refresh } = useCycleConfluenceData(tradingMode, isActive);
	const handleToggleOfflineMode = () => {
		setNewsCycleOfflineMode(!isOfflineMode);
	};
	const { cycleCompass, buyLimitGroups, sellLimitGroups, buyOption, sellOption, spotPrice } = (0, import_react.useMemo)(() => evaluateSmcSignalEngine({
		tradingMode,
		livePrice,
		macroBias,
		rawMacroContext,
		candlesByTf,
		sessionConfig,
		manualAmdOverride
	}), [
		tradingMode,
		livePrice,
		macroBias,
		rawMacroContext,
		candlesByTf,
		sessionConfig,
		manualAmdOverride
	]);
	const twoStage = cycleCompass.twoStageValidation;
	const activeSidePlan = selectedSide === "BUY" ? buyOption : sellOption;
	const liveDominantBiasLabel = cycleCompass.dominantCycleBias === "BULLISH" ? "BULLISH" : cycleCompass.dominantCycleBias === "BEARISH" ? "BEARISH" : "NETRAL";
	/**
	* Captures and locks real-time signals into Offline Storage (localStorage) for today's WIB date.
	* Rules:
	* 1. Existing ACTIVE signals from earlier batches move to `PREVIOUS`, while newly pulled ones become `ON_GOING`.
	* 2. Matching ACTIVE signals are promoted back to `ON_GOING` without duplicating.
	* 3. Deleted (`ON_GOING` / `PREVIOUS`) signals are either re-surfaced into `ON_GOING` (if option ON)
	*    or kept hidden/suppressed (if option OFF).
	*/
	const captureSignalsToOfflineVault = (0, import_react.useCallback)((isManualTrigger) => {
		if (!spotPrice || spotPrice <= 0) return {
			added: 0,
			resurfaced: 0,
			promoted: 0,
			keptInOnGoing: 0,
			promotedFromPrevious: 0,
			archivedToPrevious: 0,
			suppressed: 0
		};
		const currentDayKey = getCurrentWibDateKey();
		const now = /* @__PURE__ */ new Date();
		const nowIso = now.toISOString();
		const nowWib = getCurrentWibTimeLabel(now);
		const allIncoming = [...buyLimitGroups, ...sellLimitGroups];
		const result = reconcileIncomingSignalsWithDeleted({
			storedSignals: storedSignalsRef.current,
			deletedSignals: deletedSignalsRef.current,
			incomingGroups: allIncoming,
			tradingMode,
			currentDayKey,
			nowIso,
			nowWib,
			spotPrice,
			dominantBias: liveDominantBiasLabel,
			pdZone: cycleCompass.pdZone,
			positionPct: cycleCompass.positionPct,
			recommendedSide: cycleCompass.recommendedSide,
			resurfaceDeletedSignals: resurfaceOptionRef.current,
			mode: "FULL_PULL",
			isManualTrigger
		});
		if (result.nextSignals !== storedSignalsRef.current) {
			storedSignalsRef.current = result.nextSignals;
			setStoredSignals(result.nextSignals);
		}
		if (result.nextDeletedSignals !== deletedSignalsRef.current) {
			deletedSignalsRef.current = result.nextDeletedSignals;
			setDeletedSignals(result.nextDeletedSignals);
		}
		return {
			added: result.addedCount,
			resurfaced: result.resurfacedCount,
			promoted: result.promotedCount,
			keptInOnGoing: result.keptInOnGoingCount,
			promotedFromPrevious: result.promotedFromPreviousCount,
			archivedToPrevious: result.archivedToPreviousCount,
			suppressed: result.suppressedCount
		};
	}, [
		spotPrice,
		buyLimitGroups,
		sellLimitGroups,
		tradingMode,
		liveDominantBiasLabel,
		cycleCompass.pdZone,
		cycleCompass.positionPct,
		cycleCompass.recommendedSide
	]);
	const autoSeedAttemptedRef = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	(0, import_react.useEffect)(() => {
		if (!spotPrice || spotPrice <= 0) return;
		const currentDayKey = getCurrentWibDateKey();
		const seedKey = `${currentDayKey}:${tradingMode}`;
		if (autoSeedAttemptedRef.current.has(seedKey)) return;
		autoSeedAttemptedRef.current.add(seedKey);
		if (!storedSignalsRef.current.some((r) => r.dateKey === currentDayKey && r.tradingMode === tradingMode)) captureSignalsToOfflineVault(false);
	}, [
		spotPrice,
		tradingMode,
		storedSignals,
		captureSignalsToOfflineVault
	]);
	const lastAutoResurfaceCheckKeyRef = (0, import_react.useRef)("");
	(0, import_react.useEffect)(() => {
		if (!resurfaceDeletedSignals || !spotPrice || spotPrice <= 0 || isLoading || isRefreshing || !lastUpdatedAt) return;
		if (deletedSignalsRef.current.filter((d) => d.tradingMode === tradingMode).length === 0) return;
		const checkKey = `${tradingMode}|${lastUpdatedAt}|${spotPrice.toFixed(1)}`;
		if (lastAutoResurfaceCheckKeyRef.current === checkKey) return;
		lastAutoResurfaceCheckKeyRef.current = checkKey;
		const currentDayKey = getCurrentWibDateKey();
		const now = /* @__PURE__ */ new Date();
		const nowIso = now.toISOString();
		const nowWib = getCurrentWibTimeLabel(now);
		const allIncoming = [...buyLimitGroups, ...sellLimitGroups];
		const res = reconcileIncomingSignalsWithDeleted({
			storedSignals: storedSignalsRef.current,
			deletedSignals: deletedSignalsRef.current,
			incomingGroups: allIncoming,
			tradingMode,
			currentDayKey,
			nowIso,
			nowWib,
			spotPrice,
			dominantBias: liveDominantBiasLabel,
			pdZone: cycleCompass.pdZone,
			positionPct: cycleCompass.positionPct,
			recommendedSide: cycleCompass.recommendedSide,
			resurfaceDeletedSignals: true,
			mode: "AUTO_RESURFACE_ONLY"
		});
		if (res.resurfacedCount > 0) {
			storedSignalsRef.current = res.nextSignals;
			deletedSignalsRef.current = res.nextDeletedSignals;
			setStoredSignals(res.nextSignals);
			setDeletedSignals(res.nextDeletedSignals);
			setCaptureFeedback(tr(`[Analisa Pasar] ${res.resurfacedCount} sinyal yang pernah dihapus terdeteksi sama kembali & dimunculkan lagi ke On Going (${nowWib}).`, `[Market Scan] ${res.resurfacedCount} previously deleted signal setup matched again & re-appeared in On Going (${nowWib}).`));
			window.setTimeout(() => setCaptureFeedback(null), 6e3);
		}
	}, [
		resurfaceDeletedSignals,
		spotPrice,
		isLoading,
		isRefreshing,
		lastUpdatedAt,
		tradingMode,
		buyLimitGroups,
		sellLimitGroups,
		liveDominantBiasLabel,
		cycleCompass.pdZone,
		cycleCompass.positionPct,
		cycleCompass.recommendedSide,
		tr
	]);
	const formatPullFeedback = (0, import_react.useCallback)((stats, fromCacheOnly) => {
		const timeTag = getCurrentWibTimeLabel();
		const resurfaceNote = stats.resurfaced > 0 ? ` (termasuk ${stats.resurfaced} sinyal hapus yang muncul lagi)` : "";
		const archiveNote = stats.archivedToPrevious > 0 ? `, ${stats.archivedToPrevious} sinyal lama dipindah ke Previous Data` : "";
		const keptNote = stats.keptInOnGoing > 0 ? ` · ${stats.keptInOnGoing} sinyal sama tetap di On Going` : "";
		const promotedPrevNote = stats.promotedFromPrevious > 0 ? ` · ${stats.promotedFromPrevious} sinyal Previous kembali ke On Going` : "";
		const suppressedNote = stats.suppressed > 0 ? ` · ${stats.suppressed} sinyal terhapus tetap disembunyikan` : "";
		if (stats.added > 0) return fromCacheOnly ? `${stats.added} sinyal masuk ke On Going dari cache${resurfaceNote}${archiveNote}${keptNote}${promotedPrevNote}${suppressedNote}.` : `${stats.added} sinyal terbaru masuk ke On Going${resurfaceNote}${archiveNote}${keptNote}${promotedPrevNote}${suppressedNote} · Prioritas: UTAMAKAN ${cycleCompass.recommendedSide} (${timeTag}).`;
		if (stats.suppressed > 0 && stats.promoted === 0) return `Tidak ada sinyal baru (${stats.suppressed} setup cocok dengan daftar hapus permanen) · Prioritas Real-Time: UTAMAKAN ${cycleCompass.recommendedSide} (${timeTag}).`;
		if (stats.promotedFromPrevious > 0 && stats.keptInOnGoing === 0) return `${stats.promotedFromPrevious} sinyal Previous sama dengan setup terbaru & kembali ke On Going${suppressedNote} · Prioritas: UTAMAKAN ${cycleCompass.recommendedSide} (${timeTag}).`;
		return fromCacheOnly ? `Semua ${stats.promoted} sinyal masih sama dan tetap berada di On Going${suppressedNote}.` : `Semua ${stats.promoted} sinyal masih sama dengan sebelumnya dan tetap di On Going${suppressedNote} · Prioritas Real-Time: UTAMAKAN ${cycleCompass.recommendedSide} (${timeTag}).`;
	}, [cycleCompass.recommendedSide]);
	const pendingManualCaptureRef = (0, import_react.useRef)(false);
	const feedbackTimerRef = (0, import_react.useRef)(null);
	const showTimedFeedback = (0, import_react.useCallback)((msg, durationMs = 5e3) => {
		if (feedbackTimerRef.current !== null) window.clearTimeout(feedbackTimerRef.current);
		setCaptureFeedback(msg);
		feedbackTimerRef.current = window.setTimeout(() => {
			setCaptureFeedback(null);
			feedbackTimerRef.current = null;
		}, durationMs);
	}, []);
	(0, import_react.useEffect)(() => {
		if (pendingManualCaptureRef.current && !isRefreshing && !isLoading && spotPrice > 0) {
			pendingManualCaptureRef.current = false;
			const stats = captureSignalsToOfflineVault(true);
			const currentDayKey = getCurrentWibDateKey();
			setSelectedDateKey(currentDayKey);
			setViewSection("ACTIVE");
			if (!hasUserToggledSideRef.current) setSelectedSide(cycleCompass.recommendedSide);
			showTimedFeedback(formatPullFeedback(stats, false));
		}
	}, [
		isRefreshing,
		isLoading,
		spotPrice,
		lastUpdatedAt,
		captureSignalsToOfflineVault,
		cycleCompass.recommendedSide,
		formatPullFeedback,
		showTimedFeedback
	]);
	const handlePullNewRealtimeSignals = async () => {
		const currentDayKey = getCurrentWibDateKey();
		setSelectedDateKey(currentDayKey);
		if (!isOfflineMode) {
			pendingManualCaptureRef.current = true;
			if (!await refresh(true) && pendingManualCaptureRef.current) {
				pendingManualCaptureRef.current = false;
				const stats = captureSignalsToOfflineVault(true);
				setViewSection("ACTIVE");
				if (!hasUserToggledSideRef.current) setSelectedSide(cycleCompass.recommendedSide);
				showTimedFeedback(formatPullFeedback(stats, false));
			}
		} else {
			const stats = captureSignalsToOfflineVault(true);
			setViewSection("ACTIVE");
			if (!hasUserToggledSideRef.current) setSelectedSide(cycleCompass.recommendedSide);
			showTimedFeedback(formatPullFeedback(stats, true));
		}
	};
	const availableDates = (0, import_react.useMemo)(() => {
		const dateSet = /* @__PURE__ */ new Set([todayDateKey]);
		for (const r of storedSignals) if (r.tradingMode === tradingMode) dateSet.add(r.dateKey);
		return Array.from(dateSet).sort((a, b) => a > b ? -1 : a < b ? 1 : 0);
	}, [
		storedSignals,
		tradingMode,
		todayDateKey
	]);
	const dateSignalsForMode = (0, import_react.useMemo)(() => storedSignals.filter((r) => r.dateKey === selectedDateKey && r.tradingMode === tradingMode), [
		storedSignals,
		selectedDateKey,
		tradingMode
	]);
	/**
	* Compass for the selected date:
	* - For TODAY (`selectedDateKey === todayDateKey`), ALWAYS use 100% REAL-TIME Cycle data (`signalResult.cycleCompass`)
	*   so Bias Dominan, Discount/Premium, CHoCH validation, and Prioritas Buy/Sell are NEVER stuck on stale morning snapshots!
	* - For past historical dates, show the last recorded compass snapshot on that date.
	*/
	const activeDateCompass = (0, import_react.useMemo)(() => {
		if (selectedDateKey !== todayDateKey && dateSignalsForMode.length > 0) {
			const latestRecordOnDate = dateSignalsForMode[0];
			return {
				dominantBias: latestRecordOnDate.dominantBias,
				pdZone: latestRecordOnDate.pdZone,
				positionPct: latestRecordOnDate.positionPct,
				recommendedSide: latestRecordOnDate.recommendedSide,
				spotAtCapture: latestRecordOnDate.spotPriceAtCapture,
				capturedTimeWib: latestRecordOnDate.createdTimeWib,
				isLiveCycle: false
			};
		}
		return {
			dominantBias: liveDominantBiasLabel,
			pdZone: cycleCompass.pdZone,
			positionPct: cycleCompass.positionPct,
			recommendedSide: cycleCompass.recommendedSide,
			spotAtCapture: spotPrice,
			capturedTimeWib: getCurrentWibTimeLabel(),
			isLiveCycle: true
		};
	}, [
		selectedDateKey,
		todayDateKey,
		dateSignalsForMode,
		liveDominantBiasLabel,
		cycleCompass.pdZone,
		cycleCompass.positionPct,
		cycleCompass.recommendedSide,
		spotPrice
	]);
	(0, import_react.useEffect)(() => {
		if (!hasUserToggledSide) setSelectedSide(activeDateCompass.recommendedSide);
	}, [activeDateCompass.recommendedSide, hasUserToggledSide]);
	const allActiveSignalsForMode = (0, import_react.useMemo)(() => {
		return storedSignals.filter((r) => r.tradingMode === tradingMode && r.status === "ACTIVE");
	}, [storedSignals, tradingMode]);
	const previousAvailableDates = (0, import_react.useMemo)(() => {
		const dateSet = /* @__PURE__ */ new Set();
		for (const r of allActiveSignalsForMode) if ((r.batchStatus || "ON_GOING") === "PREVIOUS") dateSet.add(r.dateKey);
		return Array.from(dateSet).sort((a, b) => a > b ? -1 : a < b ? 1 : 0);
	}, [allActiveSignalsForMode]);
	(0, import_react.useEffect)(() => {
		if (previousDateFilter !== "ALL" && !previousAvailableDates.includes(previousDateFilter)) setPreviousDateFilter("ALL");
	}, [previousDateFilter, previousAvailableDates]);
	const sortSignalsInsideBatch = (0, import_react.useCallback)((list) => {
		return [...list].sort((a, b) => {
			if (a.dateKey !== b.dateKey) return b.dateKey.localeCompare(a.dateKey);
			if (a.isTaken !== b.isTaken) return a.isTaken ? -1 : 1;
			const tierDiff = TIER_SORT_WEIGHT[a.tier] - TIER_SORT_WEIGHT[b.tier];
			if (tierDiff !== 0) return tierDiff;
			return b.createdAtIso.localeCompare(a.createdAtIso);
		});
	}, []);
	const onGoingSideSignals = (0, import_react.useMemo)(() => sortSignalsInsideBatch(allActiveSignalsForMode.filter((r) => r.direction === selectedSide && (r.batchStatus || "ON_GOING") === "ON_GOING")), [
		allActiveSignalsForMode,
		selectedSide,
		sortSignalsInsideBatch
	]);
	const allPreviousSideSignals = (0, import_react.useMemo)(() => sortSignalsInsideBatch(allActiveSignalsForMode.filter((r) => r.direction === selectedSide && (r.batchStatus || "ON_GOING") === "PREVIOUS")), [
		allActiveSignalsForMode,
		selectedSide,
		sortSignalsInsideBatch
	]);
	const filteredPreviousSideSignals = (0, import_react.useMemo)(() => {
		if (previousDateFilter === "ALL") return allPreviousSideSignals;
		return allPreviousSideSignals.filter((r) => r.dateKey === previousDateFilter);
	}, [allPreviousSideSignals, previousDateFilter]);
	const takenSideSignals = (0, import_react.useMemo)(() => sortSignalsInsideBatch(allActiveSignalsForMode.filter((r) => r.direction === selectedSide && r.isTaken)), [
		allActiveSignalsForMode,
		selectedSide,
		sortSignalsInsideBatch
	]);
	const untakenOnGoingSideSignals = (0, import_react.useMemo)(() => onGoingSideSignals.filter((r) => !r.isTaken), [onGoingSideSignals]);
	const untakenFilteredPreviousSideSignals = (0, import_react.useMemo)(() => filteredPreviousSideSignals.filter((r) => !r.isTaken), [filteredPreviousSideSignals]);
	const groupedPreviousSideSignals = (0, import_react.useMemo)(() => {
		const groups = /* @__PURE__ */ new Map();
		for (const sig of filteredPreviousSideSignals) {
			const existing = groups.get(sig.dateKey);
			if (existing) existing.push(sig);
			else groups.set(sig.dateKey, [sig]);
		}
		return Array.from(groups.entries()).sort((a, b) => a[0] > b[0] ? -1 : a[0] < b[0] ? 1 : 0);
	}, [filteredPreviousSideSignals]);
	const groupedUntakenPreviousSideSignals = (0, import_react.useMemo)(() => {
		const groups = /* @__PURE__ */ new Map();
		for (const sig of untakenFilteredPreviousSideSignals) {
			const existing = groups.get(sig.dateKey);
			if (existing) existing.push(sig);
			else groups.set(sig.dateKey, [sig]);
		}
		return Array.from(groups.entries()).sort((a, b) => a[0] > b[0] ? -1 : a[0] < b[0] ? 1 : 0);
	}, [untakenFilteredPreviousSideSignals]);
	const onGoingSideCount = onGoingSideSignals.length;
	const takenSideCount = takenSideSignals.length;
	const previousSideCount = allPreviousSideSignals.length;
	const allActiveSideCount = takenSideCount + untakenOnGoingSideSignals.length + untakenFilteredPreviousSideSignals.length;
	const activeSideSignals = (0, import_react.useMemo)(() => {
		if (batchFilter === "ON_GOING") return onGoingSideSignals;
		if (batchFilter === "TAKEN") return takenSideSignals;
		if (batchFilter === "PREVIOUS") return filteredPreviousSideSignals;
		return [
			...takenSideSignals,
			...untakenOnGoingSideSignals,
			...untakenFilteredPreviousSideSignals
		];
	}, [
		batchFilter,
		onGoingSideSignals,
		takenSideSignals,
		filteredPreviousSideSignals,
		untakenOnGoingSideSignals,
		untakenFilteredPreviousSideSignals
	]);
	const activeBuyCount = (0, import_react.useMemo)(() => {
		return allActiveSignalsForMode.filter((r) => {
			if (r.direction !== "BUY") return false;
			const batch = r.batchStatus || "ON_GOING";
			if (batchFilter === "ON_GOING") return batch === "ON_GOING";
			if (batchFilter === "TAKEN") return Boolean(r.isTaken);
			if (batchFilter === "PREVIOUS") return batch === "PREVIOUS" && (previousDateFilter === "ALL" || r.dateKey === previousDateFilter);
			return Boolean(r.isTaken) || batch === "ON_GOING" || previousDateFilter === "ALL" || r.dateKey === previousDateFilter;
		}).length;
	}, [
		allActiveSignalsForMode,
		batchFilter,
		previousDateFilter
	]);
	const activeSellCount = (0, import_react.useMemo)(() => {
		return allActiveSignalsForMode.filter((r) => {
			if (r.direction !== "SELL") return false;
			const batch = r.batchStatus || "ON_GOING";
			if (batchFilter === "ON_GOING") return batch === "ON_GOING";
			if (batchFilter === "TAKEN") return Boolean(r.isTaken);
			if (batchFilter === "PREVIOUS") return batch === "PREVIOUS" && (previousDateFilter === "ALL" || r.dateKey === previousDateFilter);
			return Boolean(r.isTaken) || batch === "ON_GOING" || previousDateFilter === "ALL" || r.dateKey === previousDateFilter;
		}).length;
	}, [
		allActiveSignalsForMode,
		batchFilter,
		previousDateFilter
	]);
	const totalActiveAllDates = allActiveSignalsForMode.length;
	const allHistorySignalsForMode = (0, import_react.useMemo)(() => filterSignalHistoryRecords({
		records: storedSignals,
		tradingMode,
		filterMode: "ALL",
		customDateKey: historyCustomDateKey,
		todayDateKey
	}), [
		storedSignals,
		tradingMode,
		historyCustomDateKey,
		todayDateKey
	]);
	const todayHistoryCount = (0, import_react.useMemo)(() => allHistorySignalsForMode.filter((r) => getSignalHistoryEffectiveDateKey(r) === todayDateKey).length, [allHistorySignalsForMode, todayDateKey]);
	const historyAvailableDates = (0, import_react.useMemo)(() => getAvailableHistoryDates(storedSignals, tradingMode, todayDateKey), [
		storedSignals,
		tradingMode,
		todayDateKey
	]);
	const dateFilteredHistorySignals = (0, import_react.useMemo)(() => filterSignalHistoryRecords({
		records: storedSignals,
		tradingMode,
		filterMode: historyDateFilterMode,
		customDateKey: historyCustomDateKey,
		todayDateKey
	}), [
		storedSignals,
		tradingMode,
		historyDateFilterMode,
		historyCustomDateKey,
		todayDateKey
	]);
	const historyBuyCount = (0, import_react.useMemo)(() => dateFilteredHistorySignals.filter((r) => r.direction === "BUY").length, [dateFilteredHistorySignals]);
	const historySellCount = (0, import_react.useMemo)(() => dateFilteredHistorySignals.filter((r) => r.direction === "SELL").length, [dateFilteredHistorySignals]);
	const filteredHistorySignals = (0, import_react.useMemo)(() => filterSignalHistoryRecords({
		records: storedSignals,
		tradingMode,
		filterMode: historyDateFilterMode,
		customDateKey: historyCustomDateKey,
		todayDateKey,
		directionFilter: historyDirectionFilter
	}), [
		storedSignals,
		tradingMode,
		historyDateFilterMode,
		historyCustomDateKey,
		todayDateKey,
		historyDirectionFilter
	]);
	const groupedHistorySignals = (0, import_react.useMemo)(() => groupHistoryRecordsByDate(filteredHistorySignals), [filteredHistorySignals]);
	const historySummary = (0, import_react.useMemo)(() => computeSignalHistorySummary(filteredHistorySignals), [filteredHistorySignals]);
	const computeOutcomeResultPips = (0, import_react.useCallback)((record, outcome) => {
		if (outcome === "HIT_TP1") return record.tp1Pips || Math.round(Math.abs(record.tp1 - record.entryLimit) * 10);
		if (outcome === "HIT_TP2") return 100;
		if (outcome === "HIT_TP_MAX") return Math.round(Math.abs(record.tpMax - record.entryLimit) * 10);
		return -(record.slPips + Math.round(record.slPoints / 10));
	}, []);
	const formatOutcomeShortLabel = (0, import_react.useCallback)((record, outcome) => {
		if (outcome === "HIT_TP1") return "HIT TP 1 (1:1)";
		if (outcome === "HIT_TP2") return "HIT TP 2 (1:2)";
		if (outcome === "HIT_TP_MAX") return `HIT TP MAX (${record.tpMaxRrLabel})`;
		return "HIT SL";
	}, []);
	const handleToggleTakeSignal = (0, import_react.useCallback)((uid) => {
		setStoredSignals((prev) => prev.map((item) => item.uid === uid ? {
			...item,
			isTaken: !item.isTaken
		} : item));
	}, []);
	const handleToggleBatchStatus = (0, import_react.useCallback)((uid, targetBatch) => {
		const currentDayKey = getCurrentWibDateKey();
		setStoredSignals((prev) => prev.map((item) => item.uid === uid ? {
			...item,
			batchStatus: targetBatch,
			promotedDateKey: targetBatch === "ON_GOING" ? currentDayKey : null
		} : item));
	}, []);
	const handleRequestOutcomeConfirm = (0, import_react.useCallback)((record, outcome) => {
		setPendingOutcomeConfirm({
			record,
			outcome
		});
	}, []);
	const handleMarkSignalOutcome = (record, outcome) => {
		const now = /* @__PURE__ */ new Date();
		const closedAtIso = now.toISOString();
		const closedDateKey = getCurrentWibDateKey(now);
		const closedTimeWib = getCurrentWibTimeLabel(now);
		const resultPips = computeOutcomeResultPips(record, outcome);
		const previousSnapshot = { ...record };
		setStoredSignals((prev) => prev.map((item) => item.uid === record.uid ? {
			...item,
			isTaken: true,
			status: outcome,
			closedAtIso,
			closedDateKey,
			closedTimeWib,
			resultPips
		} : item));
		if (undoTimerRef.current !== null) window.clearTimeout(undoTimerRef.current);
		const pipsText = resultPips >= 0 ? `+${resultPips} pips` : `${resultPips} pips`;
		setRecentOutcomeUndo({
			uid: record.uid,
			previousRecord: previousSnapshot,
			summaryText: tr(`${record.headerTitle} (${record.direction}) dicatat ${formatOutcomeShortLabel(record, outcome)} · ${pipsText} ke Riwayat TP / SL.`, `${record.headerTitle} (${record.direction}) recorded as ${formatOutcomeShortLabel(record, outcome)} · ${pipsText} in History.`)
		});
		undoTimerRef.current = window.setTimeout(() => {
			setRecentOutcomeUndo(null);
			undoTimerRef.current = null;
		}, 9e3);
	};
	const handleUndoRecentOutcome = () => {
		if (!recentOutcomeUndo) return;
		const { uid, previousRecord } = recentOutcomeUndo;
		setStoredSignals((prev) => prev.map((item) => item.uid === uid ? { ...previousRecord } : item));
		setRecentOutcomeUndo(null);
		if (undoTimerRef.current !== null) {
			window.clearTimeout(undoTimerRef.current);
			undoTimerRef.current = null;
		}
		showTimedFeedback(tr(`${previousRecord.headerTitle} (${previousRecord.direction}) dibatalkan & dikembalikan ke Sinyal Aktif.`, `${previousRecord.headerTitle} (${previousRecord.direction}) restored to Active Signals.`), 4e3);
	};
	const handleRestoreToActive = (0, import_react.useCallback)((uid) => {
		const currentDayKey = getCurrentWibDateKey();
		setStoredSignals((prev) => prev.map((item) => item.uid === uid ? {
			...item,
			status: "ACTIVE",
			batchStatus: "ON_GOING",
			promotedDateKey: currentDayKey,
			closedAtIso: null,
			closedDateKey: null,
			closedTimeWib: null,
			resultPips: null
		} : item));
	}, []);
	const handleDeleteSignal = (0, import_react.useCallback)((uid) => {
		const target = storedSignalsRef.current.find((item) => item.uid === uid);
		const nextSignals = storedSignalsRef.current.filter((item) => item.uid !== uid);
		storedSignalsRef.current = nextSignals;
		setStoredSignals(nextSignals);
		if (target && target.status === "ACTIVE") {
			const nextDeleted = recordDeletedActiveSignal(deletedSignalsRef.current, target, (/* @__PURE__ */ new Date()).toISOString());
			deletedSignalsRef.current = nextDeleted;
			setDeletedSignals(nextDeleted);
			showTimedFeedback(resurfaceOptionRef.current ? tr(`Sinyal ${target.headerTitle} dihapus. Akan muncul kembali jika analisa menemukan setup yang sama.`, `Signal ${target.headerTitle} deleted. It will re-appear if later analysis finds the same setup.`) : tr(`Sinyal ${target.headerTitle} dihapus & disembunyikan permanen.`, `Signal ${target.headerTitle} deleted & kept hidden.`), 4500);
		}
	}, [showTimedFeedback, tr]);
	const handleToggleResurfaceDeleted = () => {
		const next = !resurfaceOptionRef.current;
		resurfaceOptionRef.current = next;
		setResurfaceDeletedSignals(next);
	};
	const handleClearDeletedArchiveForMode = () => {
		const remaining = deletedSignalsRef.current.filter((d) => d.tradingMode !== tradingMode);
		deletedSignalsRef.current = remaining;
		setDeletedSignals(remaining);
	};
	const deletedForModeCount = (0, import_react.useMemo)(() => deletedSignals.filter((d) => d.tradingMode === tradingMode).length, [deletedSignals, tradingMode]);
	const formattedUpdatedTime = (0, import_react.useMemo)(() => {
		if (!lastUpdatedAt) return "—";
		try {
			return new Date(lastUpdatedAt).toLocaleTimeString("id-ID", {
				hour: "2-digit",
				minute: "2-digit",
				second: "2-digit"
			});
		} catch {
			return "—";
		}
	}, [lastUpdatedAt]);
	const confirmModalNode = pendingOutcomeConfirm ? (() => {
		const { record, outcome } = pendingOutcomeConfirm;
		const isSl = outcome === "HIT_SL";
		const outcomeLabel = formatOutcomeShortLabel(record, outcome);
		const estimatedPips = computeOutcomeResultPips(record, outcome);
		const targetPrice = outcome === "HIT_TP1" ? record.tp1 : outcome === "HIT_TP2" ? record.tp2 : outcome === "HIT_TP_MAX" ? record.tpMax : record.stopLoss;
		return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
			role: "dialog",
			"aria-modal": "true",
			"aria-labelledby": "smc-outcome-confirm-title",
			"data-testid": "smc-outcome-confirm-modal",
			className: "fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 dark:bg-black/75 animate-in fade-in duration-150",
			onClick: () => setPendingOutcomeConfirm(null),
			children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				style: { contain: "layout style" },
				className: "w-full max-w-sm rounded-2xl border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] p-4 sm:p-5 shadow-[0_20px_48px_-12px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_56px_-12px_rgba(0,0,0,0.78)] space-y-4 font-sans",
				onClick: (e) => e.stopPropagation(),
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1 min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.06em]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: record.direction === "BUY" ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]",
										children: record.direction
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[#CBD5E1] dark:text-[#3A4250]",
										children: "·"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: isSl ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#059669] dark:text-[#00A878]",
										children: outcomeLabel
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								id: "smc-outcome-confirm-title",
								className: "text-sm font-bold text-[#0F172A] dark:text-[#F2F4F7] truncate",
								children: tr("Konfirmasi Simpan ke Riwayat?", "Confirm Save to History?")
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setPendingOutcomeConfirm(null),
							"aria-label": tr("Tutup dialog", "Close dialog"),
							className: "h-7 w-7 rounded-full inline-flex items-center justify-center text-[#526071] dark:text-[#929BA9] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] cursor-pointer",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4" })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "rounded-xl border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] p-3.5 space-y-2 text-xs font-mono-numbers tabular-nums",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-sans text-[#526071] dark:text-[#929BA9]",
									children: "Sinyal"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-sans font-semibold text-[#0F172A] dark:text-[#F2F4F7] truncate",
									children: record.headerTitle
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-sans text-[#526071] dark:text-[#929BA9]",
									children: "Entry Limit"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-bold text-[#0F172A] dark:text-[#F2F4F7]",
									children: record.entryLimit.toFixed(1)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-sans text-[#526071] dark:text-[#929BA9]",
									children: isSl ? "Level SL" : "Target Level"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `font-bold ${isSl ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#059669] dark:text-[#00A878]"}`,
									children: targetPrice.toFixed(1)
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2 pt-2 border-t border-[#E4E4E7] dark:border-[#20252D]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-sans font-semibold text-[#526071] dark:text-[#929BA9]",
									children: tr("Estimasi Hasil", "Est. Result")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `font-bold ${estimatedPips >= 0 ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
									children: estimatedPips >= 0 ? `+${estimatedPips} pips` : `${estimatedPips} pips`
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] text-[#526071] dark:text-[#929BA9] leading-relaxed text-editorial-justify",
						children: tr("Sinyal dipindahkan ke Riwayat TP / SL dan tetap dapat dikembalikan kapan saja.", "Signal moves to TP / SL History and can be restored anytime.")
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 pt-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"data-testid": "smc-outcome-confirm-cancel",
							onClick: () => setPendingOutcomeConfirm(null),
							className: "flex-1 h-9 px-4 rounded-full border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] transition-colors cursor-pointer",
							children: tr("Batal", "Cancel")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							"data-testid": "smc-outcome-confirm-submit",
							onClick: () => {
								handleMarkSignalOutcome(record, outcome);
								setPendingOutcomeConfirm(null);
							},
							className: `flex-1 h-9 px-4 rounded-full text-xs font-bold text-white transition-opacity hover:opacity-90 cursor-pointer ${isSl ? "bg-[#E11D48] dark:bg-[#E05260]" : "bg-[#059669] dark:bg-[#00A878] dark:text-[#050607]"}`,
							children: tr("Ya, Simpan", "Yes, Save")
						})]
					})
				]
			})
		});
	})() : null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"data-testid": "smc-signal-page",
		className: "space-y-5 pb-10 text-[#0F172A] dark:text-[#F2F4F7] font-sans overflow-x-hidden",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3.5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative flex flex-wrap items-center justify-between gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-xs font-bold uppercase tracking-[0.14em] text-[#0F172A] dark:text-[#F2F4F7] truncate",
								children: "SMC Signal · XAU/USD"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[11px] text-[#526071] dark:text-[#929BA9] font-mono-numbers tabular-nums mt-0.5 truncate",
								children: [spotPrice > 0 ? `$${spotPrice.toFixed(1)}` : tr("Memuat...", "Loading..."), ` · ${isOfflineMode ? tr("Offline", "Offline") : tr("Sync Lokal", "Local Sync")} · ${formattedUpdatedTime}`]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5 shrink-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"data-testid": "smc-signal-offline-toggle",
									onClick: handleToggleOfflineMode,
									title: isOfflineMode ? tr("Mode Offline Aktif — klik untuk Online", "Offline Mode — click for Online") : tr("Mode Online Aktif — klik untuk Offline", "Online Mode — click for Offline"),
									"aria-label": isOfflineMode ? "Mode Offline" : "Mode Online",
									className: `h-8 w-8 inline-flex items-center justify-center rounded-full border transition-colors duration-150 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35 ${isOfflineMode ? "bg-[#D97706]/10 dark:bg-[#F59E0B]/15 border-[#D97706]/40 dark:border-[#F59E0B]/40 text-[#B45309] dark:text-[#F59E0B]" : "bg-white dark:bg-[#101318] border-[#E4E4E7] dark:border-[#20252D] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
									children: isOfflineMode ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, { className: "w-3.5 h-3.5 stroke-[2]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "w-3.5 h-3.5 stroke-[1.75]" })
								}),
								onNavigate && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"data-testid": "smc-signal-open-cycle-button",
									onClick: () => onNavigate("cycle-confluence"),
									className: "h-8 px-3 inline-flex items-center justify-center gap-1.5 rounded-full bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] text-xs font-medium text-[#0F172A] dark:text-[#F2F4F7] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Compass, { className: "w-3.5 h-3.5 stroke-[1.75] text-[#526071] dark:text-[#929BA9]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Cycle" })]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									ref: optionsMenuRef,
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										"data-testid": "smc-signal-options-button",
										"aria-expanded": isOptionsMenuOpen,
										"aria-haspopup": "menu",
										onClick: () => setIsOptionsMenuOpen((prev) => !prev),
										title: tr("Pengaturan Sinyal", "Signal Options"),
										className: `relative h-8 w-8 inline-flex items-center justify-center rounded-full border transition-colors duration-150 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35 ${isOptionsMenuOpen ? "bg-[#0F172A] text-white border-[#0F172A] dark:bg-white dark:text-[#050607] dark:border-white" : "bg-white dark:bg-[#101318] border-[#E4E4E7] dark:border-[#20252D] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SlidersHorizontal, { className: "w-3.5 h-3.5 stroke-[1.75]" })
									}), isOptionsMenuOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										role: "menu",
										style: { contain: "layout style" },
										className: "absolute right-0 top-full mt-2 w-72 sm:w-80 max-w-[calc(100vw-2rem)] rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_12px_32px_-8px_rgba(15,23,42,0.16)] dark:shadow-[0_16px_36px_-8px_rgba(0,0,0,0.75)] p-3.5 space-y-3 z-40 animate-in fade-in slide-in-from-top-1 duration-150",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between border-b border-[#E4E4E7] dark:border-[#20252D] pb-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
													children: tr("Pengaturan Sinyal", "Signal Settings")
												}), deletedForModeCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-[11px] font-mono-numbers text-[#526071] dark:text-[#929BA9]",
													children: [
														deletedForModeCount,
														" ",
														tr("arsip", "archived")
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												role: "switch",
												"aria-checked": resurfaceDeletedSignals,
												"data-testid": "smc-resurface-deleted-toggle",
												onClick: handleToggleResurfaceDeleted,
												className: "w-full px-3 py-2.5 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] text-left transition-colors hover:border-[#0F172A]/35 dark:hover:border-white/30 cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3.5 h-3.5 shrink-0 text-[#526071] dark:text-[#929BA9]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Munculkan Lagi Sinyal Dihapus", "Re-surface Deleted Signals") })]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `text-[10px] font-bold uppercase tracking-wider ${resurfaceDeletedSignals ? "text-[#059669] dark:text-[#00A878]" : "text-[#526071] dark:text-[#929BA9]"}`,
														children: resurfaceDeletedSignals ? "ON" : "OFF"
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-[11px] text-[#526071] dark:text-[#929BA9] mt-1 leading-relaxed text-editorial-justify",
													children: resurfaceDeletedSignals ? tr("Sinyal yang dihapus muncul lagi otomatis jika analisa nanti menemukan setup sama.", "Deleted signals re-appear automatically if later analysis finds the same setup.") : tr("Sinyal yang dihapus tetap tersembunyi sampai arsip di-reset.", "Deleted signals stay hidden until the archive is reset.")
												})]
											}),
											deletedForModeCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												"data-testid": "smc-clear-deleted-archive",
												onClick: () => {
													handleClearDeletedArchiveForMode();
													setIsOptionsMenuOpen(false);
												},
												className: "w-full h-8 px-3 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] text-xs font-semibold text-[#E11D48] dark:text-[#E05260] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
													tr("Reset Arsip Sinyal Dihapus", "Reset Deleted Tracker"),
													" (",
													deletedForModeCount,
													")"
												] })]
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"data-testid": "smc-signal-pull-new-button",
									onClick: () => void handlePullNewRealtimeSignals(),
									disabled: isRefreshing || isLoading,
									className: "h-8 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-full bg-[#0F172A] dark:bg-white text-white dark:text-[#050607] hover:opacity-90 text-xs font-semibold transition-opacity duration-150 disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
									children: [isRefreshing || isLoading ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-3.5 h-3.5 stroke-[2] animate-spin" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePlus, { className: "w-3.5 h-3.5 stroke-[2]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Tarik Sinyal", "Pull Signal") })]
								})
							]
						})]
					}),
					captureFeedback && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "px-3.5 py-2.5 rounded-xl bg-[#FAFAFA] dark:bg-[#161A22] border border-[#E4E4E7] dark:border-[#20252D] text-xs text-[#0F172A] dark:text-[#F2F4F7] animate-in fade-in duration-150",
						children: captureFeedback
					}),
					recentOutcomeUndo && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						"data-testid": "smc-outcome-undo-banner",
						className: "px-3.5 py-2.5 rounded-xl bg-[#FAFAFA] dark:bg-[#161A22] border border-[#0F172A]/25 dark:border-white/25 flex flex-wrap items-center justify-between gap-2 text-xs animate-in fade-in duration-150",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium text-[#0F172A] dark:text-[#F2F4F7]",
							children: recentOutcomeUndo.summaryText
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-1.5 shrink-0",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"data-testid": "smc-outcome-undo-button",
								onClick: handleUndoRecentOutcome,
								className: "h-7 px-3 rounded-full bg-[#0F172A] dark:bg-white text-white dark:text-[#050607] text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Batalkan", "Undo") })]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setRecentOutcomeUndo(null),
								"aria-label": tr("Tutup notifikasi", "Dismiss notice"),
								className: "h-7 w-7 rounded-full inline-flex items-center justify-center text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-white cursor-pointer",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5" })
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-2.5 border-b border-[#E4E4E7] dark:border-[#20252D]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							role: "tablist",
							"aria-label": "Sinyal Aktif atau Riwayat",
							className: "flex items-center gap-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "tab",
								"aria-selected": viewSection === "ACTIVE",
								"data-testid": "smc-view-active-button",
								onClick: () => setViewSection("ACTIVE"),
								className: `pb-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors duration-150 inline-flex items-baseline gap-1.5 whitespace-nowrap cursor-pointer ${viewSection === "ACTIVE" ? "border-[#0F172A] dark:border-white text-[#0F172A] dark:text-[#F2F4F7]" : "border-transparent text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Sinyal Aktif", "Active Signals") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-mono-numbers tabular-nums opacity-65",
									children: totalActiveAllDates
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "tab",
								"aria-selected": viewSection === "HISTORY",
								"data-testid": "smc-view-history-button",
								onClick: () => setViewSection("HISTORY"),
								className: `pb-2.5 text-xs font-semibold border-b-2 -mb-px transition-colors duration-150 inline-flex items-baseline gap-1.5 whitespace-nowrap cursor-pointer ${viewSection === "HISTORY" ? "border-[#0F172A] dark:border-white text-[#0F172A] dark:text-[#F2F4F7]" : "border-transparent text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Riwayat TP / SL", "TP / SL History") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-mono-numbers tabular-nums opacity-65",
									children: allHistorySignalsForMode.length
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							role: "group",
							"aria-label": "Mode Timeframe",
							className: "relative mb-1.5 inline-grid grid-cols-2 p-0.5 rounded-full bg-[#FAFAFA] dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D]",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"aria-hidden": "true",
									className: `pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-[#0F172A] dark:bg-white transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${tradingMode === "SWING" ? "translate-x-full" : "translate-x-0"}`
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"data-testid": "smc-signal-mode-scalp",
									onClick: () => setTradingMode("SCALP"),
									className: `relative z-10 h-7 px-3 rounded-full text-[11px] font-semibold transition-colors duration-150 whitespace-nowrap cursor-pointer ${tradingMode === "SCALP" ? "text-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
									children: "Scalping · M5–1H"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"data-testid": "smc-signal-mode-swing",
									onClick: () => setTradingMode("SWING"),
									className: `relative z-10 h-7 px-3 rounded-full text-[11px] font-semibold transition-colors duration-150 whitespace-nowrap cursor-pointer ${tradingMode === "SWING" ? "text-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
									children: "Intraday · 1H–D1"
								})
							]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				"data-testid": "smc-cycle-compass-card",
				style: { contain: "layout style" },
				className: "rounded-xl overflow-hidden border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] divide-y divide-[#E4E4E7] dark:divide-[#20252D]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-2 divide-x divide-[#E4E4E7] dark:divide-[#20252D]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 px-3.5 py-2.5 sm:px-4 sm:py-3 flex flex-col justify-between gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-medium uppercase tracking-[0.08em] text-[#526071] dark:text-[#929BA9]",
								children: tr("Bias Cycle", "Cycle Bias")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
								children: ["EQ $", cycleCompass.equilibriumPrice.toFixed(1)]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-baseline justify-between gap-x-2 gap-y-0.5 font-mono-numbers tabular-nums",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: `text-xs sm:text-sm font-bold ${activeDateCompass.dominantBias === "BULLISH" ? "text-[#059669] dark:text-[#00A878]" : activeDateCompass.dominantBias === "BEARISH" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#0F172A] dark:text-[#F2F4F7]"}`,
								children: [activeDateCompass.dominantBias, activeDateCompass.isLiveCycle && typeof cycleCompass.cycleUptrendPct === "number" && typeof cycleCompass.cycleDowntrendPct === "number" ? activeDateCompass.dominantBias === "BULLISH" ? ` ${cycleCompass.cycleUptrendPct}%` : activeDateCompass.dominantBias === "BEARISH" ? ` ${cycleCompass.cycleDowntrendPct}%` : "" : ""]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-[11px] text-[#526071] dark:text-[#929BA9]",
								children: [
									activeDateCompass.pdZone,
									" ",
									activeDateCompass.positionPct.toFixed(0),
									"%"
								]
							})]
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 px-3.5 py-2.5 sm:px-4 sm:py-3 flex flex-col justify-between gap-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-medium uppercase tracking-[0.08em] text-[#526071] dark:text-[#929BA9]",
								children: tr("Prioritas", "Priority")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
								children: activeDateCompass.isLiveCycle ? "LIVE" : activeDateCompass.capturedTimeWib
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							"data-testid": "smc-priority-recommendation-badge",
							className: `inline-flex items-center gap-1 text-xs sm:text-sm font-bold uppercase ${activeDateCompass.recommendedSide === "BUY" ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
							children: [activeDateCompass.recommendedSide === "BUY" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "w-3.5 h-3.5 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDownRight, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: activeDateCompass.recommendedSide === "BUY" ? tr("Utamakan BUY", "Prioritize BUY") : tr("Utamakan SELL", "Prioritize SELL") })]
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					"data-testid": "smc-choch-indication-card",
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						"data-testid": "smc-choch-expand-toggle",
						"aria-expanded": isChochDetailOpen,
						onClick: () => setIsChochDetailOpen((prev) => !prev),
						className: "w-full px-3.5 py-2.5 sm:px-4 sm:py-3 text-left flex flex-col gap-1.5 hover:bg-[#FAFAFA] dark:hover:bg-[#161A22]/70 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F172A]/30 dark:focus-visible:ring-white/30",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-x-3 gap-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-sans font-medium uppercase tracking-[0.08em]",
										children: tradingMode === "SCALP" ? "CHoCH · M5/M15" : "CHoCH · 1H"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										children: "·"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: activeSidePlan.healthyObAudit.isHealthySmcOb ? "OB+FVG ✓" : "Cek OB+FVG" }),
									selectedSide === "BUY" && twoStage.narrowPullbackHighToBreak > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										children: "·"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["PB $", twoStage.narrowPullbackHighToBreak.toFixed(1)] })] }),
									selectedSide === "SELL" && twoStage.narrowPullbackLowToBreak > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										children: "·"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["PB $", twoStage.narrowPullbackLowToBreak.toFixed(1)] })] })
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1 text-[10px] font-semibold text-[#526071] dark:text-[#929BA9] shrink-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isChochDetailOpen ? tr("Tutup", "Close") : tr("Penjelasan", "Details") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: `w-3.5 h-3.5 transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${isChochDetailOpen ? "rotate-180" : "rotate-0"}` })]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] font-mono-numbers leading-snug break-words",
							children: tr(twoStage.statusBadgeId, twoStage.statusBadgeEn)
						})]
					}), isChochDetailOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						"data-testid": "smc-choch-detail-panel",
						className: "px-3.5 pb-3 pt-2.5 sm:px-4 sm:pb-3.5 border-t border-dashed border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA]/70 dark:bg-[#161A22]/50 space-y-2 animate-in fade-in slide-in-from-top-1 duration-150",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-[#334155] dark:text-[#CBD5E1] leading-relaxed text-editorial-justify",
							children: tr(twoStage.summaryId, twoStage.summaryEn)
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									twoStage.structureAnchorTf,
									" LH $",
									twoStage.referenceLhPrice.toFixed(1)
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"aria-hidden": "true",
									children: "·"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									twoStage.structureAnchorTf,
									" HL $",
									twoStage.referenceHlPrice.toFixed(1)
								] }),
								twoStage.narrowPullbackHighToBreak > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"aria-hidden": "true",
									children: "·"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-[#059669] dark:text-[#00A878]",
									children: ["Buy CHoCH > $", twoStage.narrowPullbackHighToBreak.toFixed(1)]
								})] }),
								twoStage.narrowPullbackLowToBreak > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"aria-hidden": "true",
									children: "·"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-[#E11D48] dark:text-[#E05260]",
									children: ["Sell CHoCH < $", twoStage.narrowPullbackLowToBreak.toFixed(1)]
								})] })
							]
						})]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2.5",
				children: [viewSection === "ACTIVE" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-center justify-between gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						role: "tablist",
						"aria-label": "Pilih Opsi Buy atau Sell",
						className: "relative w-full sm:w-auto grid grid-cols-2 p-0.5 rounded-full bg-[#FAFAFA] dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shrink-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								"aria-hidden": "true",
								className: `pointer-events-none absolute top-0.5 bottom-0.5 left-0.5 w-[calc(50%-2px)] rounded-full bg-[#0F172A] dark:bg-white transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${selectedSide === "SELL" ? "translate-x-full" : "translate-x-0"}`
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "tab",
								"aria-selected": selectedSide === "BUY",
								"data-testid": "smc-signal-tab-buy",
								onClick: () => {
									setHasUserToggledSide(true);
									setSelectedSide("BUY");
								},
								className: `relative z-10 h-8 sm:h-7 px-3.5 rounded-full text-xs font-semibold transition-colors duration-150 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${selectedSide === "BUY" ? "text-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "w-3.5 h-3.5 shrink-0" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "BUY" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono-numbers tabular-nums opacity-70",
										children: activeBuyCount
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								role: "tab",
								"aria-selected": selectedSide === "SELL",
								"data-testid": "smc-signal-tab-sell",
								onClick: () => {
									setHasUserToggledSide(true);
									setSelectedSide("SELL");
								},
								className: `relative z-10 h-8 sm:h-7 px-3.5 rounded-full text-xs font-semibold transition-colors duration-150 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap ${selectedSide === "SELL" ? "text-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDownRight, { className: "w-3.5 h-3.5 shrink-0" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "SELL" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono-numbers tabular-nums opacity-70",
										children: activeSellCount
									})
								]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-2 flex-1 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							role: "group",
							"aria-label": "Filter status sinyal",
							className: "flex items-center gap-1 overflow-x-auto no-scrollbar py-0.5 min-w-0",
							children: [
								{
									id: "ALL",
									testId: "smc-batch-filter-all",
									label: tr("Semua", "All"),
									count: allActiveSideCount
								},
								{
									id: "ON_GOING",
									testId: "smc-batch-filter-ongoing",
									label: "On Going",
									count: onGoingSideCount
								},
								{
									id: "TAKEN",
									testId: "smc-batch-filter-taken",
									label: tr("Diambil", "Taken"),
									count: takenSideCount
								},
								{
									id: "PREVIOUS",
									testId: "smc-batch-filter-previous",
									label: "Previous",
									count: previousSideCount
								}
							].map((tab) => {
								const active = batchFilter === tab.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"data-testid": tab.testId,
									onClick: () => setBatchFilter(tab.id),
									className: `h-8 px-3 rounded-full text-[11px] font-semibold whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer ${active ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
									children: [
										tab.label,
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono-numbers tabular-nums opacity-70",
											children: tab.count
										})
									]
								}, tab.id);
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"data-testid": "smc-signal-date-toggle-button",
							onClick: () => setIsDateFilterOpen((prev) => !prev),
							className: `h-8 px-3 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${isDateFilterOpen || previousDateFilter !== "ALL" ? "bg-[#F4F4F5] dark:bg-[#161A22] border-[#0F172A]/45 dark:border-white/45 text-[#0F172A] dark:text-[#F2F4F7]" : "bg-white dark:bg-[#101318] border-[#E4E4E7] dark:border-[#20252D] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: previousDateFilter === "ALL" ? tr("Tanggal", "Date") : formatDateKeyHuman(previousDateFilter, todayDateKey) })]
						})]
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col items-start sm:flex-row sm:flex-wrap sm:items-center sm:justify-start gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						role: "group",
						"aria-label": "Filter Riwayat TP / SL",
						className: "flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full py-0.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"data-testid": "smc-history-filter-all",
								onClick: () => {
									setHistoryDateFilterMode("ALL");
									setIsDateFilterOpen(false);
								},
								className: `h-8 px-3 rounded-full text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${historyDateFilterMode === "ALL" ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
								children: [
									tr("Semua", "All"),
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono-numbers opacity-70",
										children: allHistorySignalsForMode.length
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"data-testid": "smc-history-filter-today",
								onClick: () => {
									setHistoryDateFilterMode("TODAY");
									setHistoryCustomDateKey(todayDateKey);
									setIsDateFilterOpen(false);
								},
								className: `h-8 px-3 rounded-full text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${historyDateFilterMode === "TODAY" ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
								children: [
									tr("Hari Ini", "Today"),
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-mono-numbers opacity-70",
										children: todayHistoryCount
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								"data-testid": "smc-history-filter-custom",
								onClick: () => {
									setHistoryDateFilterMode("CUSTOM");
									setIsDateFilterOpen(true);
								},
								className: `h-8 px-3 rounded-full text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${historyDateFilterMode === "CUSTOM" ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
								children: tr("Pilih Tanggal", "Choose Date")
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-start gap-1.5 flex-wrap",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							role: "group",
							"aria-label": "Filter Arah Riwayat BUY atau SELL",
							className: "inline-flex items-center p-0.5 rounded-full bg-[#FAFAFA] dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D]",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"data-testid": "smc-history-dir-all",
									onClick: () => setHistoryDirectionFilter("ALL"),
									className: `h-7 px-2.5 rounded-full text-[11px] font-semibold transition-colors duration-150 cursor-pointer ${historyDirectionFilter === "ALL" ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
									children: [
										tr("Semua", "All"),
										" ",
										dateFilteredHistorySignals.length
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"data-testid": "smc-history-dir-buy",
									onClick: () => setHistoryDirectionFilter("BUY"),
									className: `h-7 px-2.5 rounded-full text-[11px] font-semibold transition-colors duration-150 cursor-pointer ${historyDirectionFilter === "BUY" ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:text-[#059669] dark:hover:text-[#00A878]"}`,
									children: ["BUY ", historyBuyCount]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"data-testid": "smc-history-dir-sell",
									onClick: () => setHistoryDirectionFilter("SELL"),
									className: `h-7 px-2.5 rounded-full text-[11px] font-semibold transition-colors duration-150 cursor-pointer ${historyDirectionFilter === "SELL" ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:text-[#E11D48] dark:hover:text-[#E05260]"}`,
									children: ["SELL ", historySellCount]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"data-testid": "smc-signal-date-toggle-button",
							onClick: () => setIsDateFilterOpen((prev) => !prev),
							className: `h-8 px-3 rounded-full border text-xs font-medium inline-flex items-center gap-1.5 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${isDateFilterOpen || historyDateFilterMode === "CUSTOM" ? "bg-[#F4F4F5] dark:bg-[#161A22] border-[#0F172A]/45 dark:border-white/45 text-[#0F172A] dark:text-[#F2F4F7]" : "bg-white dark:bg-[#101318] border-[#E4E4E7] dark:border-[#20252D] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Calendar, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: historyDateFilterMode === "CUSTOM" ? formatDateKeyHuman(historyCustomDateKey, todayDateKey) : tr("Kalender", "Calendar") })]
						})]
					})]
				}), (isDateFilterOpen || viewSection === "HISTORY" && historyDateFilterMode === "CUSTOM") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					"data-testid": "smc-signal-date-bar",
					style: { contain: "layout style" },
					className: "rounded-xl border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] p-2.5 flex flex-wrap items-center justify-between gap-2 animate-in fade-in slide-in-from-top-1 duration-150",
					children: viewSection === "ACTIVE" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-1.5 flex-1 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							"data-testid": "smc-date-pill-all-previous",
							onClick: () => {
								setSelectedDateKey(todayDateKey);
								setPreviousDateFilter("ALL");
							},
							className: `h-7 px-3 rounded-full text-[11px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${previousDateFilter === "ALL" ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "bg-[#FAFAFA] dark:bg-[#161A22] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] border border-[#E4E4E7] dark:border-[#20252D]"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Semua Tanggal", "All Dates") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "font-mono-numbers opacity-75",
								children: allActiveSignalsForMode.filter((r) => (r.batchStatus || "ON_GOING") === "PREVIOUS").length
							})]
						}), availableDates.map((dKey) => {
							const isSelected = previousDateFilter === dKey;
							const countActive = storedSignals.filter((r) => r.dateKey === dKey && r.tradingMode === tradingMode && r.status === "ACTIVE").length;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"data-testid": `smc-date-pill-${dKey}`,
								onClick: () => {
									setSelectedDateKey(dKey);
									setPreviousDateFilter(dKey);
								},
								className: `h-7 px-3 rounded-full text-[11px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${isSelected ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "bg-[#FAFAFA] dark:bg-[#161A22] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] border border-[#E4E4E7] dark:border-[#20252D]"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatDateKeyHuman(dKey, todayDateKey) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono-numbers opacity-75",
									children: countActive
								})]
							}, dKey);
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "date",
						"aria-label": "Pilih Tanggal Sinyal",
						value: previousDateFilter !== "ALL" ? previousDateFilter : selectedDateKey,
						onChange: (e) => {
							if (e.target.value) {
								setSelectedDateKey(e.target.value);
								setPreviousDateFilter(e.target.value);
							}
						},
						className: "h-8 px-3 w-full sm:w-auto rounded-full text-[11px] font-mono-numbers bg-[#FAFAFA] dark:bg-[#161A22] border border-[#E4E4E7] dark:border-[#20252D] text-[#0F172A] dark:text-[#F2F4F7] focus:outline-none shrink-0"
					})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap items-center gap-1.5 flex-1 min-w-0",
						children: historyAvailableDates.filter((dKey) => dKey !== todayDateKey || todayHistoryCount > 0).map((dKey) => {
							const countHistOnDate = allHistorySignalsForMode.filter((r) => getSignalHistoryEffectiveDateKey(r) === dKey).length;
							if (countHistOnDate === 0) return null;
							const isSelectedCustom = historyDateFilterMode === "CUSTOM" && historyCustomDateKey === dKey;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"data-testid": `smc-history-date-pill-${dKey}`,
								onClick: () => {
									setHistoryCustomDateKey(dKey);
									setHistoryDateFilterMode("CUSTOM");
								},
								className: `h-7 px-3 rounded-full text-[11px] font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${isSelectedCustom ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "bg-[#FAFAFA] dark:bg-[#161A22] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] border border-[#E4E4E7] dark:border-[#20252D]"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatDateKeyHuman(dKey, todayDateKey) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono-numbers opacity-75",
									children: countHistOnDate
								})]
							}, `hist-pill-${dKey}`);
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "date",
						"data-testid": "smc-history-date-picker",
						"aria-label": "Pilih Tanggal Riwayat TP / SL",
						value: historyCustomDateKey,
						onChange: (e) => {
							if (e.target.value) {
								setHistoryCustomDateKey(e.target.value);
								setHistoryDateFilterMode("CUSTOM");
							}
						},
						className: "h-8 px-3 w-full sm:w-auto rounded-full text-[11px] font-mono-numbers bg-[#FAFAFA] dark:bg-[#161A22] border border-[#E4E4E7] dark:border-[#20252D] text-[#0F172A] dark:text-[#F2F4F7] focus:outline-none shrink-0"
					})] })
				})]
			}),
			viewSection === "ACTIVE" && (() => {
				if (activeSideSignals.length === 0) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-xl border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] p-8 text-center space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-medium text-[#526071] dark:text-[#929BA9]",
						children: tr(`Tidak ada sinyal ${selectedSide} (${batchFilter === "ON_GOING" ? "On Going" : batchFilter === "TAKEN" ? "Diambil" : batchFilter === "PREVIOUS" ? previousDateFilter === "ALL" ? "Previous" : `Previous · ${formatDateKeyHuman(previousDateFilter, todayDateKey)}` : "Aktif"}).`, `No ${selectedSide} signals available.`)
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => void handlePullNewRealtimeSignals(),
						className: "h-9 px-4 rounded-full bg-[#0F172A] dark:bg-white text-white dark:text-[#050607] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CirclePlus, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Tarik Sinyal Baru", "Pull New Signal") })]
					})]
				});
				const displayOnGoingSignals = batchFilter === "ALL" ? untakenOnGoingSideSignals : onGoingSideSignals;
				const displayPreviousGroups = batchFilter === "ALL" ? groupedUntakenPreviousSideSignals : groupedPreviousSideSignals;
				const displayPreviousCount = batchFilter === "ALL" ? untakenFilteredPreviousSideSignals.length : filteredPreviousSideSignals.length;
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					"data-testid": `smc-signal-groups-${selectedSide.toLowerCase()}`,
					className: "space-y-7",
					children: [
						(batchFilter === "ALL" || batchFilter === "TAKEN") && takenSideSignals.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							"data-testid": "smc-taken-signals-section",
							className: "space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2 pb-2 border-b border-[#E4E4E7] dark:border-[#20252D]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0F172A] dark:text-[#F2F4F7]",
									children: tr("Posisi Diambil", "Taken Signals")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
									children: takenSideSignals.length
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-3.5 sm:gap-4",
								children: takenSideSignals.map((group) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MemoSignalCard, {
									group,
									todayDateKey,
									tr,
									onToggleTake: handleToggleTakeSignal,
									onToggleBatch: handleToggleBatchStatus,
									onDelete: handleDeleteSignal,
									onRequestOutcome: handleRequestOutcomeConfirm
								}, group.uid))
							})]
						}),
						(batchFilter === "ALL" || batchFilter === "ON_GOING") && displayOnGoingSignals.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							className: "space-y-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2 pb-2 border-b border-[#E4E4E7] dark:border-[#20252D]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-[11px] font-semibold uppercase tracking-[0.12em] text-[#0F172A] dark:text-[#F2F4F7]",
									children: "On Going"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
									children: displayOnGoingSignals.length
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-3.5 sm:gap-4",
								children: displayOnGoingSignals.map((group) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MemoSignalCard, {
									group,
									todayDateKey,
									tr,
									onToggleTake: handleToggleTakeSignal,
									onToggleBatch: handleToggleBatchStatus,
									onDelete: handleDeleteSignal,
									onRequestOutcome: handleRequestOutcomeConfirm
								}, group.uid))
							})]
						}),
						(batchFilter === "ALL" || batchFilter === "PREVIOUS") && displayPreviousGroups.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
							"data-testid": "smc-previous-data-grouped",
							className: "space-y-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2 pb-2 border-b border-[#E4E4E7] dark:border-[#20252D]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-[11px] font-semibold uppercase tracking-[0.12em] text-[#526071] dark:text-[#929BA9]",
									children: "Previous"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
									children: displayPreviousCount
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-5",
								children: displayPreviousGroups.map(([dateKey, recordsOnDate]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between text-[11px] text-[#526071] dark:text-[#929BA9]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-medium",
											children: formatDateKeyHuman(dateKey, todayDateKey)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-mono-numbers tabular-nums opacity-75",
											children: [
												recordsOnDate.length,
												" ",
												tr("sinyal", "signals")
											]
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-3.5 sm:gap-4",
										children: recordsOnDate.map((group) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MemoSignalCard, {
											group,
											todayDateKey,
											tr,
											onToggleTake: handleToggleTakeSignal,
											onToggleBatch: handleToggleBatchStatus,
											onDelete: handleDeleteSignal,
											onRequestOutcome: handleRequestOutcomeConfirm
										}, group.uid))
									})]
								}, `prev-group-${dateKey}`))
							})]
						})
					]
				});
			})(),
			viewSection === "HISTORY" && (() => {
				const historyBannerLabel = historyDateFilterMode === "ALL" ? tr("Semua Tanggal", "All Dates") : historyDateFilterMode === "TODAY" ? formatDateKeyHuman(todayDateKey, todayDateKey) : formatDateKeyHuman(historyCustomDateKey, todayDateKey);
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						"data-testid": "smc-history-summary-bar",
						className: "rounded-xl border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 text-xs font-mono-numbers tabular-nums",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-x-4 gap-y-1.5",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-sans font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
									children: [
										historyBannerLabel,
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-[#526071] dark:text-[#929BA9] font-normal",
											children: [
												"· ",
												historySummary.totalClosed,
												" ",
												tr("sinyal", "signals")
											]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-semibold text-[#059669] dark:text-[#00A878]",
									children: ["TP ", historySummary.tpCount]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-semibold text-[#E11D48] dark:text-[#E05260]",
									children: ["SL ", historySummary.slCount]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
									children: [
										"WR ",
										historySummary.winRate,
										"%"
									]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `font-bold text-sm ${historySummary.netPips >= 0 ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
							children: [
								historySummary.netPips >= 0 ? `+${historySummary.netPips}` : historySummary.netPips,
								" ",
								"pips"
							]
						})]
					}), filteredHistorySignals.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "rounded-xl border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] p-8 text-center text-xs font-medium text-[#526071] dark:text-[#929BA9]",
						children: historyDateFilterMode === "ALL" ? tr("Belum ada sinyal yang dicatat Hit TP atau Hit SL.", "No signals marked Hit TP or Hit SL yet.") : historyDateFilterMode === "TODAY" ? tr("Belum ada sinyal yang dicatat Hit TP atau Hit SL hari ini.", "No signals marked Hit TP or Hit SL today yet.") : tr("Belum ada sinyal yang dicatat Hit TP atau Hit SL pada tanggal terpilih.", "No signals marked Hit TP or Hit SL on the selected date.")
					}) : historyDateFilterMode === "ALL" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-5",
						children: groupedHistorySignals.map(([dateKey, recordsOnDate]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between text-[11px] text-[#526071] dark:text-[#929BA9]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-medium",
									children: formatDateKeyHuman(dateKey, todayDateKey)
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono-numbers tabular-nums opacity-75",
									children: [
										recordsOnDate.length,
										" ",
										tr("sinyal", "signals")
									]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-3.5 sm:gap-4",
								children: recordsOnDate.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MemoHistorySignalCard, {
									item,
									todayDateKey,
									tr,
									onRestore: handleRestoreToActive,
									onDelete: handleDeleteSignal
								}, item.uid))
							})]
						}, `hist-group-${dateKey}`))
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "grid grid-cols-[repeat(auto-fill,minmax(min(100%,290px),1fr))] gap-3.5 sm:gap-4",
						children: filteredHistorySignals.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(MemoHistorySignalCard, {
							item,
							todayDateKey,
							tr,
							onRestore: handleRestoreToActive,
							onDelete: handleDeleteSignal
						}, item.uid))
					})]
				});
			})(),
			confirmModalNode && typeof document !== "undefined" ? (0, import_react_dom.createPortal)(confirmModalNode, document.body) : confirmModalNode
		]
	});
};
export { SmcSignalPage };
