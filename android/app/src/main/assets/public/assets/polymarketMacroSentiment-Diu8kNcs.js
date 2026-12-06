import { i as buildBackendAuthHeaders, l as isNativeAndroidOrIos, o as getApiEndpointCandidates, p as nativeHttpGetText, u as isNewsCycleOfflineMode } from "./jsx-runtime-CHQ_9HGC.js";
// src/utils/polymarketMacroSentiment.ts
/**
* @license
* SPDX-License-Identifier: Apache-2.0
*
* Standalone, read-only Polymarket Gamma API sentiment fetcher for XAUUSD macro context.
* Intentionally decoupled from TradeVault's Fundamental Gold, Macro News, and Cycle Confluence
* engines — this data is strictly supplementary sentiment and NEVER modifies bias rules or scores.
*/
var POLYMARKET_MACRO_CACHE_KEY = "tradevault_polymarket_macro_sentiment_v2";
var CACHE_FRESH_TTL_MS = 3e5;
var POLYMARKET_GAMMA_EVENTS_BASE = "https://gamma-api.polymarket.com/events";
var CATEGORY_QUERIES = [
	{
		category: "GOLD",
		tagSlug: "gold",
		limit: 10
	},
	{
		category: "FED_RATES",
		tagSlug: "fed-rates",
		limit: 10
	},
	{
		category: "MACRO_ECONOMY",
		tagSlug: "economy",
		limit: 14
	},
	{
		category: "GEOPOLITICS",
		tagSlug: "geopolitics",
		limit: 10
	}
];
var SAFE_SLUG_RE = /^[a-z0-9-]+$/i;
function buildSafePolymarketEventUrl(slug) {
	if (!slug || typeof slug !== "string") return null;
	const trimmed = slug.trim();
	if (!trimmed || !SAFE_SLUG_RE.test(trimmed)) return null;
	return `https://polymarket.com/event/${encodeURIComponent(trimmed)}`;
}
function isFutureIsoDate(iso, nowMs) {
	if (!iso || typeof iso !== "string") return false;
	const parsed = Date.parse(iso);
	if (!Number.isFinite(parsed)) return false;
	return parsed > nowMs;
}
function parseJsonStringArray(raw) {
	if (Array.isArray(raw)) return raw.map((item) => String(item ?? "").trim()).filter(Boolean);
	if (typeof raw === "string" && raw.trim()) try {
		const parsed = JSON.parse(raw);
		if (Array.isArray(parsed)) return parsed.map((item) => String(item ?? "").trim()).filter(Boolean);
	} catch {
		return [];
	}
	return [];
}
function parseNumeric(val) {
	const num = Number(val);
	return Number.isFinite(num) && num >= 0 ? num : 0;
}
function isRelevantEventForCategory(ev, category, nowMs) {
	const title = String(ev.title || "").trim();
	if (!title || ev.closed === true || ev.active === false) return false;
	if (!isFutureIsoDate(ev.endDate, nowMs)) return false;
	const lower = title.toLowerCase();
	if (/\b(alchemy|olympic|medal|nfl|nba|soccer|ucl|oscar|grammy|eurovision|valorant|dota)\b/i.test(lower)) return false;
	if (category === "GOLD") {
		const isGoldPrice = /\b(gold|xauusd|xau|\(gc\))\b/i.test(lower);
		const isMicro15Min = /\d{1,2}:\d{2}\s*(am|pm)\s*-\s*\d{1,2}:\d{2}\s*(am|pm)/i.test(lower);
		return isGoldPrice && !isMicro15Min;
	}
	if (category === "FED_RATES") return /\b(fed|fomc|interest rate|rate cut|rate hike|powell|warsh|federal reserve)\b/i.test(lower);
	if (category === "MACRO_ECONOMY") return /\b(recession|inflation|cpi|pce|gdp|unemployment|payroll|nfp|tariff|shutdown|debt|treasury|yield|dollar|dxy|oil|crude|stagflation|default)\b/i.test(lower);
	if (category === "GEOPOLITICS") return /\b(war|ceasefire|strike|invasion|iran|israel|ukraine|russia|china|taiwan|nato|blockade|nuclear|middle east|gaza|red sea|hormuz|tariff|sanction|regime)\b/i.test(lower);
	return false;
}
function extractEventOutcomes(ev, nowMs) {
	const activeMarkets = (Array.isArray(ev.markets) ? ev.markets : []).filter((m) => {
		if (!m || m.closed === true || m.active === false) return false;
		if (m.endDate && !isFutureIsoDate(m.endDate, nowMs)) return false;
		return true;
	});
	if (activeMarkets.length === 0) return [];
	if (activeMarkets.length === 1) {
		const m = activeMarkets[0];
		const labels = parseJsonStringArray(m.outcomes);
		const prices = parseJsonStringArray(m.outcomePrices).map((p) => Number(p));
		const items = [];
		for (let i = 0; i < Math.min(labels.length, prices.length); i++) {
			const prob = prices[i];
			if (!Number.isFinite(prob) || prob < 0 || prob > 1.001) continue;
			items.push({
				label: labels[i],
				probabilityPct: Math.round(Math.min(100, Math.max(0, prob * 100)) * 10) / 10
			});
		}
		return items.sort((a, b) => b.probabilityPct - a.probabilityPct).slice(0, 2);
	}
	const grouped = [];
	for (const m of activeMarkets) {
		const labels = parseJsonStringArray(m.outcomes);
		const prices = parseJsonStringArray(m.outcomePrices).map((p) => Number(p));
		if (labels.length === 0 || prices.length === 0) continue;
		const yesIdx = labels.findIndex((l) => l.toLowerCase() === "yes");
		const targetIdx = yesIdx >= 0 ? yesIdx : 0;
		const prob = prices[targetIdx];
		if (!Number.isFinite(prob) || prob < 0 || prob > 1.001) continue;
		const cleanLabel = String(m.groupItemTitle || m.question || labels[targetIdx] || "").trim();
		if (!cleanLabel) continue;
		const pct = Math.round(Math.min(100, Math.max(0, prob * 100)) * 10) / 10;
		if (pct <= 0 || pct >= 99.9) continue;
		grouped.push({
			label: cleanLabel,
			probabilityPct: pct
		});
	}
	return grouped.sort((a, b) => b.probabilityPct - a.probabilityPct).slice(0, 4);
}
function normalizeGammaEvents(rawList, category, maxItems, nowMs) {
	const normalized = [];
	for (const ev of rawList) {
		if (!isRelevantEventForCategory(ev, category, nowMs)) continue;
		const outcomes = extractEventOutcomes(ev, nowMs);
		if (outcomes.length === 0) continue;
		const id = String(ev.id || ev.slug || "").trim();
		const title = String(ev.title || "").trim();
		if (!id || !title) continue;
		normalized.push({
			id,
			slug: String(ev.slug || ""),
			title,
			category,
			volume24hr: parseNumeric(ev.volume24hr),
			totalVolume: parseNumeric(ev.volume),
			liquidity: parseNumeric(ev.liquidity),
			endDate: typeof ev.endDate === "string" && ev.endDate.trim() ? ev.endDate : null,
			polymarketUrl: buildSafePolymarketEventUrl(ev.slug),
			outcomes
		});
	}
	return normalized.sort((a, b) => b.volume24hr - a.volume24hr || b.totalVolume - a.totalVolume).slice(0, maxItems);
}
async function fetchJsonWithTimeout(url, timeoutMs = 8e3, extraHeaders) {
	const controller = new AbortController();
	const timer = setTimeout(() => controller.abort(), timeoutMs);
	try {
		const res = await fetch(url, {
			method: "GET",
			cache: "no-store",
			headers: {
				Accept: "application/json",
				...extraHeaders || {}
			},
			signal: controller.signal
		});
		if (!res.ok) return null;
		const text = await res.text();
		return JSON.parse(text);
	} catch {
		return null;
	} finally {
		clearTimeout(timer);
	}
}
async function fetchGammaEventsRaw(tagSlug, limit, nowIso) {
	const gammaUrl = `${POLYMARKET_GAMMA_EVENTS_BASE}?active=true&closed=false&tag_slug=${encodeURIComponent(tagSlug)}&end_date_min=${encodeURIComponent(nowIso)}&limit=${limit}&order=volume24hr&ascending=false`;
	const proxyCandidates = getApiEndpointCandidates("/api/proxy").map((base) => `${base}?url=${encodeURIComponent(gammaUrl)}`);
	if (isNativeAndroidOrIos()) {
		const directText = await nativeHttpGetText(gammaUrl, 7500, "application/json");
		if (directText) try {
			const parsed = JSON.parse(directText);
			if (Array.isArray(parsed)) return {
				list: parsed,
				transport: "LIVE_DIRECT"
			};
		} catch {}
		for (const proxyUrl of proxyCandidates) {
			const proxyText = await nativeHttpGetText(proxyUrl, 8500, "application/json");
			if (!proxyText) continue;
			try {
				const parsed = JSON.parse(proxyText);
				if (Array.isArray(parsed)) return {
					list: parsed,
					transport: "LIVE_PROXY"
				};
			} catch {}
		}
		return null;
	}
	for (const proxyUrl of proxyCandidates) {
		const parsed = await fetchJsonWithTimeout(proxyUrl, 8e3, buildBackendAuthHeaders(proxyUrl));
		if (Array.isArray(parsed)) return {
			list: parsed,
			transport: "LIVE_PROXY"
		};
	}
	const directParsed = await fetchJsonWithTimeout(gammaUrl, 7e3);
	if (Array.isArray(directParsed)) return {
		list: directParsed,
		transport: "LIVE_DIRECT"
	};
	return null;
}
function loadCachedPolymarketMacroSnapshot() {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return null;
	try {
		const raw = window.localStorage.getItem(POLYMARKET_MACRO_CACHE_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw);
		if (!parsed || !Array.isArray(parsed.events) || !parsed.fetchedAt) return null;
		const nowMs = Date.now();
		const activeEvents = parsed.events.filter((ev) => isFutureIsoDate(ev.endDate, nowMs));
		return {
			...parsed,
			events: activeEvents
		};
	} catch {
		return null;
	}
}
function saveCachedPolymarketMacroSnapshot(snapshot) {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return;
	try {
		window.localStorage.setItem(POLYMARKET_MACRO_CACHE_KEY, JSON.stringify(snapshot));
	} catch {}
}
function formatCompactUsdVolume(amount) {
	if (!Number.isFinite(amount) || amount <= 0) return "$0";
	if (amount >= 1e6) return `$${(amount / 1e6).toFixed(1)}M`;
	if (amount >= 1e3) return `$${(amount / 1e3).toFixed(0)}K`;
	return `$${Math.round(amount)}`;
}
function formatPolymarketEndDate(iso, isEn) {
	if (!iso) return null;
	const parsed = new Date(iso);
	if (!Number.isFinite(parsed.getTime())) return null;
	try {
		return parsed.toLocaleDateString(isEn ? "en-US" : "id-ID", {
			day: "2-digit",
			month: "short",
			year: "numeric",
			timeZone: "Asia/Jakarta"
		});
	} catch {
		return iso.slice(0, 10);
	}
}
async function fetchPolymarketMacroSentiment(options) {
	const cached = loadCachedPolymarketMacroSnapshot();
	const offlineMode = isNewsCycleOfflineMode();
	const nowMs = Date.now();
	const nowIso = new Date(nowMs).toISOString();
	if (offlineMode) {
		if (cached && cached.events.length > 0) return {
			...cached,
			source: "CACHE_OFFLINE"
		};
		return {
			fetchedAt: nowIso,
			source: "UNAVAILABLE",
			events: [],
			errorDetailId: "Mode Offline aktif dan belum ada cache sentimen Polymarket yang masih aktif di perangkat.",
			errorDetailEn: "Offline mode is enabled and no active cached Polymarket sentiment snapshot is stored on this device."
		};
	}
	if (!options?.forceRefresh && cached && cached.events.length > 0) {
		const ageMs = nowMs - new Date(cached.fetchedAt).getTime();
		if (Number.isFinite(ageMs) && ageMs >= 0 && ageMs < CACHE_FRESH_TTL_MS) return cached;
	}
	const results = await Promise.all(CATEGORY_QUERIES.map(async (q) => {
		const res = await fetchGammaEventsRaw(q.tagSlug, q.limit, nowIso);
		return {
			category: q.category,
			res
		};
	}));
	const seenIds = /* @__PURE__ */ new Set();
	const combined = [];
	let usedProxy = false;
	let usedDirect = false;
	for (const entry of results) {
		if (!entry.res) continue;
		if (entry.res.transport === "LIVE_PROXY") usedProxy = true;
		if (entry.res.transport === "LIVE_DIRECT") usedDirect = true;
		const maxPerCat = entry.category === "GOLD" || entry.category === "FED_RATES" ? 4 : 3;
		const normalized = normalizeGammaEvents(entry.res.list, entry.category, maxPerCat, nowMs);
		for (const item of normalized) {
			if (seenIds.has(item.id)) continue;
			seenIds.add(item.id);
			combined.push(item);
		}
	}
	if (combined.length > 0) {
		const freshSnapshot = {
			fetchedAt: (/* @__PURE__ */ new Date()).toISOString(),
			source: usedDirect && !usedProxy ? "LIVE_DIRECT" : "LIVE_PROXY",
			events: combined
		};
		saveCachedPolymarketMacroSnapshot(freshSnapshot);
		return freshSnapshot;
	}
	if (cached && cached.events.length > 0) return {
		...cached,
		source: "CACHE_OFFLINE",
		errorDetailId: "Koneksi langsung/proxy ke Polymarket gagal (kemungkinan jaringan offline atau blokir ISP). Menampilkan data cache terakhir.",
		errorDetailEn: "Direct/proxy connection to Polymarket failed (network offline or ISP restriction). Showing last cached snapshot."
	};
	return {
		fetchedAt: (/* @__PURE__ */ new Date()).toISOString(),
		source: "UNAVAILABLE",
		events: [],
		errorDetailId: "Data Polymarket sedang tidak dapat dijangkau (periksa koneksi internet atau blokir DNS/ISP pada domain Polymarket).",
		errorDetailEn: "Polymarket data is currently unreachable (check internet connectivity or DNS/ISP restrictions)."
	};
}
export { loadCachedPolymarketMacroSnapshot as i, formatCompactUsdVolume as n, formatPolymarketEndDate as r, fetchPolymarketMacroSentiment as t };
