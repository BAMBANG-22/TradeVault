import { n as CapacitorHttp } from "./dist-ChHZ0Ezz.js";
import { $ as getAppBuildIdentity, bn as loadLocalCachedFundamentalGoldSnapshotSync, wn as loadOfflineActualsArchive, xn as loadLocalCachedMacroSnapshotSync, yn as loadLocalCachedCmeFedWatchSync } from "./index-CYVE3QuW.js";
import { i as buildBackendAuthHeaders, l as isNativeAndroidOrIos, o as getApiEndpointCandidates, s as getBackendSourceInfo, u as isNewsCycleOfflineMode } from "./jsx-runtime-CHQ_9HGC.js";
import { i as loadCachedPolymarketMacroSnapshot, t as fetchPolymarketMacroSentiment } from "./polymarketMacroSentiment-Diu8kNcs.js";
import { t as TradeVaultVelaProvider } from "./velaTradeVaultProvider-B-nT4Aby.js";
// src/utils/apkDiagnostics.ts
/**
* @license
* SPDX-License-Identifier: Apache-2.0
*
* Comprehensive Android APK & Web Runtime Self-Diagnostic Probe.
* Verifies build identity, WebView/SW cache purge status, Supabase Edge AI keys & proxy allowlist,
* live real-time feeds (Vela/TwelveData, Polymarket), offline caches, and 3-feature Macro/Fundamental/Cycle sync.
*/
function readNativeAndroidAppInfo() {
	if (typeof window !== "undefined" && typeof window.TradeVaultSystemBars?.getNativeAppInfo === "function") try {
		const raw = window.TradeVaultSystemBars.getNativeAppInfo();
		const parsed = JSON.parse(raw);
		return {
			available: true,
			versionCode: Number(parsed?.versionCode) || 0,
			versionName: String(parsed?.versionName || "unknown"),
			lastUpdateTime: Number(parsed?.lastUpdateTime) || 0,
			webViewCacheClearedOnBoot: Boolean(parsed?.webViewCacheClearedOnBoot)
		};
	} catch {}
	return {
		available: false,
		versionCode: 0,
		versionName: "web",
		lastUpdateTime: 0,
		webViewCacheClearedOnBoot: false
	};
}
function countLocalCandleCacheBuckets() {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return 0;
	let count = 0;
	try {
		for (let i = 0; i < window.localStorage.length; i++) {
			const k = window.localStorage.key(i);
			if (k && k.startsWith("tradevault_candle_cache_v5_")) count += 1;
		}
	} catch {}
	return count;
}
function inspectMacroSyncConsistency() {
	const macro = loadLocalCachedMacroSnapshotSync();
	const fundamental = loadLocalCachedFundamentalGoldSnapshotSync();
	const fedWatch = loadLocalCachedCmeFedWatchSync();
	const poly = loadCachedPolymarketMacroSnapshot();
	const offlineActualsCount = loadOfflineActualsArchive().length;
	const localCandleBuckets = countLocalCandleCacheBuckets();
	const macroBias = macro?.dominantBias || "NONE";
	const fundamentalBias = fundamental?.overallBias || "NONE";
	const mappedFundamental = fundamentalBias === "BULLISH" ? "BUY" : fundamentalBias === "BEARISH" ? "SELL" : fundamentalBias === "NEUTRAL" ? "MIXED" : "NONE";
	let status = "empty";
	let noteId = "Belum ada snapshot Trade News atau Fundamental Gold di cache perangkat.";
	let noteEn = "No Trade News or Fundamental Gold snapshots stored on device yet.";
	if (macro && fundamental) {
		const macroMs = macro.analyzedAt ? Date.parse(macro.analyzedAt) : 0;
		const fundMs = fundamental.analyzedAt ? Date.parse(fundamental.analyzedAt) : 0;
		const gapMinutes = Number.isFinite(macroMs) && Number.isFinite(fundMs) ? Math.round(Math.abs(macroMs - fundMs) / 6e4) : 0;
		if ((macroBias === "BUY" && mappedFundamental === "SELL" || macroBias === "SELL" && mappedFundamental === "BUY") && gapMinutes > 90) {
			status = "drift";
			noteId = `Arah Trade News (${macroBias}) dan Fundamental Gold (${fundamentalBias}) terpaut ${gapMinutes} menit — refresh salah satu modul untuk sinkronisasi.`;
			noteEn = `Trade News (${macroBias}) and Fundamental Gold (${fundamentalBias}) differ by ${gapMinutes}m — refresh to resync.`;
		} else {
			status = "aligned";
			noteId = `Trade News (${macroBias}), Fundamental Gold (${fundamentalBias}), dan Cycle Confluence tersinkronisasi (${gapMinutes}m selisih).`;
			noteEn = `Trade News (${macroBias}), Fundamental Gold (${fundamentalBias}), and Cycle Confluence are synced (${gapMinutes}m delta).`;
		}
	} else if (macro || fundamental) {
		status = "partial";
		noteId = macro ? `Trade News aktif (${macroBias}); Fundamental Gold akan otomatis tersinkron saat dibuka.` : `Fundamental Gold aktif (${fundamentalBias}); Cycle Confluence telah memakai bias ini.`;
		noteEn = macro ? `Trade News active (${macroBias}); Fundamental Gold will auto-sync when opened.` : `Fundamental Gold active (${fundamentalBias}); Cycle Confluence already uses this bias.`;
	}
	return {
		status,
		macroBias,
		macroAnalyzedAt: macro?.analyzedAt || null,
		macroSourceMode: macro?.sourceMode || null,
		fundamentalBias,
		fundamentalAnalyzedAt: fundamental?.analyzedAt || null,
		fundamentalSourceMode: fundamental?.sourceMode || null,
		fedWatchDominant: fedWatch?.isAvailable ? fedWatch.dominantOutcome : null,
		fedWatchUpdatedAt: fedWatch?.updatedAt || null,
		offlineActualsCount,
		localCandleBuckets,
		polymarketCachedCount: poly?.events?.length || 0,
		polymarketFetchedAt: poly?.fetchedAt || null,
		noteId,
		noteEn
	};
}
async function probeBackendHealth(offlineMode) {
	const info = getBackendSourceInfo();
	const targetUrl = getApiEndpointCandidates("/api/health")[0] || "/api/health";
	if (offlineMode) return {
		status: "offline_skipped",
		url: targetUrl,
		source: info.source,
		httpStatus: 0,
		scannerGeminiConfigured: false,
		newsGeminiConfigured: false,
		apiKeysStrictlySeparated: false,
		latencyMs: 0,
		note: "Mode Offline aktif (probe server dilewati)"
	};
	const start = Date.now();
	const authHeaders = buildBackendAuthHeaders(targetUrl);
	try {
		let status = 0;
		let json = null;
		if (isNativeAndroidOrIos() && /^https?:\/\//i.test(targetUrl)) {
			const response = await CapacitorHttp.get({
				url: targetUrl,
				connectTimeout: 7500,
				readTimeout: 7500,
				headers: {
					Accept: "application/json",
					"Cache-Control": "no-cache, no-store, must-revalidate",
					...authHeaders
				}
			});
			status = response.status;
			json = typeof response.data === "string" ? JSON.parse(response.data) : response.data;
		} else {
			const controller = new AbortController();
			const timer = setTimeout(() => controller.abort(), 7500);
			const res = await fetch(targetUrl, {
				method: "GET",
				cache: "no-store",
				headers: {
					Accept: "application/json",
					...authHeaders
				},
				signal: controller.signal
			});
			clearTimeout(timer);
			status = res.status;
			if (res.ok) json = await res.json();
		}
		const latencyMs = Date.now() - start;
		if (status >= 200 && status < 300 && json?.ok) {
			const scannerOk = Boolean(json.scannerGeminiConfigured ?? json.geminiConfigured);
			const newsOk = Boolean(json.newsGeminiConfigured ?? json.geminiConfigured);
			const groqOk = Boolean(json.groqConfigured);
			const openRouterOk = Boolean(json.openRouterConfigured);
			const agentDeskOk = Boolean(json.agentDeskReady ?? (scannerOk || newsOk || groqOk || openRouterOk));
			const proxyCaps = json.proxyCapabilities && typeof json.proxyCapabilities === "object" ? {
				polymarket: Boolean(json.proxyCapabilities.polymarket),
				cftc: Boolean(json.proxyCapabilities.cftc),
				twelvedata: Boolean(json.proxyCapabilities.twelvedata),
				binance: Boolean(json.proxyCapabilities.binance)
			} : void 0;
			const needsEdgeRedeploy = !proxyCaps || !proxyCaps.polymarket || !proxyCaps.binance;
			return {
				status: scannerOk && newsOk && !needsEdgeRedeploy ? "ok" : "degraded",
				url: targetUrl,
				source: info.source,
				httpStatus: status,
				service: String(json.service || "backend"),
				scannerGeminiConfigured: scannerOk,
				newsGeminiConfigured: newsOk,
				groqConfigured: groqOk,
				openRouterConfigured: openRouterOk,
				agentDeskReady: agentDeskOk,
				apiKeysStrictlySeparated: Boolean(json.apiKeysStrictlySeparated),
				proxyCapabilities: proxyCaps,
				latencyMs,
				note: needsEdgeRedeploy ? "Edge Function aktif, namun perlu redeploy terbaru untuk proxy Polymarket/Binance" : !scannerOk || !newsOk ? "Server aktif, tetapi salah satu Gemini API Key secret belum terpasang" : "Backend AI & Proxy siap penuh"
			};
		}
		return {
			status: "error",
			url: targetUrl,
			source: info.source,
			httpStatus: status,
			scannerGeminiConfigured: false,
			newsGeminiConfigured: false,
			apiKeysStrictlySeparated: false,
			latencyMs,
			note: `HTTP ${status || "ERR"} dari ${targetUrl}`
		};
	} catch (err) {
		return {
			status: "error",
			url: targetUrl,
			source: info.source,
			httpStatus: 0,
			scannerGeminiConfigured: false,
			newsGeminiConfigured: false,
			apiKeysStrictlySeparated: false,
			latencyMs: Date.now() - start,
			note: err?.message || "Gagal menghubungi backend"
		};
	}
}
async function probeVelaChartFeed(offlineMode) {
	const start = Date.now();
	let lastSource = "unavailable";
	let lastNote = "";
	try {
		const bars = await new TradeVaultVelaProvider({
			preferredFeed: "twelvedata",
			onStatus: (st) => {
				lastSource = st.source;
				if (st.note) lastNote = st.note;
			}
		}).getBars("XAUUSD", "60", { limit: 50 });
		const latencyMs = Date.now() - start;
		if (bars.length > 0) return {
			status: lastSource === "cache" ? "cache" : "ok",
			source: lastSource,
			count: bars.length,
			latencyMs,
			note: lastNote || `${bars.length} candle XAUUSD H1 (${lastSource})`
		};
		return {
			status: offlineMode ? "offline_skipped" : "error",
			source: lastSource,
			count: 0,
			latencyMs,
			note: lastNote || "Candle XAUUSD belum tersedia"
		};
	} catch (err) {
		return {
			status: "error",
			source: lastSource,
			count: 0,
			latencyMs: Date.now() - start,
			note: err?.message || "Vela feed error"
		};
	}
}
async function probePolymarketFeed(offlineMode) {
	const start = Date.now();
	try {
		const snap = await fetchPolymarketMacroSentiment({ forceRefresh: false });
		const latencyMs = Date.now() - start;
		if (snap.events.length > 0) return {
			status: snap.source === "CACHE_OFFLINE" ? "cache" : "ok",
			source: snap.source,
			count: snap.events.length,
			latencyMs,
			note: `${snap.events.length} event aktif (${snap.source})`
		};
		return {
			status: offlineMode ? "offline_skipped" : "error",
			source: snap.source,
			count: 0,
			latencyMs,
			note: snap.errorDetailId || "Polymarket tidak dapat dijangkau"
		};
	} catch (err) {
		return {
			status: "error",
			source: "UNAVAILABLE",
			count: 0,
			latencyMs: Date.now() - start,
			note: err?.message || "Polymarket probe error"
		};
	}
}
async function runFullApkSystemProbe() {
	const build = getAppBuildIdentity();
	const nativeApp = readNativeAndroidAppInfo();
	const isOfflineMode = isNewsCycleOfflineMode();
	const navigatorOnline = typeof navigator !== "undefined" ? navigator.onLine !== false : true;
	const swPurgedChangeCode = (() => {
		if (typeof window === "undefined") return null;
		try {
			return window.localStorage.getItem("vlo_sw_purged_change_code_v2");
		} catch {
			return null;
		}
	})();
	const [backend, velaChartFeed, polymarketFeed] = await Promise.all([
		probeBackendHealth(isOfflineMode || !navigatorOnline),
		probeVelaChartFeed(isOfflineMode || !navigatorOnline),
		probePolymarketFeed(isOfflineMode || !navigatorOnline)
	]);
	const macroSync = inspectMacroSyncConsistency();
	return {
		probedAtIso: (/* @__PURE__ */ new Date()).toISOString(),
		build,
		nativeApp,
		swPurgedChangeCode,
		cachePurgeMatchesBuild: swPurgedChangeCode === build.changeCode,
		isOfflineMode,
		navigatorOnline,
		backend,
		velaChartFeed,
		polymarketFeed,
		macroSync
	};
}
export { runFullApkSystemProbe as n, inspectMacroSyncConsistency as t };
