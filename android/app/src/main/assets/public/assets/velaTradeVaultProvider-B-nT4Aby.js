import { i as buildBackendAuthHeaders, l as isNativeAndroidOrIos, o as getApiEndpointCandidates, p as nativeHttpGetText, u as isNewsCycleOfflineMode } from "./jsx-runtime-CHQ_9HGC.js";
// src/utils/velaTradeVaultProvider.ts
/**
* @license
* SPDX-License-Identifier: Apache-2.0
*/
var TRADEVAULT_VELA_SYMBOLS = [
	{
		ticker: "XAUUSD",
		description: "Gold / US Dollar (Twelve Data Spot / PAXG Fallback)",
		type: "commodity",
		tradeVaultSymbol: "OANDA:XAUUSD",
		binanceSymbol: "PAXGUSDT",
		twelveDataSymbol: "XAU/USD",
		decimals: 2,
		is24x7: false
	},
	{
		ticker: "BTCUSD",
		description: "Bitcoin / US Dollar (Binance / Twelve Data)",
		type: "crypto",
		tradeVaultSymbol: "BINANCE:BTCUSDT",
		binanceSymbol: "BTCUSDT",
		twelveDataSymbol: "BTC/USD",
		decimals: 2,
		is24x7: true
	},
	{
		ticker: "ETHUSD",
		description: "Ethereum / US Dollar (Binance / Twelve Data)",
		type: "crypto",
		tradeVaultSymbol: "BINANCE:ETHUSDT",
		binanceSymbol: "ETHUSDT",
		twelveDataSymbol: "ETH/USD",
		decimals: 2,
		is24x7: true
	},
	{
		ticker: "EURUSD",
		description: "Euro / US Dollar (Twelve Data Spot)",
		type: "forex",
		tradeVaultSymbol: "OANDA:EURUSD",
		binanceSymbol: "EURUSDT",
		twelveDataSymbol: "EUR/USD",
		decimals: 5,
		is24x7: false
	},
	{
		ticker: "GBPUSD",
		description: "British Pound / US Dollar (Twelve Data Spot)",
		type: "forex",
		tradeVaultSymbol: "OANDA:GBPUSD",
		binanceSymbol: "GBPUSDT",
		twelveDataSymbol: "GBP/USD",
		decimals: 5,
		is24x7: false
	},
	{
		ticker: "USDIDR",
		description: "US Dollar / Indonesian Rupiah (Twelve Data Spot)",
		type: "forex",
		tradeVaultSymbol: "FX_IDC:USDIDR",
		binanceSymbol: null,
		twelveDataSymbol: "USD/IDR",
		decimals: 0,
		is24x7: false
	}
];
var SUPPORTED_VELA_TIMEFRAMES = [
	"1",
	"3",
	"5",
	"15",
	"30",
	"60",
	"240",
	"1D"
];
var TWELVE_DATA_KEY_STORAGE = "tradevault_twelve_data_api_key_v1";
var CANDLE_CACHE_PREFIX = "tradevault_candle_cache_v5_";
var MEMORY_CACHE_TTL_MS = 45e3;
function getTwelveDataKey() {
	const envKey = typeof import.meta !== "undefined" && "your-twelve-data-api-key" || "cb5797ff73ff4ab79260ef8202a66739";
	if (typeof window === "undefined") return String(envKey || "");
	try {
		const stored = window.localStorage.getItem(TWELVE_DATA_KEY_STORAGE);
		if (stored && stored.trim().length > 5) return stored.trim();
	} catch {}
	return String(envKey || "");
}
function normalizeVelaTimeframe(raw) {
	const upper = String(raw || "60").trim().toUpperCase();
	if (upper === "1" || upper === "1M") return {
		velaTf: "1",
		binanceInterval: "1m",
		twelveDataInterval: "1min",
		cacheInterval: "1"
	};
	if (upper === "3" || upper === "3M") return {
		velaTf: "3",
		binanceInterval: "3m",
		twelveDataInterval: "5min",
		cacheInterval: "3"
	};
	if (upper === "5" || upper === "5M") return {
		velaTf: "5",
		binanceInterval: "5m",
		twelveDataInterval: "5min",
		cacheInterval: "5"
	};
	if (upper === "15" || upper === "15M") return {
		velaTf: "15",
		binanceInterval: "15m",
		twelveDataInterval: "15min",
		cacheInterval: "15"
	};
	if (upper === "30" || upper === "30M") return {
		velaTf: "30",
		binanceInterval: "30m",
		twelveDataInterval: "30min",
		cacheInterval: "30"
	};
	if (upper === "60" || upper === "1H") return {
		velaTf: "60",
		binanceInterval: "1h",
		twelveDataInterval: "1h",
		cacheInterval: "60"
	};
	if (upper === "240" || upper === "4H") return {
		velaTf: "240",
		binanceInterval: "4h",
		twelveDataInterval: "4h",
		cacheInterval: "240"
	};
	if (upper === "1D" || upper === "D") return {
		velaTf: "1D",
		binanceInterval: "1d",
		twelveDataInterval: "1day",
		cacheInterval: "D"
	};
	if (upper === "1W" || upper === "W") return {
		velaTf: "1W",
		binanceInterval: "1w",
		twelveDataInterval: "1week",
		cacheInterval: "W"
	};
	return {
		velaTf: "60",
		binanceInterval: "1h",
		twelveDataInterval: "1h",
		cacheInterval: "60"
	};
}
function mapTradeVaultSymbolToVela(rawSymbol) {
	const cleaned = String(rawSymbol || "XAUUSD").trim().toUpperCase().replace(/^.*:/, "");
	if (cleaned === "BTCUSDT" || cleaned === "BTCUSD") return "tradevault:BTCUSD";
	if (cleaned === "ETHUSDT" || cleaned === "ETHUSD") return "tradevault:ETHUSD";
	if (cleaned === "EURUSD" || cleaned === "EURUSDT") return "tradevault:EURUSD";
	if (cleaned === "GBPUSD" || cleaned === "GBPUSDT") return "tradevault:GBPUSD";
	if (cleaned === "USDIDR") return "tradevault:USDIDR";
	if (cleaned === "XAUUSD" || cleaned === "PAXGUSDT") return "tradevault:XAUUSD";
	return `tradevault:${cleaned || "XAUUSD"}`;
}
function mapTradeVaultIntervalToVela(rawInterval) {
	return normalizeVelaTimeframe(rawInterval).velaTf;
}
function findSymbolMeta(ticker) {
	const clean = String(ticker || "XAUUSD").trim().toUpperCase().replace(/^.*:/, "");
	const exact = TRADEVAULT_VELA_SYMBOLS.find((item) => item.ticker === clean || item.binanceSymbol === clean || item.tradeVaultSymbol.toUpperCase().endsWith(`:${clean}`));
	if (exact) return exact;
	return {
		ticker: clean || "XAUUSD",
		description: `${clean || "XAUUSD"} Market`,
		type: clean.endsWith("USDT") ? "crypto" : "forex",
		tradeVaultSymbol: `OANDA:${clean || "XAUUSD"}`,
		binanceSymbol: clean.endsWith("USDT") ? clean : null,
		twelveDataSymbol: clean.length === 6 ? `${clean.slice(0, 3)}/${clean.slice(3)}` : null,
		decimals: clean.includes("JPY") || clean.includes("XAU") ? 2 : clean.includes("IDR") ? 0 : 5,
		is24x7: clean.includes("BTC") || clean.includes("ETH") || clean.includes("SOL") || clean.endsWith("USDT")
	};
}
function isWeekendBar(timeMs, is24x7) {
	if (is24x7) return false;
	const d = new Date(timeMs);
	const utcDay = d.getUTCDay();
	const utcHour = d.getUTCHours();
	if (utcDay === 6 || utcDay === 0) return true;
	if (utcDay === 5 && utcHour >= 22) return true;
	return false;
}
function sanitizeVelaBars(bars, is24x7, range) {
	const filtered = [];
	for (const bar of bars) {
		if (!bar || !Number.isFinite(bar.time) || !Number.isFinite(bar.open) || !Number.isFinite(bar.high) || !Number.isFinite(bar.low) || !Number.isFinite(bar.close)) continue;
		if (bar.open === bar.high && bar.high === bar.low && bar.low === bar.close) continue;
		if (isWeekendBar(bar.time, is24x7)) continue;
		if (range?.from !== void 0 && Number.isFinite(range.from) && bar.time < range.from) continue;
		if (range?.to !== void 0 && Number.isFinite(range.to) && bar.time > range.to) continue;
		filtered.push(bar);
	}
	filtered.sort((a, b) => a.time - b.time);
	const deduped = [];
	let lastTime = -1;
	for (const bar of filtered) if (bar.time !== lastTime) {
		deduped.push(bar);
		lastTime = bar.time;
	} else if (deduped.length > 0) deduped[deduped.length - 1] = bar;
	if (range?.limit && range.limit > 0 && deduped.length > range.limit) return deduped.slice(-range.limit);
	return deduped;
}
async function fetchJsonNativeSafe(url, timeoutMs = 8e3) {
	const proxyCandidates = getApiEndpointCandidates("/api/proxy").map((base) => `${base}?url=${encodeURIComponent(url)}`);
	if (isNativeAndroidOrIos()) {
		const directText = await nativeHttpGetText(url, timeoutMs, "application/json, */*");
		if (directText) try {
			return JSON.parse(directText);
		} catch {}
		for (const proxyUrl of proxyCandidates) {
			const proxyText = await nativeHttpGetText(proxyUrl, timeoutMs, "application/json, */*");
			if (!proxyText) continue;
			try {
				return JSON.parse(proxyText);
			} catch {}
		}
		return null;
	}
	const tryWebFetch = async (target, headers) => {
		const controller = new AbortController();
		const timer = setTimeout(() => controller.abort(), timeoutMs);
		try {
			const res = await fetch(target, {
				method: "GET",
				cache: "no-store",
				headers: {
					Accept: "application/json",
					...headers || {}
				},
				signal: controller.signal
			});
			if (!res.ok) return null;
			return await res.json();
		} catch {
			return null;
		} finally {
			clearTimeout(timer);
		}
	};
	const directJson = await tryWebFetch(url);
	if (directJson !== null) return directJson;
	for (const proxyUrl of proxyCandidates) {
		const proxyJson = await tryWebFetch(proxyUrl, buildBackendAuthHeaders(proxyUrl));
		if (proxyJson !== null) return proxyJson;
	}
	return null;
}
function readTradeVaultCandleCache(meta, cacheInterval) {
	if (typeof window === "undefined") return [];
	try {
		const cacheKey = `${CANDLE_CACHE_PREFIX}${meta.tradeVaultSymbol.toUpperCase()}_${cacheInterval}`;
		const raw = window.localStorage.getItem(cacheKey);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		if (!Array.isArray(parsed) || parsed.length === 0) return [];
		const bars = [];
		for (const row of parsed) {
			const tSec = Number(row?.time);
			const o = Number(row?.open);
			const h = Number(row?.high);
			const l = Number(row?.low);
			const c = Number(row?.close);
			if (!Number.isFinite(tSec) || !Number.isFinite(o) || !Number.isFinite(h) || !Number.isFinite(l) || !Number.isFinite(c)) continue;
			const timeMs = tSec > 0xe8d4a51000 ? Math.floor(tSec) : Math.floor(tSec * 1e3);
			bars.push({
				time: timeMs,
				open: o,
				high: h,
				low: l,
				close: c
			});
		}
		return bars;
	} catch {
		return [];
	}
}
function writeTradeVaultCandleCache(meta, cacheInterval, bars) {
	if (typeof window === "undefined" || bars.length === 0) return;
	try {
		const cacheKey = `${CANDLE_CACHE_PREFIX}${meta.tradeVaultSymbol.toUpperCase()}_${cacheInterval}`;
		const slice = bars.slice(-1e3).map((b) => ({
			time: Math.floor(b.time / 1e3),
			open: b.open,
			high: b.high,
			low: b.low,
			close: b.close
		}));
		window.localStorage.setItem(cacheKey, JSON.stringify(slice));
	} catch {}
}
function getCachedLatestXauUsdQuoteSync() {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return null;
	const meta = findSymbolMeta("XAUUSD");
	const intervals = [
		"15",
		"5",
		"60",
		"1"
	];
	let best = null;
	for (const tf of intervals) {
		const bars = readTradeVaultCandleCache(meta, tf);
		if (bars.length === 0) continue;
		const last = bars[bars.length - 1];
		if (!best || last.time > best.barTimeMs) best = {
			price: Number(last.close.toFixed(2)),
			open: Number(last.open.toFixed(2)),
			high: Number(last.high.toFixed(2)),
			low: Number(last.low.toFixed(2)),
			barTimeMs: last.time,
			timeframe: tf
		};
	}
	return best;
}
var TradeVaultVelaProvider = class {
	constructor(opts) {
		this.memoryCache = /* @__PURE__ */ new Map();
		this.preferredFeed = opts?.preferredFeed ?? "twelvedata";
		this.onStatus = opts?.onStatus;
	}
	info() {
		return {
			name: "tradevault",
			displayName: this.preferredFeed === "twelvedata" ? "TradeVault (Twelve Data)" : "TradeVault (Binance)",
			supportedTimeframes: [...SUPPORTED_VELA_TIMEFRAMES],
			capabilities: {
				enumerate: true,
				stream: false,
				symbolInfo: true
			}
		};
	}
	async listSymbols() {
		return TRADEVAULT_VELA_SYMBOLS.map((item) => ({
			ticker: item.ticker,
			description: item.description,
			type: item.type
		}));
	}
	async getSymbolInfo(ticker) {
		const meta = findSymbolMeta(ticker);
		return {
			ticker: meta.ticker,
			timezone: "Etc/UTC",
			session: meta.is24x7 ? "24x7" : void 0,
			ohlc: true,
			volume: Boolean(meta.binanceSymbol),
			mintick: meta.decimals > 0 ? Number((1 / Math.pow(10, meta.decimals)).toFixed(meta.decimals)) : 1,
			timeframes: {
				finest: "1",
				default: "60",
				list: [...SUPPORTED_VELA_TIMEFRAMES]
			}
		};
	}
	async fetchFromTwelveData(meta, tf, limit, range) {
		if (!meta.twelveDataSymbol) return { bars: [] };
		const apiKey = getTwelveDataKey();
		if (apiKey.length <= 5) return {
			bars: [],
			errorNote: "TwelveData API key kosong"
		};
		const qs = new URLSearchParams({
			symbol: meta.twelveDataSymbol,
			interval: tf.twelveDataInterval,
			outputsize: String(Math.min(limit, 1e3)),
			timezone: "UTC",
			apikey: apiKey
		});
		if (range?.to !== void 0 && Number.isFinite(range.to)) {
			const dt = new Date(range.to).toISOString().replace("T", " ").slice(0, 19);
			qs.set("end_date", dt);
		}
		const data = await fetchJsonNativeSafe(`https://api.twelvedata.com/time_series?${qs.toString()}`, 9e3);
		if (!data) return {
			bars: [],
			errorNote: "TwelveData timeout / offline"
		};
		if (data.status === "error") {
			const msg = String(data.message || "TwelveData limit/error");
			return {
				bars: [],
				errorNote: data.code === 429 || /credit|limit|minute/i.test(msg) ? "Kuota TwelveData penuh — fallback aktif" : msg.slice(0, 80)
			};
		}
		if (data.status === "ok" && Array.isArray(data.values) && data.values.length > 0) return { bars: sanitizeVelaBars(data.values.slice().reverse().map((row) => {
			const rawDt = String(row.datetime || "");
			const iso = rawDt.includes(" ") ? `${rawDt.replace(" ", "T")}Z` : rawDt.length === 10 ? `${rawDt}T00:00:00Z` : rawDt;
			const timeMs = new Date(iso).getTime();
			const vol = row.volume !== void 0 ? parseFloat(row.volume) : NaN;
			return {
				time: timeMs,
				open: Number(parseFloat(row.open).toFixed(meta.decimals)),
				high: Number(parseFloat(row.high).toFixed(meta.decimals)),
				low: Number(parseFloat(row.low).toFixed(meta.decimals)),
				close: Number(parseFloat(row.close).toFixed(meta.decimals)),
				volume: Number.isFinite(vol) ? vol : void 0
			};
		}), meta.is24x7, range) };
		return { bars: [] };
	}
	async fetchFromBinance(meta, tf, limit, range) {
		if (!meta.binanceSymbol) return [];
		const qs = new URLSearchParams({
			symbol: meta.binanceSymbol,
			interval: tf.binanceInterval,
			limit: String(limit)
		});
		if (range?.to !== void 0 && Number.isFinite(range.to)) qs.set("endTime", String(Math.floor(range.to)));
		if (range?.from !== void 0 && Number.isFinite(range.from)) qs.set("startTime", String(Math.floor(range.from)));
		const endpoints = [`https://data-api.binance.vision/api/v3/klines?${qs.toString()}`, `https://api.binance.com/api/v3/klines?${qs.toString()}`];
		for (const url of endpoints) {
			const raw = await fetchJsonNativeSafe(url, 8e3);
			if (Array.isArray(raw) && raw.length > 0) {
				const sanitized = sanitizeVelaBars(raw.map((row) => ({
					time: Math.floor(Number(row[0])),
					open: Number(parseFloat(row[1]).toFixed(meta.decimals)),
					high: Number(parseFloat(row[2]).toFixed(meta.decimals)),
					low: Number(parseFloat(row[3]).toFixed(meta.decimals)),
					close: Number(parseFloat(row[4]).toFixed(meta.decimals)),
					volume: Number.isFinite(parseFloat(row[5])) ? parseFloat(row[5]) : void 0
				})), meta.is24x7, range);
				if (sanitized.length > 0) return sanitized;
			}
		}
		return [];
	}
	async getBars(ticker, timeframe, range) {
		const meta = findSymbolMeta(ticker);
		const tf = normalizeVelaTimeframe(timeframe);
		const limit = Math.min(Math.max(Number(range?.limit) || 600, 50), 1e3);
		if (isNewsCycleOfflineMode() || typeof navigator !== "undefined" && navigator.onLine === false) {
			const cachedOffline = sanitizeVelaBars(readTradeVaultCandleCache(meta, tf.cacheInterval), meta.is24x7, range);
			if (cachedOffline.length > 0) {
				this.onStatus?.({
					source: "cache",
					ticker: meta.ticker,
					timeframe: tf.velaTf,
					barCount: cachedOffline.length,
					updatedAt: Date.now(),
					note: isNewsCycleOfflineMode() ? "Mode Offline aktif — menampilkan cache candle lokal" : "Perangkat offline — menampilkan cache candle lokal"
				});
				return cachedOffline;
			}
			this.onStatus?.({
				source: "unavailable",
				ticker: meta.ticker,
				timeframe: tf.velaTf,
				barCount: 0,
				updatedAt: Date.now(),
				note: "Mode Offline aktif & belum ada cache candle lokal untuk pair ini"
			});
			return [];
		}
		const memKey = `${this.preferredFeed}|${meta.ticker}|${tf.velaTf}|${range?.from ?? ""}|${range?.to ?? ""}|${limit}`;
		const memHit = this.memoryCache.get(memKey);
		if (memHit && Date.now() - memHit.savedAt < MEMORY_CACHE_TTL_MS) {
			this.onStatus?.({
				source: memHit.source,
				ticker: meta.ticker,
				timeframe: tf.velaTf,
				barCount: memHit.bars.length,
				updatedAt: memHit.savedAt,
				note: memHit.note
			});
			return memHit.bars;
		}
		const order = this.preferredFeed === "twelvedata" ? ["twelvedata", "binance"] : ["binance", "twelvedata"];
		let fallbackNote;
		for (const providerKind of order) if (providerKind === "twelvedata") {
			const td = await this.fetchFromTwelveData(meta, tf, limit, range);
			if (td.bars.length > 0) {
				if (!range?.to) writeTradeVaultCandleCache(meta, tf.cacheInterval, td.bars);
				const now = Date.now();
				this.memoryCache.set(memKey, {
					bars: td.bars,
					source: "twelvedata",
					savedAt: now,
					note: fallbackNote
				});
				this.onStatus?.({
					source: "twelvedata",
					ticker: meta.ticker,
					timeframe: tf.velaTf,
					barCount: td.bars.length,
					updatedAt: now,
					note: fallbackNote
				});
				return td.bars;
			}
			if (td.errorNote) fallbackNote = td.errorNote;
		} else {
			const binBars = await this.fetchFromBinance(meta, tf, limit, range);
			if (binBars.length > 0) {
				if (!range?.to) writeTradeVaultCandleCache(meta, tf.cacheInterval, binBars);
				const now = Date.now();
				this.memoryCache.set(memKey, {
					bars: binBars,
					source: "binance",
					savedAt: now,
					note: fallbackNote
				});
				this.onStatus?.({
					source: "binance",
					ticker: meta.ticker,
					timeframe: tf.velaTf,
					barCount: binBars.length,
					updatedAt: now,
					note: fallbackNote
				});
				return binBars;
			}
		}
		const cached = sanitizeVelaBars(readTradeVaultCandleCache(meta, tf.cacheInterval), meta.is24x7, range);
		if (cached.length > 0) {
			this.onStatus?.({
				source: "cache",
				ticker: meta.ticker,
				timeframe: tf.velaTf,
				barCount: cached.length,
				updatedAt: Date.now(),
				note: fallbackNote
			});
			return cached;
		}
		this.onStatus?.({
			source: "unavailable",
			ticker: meta.ticker,
			timeframe: tf.velaTf,
			barCount: 0,
			updatedAt: Date.now(),
			note: fallbackNote || "Feed offline & cache belum tersedia"
		});
		return [];
	}
};
export { mapTradeVaultSymbolToVela as i, getCachedLatestXauUsdQuoteSync as n, mapTradeVaultIntervalToVela as r, TradeVaultVelaProvider as t };
