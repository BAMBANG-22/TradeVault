import { o as __toESM } from "./rolldown-runtime-DpEnGzO4.js";
import { Mt as computeTradeNetProfit, St as calculatePerformance, Z as getTradeLifecycleStatus, d as nativeAwarePostJson, et as resolveTradeLifecycle, o as getApiEndpointCandidates, on as createLucideIcon, sn as require_react, t as require_jsx_runtime, tt as stripLifecycleMetaFromExecutionNotes, u as isNewsCycleOfflineMode } from "./jsx-runtime-CHQ_9HGC.js";
import { Cr as Sparkles, Jn as useTheme, Or as Send, Rr as Image$1, Sr as Sun, ai as CheckCheck, bn as loadLocalCachedFundamentalGoldSnapshotSync, bt as resolveTradeBehavior, cn as isFedSpeechEvent, ei as ChevronUp, fn as isPrimaryHighImpactEvent, ii as Check, jr as RotateCcw, mr as WifiOff, nt as recordAppDiagnosticEvent, oi as Camera, pn as isRelevantUsdMacroEvent, pr as X, qn as useLanguage, ri as ChevronDown, wn as loadOfflineActualsArchive, xn as loadLocalCachedMacroSnapshotSync, yn as loadLocalCachedCmeFedWatchSync, yr as Trash2 } from "./index-CYVE3QuW.js";
import { _ as loadStoredManualAmdOverride, g as getSessionWIB, h as getSessionLabelId, l as calculateAstronacciCycle, v as loadStoredSessionHoursWib, y as loadStoredTradingConfluenceMode } from "./confluenceEngine-CcSzLoW_.js";
import { g as computeMonthlySeasonalityStats } from "./macroFeedFetcher--FzNfw-T.js";
import { i as loadCachedPolymarketMacroSnapshot, t as fetchPolymarketMacroSentiment } from "./polymarketMacroSentiment-Diu8kNcs.js";
import { t as SMC_OFFLINE_SIGNALS_STORAGE_KEY } from "./xauSmartHeatmap-Ccr6u04q.js";
import { t as inspectMacroSyncConsistency } from "./apkDiagnostics-BW9GTKuF.js";
import { n as getCachedLatestXauUsdQuoteSync, t as TradeVaultVelaProvider } from "./velaTradeVaultProvider-B-nT4Aby.js";
import { n as executeClientSideFundamentalGoldAnalysis, r as executeClientSideMacroAnalysis } from "./clientSideMacroAnalyzer-DVm57fYQ.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Brain = createLucideIcon("brain", [
	["path", {
		d: "M12 18V5",
		key: "adv99a"
	}],
	["path", {
		d: "M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4",
		key: "1e3is1"
	}],
	["path", {
		d: "M17.598 6.5A3 3 0 1 0 12 5a3 3 0 1 0-5.598 1.5",
		key: "1gqd8o"
	}],
	["path", {
		d: "M17.997 5.125a4 4 0 0 1 2.526 5.77",
		key: "iwvgf7"
	}],
	["path", {
		d: "M18 18a4 4 0 0 0 2-7.464",
		key: "efp6ie"
	}],
	["path", {
		d: "M19.967 17.483A4 4 0 1 1 12 18a4 4 0 1 1-7.967-.517",
		key: "1gq6am"
	}],
	["path", {
		d: "M6 18a4 4 0 0 1-2-7.464",
		key: "k1g0md"
	}],
	["path", {
		d: "M6.003 5.125a4 4 0 0 0-2.526 5.77",
		key: "q97ue3"
	}]
]);
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var Palette = createLucideIcon("palette", [
	["path", {
		d: "M12 22a1 1 0 0 1 0-20 10 9 0 0 1 10 9 5 5 0 0 1-5 5h-2.25a1.75 1.75 0 0 0-1.4 2.8l.3.4a1.75 1.75 0 0 1-1.4 2.8z",
		key: "e79jfc"
	}],
	["circle", {
		cx: "13.5",
		cy: "6.5",
		r: ".5",
		fill: "currentColor",
		key: "1okk4w"
	}],
	["circle", {
		cx: "17.5",
		cy: "10.5",
		r: ".5",
		fill: "currentColor",
		key: "f64h9f"
	}],
	["circle", {
		cx: "6.5",
		cy: "12.5",
		r: ".5",
		fill: "currentColor",
		key: "qy21gx"
	}],
	["circle", {
		cx: "8.5",
		cy: "7.5",
		r: ".5",
		fill: "currentColor",
		key: "fotxhn"
	}]
]);
// src/utils/agentDeskContext.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
/**
* @license
* SPDX-License-Identifier: Apache-2.0
*
* Client-side Context Collector, APK-Safe Transport, and Deterministic Offline Assistant
* for TradeVault's Multi-Agent Office ("Tanya AI" / AI Desk).
*
* Quietly absorbs ALL offline journal records + online/cached market intelligence
* without cluttering the UI with raw JSON tables, and provides an instant offline
* fallback engine whenever Offline Mode or no-internet is active.
*/
var AGENT_CHAT_THEME_STORAGE_KEY = "tradevault_chat_theme_v1";
var AGENT_CHAT_THEME_PRESETS = [
	{
		id: "vlo-light",
		label: "VLO Light",
		bgColor: "#F5F6F8",
		userBubbleColor: "#0F172A",
		agentBubbleColor: "#FFFFFF"
	},
	{
		id: "vlo-dark",
		label: "VLO Dark",
		bgColor: "#0B0E13",
		userBubbleColor: "#F2F4F7",
		agentBubbleColor: "#161B24"
	},
	{
		id: "wa-dark",
		label: "WA Dark",
		bgColor: "#0B141A",
		userBubbleColor: "#005C4B",
		agentBubbleColor: "#202C33"
	},
	{
		id: "wa-light",
		label: "WA Classic",
		bgColor: "#EFEAE2",
		userBubbleColor: "#D9FDD3",
		agentBubbleColor: "#FFFFFF"
	},
	{
		id: "ig-dm",
		label: "IG DM",
		bgColor: "#0A0A0A",
		userBubbleColor: "#3797F0",
		agentBubbleColor: "#262626"
	},
	{
		id: "ig-violet",
		label: "IG Violet",
		bgColor: "#0D0C14",
		userBubbleColor: "#7C3AED",
		agentBubbleColor: "#1E1B2E"
	}
];
function getDefaultAgentChatTheme(isDarkTheme) {
	const preset = isDarkTheme ? AGENT_CHAT_THEME_PRESETS[1] : AGENT_CHAT_THEME_PRESETS[0];
	return {
		agentName: "VLO Head Desk",
		agentSubtitle: "Tim Riset & Jurnal",
		avatarDataUrl: null,
		persona: "casual",
		bgColor: preset.bgColor,
		wallpaperDataUrl: null,
		wallpaperDim: 35,
		userBubbleColor: preset.userBubbleColor,
		agentBubbleColor: preset.agentBubbleColor,
		showDivisionTrace: false
	};
}
function isValidHexColor(val) {
	return typeof val === "string" && /^#[0-9a-fA-F]{6}$/.test(val.trim());
}
function loadAgentChatTheme(isDarkTheme) {
	const fallback = getDefaultAgentChatTheme(isDarkTheme);
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return fallback;
	try {
		const raw = window.localStorage.getItem(AGENT_CHAT_THEME_STORAGE_KEY);
		if (!raw) return fallback;
		const parsed = JSON.parse(raw);
		if (!parsed || typeof parsed !== "object") return fallback;
		const persona = parsed.persona === "concise" || parsed.persona === "mentor" ? parsed.persona : "casual";
		const rawStoredName = typeof parsed.agentName === "string" && parsed.agentName.trim() ? parsed.agentName.trim().replace(/\s+(?:ya+h?|yakk?|de+h+|do+ng+|ni+h+|si+h+|la+h+|a+ja+)$/i, "").trim().slice(0, 40) : "";
		const healedConfig = {
			agentName: rawStoredName || fallback.agentName,
			agentSubtitle: typeof parsed.agentSubtitle === "string" && parsed.agentSubtitle.trim() ? parsed.agentSubtitle.trim().slice(0, 50) : fallback.agentSubtitle,
			avatarDataUrl: typeof parsed.avatarDataUrl === "string" && parsed.avatarDataUrl.startsWith("data:image/") ? parsed.avatarDataUrl : null,
			persona,
			bgColor: isValidHexColor(parsed.bgColor) ? parsed.bgColor.trim() : fallback.bgColor,
			wallpaperDataUrl: typeof parsed.wallpaperDataUrl === "string" && parsed.wallpaperDataUrl.startsWith("data:image/") ? parsed.wallpaperDataUrl : null,
			wallpaperDim: typeof parsed.wallpaperDim === "number" && Number.isFinite(parsed.wallpaperDim) ? Math.max(0, Math.min(85, Math.round(parsed.wallpaperDim))) : fallback.wallpaperDim,
			userBubbleColor: isValidHexColor(parsed.userBubbleColor) ? parsed.userBubbleColor.trim() : fallback.userBubbleColor,
			agentBubbleColor: isValidHexColor(parsed.agentBubbleColor) ? parsed.agentBubbleColor.trim() : fallback.agentBubbleColor,
			showDivisionTrace: Boolean(parsed.showDivisionTrace)
		};
		if (typeof parsed.agentName === "string" && rawStoredName && parsed.agentName.trim() !== rawStoredName) try {
			window.localStorage.setItem(AGENT_CHAT_THEME_STORAGE_KEY, JSON.stringify(healedConfig));
		} catch {}
		return healedConfig;
	} catch {
		return fallback;
	}
}
function saveAgentChatTheme(config) {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return false;
	try {
		window.localStorage.setItem(AGENT_CHAT_THEME_STORAGE_KEY, JSON.stringify(config));
		return true;
	} catch {
		return false;
	}
}
function resetAgentChatTheme(isDarkTheme) {
	const defaults = getDefaultAgentChatTheme(isDarkTheme);
	if (typeof window !== "undefined" && typeof window.localStorage !== "undefined") try {
		window.localStorage.removeItem(AGENT_CHAT_THEME_STORAGE_KEY);
	} catch {}
	return defaults;
}
/**
* WCAG relative luminance contrast helper: returns crisp dark or light foreground colors
* for any user-selected bubble or canvas hex color.
*/
function getContrastPalette(hex) {
	const clean = /^#[0-9a-fA-F]{6}$/.test(hex) ? hex.slice(1) : "0F172A";
	const r = parseInt(clean.slice(0, 2), 16) / 255;
	const g = parseInt(clean.slice(2, 4), 16) / 255;
	const b = parseInt(clean.slice(4, 6), 16) / 255;
	const lin = (c) => c <= .03928 ? c / 12.92 : Math.pow((c + .055) / 1.055, 2.4);
	return .2126 * lin(r) + .7152 * lin(g) + .0722 * lin(b) > .42 ? {
		text: "#0F172A",
		muted: "rgba(15, 23, 42, 0.62)",
		isLightSurface: true
	} : {
		text: "#F8FAFC",
		muted: "rgba(248, 250, 252, 0.68)",
		isLightSurface: false
	};
}
/**
* Compress uploaded image file to a lightweight JPEG data URL via Canvas
* so avatars & wallpapers stay fast and safe inside localStorage on mobile APK.
*/
function compressImageFileToDataUrl(file, options) {
	return new Promise((resolve, reject) => {
		if (!file || !file.type.startsWith("image/")) {
			reject(/* @__PURE__ */ new Error("File harus berupa gambar (JPG, PNG, atau WEBP)."));
			return;
		}
		const reader = new FileReader();
		reader.onerror = () => reject(/* @__PURE__ */ new Error("Gagal membaca file gambar."));
		reader.onload = () => {
			const img = new Image();
			img.onerror = () => reject(/* @__PURE__ */ new Error("Format gambar tidak valid."));
			img.onload = () => {
				try {
					const canvas = document.createElement("canvas");
					const ctx = canvas.getContext("2d");
					if (!ctx) {
						reject(/* @__PURE__ */ new Error("Canvas tidak tersedia."));
						return;
					}
					if (options.squareCrop) {
						const side = Math.min(img.width, img.height);
						const sx = Math.floor((img.width - side) / 2);
						const sy = Math.floor((img.height - side) / 2);
						const target = Math.min(options.maxDim, side);
						canvas.width = target;
						canvas.height = target;
						ctx.drawImage(img, sx, sy, side, side, 0, 0, target, target);
					} else {
						const scale = Math.min(1, options.maxDim / Math.max(img.width, img.height));
						canvas.width = Math.max(1, Math.round(img.width * scale));
						canvas.height = Math.max(1, Math.round(img.height * scale));
						ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
					}
					const quality = options.quality ?? .78;
					resolve(canvas.toDataURL("image/jpeg", quality));
				} catch (err) {
					reject(err instanceof Error ? err : /* @__PURE__ */ new Error("Gagal memproses gambar."));
				}
			};
			img.src = String(reader.result || "");
		};
		reader.readAsDataURL(file);
	});
}
var AGENT_DESK_CHAT_STORAGE_KEY = "tradevault_agent_desk_chat_v1";
var AGENT_MEMORY_STORAGE_KEY = "tradevault_agent_memory_v1";
var AGENT_SESSION_DAY_KEY = "tradevault_agent_last_session_day_v1";
var AGENT_SESSION_ARCHIVE_KEY = "tradevault_agent_session_archive_v1";
var LAST_XAU_QUOTE_STORAGE_KEY = "tradevault_last_xau_quote_v1";
var MAX_AGENT_MEMORY_ITEMS = 25;
var MAX_SESSION_ARCHIVE_ITEMS = 15;
var XAU_LIVE_TTL_MS = 5e4;
var MACRO_AUTO_SYNC_MAX_AGE_MS = 15e5;
var FUNDAMENTAL_AUTO_SYNC_MAX_AGE_MS = 18e5;
var POLYMARKET_AUTO_SYNC_MAX_AGE_MS = 15e5;
var cachedLiveXauQuote = null;
var inFlightSyncPromise = null;
var inFlightSyncIncludedFeeds = false;
var inFlightSyncForcedPrice = false;
function getTodayLocalDateKey(date = /* @__PURE__ */ new Date()) {
	return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function loadLastSessionDayKey() {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return null;
	try {
		const val = window.localStorage.getItem(AGENT_SESSION_DAY_KEY);
		return val && /^\d{4}-\d{2}-\d{2}$/.test(val.trim()) ? val.trim() : null;
	} catch {
		return null;
	}
}
function saveLastSessionDayKey(dayKey = getTodayLocalDateKey()) {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return;
	try {
		window.localStorage.setItem(AGENT_SESSION_DAY_KEY, dayKey);
	} catch {}
}
function loadAgentMemory() {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return [];
	try {
		const raw = window.localStorage.getItem(AGENT_MEMORY_STORAGE_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed)) return [];
		let mutated = false;
		const cleanedItems = parsed.filter((item) => item && typeof item.text === "string" && item.text.trim().length > 0).slice(0, MAX_AGENT_MEMORY_ITEMS).map((item) => {
			let text = String(item.text).trim().slice(0, 220);
			const healedText = text.replace(/(nama\s+["'])([^"']+?)\s+(?:ya+h?|yakk?|de+h+|do+ng+|ni+h+|si+h+|la+h+|a+ja+)(["'])/i, "$1$2$3");
			if (healedText !== text) {
				text = healedText;
				mutated = true;
			}
			return {
				id: String(item.id || `mem-${Math.random().toString(36).slice(2, 8)}`),
				text,
				category: item.category === "preference" || item.category === "market" || item.category === "journal" ? item.category : "general",
				createdAt: String(item.createdAt || (/* @__PURE__ */ new Date()).toISOString())
			};
		});
		if (mutated) saveAgentMemory(cleanedItems);
		return cleanedItems;
	} catch {
		return [];
	}
}
function saveAgentMemory(items) {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return;
	try {
		window.localStorage.setItem(AGENT_MEMORY_STORAGE_KEY, JSON.stringify(items.slice(0, MAX_AGENT_MEMORY_ITEMS)));
	} catch {}
}
function addAgentMemoryNotes(notes) {
	if (!Array.isArray(notes) || notes.length === 0) return loadAgentMemory();
	const current = loadAgentMemory();
	const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 70);
	let updated = [...current];
	for (const note of notes) {
		const cleanText = typeof note?.text === "string" ? note.text.trim().slice(0, 220) : "";
		if (cleanText.length < 5) continue;
		const category = note.category === "preference" || note.category === "market" || note.category === "journal" ? note.category : "general";
		const incomingKey = norm(cleanText);
		const isNicknameUpdate = category === "preference" && /memanggil asisten dengan nama|user calls assistant/i.test(cleanText);
		updated = updated.filter((existing) => {
			if (isNicknameUpdate && /memanggil asisten dengan nama|user calls assistant/i.test(existing.text)) return false;
			return norm(existing.text) !== incomingKey;
		});
		updated.unshift({
			id: `mem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
			text: cleanText,
			category,
			createdAt: (/* @__PURE__ */ new Date()).toISOString()
		});
	}
	const trimmed = updated.slice(0, MAX_AGENT_MEMORY_ITEMS);
	saveAgentMemory(trimmed);
	return trimmed;
}
function deleteAgentMemoryItem(id) {
	const next = loadAgentMemory().filter((item) => item.id !== id);
	saveAgentMemory(next);
	return next;
}
function clearAgentMemory() {
	if (typeof window !== "undefined" && typeof window.localStorage !== "undefined") try {
		window.localStorage.removeItem(AGENT_MEMORY_STORAGE_KEY);
	} catch {}
	return [];
}
function loadAgentSessionArchive() {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return [];
	try {
		const raw = window.localStorage.getItem(AGENT_SESSION_ARCHIVE_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed.slice(0, MAX_SESSION_ARCHIVE_ITEMS) : [];
	} catch {
		return [];
	}
}
function saveSessionArchiveEntry(summary, messageCount) {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return;
	try {
		const current = loadAgentSessionArchive();
		const next = [{
			id: `sess-${Date.now()}`,
			endedAt: (/* @__PURE__ */ new Date()).toISOString(),
			messageCount,
			summary: summary.trim().slice(0, 280)
		}, ...current].slice(0, MAX_SESSION_ARCHIVE_ITEMS);
		window.localStorage.setItem(AGENT_SESSION_ARCHIVE_KEY, JSON.stringify(next));
	} catch {}
}
function persistLiveXauQuote(quote) {
	cachedLiveXauQuote = quote;
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return;
	try {
		window.localStorage.setItem(LAST_XAU_QUOTE_STORAGE_KEY, JSON.stringify(quote));
	} catch {}
}
function getLatestKnownXauUsdQuote() {
	if (cachedLiveXauQuote) return cachedLiveXauQuote;
	if (typeof window !== "undefined" && typeof window.localStorage !== "undefined") try {
		const raw = window.localStorage.getItem(LAST_XAU_QUOTE_STORAGE_KEY);
		if (raw) {
			const parsed = JSON.parse(raw);
			if (parsed && typeof parsed.price === "number" && Number.isFinite(parsed.price)) {
				cachedLiveXauQuote = parsed;
				return cachedLiveXauQuote;
			}
		}
	} catch {}
	const syncBar = getCachedLatestXauUsdQuoteSync();
	if (syncBar) {
		const changePct15m = syncBar.open > 0 ? Number(((syncBar.price - syncBar.open) / syncBar.open * 100).toFixed(3)) : null;
		return {
			price: syncBar.price,
			open15m: syncBar.open,
			high15m: syncBar.high,
			low15m: syncBar.low,
			changePct15m,
			barTimeIso: new Date(syncBar.barTimeMs).toISOString(),
			fetchedAt: new Date(syncBar.barTimeMs).toISOString(),
			source: "cache"
		};
	}
	return null;
}
async function fetchLiveXauUsdQuote(forceRefresh = false) {
	const isOfflineMode = isNewsCycleOfflineMode();
	const isNavigatorOnline = typeof navigator !== "undefined" ? navigator.onLine !== false : true;
	const existing = getLatestKnownXauUsdQuote();
	if (isOfflineMode || !isNavigatorOnline) return existing;
	if (!forceRefresh && cachedLiveXauQuote && cachedLiveXauQuote.source !== "cache" && Date.now() - new Date(cachedLiveXauQuote.fetchedAt).getTime() < XAU_LIVE_TTL_MS) return cachedLiveXauQuote;
	try {
		let detectedSource = "twelvedata";
		const bars = await new TradeVaultVelaProvider({
			preferredFeed: "twelvedata",
			onStatus: (st) => {
				if (st.source === "twelvedata" || st.source === "binance" || st.source === "cache") detectedSource = st.source;
			}
		}).getBars("XAUUSD", "15", { limit: 12 });
		if (bars.length > 0) {
			const last = bars[bars.length - 1];
			const changePct15m = last.open > 0 ? Number(((last.close - last.open) / last.open * 100).toFixed(3)) : null;
			const quote = {
				price: Number(last.close.toFixed(2)),
				open15m: Number(last.open.toFixed(2)),
				high15m: Number(last.high.toFixed(2)),
				low15m: Number(last.low.toFixed(2)),
				changePct15m,
				barTimeIso: new Date(last.time).toISOString(),
				fetchedAt: (/* @__PURE__ */ new Date()).toISOString(),
				source: detectedSource
			};
			persistLiveXauQuote(quote);
			return quote;
		}
	} catch {}
	return getLatestKnownXauUsdQuote();
}
function isTimestampStale(isoString, maxAgeMs) {
	if (!isoString) return true;
	const ts = new Date(isoString).getTime();
	if (!Number.isFinite(ts) || ts <= 0) return true;
	return Date.now() - ts > maxAgeMs;
}
async function syncAgentDeskLiveContext(options) {
	const isOfflineMode = isNewsCycleOfflineMode();
	const isNavigatorOnline = typeof navigator !== "undefined" ? navigator.onLine !== false : true;
	if (isOfflineMode || !isNavigatorOnline) return;
	if (inFlightSyncPromise) {
		const coversFeeds = !options?.syncMarketFeeds || inFlightSyncIncludedFeeds;
		const coversForcePrice = !options?.forcePrice || inFlightSyncForcedPrice;
		await inFlightSyncPromise;
		if (coversFeeds && coversForcePrice) return;
	}
	const isEn = options?.language === "en";
	const existingQuote = getLatestKnownXauUsdQuote();
	const needXau = Boolean(options?.forcePrice) || !existingQuote || existingQuote.source === "cache" || isTimestampStale(existingQuote.fetchedAt, XAU_LIVE_TTL_MS);
	const macro = loadLocalCachedMacroSnapshotSync();
	const fundamental = loadLocalCachedFundamentalGoldSnapshotSync();
	const polymarket = loadCachedPolymarketMacroSnapshot();
	const todayLocalKey = getTodayLocalDateKey();
	const macroAnalyzedLocalKey = macro?.analyzedAt ? getTodayLocalDateKey(new Date(macro.analyzedAt)) : "";
	const macroCrossedMidnight = Boolean(macro && macroAnalyzedLocalKey && macroAnalyzedLocalKey !== todayLocalKey);
	const needMacro = Boolean(options?.syncMarketFeeds) && (!macro || macroCrossedMidnight || isTimestampStale(macro.analyzedAt, MACRO_AUTO_SYNC_MAX_AGE_MS));
	const needFundamental = Boolean(options?.syncMarketFeeds) && (!fundamental || isTimestampStale(fundamental.analyzedAt, FUNDAMENTAL_AUTO_SYNC_MAX_AGE_MS));
	const needPolymarket = Boolean(options?.syncMarketFeeds) && (!polymarket || !polymarket.events?.length || isTimestampStale(polymarket.fetchedAt, POLYMARKET_AUTO_SYNC_MAX_AGE_MS));
	if (!needXau && !needMacro && !needFundamental && !needPolymarket) return;
	inFlightSyncIncludedFeeds = Boolean(options?.syncMarketFeeds);
	inFlightSyncForcedPrice = Boolean(options?.forcePrice);
	inFlightSyncPromise = (async () => {
		try {
			options?.onStatus?.(isEn ? "syncing live market..." : "menyinkronkan data live...");
			const tasks = [];
			if (needXau) tasks.push(fetchLiveXauUsdQuote(Boolean(options?.forcePrice)));
			if (needMacro) tasks.push(executeClientSideMacroAnalysis(void 0, true));
			if (needFundamental) tasks.push(executeClientSideFundamentalGoldAnalysis({ forceRefresh: false }));
			if (needPolymarket) tasks.push(fetchPolymarketMacroSentiment({ forceRefresh: true }));
			const syncCap = new Promise((resolve) => setTimeout(resolve, 8e3));
			await Promise.race([Promise.allSettled(tasks), syncCap]);
		} finally {
			options?.onStatus?.(null);
			inFlightSyncPromise = null;
			inFlightSyncIncludedFeeds = false;
			inFlightSyncForcedPrice = false;
		}
	})();
	await inFlightSyncPromise;
}
function readLatestSmcSignalCompact() {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return null;
	try {
		const raw = window.localStorage.getItem(SMC_OFFLINE_SIGNALS_STORAGE_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed) || parsed.length === 0) return null;
		const valid = parsed.filter((item) => item && typeof item === "object" && (item.direction === "BUY" || item.direction === "SELL"));
		if (valid.length === 0) return null;
		valid.sort((a, b) => {
			const ta = new Date(a.createdAt || a.timestamp || 0).getTime() || 0;
			return (new Date(b.createdAt || b.timestamp || 0).getTime() || 0) - ta;
		});
		const latest = valid[0];
		return {
			direction: latest.direction,
			status: latest.status || "RECORDED",
			setupLabel: latest.setupLabel || latest.setup || null,
			entryPrice: latest.entryPrice ?? null,
			stopLoss: latest.stopLoss ?? null,
			takeProfit: latest.takeProfit ?? null,
			rrRatio: latest.rrRatio ?? null,
			createdAt: latest.createdAt || latest.timestamp || null
		};
	} catch {
		return null;
	}
}
var INDONESIAN_WEEKDAYS = [
	"Minggu",
	"Senin",
	"Selasa",
	"Rabu",
	"Kamis",
	"Jumat",
	"Sabtu"
];
var ENGLISH_WEEKDAYS = [
	"Sunday",
	"Monday",
	"Tuesday",
	"Wednesday",
	"Thursday",
	"Friday",
	"Saturday"
];
var INDONESIAN_MONTHS = [
	"Januari",
	"Februari",
	"Maret",
	"April",
	"Mei",
	"Juni",
	"Juli",
	"Agustus",
	"September",
	"Oktober",
	"November",
	"Desember"
];
function formatLocalYmd(d) {
	return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}
function getLocalDayNameFromYmd(ymd) {
	const m = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
	if (!m) return "";
	return INDONESIAN_WEEKDAYS[new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])).getDay()] || "";
}
function formatReadableIndonesianDate(ymd) {
	const m = ymd.match(/^(\d{4})-(\d{2})-(\d{2})$/);
	if (!m) return ymd;
	const year = Number(m[1]);
	const monthIdx = Number(m[2]) - 1;
	const day = Number(m[3]);
	return `${INDONESIAN_WEEKDAYS[new Date(year, monthIdx, day).getDay()] || ""}, ${day} ${INDONESIAN_MONTHS[monthIdx] || m[2]} ${year}`;
}
function buildLocalClockSnapshot(nowDate) {
	const tzOffsetMin = -nowDate.getTimezoneOffset();
	const sign = tzOffsetMin >= 0 ? "+" : "-";
	const absMin = Math.abs(tzOffsetMin);
	const hh = String(Math.floor(absMin / 60)).padStart(2, "0");
	const mm = String(absMin % 60).padStart(2, "0");
	const tzLabel = tzOffsetMin === 420 ? "WIB (UTC+07:00)" : tzOffsetMin === 480 ? "WITA (UTC+08:00)" : tzOffsetMin === 540 ? "WIT (UTC+09:00)" : `UTC${sign}${hh}:${mm}`;
	const yesterdayDate = new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate() - 1);
	const todayDateKey = formatLocalYmd(nowDate);
	const yesterdayDateKey = formatLocalYmd(yesterdayDate);
	return {
		localDateKey: todayDateKey,
		localReadableId: formatReadableIndonesianDate(todayDateKey),
		localDayNameId: INDONESIAN_WEEKDAYS[nowDate.getDay()],
		localDayNameEn: ENGLISH_WEEKDAYS[nowDate.getDay()],
		localTimeHHMM: `${String(nowDate.getHours()).padStart(2, "0")}:${String(nowDate.getMinutes()).padStart(2, "0")}`,
		timezone: tzLabel,
		isEarlyMorningLocal: nowDate.getHours() < 6,
		yesterdayDateKey,
		yesterdayReadableId: formatReadableIndonesianDate(yesterdayDateKey),
		yesterdayDayNameId: INDONESIAN_WEEKDAYS[yesterdayDate.getDay()]
	};
}
function classifyMicroTradeCloseType(t, explicitCloseType, entry, sl, tp, exit, netProfit) {
	if (explicitCloseType === "TP") return "HIT_TP";
	if (explicitCloseType === "SL") return "HIT_SL";
	if (explicitCloseType === "Manual") {
		if (netProfit > .005) return "MANUAL_PROFIT";
		if (netProfit < -.005) return "MANUAL_LOSS";
		return "MANUAL_BE";
	}
	if (exit !== null && Number.isFinite(exit) && exit > 0) {
		const isBuy = t.position === "BUY";
		const tpDist = tp !== null && Number.isFinite(tp) ? Math.abs(tp - entry) : 0;
		const slDist = sl !== null && Number.isFinite(sl) ? Math.abs(entry - sl) : 0;
		const tol = Math.max(.05, Math.min(tpDist, slDist) * .06 || .25);
		if (tp !== null && Number.isFinite(tp)) {
			if (isBuy && exit >= tp - tol || !isBuy && exit <= tp + tol) return "HIT_TP";
		}
		if (sl !== null && Number.isFinite(sl)) {
			if (isBuy && exit <= sl + tol || !isBuy && exit >= sl - tol) return "HIT_SL";
		}
		if (tp !== null || sl !== null) {
			if (netProfit > .005) return "MANUAL_PROFIT";
			if (netProfit < -.005) return "MANUAL_LOSS";
			return "MANUAL_BE";
		}
	}
	return "UNKNOWN";
}
function buildMicroTradeRecord(t, settings, toLocalDateKey) {
	const lifecycle = resolveTradeLifecycle(t);
	const behavior = resolveTradeBehavior(t);
	const netProfit = Number(computeTradeNetProfit(t).toFixed(2));
	const grossProfit = Number((Number(t.grossProfit) || 0).toFixed(2));
	const commission = Number((Number(t.commission) || 0).toFixed(2));
	const swap = Number((Number(t.swap) || 0).toFixed(2));
	const riskAmount = Number((Number(t.riskAmount) || 0).toFixed(2));
	const riskPercentage = Number((Number(t.riskPercentage) || 0).toFixed(2));
	const entry = Number(lifecycle.actualEntry ?? t.entryPrice ?? 0);
	const sl = typeof (lifecycle.plannedStopLoss ?? t.stopLoss) === "number" && Number.isFinite(lifecycle.plannedStopLoss ?? t.stopLoss) && Number(lifecycle.plannedStopLoss ?? t.stopLoss) > 0 ? Number(lifecycle.plannedStopLoss ?? t.stopLoss) : null;
	const tp = typeof (lifecycle.plannedTakeProfit ?? t.takeProfit) === "number" && Number.isFinite(lifecycle.plannedTakeProfit ?? t.takeProfit) && Number(lifecycle.plannedTakeProfit ?? t.takeProfit) > 0 ? Number(lifecycle.plannedTakeProfit ?? t.takeProfit) : null;
	const exit = typeof (lifecycle.actualExit ?? t.exitPrice) === "number" && Number.isFinite(lifecycle.actualExit ?? t.exitPrice) && Number(lifecycle.actualExit ?? t.exitPrice) > 0 ? Number(lifecycle.actualExit ?? t.exitPrice) : null;
	const closeType = classifyMicroTradeCloseType(t, lifecycle.closeType, entry, sl, tp, exit, netProfit);
	let plannedRR = null;
	if (entry > 0 && sl !== null && tp !== null) {
		const slDist = Math.abs(entry - sl);
		const tpDist = Math.abs(tp - entry);
		if (slDist > 0) plannedRR = Number((tpDist / slDist).toFixed(2));
	}
	let realizedR = null;
	if (typeof t.rMultiple === "number" && Number.isFinite(t.rMultiple)) realizedR = Number(t.rMultiple.toFixed(2));
	else if (riskAmount > 0) realizedR = Number((netProfit / riskAmount).toFixed(2));
	let tpCompletionPct = null;
	if (entry > 0 && tp !== null && exit !== null) {
		const tpVec = tp - entry;
		if (Math.abs(tpVec) > 0) {
			const progress = (exit - entry) / tpVec * 100;
			if (Number.isFinite(progress)) tpCompletionPct = Number(Math.max(-300, Math.min(300, progress)).toFixed(0));
		}
	}
	const microAuditFlags = [];
	if (sl === null) microAuditFlags.push("NO_SL");
	if (plannedRR !== null && plannedRR < 1) microAuditFlags.push(`INVERTED_RR(1:${plannedRR})`);
	if (closeType === "MANUAL_PROFIT" && tpCompletionPct !== null && tpCompletionPct > 0 && tpCompletionPct < 75) microAuditFlags.push(`EARLY_MANUAL_PROFIT(${tpCompletionPct}%_of_TP)`);
	if (closeType === "MANUAL_LOSS") microAuditFlags.push("MANUAL_CUT_LOSS");
	if (riskPercentage > (settings.maxTradeRiskPercent ?? 2)) microAuditFlags.push(`OVER_RISK(${riskPercentage}%>max_${settings.maxTradeRiskPercent ?? 2}%)`);
	if (behavior.ruleCompliant === false) microAuditFlags.push("RULE_VIOLATED");
	if (behavior.checklistPassed === false) microAuditFlags.push("CHECKLIST_SKIPPED");
	if (grossProfit > 0 && Math.abs(commission) + Math.abs(swap) > grossProfit * .25) microAuditFlags.push("HIGH_FEE_DRAG");
	if (Array.isArray(lifecycle.activityLog)) {
		if (lifecycle.activityLog.some((ev) => ev.type === "SL_CHANGED")) microAuditFlags.push("SL_MODIFIED");
		if (lifecycle.activityLog.some((ev) => ev.type === "TP_CHANGED")) microAuditFlags.push("TP_MODIFIED");
	}
	const dateKey = toLocalDateKey(t.dateTime);
	const dtObj = t.dateTime ? new Date(t.dateTime) : null;
	const timeStr = dtObj && !Number.isNaN(dtObj.getTime()) ? `${String(dtObj.getHours()).padStart(2, "0")}:${String(dtObj.getMinutes()).padStart(2, "0")}` : "";
	const cleanExecNotes = stripLifecycleMetaFromExecutionNotes(t.executionNotes);
	return {
		date: dateKey,
		dayName: getLocalDayNameFromYmd(dateKey),
		time: timeStr,
		exitTime: lifecycle.exitTime || null,
		instrument: t.instrument,
		position: t.position,
		orderType: lifecycle.orderType || "Market",
		session: t.session || "Other",
		strategy: (t.strategy || "Unspecified").trim() || "Unspecified",
		lotSize: Number(lifecycle.actualLot ?? t.lotSize ?? 0),
		entryPrice: entry,
		stopLoss: sl,
		takeProfit: tp,
		exitPrice: exit,
		closeType,
		plannedRR,
		realizedR,
		tpCompletionPct,
		riskPercentage,
		riskAmount,
		grossProfit,
		commission,
		swap,
		netProfit,
		outcome: t.outcome,
		disciplineRating: typeof t.disciplineRating === "number" ? t.disciplineRating : null,
		checklistPassed: typeof behavior.checklistPassed === "boolean" ? behavior.checklistPassed : null,
		ruleCompliant: typeof behavior.ruleCompliant === "boolean" ? behavior.ruleCompliant : null,
		emotionTag: behavior.emotionTag || null,
		mistakeTags: behavior.mistakeTags.slice(0, 4),
		microAuditFlags,
		entryReason: t.entryReason ? t.entryReason.trim().slice(0, 140) : null,
		notes: t.notes ? t.notes.trim().slice(0, 140) : null,
		postTradeEvaluation: t.postTradeEvaluation ? t.postTradeEvaluation.trim().slice(0, 160) : null,
		executionNotes: cleanExecNotes ? cleanExecNotes.slice(0, 120) : null
	};
}
var MONTH_NAME_TO_INDEX = {
	jan: 0,
	januari: 0,
	january: 0,
	feb: 1,
	februari: 1,
	february: 1,
	mar: 2,
	maret: 2,
	march: 2,
	apr: 3,
	april: 3,
	mei: 4,
	may: 4,
	jun: 5,
	juni: 5,
	june: 5,
	jul: 6,
	juli: 6,
	july: 6,
	agu: 7,
	agt: 7,
	agustus: 7,
	aug: 7,
	august: 7,
	sep: 8,
	sept: 8,
	september: 8,
	okt: 9,
	oktober: 9,
	oct: 9,
	october: 9,
	nov: 10,
	november: 10,
	des: 11,
	desember: 11,
	dec: 11,
	december: 11
};
var WEEKDAY_WORD_TO_NUM = {
	minggu: 0,
	sunday: 0,
	senin: 1,
	monday: 1,
	selasa: 2,
	tuesday: 2,
	rabu: 3,
	wednesday: 3,
	kamis: 4,
	thursday: 4,
	jumat: 5,
	"jum'at": 5,
	friday: 5,
	sabtu: 6,
	saturday: 6
};
function parseDateRangeFromText(text, nowDate) {
	if (!text || !text.trim()) return null;
	const q = text.toLowerCase();
	const y = nowDate.getFullYear();
	const mo = nowDate.getMonth();
	const da = nowDate.getDate();
	const isoMatch = q.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);
	if (isoMatch) {
		const key = `${isoMatch[1]}-${isoMatch[2].padStart(2, "0")}-${isoMatch[3].padStart(2, "0")}`;
		return {
			label: formatReadableIndonesianDate(key),
			startDate: key,
			endDate: key
		};
	}
	const dayMonthMatch = q.match(/\b(\d{1,2})\s+(jan(?:uari|uary)?|feb(?:ruari|ruary)?|mar(?:et|ch)?|apr(?:il)?|mei|may|jun(?:i|e)?|jul(?:i|y)?|agu(?:stus)?|agt|aug(?:ust)?|sep(?:t|tember)?|okt(?:ober)?|oct(?:ober)?|nov(?:ember)?|des(?:ember)?|dec(?:ember)?)(?:\s+(20\d{2}))?\b/i);
	if (dayMonthMatch) {
		const dayNum = Number(dayMonthMatch[1]);
		const mIdx = MONTH_NAME_TO_INDEX[dayMonthMatch[2].toLowerCase()];
		if (dayNum >= 1 && dayNum <= 31 && typeof mIdx === "number") {
			let targetYear = dayMonthMatch[3] ? Number(dayMonthMatch[3]) : y;
			if (!dayMonthMatch[3] && mIdx > mo + 1) targetYear = y - 1;
			const key = `${targetYear}-${String(mIdx + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
			return {
				label: formatReadableIndonesianDate(key),
				startDate: key,
				endDate: key
			};
		}
	}
	const slashMatch = q.match(/\b(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](20\d{2}))?\b/);
	if (slashMatch) {
		const dayNum = Number(slashMatch[1]);
		const monthNum = Number(slashMatch[2]);
		if (dayNum >= 1 && dayNum <= 31 && monthNum >= 1 && monthNum <= 12) {
			const key = `${slashMatch[3] ? Number(slashMatch[3]) : y}-${String(monthNum).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
			return {
				label: formatReadableIndonesianDate(key),
				startDate: key,
				endDate: key
			};
		}
	}
	const tglMatch = q.match(/\b(?:tgl|tanggal)\s*(\d{1,2})\b/i);
	if (tglMatch) {
		const dayNum = Number(tglMatch[1]);
		if (dayNum >= 1 && dayNum <= 31) {
			let targetMonth = mo;
			let targetYear = y;
			if (dayNum > da) {
				targetMonth -= 1;
				if (targetMonth < 0) {
					targetMonth = 11;
					targetYear -= 1;
				}
			}
			const key = `${targetYear}-${String(targetMonth + 1).padStart(2, "0")}-${String(dayNum).padStart(2, "0")}`;
			return {
				label: formatReadableIndonesianDate(key),
				startDate: key,
				endDate: key
			};
		}
	}
	const weekdayLastWeek = q.match(/\b(senin|selasa|rabu|kamis|jumat|jum'at|sabtu|minggu|monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s+(?:minggu|pekan)\s+(?:lalu|kemarin|kemaren)\b/i);
	if (weekdayLastWeek) {
		const targetDow = WEEKDAY_WORD_TO_NUM[weekdayLastWeek[1].toLowerCase()];
		if (typeof targetDow === "number") {
			let diff = (nowDate.getDay() - targetDow + 7) % 7;
			if (diff === 0) diff = 7;
			const key = formatLocalYmd(new Date(y, mo, da - diff - 7));
			return {
				label: formatReadableIndonesianDate(key),
				startDate: key,
				endDate: key
			};
		}
	}
	if (/\b(minggu\s+lalu|pekan\s+lalu|minggu\s+kemarin|minggu\s+kemaren|last\s+week)\b/i.test(q)) {
		const dow = (nowDate.getDay() + 6) % 7;
		const thisMon = new Date(y, mo, da - dow);
		const prevMon = new Date(thisMon.getFullYear(), thisMon.getMonth(), thisMon.getDate() - 7);
		const prevSun = new Date(thisMon.getFullYear(), thisMon.getMonth(), thisMon.getDate() - 1);
		const s = formatLocalYmd(prevMon);
		const e = formatLocalYmd(prevSun);
		return {
			label: `Minggu Lalu (${s} s/d ${e})`,
			startDate: s,
			endDate: e
		};
	}
	if (/\b(minggu\s+ini|pekan\s+ini|this\s+week)\b/i.test(q)) {
		const dow = (nowDate.getDay() + 6) % 7;
		const s = formatLocalYmd(new Date(y, mo, da - dow));
		const e = formatLocalYmd(nowDate);
		return {
			label: `Minggu Ini (${s} s/d ${e})`,
			startDate: s,
			endDate: e
		};
	}
	if (/\b(bulan\s+lalu|bulan\s+kemarin|last\s+month)\b/i.test(q)) {
		const firstPrev = new Date(y, mo - 1, 1);
		const lastPrev = new Date(y, mo, 0);
		const s = formatLocalYmd(firstPrev);
		const e = formatLocalYmd(lastPrev);
		return {
			label: `Bulan Lalu (${INDONESIAN_MONTHS[firstPrev.getMonth()]} ${firstPrev.getFullYear()})`,
			startDate: s,
			endDate: e
		};
	}
	if (/\b(bulan\s+ini|this\s+month)\b/i.test(q)) {
		const s = formatLocalYmd(new Date(y, mo, 1));
		const e = formatLocalYmd(nowDate);
		return {
			label: `Bulan Ini (${INDONESIAN_MONTHS[mo]} ${y})`,
			startDate: s,
			endDate: e
		};
	}
	if (/\b(2\s*hari\s+lalu|dua\s+hari\s+lalu|kemarin\s+lusa|two\s+days\s+ago)\b/i.test(q)) {
		const key = formatLocalYmd(new Date(y, mo, da - 2));
		return {
			label: formatReadableIndonesianDate(key),
			startDate: key,
			endDate: key
		};
	}
	if (/\b(kemarin|kemaren|kmrn|yesterday)\b/i.test(q)) {
		const key = formatLocalYmd(new Date(y, mo, da - 1));
		return {
			label: `Kemarin (${formatReadableIndonesianDate(key)})`,
			startDate: key,
			endDate: key
		};
	}
	if (/\b(hari\s+ini|hr\s+ini|today)\b/i.test(q)) {
		const key = formatLocalYmd(nowDate);
		return {
			label: `Hari Ini (${formatReadableIndonesianDate(key)})`,
			startDate: key,
			endDate: key
		};
	}
	const singleWeekday = q.match(/\b(?:hari\s+)?(senin|selasa|rabu|kamis|jumat|jum'at|sabtu|monday|tuesday|wednesday|thursday|friday|saturday)\b/i);
	if (singleWeekday) {
		const targetDow = WEEKDAY_WORD_TO_NUM[singleWeekday[1].toLowerCase()];
		if (typeof targetDow === "number") {
			const diff = (nowDate.getDay() - targetDow + 7) % 7;
			const key = formatLocalYmd(new Date(y, mo, da - diff));
			return {
				label: formatReadableIndonesianDate(key),
				startDate: key,
				endDate: key
			};
		}
	}
	return null;
}
function summarizeMicroPeriod(label, startDate, endDate, matchedFrom, allMicroClosed, startingBal) {
	const matched = allMicroClosed.filter((t) => t.date >= startDate && t.date <= endDate);
	let wins = 0;
	let losses = 0;
	let breakeven = 0;
	let totalGrossProfit = 0;
	let totalCommission = 0;
	let totalSwap = 0;
	let totalNetProfit = 0;
	let totalR = 0;
	let rCount = 0;
	let plannedRRSum = 0;
	let plannedRRCount = 0;
	const closeTypeCounts = {
		hitTP: 0,
		hitSL: 0,
		manualProfit: 0,
		manualLoss: 0,
		manualBE: 0,
		unknown: 0
	};
	const auditSummary = {
		invertedRRCount: 0,
		earlyManualProfitCount: 0,
		overRiskCount: 0,
		ruleViolatedCount: 0,
		noSlCount: 0
	};
	for (const t of matched) {
		if (t.outcome === "WIN") wins += 1;
		else if (t.outcome === "LOSS") losses += 1;
		else breakeven += 1;
		totalGrossProfit += t.grossProfit;
		totalCommission += t.commission;
		totalSwap += t.swap;
		totalNetProfit += t.netProfit;
		if (typeof t.realizedR === "number") {
			totalR += t.realizedR;
			rCount += 1;
		}
		if (typeof t.plannedRR === "number") {
			plannedRRSum += t.plannedRR;
			plannedRRCount += 1;
		}
		if (t.closeType === "HIT_TP") closeTypeCounts.hitTP += 1;
		else if (t.closeType === "HIT_SL") closeTypeCounts.hitSL += 1;
		else if (t.closeType === "MANUAL_PROFIT") closeTypeCounts.manualProfit += 1;
		else if (t.closeType === "MANUAL_LOSS") closeTypeCounts.manualLoss += 1;
		else if (t.closeType === "MANUAL_BE") closeTypeCounts.manualBE += 1;
		else closeTypeCounts.unknown += 1;
		if (t.microAuditFlags.some((f) => f.startsWith("INVERTED_RR"))) auditSummary.invertedRRCount += 1;
		if (t.microAuditFlags.some((f) => f.startsWith("EARLY_MANUAL_PROFIT"))) auditSummary.earlyManualProfitCount += 1;
		if (t.microAuditFlags.some((f) => f.startsWith("OVER_RISK"))) auditSummary.overRiskCount += 1;
		if (t.microAuditFlags.includes("RULE_VIOLATED")) auditSummary.ruleViolatedCount += 1;
		if (t.microAuditFlags.includes("NO_SL")) auditSummary.noSlCount += 1;
	}
	return {
		label,
		startDate,
		endDate,
		matchedFrom,
		tradesCount: matched.length,
		wins,
		losses,
		breakeven,
		winRatePct: matched.length > 0 ? Number((wins / matched.length * 100).toFixed(1)) : 0,
		totalGrossProfit: Number(totalGrossProfit.toFixed(2)),
		totalCommission: Number(totalCommission.toFixed(2)),
		totalSwap: Number(totalSwap.toFixed(2)),
		totalNetProfit: Number(totalNetProfit.toFixed(2)),
		periodGainDeltaOnStartingBalancePct: startingBal > 0 ? Number((totalNetProfit / startingBal * 100).toFixed(2)) : 0,
		totalR: Number(totalR.toFixed(2)),
		avgR: rCount > 0 ? Number((totalR / rCount).toFixed(2)) : null,
		avgPlannedRR: plannedRRCount > 0 ? Number((plannedRRSum / plannedRRCount).toFixed(2)) : null,
		closeTypeCounts,
		auditSummary,
		trades: matched.slice(0, 25)
	};
}
function buildAgentDeskContext(trades, settings, language, options) {
	const isOfflineMode = isNewsCycleOfflineMode();
	const isNavigatorOnline = typeof navigator !== "undefined" ? navigator.onLine !== false : true;
	const nowDate = /* @__PURE__ */ new Date();
	const localClock = buildLocalClockSnapshot(nowDate);
	const { metrics } = calculatePerformance(trades, settings);
	const sortedTrades = [...trades].sort((a, b) => new Date(b.dateTime || 0).getTime() - new Date(a.dateTime || 0).getTime());
	const openOrPlannedTrades = sortedTrades.filter((t) => {
		const st = getTradeLifecycleStatus(t);
		return st === "OPEN" || st === "PLANNED";
	}).slice(0, 10).map((t) => {
		const lc = resolveTradeLifecycle(t);
		const entry = Number(lc.actualEntry ?? t.entryPrice ?? 0);
		const sl = lc.plannedStopLoss ?? t.stopLoss ?? null;
		const tp = lc.plannedTakeProfit ?? t.takeProfit ?? null;
		let plannedRR = null;
		if (entry > 0 && typeof sl === "number" && sl > 0 && typeof tp === "number" && tp > 0) {
			const slDist = Math.abs(entry - sl);
			if (slDist > 0) plannedRR = Number((Math.abs(tp - entry) / slDist).toFixed(2));
		}
		return {
			lifecycle: getTradeLifecycleStatus(t),
			orderType: lc.orderType,
			instrument: t.instrument,
			position: t.position,
			lotSize: lc.actualLot ?? t.lotSize,
			entryPrice: entry,
			stopLoss: sl,
			takeProfit: tp,
			plannedRR,
			riskPercentage: t.riskPercentage,
			strategy: t.strategy,
			session: t.session || "Other",
			entryReason: t.entryReason ? t.entryReason.trim().slice(0, 120) : null,
			dateTime: t.dateTime
		};
	});
	const toLocalDateKeyFromIso = (isoStr) => {
		if (!isoStr) return "";
		const d = new Date(isoStr);
		if (Number.isNaN(d.getTime())) {
			const m = isoStr.match(/^(\d{4}-\d{2}-\d{2})/);
			return m ? m[1] : "";
		}
		return formatLocalYmd(d);
	};
	const todayDateKey = localClock.localDateKey;
	const yesterdayDateKey = localClock.yesterdayDateKey;
	const startingBal = settings.startingBalance > 0 ? settings.startingBalance : metrics.startingBalance;
	const allMicroClosedChrono = [...sortedTrades.filter((t) => getTradeLifecycleStatus(t) === "CLOSED")].sort((a, b) => new Date(a.dateTime || 0).getTime() - new Date(b.dateTime || 0).getTime()).map((t) => buildMicroTradeRecord(t, settings, toLocalDateKeyFromIso));
	const recentClosed = [...allMicroClosedChrono].reverse().slice(0, 12);
	const mistakeCounts = {};
	const sessionStats = {};
	const strategyStats = {};
	const dailyBucketMap = /* @__PURE__ */ new Map();
	let profitBeforeToday = 0;
	let todayNetProfit = 0;
	let todayClosedCount = 0;
	let todayWins = 0;
	let todayLosses = 0;
	let yesterdayNetProfit = 0;
	let yesterdayClosedCount = 0;
	let totalHitTP = 0;
	let totalHitSL = 0;
	let totalManualProfit = 0;
	let totalManualLoss = 0;
	let totalEarlyManualProfit = 0;
	let totalInvertedRR = 0;
	let totalOverRisk = 0;
	let totalNoSl = 0;
	let disciplineSum = 0;
	let disciplineCount = 0;
	let checklistChecked = 0;
	let checklistPassedCount = 0;
	let ruleChecked = 0;
	let ruleCompliantCount = 0;
	let plannedRRSumAll = 0;
	let plannedRRCountAll = 0;
	let realizedRSumAll = 0;
	let realizedRCountAll = 0;
	for (const rec of allMicroClosedChrono) {
		const net = rec.netProfit;
		const dKey = rec.date;
		if (dKey === todayDateKey) {
			todayNetProfit += net;
			todayClosedCount += 1;
			if (rec.outcome === "WIN") todayWins += 1;
			else if (rec.outcome === "LOSS") todayLosses += 1;
		} else if (dKey && dKey < todayDateKey) profitBeforeToday += net;
		if (dKey === yesterdayDateKey) {
			yesterdayNetProfit += net;
			yesterdayClosedCount += 1;
		}
		if (rec.closeType === "HIT_TP") totalHitTP += 1;
		else if (rec.closeType === "HIT_SL") totalHitSL += 1;
		else if (rec.closeType === "MANUAL_PROFIT") totalManualProfit += 1;
		else if (rec.closeType === "MANUAL_LOSS") totalManualLoss += 1;
		if (rec.microAuditFlags.some((f) => f.startsWith("EARLY_MANUAL_PROFIT"))) totalEarlyManualProfit += 1;
		if (rec.microAuditFlags.some((f) => f.startsWith("INVERTED_RR"))) totalInvertedRR += 1;
		if (rec.microAuditFlags.some((f) => f.startsWith("OVER_RISK"))) totalOverRisk += 1;
		if (rec.microAuditFlags.includes("NO_SL")) totalNoSl += 1;
		if (rec.disciplineRating !== null) {
			disciplineSum += rec.disciplineRating;
			disciplineCount += 1;
		}
		if (rec.checklistPassed !== null) {
			checklistChecked += 1;
			if (rec.checklistPassed) checklistPassedCount += 1;
		}
		if (rec.ruleCompliant !== null) {
			ruleChecked += 1;
			if (rec.ruleCompliant) ruleCompliantCount += 1;
		}
		if (rec.plannedRR !== null) {
			plannedRRSumAll += rec.plannedRR;
			plannedRRCountAll += 1;
		}
		if (rec.realizedR !== null) {
			realizedRSumAll += rec.realizedR;
			realizedRCountAll += 1;
		}
		if (dKey) {
			const existing = dailyBucketMap.get(dKey) || {
				date: dKey,
				trades: 0,
				wins: 0,
				losses: 0,
				breakeven: 0,
				grossProfit: 0,
				commission: 0,
				swap: 0,
				netProfit: 0,
				hitTP: 0,
				hitSL: 0,
				manualClose: 0
			};
			existing.trades += 1;
			if (rec.outcome === "WIN") existing.wins += 1;
			else if (rec.outcome === "LOSS") existing.losses += 1;
			else existing.breakeven += 1;
			existing.grossProfit += rec.grossProfit;
			existing.commission += rec.commission;
			existing.swap += rec.swap;
			existing.netProfit += net;
			if (rec.closeType === "HIT_TP") existing.hitTP += 1;
			else if (rec.closeType === "HIT_SL") existing.hitSL += 1;
			else if (rec.closeType === "MANUAL_PROFIT" || rec.closeType === "MANUAL_LOSS" || rec.closeType === "MANUAL_BE") existing.manualClose += 1;
			dailyBucketMap.set(dKey, existing);
		}
		const sess = rec.session || "Other";
		if (!sessionStats[sess]) sessionStats[sess] = {
			count: 0,
			wins: 0,
			netProfit: 0
		};
		sessionStats[sess].count += 1;
		if (rec.outcome === "WIN") sessionStats[sess].wins += 1;
		sessionStats[sess].netProfit += net;
		const strat = rec.strategy;
		if (!strategyStats[strat]) strategyStats[strat] = {
			count: 0,
			wins: 0,
			netProfit: 0,
			rSum: 0,
			rCount: 0
		};
		strategyStats[strat].count += 1;
		if (rec.outcome === "WIN") strategyStats[strat].wins += 1;
		strategyStats[strat].netProfit += net;
		if (rec.realizedR !== null) {
			strategyStats[strat].rSum += rec.realizedR;
			strategyStats[strat].rCount += 1;
		}
		for (const m of rec.mistakeTags) {
			if (!mistakeCounts[m]) mistakeCounts[m] = {
				count: 0,
				netImpact: 0
			};
			mistakeCounts[m].count += 1;
			mistakeCounts[m].netImpact += net;
		}
	}
	const sortedDayKeys = Array.from(dailyBucketMap.keys()).sort();
	let runningEq = startingBal;
	const allDailyGrowth = sortedDayKeys.map((date) => {
		const b = dailyBucketMap.get(date);
		const prevEq = runningEq;
		runningEq = prevEq + b.netProfit;
		const dayCumulativeDeltaPct = startingBal > 0 ? b.netProfit / startingBal * 100 : 0;
		const dayCompoundedPct = prevEq > 0 ? b.netProfit / prevEq * 100 : 0;
		const cumulativeGainPct = startingBal > 0 ? (runningEq - startingBal) / startingBal * 100 : 0;
		return {
			date,
			dayName: getLocalDayNameFromYmd(date),
			trades: b.trades,
			wins: b.wins,
			losses: b.losses,
			breakeven: b.breakeven,
			grossProfit: Number(b.grossProfit.toFixed(2)),
			commission: Number(b.commission.toFixed(2)),
			swap: Number(b.swap.toFixed(2)),
			netProfit: Number(b.netProfit.toFixed(2)),
			dayGainDeltaPct: Number(dayCumulativeDeltaPct.toFixed(2)),
			dayCompoundedReturnPct: Number(dayCompoundedPct.toFixed(2)),
			endEquity: Number(runningEq.toFixed(2)),
			cumulativeGainPct: Number(cumulativeGainPct.toFixed(2)),
			hitTP: b.hitTP,
			hitSL: b.hitSL,
			manualClose: b.manualClose
		};
	});
	const dailyHistory = allDailyGrowth.slice(-30);
	const last14TradingDays = allDailyGrowth.slice(-14);
	const lastActiveDayBeforeToday = [...allDailyGrowth].reverse().find((d) => d.date < todayDateKey) || null;
	const latestActiveDay = allDailyGrowth.length > 0 ? allDailyGrowth[allDailyGrowth.length - 1] : null;
	const querySyncCheck = options?.message ? classifyClientSyncNeed(options.message) : null;
	const msgLowerForScope = (options?.message || "").toLowerCase();
	const hasExplicitJournalIntentInMsg = Boolean(options?.message && /\b(jurnal|journal|trade\s+(?:saya|ku|aku|kemarin|kemaren|hari\s+ini|tgl|tanggal|minggu|bulan|tadi|malam)|evaluasi|audit|rekap|profit|loss|rugi|win\s?rate|profit\s?factor|drawdown|dd|equity|saldo|balance|lot|risiko|risk|posisi|open|planned|hit\s*tp|hit\s*sl|manual\s*close|close\s*manual|rasio|rr|r[\s-]?multiple|disiplin|kebiasaan|bocor|kesalahan|mistake|emosi|checklist|playbook|grow|growth|selisih|compound|monte\s?carlo|simulasi|kalkulator)\b/i.test(msgLowerForScope));
	const hasExplicitMacroIntentInMsg = Boolean(options?.message && (querySyncCheck?.needsMarket || /\b(news|berita|makro|macro|fundamental|fomc|fed|fedwatch|cpi|ppi|nfp|pmi|jolts|adp|claims|jobless|powell|polymarket|dxy|yield|us10y|us02y|usoil|oil|cycle|siklus|confluence|astronacci|seasonality|smc|heatmap|spike|sweep|whipsaw|arah\s+(?:emas|gold|xau|market|pasar)|kalender\s+ekonomi|jadwal\s+news)\b/i.test(msgLowerForScope)));
	const queryTopicScope = querySyncCheck?.intentKind === "LIVE_PRICE_CHECK" ? "LIVE_PRICE" : querySyncCheck?.intentKind === "SMALL_TALK" || querySyncCheck?.intentKind === "OUT_OF_SCOPE" ? "CASUAL_OR_GENERAL" : hasExplicitMacroIntentInMsg && !hasExplicitJournalIntentInMsg ? "PURE_MACRO_NEWS" : hasExplicitMacroIntentInMsg && hasExplicitJournalIntentInMsg ? "MARKET_AND_JOURNAL" : hasExplicitJournalIntentInMsg ? "PURE_JOURNAL_OR_APP" : options?.message ? "CASUAL_OR_GENERAL" : "PURE_JOURNAL_OR_APP";
	let focusedPeriod = null;
	if (queryTopicScope !== "PURE_MACRO_NEWS" && queryTopicScope !== "CASUAL_OR_GENERAL" && queryTopicScope !== "LIVE_PRICE") {
		const currentMsgDate = options?.message ? parseDateRangeFromText(options.message, nowDate) : null;
		if (currentMsgDate) focusedPeriod = summarizeMicroPeriod(currentMsgDate.label, currentMsgDate.startDate, currentMsgDate.endDate, "current_message", allMicroClosedChrono, startingBal);
		else if (Array.isArray(options?.history) && options.history.length > 0) {
			const recentTurns = options.history.slice(-4).reverse();
			for (const turn of recentTurns) {
				const histDate = parseDateRangeFromText(turn.content, nowDate);
				if (histDate) {
					focusedPeriod = summarizeMicroPeriod(histDate.label, histDate.startDate, histDate.endDate, "conversation_history", allMicroClosedChrono, startingBal);
					break;
				}
			}
		}
		if (!focusedPeriod && latestActiveDay) focusedPeriod = summarizeMicroPeriod(`Hari Trading Aktif Terakhir (${formatReadableIndonesianDate(latestActiveDay.date)})`, latestActiveDay.date, latestActiveDay.date, "default_latest_active_day", allMicroClosedChrono, startingBal);
	}
	const beforeTodayEquity = Number((startingBal + profitBeforeToday).toFixed(2));
	const beforeTodayCumulativeGainPct = startingBal > 0 ? Number((profitBeforeToday / startingBal * 100).toFixed(2)) : 0;
	const currentTotalGainPct = Number(metrics.totalGainPercent.toFixed(2));
	const todayCumulativeGainDeltaPct = Number((currentTotalGainPct - beforeTodayCumulativeGainPct).toFixed(2));
	const todayCompoundedReturnPct = beforeTodayEquity > 0 ? Number((todayNetProfit / beforeTodayEquity * 100).toFixed(2)) : 0;
	const yesterdayCumulativeGainDeltaPct = startingBal > 0 ? Number((yesterdayNetProfit / startingBal * 100).toFixed(2)) : 0;
	const growthComparison = {
		todayDate: todayDateKey,
		yesterdayDate: yesterdayDateKey,
		startingBalance: Number(startingBal.toFixed(2)),
		beforeTodayEquity,
		beforeTodayCumulativeGainPct,
		currentEquity: Number(metrics.currentEquity.toFixed(2)),
		currentTotalGainPct,
		todayClosedTradesCount: todayClosedCount,
		todayWins,
		todayLosses,
		todayNetProfit: Number(todayNetProfit.toFixed(2)),
		todayCumulativeGainDeltaPct,
		todayCompoundedReturnPct,
		yesterdayClosedTradesCount: yesterdayClosedCount,
		yesterdayNetProfit: Number(yesterdayNetProfit.toFixed(2)),
		yesterdayCumulativeGainDeltaPct,
		lastActiveDayBeforeToday
	};
	const microPatternsSummary = {
		totalClosedAnalyzed: allMicroClosedChrono.length,
		hitTPCount: totalHitTP,
		hitSLCount: totalHitSL,
		manualProfitCount: totalManualProfit,
		manualLossCount: totalManualLoss,
		earlyManualProfitCount: totalEarlyManualProfit,
		invertedPlannedRRCount: totalInvertedRR,
		overRiskCount: totalOverRisk,
		noStopLossCount: totalNoSl,
		avgPlannedRR: plannedRRCountAll > 0 ? Number((plannedRRSumAll / plannedRRCountAll).toFixed(2)) : null,
		avgRealizedR: realizedRCountAll > 0 ? Number((realizedRSumAll / realizedRCountAll).toFixed(2)) : null,
		avgDisciplineRating: disciplineCount > 0 ? Number((disciplineSum / disciplineCount).toFixed(2)) : null,
		checklistPassRatePct: checklistChecked > 0 ? Number((checklistPassedCount / checklistChecked * 100).toFixed(1)) : null,
		ruleComplianceRatePct: ruleChecked > 0 ? Number((ruleCompliantCount / ruleChecked * 100).toFixed(1)) : null
	};
	const topMistakes = Object.entries(mistakeCounts).sort((a, b) => b[1].count - a[1].count).slice(0, 6).map(([tag, st]) => ({
		tag,
		count: st.count,
		netImpact: Number(st.netImpact.toFixed(2))
	}));
	const sessionBreakdown = Object.entries(sessionStats).map(([session, st]) => ({
		session,
		trades: st.count,
		winRatePct: st.count > 0 ? Number((st.wins / st.count * 100).toFixed(1)) : 0,
		netProfit: Number(st.netProfit.toFixed(2))
	}));
	const strategyBreakdown = Object.entries(strategyStats).sort((a, b) => b[1].count - a[1].count).slice(0, 8).map(([strategy, st]) => ({
		strategy,
		trades: st.count,
		winRatePct: st.count > 0 ? Number((st.wins / st.count * 100).toFixed(1)) : 0,
		netProfit: Number(st.netProfit.toFixed(2)),
		avgR: st.rCount > 0 ? Number((st.rSum / st.rCount).toFixed(2)) : null
	}));
	const playbooksCompact = Array.isArray(settings.playbooks) ? settings.playbooks.slice(0, 8).map((p) => ({
		name: p.name,
		session: p.session,
		minRR: p.minRR,
		summary: (p.summary || "").slice(0, 120)
	})) : [];
	const macro = loadLocalCachedMacroSnapshotSync();
	const fundamental = loadLocalCachedFundamentalGoldSnapshotSync();
	const fedWatch = loadLocalCachedCmeFedWatchSync() || macro?.cmeFedWatch || null;
	const polymarket = loadCachedPolymarketMacroSnapshot();
	const recentActuals = loadOfflineActualsArchive().slice(0, 6);
	const smcSignal = readLatestSmcSignalCompact();
	const syncAudit = inspectMacroSyncConsistency();
	const formatCalendarCompact = (ev) => {
		const dObj = ev?.date ? new Date(ev.date) : null;
		const validDt = dObj && !Number.isNaN(dObj.getTime());
		const localDate = validDt ? formatLocalYmd(dObj) : toLocalDateKeyFromIso(ev?.date);
		const localTime = validDt ? `${String(dObj.getHours()).padStart(2, "0")}:${String(dObj.getMinutes()).padStart(2, "0")}` : "";
		const isKeyMover = Boolean(ev?.impact === "High" || isPrimaryHighImpactEvent({
			title: ev?.title,
			impact: ev?.impact,
			country: ev?.country || "USD",
			eventCategory: ev?.eventCategory
		}));
		const isSpeech = isFedSpeechEvent(ev?.title || "");
		return {
			title: String(ev?.title || ""),
			country: String(ev?.country || "USD"),
			dateIso: String(ev?.date || ""),
			localDate,
			localTime,
			impact: String(ev?.impact || "Medium"),
			isKeyMarketMover: isKeyMover,
			isFedSpeech: isSpeech,
			eventCategory: ev?.eventCategory || (isKeyMover ? "PRIMARY_HIGH_IMPACT" : "SUPPORTING_REFERENCE"),
			actual: String(ev?.actual || "").trim(),
			forecast: String(ev?.forecast || "").trim(),
			previous: String(ev?.previous || "").trim(),
			eventBiasForGold: ev?.eventBiasForGold || "MIXED"
		};
	};
	const allCalendarFormatted = Array.isArray(macro?.calendarEvents) ? macro.calendarEvents.filter((ev) => String(ev?.country || "USD").toUpperCase().trim() === "USD").map(formatCalendarCompact).sort((a, b) => {
		return (new Date(a.dateIso).getTime() || 0) - (new Date(b.dateIso).getTime() || 0);
	}) : [];
	const todayEvents = allCalendarFormatted.filter((ev) => ev.localDate === todayDateKey && (ev.isKeyMarketMover || ev.impact === "High" || ev.impact === "Medium" || ev.isFedSpeech || ev.impact === "Low" && isRelevantUsdMacroEvent({
		title: ev.title,
		impact: ev.impact,
		country: "USD"
	}))).slice(0, 14);
	const upcomingImportantEvents = allCalendarFormatted.filter((ev) => ev.localDate > todayDateKey && (ev.isKeyMarketMover || ev.impact === "High" || ev.impact === "Medium" || ev.isFedSpeech || ev.impact === "Low" && isRelevantUsdMacroEvent({
		title: ev.title,
		impact: ev.impact,
		country: "USD"
	}))).slice(0, 12);
	const recentReleasedEvents = allCalendarFormatted.filter((ev) => ev.localDate <= todayDateKey && !ev.isFedSpeech && ev.actual.length > 0 && !/^[-—?]+$/.test(ev.actual) && (ev.isKeyMarketMover || ev.impact === "High" || ev.impact === "Medium" || ev.impact === "Low" && isRelevantUsdMacroEvent({
		title: ev.title,
		impact: ev.impact,
		country: "USD"
	}))).slice(-8).reverse();
	const macroCompact = macro ? {
		analyzedAt: macro.analyzedAt,
		sourceMode: macro.sourceMode,
		impactLevel: macro.impactLevel,
		dominantBias: macro.dominantBias,
		buyProbability: macro.scenarioMatrix?.buyProbability ?? null,
		sellProbability: macro.scenarioMatrix?.sellProbability ?? null,
		mixedProbability: macro.scenarioMatrix?.mixedProbability ?? null,
		todayDateKey,
		todayEvents,
		upcomingImportantEvents,
		recentReleasedEvents,
		primaryEvent: macro.scenarioMatrix?.primaryEvent ? {
			title: macro.scenarioMatrix.primaryEvent.title,
			date: macro.scenarioMatrix.primaryEvent.date,
			localDate: toLocalDateKeyFromIso(macro.scenarioMatrix.primaryEvent.date),
			impact: macro.scenarioMatrix.primaryEvent.impact,
			forecast: macro.scenarioMatrix.primaryEvent.forecast,
			previous: macro.scenarioMatrix.primaryEvent.previous,
			actual: macro.scenarioMatrix.primaryEvent.actual,
			eventBiasForGold: macro.scenarioMatrix.primaryEvent.eventBiasForGold
		} : null,
		institutionalDeskThesis: language === "en" ? macro.scenarioMatrix?.institutionalDeskThesisEn || macro.scenarioMatrix?.finalTakeEn : macro.scenarioMatrix?.institutionalDeskThesisId || macro.scenarioMatrix?.finalTakeId,
		actionPlan: language === "en" ? macro.scenarioMatrix?.actionPlanEn : macro.scenarioMatrix?.actionPlanId,
		whipsawWarning: language === "en" ? macro.scenarioMatrix?.whipsawWarningEn : macro.scenarioMatrix?.whipsawWarningId,
		dynamicPivotTriggered: Boolean(macro.scenarioMatrix?.dynamicPivotTriggered),
		dynamicPivotReason: language === "en" ? macro.scenarioMatrix?.dynamicPivotReasonEn || null : macro.scenarioMatrix?.dynamicPivotReasonId || null,
		dualHorizon: macro.scenarioMatrix?.dualHorizon ? {
			movementType: macro.scenarioMatrix.dualHorizon.movementType,
			movementBadge: language === "en" ? macro.scenarioMatrix.dualHorizon.movementBadgeEn : macro.scenarioMatrix.dualHorizon.movementBadgeId,
			initialCatalystBias: macro.scenarioMatrix.dualHorizon.initialCatalystBias,
			initialCatalystLabel: language === "en" ? macro.scenarioMatrix.dualHorizon.initialCatalystLabelEn : macro.scenarioMatrix.dualHorizon.initialCatalystLabelId,
			sessionPrimaryBias: macro.scenarioMatrix.dualHorizon.sessionPrimaryBias,
			sessionPrimaryProbability: macro.scenarioMatrix.dualHorizon.sessionPrimaryProbability,
			hasSpeechEvent: macro.scenarioMatrix.dualHorizon.hasSpeechEvent,
			speechEventsNearby: macro.scenarioMatrix.dualHorizon.speechEventsNearby,
			isPricedIn: macro.scenarioMatrix.dualHorizon.isPricedIn,
			phase1Minute0to5: language === "en" ? macro.scenarioMatrix.dualHorizon.phase1Minute0to5En : macro.scenarioMatrix.dualHorizon.phase1Minute0to5Id,
			phase2Minute15Plus: language === "en" ? macro.scenarioMatrix.dualHorizon.phase2Minute15PlusEn : macro.scenarioMatrix.dualHorizon.phase2Minute15PlusId,
			spikeTriggerReasons: language === "en" ? macro.scenarioMatrix.dualHorizon.spikeTriggerReasonsEn || [] : macro.scenarioMatrix.dualHorizon.spikeTriggerReasonsId || []
		} : null,
		threeSystemEffectiveBias: macro.threeSystemState?.effectiveFundamentalBias || null,
		threeSystemActiveSource: macro.threeSystemState?.effectiveSourceSystem || null,
		intermarketPulse: {
			dxy: macro.intermarketPulse?.dxy ? {
				price: macro.intermarketPulse.dxy.price,
				changePct: macro.intermarketPulse.dxy.changePercent,
				effect: macro.intermarketPulse.dxy.goldCorrelationEffect
			} : null,
			us02y: macro.intermarketPulse?.us02y ? {
				price: macro.intermarketPulse.us02y.price,
				changePct: macro.intermarketPulse.us02y.changePercent,
				effect: macro.intermarketPulse.us02y.goldCorrelationEffect
			} : null,
			us10y: macro.intermarketPulse?.us10y ? {
				price: macro.intermarketPulse.us10y.price,
				changePct: macro.intermarketPulse.us10y.changePercent,
				effect: macro.intermarketPulse.us10y.goldCorrelationEffect
			} : null,
			usoil: macro.intermarketPulse?.usoil ? {
				price: macro.intermarketPulse.usoil.price,
				changePct: macro.intermarketPulse.usoil.changePercent,
				effect: macro.intermarketPulse.usoil.goldCorrelationEffect
			} : null
		},
		topHeadlines: (macro.breakingNews || []).slice(0, 4).map((h) => ({
			title: h.title,
			sentiment: h.sentimentForGold,
			channel: h.channelType,
			source: h.source
		})),
		recentArchivedActuals: recentActuals.map((a) => ({
			title: a.title,
			actual: a.actual,
			forecast: a.forecast,
			previous: a.previous,
			date: a.date
		}))
	} : null;
	const fundamentalCompact = fundamental ? {
		analyzedAt: fundamental.analyzedAt,
		sourceMode: fundamental.sourceMode,
		overallBias: fundamental.overallBias,
		bullishProbability: fundamental.bullishProbability,
		bearishProbability: fundamental.bearishProbability,
		regime: language === "en" ? fundamental.regimeLabelEn : fundamental.regimeLabelId,
		horizons: {
			daily1D: fundamental.horizons?.daily1D ? {
				bias: fundamental.horizons.daily1D.bias,
				bullishPct: fundamental.horizons.daily1D.bullishProbability,
				bearishPct: fundamental.horizons.daily1D.bearishProbability,
				headline: language === "en" ? fundamental.horizons.daily1D.headlineEn : fundamental.horizons.daily1D.headlineId
			} : null,
			weekly1W: fundamental.horizons?.weekly1W ? {
				bias: fundamental.horizons.weekly1W.bias,
				bullishPct: fundamental.horizons.weekly1W.bullishProbability,
				bearishPct: fundamental.horizons.weekly1W.bearishProbability
			} : null,
			monthly1M: fundamental.horizons?.monthly1M ? {
				bias: fundamental.horizons.monthly1M.bias,
				bullishPct: fundamental.horizons.monthly1M.bullishProbability,
				bearishPct: fundamental.horizons.monthly1M.bearishProbability
			} : null
		},
		tacticalOverlayStatus: fundamental.tacticalOverlay?.status || "NORMAL",
		tacticalOverlayHeadline: language === "en" ? fundamental.tacticalOverlay?.headlineEn || null : fundamental.tacticalOverlay?.headlineId || null,
		headlineSummary: language === "en" ? fundamental.narrative?.en?.headlineSummary || "" : fundamental.narrative?.id?.headlineSummary || "",
		horizonOutlookAndRisks: language === "en" ? fundamental.narrative?.en?.sectionD_HorizonOutlookAndRisks || "" : fundamental.narrative?.id?.sectionD_HorizonOutlookAndRisks || ""
	} : null;
	const polymarketCompact = polymarket?.events?.length ? {
		fetchedAt: polymarket.fetchedAt,
		source: polymarket.source,
		topEvents: polymarket.events.slice(0, 6).map((e) => ({
			category: e.category,
			title: e.title,
			topOutcome: e.outcomes?.[0] ? `${e.outcomes[0].label} (${e.outcomes[0].probabilityPct}%)` : null
		}))
	} : null;
	const xauQuote = getLatestKnownXauUsdQuote();
	const savedMemories = loadAgentMemory();
	const liveMarketQuote = {
		xauusd: xauQuote ? {
			price: xauQuote.price,
			open15m: xauQuote.open15m,
			high15m: xauQuote.high15m,
			low15m: xauQuote.low15m,
			changePct15m: xauQuote.changePct15m,
			barTimeIso: xauQuote.barTimeIso,
			fetchedAt: xauQuote.fetchedAt,
			source: xauQuote.source
		} : null,
		intermarket: macroCompact?.intermarketPulse || (fundamental?.evidenceSummary?.dxyPrice ? { dxy: {
			price: fundamental.evidenceSummary.dxyPrice,
			changePct: fundamental.evidenceSummary.dxyChangePct ?? null
		} } : null)
	};
	const astroCycle = calculateAstronacciCycle(nowDate);
	const seasonalityStats = computeMonthlySeasonalityStats(nowDate.getMonth(), xauQuote?.price ?? null);
	const sessionConfigWib = loadStoredSessionHoursWib();
	const activeSessionCode = getSessionWIB(Math.floor(nowDate.getTime() / 1e3), sessionConfigWib);
	const cycleConfluenceCompact = {
		moduleName: "Cycle & Confluence (Siklus & Confluence)",
		activeTradingMode: loadStoredTradingConfluenceMode(),
		manualAmdOverride: loadStoredManualAmdOverride(),
		activeSessionWib: {
			code: activeSessionCode,
			label: getSessionLabelId(activeSessionCode)
		},
		astronacciCycle: {
			lunarPhase: astroCycle.lunarPhase,
			lunarPhaseLabel: astroCycle.lunarPhaseLabelId,
			lunarAgeDays: Number(astroCycle.lunarAgeDays.toFixed(1)),
			illuminationPct: astroCycle.illuminationPct,
			nextLunarEvent: astroCycle.nextLunarEvent,
			daysUntilNextLunarEvent: Number(astroCycle.daysUntilNextLunarEvent.toFixed(1)),
			isSolarCardinalMonth: astroCycle.isSolarCardinalMonth,
			solarCardinalLabel: astroCycle.solarCardinalLabelId,
			isFibTimeCluster: astroCycle.isFibTimeCluster,
			astroScore: astroCycle.astroScore,
			summary: astroCycle.summaryId
		},
		monthlySeasonalityXauUsd: {
			month: seasonalityStats.monthFullName,
			historicalWinRatePct: seasonalityStats.winRatePct,
			historicalAvgReturnPct: seasonalityStats.avgReturnPct,
			liveMonthReturnPct: seasonalityStats.liveMomPct,
			overextensionDirection: seasonalityStats.overextensionDirection
		},
		latestSmcSignal: smcSignal
	};
	const primaryImpact = String(macroCompact?.primaryEvent?.impact || macroCompact?.impactLevel || "").toUpperCase();
	const todayKeyEvents = (macroCompact?.todayEvents || []).filter((ev) => ev.impact === "High" || ev.isKeyMarketMover || ev.isFedSpeech);
	const marketAlertBadge = {
		hasHighImpactNews: Boolean(macroCompact && (todayKeyEvents.length > 0 || primaryImpact === "HIGH" || primaryImpact === "EXTREME" || macroCompact.dualHorizon?.movementType === "TWO_WAY_SWEEP_FIRST" || macroCompact.dualHorizon?.hasSpeechEvent)),
		todayEventsCount: macroCompact?.todayEvents?.length ?? 0,
		todayKeyEvents: todayKeyEvents.slice(0, 5).map((ev) => ({
			title: ev.title,
			time: ev.localTime,
			impact: ev.impact,
			actual: ev.actual,
			forecast: ev.forecast,
			previous: ev.previous
		})),
		primaryEventTitle: macroCompact?.primaryEvent?.title || null,
		primaryEventDate: macroCompact?.primaryEvent?.date || null,
		primaryEventImpact: macroCompact?.primaryEvent?.impact || macroCompact?.impactLevel || null,
		tradeNewsBias: macroCompact?.dominantBias || null,
		tradeNewsMovementType: macroCompact?.dualHorizon?.movementType || null,
		fundamentalGoldBias: fundamentalCompact?.overallBias || null,
		cycleActiveSession: cycleConfluenceCompact.activeSessionWib.label,
		cycleLunarPhase: cycleConfluenceCompact.astronacciCycle.lunarPhaseLabel,
		xauSpotPrice: xauQuote?.price ?? null
	};
	return {
		context: {
			runtime: {
				capturedAtUtc: nowDate.toISOString(),
				localClock,
				queryTopicScope,
				isOfflineMode,
				isNavigatorOnline,
				currency: settings.currency,
				currencySymbol: settings.currencySymbol
			},
			liveMarketQuote,
			marketAlertBadge,
			memoryNotes: savedMemories.slice(0, 20).map((m) => ({
				category: m.category,
				text: m.text
			})),
			journal: {
				summary: {
					totalRecords: trades.length,
					closedTradesCount: metrics.totalTrades,
					openOrPlannedCount: openOrPlannedTrades.length,
					winRatePct: Number(metrics.winRate.toFixed(1)),
					winRateExcludingBEPct: Number(metrics.winRateExcludingBE.toFixed(1)),
					profitFactor: metrics.isProfitFactorInfinite ? "INF" : Number(metrics.profitFactor.toFixed(2)),
					expectancy: Number(metrics.expectancy.toFixed(2)),
					averageWin: Number(metrics.averageWin.toFixed(2)),
					averageLoss: Number(metrics.averageLoss.toFixed(2)),
					totalNetProfit: Number(metrics.totalNetProfit.toFixed(2)),
					totalGrossProfit: Number(metrics.totalGrossProfit.toFixed(2)),
					totalGrossLoss: Number(metrics.totalGrossLoss.toFixed(2)),
					totalCommission: Number(metrics.totalCommission.toFixed(2)),
					totalSwap: Number(metrics.totalSwap.toFixed(2)),
					currentEquity: Number(metrics.currentEquity.toFixed(2)),
					startingBalance: Number(metrics.startingBalance.toFixed(2)),
					totalGainPercent: Number(metrics.totalGainPercent.toFixed(2)),
					averageRiskReward: Number(metrics.averageRiskReward.toFixed(2)),
					maxDrawdownPercent: Number(metrics.maxDrawdownPercent.toFixed(2)),
					currentStreak: metrics.currentStreak,
					maxConsecutiveWins: metrics.consecutiveWinsMax,
					maxConsecutiveLosses: metrics.consecutiveLossesMax,
					dailyLossToday: Number(metrics.dailyLossToday.toFixed(2)),
					isDailyLossExceeded: metrics.isDailyLossExceeded,
					isAccountInCriticalDrawdown: metrics.isAccountInCriticalDrawdown
				},
				focusedPeriod,
				growthComparison,
				microPatternsSummary,
				dailyHistory,
				last14TradingDays,
				riskGuardrails: {
					defaultRiskPercent: settings.defaultRiskPercent,
					maxTradeRiskPercent: settings.maxTradeRiskPercent ?? 2,
					maxDailyLossPercent: settings.maxDailyLossPercent,
					maxDailyLossAmount: settings.maxDailyLossAmount,
					maxConsecutiveLossLimit: settings.maxConsecutiveLossLimit,
					maxDrawdownLimitPercent: settings.maxDrawdownLimitPercent ?? 10
				},
				openOrPlannedTrades,
				recentClosedTrades: recentClosed,
				strategyBreakdown,
				sessionBreakdown,
				topMistakes,
				playbooks: playbooksCompact
			},
			macroNews: macroCompact,
			fundamentalGold: fundamentalCompact,
			cycleConfluence: cycleConfluenceCompact,
			cmeFedWatch: fedWatch ? {
				dominantOutcome: fedWatch.dominantOutcome,
				fomcMeetingDate: fedWatch.fomcMeetingDate,
				cutPct: fedWatch.cutProbability,
				holdPct: fedWatch.holdProbability,
				hikePct: fedWatch.hikeProbability,
				isPricedInSaturated: fedWatch.isPricedInSaturated,
				summary: language === "en" ? fedWatch.summaryNoteEn : fedWatch.summaryNoteId
			} : null,
			polymarket: polymarketCompact,
			smcSignal,
			syncStatus: {
				status: syncAudit.status,
				note: language === "en" ? syncAudit.noteEn : syncAudit.noteId
			}
		},
		absorbedSummary: {
			tradesCount: trades.length,
			closedCount: metrics.totalTrades,
			openOrPlannedCount: openOrPlannedTrades.length,
			macroBias: macro?.dominantBias || null,
			macroMovementType: macro?.scenarioMatrix?.dualHorizon?.movementType || null,
			macroAnalyzedAt: macro?.analyzedAt || null,
			fundamentalBias: fundamental?.overallBias || null,
			fundamentalAnalyzedAt: fundamental?.analyzedAt || null,
			polymarketCount: polymarket?.events?.length || 0,
			xauPrice: xauQuote?.price ?? null,
			xauSource: xauQuote?.source ?? null,
			memoryCount: savedMemories.length,
			isOfflineMode,
			isNavigatorOnline
		}
	};
}
function cleanClientExtractedName(raw) {
	if (typeof raw !== "string") return void 0;
	let cleaned = raw.replace(/["'`~!?.,()[\]{}]/g, " ").replace(/\s+/g, " ").trim();
	if (!cleaned) return void 0;
	cleaned = cleaned.replace(/\b(ya+h?|yakk?|de+h+|do+ng+|a+ja+|sa+ja+|ni+h+|si+h+|la+h+|ka+n|ko+k|yu+k+|o+ke+y?h?|si+p+|bo+s+|bro+|ga+n|ka+k|bang|min|pls|please|biar|supaya|karena|soal|soalnya|gitu)\b.*$/i, "").trim();
	cleaned = cleaned.split(/\s+/).filter(Boolean).slice(0, 2).join(" ").trim();
	if (cleaned.length < 2 || cleaned.length > 24) return void 0;
	if (/^(kamu|lu|lo|anda|aku|saya|gue|gw|nama|panggil|ai|bot|null|none|undefined)$/i.test(cleaned)) return;
	return cleaned.split(" ").map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(" ");
}
function extractClientNicknameRename(message) {
	const m = message.match(/(?:panggil(?:\s+kamu|\s+lu|\s+lo|\s+anda)?(?:\s+dengan)?|namamu(?:\s+sekarang)?|mulai\s+sekarang\s+(?:kamu\s+)?(?:saya\s+|aku\s+)?panggil(?:\s+kamu)?|call\s+you|your\s+name\s+is)\s+["']?([A-Za-z][A-Za-z0-9._\- ]{1,30})["']?/i);
	if (!m || !m[1]) return void 0;
	return cleanClientExtractedName(m[1]);
}
function classifyClientSyncNeed(message) {
	const q = message.trim().toLowerCase();
	const hasTradingTopic = /\b(xau|xauusd|gold|emas|dxy|yield|us10y|us02y|usoil|oil|forex|pair|market|pasar|chart|candle|harga|price|spot|news|berita|makro|macro|fundamental|fomc|fed|fedwatch|cpi|ppi|nfp|pmi|jolts|adp|claims|jobless|powell|polymarket|kalender|jadwal|pengumuman|rilis|cycle|confluence|smc|heatmap|spike|sweep|whipsaw|buy|sell|long|short|entry|exit|sl|tp|stoploss|takeprofit|jurnal|journal|trade|trading|posisi|open|planned|lot|risiko|risk|drawdown|dd|win\s?rate|profit|loss|rugi|equity|saldo|balance|akun|playbook|guardrail|psikologi|emosi|fomo|sesi|session|london|new york|asia|evaluasi|audit|rekap|grow|growth|pertumbuhan|selisih|persen|persentase|modal|compound|compounding|monte\s?carlo|simulasi|simulation|expectancy|profit\s?factor|r[\s-]?multiple|kalkulator|calculator|radar|ocr|scan|vela|backtest|replay|strategi|strategy|streak|komisi|commission|swap|pip|pips|kurang\s+paham|belum\s+paham|gak\s+paham|ga\s+paham|bingung|jelasin|jelaskan|maksud|maksudnya|simpel|sederhana|contoh)\b/i.test(q);
	const hasPriceCue = /\b(harga|price|spot|level|berapa|brp|skrg|sekarang|saat ini|di angka|dimana|di mana|running|update harga|cek harga)\b/i.test(q);
	const hasAssetCue = /\b(xau|xauusd|gold|emas|dxy|us10y|us02y|usoil|oil|btc|eurusd)\b/i.test(q);
	const asksDeepAnalysis = /\b(kenapa|mengapa|analisis|analisa|fundamental|berita|news|jurnal|journal|spike|sweep|prediksi|arah|kemana|ke mana|buy|sell|entry|posisi|risiko|risk|drawdown|win\s?rate|fomc|cpi|nfp|jolts|ism|adp|evaluasi|audit|bagusnya|ambil|grow|growth|selisih|compound|monte\s?carlo|simulasi)\b/i.test(q);
	if (hasPriceCue && hasAssetCue && !asksDeepAnalysis) return {
		intentKind: "LIVE_PRICE_CHECK",
		needsPrice: true,
		needsMarket: false
	};
	if (!hasTradingTopic && /\b(cuaca|hujan|panas|mendung|suhu|bmkg|resep|masak|makanan|minuman|resto|nasi goreng|bola|skor|pertandingan|liga|timnas|film|anime|drakor|lagu|musik|artis|gosip|jodoh|pacar|zodiak|ramalan|tebak|pantun|puisi|game|mobile legends|pubg|ff|obat|sakit|dokter)\b/i.test(q)) return {
		intentKind: "OUT_OF_SCOPE",
		needsPrice: false,
		needsMarket: false
	};
	if (!hasTradingTopic && (/\b(panggil\s+(?:kamu|lu|lo|anda)|namamu|mulai\s+sekarang.*panggil|ganti\s+nama|call\s+you|name\s+is)\b/i.test(q) || /^(halo|hai|hi|hello|hey|selamat pagi|selamat siang|selamat sore|selamat malam|pagi|siang|sore|malam|assalamualaikum|permisi|tes|test|testing|apa kabar|gm|gn|oke|ok|siap|makasih|terima kasih|thanks|thank you|sip|mantap|keren|good|nice|paham|noted|oh gitu|ohh|hmm|haha|wkwk|bro|bos)\b/i.test(q) || /\b(siapa kamu|siapa lu|lu siapa|kamu siapa|perkenalkan|kenalan|lagi apa|lg apa|bisa apa|tugasmu)\b/i.test(q))) return {
		intentKind: "SMALL_TALK",
		needsPrice: false,
		needsMarket: false
	};
	if (!hasTradingTopic) return {
		intentKind: "OUT_OF_SCOPE",
		needsPrice: false,
		needsMarket: false
	};
	const explicitJournalCue = /\b(jurnal|journal|trade\s+(?:saya|ku|aku|kemarin|kemaren|hari\s+ini|tgl|tanggal|minggu|bulan)|evaluasi\s+trade|rekap|total\s+(?:profit|loss|grow|growth|trade)|selisih|hit\s*tp|hit\s*sl|manual\s*close|rasio|r[\s-]?multiple|win\s?rate|profit\s?factor|drawdown|monte\s?carlo|compound|compounding|kalkulator|playbook|cara\s+pakai|cara\s+menggunakan|fitur|menu)\b/i.test(q);
	const asksMacroOrMarket = /\b(news|berita|makro|macro|fundamental|fomc|fed|fedwatch|cpi|ppi|nfp|pmi|jolts|adp|claims|jobless|kalender|jadwal|rilis|dxy|yield|us10y|us02y|oil|usoil|polymarket|cycle|siklus|confluence|astronacci|lunar|seasonality|smc|heatmap|spike|sweep|whipsaw|arah\s+(?:emas|gold|xau|market|pasar)|(?:emas|gold|xau)\s+(?:mau\s+)?(?:kemana|ke\s+mana|naik|turun|hari\s+ini)|market\s+hari\s+ini|harga\s+(?:emas|gold|xau)|spot|bullish|bearish)\b/i.test(q) && (!explicitJournalCue || /\b(news|berita|fundamental|fomc|cpi|nfp|jolts|ism|adp|claims|kalender|jadwal|cycle|siklus|confluence|arah|kemana|ke\s+mana)\b/i.test(q));
	return {
		intentKind: "MARKET_OR_JOURNAL",
		needsPrice: asksMacroOrMarket,
		needsMarket: asksMacroOrMarket
	};
}
function formatReadableQuoteTime(iso) {
	if (!iso) return "";
	try {
		const d = new Date(iso);
		if (Number.isNaN(d.getTime())) return "";
		return d.toLocaleTimeString([], {
			hour: "2-digit",
			minute: "2-digit",
			hour12: false
		});
	} catch {
		return "";
	}
}
function formatPriceSourceLabel(source) {
	if (source === "twelvedata") return "TwelveData";
	if (source === "binance") return "Binance";
	return "data terakhir perangkat";
}
function buildFirstPersonUnavailableReply(params) {
	return {
		content: params.language === "en" ? params.persona === "concise" ? `Sorry, I'm unable to provide the answer you're looking for right now. Please ask again in a moment.` : `Sorry, I can't give you the answer you're looking for right now. Please try asking again in a little while.` : params.persona === "concise" ? `Maaf, saat ini saya belum bisa memberikan jawaban yang Anda mau. Coba tanyakan lagi sebentar lagi.` : params.persona === "mentor" ? `Maaf, untuk saat ini saya belum bisa memberikan jawaban yang Anda mau. Silakan coba tanyakan lagi beberapa saat lagi ya.` : `Maaf, saat ini saya belum bisa memberikan jawaban yang Anda mau. Coba kirim ulang atau tanya lagi sebentar lagi ya.`,
		mode: "OFFLINE_LOCAL",
		routeType: "FULL_OFFICE",
		actionCard: {
			directionClarity: "INFO_ONLY",
			directionLabel: params.agentName,
			spikeWarning: "-",
			riskReminder: "-"
		},
		workflowTrace: [],
		revisionTriggered: false,
		activeProviders: [],
		totalLatencyMs: Math.max(1, Date.now() - params.startedAt)
	};
}
/**
* Natural Human-Tone Local Fallback Engine when Offline Mode is explicitly enabled or no internet,
* and first-person ownership response when cloud orchestration cannot complete a request.
*/
function buildOfflineAgentDeskReply(params) {
	const startedAt = Date.now();
	const isEn = params.language === "en";
	const persona = params.persona || "casual";
	const detectedRename = extractClientNicknameRename(params.message);
	const effectiveName = detectedRename || params.agentName || "Head Desk";
	const syncNeed = classifyClientSyncNeed(params.message);
	if (params.isCloudFallback && !detectedRename && syncNeed.intentKind !== "LIVE_PRICE_CHECK") return buildFirstPersonUnavailableReply({
		language: params.language,
		persona,
		agentName: effectiveName,
		startedAt
	});
	if (syncNeed.intentKind === "SMALL_TALK") {
		if (detectedRename) addAgentMemoryNotes([{
			text: `User memanggil asisten dengan nama "${detectedRename}".`,
			category: "preference"
		}]);
		return {
			content: detectedRename ? isEn ? `Got it — call me ${detectedRename} from now on. Whenever you want to check XAU/USD or your journal, just ping me.` : persona === "concise" ? `Oke, panggil saja ${detectedRename}. Ada yang mau dicek dari market atau jurnal?` : `Sip, mulai sekarang panggil aku ${detectedRename} aja ya! Kalau nanti mau cek harga emas, berita makro, atau catatan jurnal, tinggal ngobrol aja.` : isEn ? `Hey! ${effectiveName} here. What would you like to check on XAU/USD or your journal today?` : persona === "concise" ? `Halo, ${effectiveName} di sini. Mau cek XAU/USD, berita, atau jurnal?` : `Halo! ${effectiveName} di sini. Santai aja, ada yang mau dicek hari ini?`,
			mode: "OFFLINE_LOCAL",
			routeType: "SMALL_TALK",
			detectedAgentName: detectedRename,
			workflowTrace: [],
			revisionTriggered: false,
			activeProviders: [],
			totalLatencyMs: Math.max(1, Date.now() - startedAt)
		};
	}
	if (syncNeed.intentKind === "OUT_OF_SCOPE") return {
		content: isEn ? `Honestly, I don't know about that — it's not in my notes or memory.` : `Jujur aku nggak tahu soal itu, belum ada di catatan atau ingatanku nih.`,
		mode: "OFFLINE_LOCAL",
		routeType: "OUT_OF_SCOPE",
		workflowTrace: [],
		revisionTriggered: false,
		activeProviders: [],
		totalLatencyMs: Math.max(1, Date.now() - startedAt)
	};
	const { context } = buildAgentDeskContext(params.trades, params.settings, params.language, { message: params.message });
	const liveQuote = context.liveMarketQuote?.xauusd || null;
	if (syncNeed.intentKind === "LIVE_PRICE_CHECK") {
		const timeStr = formatReadableQuoteTime(liveQuote?.fetchedAt || liveQuote?.barTimeIso);
		const srcLabel = formatPriceSourceLabel(liveQuote?.source);
		const changeStr = typeof liveQuote?.changePct15m === "number" && Number.isFinite(liveQuote.changePct15m) ? ` (${liveQuote.changePct15m >= 0 ? "+" : ""}${liveQuote.changePct15m.toFixed(2)}% di 15m terakhir)` : "";
		const changeStrEn = typeof liveQuote?.changePct15m === "number" && Number.isFinite(liveQuote.changePct15m) ? ` (${liveQuote.changePct15m >= 0 ? "+" : ""}${liveQuote.changePct15m.toFixed(2)}% over last 15m)` : "";
		let content;
		if (liveQuote) {
			if (isEn) content = persona === "concise" ? `XAU/USD is around **$${liveQuote.price}**${changeStrEn} (updated ${timeStr || "just now"} via ${srcLabel}).` : `XAU/USD is sitting around **$${liveQuote.price}**${changeStrEn}, last updated ${timeStr || "recently"} from ${srcLabel}. Want me to check today's news direction too?`;
			else if (persona === "concise") content = `Harga XAU/USD sekarang di sekitar **$${liveQuote.price}**${changeStr} (update ${timeStr || "terbaru"}, ${srcLabel}).`;
			else if (persona === "mentor") content = `XAU/USD saat ini bergerak di sekitar **$${liveQuote.price}**${changeStr}, berdasarkan update ${timeStr ? `pukul ${timeStr}` : "terbaru"} dari ${srcLabel}. Pastikan tetap sabar menunggu area valid sebelum ambil keputusan ya.`;
			else content = `Harga emas (XAU/USD) sekarang lagi di sekitar **$${liveQuote.price}**${changeStr} nih — update terakhir ${timeStr ? `jam ${timeStr}` : "barusan"} dari ${srcLabel}. Mau sekalian aku cekin arah beritanya hari ini?`;
		} else content = isEn ? `I don't have a fresh XAU/USD quote cached on this device yet. Once your connection is back, I'll pull the live price right away.` : `Aku belum dapat angka live XAU/USD terbaru di perangkat nih. Pastikan internet aktif dan Mode Offline mati ya, nanti langsung aku tarikkan harganya.`;
		return {
			content,
			mode: "OFFLINE_LOCAL",
			routeType: "LIVE_PRICE_CHECK",
			workflowTrace: [],
			revisionTriggered: false,
			activeProviders: [],
			totalLatencyMs: Math.max(1, Date.now() - startedAt)
		};
	}
	const journal = context.journal || {};
	const jSum = journal.summary || {};
	const macro = context.macroNews || null;
	const fund = context.fundamentalGold || null;
	const sym = params.settings.currencySymbol || "$";
	const q = params.message.toLowerCase();
	const asksMonteCarlo = /\b(monte\s?carlo|simulasi\s+trade)\b/i.test(q);
	const asksCompounding = /\b(compound|compounding|gulung\s+modal|growth\s+plan)\b/i.test(q);
	const asksGrowthDelta = /\b(grow|growth|pertumbuhan|selisih|beda|perbandingan)\b/i.test(q) && !/\b(news|berita|fomc|cpi|nfp|dxy|harga|price|spot)\b/i.test(q);
	const explicitMarketNewsCue = /\b(news|berita|makro|macro|fundamental|spike|sweep|arah|fomc|cpi|nfp|jolts|ism|adp|claims|jobless|kalender|jadwal|dxy|bearish|bullish|market|pasar|kemana|ke mana|cycle|siklus|confluence|astronacci|seasonality|smc)\b/i.test(q);
	const asksJournal = asksGrowthDelta || /\b(jurnal|journal|trade|win|profit|loss|rugi|drawdown|lot|risiko|risk|posisi|open|planned|evaluasi|kesalahan|sesi|equity|saldo|grow|growth|selisih|persen|strategi|hit\s*tp|hit\s*sl|manual|rasio|rr|disiplin)\b/i.test(q) || !explicitMarketNewsCue && /\b(kemarin|kemaren|tgl|tanggal)\b/i.test(q);
	const asksMacro = explicitMarketNewsCue || /\b(gold|emas|xau|xauusd|buy|sell|ambil)\b/i.test(q) && !asksJournal;
	if (asksMonteCarlo && !asksMacro) {
		const simpleMode = /\b(kurang\s+paham|bingung|simpel|sederhana|contoh)\b/i.test(q);
		return {
			content: isEn ? simpleMode ? `Think of **Monte Carlo** like tossing a weighted coin 1,000 times in different orders. Even with a 60% win rate, sometimes you hit 4 losses in a row. Monte Carlo shuffles your trade outcomes thousands of times in TradeVault so you can see the realistic best case (P95), middle outcome (P50), and worst streak (P5) before risking real money.` : `**Monte Carlo Simulation** in TradeVault's Risk & Simulation tab runs 1,000–10,000 randomized trade sequences using your Win Rate, Risk-Reward, and Risk %. It reveals your Median outcome (P50), Best Case (P95), Worst Case (P5), Profit Probability, and Average Max Drawdown so you know if your account can survive unlucky losing streaks.` : simpleMode ? `Bayangin **Monte Carlo** kayak uji coba lempar koin ribuan kali dengan urutan acak. Misalnya strategimu punya Win Rate 60%, kan tetap mungkin tuh apes kena kalah 4x beruntun dulu baru menang. Nah, Monte Carlo mengacak urutan menang-kalahmu sampai 1.000–10.000 skenario supaya kamu tahu: kalau lagi hoki (P95) jadi berapa, kalau standar (P50) berapa, dan kalau lagi apes banget (P5) akunmu masih kuat nahan drawdown atau nggak.` : `**Simulasi Monte Carlo** di menu Risiko & Simulasi TradeVault itu alat "uji stres" strategi kamu dengan mengacak urutan menang-kalah sebanyak 1.000 sampai 10.000 kali berdasarkan Win Rate, RR, dan Risiko %. Hasilnya nunjukin saldo tengah yang paling realistis (**Median P50**), skenario terbaik (**P95**), skenario terburuk saat kena losing streak (**P5**), peluang profit, dan rata-rata Max Drawdown. Kalau masih terasa ribet, bilang aja ya — nanti aku jelasin pakai analogi yang lebih simpel lagi!`,
			mode: "OFFLINE_LOCAL",
			routeType: "FULL_OFFICE",
			workflowTrace: [],
			revisionTriggered: false,
			activeProviders: [],
			totalLatencyMs: Math.max(1, Date.now() - startedAt)
		};
	}
	if (asksCompounding && !asksMacro) return {
		content: isEn ? `In TradeVault's **Compounding Calculator**, there are two modes: **Compounding** (profits stay in your balance so each period's % grows on a larger equity: \`Final = Capital × (1 + r)^n\`) and **Fixed / Withdrawn** (you withdraw profits each period, so profit stays flat based on initial capital). Tell me your starting capital, % target per period, and number of days/periods if you want me to calculate a scenario!` : `Di fitur **Kalkulator Compounding** TradeVault ada 2 mode: **Compounding (Gulung Modal)** di mana profit dibiarkan di akun sehingga target % berikutnya dihitung dari saldo yang makin besar (\`Modal × (1 + r)^n\`), dan **Profit Tetap / Ditarik** di mana profit tiap periode ditarik keluar sehingga pertumbuhan selalu dihitung dari modal awal. Kalau mau aku hitungkan skenario modal + % per hari + jumlah harinya, sebutin aja angkanya ya!`,
		mode: "OFFLINE_LOCAL",
		routeType: "FULL_OFFICE",
		workflowTrace: [],
		revisionTriggered: false,
		activeProviders: [],
		totalLatencyMs: Math.max(1, Date.now() - startedAt)
	};
	const paragraphs = [];
	let directionClarity = "INFO_ONLY";
	let directionLabel = effectiveName;
	let spikeWarning = "-";
	const riskReminder = jSum.isDailyLossExceeded ? isEn ? "Daily loss limit reached — pause trading today." : "Batas rugi harian sudah tercapai — istirahat dulu hari ini." : isEn ? `Equity ${sym}${jSum.currentEquity ?? 0} · Standard risk ${params.settings.defaultRiskPercent}%/trade.` : `Ekuitas ${sym}${jSum.currentEquity ?? 0} · Risiko standar ${params.settings.defaultRiskPercent}%/trade.`;
	if (asksMacro) {
		const spotNote = liveQuote ? isEn ? `XAU/USD is currently around **$${liveQuote.price}**. ` : `Saat ini XAU/USD ada di sekitar **$${liveQuote.price}**. ` : "";
		if (macro) {
			const todayEvList = Array.isArray(macro.todayEvents) ? macro.todayEvents : [];
			if (todayEvList.length > 0) {
				const lines = todayEvList.slice(0, 5).map((ev) => {
					const valPart = ev.actual ? `Actual **${ev.actual}** (F: ${ev.forecast || "-"}, P: ${ev.previous || "-"})` : `F: ${ev.forecast || "-"} · P: ${ev.previous || "-"}`;
					return `- **${ev.localTime ? `${ev.localTime} ` : ""}${ev.title}** [${ev.impact}] — ${valPart}`;
				});
				paragraphs.push(isEn ? `Today's USD macro schedule (${macro.todayDateKey}):\n${lines.join("\n")}` : `Jadwal rilis USD hari ini (${macro.todayDateKey}):\n${lines.join("\n")}`);
			}
			const bias = macro.dominantBias;
			const dh = macro.dualHorizon;
			directionClarity = bias === "BUY" ? "BUY" : bias === "SELL" ? "SELL" : "WAIT_MIXED";
			directionLabel = bias === "BUY" ? isEn ? "Leans BUY" : "Condong BUY" : bias === "SELL" ? isEn ? "Leans SELL" : "Condong SELL" : isEn ? "Wait / Mixed" : "Tunggu / 2 Arah";
			const biasSentence = bias === "SELL" ? isEn ? `From your latest Trade News snapshot, gold leans **downward (SELL)** (Sell ${macro.sellProbability ?? "-"}% vs Buy ${macro.buyProbability ?? "-"}%).` : `Dari data berita terakhir, emas lagi condong **turun (SELL)** (peluang Sell ${macro.sellProbability ?? "-"}% vs Buy ${macro.buyProbability ?? "-"}%).` : bias === "BUY" ? isEn ? `From your latest Trade News snapshot, gold leans **upward (BUY)** (Buy ${macro.buyProbability ?? "-"}% vs Sell ${macro.sellProbability ?? "-"}%).` : `Dari data berita terakhir, emas lagi condong **naik (BUY)** (peluang Buy ${macro.buyProbability ?? "-"}% vs Sell ${macro.sellProbability ?? "-"}%).` : isEn ? `News sentiment is currently **mixed**, so waiting for cleaner confirmation is safer.` : `Sentimen beritanya lagi **campuran (belum satu arah)**, jadi lebih aman tunggu konfirmasi yang jelas dulu.`;
			let spikeSentence = "";
			if (dh) {
				const isTwoWay = dh.movementType === "TWO_WAY_SWEEP_FIRST";
				spikeWarning = isTwoWay ? isEn ? "2-Way Sweep First risk at release" : "Rawan sapuan 2 arah di menit awal rilis" : isEn ? "1-Way direct impulse pattern" : "Pola dorongan 1 arah";
				if (isTwoWay) spikeSentence = isEn ? ` Heads up though — it shows a **2-way sweep** pattern, meaning price can fake out first in the opening 5 minutes before following the real move after minute 15.` : ` Tapi hati-hati ya, polanya rawan **gerak 2 arah / tipuan dulu** di 5 menit awal rilis, baru arah aslinya kelihatan lebih jelas setelah menit ke-15.`;
				else if (dh.initialCatalystBias === "SELL") spikeSentence = isEn ? ` Initial catalyst points to a sharp drop first (not a blind buy dip).` : ` Katalis awalnya juga cenderung bikin harga nyentak turun dulu, jadi jangan asal lawan arah.`;
				else if (dh.initialCatalystBias === "BUY") spikeSentence = isEn ? ` Initial catalyst favors an upward push.` : ` Katalis awalnya cenderung mendorong harga naik duluan.`;
			}
			const fundSentence = fund ? isEn ? ` Bigger-picture Fundamental Gold is **${fund.overallBias}** (1D ${fund.horizons?.daily1D?.bias || "-"}, 1W ${fund.horizons?.weekly1W?.bias || "-"}).` : ` Dari sisi Fundamental Emas, gambaran besarnya juga masih **${fund.overallBias}** (harian ${fund.horizons?.daily1D?.bias || "-"}, mingguan ${fund.horizons?.weekly1W?.bias || "-"}).` : "";
			paragraphs.push(`${spotNote}${biasSentence}${spikeSentence}${fundSentence}`);
		} else if (fund) paragraphs.push(isEn ? `${spotNote}Fundamental Gold currently reads **${fund.overallBias}** (1D ${fund.horizons?.daily1D?.bias || "-"}, 1W ${fund.horizons?.weekly1W?.bias || "-"}).` : `${spotNote}Untuk Fundamental Emas saat ini kecenderungannya **${fund.overallBias}** (harian ${fund.horizons?.daily1D?.bias || "-"}, mingguan ${fund.horizons?.weekly1W?.bias || "-"}).`);
		else paragraphs.push(isEn ? `${spotNote}There isn't a cached Trade News snapshot on this device yet — open Trade News once while online so I can keep it updated for you.` : `${spotNote}Belum ada data berita terbaru yang tersimpan di perangkat ini. Coba buka menu Berita Trading sekali saat online biar aku bisa baca konteks lengkapnya ya.`);
	}
	if (asksJournal) {
		const gc = journal.growthComparison || null;
		const fp = journal.focusedPeriod || null;
		if (asksGrowthDelta && gc) {
			const signDelta = gc.todayCumulativeGainDeltaPct >= 0 ? "+" : "";
			const signComp = gc.todayCompoundedReturnPct >= 0 ? "+" : "";
			const signPnl = gc.todayNetProfit >= 0 ? "+" : "";
			paragraphs.push(isEn ? `Comparing your cumulative growth up to yesterday (**${gc.beforeTodayCumulativeGainPct}%**, equity ${sym}${gc.beforeTodayEquity}) vs today (**${gc.currentTotalGainPct}%**, equity ${sym}${gc.currentEquity}): today's **${gc.todayClosedTradesCount}** closed trade(s) (${signPnl}${sym}${gc.todayNetProfit}) changed your total cumulative growth by **${signDelta}${gc.todayCumulativeGainDeltaPct}%** (or **${signComp}${gc.todayCompoundedReturnPct}%** daily return relative to yesterday's closing equity).` : `Perbandingan total growth jurnalmu sampai kemarin (**${gc.beforeTodayCumulativeGainPct}%**, ekuitas ${sym}${gc.beforeTodayEquity}) dengan hari ini (**${gc.currentTotalGainPct}%**, ekuitas ${sym}${gc.currentEquity}): dari **${gc.todayClosedTradesCount}** trade selesai hari ini (${signPnl}${sym}${gc.todayNetProfit}), **selisih total persen growth-nya adalah ${signDelta}${gc.todayCumulativeGainDeltaPct}%** (atau **${signComp}${gc.todayCompoundedReturnPct}%** jika dihitung sebagai return harian terhadap ekuitas penutupan kemarin).`);
		} else if (fp && fp.matchedFrom === "current_message") {
			const signNet = fp.totalNetProfit >= 0 ? "+" : "";
			const ct = fp.closeTypeCounts || {};
			const manualTotal = (ct.manualProfit ?? 0) + (ct.manualLoss ?? 0) + (ct.manualBE ?? 0);
			paragraphs.push(fp.tradesCount === 0 ? isEn ? `For **${fp.label}** (${fp.startDate}${fp.endDate !== fp.startDate ? ` to ${fp.endDate}` : ""}), there are **0 closed trades** logged in your journal.` : `Untuk periode **${fp.label}** (${fp.startDate}${fp.endDate !== fp.startDate ? ` s/d ${fp.endDate}` : ""}), belum ada trade selesai yang tercatat di jurnalmu.` : isEn ? `For **${fp.label}**: **${fp.tradesCount}** closed trade(s) (${fp.wins}W / ${fp.losses}L / ${fp.breakeven}BE, Win Rate **${fp.winRatePct}%**), Net PnL **${signNet}${sym}${fp.totalNetProfit}** (Gross ${sym}${fp.totalGrossProfit}, Comm ${sym}${fp.totalCommission}, Swap ${sym}${fp.totalSwap}). Breakdown: Hit TP ${ct.hitTP ?? 0}, Hit SL ${ct.hitSL ?? 0}, Manual Close ${manualTotal}.` : `Rekap **${fp.label}**: ada **${fp.tradesCount}** trade selesai (${fp.wins} menang, ${fp.losses} kalah, ${fp.breakeven} BE · Win Rate **${fp.winRatePct}%**), total Net PnL **${signNet}${sym}${fp.totalNetProfit}** (Gross ${sym}${fp.totalGrossProfit}, Komisi ${sym}${fp.totalCommission}, Swap ${sym}${fp.totalSwap}). Detail eksekusi: Hit TP ${ct.hitTP ?? 0}x, Hit SL ${ct.hitSL ?? 0}x, Manual Close ${manualTotal}x.`);
		} else {
			const openList = Array.isArray(journal.openOrPlannedTrades) ? journal.openOrPlannedTrades : [];
			const topM = Array.isArray(journal.topMistakes) && journal.topMistakes.length > 0 ? journal.topMistakes[0] : null;
			const openNote = openList.length > 0 ? isEn ? ` You currently have **${openList.length}** open/planned position(s).` : ` Saat ini ada **${openList.length}** posisi aktif/rencana yang masih jalan.` : "";
			const mistakeNote = topM ? isEn ? ` Most common slip to watch: **${topM.tag}** (${topM.count}x).` : ` Catatan yang paling sering kejadian: **${topM.tag}** (${topM.count}x).` : "";
			const riskNote = jSum.isDailyLossExceeded ? isEn ? ` Note: your daily loss limit is already hit today, better sit out.` : ` Ingat ya, batas rugi harian sudah kena — lebih bijak stop entry dulu hari ini.` : "";
			paragraphs.push(isEn ? `On your journal: **${jSum.closedTradesCount ?? 0}** closed trades, Win Rate **${jSum.winRatePct ?? 0}%**, Profit Factor **${jSum.profitFactor ?? 0}**, Net PnL **${sym}${jSum.totalNetProfit ?? 0}** (Total Growth ${jSum.totalGainPercent ?? 0}%, Max DD ${jSum.maxDrawdownPercent ?? 0}%).${openNote}${mistakeNote}${riskNote}` : `Untuk jurnalmu, dari **${jSum.closedTradesCount ?? 0}** trade selesai, Win Rate ada di **${jSum.winRatePct ?? 0}%** dengan Profit Factor **${jSum.profitFactor ?? 0}** dan Net PnL **${sym}${jSum.totalNetProfit ?? 0}** (Total Growth ${jSum.totalGainPercent ?? 0}%, Max DD ${jSum.maxDrawdownPercent ?? 0}%).${openNote}${mistakeNote}${riskNote}`);
		}
	}
	if (paragraphs.length === 0) return buildFirstPersonUnavailableReply({
		language: params.language,
		persona,
		agentName: effectiveName,
		startedAt
	});
	return {
		content: paragraphs.join("\n\n"),
		mode: "OFFLINE_LOCAL",
		routeType: "FULL_OFFICE",
		actionCard: {
			directionClarity,
			directionLabel,
			spikeWarning,
			riskReminder
		},
		workflowTrace: [{
			stepNumber: 1,
			role: "OFFLINE_ENGINE",
			divisionName: `${effectiveName} (Lokal)`,
			provider: "offline",
			model: "human-local-v3",
			action: isEn ? "Local Assistant Summary" : "Ringkasan Lokal Natural",
			status: "fallback",
			summary: isEn ? "Replied naturally from synced device data." : "Dijawab natural dari data terbaru di perangkat.",
			latencyMs: Math.max(1, Date.now() - startedAt)
		}],
		revisionTriggered: false,
		activeProviders: ["Offline Local"],
		totalLatencyMs: Math.max(1, Date.now() - startedAt)
	};
}
async function sendAgentDeskChatMessage(params) {
	const isOfflineMode = isNewsCycleOfflineMode();
	const isNavigatorOnline = typeof navigator !== "undefined" ? navigator.onLine !== false : true;
	if (isOfflineMode || !isNavigatorOnline) return buildOfflineAgentDeskReply({
		message: params.message,
		trades: params.trades,
		settings: params.settings,
		language: params.language,
		agentName: params.agentName,
		persona: params.persona,
		isCloudFallback: false
	});
	const syncNeed = classifyClientSyncNeed(params.message);
	if (syncNeed.needsPrice || syncNeed.needsMarket) await syncAgentDeskLiveContext({
		forcePrice: syncNeed.intentKind === "LIVE_PRICE_CHECK",
		syncMarketFeeds: syncNeed.needsMarket,
		language: params.language,
		onStatus: params.onSyncStatus
	});
	const compactHistory = params.history.filter((m) => !(m.role === "assistant" && /^(Server Multi-Agent AI sedang tidak terjangkau|Multi-Agent cloud desk is temporarily unreachable)/i.test(m.content.trim()))).slice(-10).map((m) => ({
		role: m.role,
		content: m.content.slice(0, 800)
	}));
	const { context } = buildAgentDeskContext(params.trades, params.settings, params.language, {
		message: params.message,
		history: compactHistory
	});
	const payload = {
		message: params.message.trim(),
		language: params.language,
		persona: params.persona || "casual",
		agentName: params.agentName || "Head Desk",
		history: compactHistory,
		context
	};
	const candidates = getApiEndpointCandidates("/api/agent-desk/chat");
	const requestTimeoutMs = syncNeed.intentKind === "LIVE_PRICE_CHECK" ? 7500 : 26e3;
	for (const url of candidates) {
		const res = await nativeAwarePostJson(url, payload, requestTimeoutMs);
		if (res.ok && res.json?.success && typeof res.json.answer === "string" && res.json.answer.trim()) {
			const incomingMemories = Array.isArray(res.json.newMemoryNotes) ? res.json.newMemoryNotes : [];
			if (incomingMemories.length > 0) addAgentMemoryNotes(incomingMemories);
			const routeRaw = String(res.json.routeType || "FULL_OFFICE");
			const routeType = routeRaw === "SMALL_TALK" || routeRaw === "OUT_OF_SCOPE" || routeRaw === "LIVE_PRICE_CHECK" || routeRaw === "DIRECT_FOLLOWUP" ? routeRaw : "FULL_OFFICE";
			const detectedAgentName = cleanClientExtractedName(res.json.detectedAgentName);
			return {
				content: res.json.answer.trim(),
				mode: "ONLINE_MULTI_AGENT",
				routeType,
				actionCard: res.json.actionCard,
				workflowTrace: Array.isArray(res.json.workflowTrace) ? res.json.workflowTrace : [],
				revisionTriggered: Boolean(res.json.revisionTriggered),
				activeProviders: Array.isArray(res.json.activeProviders) ? res.json.activeProviders : [],
				totalLatencyMs: Number(res.json.totalLatencyMs) || 0,
				detectedAgentName
			};
		}
		if (res.errorMessage) recordAppDiagnosticEvent("AI_DESK", `Agent chat request failed (${res.status || "network"})`, `${url}: ${res.errorMessage}`);
	}
	return buildOfflineAgentDeskReply({
		message: params.message,
		trades: params.trades,
		settings: params.settings,
		language: params.language,
		agentName: params.agentName,
		persona: params.persona,
		isCloudFallback: true
	});
}
function distillLocalFallbackFacts(messages) {
	const facts = [];
	for (const m of messages) if (m.role === "user") {
		const rename = extractClientNicknameRename(m.content);
		if (rename) facts.push({
			text: `User memanggil asisten dengan nama "${rename}".`,
			category: "preference"
		});
	}
	const lastAssistant = [...messages].reverse().find((m) => m.role === "assistant" && m.routeType !== "SMALL_TALK" && m.routeType !== "OUT_OF_SCOPE");
	if (lastAssistant) {
		const firstSentence = lastAssistant.content.replace(/\*\*/g, "").split(/\n|\.\s/)[0]?.trim();
		if (firstSentence && firstSentence.length >= 16) facts.push({
			text: `Pembahasan sesi sebelumnya: ${firstSentence.slice(0, 175)}.`,
			category: "general"
		});
	}
	return facts.slice(0, 3);
}
async function endAgentDeskSession(params) {
	const isEn = params.language === "en";
	if (!Array.isArray(params.messages) || params.messages.length === 0) {
		saveLastSessionDayKey(getTodayLocalDateKey());
		return {
			archivedCount: 0,
			savedMemoriesCount: loadAgentMemory().length,
			sessionSummary: isEn ? "Ready for a fresh New Day." : "Siap memulai hari baru."
		};
	}
	const isOfflineMode = isNewsCycleOfflineMode();
	const isNavigatorOnline = typeof navigator !== "undefined" ? navigator.onLine !== false : true;
	const existingMemories = loadAgentMemory();
	if (!isOfflineMode && isNavigatorOnline) {
		const compactHistory = params.messages.slice(-24).map((m) => ({
			role: m.role,
			content: m.content.slice(0, 600)
		}));
		const payload = {
			language: params.language,
			history: compactHistory,
			existingMemories: existingMemories.map((m) => m.text)
		};
		const candidates = getApiEndpointCandidates("/api/agent-desk/end-session");
		for (const url of candidates) try {
			const res = await nativeAwarePostJson(url, payload, 15e3);
			if (res.ok && res.json?.success) {
				const facts = Array.isArray(res.json.memoryFacts) ? res.json.memoryFacts : [];
				const nextMemories = addAgentMemoryNotes(facts);
				const summary = String(res.json.sessionSummary || (isEn ? "Previous session distilled into long-term memory." : "Sesi sebelumnya diringkas ke memori asisten."));
				saveSessionArchiveEntry(summary, params.messages.length);
				saveLastSessionDayKey(getTodayLocalDateKey());
				return {
					archivedCount: facts.length,
					savedMemoriesCount: nextMemories.length,
					sessionSummary: summary
				};
			}
		} catch {}
	}
	const localFacts = distillLocalFallbackFacts(params.messages);
	const nextMemories = addAgentMemoryNotes(localFacts);
	const fallbackSummary = isEn ? `Session (${params.messages.length} msgs) archived locally.` : `Sesi (${params.messages.length} pesan) diringkas & disimpan lokal.`;
	saveSessionArchiveEntry(fallbackSummary, params.messages.length);
	saveLastSessionDayKey(getTodayLocalDateKey());
	return {
		archivedCount: localFacts.length,
		savedMemoriesCount: nextMemories.length,
		sessionSummary: fallbackSummary
	};
}
// src/components/ai/AgentDeskView.tsx
/**
* @license
* SPDX-License-Identifier: Apache-2.0
*
* Tanya AI — Customizable Messenger UI (WhatsApp / Instagram DM style)
* Powered by TradeVault's Multi-Agent Office (Boss Gemini + Groq + OpenRouter)
* with full offline local fallback & zero raw-data clutter.
*/
var import_jsx_runtime = require_jsx_runtime();
function loadStoredMessages() {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return [];
	try {
		const raw = window.localStorage.getItem(AGENT_DESK_CHAT_STORAGE_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		return Array.isArray(parsed) ? parsed.slice(-60) : [];
	} catch {
		return [];
	}
}
function saveStoredMessages(messages) {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return;
	try {
		window.localStorage.setItem(AGENT_DESK_CHAT_STORAGE_KEY, JSON.stringify(messages.slice(-60)));
	} catch {}
}
function formatChatTime(iso) {
	try {
		const d = new Date(iso);
		if (Number.isNaN(d.getTime())) return "";
		return d.toLocaleTimeString([], {
			hour: "2-digit",
			minute: "2-digit",
			hour12: false
		});
	} catch {
		return "";
	}
}
function getAgentInitials(name) {
	const parts = name.trim().split(/\s+/).filter(Boolean);
	if (parts.length === 0) return "AI";
	if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
	return (parts[0][0] + parts[1][0]).toUpperCase();
}
/**
* Safe inline markdown renderer (bold **text** & line breaks) using pure React nodes.
*/
function renderSafeRichText(text) {
	const lines = text.split("\n");
	return lines.map((line, lineIdx) => {
		const parts = line.split(/(\*\*[^*]+\*\*)/g);
		return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_react.Fragment, { children: [parts.map((segment, segIdx) => {
			if (segment.startsWith("**") && segment.endsWith("**") && segment.length > 4) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
				className: "font-semibold",
				children: segment.slice(2, -2)
			}, segIdx);
			return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_react.Fragment, { children: segment }, segIdx);
		}), lineIdx < lines.length - 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("br", {})] }, lineIdx);
	});
}
var AgentDeskView = ({ trades, settings, isActive = true }) => {
	const { language, tr } = useLanguage();
	const { theme } = useTheme();
	const isDark = theme === "dark";
	const [messages, setMessages] = (0, import_react.useState)(() => loadStoredMessages());
	const [input, setInput] = (0, import_react.useState)("");
	const [isSending, setIsSending] = (0, import_react.useState)(false);
	const [isEndingSession, setIsEndingSession] = (0, import_react.useState)(false);
	const [syncStatusText, setSyncStatusText] = (0, import_react.useState)(null);
	const [sessionNotice, setSessionNotice] = (0, import_react.useState)(null);
	const [memoryItems, setMemoryItems] = (0, import_react.useState)(() => loadAgentMemory());
	const [expandedTraceIds, setExpandedTraceIds] = (0, import_react.useState)({});
	const [chatTheme, setChatTheme] = (0, import_react.useState)(() => loadAgentChatTheme(isDark));
	const [isCustomizeOpen, setIsCustomizeOpen] = (0, import_react.useState)(false);
	const [uploadError, setUploadError] = (0, import_react.useState)(null);
	const messagesEndRef = (0, import_react.useRef)(null);
	const textareaRef = (0, import_react.useRef)(null);
	const avatarInputRef = (0, import_react.useRef)(null);
	const wallpaperInputRef = (0, import_react.useRef)(null);
	const lastBgSyncRef = (0, import_react.useRef)(0);
	const rolloverCheckedRef = (0, import_react.useRef)(false);
	const { absorbedSummary } = (0, import_react.useMemo)(() => buildAgentDeskContext(trades, settings, language), [
		trades,
		settings,
		language,
		messages.length,
		syncStatusText,
		memoryItems.length
	]);
	const userContrast = (0, import_react.useMemo)(() => getContrastPalette(chatTheme.userBubbleColor), [chatTheme.userBubbleColor]);
	const agentContrast = (0, import_react.useMemo)(() => getContrastPalette(chatTheme.agentBubbleColor), [chatTheme.agentBubbleColor]);
	const bgContrast = (0, import_react.useMemo)(() => chatTheme.wallpaperDataUrl ? {
		text: "#F8FAFC",
		muted: "rgba(248, 250, 252, 0.78)",
		isLightSurface: false
	} : getContrastPalette(chatTheme.bgColor), [chatTheme.bgColor, chatTheme.wallpaperDataUrl]);
	(0, import_react.useEffect)(() => {
		saveStoredMessages(messages);
	}, [messages]);
	(0, import_react.useEffect)(() => {
		if (isActive) messagesEndRef.current?.scrollIntoView({
			behavior: "smooth",
			block: "end"
		});
	}, [
		messages.length,
		isSending,
		isActive
	]);
	(0, import_react.useEffect)(() => {
		if (!isActive) return;
		if (absorbedSummary.isOfflineMode || !absorbedSummary.isNavigatorOnline) return;
		const now = Date.now();
		if (now - lastBgSyncRef.current < 6e4) return;
		lastBgSyncRef.current = now;
		syncAgentDeskLiveContext({
			forcePrice: false,
			syncMarketFeeds: false,
			language,
			onStatus: setSyncStatusText
		});
	}, [
		isActive,
		absorbedSummary.isOfflineMode,
		absorbedSummary.isNavigatorOnline,
		language
	]);
	(0, import_react.useEffect)(() => {
		if (!isActive || rolloverCheckedRef.current) return;
		rolloverCheckedRef.current = true;
		const today = getTodayLocalDateKey();
		const lastDay = loadLastSessionDayKey();
		const stored = loadStoredMessages();
		const lastMsgDay = stored.length > 0 && stored[stored.length - 1]?.createdAt ? getTodayLocalDateKey(new Date(stored[stored.length - 1].createdAt)) : null;
		if (stored.length > 0 && (lastDay && lastDay !== today || !lastDay && lastMsgDay && lastMsgDay !== today)) (async () => {
			setIsEndingSession(true);
			try {
				const result = await endAgentDeskSession({
					messages: stored,
					language
				});
				setMessages([]);
				setExpandedTraceIds({});
				saveStoredMessages([]);
				setMemoryItems(loadAgentMemory());
				setSessionNotice(language === "en" ? `New Day started · Previous session archived (${result.savedMemoriesCount} memories kept).` : `Hari baru dimulai · Sesi sebelumnya diarsipkan (${result.savedMemoriesCount} catatan memori aktif).`);
			} finally {
				setIsEndingSession(false);
			}
		})();
		else if (!lastDay) saveLastSessionDayKey(today);
	}, [isActive, language]);
	const updateChatTheme = (patch) => {
		setChatTheme((prev) => {
			const next = {
				...prev,
				...patch
			};
			saveAgentChatTheme(next);
			return next;
		});
	};
	const handleResetTheme = () => {
		const fresh = resetAgentChatTheme(isDark);
		setChatTheme(fresh);
		setUploadError(null);
	};
	const handleAvatarUpload = async (e) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		setUploadError(null);
		try {
			const dataUrl = await compressImageFileToDataUrl(file, {
				maxDim: 160,
				quality: .82,
				squareCrop: true
			});
			updateChatTheme({ avatarDataUrl: dataUrl });
		} catch (err) {
			setUploadError(err instanceof Error ? err.message : tr("Gagal memuat foto.", "Failed to load photo."));
		}
	};
	const handleWallpaperUpload = async (e) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;
		setUploadError(null);
		try {
			const dataUrl = await compressImageFileToDataUrl(file, {
				maxDim: 900,
				quality: .72,
				squareCrop: false
			});
			updateChatTheme({ wallpaperDataUrl: dataUrl });
		} catch (err) {
			setUploadError(err instanceof Error ? err.message : tr("Gagal memuat wallpaper.", "Failed to load wallpaper."));
		}
	};
	const quickPrompts = (0, import_react.useMemo)(() => language === "en" ? [
		"Where is live XAU/USD price right now?",
		"What is today’s market direction? Will it spike first?",
		"Check my journal performance & active risk right now",
		"Are my open positions aligned with today’s news?"
	] : [
		"Harga XAUUSD saat ini di angka berapa?",
		"Hari ini market mau kemana? Bakal spike dulu ga?",
		"Cek perkembangan jurnal & risiko akun saya sekarang",
		"Posisi aktif saya aman ga sama berita hari ini?"
	], [language]);
	const handleSend = async (overrideText) => {
		const text = (overrideText ?? input).trim();
		if (!text || isSending || isEndingSession) return;
		setSessionNotice(null);
		const userMsg = {
			id: `u-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
			role: "user",
			content: text,
			createdAt: (/* @__PURE__ */ new Date()).toISOString()
		};
		const nextHistory = [...messages, userMsg];
		setMessages(nextHistory);
		saveLastSessionDayKey(getTodayLocalDateKey());
		setInput("");
		setIsSending(true);
		if (textareaRef.current) textareaRef.current.style.height = "auto";
		try {
			const reply = await sendAgentDeskChatMessage({
				message: text,
				history: messages,
				trades,
				settings,
				language,
				persona: chatTheme.persona,
				agentName: chatTheme.agentName,
				onSyncStatus: setSyncStatusText
			});
			if (reply.detectedAgentName) updateChatTheme({ agentName: reply.detectedAgentName });
			setMemoryItems(loadAgentMemory());
			const assistantMsg = {
				id: `a-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
				role: "assistant",
				createdAt: (/* @__PURE__ */ new Date()).toISOString(),
				...reply
			};
			setMessages((prev) => [...prev, assistantMsg]);
		} catch {
			const fallbackErr = {
				id: `e-${Date.now()}`,
				role: "assistant",
				createdAt: (/* @__PURE__ */ new Date()).toISOString(),
				mode: "OFFLINE_LOCAL",
				content: tr("Maaf, saat ini saya belum bisa memberikan jawaban yang Anda mau. Coba kirim ulang sebentar lagi ya.", "Sorry, I’m unable to give you the answer you’re looking for right now. Please try again in a moment.")
			};
			setMessages((prev) => [...prev, fallbackErr]);
		} finally {
			setSyncStatusText(null);
			setIsSending(false);
		}
	};
	const handleKeyDown = (e) => {
		if (e.key === "Enter" && !e.shiftKey) {
			e.preventDefault();
			handleSend();
		}
	};
	const handleClearChat = () => {
		setMessages([]);
		setExpandedTraceIds({});
		saveStoredMessages([]);
	};
	const handleEndSession = async () => {
		if (messages.length === 0 || isSending || isEndingSession) return;
		setIsEndingSession(true);
		try {
			const result = await endAgentDeskSession({
				messages,
				language
			});
			setMessages([]);
			setExpandedTraceIds({});
			saveStoredMessages([]);
			setMemoryItems(loadAgentMemory());
			setSessionNotice(tr(`Sesi diakhiri · Intisari disimpan ke memori offline (${result.savedMemoriesCount} catatan).`, `Session ended · Key facts saved to offline memory (${result.savedMemoriesCount} total).`));
		} finally {
			setIsEndingSession(false);
		}
	};
	const toggleTrace = (id) => {
		setExpandedTraceIds((prev) => ({
			...prev,
			[id]: !prev[id]
		}));
	};
	const isOfflineNow = absorbedSummary.isOfflineMode || !absorbedSummary.isNavigatorOnline;
	const statusLine = isEndingSession ? tr("menyimpan memori sesi...", "saving session memory...") : isSending ? tr("sedang mengetik...", "typing...") : syncStatusText ? syncStatusText : isOfflineNow ? tr("mode offline (data lokal)", "offline mode (local data)") : chatTheme.agentSubtitle || tr("online", "online");
	const renderAvatar = (sizeClass = "h-9 w-9", textClass = "text-xs") => chatTheme.avatarDataUrl ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("img", {
		src: chatTheme.avatarDataUrl,
		alt: chatTheme.agentName,
		className: `${sizeClass} rounded-full object-cover shrink-0 border border-black/10 dark:border-white/15`
	}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		className: `${sizeClass} rounded-full shrink-0 flex items-center justify-center font-bold ${textClass} border border-black/10 dark:border-white/15 select-none`,
		style: {
			backgroundColor: chatTheme.userBubbleColor,
			color: userContrast.text
		},
		children: getAgentInitials(chatTheme.agentName)
	});
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "max-w-4xl mx-auto w-full h-[calc(100dvh-124px)] sm:h-[calc(100dvh-104px)] min-h-[480px] flex flex-col rounded-2xl overflow-hidden border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] shadow-xs",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "shrink-0 px-3.5 sm:px-4 py-2.5 bg-white dark:bg-[#101318] border-b border-[#E4E4E7] dark:border-[#20252D] flex items-center justify-between gap-3 z-10",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: () => {
						setMemoryItems(loadAgentMemory());
						setIsCustomizeOpen(true);
					},
					className: "flex items-center gap-3 min-w-0 text-left group cursor-pointer focus-visible:outline-none",
					title: tr("Ketuk untuk kustom profil, memori & tema chat", "Tap to customize profile, memory & theme"),
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative shrink-0",
						children: [renderAvatar("h-10 w-10", "text-xs"), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full ring-2 ring-white dark:ring-[#101318] ${isOfflineNow ? "bg-[#94A3B8]" : "bg-[#10B981]"}` })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "flex items-center gap-1.5",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-sm font-semibold text-[#0F172A] dark:text-[#F2F4F7] truncate group-hover:underline decoration-[#94A3B8]",
								children: chatTheme.agentName
							})
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: `text-[11px] truncate ${isSending || syncStatusText || isEndingSession ? "text-[#059669] dark:text-[#34D399] font-medium" : "text-[#64748B] dark:text-[#929BA9]"}`,
							children: statusLine
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-1.5 shrink-0",
					children: [
						isOfflineNow && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F4F4F5] dark:bg-[#161B24] text-[10px] font-medium text-[#64748B] dark:text-[#929BA9]",
							title: tr("Menggunakan data lokal perangkat", "Using device local data"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, { className: "h-3 w-3" }), tr("Offline", "Offline")]
						}),
						messages.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							disabled: isSending || isEndingSession,
							onClick: () => void handleEndSession(),
							className: "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-[#E4E4E7] dark:border-[#20252D] text-[11px] font-medium text-[#0F172A] dark:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161B24] disabled:opacity-40 transition-colors cursor-pointer",
							title: tr("Akhiri sesi hari ini, simpan intisari ke memori offline & mulai kanvas hari baru", "End today’s session, save key facts to offline memory & start a fresh day"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sun, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Akhiri Sesi", "New Day") })]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => {
								setMemoryItems(loadAgentMemory());
								setIsCustomizeOpen(true);
							},
							className: "inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full border border-[#E4E4E7] dark:border-[#20252D] text-[11px] font-medium text-[#0F172A] dark:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161B24] transition-colors cursor-pointer",
							title: tr("Kustomisasi Tampilan & Memori AI", "Customize Chat & Memory"),
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Palette, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "hidden sm:inline",
								children: tr("Tema", "Theme")
							})]
						})
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "relative flex-1 overflow-y-auto px-3 sm:px-5 py-4 space-y-2.5",
				style: {
					backgroundColor: chatTheme.bgColor,
					backgroundImage: chatTheme.wallpaperDataUrl ? `url(${chatTheme.wallpaperDataUrl})` : void 0,
					backgroundSize: "cover",
					backgroundPosition: "center"
				},
				children: [chatTheme.wallpaperDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "pointer-events-none fixed sm:absolute inset-0 z-0",
					style: { backgroundColor: `rgba(0, 0, 0, ${chatTheme.wallpaperDim / 100})` }
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative z-10 flex flex-col min-h-full space-y-2.5",
					children: [
						sessionNotice && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "mx-auto max-w-md w-full px-3 py-1.5 rounded-full bg-black/25 backdrop-blur-xs text-[11px] text-white flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "truncate",
								children: sessionNotice
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setSessionNotice(null),
								className: "shrink-0 opacity-75 hover:opacity-100 cursor-pointer",
								"aria-label": tr("Tutup notifikasi", "Dismiss notice"),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3 w-3" })
							})]
						}),
						messages.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "my-auto py-8 flex flex-col items-center text-center max-w-md mx-auto space-y-4",
							children: [
								renderAvatar("h-16 w-16", "text-lg"),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
											className: "text-base font-semibold",
											style: { color: bgContrast.text },
											children: chatTheme.agentName
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs leading-relaxed px-2",
											style: { color: bgContrast.muted },
											children: tr("Asisten pribadi TradeVault siap sedia. Sapa santai, cek harga XAUUSD live, atau tanya arah berita & jurnal — semua data disinkronkan otomatis dengan memori jangka panjang.", "Your TradeVault personal assistant is standing by. Chat casually, check live XAUUSD quotes, or analyze news & your journal — with auto-synced data & persistent memory.")
										}),
										memoryItems.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] pt-0.5",
											style: { color: bgContrast.muted },
											children: tr(`${memoryItems.length} catatan memori aktif dari sesi sebelumnya.`, `${memoryItems.length} persistent memories active from previous sessions.`)
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "w-full grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2",
									children: quickPrompts.map((prompt, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										disabled: isSending,
										onClick: () => void handleSend(prompt),
										className: "text-left px-3.5 py-2.5 rounded-2xl text-xs leading-snug transition-transform active:scale-[0.98] cursor-pointer shadow-xs border",
										style: {
											backgroundColor: chatTheme.agentBubbleColor,
											color: agentContrast.text,
											borderColor: agentContrast.isLightSurface ? "rgba(15, 23, 42, 0.08)" : "rgba(255, 255, 255, 0.1)"
										},
										children: prompt
									}, idx))
								})
							]
						}) : messages.map((msg) => {
							const isUser = msg.role === "user";
							const palette = isUser ? userContrast : agentContrast;
							const bubbleBg = isUser ? chatTheme.userBubbleColor : chatTheme.agentBubbleColor;
							const hasTrace = !isUser && chatTheme.showDivisionTrace && Array.isArray(msg.workflowTrace) && msg.workflowTrace.length > 0;
							const traceOpen = Boolean(expandedTraceIds[msg.id]);
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: `flex items-end gap-2 ${isUser ? "justify-end" : "justify-start"}`,
								children: [!isUser && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "mb-1 shrink-0",
									children: renderAvatar("h-7 w-7", "text-[10px]")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: `max-w-[84%] sm:max-w-[74%] px-3.5 py-2.5 shadow-xs ${isUser ? "rounded-2xl rounded-br-md" : "rounded-2xl rounded-bl-md"}`,
									style: {
										backgroundColor: bubbleBg,
										color: palette.text,
										border: palette.isLightSurface ? "1px solid rgba(15, 23, 42, 0.07)" : "1px solid rgba(255, 255, 255, 0.08)"
									},
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[13px] sm:text-[13.5px] leading-relaxed break-words whitespace-pre-wrap",
											children: renderSafeRichText(msg.content)
										}),
										hasTrace && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-2 pt-1.5",
											style: { borderTop: `1px solid ${palette.isLightSurface ? "rgba(15, 23, 42, 0.1)" : "rgba(255, 255, 255, 0.12)"}` },
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => toggleTrace(msg.id),
												className: "inline-flex items-center gap-1 text-[10.5px] font-medium cursor-pointer opacity-80 hover:opacity-100",
												style: { color: palette.muted },
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Sparkles, { className: "h-3 w-3" }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: msg.routeType === "SMALL_TALK" ? tr("Mode Asisten", "Assistant Mode") : msg.routeType === "OUT_OF_SCOPE" ? tr("Batas Ranah", "Scope Guard") : msg.routeType === "LIVE_PRICE_CHECK" ? tr("Harga Live", "Live Price") : msg.routeType === "DIRECT_FOLLOWUP" ? tr("Smart Direct", "Smart Direct") : tr(`Alur divisi (${msg.workflowTrace.length})${msg.revisionTriggered ? " · Revisi ACC" : ""}`, `Division trace (${msg.workflowTrace.length})${msg.revisionTriggered ? " · Revised" : ""}`) }),
													traceOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "h-3 w-3" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "h-3 w-3" })
												]
											}), traceOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "mt-1.5 space-y-1 text-[10.5px]",
												style: { color: palette.muted },
												children: msg.workflowTrace.map((step) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "leading-snug",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "font-semibold",
															style: { color: palette.text },
															children: [
																step.stepNumber,
																". ",
																step.divisionName
															]
														}),
														" ",
														"(",
														step.provider,
														" · ",
														step.latencyMs,
														"ms): ",
														step.summary
													]
												}, step.stepNumber))
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "mt-1 flex items-center justify-end gap-1 text-[10px] select-none",
											style: { color: palette.muted },
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatChatTime(msg.createdAt) }), isUser && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CheckCheck, { className: "h-3.5 w-3.5 opacity-85" })]
										})
									]
								})]
							}, msg.id);
						}),
						isSending && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-end gap-2 justify-start",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "mb-1 shrink-0",
								children: renderAvatar("h-7 w-7", "text-[10px]")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "px-4 py-3 rounded-2xl rounded-bl-md shadow-xs inline-flex items-center gap-1.5",
								style: {
									backgroundColor: chatTheme.agentBubbleColor,
									color: agentContrast.text,
									border: agentContrast.isLightSurface ? "1px solid rgba(15, 23, 42, 0.07)" : "1px solid rgba(255, 255, 255, 0.08)"
								},
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-current opacity-60 animate-bounce [animation-delay:-0.25s]" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-current opacity-60 animate-bounce [animation-delay:-0.12s]" }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-1.5 w-1.5 rounded-full bg-current opacity-60 animate-bounce" })
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { ref: messagesEndRef })
					]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("form", {
				onSubmit: (e) => {
					e.preventDefault();
					handleSend();
				},
				className: "shrink-0 px-3 sm:px-4 py-2.5 bg-white dark:bg-[#101318] border-t border-[#E4E4E7] dark:border-[#20252D] flex items-end gap-2 z-10",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", {
					ref: textareaRef,
					rows: 1,
					value: input,
					onChange: (e) => {
						setInput(e.target.value);
						e.target.style.height = "auto";
						e.target.style.height = `${Math.min(110, e.target.scrollHeight)}px`;
					},
					onKeyDown: handleKeyDown,
					placeholder: tr(`Ketik pesan ke ${chatTheme.agentName}...`, `Message ${chatTheme.agentName}...`),
					className: "flex-1 resize-none max-h-[110px] px-4 py-2.5 rounded-2xl bg-[#F4F4F5] dark:bg-[#161B24] border border-transparent focus:border-[#CBD5E1] dark:focus:border-[#334155] text-[13.5px] text-[#0F172A] dark:text-[#F2F4F7] placeholder-[#64748B] dark:placeholder-[#929BA9] focus:outline-none leading-snug"
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
					type: "submit",
					disabled: !input.trim() || isSending,
					className: "h-10 w-10 rounded-full shrink-0 flex items-center justify-center transition-transform active:scale-95 disabled:opacity-40 cursor-pointer",
					style: {
						backgroundColor: chatTheme.userBubbleColor,
						color: userContrast.text
					},
					"aria-label": tr("Kirim pesan", "Send message"),
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Send, { className: "h-4 w-4" })
				})]
			}),
			isCustomizeOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "fixed inset-0 z-50 bg-black/55 backdrop-blur-[2px] flex items-end sm:items-center justify-center p-0 sm:p-4",
				onClick: () => setIsCustomizeOpen(false),
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "w-full sm:max-w-md max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] p-5 space-y-5 shadow-xl",
					onClick: (e) => e.stopPropagation(),
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between pb-3 border-b border-[#E4E4E7] dark:border-[#20252D]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
								className: "text-sm font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
								children: tr("Kustomisasi Chat AI", "Customize AI Chat")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-[#64748B] dark:text-[#929BA9]",
								children: tr("Atur profil, gaya ngobrol, warna bubble & wallpaper", "Customize profile, chat tone, bubble colors & wallpaper")
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setIsCustomizeOpen(false),
								className: "p-1.5 rounded-full text-[#64748B] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161B24] cursor-pointer",
								"aria-label": tr("Tutup", "Close"),
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-4 w-4" })
							})]
						}),
						uploadError && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "px-3 py-2 rounded-xl bg-[#FEF2F2] dark:bg-[#2A1215] border border-[#FECACA] dark:border-[#7F1D1D] text-[11px] text-[#DC2626] dark:text-[#FCA5A5]",
							children: uploadError
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10.5px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#929BA9]",
									children: tr("Profil Agent", "Agent Profile")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative shrink-0",
										children: [
											renderAvatar("h-14 w-14", "text-base"),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => avatarInputRef.current?.click(),
												className: "absolute -bottom-1 -right-1 h-6 w-6 rounded-full bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A] flex items-center justify-center shadow-xs cursor-pointer",
												title: tr("Ubah foto profil", "Change profile photo"),
												children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Camera, { className: "h-3 w-3" })
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												ref: avatarInputRef,
												type: "file",
												accept: "image/*",
												className: "hidden",
												onChange: (e) => void handleAvatarUpload(e)
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex-1 space-y-2 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											maxLength: 40,
											value: chatTheme.agentName,
											onChange: (e) => updateChatTheme({ agentName: e.target.value }),
											placeholder: tr("Nama Agent (mis. Raka Desk)", "Agent Name"),
											className: "w-full px-3 py-1.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] text-xs font-medium text-[#0F172A] dark:text-[#F2F4F7] focus:outline-none focus:border-[#0F172A] dark:focus:border-white"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											maxLength: 50,
											value: chatTheme.agentSubtitle,
											onChange: (e) => updateChatTheme({ agentSubtitle: e.target.value }),
											placeholder: tr("Status / Peran (mis. Partner Trading)", "Status / Role"),
											className: "w-full px-3 py-1.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] text-[11px] text-[#526071] dark:text-[#929BA9] focus:outline-none focus:border-[#0F172A] dark:focus:border-white"
										})]
									})]
								}),
								chatTheme.avatarDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => updateChatTheme({ avatarDataUrl: null }),
									className: "text-[11px] text-[#E11D48] hover:underline cursor-pointer",
									children: tr("Hapus foto profil", "Remove profile photo")
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10.5px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#929BA9]",
								children: tr("Gaya Bicara AI", "AI Speaking Style")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-3 gap-2",
								children: [
									{
										id: "casual",
										labelId: "Santai & Akrab",
										labelEn: "Casual"
									},
									{
										id: "concise",
										labelId: "Lugas Singkat",
										labelEn: "Concise"
									},
									{
										id: "mentor",
										labelId: "Mentor Tegas",
										labelEn: "Direct Mentor"
									}
								].map((opt) => {
									const active = chatTheme.persona === opt.id;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => updateChatTheme({ persona: opt.id }),
										className: `px-2.5 py-2 rounded-xl text-[11px] font-medium border transition-colors cursor-pointer ${active ? "bg-[#0F172A] text-white border-[#0F172A] dark:bg-white dark:text-[#0F172A] dark:border-white" : "bg-[#FAFAFA] dark:bg-[#0B0E13] text-[#526071] dark:text-[#929BA9] border-[#E4E4E7] dark:border-[#20252D] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
										children: tr(opt.labelId, opt.labelEn)
									}, opt.id);
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10.5px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#929BA9]",
								children: tr("Preset Tema Cepat", "Quick Theme Presets")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-3 gap-2",
								children: AGENT_CHAT_THEME_PRESETS.map((preset) => {
									const selected = !chatTheme.wallpaperDataUrl && chatTheme.bgColor.toLowerCase() === preset.bgColor.toLowerCase() && chatTheme.userBubbleColor.toLowerCase() === preset.userBubbleColor.toLowerCase() && chatTheme.agentBubbleColor.toLowerCase() === preset.agentBubbleColor.toLowerCase();
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => updateChatTheme({
											bgColor: preset.bgColor,
											userBubbleColor: preset.userBubbleColor,
											agentBubbleColor: preset.agentBubbleColor,
											wallpaperDataUrl: null
										}),
										className: `p-2 rounded-xl border text-left space-y-1.5 transition-all cursor-pointer ${selected ? "border-[#0F172A] dark:border-white ring-1 ring-[#0F172A] dark:ring-white" : "border-[#E4E4E7] dark:border-[#20252D] hover:border-[#94A3B8]"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "h-9 rounded-lg p-1.5 flex flex-col justify-between border border-black/10",
											style: { backgroundColor: preset.bgColor },
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "h-2 w-8 rounded-full",
												style: { backgroundColor: preset.agentBubbleColor }
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "h-2 w-9 rounded-full self-end",
												style: { backgroundColor: preset.userBubbleColor }
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[10.5px] font-medium text-[#0F172A] dark:text-[#F2F4F7] truncate",
												children: preset.label
											}), selected && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-3 w-3 shrink-0 text-[#059669]" })]
										})]
									}, preset.id);
								})
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10.5px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#929BA9]",
								children: tr("Kustom Warna Bebas", "Custom Colors")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-3 gap-2.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex flex-col gap-1.5 p-2.5 rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[10px] font-medium text-[#526071] dark:text-[#929BA9]",
											children: tr("Background", "Background")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "color",
												value: chatTheme.bgColor,
												onChange: (e) => updateChatTheme({ bgColor: e.target.value }),
												className: "h-6 w-6 rounded cursor-pointer border-0 bg-transparent p-0"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[10px] font-mono text-[#0F172A] dark:text-[#F2F4F7] uppercase",
												children: chatTheme.bgColor
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex flex-col gap-1.5 p-2.5 rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[10px] font-medium text-[#526071] dark:text-[#929BA9]",
											children: tr("Bubble Kamu", "Your Bubble")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "color",
												value: chatTheme.userBubbleColor,
												onChange: (e) => updateChatTheme({ userBubbleColor: e.target.value }),
												className: "h-6 w-6 rounded cursor-pointer border-0 bg-transparent p-0"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[10px] font-mono text-[#0F172A] dark:text-[#F2F4F7] uppercase",
												children: chatTheme.userBubbleColor
											})]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "flex flex-col gap-1.5 p-2.5 rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] cursor-pointer",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[10px] font-medium text-[#526071] dark:text-[#929BA9]",
											children: tr("Bubble Agent", "Agent Bubble")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "color",
												value: chatTheme.agentBubbleColor,
												onChange: (e) => updateChatTheme({ agentBubbleColor: e.target.value }),
												className: "h-6 w-6 rounded cursor-pointer border-0 bg-transparent p-0"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[10px] font-mono text-[#0F172A] dark:text-[#F2F4F7] uppercase",
												children: chatTheme.agentBubbleColor
											})]
										})]
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10.5px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#929BA9]",
										children: tr("Wallpaper Chat", "Chat Wallpaper")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => wallpaperInputRef.current?.click(),
											className: "inline-flex items-center gap-1 px-2.5 py-1 rounded-full border border-[#E4E4E7] dark:border-[#20252D] text-[11px] font-medium text-[#0F172A] dark:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161B24] cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Image$1, { className: "h-3 w-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Pilih Foto", "Choose Photo") })]
										}), chatTheme.wallpaperDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => updateChatTheme({ wallpaperDataUrl: null }),
											className: "text-[11px] text-[#E11D48] hover:underline cursor-pointer",
											children: tr("Hapus", "Remove")
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										ref: wallpaperInputRef,
										type: "file",
										accept: "image/*",
										className: "hidden",
										onChange: (e) => void handleWallpaperUpload(e)
									})
								]
							}), chatTheme.wallpaperDataUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between text-[11px] text-[#526071] dark:text-[#929BA9]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Gelapkan Wallpaper", "Wallpaper Dim") }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono",
										children: [chatTheme.wallpaperDim, "%"]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "range",
									min: 0,
									max: 85,
									value: chatTheme.wallpaperDim,
									onChange: (e) => updateChatTheme({ wallpaperDim: Number(e.target.value) }),
									className: "w-full accent-[#0F172A] dark:accent-white cursor-pointer"
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2.5 pt-2 border-t border-[#E4E4E7] dark:border-[#20252D]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Brain, { className: "h-3.5 w-3.5 text-[#526071] dark:text-[#929BA9]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10.5px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#929BA9]",
										children: tr(`Memori Offline (${memoryItems.length}/25)`, `Offline Memory (${memoryItems.length}/25)`)
									})]
								}), memoryItems.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setMemoryItems(clearAgentMemory()),
									className: "text-[11px] text-[#E11D48] hover:underline cursor-pointer",
									children: tr("Hapus Semua", "Clear All")
								})]
							}), memoryItems.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-[#64748B] dark:text-[#929BA9] leading-relaxed",
								children: tr("Belum ada memori tersimpan. Nama panggilan baru, level penting, atau ringkasan saat klik \"Akhiri Sesi\" akan otomatis disimpan di sini.", "No memories saved yet. Nicknames, key market levels, or summaries when ending a session will be stored locally here.")
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "max-h-40 overflow-y-auto space-y-1.5 pr-1",
								children: memoryItems.map((mem) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start justify-between gap-2 px-2.5 py-2 rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 space-y-0.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "inline-block text-[9.5px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#929BA9]",
											children: mem.category === "preference" ? tr("Preferensi", "Preference") : mem.category === "market" ? tr("Market", "Market") : mem.category === "journal" ? tr("Jurnal", "Journal") : tr("Umum", "General")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-[#0F172A] dark:text-[#F2F4F7] leading-snug break-words",
											children: mem.text
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setMemoryItems(deleteAgentMemoryItem(mem.id)),
										className: "shrink-0 p-1 rounded-full text-[#64748B] hover:text-[#E11D48] hover:bg-[#F4F4F5] dark:hover:bg-[#161B24] cursor-pointer",
										title: tr("Hapus memori ini", "Delete this memory"),
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "h-3 w-3" })
									})]
								}, mem.id))
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-3 pt-2 border-t border-[#E4E4E7] dark:border-[#20252D]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-medium text-[#0F172A] dark:text-[#F2F4F7] block",
									children: tr("Tampilkan Alur Divisi AI", "Show AI Division Trace")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-[#64748B] dark:text-[#929BA9] block",
									children: tr("Matikan agar chat terlihat murni seperti WhatsApp / DM", "Turn off for a pure WhatsApp / DM messenger look")
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								role: "switch",
								"aria-checked": chatTheme.showDivisionTrace,
								onClick: () => updateChatTheme({ showDivisionTrace: !chatTheme.showDivisionTrace }),
								className: `relative inline-flex h-6 w-10 shrink-0 rounded-full transition-colors cursor-pointer ${chatTheme.showDivisionTrace ? "bg-[#0F172A] dark:bg-white" : "bg-[#E4E4E7] dark:bg-[#2A313C]"}`,
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `inline-block h-4 w-4 rounded-full bg-white dark:bg-[#0F172A] transform transition-transform mt-1 ${chatTheme.showDivisionTrace ? "translate-x-5" : "translate-x-1"}` })
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E4E4E7] dark:border-[#20252D]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: handleResetTheme,
									className: "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium text-[#64748B] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161B24] cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RotateCcw, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Reset Tema", "Reset Theme") })]
								}), messages.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => {
										handleClearChat();
										setIsCustomizeOpen(false);
									},
									className: "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium text-[#E11D48] hover:bg-[#FEF2F2] dark:hover:bg-[#2A1215] cursor-pointer",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Trash2, { className: "h-3.5 w-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Hapus Chat", "Wipe Chat") })]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setIsCustomizeOpen(false),
								className: "px-4 py-1.5 rounded-full bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A] text-xs font-semibold cursor-pointer",
								children: tr("Selesai", "Done")
							})]
						})
					]
				})
			})
		]
	});
};
export { AgentDeskView };
