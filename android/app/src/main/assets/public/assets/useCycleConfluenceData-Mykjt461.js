import { o as __toESM } from "./rolldown-runtime-DpEnGzO4.js";
import { T as isSupabaseConfigured, b as getSupabase, i as buildBackendAuthHeaders, l as isNativeAndroidOrIos, n as NEWS_CYCLE_OFFLINE_MODE_CHANGE_EVENT, o as getApiEndpointCandidates, p as nativeHttpGetText, sn as require_react, u as isNewsCycleOfflineMode } from "./jsx-runtime-CHQ_9HGC.js";
import { A as WHEEL_TIMEFRAMES, Cn as loadMonthlyNewsSpeechArchive, D as TWELVE_DATA_API_KEY_STORAGE_KEY, F as loadCachedCandles, I as sanitizeAndFilterCandles, L as saveStoredTwelveDataApiKey, M as getStoredTwelveDataApiKey, N as getTwelveDataInterval, On as mergeBreakingHeadlinesForPulse, P as isMarketOpenForPair, Rt as computeIntradayMacroTacticalOverlay, Tt as MACRO_LOCAL_SYNC_EVENT, bn as loadLocalCachedFundamentalGoldSnapshotSync, fr as isMarketDay, j as getMostRecentFridayCloseTimestamp, k as WHEEL_PAIRS, qt as ensureHistoricalActualsArchiveSeeded, xn as loadLocalCachedMacroSnapshotSync, zt as computeMacroThreeSystemState } from "./index-CYVE3QuW.js";
import { f as fetchLiveIntermarketPulseBundle, p as fetchWithCorsProxy } from "./macroFeedFetcher--FzNfw-T.js";
// src/hooks/useCycleConfluenceData.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
/**
* @license
* SPDX-License-Identifier: Apache-2.0
*/
var MODE_TIMEFRAMES = {
	SWING: [
		"1day",
		"4h",
		"1h",
		"15min"
	],
	SCALP: [
		"4h",
		"1h",
		"15min",
		"5min"
	]
};
var ALL_CONFLUENCE_INTERVALS = [
	"1day",
	"4h",
	"1h",
	"15min",
	"5min"
];
var INTERVAL_TO_TF_VALUE = {
	"1day": "D",
	"4h": "240",
	"1h": "60",
	"15min": "15",
	"5min": "5"
};
var XAU_PAIR = WHEEL_PAIRS.find((p) => p.label === "XAUUSD") || WHEEL_PAIRS[0];
var TWELVE_DATA_SYMBOL = XAU_PAIR.twelveDataSymbol || "XAU/USD";
var INTERVAL_CACHE_TTL_MS = {
	"5min": 9e4,
	"15min": 12e4,
	"1h": 3e5,
	"4h": 6e5,
	"1day": 9e5
};
var REFRESH_COOLDOWN_MS = 12e3;
var LOCAL_CANDLE_CACHE_KEY = "tradevault_cycle_confluence_td_v1";
var XAU_GCF_BASIS_STORAGE_KEY = "tradevault_xau_gcf_basis_v1";
var XAU_GCF_BASIS_MAX_AGE_MS = 6048e5;
var memoryCandleCache = /* @__PURE__ */ new Map();
var inFlightTwelveDataMap = /* @__PURE__ */ new Map();
var inFlightYahooGoldMap = /* @__PURE__ */ new Map();
var memoryMacroCache = null;
function hasStoredTwelveDataKeyInLocalStorage() {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return false;
	try {
		const raw = window.localStorage.getItem(TWELVE_DATA_API_KEY_STORAGE_KEY);
		return Boolean(raw && raw.trim().length > 5);
	} catch {
		return false;
	}
}
function getRawStoredTwelveDataKey() {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return "";
	try {
		return window.localStorage.getItem("tradevault_twelve_data_api_key_v1")?.trim() || "";
	} catch {
		return "";
	}
}
function getCacheKey(symbol, interval) {
	return `${symbol}|${interval}`;
}
function getTfMeta(interval) {
	const tfValue = INTERVAL_TO_TF_VALUE[interval];
	return WHEEL_TIMEFRAMES.find((t) => t.value === tfValue) || {
		label: interval,
		value: tfValue,
		binanceInterval: interval === "1day" ? "1d" : interval.replace("min", "m"),
		seconds: 3600
	};
}
function toConfluenceCandles(candles) {
	return candles.map((c) => {
		const rawVol = Number(c.volume);
		return {
			time: Number(c.time),
			open: c.open,
			high: c.high,
			low: c.low,
			close: c.close,
			volume: Number.isFinite(rawVol) && rawVol > 0 ? rawVol : 0
		};
	});
}
/**
* Enforces strict Monday–Friday (Senin–Jumat) weekday market filter for XAU/USD:
* - Strips any candle on Saturday (utcDay === 6) or Sunday (utcDay === 0) or Friday >= 22:00 UTC.
* - When market is closed on Saturday/Sunday, caps timestamps at the most recent Friday 22:00 UTC close.
*/
function applyPairFiltersAndMarketHours(candles) {
	const cleaned = sanitizeAndFilterCandles(candles, XAU_PAIR.label);
	const marketStatus = isMarketOpenForPair(XAU_PAIR.label);
	const fridayCloseSec = getMostRecentFridayCloseTimestamp();
	return toConfluenceCandles(cleaned.filter((c) => {
		const t = Number(c.time);
		if (!isMarketDay(t, {
			useUtc: true,
			enforceFridayCloseUtc: true
		})) return false;
		if (!marketStatus.isOpen && t > fridayCloseSec) return false;
		return true;
	}));
}
function readLocalCandleCache() {
	if (typeof window === "undefined" || typeof localStorage === "undefined") return {};
	try {
		const raw = localStorage.getItem(LOCAL_CANDLE_CACHE_KEY);
		if (!raw) return {};
		const parsed = JSON.parse(raw);
		return parsed && typeof parsed === "object" ? parsed : {};
	} catch {
		return {};
	}
}
function writeLocalCandleCache(key, entry) {
	if (typeof window === "undefined" || typeof localStorage === "undefined") return;
	try {
		const existing = readLocalCandleCache();
		existing[key] = entry;
		localStorage.setItem(LOCAL_CANDLE_CACHE_KEY, JSON.stringify(existing));
	} catch {}
}
function hydrateMemoryCacheFromLocal(symbol, interval) {
	const key = getCacheKey(symbol, interval);
	const mem = memoryCandleCache.get(key);
	if (mem && mem.source !== "sample") {
		const weekdayFiltered = applyPairFiltersAndMarketHours(mem.candles);
		if (weekdayFiltered.length > 0) return {
			...mem,
			candles: weekdayFiltered
		};
	}
	const entry = readLocalCandleCache()[key];
	if (entry && entry.source !== "sample" && Array.isArray(entry.candles) && entry.candles.length > 0) {
		const weekdayFiltered = applyPairFiltersAndMarketHours(entry.candles);
		if (weekdayFiltered.length > 0) {
			const cleanEntry = {
				...entry,
				candles: weekdayFiltered
			};
			memoryCandleCache.set(key, cleanEntry);
			return cleanEntry;
		}
	}
	const tfMeta = getTfMeta(interval);
	const marketChartCached = loadCachedCandles(XAU_PAIR.symbol, tfMeta.value, XAU_PAIR.label);
	if (marketChartCached && marketChartCached.length > 0) {
		const converted = applyPairFiltersAndMarketHours(toConfluenceCandles(marketChartCached));
		if (converted.length > 0) {
			const hydrated = {
				candles: converted,
				fetchedAt: Date.now() - 6e4,
				source: "cached"
			};
			memoryCandleCache.set(key, hydrated);
			return hydrated;
		}
	}
	return null;
}
function parseTwelveDataCandles(values, decimals = XAU_PAIR.decimals) {
	const rawMapped = [];
	for (const row of values.slice().reverse()) {
		const rawDt = String(row?.datetime || "").trim();
		if (!rawDt) continue;
		const iso = rawDt.includes(" ") ? rawDt.replace(" ", "T") + "Z" : rawDt.length === 10 ? rawDt + "T00:00:00Z" : rawDt;
		const ms = new Date(iso).getTime();
		if (!Number.isFinite(ms)) continue;
		const time = Math.floor(ms / 1e3);
		const open = Number(parseFloat(row.open).toFixed(decimals));
		const high = Number(parseFloat(row.high).toFixed(decimals));
		const low = Number(parseFloat(row.low).toFixed(decimals));
		const close = Number(parseFloat(row.close).toFixed(decimals));
		const rawVol = row.volume !== void 0 && row.volume !== null ? Number(row.volume) : 0;
		const volume = Number.isFinite(rawVol) && rawVol > 0 ? rawVol : 0;
		if (!Number.isFinite(open) || !Number.isFinite(high) || !Number.isFinite(low) || !Number.isFinite(close) || open <= 0 || high <= 0 || low <= 0 || close <= 0) continue;
		rawMapped.push({
			time,
			open,
			high: Math.max(high, open, close),
			low: Math.min(low, open, close),
			close,
			volume
		});
	}
	return applyPairFiltersAndMarketHours(rawMapped);
}
async function fetchWithTimeout(url, timeoutMs, parentSignal, headers) {
	const localController = new AbortController();
	const onParentAbort = () => localController.abort();
	if (parentSignal) {
		if (parentSignal.aborted) localController.abort();
		else parentSignal.addEventListener("abort", onParentAbort, { once: true });
	}
	const timer = setTimeout(() => localController.abort(), timeoutMs);
	try {
		return await fetch(url, {
			...headers ? { headers } : {},
			signal: localController.signal
		});
	} finally {
		clearTimeout(timer);
		if (parentSignal) parentSignal.removeEventListener("abort", onParentAbort);
	}
}
async function fetchWithProxyFallback(targetUrl, signal) {
	if (isNativeAndroidOrIos()) {
		const nativeText = await nativeHttpGetText(targetUrl, 7e3, "application/json");
		if (nativeText) return new Response(nativeText, {
			status: 200,
			headers: { "Content-Type": "application/json" }
		});
	}
	try {
		const directRes = await fetchWithTimeout(targetUrl, 5e3, signal);
		if (directRes.status < 500) return directRes;
	} catch (err) {
		if (signal?.aborted) throw err;
	}
	const proxyCandidates = getApiEndpointCandidates("/api/proxy");
	const encoded = encodeURIComponent(targetUrl);
	for (const proxyBase of proxyCandidates) try {
		const proxyUrl = `${proxyBase}?url=${encoded}`;
		if (isNativeAndroidOrIos() && /^https?:\/\//i.test(proxyUrl)) {
			const nativeProxyText = await nativeHttpGetText(proxyUrl, 7e3, "application/json");
			if (nativeProxyText) return new Response(nativeProxyText, {
				status: 200,
				headers: { "Content-Type": "application/json" }
			});
		}
		const res = await fetchWithTimeout(proxyUrl, 7e3, signal, buildBackendAuthHeaders(proxyUrl));
		if (res.ok) return res;
	} catch (err) {
		if (signal?.aborted) throw err;
	}
	return fetchWithTimeout(targetUrl, 7e3, signal);
}
async function fetchLatestMacroBiasFromSupabase() {
	if (memoryMacroCache && Date.now() - memoryMacroCache.fetchedAt < 12e4) return {
		bias: memoryMacroCache.bias,
		analyzedAt: memoryMacroCache.analyzedAt,
		source: "supabase"
	};
	if (!isSupabaseConfigured()) return {
		bias: "MIXED",
		analyzedAt: null,
		source: "fallback"
	};
	const client = getSupabase();
	if (!client) return {
		bias: "MIXED",
		analyzedAt: null,
		source: "fallback"
	};
	try {
		const queryPromise = client.from("macro_news_snapshots").select("dominant_bias, analyzed_at").eq("instrument", "XAUUSD").order("analyzed_at", { ascending: false }).limit(5);
		const timeoutPromise = new Promise((resolve) => setTimeout(() => resolve({
			data: null,
			error: /* @__PURE__ */ new Error("Supabase timeout")
		}), 3500));
		const { data, error } = await Promise.race([queryPromise, timeoutPromise]);
		if (error || !Array.isArray(data) || data.length === 0) return {
			bias: "MIXED",
			analyzedAt: null,
			source: "fallback"
		};
		const row = data.find((r) => isMarketDay(r?.analyzed_at)) || data[0];
		const rawBias = String(row?.dominant_bias || "").toUpperCase();
		const bias = rawBias === "BUY" || rawBias === "SELL" || rawBias === "MIXED" ? rawBias : "MIXED";
		const analyzedAt = typeof row?.analyzed_at === "string" ? row.analyzed_at : null;
		memoryMacroCache = {
			bias,
			analyzedAt,
			fetchedAt: Date.now()
		};
		return {
			bias,
			analyzedAt,
			source: "supabase"
		};
	} catch {
		return {
			bias: "MIXED",
			analyzedAt: null,
			source: "fallback"
		};
	}
}
async function fetchTwelveDataTimeSeries(interval, signal) {
	const apiKey = getStoredTwelveDataApiKey();
	if (!apiKey || apiKey.trim().length <= 5) return {
		candles: [],
		rateLimited: false,
		errorMsg: "API Key Twelve Data belum terpasang."
	};
	const dedupKey = `${TWELVE_DATA_SYMBOL}|${interval}|${apiKey.trim().slice(-6)}`;
	const existingPromise = inFlightTwelveDataMap.get(dedupKey);
	if (existingPromise) return existingPromise;
	const tfMeta = getTfMeta(interval);
	const twelveInterval = getTwelveDataInterval(tfMeta.value);
	const url = `https://api.twelvedata.com/time_series?symbol=${encodeURIComponent(TWELVE_DATA_SYMBOL)}&interval=${twelveInterval}&outputsize=150&timezone=UTC&apikey=${encodeURIComponent(apiKey.trim())}`;
	const requestPromise = (async () => {
		try {
			const res = await fetchWithProxyFallback(url, signal);
			if (res.status === 429) return {
				candles: [],
				rateLimited: true,
				errorMsg: "Batas permintaan Twelve Data tercapai (429)."
			};
			if (!res.ok) return {
				candles: [],
				rateLimited: false,
				errorMsg: `Twelve Data HTTP ${res.status}`
			};
			const json = await res.json();
			if (json?.status === "error") {
				const msg = String(json?.message || "Twelve Data API error");
				const isRateLimit = json?.code === 429 || msg.toLowerCase().includes("credits") || msg.toLowerCase().includes("limit");
				return {
					candles: [],
					rateLimited: isRateLimit,
					errorMsg: isRateLimit ? "Kuota permintaan per menit Twelve Data penuh (429)." : msg
				};
			}
			if (!Array.isArray(json?.values) || json.values.length === 0) return {
				candles: [],
				rateLimited: false,
				errorMsg: `Data candle ${twelveInterval} kosong dari Twelve Data.`
			};
			return {
				candles: parseTwelveDataCandles(json.values, XAU_PAIR.decimals),
				rateLimited: false
			};
		} catch (err) {
			if (signal?.aborted) throw err;
			return {
				candles: [],
				rateLimited: false,
				errorMsg: err?.message || `Gagal menghubungi Twelve Data untuk ${twelveInterval}.`
			};
		} finally {
			inFlightTwelveDataMap.delete(dedupKey);
		}
	})();
	inFlightTwelveDataMap.set(dedupKey, requestPromise);
	return requestPromise;
}
/**
* Fetches real weekday-only (Monday–Friday) Gold market candles from Yahoo Finance (`GC=F`)
* when Twelve Data is rate-limited. Unlike 24/7 crypto feeds, Gold futures/spot strictly close
* on Saturday & Sunday, and all bars are additionally filtered through `applyPairFiltersAndMarketHours`.
*/
async function fetchWeekdayYahooGoldCandles(interval, signal) {
	const existingPromise = inFlightYahooGoldMap.get(interval);
	if (existingPromise) return existingPromise;
	const yahooInterval = interval === "1day" ? "1d" : interval === "4h" || interval === "1h" ? "60m" : interval === "15min" ? "15m" : "5m";
	const yahooRange = interval === "1day" ? "6mo" : interval === "4h" ? "1mo" : interval === "1h" ? "1mo" : "5d";
	const requestPromise = (async () => {
		try {
			if (signal?.aborted) return [];
			const targetUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent("GC=F")}?interval=${yahooInterval}&range=${yahooRange}&_t=${Date.now()}`;
			const jsonStr = await fetchWithCorsProxy(targetUrl, 7e3, "application/json");
			if (signal?.aborted) return [];
			const result = JSON.parse(jsonStr)?.chart?.result?.[0];
			const timestamps = result?.timestamp || [];
			const quote = result?.indicators?.quote?.[0] || {};
			const opens = quote?.open || [];
			const highs = quote?.high || [];
			const lows = quote?.low || [];
			const closes = quote?.close || [];
			const volumes = quote?.volume || [];
			if (!Array.isArray(timestamps) || timestamps.length === 0) return [];
			const rawCandles = [];
			for (let i = 0; i < timestamps.length; i++) {
				const time = Number(timestamps[i]);
				const open = Number(parseFloat(opens[i]).toFixed(XAU_PAIR.decimals));
				const high = Number(parseFloat(highs[i]).toFixed(XAU_PAIR.decimals));
				const low = Number(parseFloat(lows[i]).toFixed(XAU_PAIR.decimals));
				const close = Number(parseFloat(closes[i]).toFixed(XAU_PAIR.decimals));
				const vol = Number(volumes[i]);
				if (!Number.isFinite(time) || !Number.isFinite(open) || !Number.isFinite(high) || !Number.isFinite(low) || !Number.isFinite(close) || open <= 0 || high <= 0 || low <= 0 || close <= 0) continue;
				rawCandles.push({
					time,
					open,
					high: Math.max(high, open, close),
					low: Math.min(low, open, close),
					close,
					volume: Number.isFinite(vol) && vol > 0 ? vol : 0
				});
			}
			const weekdayHourlyOrBase = applyPairFiltersAndMarketHours(rawCandles);
			if (weekdayHourlyOrBase.length === 0) return [];
			if (interval === "4h") {
				const buckets = /* @__PURE__ */ new Map();
				for (const bar of weekdayHourlyOrBase) {
					const bucketSec = Math.floor(bar.time / 14400) * 14400;
					const existing = buckets.get(bucketSec);
					if (!existing) buckets.set(bucketSec, {
						time: bucketSec,
						open: bar.open,
						high: bar.high,
						low: bar.low,
						close: bar.close,
						volume: bar.volume || 0
					});
					else {
						existing.high = Number(Math.max(existing.high, bar.high).toFixed(XAU_PAIR.decimals));
						existing.low = Number(Math.min(existing.low, bar.low).toFixed(XAU_PAIR.decimals));
						existing.close = bar.close;
						existing.volume = (existing.volume || 0) + (bar.volume || 0);
					}
				}
				return applyPairFiltersAndMarketHours(Array.from(buckets.values())).slice(-150);
			}
			return weekdayHourlyOrBase.slice(-150);
		} catch {
			return [];
		} finally {
			inFlightYahooGoldMap.delete(interval);
		}
	})();
	inFlightYahooGoldMap.set(interval, requestPromise);
	return requestPromise;
}
function getMacroSourceLabels(sourceSystem) {
	if (sourceSystem === "SYSTEM_2_POST_NEWS") return {
		id: "Post-News (2J)",
		en: "Post-News (2H)"
	};
	if (sourceSystem === "SYSTEM_1_PRE_NEWS") return {
		id: "Pre-News Lock (T-5M)",
		en: "Pre-News Lock (T-5M)"
	};
	return {
		id: "Berita & Speech (Live)",
		en: "Live News & Speech"
	};
}
function buildRawMacroConfluenceContext(fundamentalBias, intermarketBundle, options) {
	const localMacro = options?.localMacro ?? loadLocalCachedMacroSnapshotSync();
	const speechHeadlineFromBreaking = localMacro?.breakingNews?.find((b) => b.channelType === "FED_SPEECH")?.title;
	const fundamentalSpeechHeadline = options?.speechHeadline || speechHeadlineFromBreaking || localMacro?.topBreakingAlert?.title || localMacro?.scenarioMatrix?.fedSpeechAlertNoteId || localMacro?.scenarioMatrix?.primaryEvent?.title || (fundamentalBias === "BUY" ? "Fundamental USD Dovish / Bullish Gold" : fundamentalBias === "SELL" ? "Fundamental USD Hawkish / Bearish Gold" : "Fundamental & Speech Netral / Menunggu Rilis");
	const sourceInter = intermarketBundle || localMacro?.intermarketPulse;
	const mergedInterForOverlay = sourceInter ? {
		...sourceInter,
		eurUsd: intermarketBundle?.eurUsd ?? localMacro?.intermarketPulse?.eurUsd
	} : null;
	const tacticalOverlay = options?.tacticalOverlay ?? (mergedInterForOverlay ? computeIntradayMacroTacticalOverlay({
		calendarEvents: localMacro?.calendarEvents || [],
		intermarketPulse: mergedInterForOverlay,
		breakingNews: localMacro?.breakingNews || [],
		nowMs: options?.nowMs ?? Date.now()
	}) : null);
	const dxyRow = sourceInter?.dxy ? {
		key: "DXY",
		lastPrice: sourceInter.dxy.price,
		changePct: sourceInter.dxy.changePercent,
		goldCorrelationEffect: sourceInter.dxy.goldCorrelationEffect
	} : void 0;
	const oilRow = sourceInter?.usoil ? {
		key: "USOIL",
		lastPrice: sourceInter.usoil.price,
		changePct: sourceInter.usoil.changePercent,
		goldCorrelationEffect: sourceInter.usoil.goldCorrelationEffect
	} : void 0;
	const us10yRow = sourceInter?.us10y ? {
		key: "US10Y",
		lastPrice: sourceInter.us10y.price,
		changePct: sourceInter.us10y.changePercent,
		goldCorrelationEffect: sourceInter.us10y.goldCorrelationEffect
	} : void 0;
	const us02yRow = sourceInter?.us02y ? {
		key: "US02Y",
		lastPrice: sourceInter.us02y.price,
		changePct: sourceInter.us02y.changePercent,
		goldCorrelationEffect: sourceInter.us02y.goldCorrelationEffect
	} : void 0;
	const effectiveTickers = [
		dxyRow,
		oilRow,
		us10yRow,
		us02yRow
	].filter((r) => Boolean(r));
	let bullishVotes = 0;
	let bearishVotes = 0;
	for (const t of effectiveTickers) if (t.goldCorrelationEffect === "BULLISH_GOLD") bullishVotes += t.key === "DXY" ? 2 : 1;
	else if (t.goldCorrelationEffect === "BEARISH_GOLD") {
		if (t.key === "DXY") bearishVotes += tacticalOverlay?.dxyDistortionDetected ? 1 : 2;
		else if (t.key === "USOIL" && tacticalOverlay?.oilSafeHavenOffsetActive) bullishVotes += .5;
		else bearishVotes += 1;
	}
	const intermarketEffectOnGold = bullishVotes > bearishVotes ? "BULLISH_GOLD" : bearishVotes > bullishVotes ? "BEARISH_GOLD" : "NEUTRAL";
	const fundScore = fundamentalBias === "BUY" ? 78 : fundamentalBias === "SELL" ? 22 : 50;
	const interScore = intermarketEffectOnGold === "BULLISH_GOLD" ? 76 : intermarketEffectOnGold === "BEARISH_GOLD" ? 24 : 50;
	const stagflationBonus = localMacro?.scenarioMatrix?.preNewsFlow?.marketSentiment?.stagflationDetected ? 4 : 0;
	const rawMacroScore = Math.min(100, Math.round(fundScore * .5 + interScore * .5) + stagflationBonus);
	const rawMacroBias = rawMacroScore >= 58 ? "BUY" : rawMacroScore <= 42 ? "SELL" : "MIXED";
	const dxyLabel = dxyRow && dxyRow.changePct !== null ? `DXY ${dxyRow.changePct >= 0 ? "+" : ""}${dxyRow.changePct.toFixed(2)}%${tacticalOverlay?.dxyDistortionDetected ? " (Distorsi EUR)" : ""}` : "DXY —";
	const oilLabel = oilRow && oilRow.changePct !== null ? `OIL ${oilRow.changePct >= 0 ? "+" : ""}${oilRow.changePct.toFixed(2)}%` : "OIL —";
	const us10yLabel = us10yRow && us10yRow.changePct !== null ? `US10Y ${us10yRow.changePct >= 0 ? "+" : ""}${us10yRow.changePct.toFixed(2)}%` : "US10Y —";
	const us02yLabel = us02yRow && us02yRow.changePct !== null ? `US02Y ${us02yRow.changePct >= 0 ? "+" : ""}${us02yRow.changePct.toFixed(2)}%` : "US02Y —";
	const srcLabels = getMacroSourceLabels(options?.sourceSystem);
	const isTacticalActive = Boolean(tacticalOverlay && tacticalOverlay.status !== "NORMAL");
	return {
		fundamentalBias,
		fundamentalSpeechHeadline,
		dxyPrice: dxyRow?.lastPrice ?? null,
		dxyChangePct: dxyRow?.changePct ?? null,
		oilPrice: oilRow?.lastPrice ?? null,
		oilChangePct: oilRow?.changePct ?? null,
		us10yPrice: us10yRow?.lastPrice ?? null,
		us10yChangePct: us10yRow?.changePct ?? null,
		us02yPrice: us02yRow?.lastPrice ?? null,
		us02yChangePct: us02yRow?.changePct ?? null,
		intermarketEffectOnGold,
		rawMacroBias,
		combinedRawBias: rawMacroBias,
		rawMacroScore,
		rawMacroSummaryId: `Data Mentah: Fundamental (${fundamentalBias} · ${srcLabels.id}) + [${dxyLabel} · ${oilLabel} · ${us10yLabel} · ${us02yLabel}] → Bias Mentah ${rawMacroBias} (Belum 100%, wajib validasi struktur chart).`,
		rawMacroSummaryEn: `Raw Data: Fundamental (${fundamentalBias} · ${srcLabels.en}) + [${dxyLabel} · ${oilLabel} · ${us10yLabel} · ${us02yLabel}] → Raw Bias ${rawMacroBias} (Not 100% until validated by chart structure).`,
		macroSourceSystem: options?.sourceSystem,
		macroSourceLabelId: srcLabels.id,
		macroSourceLabelEn: srcLabels.en,
		tacticalStatus: tacticalOverlay?.status || "NORMAL",
		tacticalNoteId: isTacticalActive ? `${tacticalOverlay.badgeId}: ${tacticalOverlay.detailId}` : void 0,
		tacticalNoteEn: isTacticalActive ? `${tacticalOverlay.badgeEn}: ${tacticalOverlay.detailEn}` : void 0,
		dxyDistortionDetected: tacticalOverlay?.dxyDistortionDetected || false
	};
}
/**
* Resolves the authoritative macro fundamental context by comparing remote Supabase macro cache
* against the local 3-System Trade News engine (Pre-News T-5M Lock, Post-News 2H, Live News & Speech 1-month archive).
* Ensures fresh offline/APK System 2 & System 3 shifts are NEVER overwritten by stale Supabase rows.
*/
function resolveSyncedMacroContext(remoteMacro, intermarketBundle, nowMs = Date.now()) {
	const localMacro = loadLocalCachedMacroSnapshotSync();
	const monthlyArchive = loadMonthlyNewsSpeechArchive(nowMs);
	const mergedBreaking = mergeBreakingHeadlinesForPulse(localMacro?.breakingNews || [], monthlyArchive.items || []);
	const localForThreeSystem = localMacro ? {
		...localMacro,
		intermarketPulse: intermarketBundle ? {
			...localMacro.intermarketPulse,
			...intermarketBundle,
			eurUsd: intermarketBundle.eurUsd ?? localMacro.intermarketPulse?.eurUsd
		} : localMacro.intermarketPulse
	} : null;
	let threeSystem = null;
	if (localForThreeSystem) threeSystem = computeMacroThreeSystemState({
		snapshot: {
			...localForThreeSystem,
			breakingNews: mergedBreaking,
			topBreakingAlert: mergedBreaking[0] || localForThreeSystem.topBreakingAlert
		},
		nowMs
	});
	const localSnapMs = localMacro?.analyzedAt ? Date.parse(localMacro.analyzedAt) : 0;
	const archiveUpdatedMs = monthlyArchive.items.length > 0 && monthlyArchive.updatedAt ? Date.parse(monthlyArchive.updatedAt) : 0;
	const postNewsArchivedMs = threeSystem?.system2PostNews?.archivedAt ? Date.parse(threeSystem.system2PostNews.archivedAt) : 0;
	const localFreshMs = Math.max(Number.isFinite(localSnapMs) ? localSnapMs : 0, Number.isFinite(archiveUpdatedMs) ? archiveUpdatedMs : 0, Number.isFinite(postNewsArchivedMs) ? postNewsArchivedMs : 0);
	const remoteFreshMs = remoteMacro?.analyzedAt ? Date.parse(remoteMacro.analyzedAt) : 0;
	const hasActiveLocalThreeSystem = Boolean(threeSystem && (threeSystem.effectiveFundamentalBias !== "MIXED" || threeSystem.effectiveSourceSystem === "SYSTEM_2_POST_NEWS" || threeSystem.effectiveSourceSystem === "SYSTEM_3_LIVE_PULSE" || threeSystem.system3LivePulse?.tacticalOverlay && threeSystem.system3LivePulse.tacticalOverlay.status !== "NORMAL"));
	const preferRemote = Boolean(remoteMacro && remoteMacro.source === "supabase" && remoteMacro.bias !== "MIXED" && !hasActiveLocalThreeSystem && Number.isFinite(remoteFreshMs) && remoteFreshMs > localFreshMs + 6e4);
	const localFundamental = loadLocalCachedFundamentalGoldSnapshotSync();
	const fundamentalBiasMapped = localFundamental?.overallBias === "BULLISH" ? "BUY" : localFundamental?.overallBias === "BEARISH" ? "SELL" : "MIXED";
	const fundamentalFreshMs = localFundamental?.analyzedAt ? Date.parse(localFundamental.analyzedAt) : 0;
	const preferFundamentalFallback = Boolean(fundamentalBiasMapped !== "MIXED" && (!localMacro || Number.isFinite(fundamentalFreshMs) && fundamentalFreshMs > localFreshMs + 6e4));
	const effectiveFundamentalBias = preferRemote ? remoteMacro.bias : threeSystem && threeSystem.effectiveFundamentalBias !== "MIXED" ? threeSystem.effectiveFundamentalBias : preferFundamentalFallback ? fundamentalBiasMapped : localMacro && (localMacro.dominantBias === "BUY" || localMacro.dominantBias === "SELL") ? localMacro.dominantBias : remoteMacro?.bias && remoteMacro.bias !== "MIXED" ? remoteMacro.bias : fundamentalBiasMapped;
	const topSpeech = mergedBreaking.find((b) => b.channelType === "FED_SPEECH") || mergedBreaking[0] || null;
	const builtRawMacro = buildRawMacroConfluenceContext(effectiveFundamentalBias, intermarketBundle, {
		sourceSystem: preferRemote ? void 0 : threeSystem?.effectiveSourceSystem,
		speechHeadline: threeSystem?.system3LivePulse?.topCatalystTitle && threeSystem.effectiveSourceSystem === "SYSTEM_3_LIVE_PULSE" ? threeSystem.system3LivePulse.topCatalystTitle : topSpeech?.title || null,
		localMacro,
		tacticalOverlay: threeSystem?.system3LivePulse?.tacticalOverlay || null,
		nowMs
	});
	return {
		macroBias: builtRawMacro.rawMacroBias !== "MIXED" ? builtRawMacro.rawMacroBias : effectiveFundamentalBias,
		effectiveFundamentalBias,
		analyzedAt: preferRemote ? remoteMacro?.analyzedAt || localMacro?.analyzedAt || null : localMacro?.analyzedAt || remoteMacro?.analyzedAt || null,
		source: preferRemote ? "supabase" : remoteMacro?.source || "fallback",
		rawMacroContext: builtRawMacro
	};
}
function useCycleConfluenceData(tradingMode, isEnabled = true) {
	const [candlesByTf, setCandlesByTf] = (0, import_react.useState)(() => {
		const initial = {};
		for (const tf of MODE_TIMEFRAMES[tradingMode]) {
			const cached = hydrateMemoryCacheFromLocal(TWELVE_DATA_SYMBOL, tf);
			if (cached) initial[tf] = cached.candles;
		}
		return initial;
	});
	const [initialMacro] = (0, import_react.useState)(() => resolveSyncedMacroContext(null, null));
	const [macroBias, setMacroBias] = (0, import_react.useState)(() => initialMacro.macroBias);
	const [macroBiasSource, setMacroBiasSource] = (0, import_react.useState)(() => initialMacro.source);
	const [macroAnalyzedAt, setMacroAnalyzedAt] = (0, import_react.useState)(() => initialMacro.analyzedAt);
	const [rawMacroContext, setRawMacroContext] = (0, import_react.useState)(() => initialMacro.rawMacroContext);
	const [livePrice, setLivePrice] = (0, import_react.useState)(() => {
		const target = MODE_TIMEFRAMES[tradingMode];
		const lowestTf = target[target.length - 1];
		const cached = hydrateMemoryCacheFromLocal(TWELVE_DATA_SYMBOL, lowestTf);
		return cached && cached.candles.length > 0 ? cached.candles[cached.candles.length - 1].close : null;
	});
	const [isLoading, setIsLoading] = (0, import_react.useState)(false);
	const [isRefreshing, setIsRefreshing] = (0, import_react.useState)(false);
	const [error, setError] = (0, import_react.useState)(null);
	const [cooldownNotice, setCooldownNotice] = (0, import_react.useState)(null);
	const [lastUpdatedAt, setLastUpdatedAt] = (0, import_react.useState)(null);
	const [hasStoredApiKey, setHasStoredApiKey] = (0, import_react.useState)(() => hasStoredTwelveDataKeyInLocalStorage());
	const [twelveDataStatus, setTwelveDataStatus] = (0, import_react.useState)(() => hasStoredTwelveDataKeyInLocalStorage() ? "ok" : "missing_key");
	const [twelveDataError, setTwelveDataError] = (0, import_react.useState)(() => hasStoredTwelveDataKeyInLocalStorage() ? null : "API Key Twelve Data belum tersimpan di localStorage browser Anda.");
	const [candleSource, setCandleSource] = (0, import_react.useState)(() => {
		const target = MODE_TIMEFRAMES[tradingMode];
		const cached = hydrateMemoryCacheFromLocal(TWELVE_DATA_SYMBOL, target[target.length - 1]);
		return cached ? cached.source || "cached" : "none";
	});
	const currentMarketStatus = isMarketOpenForPair(XAU_PAIR.label);
	const [isOfflineMode, setIsOfflineMode] = (0, import_react.useState)(() => isNewsCycleOfflineMode());
	const syncMacroFromLocalArchive = (0, import_react.useCallback)(() => {
		const synced = resolveSyncedMacroContext(null, null);
		setMacroBias((prev) => prev === synced.macroBias ? prev : synced.macroBias);
		setMacroAnalyzedAt((prev) => prev === synced.analyzedAt ? prev : synced.analyzedAt);
		setRawMacroContext((prev) => JSON.stringify(prev) === JSON.stringify(synced.rawMacroContext) ? prev : synced.rawMacroContext);
	}, []);
	(0, import_react.useEffect)(() => {
		ensureHistoricalActualsArchiveSeeded();
		const syncOffline = () => setIsOfflineMode(isNewsCycleOfflineMode());
		const handleStorage = (e) => {
			if (e.key === "tradevault_news_cycle_offline_mode_v1") syncOffline();
			else if (e.key === "tradevault_macro_news_snapshot_v1" || e.key === "tradevault_fundamental_gold_snapshot_v1" || e.key === "tradevault_macro_actuals_archive_v1" || e.key === "tradevault_macro_monthly_news_speech_v1" || e.key === "tradevault_macro_postnews_locks_v1" || e.key === "tradevault_macro_prenews_locks_v1") syncMacroFromLocalArchive();
		};
		window.addEventListener(NEWS_CYCLE_OFFLINE_MODE_CHANGE_EVENT, syncOffline);
		window.addEventListener(MACRO_LOCAL_SYNC_EVENT, syncMacroFromLocalArchive);
		window.addEventListener("storage", handleStorage);
		return () => {
			window.removeEventListener(NEWS_CYCLE_OFFLINE_MODE_CHANGE_EVENT, syncOffline);
			window.removeEventListener(MACRO_LOCAL_SYNC_EVENT, syncMacroFromLocalArchive);
			window.removeEventListener("storage", handleStorage);
		};
	}, [syncMacroFromLocalArchive]);
	const lastManualRefreshRef = (0, import_react.useRef)(0);
	const abortRef = (0, import_react.useRef)(null);
	const loadData = (0, import_react.useCallback)(async (force = false, bypassCooldown = false) => {
		if (!isEnabled) return false;
		if (isOfflineMode || isNewsCycleOfflineMode()) {
			const targetIntervals = MODE_TIMEFRAMES[tradingMode];
			const nextMap = {};
			for (const tf of targetIntervals) {
				const cached = hydrateMemoryCacheFromLocal(TWELVE_DATA_SYMBOL, tf);
				if (cached && cached.candles.length > 0) nextMap[tf] = cached.candles;
			}
			if (Object.keys(nextMap).length > 0) {
				setCandlesByTf((prev) => ({
					...prev,
					...nextMap
				}));
				const refCandles = nextMap[targetIntervals[targetIntervals.length - 1]] || nextMap[targetIntervals[0]];
				if (refCandles && refCandles.length > 0) setLivePrice(refCandles[refCandles.length - 1].close);
				setCandleSource("cached");
			} else setCandleSource("none");
			const syncedOfflineMacro = resolveSyncedMacroContext(null, null);
			setMacroBias(syncedOfflineMacro.macroBias);
			setMacroAnalyzedAt(syncedOfflineMacro.analyzedAt);
			setRawMacroContext(syncedOfflineMacro.rawMacroContext);
			setMacroBiasSource("fallback");
			setError(null);
			setTwelveDataError(null);
			setCooldownNotice(force ? "Mode Offline aktif: data terbaru tidak diambil. Nonaktifkan Mode Offline untuk sinkronisasi online." : null);
			setIsLoading(false);
			setIsRefreshing(false);
			return false;
		}
		const now = Date.now();
		if (force && !bypassCooldown && now - lastManualRefreshRef.current < REFRESH_COOLDOWN_MS) {
			const waitSec = Math.ceil((REFRESH_COOLDOWN_MS - (now - lastManualRefreshRef.current)) / 1e3);
			setCooldownNotice(`Tunggu ${waitSec} detik sebelum refresh ulang untuk menjaga kuota Twelve Data.`);
			return false;
		}
		if (force) {
			lastManualRefreshRef.current = now;
			setCooldownNotice(null);
		}
		if (abortRef.current) abortRef.current.abort();
		const controller = new AbortController();
		abortRef.current = controller;
		const keyPresent = hasStoredTwelveDataKeyInLocalStorage();
		setHasStoredApiKey(keyPresent);
		const marketStatusNow = isMarketOpenForPair(XAU_PAIR.label);
		const targetIntervals = MODE_TIMEFRAMES[tradingMode];
		const nextMap = {};
		const intervalsToFetch = [];
		for (const tf of targetIntervals) {
			const cached = hydrateMemoryCacheFromLocal(TWELVE_DATA_SYMBOL, tf);
			const ttl = INTERVAL_CACHE_TTL_MS[tf];
			if (cached && cached.candles.length > 0) nextMap[tf] = cached.candles;
			const isExpiredOnWeekday = marketStatusNow.isOpen && (!cached || now - cached.fetchedAt > ttl);
			if (force || !cached || cached.candles.length === 0 || isExpiredOnWeekday) intervalsToFetch.push(tf);
		}
		if (Object.keys(nextMap).length > 0) {
			setCandlesByTf((prev) => ({
				...prev,
				...nextMap
			}));
			const refCandles = nextMap[targetIntervals[targetIntervals.length - 1]] || nextMap[targetIntervals[0]];
			if (refCandles && refCandles.length > 0) setLivePrice(refCandles[refCandles.length - 1].close);
		}
		if (!marketStatusNow.isOpen && intervalsToFetch.length === 0 && !force) {
			const [macroRes, intermarketBundle] = await Promise.all([fetchLatestMacroBiasFromSupabase(), fetchLiveIntermarketPulseBundle().catch(() => null)]);
			if (controller.signal.aborted) return false;
			const syncedWeekendMacro = resolveSyncedMacroContext(macroRes, intermarketBundle);
			setMacroBias(syncedWeekendMacro.macroBias);
			setMacroBiasSource(syncedWeekendMacro.source);
			setMacroAnalyzedAt(syncedWeekendMacro.analyzedAt);
			setRawMacroContext(syncedWeekendMacro.rawMacroContext);
			setLastUpdatedAt((/* @__PURE__ */ new Date()).toISOString());
			return true;
		}
		if (force) setIsRefreshing(true);
		else if (intervalsToFetch.length > 0 && Object.keys(nextMap).length === 0) setIsLoading(true);
		setError(null);
		try {
			if (force) memoryMacroCache = null;
			const macroPromise = fetchLatestMacroBiasFromSupabase();
			const intermarketPromise = fetchLiveIntermarketPulseBundle().catch(() => null);
			let latestErrorMsg = null;
			let hitRateLimit = false;
			let twelveDataSuccessCount = 0;
			let usedYahooWeekdayFallback = false;
			let usedCacheFallback = false;
			const intervalsNeedingFallback = [];
			for (const tf of intervalsToFetch) {
				if (controller.signal.aborted) return false;
				let fetchedFromTd = false;
				if (!hitRateLimit) {
					const res = await fetchTwelveDataTimeSeries(tf, controller.signal);
					if (controller.signal.aborted) return false;
					if (res.candles.length > 0) {
						const entry = {
							candles: res.candles,
							fetchedAt: Date.now(),
							source: "twelvedata",
							origin: "spot"
						};
						memoryCandleCache.set(getCacheKey(TWELVE_DATA_SYMBOL, tf), entry);
						writeLocalCandleCache(getCacheKey(TWELVE_DATA_SYMBOL, tf), entry);
						nextMap[tf] = res.candles;
						twelveDataSuccessCount++;
						fetchedFromTd = true;
					} else {
						if (res.rateLimited) hitRateLimit = true;
						if (res.errorMsg) latestErrorMsg = res.errorMsg;
					}
				}
				if (!fetchedFromTd) intervalsNeedingFallback.push(tf);
			}
			if (intervalsNeedingFallback.length > 0) {
				const fallbackResults = await Promise.allSettled(intervalsNeedingFallback.map(async (tf) => ({
					tf,
					candles: await fetchWeekdayYahooGoldCandles(tf, controller.signal)
				})));
				if (controller.signal.aborted) return false;
				const spotRefBars = [];
				for (const tf of ALL_CONFLUENCE_INTERVALS) {
					const cachedEntry = hydrateMemoryCacheFromLocal(TWELVE_DATA_SYMBOL, tf);
					if ((cachedEntry?.origin === "spot" || !cachedEntry?.origin && cachedEntry?.source === "twelvedata") && cachedEntry?.candles?.length) spotRefBars.push(...cachedEntry.candles.slice(-60));
				}
				let resolvedBasisOffset = 0;
				let hasFreshBasis = false;
				if (spotRefBars.length > 0) {
					const diffs = [];
					for (const item of fallbackResults) {
						if (item.status !== "fulfilled" || item.value.candles.length === 0) continue;
						const gcBars = item.value.candles;
						for (let i = Math.max(0, gcBars.length - 12); i < gcBars.length; i++) {
							const gc = gcBars[i];
							let nearestSpot = null;
							let nearestDt = Infinity;
							for (const sp of spotRefBars) {
								const dt = Math.abs(sp.time - gc.time);
								if (dt < nearestDt && dt <= 7200) {
									nearestDt = dt;
									nearestSpot = sp;
								}
							}
							if (nearestSpot && nearestSpot.close > 0 && gc.close > 0) {
								const d = nearestSpot.close - gc.close;
								if (Math.abs(d) <= 80) diffs.push(d);
							}
						}
					}
					if (diffs.length > 0) {
						diffs.sort((a, b) => a - b);
						resolvedBasisOffset = Number(diffs[Math.floor(diffs.length / 2)].toFixed(2));
						hasFreshBasis = true;
						try {
							window.localStorage.setItem(XAU_GCF_BASIS_STORAGE_KEY, JSON.stringify({
								offset: resolvedBasisOffset,
								updatedAt: Date.now()
							}));
						} catch {}
					}
				}
				if (!hasFreshBasis && typeof window !== "undefined" && typeof window.localStorage !== "undefined") try {
					const rawBasis = window.localStorage.getItem(XAU_GCF_BASIS_STORAGE_KEY);
					if (rawBasis) {
						const parsedBasis = JSON.parse(rawBasis);
						if (typeof parsedBasis?.offset === "number" && Number.isFinite(parsedBasis.offset) && Math.abs(parsedBasis.offset) <= 80 && typeof parsedBasis?.updatedAt === "number" && Date.now() - parsedBasis.updatedAt <= XAU_GCF_BASIS_MAX_AGE_MS) {
							resolvedBasisOffset = parsedBasis.offset;
							hasFreshBasis = true;
						}
					}
				} catch {}
				for (const item of fallbackResults) if (item.status === "fulfilled") {
					const { tf, candles: rawGcCandles } = item.value;
					if (rawGcCandles.length > 0) {
						const weekdayGoldCandles = hasFreshBasis && Math.abs(resolvedBasisOffset) > .01 ? rawGcCandles.map((c) => ({
							...c,
							open: Number((c.open + resolvedBasisOffset).toFixed(XAU_PAIR.decimals)),
							high: Number((c.high + resolvedBasisOffset).toFixed(XAU_PAIR.decimals)),
							low: Number((c.low + resolvedBasisOffset).toFixed(XAU_PAIR.decimals)),
							close: Number((c.close + resolvedBasisOffset).toFixed(XAU_PAIR.decimals))
						})) : rawGcCandles;
						const entry = {
							candles: weekdayGoldCandles,
							fetchedAt: Date.now(),
							source: "twelvedata",
							origin: hasFreshBasis ? "futures_calibrated" : "futures_raw"
						};
						memoryCandleCache.set(getCacheKey(TWELVE_DATA_SYMBOL, tf), entry);
						writeLocalCandleCache(getCacheKey(TWELVE_DATA_SYMBOL, tf), entry);
						nextMap[tf] = weekdayGoldCandles;
						usedYahooWeekdayFallback = true;
					} else if (nextMap[tf] && nextMap[tf].length > 0) usedCacheFallback = true;
				}
			}
			const [macroRes, intermarketBundle] = await Promise.all([macroPromise, intermarketPromise]);
			if (controller.signal.aborted) return false;
			const syncedMacro = resolveSyncedMacroContext(macroRes, intermarketBundle);
			setMacroBias(syncedMacro.macroBias);
			setMacroBiasSource(syncedMacro.source);
			setMacroAnalyzedAt(syncedMacro.analyzedAt);
			setRawMacroContext(syncedMacro.rawMacroContext);
			setCandlesByTf((prev) => ({
				...prev,
				...nextMap
			}));
			const lowestCandles = nextMap[targetIntervals[targetIntervals.length - 1]] || nextMap[targetIntervals[1]] || nextMap[targetIntervals[0]];
			if (lowestCandles && lowestCandles.length > 0) setLivePrice(lowestCandles[lowestCandles.length - 1].close);
			if (twelveDataSuccessCount > 0) setCandleSource("twelvedata");
			else if (usedYahooWeekdayFallback) setCandleSource("yahoo_futures");
			else if (usedCacheFallback || Object.keys(nextMap).length > 0) setCandleSource("cached");
			else setCandleSource("none");
			if (hitRateLimit) {
				setTwelveDataStatus("rate_limited");
				setTwelveDataError(latestErrorMsg || "Kuota permintaan per menit Twelve Data tercapai (429).");
			} else if (latestErrorMsg && twelveDataSuccessCount === 0 && !usedYahooWeekdayFallback && intervalsToFetch.length > 0) {
				setTwelveDataStatus(keyPresent ? "error" : "missing_key");
				setTwelveDataError(latestErrorMsg);
			} else if (!keyPresent) {
				setTwelveDataStatus("missing_key");
				setTwelveDataError("API Key Twelve Data belum tersimpan di localStorage browser Anda (saat ini memakai kunci bawaan). Simpan API Key pribadi agar kuota tidak terbagi.");
			} else {
				setTwelveDataStatus("ok");
				setTwelveDataError(null);
			}
			if (latestErrorMsg && Object.keys(nextMap).length === 0) setError(latestErrorMsg);
			setLastUpdatedAt((/* @__PURE__ */ new Date()).toISOString());
			return true;
		} catch (err) {
			if (err?.name !== "AbortError") {
				const msg = err?.message || "Gagal memuat data pasar Twelve Data.";
				setError(msg);
				setTwelveDataStatus(keyPresent ? "error" : "missing_key");
				setTwelveDataError(msg);
			}
			return false;
		} finally {
			if (!controller.signal.aborted) {
				setIsLoading(false);
				setIsRefreshing(false);
			}
		}
	}, [
		tradingMode,
		isEnabled,
		isOfflineMode
	]);
	(0, import_react.useEffect)(() => {
		if (!isEnabled) return;
		loadData(false);
		return () => {
			if (abortRef.current) abortRef.current.abort();
		};
	}, [loadData, isEnabled]);
	(0, import_react.useEffect)(() => {
		if (!isEnabled || isOfflineMode || tradingMode !== "SCALP") return;
		const intervalId = window.setInterval(() => {
			if (isMarketOpenForPair(XAU_PAIR.label).isOpen && !isNewsCycleOfflineMode()) loadData(false);
		}, 9e4);
		return () => window.clearInterval(intervalId);
	}, [
		isEnabled,
		isOfflineMode,
		tradingMode,
		loadData
	]);
	const refresh = (0, import_react.useCallback)(async (force = true) => {
		return await loadData(force, false);
	}, [loadData]);
	const updateApiKeyAndReload = (0, import_react.useCallback)(async (newKey) => {
		saveStoredTwelveDataApiKey(newKey);
		const present = hasStoredTwelveDataKeyInLocalStorage();
		setHasStoredApiKey(present);
		for (const tf of ALL_CONFLUENCE_INTERVALS) memoryCandleCache.delete(getCacheKey(TWELVE_DATA_SYMBOL, tf));
		await loadData(true, true);
	}, [loadData]);
	const loadSampleOrCachedCandles = (0, import_react.useCallback)(() => {
		const nextMap = {};
		let loadedCachedCount = 0;
		for (const tf of ALL_CONFLUENCE_INTERVALS) {
			const existingCached = hydrateMemoryCacheFromLocal(TWELVE_DATA_SYMBOL, tf);
			if (existingCached && existingCached.candles.length > 0) {
				nextMap[tf] = existingCached.candles;
				loadedCachedCount++;
				continue;
			}
			const tfMeta = getTfMeta(tf);
			const cached = loadCachedCandles(XAU_PAIR.symbol, tfMeta.value, XAU_PAIR.label);
			if (cached && cached.length > 0) {
				const cleaned = applyPairFiltersAndMarketHours(toConfluenceCandles(cached));
				if (cleaned.length > 0) {
					nextMap[tf] = cleaned;
					loadedCachedCount++;
					memoryCandleCache.set(getCacheKey(TWELVE_DATA_SYMBOL, tf), {
						candles: cleaned,
						fetchedAt: Date.now(),
						source: "cached"
					});
				}
			}
		}
		if (loadedCachedCount > 0) {
			setCandlesByTf((prev) => ({
				...prev,
				...nextMap
			}));
			const target = MODE_TIMEFRAMES[tradingMode];
			const refCandles = nextMap[target[target.length - 1]] || nextMap["1h"];
			if (refCandles && refCandles.length > 0) setLivePrice(refCandles[refCandles.length - 1].close);
			setCandleSource("cached");
			setError(null);
			setCooldownNotice(null);
			setLastUpdatedAt((/* @__PURE__ */ new Date()).toISOString());
		} else loadData(true, true);
	}, [tradingMode, loadData]);
	return {
		candlesByTf,
		macroBias,
		macroBiasSource,
		macroAnalyzedAt,
		rawMacroContext,
		livePrice,
		isLoading,
		isRefreshing,
		error,
		cooldownNotice,
		lastUpdatedAt,
		hasStoredApiKey,
		twelveDataStatus,
		twelveDataError,
		candleSource,
		isMarketOpen: currentMarketStatus.isOpen,
		marketStatusText: currentMarketStatus.statusText,
		isOfflineMode,
		refresh,
		updateApiKeyAndReload,
		loadSampleOrCachedCandles
	};
}
export { useCycleConfluenceData as n, getRawStoredTwelveDataKey as t };
