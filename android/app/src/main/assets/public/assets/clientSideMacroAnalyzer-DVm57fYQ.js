import { At as analyzeMacroEvent, Fn as recordReleasedActualsToOfflineArchive, Ft as computeFundamentalGoldCadenceSlot, Ht as createUnavailableFedWatchState, In as saveCmeFedWatchToLocal, It as computeFundamentalGoldSnapshot, Nt as computeDeterministicMacroSnapshot, Pn as recordBreakingNewsToMonthlyArchive, Rn as saveFundamentalGoldSnapshotToLocal, Wt as detectPreviousRevisionsAndStreaks, Yt as evaluateSingleEventForGold, bn as loadLocalCachedFundamentalGoldSnapshotSync, cn as isFedSpeechEvent, dn as isPlaceholderMacroValue, fn as isPrimaryHighImpactEvent, kn as normalizeCanonicalMacroTitleKey, on as hydrateEventsWithOfflineArchive, pn as isRelevantUsdMacroEvent, qt as ensureHistoricalActualsArchiveSeeded, sn as isEventReleasedOrImminent, wn as loadOfflineActualsArchive, xn as loadLocalCachedMacroSnapshotSync, yn as loadLocalCachedCmeFedWatchSync, zn as saveMacroSnapshotToCache, zt as computeMacroThreeSystemState } from "./index-CYVE3QuW.js";
import { a as fetchClientFedFundsFuturesBackup, c as fetchClientHistoricalActualsBackfill, d as fetchClientYahooAsset, i as fetchClientExtendedFundamentalFeeds, l as fetchClientUs02yPulse, n as fetchClientBtcFundamentalFeeds, o as fetchClientForexFactoryCalendar, r as fetchClientExtendedAsset, s as fetchClientGoldPositioning, t as fetchClientBreakingHeadlinesWithHealth, u as fetchClientVixPulse } from "./macroFeedFetcher--FzNfw-T.js";
import { d as nativeAwarePostJson, o as getApiEndpointCandidates, u as isNewsCycleOfflineMode } from "./jsx-runtime-CHQ_9HGC.js";
// src/utils/btcFundamentalEngine.ts
/**
* @license
* SPDX-License-Identifier: Apache-2.0
*/
var FUNDAMENTAL_BTC_SNAPSHOT_STORAGE_KEY = "tradevault_fundamental_btc_snapshot_v1";
var FUNDAMENTAL_ACTIVE_INSTRUMENT_STORAGE_KEY = "tradevault_fundamental_active_instrument_v1";
function clampProb(value) {
	return Math.max(15, Math.min(85, Math.round(value)));
}
function sanitizeBtcNoBuySell(text) {
	if (!text) return "";
	return text.replace(/\bSTRONG\s+BUY\b/gi, "STRONG BULLISH").replace(/\bSTRONG\s+SELL\b/gi, "STRONG BEARISH").replace(/\bBUY\s+BTC(?:\/USD|USDT)?\b/gi, "BULLISH BTC/USD").replace(/\bSELL\s+BTC(?:\/USD|USDT)?\b/gi, "BEARISH BTC/USD").replace(/\bPRO-BUY\b/gi, "PRO-BULLISH").replace(/\bPRO-SELL\b/gi, "PRO-BEARISH");
}
function computeFundamentalBtcCadenceSlot(nowMs = Date.now()) {
	let wibHour = 12;
	try {
		const parts = new Intl.DateTimeFormat("en-GB", {
			timeZone: "Asia/Jakarta",
			hour: "2-digit",
			hour12: false
		}).formatToParts(new Date(nowMs));
		wibHour = Number(parts.find((p) => p.type === "hour")?.value ?? 12);
	} catch {}
	if (wibHour >= 5 && wibHour < 13) return {
		currentSlotId: "ASIA_MORNING",
		currentSlotLabelId: "Sesi Asia 24/7 · Reset Funding 07:00 WIB",
		currentSlotLabelEn: "24/7 Asia Session · Funding Reset Window",
		recommendedDailyUpdates: 4,
		nextWindowWib: "14:00 WIB (Sesi Eropa)"
	};
	if (wibHour >= 13 && wibHour < 20) return {
		currentSlotId: "EU_LONDON",
		currentSlotLabelId: "Sesi Eropa 24/7 · Likuiditas Pra-Wall Street",
		currentSlotLabelEn: "24/7 Europe Session · Pre-US Liquidity",
		recommendedDailyUpdates: 4,
		nextWindowWib: "20:30 WIB (Pembukaan ETF AS)"
	};
	if (wibHour >= 20 || wibHour < 2) return {
		currentSlotId: "US_EQUITY_ETF",
		currentSlotLabelId: "Sesi AS 24/7 · Arus Spot ETF IBIT & Nasdaq",
		currentSlotLabelEn: "24/7 US Session · IBIT ETF & Nasdaq Flows",
		recommendedDailyUpdates: 4,
		nextWindowWib: "03:00 WIB (Reset Funding)"
	};
	return {
		currentSlotId: "LATE_US_ASIA",
		currentSlotLabelId: "Penutupan AS 24/7 · Arus Derivatif Berjangka",
		currentSlotLabelEn: "24/7 US Close · Derivatives Positioning",
		recommendedDailyUpdates: 4,
		nextWindowWib: "07:30 WIB (Sesi Asia)"
	};
}
function computeFundamentalBtcSnapshot(params) {
	const { btcFeeds, intermarketPulse, cmeFedWatch, extendedFeeds = {}, previousSnapshot = null, nowMs = Date.now() } = params;
	const { dxy, us02y, us10y, vix } = intermarketPulse;
	const drivers = [];
	const tiles = [];
	let score1D = 0;
	let score1W = 0;
	let score1M = 0;
	const spotChg = btcFeeds.isSpotAvailable ? btcFeeds.spotChange24hPct : 0;
	if (btcFeeds.isSpotAvailable && btcFeeds.spotPrice > 0) {
		const spotEff = spotChg >= .75 ? "BULLISH" : spotChg <= -.75 ? "BEARISH" : "NEUTRAL";
		const spotScore = Math.max(-7.5, Math.min(7.5, spotChg * 1.4));
		score1D += spotScore;
		score1W += spotScore * .4;
		if (Math.abs(spotScore) >= 2) drivers.push({
			id: "btc-spot-momentum",
			category: "FLOWS_CHINA_COT",
			effect: spotEff,
			weight: Math.round(Math.abs(spotScore)),
			labelId: spotEff === "BULLISH" ? "Aliran Beli Spot 24 Jam (Binance BTC/USDT)" : "Tekanan Jual Spot 24 Jam (Binance BTC/USDT)",
			labelEn: spotEff === "BULLISH" ? "24H Spot Demand & Tape Flow (BTC/USDT)" : "24H Spot Distribution Pressure (BTC/USDT)",
			metricText: `$${Math.round(btcFeeds.spotPrice).toLocaleString()} (${spotChg >= 0 ? "+" : ""}${spotChg.toFixed(2)}%)`,
			explainId: spotEff === "BULLISH" ? "Volume dan aliran beli di pasar spot sedang menguat dalam 24 jam terakhir, mendukung kelanjutan momentum jangka pendek." : "Tekanan jual spot masih mendominasi dalam 24 jam terakhir sehingga pemantulan rawan tertahan resisten.",
			explainEn: spotEff === "BULLISH" ? "Active 24-hour spot demand supports near-term upside continuation." : "Ongoing 24-hour spot selling pressure keeps immediate upside capped."
		});
		tiles.push({
			id: "btc-spot-24h",
			labelId: "Spot BTC 24J",
			labelEn: "BTC Spot 24H",
			sourceTagId: "Binance 24/7",
			sourceTagEn: "Binance 24/7",
			metricValue: `$${Math.round(btcFeeds.spotPrice).toLocaleString()}`,
			metricSub: `${spotChg >= 0 ? "+" : ""}${spotChg.toFixed(2)}% (24H)`,
			xauEffect: spotEff,
			intensity: Math.abs(spotChg) >= 3 ? 3 : Math.abs(spotChg) >= 1.5 ? 2 : spotEff === "NEUTRAL" ? 0 : 1,
			impactShortId: spotEff === "BULLISH" ? "Aliran Beli Aktif" : spotEff === "BEARISH" ? "Distribusi Spot" : "Konsolidasi",
			impactShortEn: spotEff === "BULLISH" ? "Active Spot Bid" : spotEff === "BEARISH" ? "Spot Selling" : "Consolidating",
			detailId: `Harga spot $${btcFeeds.spotPrice.toLocaleString()} dengan rentang 24J $${Math.round(btcFeeds.low24h).toLocaleString()}–$${Math.round(btcFeeds.high24h).toLocaleString()}.`,
			detailEn: `Spot price $${btcFeeds.spotPrice.toLocaleString()} within 24H range $${Math.round(btcFeeds.low24h).toLocaleString()}–$${Math.round(btcFeeds.high24h).toLocaleString()}.`,
			isAvailable: true
		});
	} else tiles.push({
		id: "btc-spot-24h",
		labelId: "Spot BTC 24J",
		labelEn: "BTC Spot 24H",
		sourceTagId: "Binance 24/7",
		sourceTagEn: "Binance 24/7",
		metricValue: "—",
		metricSub: "Unavailable",
		xauEffect: "NEUTRAL",
		intensity: 0,
		impactShortId: "Menunggu Feed",
		impactShortEn: "Awaiting Feed",
		detailId: "Feed harga spot 24/7 sementara tidak tersedia.",
		detailEn: "24/7 spot price feed temporarily unavailable.",
		isAvailable: false
	});
	let leverageScore1D = 0;
	let leverageScore1W = 0;
	const funding = btcFeeds.fundingRatePct;
	const oiChg24 = btcFeeds.openInterestChange24hPct;
	const lsRatio = btcFeeds.longShortRatio;
	let leverageEff = "NEUTRAL";
	if (btcFeeds.isDerivativesAvailable) {
		if (funding >= .035) {
			leverageScore1D -= 5.5;
			leverageScore1W -= 2.5;
		} else if (funding >= .018) leverageScore1D -= 2.5;
		else if (funding <= -.01) {
			leverageScore1D += 5;
			leverageScore1W += 3;
		}
		if (typeof oiChg24 === "number") {
			if (spotChg >= .8 && oiChg24 >= 2) {
				leverageScore1D += 3.5;
				leverageScore1W += 3;
			} else if (spotChg <= -.8 && oiChg24 >= 2) leverageScore1D -= 3.5;
			else if (spotChg <= -.8 && oiChg24 <= -2) leverageScore1W += 2.5;
		}
		if (typeof lsRatio === "number") {
			if (lsRatio >= 2.65 && spotChg <= .5) leverageScore1D -= 3;
			else if (lsRatio <= .85) {
				leverageScore1D += 3;
				leverageScore1W += 2;
			}
		}
		score1D += leverageScore1D;
		score1W += leverageScore1W;
		leverageEff = leverageScore1D >= 1.5 ? "BULLISH" : leverageScore1D <= -1.5 ? "BEARISH" : "NEUTRAL";
		if (Math.abs(leverageScore1D) >= 2 || Math.abs(leverageScore1W) >= 2) drivers.push({
			id: "btc-derivatives-leverage",
			category: "FLOWS_CHINA_COT",
			effect: leverageEff,
			weight: Math.round(Math.max(Math.abs(leverageScore1D), Math.abs(leverageScore1W)) + 1),
			labelId: leverageEff === "BULLISH" ? "Posisi Derivatif & Potensi Short-Squeeze" : "Kepadatan Leverage Long & Risiko Squeeze Turun",
			labelEn: leverageEff === "BULLISH" ? "Derivatives Positioning & Short-Squeeze Fuel" : "Crowded Perpetual Leverage & Flush Risk",
			metricText: `Fund ${funding >= 0 ? "+" : ""}${funding.toFixed(4)}% · OI ${typeof oiChg24 === "number" ? `${oiChg24 >= 0 ? "+" : ""}${oiChg24.toFixed(1)}%` : "—"}`,
			explainId: leverageEff === "BULLISH" ? "Funding negatif atau pembilasan Open Interest membuat posisi short rentan tersapu naik (short-covering) jika ada pemicu beli." : "Posisi long ber-leverage di futures relatif padat (funding tinggi / rasio akun long tinggi), meningkatkan risiko sapuan turun (shakeout) 1D.",
			explainEn: leverageEff === "BULLISH" ? "Negative/neutral funding or cleared Open Interest leaves shorts vulnerable to squeeze rebounds." : "Crowded leveraged long exposure raises near-term shakeout / liquidation risk on 1D."
		});
		tiles.push({
			id: "btc-funding-oi",
			labelId: "Funding & OI Futures",
			labelEn: "Funding & OI",
			sourceTagId: "Binance Perps",
			sourceTagEn: "Binance Perps",
			metricValue: `${funding >= 0 ? "+" : ""}${funding.toFixed(4)}%`,
			metricSub: `OI ${btcFeeds.openInterestBtc > 0 ? `${(btcFeeds.openInterestBtc / 1e3).toFixed(1)}k BTC` : "—"}${typeof oiChg24 === "number" ? ` (${oiChg24 >= 0 ? "+" : ""}${oiChg24.toFixed(1)}%)` : ""}`,
			xauEffect: leverageEff,
			intensity: Math.abs(leverageScore1D) >= 5 ? 3 : Math.abs(leverageScore1D) >= 2.5 ? 2 : leverageEff === "NEUTRAL" ? 0 : 1,
			impactShortId: funding <= -.01 ? "Short Padat (Squeeze)" : funding >= .03 ? "Over-Leveraged Long" : "Leverage Sehat",
			impactShortEn: funding <= -.01 ? "Short Squeeze Setup" : funding >= .03 ? "Crowded Longs" : "Balanced Leverage",
			detailId: `Funding 8J ${funding.toFixed(4)}% (${btcFeeds.annualizedFundingPct.toFixed(1)}% APR). Perubahan Open Interest 24J: ${typeof oiChg24 === "number" ? `${oiChg24 >= 0 ? "+" : ""}${oiChg24.toFixed(2)}%` : "—"}.`,
			detailEn: `8H Funding ${funding.toFixed(4)}% (${btcFeeds.annualizedFundingPct.toFixed(1)}% APR). 24H Open Interest delta: ${typeof oiChg24 === "number" ? `${oiChg24 >= 0 ? "+" : ""}${oiChg24.toFixed(2)}%` : "—"}.`,
			isAvailable: true
		});
		const lsEff = typeof lsRatio === "number" ? lsRatio >= 2.65 ? "BEARISH" : lsRatio <= .85 ? "BULLISH" : "NEUTRAL" : "NEUTRAL";
		tiles.push({
			id: "btc-ls-ratio",
			labelId: "Rasio Long / Short Akun",
			labelEn: "Long / Short Ratio",
			sourceTagId: "Sentimen Ritel",
			sourceTagEn: "Account Skew",
			metricValue: typeof lsRatio === "number" ? `${lsRatio.toFixed(2)}x` : "—",
			metricSub: typeof btcFeeds.longAccountPct === "number" ? `${btcFeeds.longAccountPct.toFixed(1)}% Long vs ${(100 - btcFeeds.longAccountPct).toFixed(1)}% Short` : "—",
			xauEffect: lsEff,
			intensity: lsEff === "NEUTRAL" ? 0 : 2,
			impactShortId: lsEff === "BEARISH" ? "Ritel Padat Long (Waspada)" : lsEff === "BULLISH" ? "Ritel Banyak Short" : "Posisi Berimbang",
			impactShortEn: lsEff === "BEARISH" ? "Crowded Retail Longs" : lsEff === "BULLISH" ? "Short Skew Fuel" : "Balanced Accounts",
			detailId: lsEff === "BEARISH" ? "Mayoritas akun ritel bertumpuk di posisi Long — secara kontrarian rawan guncangan stop-loss turun sebelum tren sehat kembali." : "Rasio akun tidak menunjukkan ketimpangan ritel yang ekstrem.",
			detailEn: lsEff === "BEARISH" ? "Retail accounts are heavily skewed Long — contrarian shakeout warning if price fails to break out." : "Account positioning shows no extreme retail skew.",
			isAvailable: typeof lsRatio === "number"
		});
	} else tiles.push({
		id: "btc-funding-oi",
		labelId: "Funding & OI Futures",
		labelEn: "Funding & OI",
		sourceTagId: "Binance Perps",
		sourceTagEn: "Binance Perps",
		metricValue: "—",
		metricSub: "Unavailable",
		xauEffect: "NEUTRAL",
		intensity: 0,
		impactShortId: "Tidak Tersedia",
		impactShortEn: "Unavailable",
		detailId: "Data Funding Rate & Open Interest sementara tidak tersedia.",
		detailEn: "Funding Rate & Open Interest feed unavailable.",
		isAvailable: false
	}, {
		id: "btc-ls-ratio",
		labelId: "Rasio Long / Short Akun",
		labelEn: "Long / Short Ratio",
		sourceTagId: "Sentimen Ritel",
		sourceTagEn: "Account Skew",
		metricValue: "—",
		metricSub: "Unavailable",
		xauEffect: "NEUTRAL",
		intensity: 0,
		impactShortId: "Tidak Tersedia",
		impactShortEn: "Unavailable",
		detailId: "Rasio Long/Short sementara tidak tersedia.",
		detailEn: "Long/Short ratio temporarily unavailable.",
		isAvailable: false
	});
	const ibit = btcFeeds.ibitEtf;
	const qqq = btcFeeds.qqqEtf;
	const nowDayUtc = new Date(nowMs).getUTCDay();
	const isEquityWeekend = nowDayUtc === 0 || nowDayUtc === 6;
	const etfDayWeight = isEquityWeekend ? .35 : 1;
	if (ibit?.isAvailable) {
		const ibitScore1D = Math.max(-7, Math.min(7, ibit.changePercent * 1.3)) * etfDayWeight;
		const ibitScore1W = Math.max(-8, Math.min(8, (ibit.change5dPercent ?? ibit.changePercent) * .9));
		score1D += ibitScore1D;
		score1W += ibitScore1W;
		score1M += ibitScore1W * .7;
		const ibitEff = ibitScore1W >= 1.5 ? "BULLISH" : ibitScore1W <= -1.5 ? "BEARISH" : "NEUTRAL";
		if (ibitEff !== "NEUTRAL") drivers.push({
			id: "btc-spot-etf-ibit",
			category: "FLOWS_CHINA_COT",
			effect: ibitEff,
			weight: Math.round(Math.abs(ibitScore1W)),
			labelId: ibitEff === "BULLISH" ? "Arus Institusional Spot ETF (IBIT BlackRock)" : "Tekanan Keluar ETF Spot Bitcoin (IBIT)",
			labelEn: ibitEff === "BULLISH" ? "Spot Bitcoin ETF Institutional Bid (IBIT)" : "Spot Bitcoin ETF Outflow Pressure (IBIT)",
			metricText: `IBIT ${ibit.changePercent >= 0 ? "+" : ""}${ibit.changePercent.toFixed(2)}% (1D) · ${(ibit.change5dPercent ?? 0) >= 0 ? "+" : ""}${(ibit.change5dPercent ?? 0).toFixed(2)}% (5D)`,
			explainId: ibitEff === "BULLISH" ? "Performa mingguan ETF spot BlackRock IBIT mengonfirmasi arus masuk modal institusional Wall Street ke Bitcoin." : "Pelemahan ETF IBIT dalam sepekan terakhir menandakan aliran masuk dana institusional AS sedang melambat atau keluar.",
			explainEn: ibitEff === "BULLISH" ? "BlackRock IBIT weekly strength reflects constructive Wall Street institutional ETF demand." : "Recent IBIT softness signals cooling Wall Street Spot ETF allocation."
		});
		tiles.push({
			id: "btc-ibit-etf",
			labelId: "Spot ETF (IBIT)",
			labelEn: "Spot ETF (IBIT)",
			sourceTagId: isEquityWeekend ? "Tutup Jumat" : "Nasdaq ETF",
			sourceTagEn: isEquityWeekend ? "Fri Close" : "Nasdaq ETF",
			metricValue: `${ibit.changePercent >= 0 ? "+" : ""}${ibit.changePercent.toFixed(2)}%`,
			metricSub: `5D ${(ibit.change5dPercent ?? 0) >= 0 ? "+" : ""}${(ibit.change5dPercent ?? 0).toFixed(2)}%`,
			xauEffect: ibitEff,
			intensity: Math.abs(ibitScore1W) >= 5 ? 3 : Math.abs(ibitScore1W) >= 2.5 ? 2 : ibitEff === "NEUTRAL" ? 0 : 1,
			impactShortId: ibitEff === "BULLISH" ? "Akumulasi ETF" : ibitEff === "BEARISH" ? "Tekanan ETF" : "ETF Netral",
			impactShortEn: ibitEff === "BULLISH" ? "ETF Inflow Bias" : ibitEff === "BEARISH" ? "ETF Outflow Bias" : "ETF Neutral",
			detailId: `ETF Spot Bitcoin terbesar IBIT bergerak ${ibit.changePercent.toFixed(2)}% (sesi terakhir) dan ${(ibit.change5dPercent ?? 0).toFixed(2)}% dalam 5 hari.${isEquityWeekend ? " Bursa saham AS libur akhir pekan." : ""}`,
			detailEn: `Largest spot BTC ETF (IBIT) moved ${ibit.changePercent.toFixed(2)}% last session and ${(ibit.change5dPercent ?? 0).toFixed(2)}% over 5D.${isEquityWeekend ? " US equity markets closed for weekend." : ""}`,
			isAvailable: true
		});
	} else tiles.push({
		id: "btc-ibit-etf",
		labelId: "Spot ETF (IBIT)",
		labelEn: "Spot ETF (IBIT)",
		sourceTagId: "Nasdaq ETF",
		sourceTagEn: "Nasdaq ETF",
		metricValue: "—",
		metricSub: "Unavailable",
		xauEffect: "NEUTRAL",
		intensity: 0,
		impactShortId: "Tidak Tersedia",
		impactShortEn: "Unavailable",
		detailId: "Data ETF IBIT sementara tidak tersedia.",
		detailEn: "IBIT ETF data temporarily unavailable.",
		isAvailable: false
	});
	let macroLiquidityScore1D = 0;
	let macroLiquidityScore1W = 0;
	let macroLiquidityScore1M = 0;
	if (dxy.isAvailable !== false && dxy.price > 0) {
		const dxyBtcImpact = Math.max(-9, Math.min(9, -dxy.changePercent * 8.5)) * (isEquityWeekend ? .5 : 1);
		macroLiquidityScore1D += dxyBtcImpact;
		macroLiquidityScore1W += dxyBtcImpact * .7;
		macroLiquidityScore1M += dxyBtcImpact * .4;
	}
	if (us10y.isAvailable !== false && us10y.price > 0) {
		const y10Impact = Math.max(-7, Math.min(7, -us10y.changePercent * 4.5)) * (isEquityWeekend ? .5 : 1);
		macroLiquidityScore1D += y10Impact;
		macroLiquidityScore1W += y10Impact * .65;
		if (us10y.price >= 4.75) macroLiquidityScore1M -= 3.5;
	}
	if (us02y?.isAvailable !== false && us02y && us02y.price > 0) {
		const y2Impact = Math.max(-6, Math.min(6, -us02y.changePercent * 4)) * (isEquityWeekend ? .5 : 1);
		macroLiquidityScore1D += y2Impact;
		macroLiquidityScore1W += y2Impact * .55;
	}
	if (cmeFedWatch.isAvailable) {
		const fedBoost = cmeFedWatch.dominantOutcome === "CUT" ? 8.5 : cmeFedWatch.dominantOutcome === "HIKE" ? -9 : cmeFedWatch.hawkishShiftDetected ? -5 : (cmeFedWatch.cutProbability ?? 50) < 35 ? -3 : 0;
		macroLiquidityScore1D += fedBoost * .35;
		macroLiquidityScore1W += fedBoost * .65;
		macroLiquidityScore1M += fedBoost;
	}
	if (extendedFeeds.tipEtf?.isAvailable && extendedFeeds.iefEtf?.isAvailable) {
		const tipIefDiff = extendedFeeds.tipEtf.changePercent - extendedFeeds.iefEtf.changePercent;
		macroLiquidityScore1W += Math.max(-4, Math.min(4, tipIefDiff * 3));
		macroLiquidityScore1M += Math.max(-5, Math.min(5, tipIefDiff * 4));
	}
	if (vix?.isAvailable && vix.price >= 24) {
		const vixDrag = Math.min(7, (vix.price - 22) * .9);
		macroLiquidityScore1D -= vixDrag;
		macroLiquidityScore1W -= vixDrag * .6;
	}
	score1D += macroLiquidityScore1D;
	score1W += macroLiquidityScore1W;
	score1M += macroLiquidityScore1M;
	const macroEff = macroLiquidityScore1W >= 2 ? "BULLISH" : macroLiquidityScore1W <= -2 ? "BEARISH" : "NEUTRAL";
	if (Math.abs(macroLiquidityScore1W) >= 2 || Math.abs(macroLiquidityScore1M) >= 2.5) drivers.push({
		id: "btc-macro-usd-liquidity",
		category: "RATES_REAL_YIELD",
		effect: macroEff,
		weight: Math.round(Math.max(Math.abs(macroLiquidityScore1W), Math.abs(macroLiquidityScore1M))),
		labelId: macroEff === "BULLISH" ? "Likuiditas USD & Imbal Hasil Obligasi Mendukung" : "Pengetatan Dolar (DXY) & Suku Bunga Tinggi AS",
		labelEn: macroEff === "BULLISH" ? "Easing US Yields & Supportive Dollar Liquidity" : "Tight US Dollar (DXY) & High-Rate Liquidity Drag",
		metricText: `DXY ${dxy.isAvailable !== false ? dxy.price.toFixed(2) : "—"} · US10Y ${us10y.isAvailable !== false ? `${us10y.price.toFixed(2)}%` : "—"}`,
		explainId: macroEff === "BULLISH" ? "Pelemahan Dolar AS atau penurunan imbal hasil obligasi memperlonggar kondisi likuiditas global yang disukai aset berisiko seperti Bitcoin." : "Imbal hasil obligasi AS yang bertahan tinggi (>4.75%) atau penguatan DXY menyedot likuiditas spekulatif jangka pendek dari pasar kripto.",
		explainEn: macroEff === "BULLISH" ? "Softer US Dollar and easing Treasury yields expand global liquidity appetite for Bitcoin." : "Elevated US Treasury yields (>4.75%) and firmer USD tighten speculative liquidity for crypto."
	});
	tiles.push({
		id: "btc-macro-liquidity",
		labelId: "Likuiditas DXY & Yield",
		labelEn: "DXY & Yields",
		sourceTagId: "Makro AS",
		sourceTagEn: "US Macro",
		metricValue: dxy.isAvailable !== false ? `${dxy.price.toFixed(2)}` : "—",
		metricSub: `US10Y ${us10y.isAvailable !== false ? `${us10y.price.toFixed(2)}%` : "—"}`,
		xauEffect: macroEff,
		intensity: Math.abs(macroLiquidityScore1W) >= 6 ? 3 : Math.abs(macroLiquidityScore1W) >= 3 ? 2 : macroEff === "NEUTRAL" ? 0 : 1,
		impactShortId: macroEff === "BULLISH" ? "Likuiditas Longgar" : macroEff === "BEARISH" ? "Likuiditas Ketat" : "Makro Seimbang",
		impactShortEn: macroEff === "BULLISH" ? "Liquidity Tailwind" : macroEff === "BEARISH" ? "Tight Liquidity" : "Balanced Macro",
		detailId: `DXY ${dxy.price.toFixed(2)} (${dxy.changePercent >= 0 ? "+" : ""}${dxy.changePercent.toFixed(2)}%) · US10Y ${us10y.price.toFixed(2)}% · US02Y ${us02y?.isAvailable ? `${us02y.price.toFixed(2)}%` : "—"}.`,
		detailEn: `DXY ${dxy.price.toFixed(2)} (${dxy.changePercent >= 0 ? "+" : ""}${dxy.changePercent.toFixed(2)}%) · US10Y ${us10y.price.toFixed(2)}% · US02Y ${us02y?.isAvailable ? `${us02y.price.toFixed(2)}%` : "—"}.`,
		isAvailable: dxy.isAvailable !== false || us10y.isAvailable !== false
	});
	const qqqMove1D = qqq?.isAvailable ? qqq.changePercent : 0;
	const qqqMove5D = qqq?.isAvailable ? qqq.change5dPercent ?? qqq.changePercent : 0;
	if (qqq?.isAvailable) {
		const qqqScore = Math.max(-5, Math.min(5, qqqMove1D * 2.2 * etfDayWeight + qqqMove5D * .7));
		score1D += qqqScore * .55;
		score1W += qqqScore * .75;
		const qqqEff = qqqScore >= 1.2 ? "BULLISH" : qqqScore <= -1.2 ? "BEARISH" : "NEUTRAL";
		tiles.push({
			id: "btc-qqq-beta",
			labelId: "Nasdaq 100 (QQQ)",
			labelEn: "Nasdaq 100 (QQQ)",
			sourceTagId: isEquityWeekend ? "Tutup Jumat" : "Risk Appetite",
			sourceTagEn: isEquityWeekend ? "Fri Close" : "Risk Beta",
			metricValue: `${qqqMove1D >= 0 ? "+" : ""}${qqqMove1D.toFixed(2)}%`,
			metricSub: `5D ${qqqMove5D >= 0 ? "+" : ""}${qqqMove5D.toFixed(2)}%`,
			xauEffect: qqqEff,
			intensity: Math.abs(qqqScore) >= 3.5 ? 2 : qqqEff === "NEUTRAL" ? 0 : 1,
			impactShortId: qqqEff === "BULLISH" ? "Tech Risk-On" : qqqEff === "BEARISH" ? "Tech Risk-Off" : "Beta Netral",
			impactShortEn: qqqEff === "BULLISH" ? "Tech Risk-On" : qqqEff === "BEARISH" ? "Tech Risk-Off" : "Neutral Beta",
			detailId: "Bitcoin memiliki korelasi likuiditas tinggi terhadap indeks teknologi Nasdaq (QQQ) di sesi Wall Street.",
			detailEn: "Bitcoin tracks high-beta liquidity appetite alongside Nasdaq 100 (QQQ) during US sessions.",
			isAvailable: true
		});
	} else tiles.push({
		id: "btc-qqq-beta",
		labelId: "Nasdaq 100 (QQQ)",
		labelEn: "Nasdaq 100 (QQQ)",
		sourceTagId: "Risk Beta",
		sourceTagEn: "Risk Beta",
		metricValue: "—",
		metricSub: "Unavailable",
		xauEffect: "NEUTRAL",
		intensity: 0,
		impactShortId: "Tidak Tersedia",
		impactShortEn: "Unavailable",
		detailId: "Data QQQ sementara tidak tersedia.",
		detailEn: "QQQ data unavailable.",
		isAvailable: false
	});
	const fng = btcFeeds.fearGreedValue;
	if (typeof fng === "number") {
		let fng1D = 0;
		let fng1W = 0;
		let fng1M = 0;
		let fngEff = "NEUTRAL";
		if (fng <= 20) {
			fng1D = -1.5;
			fng1W = 6;
			fng1M = 9;
			fngEff = "BULLISH";
		} else if (fng <= 35) {
			fng1W = 3;
			fng1M = 5;
			fngEff = "BULLISH";
		} else if (fng >= 80) {
			fng1D = -4;
			fng1W = -5.5;
			fng1M = -2;
			fngEff = "BEARISH";
		}
		score1D += fng1D;
		score1W += fng1W;
		score1M += fng1M;
		if (fngEff !== "NEUTRAL") drivers.push({
			id: "btc-fear-greed-sentiment",
			category: "CREDIT_GEOPOLITICS",
			effect: fngEff,
			weight: Math.round(Math.max(Math.abs(fng1W), Math.abs(fng1M))),
			labelId: fng <= 25 ? "Zona Extreme Fear (Peluang Akumulasi Kontrarian 1W/1M)" : "Sentimen Greed Ekstrem (Rawan Profit Taking)",
			labelEn: fng <= 25 ? "Extreme Fear Zone (Contrarian 1W/1M Reversal Setup)" : "Extreme Greed Overheating (Profit-Taking Risk)",
			metricText: `Fear & Greed: ${fng}/100 (${btcFeeds.fearGreedLabel || "—"})`,
			explainId: fng <= 25 ? "Indeks Fear & Greed berada di zona ketakutan ekstrem (<=25). Secara historis fase kapitulasi ini rawan volatilitas harian, tetapi menjadi area akumulasi struktural 1 minggu hingga 1 bulan." : "Euforia pasar sudah sangat tinggi (>=80), meningkatkan peluang koreksi sehat akibat ambil untung.",
			explainEn: fng <= 25 ? "Fear & Greed sits in Extreme Fear (<=25): volatile intraday, yet historically attractive asymmetric risk-reward over 1W–1M." : "Market euphoria is stretched (>=80), raising near-term profit-taking risk."
		});
		tiles.push({
			id: "btc-fear-greed",
			labelId: "Fear & Greed Kripto",
			labelEn: "Crypto Fear & Greed",
			sourceTagId: "Sentimen Global",
			sourceTagEn: "Global Sentiment",
			metricValue: `${fng}/100`,
			metricSub: btcFeeds.fearGreedLabel || "—",
			xauEffect: fngEff,
			intensity: fng <= 20 || fng >= 80 ? 3 : fng <= 35 || fng >= 70 ? 2 : 0,
			impactShortId: fng <= 20 ? "Kapitulasi (Kontrarian)" : fng >= 80 ? "Euforia Ekstrem" : "Sentimen Normal",
			impactShortEn: fng <= 20 ? "Extreme Fear (Contrarian)" : fng >= 80 ? "Extreme Greed" : "Balanced Mood",
			detailId: `Indeks Fear & Greed saat ini ${fng}/100 (${btcFeeds.fearGreedLabel || "—"}).`,
			detailEn: `Fear & Greed currently reads ${fng}/100 (${btcFeeds.fearGreedLabel || "—"}).`,
			isAvailable: true
		});
	} else tiles.push({
		id: "btc-fear-greed",
		labelId: "Fear & Greed Kripto",
		labelEn: "Crypto Fear & Greed",
		sourceTagId: "Sentimen Global",
		sourceTagEn: "Global Sentiment",
		metricValue: "—",
		metricSub: "Unavailable",
		xauEffect: "NEUTRAL",
		intensity: 0,
		impactShortId: "Tidak Tersedia",
		impactShortEn: "Unavailable",
		detailId: "Indeks Fear & Greed sementara tidak tersedia.",
		detailEn: "Fear & Greed index temporarily unavailable.",
		isAvailable: false
	});
	const dom = btcFeeds.btcDominancePct;
	const mcapChg = btcFeeds.globalMcapChange24hPct;
	if (typeof dom === "number" || typeof mcapChg === "number") {
		const domEff = typeof mcapChg === "number" && mcapChg >= 1.2 ? "BULLISH" : typeof mcapChg === "number" && mcapChg <= -1.8 ? "BEARISH" : "NEUTRAL";
		if (typeof mcapChg === "number") score1D += Math.max(-3.5, Math.min(3.5, mcapChg * .7));
		tiles.push({
			id: "btc-dominance",
			labelId: "Dominasi BTC & Market Cap",
			labelEn: "BTC Dom & Market Cap",
			sourceTagId: "Struktur Pasar",
			sourceTagEn: "Market Breadth",
			metricValue: typeof dom === "number" ? `${dom.toFixed(1)}%` : "—",
			metricSub: typeof mcapChg === "number" ? `Total Cap ${mcapChg >= 0 ? "+" : ""}${mcapChg.toFixed(2)}% (24H)` : "BTC.D",
			xauEffect: domEff,
			intensity: domEff === "NEUTRAL" ? 0 : 1,
			impactShortId: domEff === "BULLISH" ? "Modal Masuk Kripto" : domEff === "BEARISH" ? "Arus Keluar Pasar" : "Rotasi Stabil",
			impactShortEn: domEff === "BULLISH" ? "Broad Inflow" : domEff === "BEARISH" ? "Cap Outflow" : "Steady Breadth",
			detailId: `Dominasi kapitalisasi Bitcoin di ${typeof dom === "number" ? `${dom.toFixed(2)}%` : "—"} dari total pasar kripto.`,
			detailEn: `Bitcoin market-cap dominance stands at ${typeof dom === "number" ? `${dom.toFixed(2)}%` : "—"}.`,
			isAvailable: true
		});
	} else tiles.push({
		id: "btc-dominance",
		labelId: "Dominasi BTC & Market Cap",
		labelEn: "BTC Dom & Market Cap",
		sourceTagId: "Struktur Pasar",
		sourceTagEn: "Market Breadth",
		metricValue: "—",
		metricSub: "Unavailable",
		xauEffect: "NEUTRAL",
		intensity: 0,
		impactShortId: "Tidak Tersedia",
		impactShortEn: "Unavailable",
		detailId: "Data dominasi pasar global sementara tidak tersedia.",
		detailEn: "Global BTC dominance feed unavailable.",
		isAvailable: false
	});
	const cotBtc = btcFeeds.cotBtc;
	if (cotBtc?.isAvailable) {
		let cotEff = "NEUTRAL";
		if (cotBtc.crowdingState === "WASHED_OUT_SHORT") {
			score1W += 4.5;
			score1M += 7;
			cotEff = "BULLISH";
		} else if (cotBtc.crowdingState === "EXTREME_LONG") {
			score1D -= 2;
			score1W -= 2.5;
			cotEff = "BEARISH";
		}
		tiles.push({
			id: "btc-cftc-cme",
			labelId: "CFTC CME Bitcoin",
			labelEn: "CFTC CME Bitcoin",
			sourceTagId: "Institusi Mingguan",
			sourceTagEn: "Weekly Institutions",
			metricValue: `${cotBtc.netPercentile1y.toFixed(0)}/100`,
			metricSub: `${cotBtc.netSpeculativeContracts >= 0 ? "+" : ""}${cotBtc.netSpeculativeContracts.toLocaleString()} (${cotBtc.reportDate})`,
			xauEffect: cotEff,
			intensity: cotEff === "NEUTRAL" ? 0 : 2,
			impactShortId: cotEff === "BULLISH" ? "Posisi Ringan (Ruang Naik)" : cotEff === "BEARISH" ? "CME Padat Long" : "Institusi Netral",
			impactShortEn: cotEff === "BULLISH" ? "Light Positioning" : cotEff === "BEARISH" ? "Crowded CME Longs" : "Neutral CME",
			detailId: cotBtc.noteId,
			detailEn: cotBtc.noteEn,
			isAvailable: true
		});
	} else tiles.push({
		id: "btc-cftc-cme",
		labelId: "CFTC CME Bitcoin",
		labelEn: "CFTC CME Bitcoin",
		sourceTagId: "Institusi Mingguan",
		sourceTagEn: "Weekly Institutions",
		metricValue: "—",
		metricSub: "Unavailable",
		xauEffect: "NEUTRAL",
		intensity: 0,
		impactShortId: "Tidak Tersedia",
		impactShortEn: "Unavailable",
		detailId: "Laporan CFTC CME Bitcoin sementara tidak tersedia.",
		detailEn: "CFTC CME Bitcoin report unavailable.",
		isAvailable: false
	});
	const compressCore = (raw) => {
		const abs = Math.abs(raw);
		if (abs <= 22) return raw;
		return Math.sign(raw) * (22 + (abs - 22) * .45);
	};
	const bull1D = clampProb(50 + compressCore(score1D));
	const bull1W = clampProb(50 + compressCore(score1W));
	const bull1M = clampProb(50 + compressCore(score1M));
	const bear1D = 100 - bull1D;
	const bear1W = 100 - bull1W;
	const bear1M = 100 - bull1M;
	const bullishProbability = clampProb(bull1D * .3 + bull1W * .4 + bull1M * .3);
	const bearishProbability = 100 - bullishProbability;
	const getBiasFromProb = (bull) => bull >= 54 ? "BULLISH" : bull <= 46 ? "BEARISH" : "NEUTRAL";
	const overallBias = getBiasFromProb(bullishProbability);
	const bias1D = getBiasFromProb(bull1D);
	const bias1W = getBiasFromProb(bull1W);
	const bias1M = getBiasFromProb(bull1M);
	let marketRegime = "CONSOLIDATION_NEUTRAL";
	let regimeLabelId = "Konsolidasi Seimbang (Menunggu Katalis Likuiditas)";
	let regimeLabelEn = "Balanced Consolidation (Awaiting Liquidity Catalyst)";
	if (typeof fng === "number" && fng <= 20 && (spotChg <= -1 || macroEff === "BEARISH")) {
		marketRegime = "CAPITULATION_WASHOUT";
		regimeLabelId = "Fase Kapitulasi & Extreme Fear (Volatil Intraday / Akumulasi Bertahap 1M)";
		regimeLabelEn = "Capitulation & Extreme Fear (Volatile 1D / Structural 1M Accumulation Window)";
	} else if (btcFeeds.isDerivativesAvailable && (funding >= .035 || (lsRatio ?? 0) >= 2.7)) {
		marketRegime = "LEVERAGE_OVERHEATED_SQUEEZE_RISK";
		regimeLabelId = "Leverage Futures Terlalu Padat (Rawan Guncangan Turun 1D)";
		regimeLabelEn = "Overheated Futures Leverage (Elevated 1D Shakeout Risk)";
	} else if (macroEff === "BEARISH" && overallBias === "BEARISH") {
		marketRegime = "MACRO_TIGHTENING_RISK_OFF";
		regimeLabelId = "Tekanan Likuiditas Makro (Yield Tinggi / Dolar Kuat)";
		regimeLabelEn = "Macro Liquidity Tightening (Firm USD & Elevated Yields)";
	} else if (ibit?.isAvailable && (ibit.change5dPercent ?? 0) >= 2 && overallBias === "BULLISH") {
		marketRegime = "ETF_INSTITUTIONAL_ACCUMULATION";
		regimeLabelId = "Akumulasi Institusional ETF Spot (IBIT) & Ekspansi";
		regimeLabelEn = "Spot ETF Institutional Accumulation (IBIT) & Expansion";
	} else if (overallBias === "BULLISH") {
		marketRegime = "LIQUIDITY_EXPANSION_BULL";
		regimeLabelId = "Dukungan Likuiditas & Pemulihan Struktur Kripto";
		regimeLabelEn = "Constructive Liquidity & Crypto Trend Support";
	}
	drivers.sort((a, b) => b.weight - a.weight);
	const bullishCount = tiles.filter((t) => t.xauEffect === "BULLISH").length;
	const bearishCount = tiles.filter((t) => t.xauEffect === "BEARISH").length;
	const availableCount = tiles.filter((t) => t.isAvailable).length;
	const neutralCount = tiles.length - bullishCount - bearishCount;
	const signedHeatSum = tiles.reduce((acc, t) => acc + (t.xauEffect === "BULLISH" ? t.intensity : t.xauEffect === "BEARISH" ? -t.intensity : 0), 0);
	const heatScore = availableCount > 0 ? Math.max(-100, Math.min(100, Math.round(signedHeatSum / (availableCount * 2.2) * 100))) : 0;
	let verdict = "MIXED";
	let verdictTitleId = "Sinyal BTC Terbelah (Selektif)";
	let verdictTitleEn = "Mixed BTC Signals (Selective)";
	if (heatScore >= 40) {
		verdict = "STRONG_BULLISH";
		verdictTitleId = "Konfluensi Kuat Bullish BTC";
		verdictTitleEn = "Strong Bullish BTC Confluence";
	} else if (heatScore >= 14) {
		verdict = "BULLISH";
		verdictTitleId = "Condong Bullish BTC";
		verdictTitleEn = "Bullish BTC Tilt";
	} else if (heatScore <= -40) {
		verdict = "STRONG_BEARISH";
		verdictTitleId = "Tekanan Kuat Bearish BTC";
		verdictTitleEn = "Strong Bearish BTC Pressure";
	} else if (heatScore <= -14) {
		verdict = "BEARISH";
		verdictTitleId = "Condong Bearish BTC";
		verdictTitleEn = "Bearish BTC Tilt";
	}
	const heatmap = {
		tiles,
		bullishCount,
		bearishCount,
		neutralCount,
		availableCount,
		heatScore,
		verdict,
		verdictTitleId,
		verdictTitleEn,
		verdictSummaryId: `${bullishCount} pendorong Bullish vs ${bearishCount} Bearish dari ${availableCount} data real-time 24/7 & ETF.`,
		verdictSummaryEn: `${bullishCount} Bullish vs ${bearishCount} Bearish drivers across ${availableCount} live 24/7 & ETF metrics.`,
		lastSyncedAt: btcFeeds.fetchedAt || new Date(nowMs).toISOString()
	};
	const fpRaw = [
		`btc:${marketRegime}:${overallBias}:${Math.round(bullishProbability / 5) * 5}`,
		`h:${bias1D}:${Math.round(bull1D / 5) * 5}-${bias1W}:${Math.round(bull1W / 5) * 5}-${bias1M}`,
		`px:${Math.round((btcFeeds.spotPrice || 0) / 500) * 500}:fund:${funding.toFixed(3)}:fng:${fng ?? "NA"}`,
		`dxy:${dxy.isAvailable ? Math.round(dxy.price * 2) / 2 : 0}:y10:${us10y.isAvailable ? Math.round(us10y.price * 10) / 10 : 0}`
	].join("##");
	let fpHash = 2166136261;
	for (let i = 0; i < fpRaw.length; i++) {
		fpHash ^= fpRaw.charCodeAt(i);
		fpHash = Math.imul(fpHash, 16777619);
	}
	const fundamentalFingerprint = `fbtc-${(fpHash >>> 0).toString(16)}`;
	const changedFactorsId = [];
	const changedFactorsEn = [];
	let hasChanged = false;
	let changeScore = 0;
	if (!previousSnapshot) {
		hasChanged = true;
		changeScore = 100;
		changedFactorsId.push("Pembacaan awal fundamental BTC/USD disusun dari data spot 24/7, derivatif futures, ETF IBIT, dan likuiditas dolar.");
		changedFactorsEn.push("Initial BTC/USD fundamental reading compiled from 24/7 spot, perpetual derivatives, IBIT ETF, and USD liquidity.");
	} else {
		const bullDiff = Math.abs(bullishProbability - previousSnapshot.bullishProbability);
		if (previousSnapshot.marketRegime !== marketRegime) {
			hasChanged = true;
			changeScore += 45;
			changedFactorsId.push(`Regime Bitcoin bergeser ke "${regimeLabelId}".`);
			changedFactorsEn.push(`Bitcoin regime shifted to "${regimeLabelEn}".`);
		}
		if (previousSnapshot.overallBias !== overallBias || bullDiff >= 5) {
			hasChanged = true;
			changeScore += 35;
			changedFactorsId.push(`Peluang arah berubah dari ${previousSnapshot.bullishProbability}% menjadi ${bullishProbability}% Bullish.`);
			changedFactorsEn.push(`Directional probability shifted from ${previousSnapshot.bullishProbability}% to ${bullishProbability}% Bullish.`);
		}
		if (previousSnapshot.fundamentalFingerprint !== fundamentalFingerprint && !hasChanged) {
			hasChanged = true;
			changeScore += 20;
			changedFactorsId.push("Ada pergeseran pada harga spot, funding rate, Fear & Greed, atau arus likuiditas makro.");
			changedFactorsEn.push("Updates detected across spot momentum, perpetual funding, Fear & Greed, or macro liquidity.");
		}
	}
	const cadenceSchedule = computeFundamentalBtcCadenceSlot(nowMs);
	const biasWordId = overallBias === "BULLISH" ? "Cenderung Naik (Bullish)" : overallBias === "BEARISH" ? "Cenderung Turun (Bearish)" : "Netral / Seimbang";
	const biasWordEn = overallBias === "BULLISH" ? "Bullish Tilt" : overallBias === "BEARISH" ? "Bearish Tilt" : "Neutral / Balanced";
	const statusTitleId = !previousSnapshot ? "Analisis Fundamental BTC Siap" : hasChanged ? "Ada Pergeseran Fundamental BTC" : "Struktur Fundamental BTC Masih Sama";
	const statusTitleEn = !previousSnapshot ? "BTC Fundamental Readout Ready" : hasChanged ? "BTC Fundamental Drivers Shifted" : "BTC Fundamental Structure Unchanged";
	const statusDetailId = !previousSnapshot ? "Menggabungkan harga spot 24/7, Funding & Open Interest Binance, Spot ETF IBIT, Fear & Greed, serta likuiditas DXY & yield AS." : hasChanged ? changedFactorsId.join(" ") : `Belum ada perubahan besar sejak pengecekan terakhir — struktur Bitcoin tetap ${biasWordId}.`;
	const statusDetailEn = !previousSnapshot ? "Synthesized from 24/7 spot tape, perpetual funding/OI, Spot ETF IBIT flows, Fear & Greed, and US liquidity." : hasChanged ? changedFactorsEn.join(" ") : `No major structural shift since the last check — Bitcoin remains at ${biasWordEn}.`;
	const topDriver = drivers[0];
	const headlineId = `Fundamental BTC/USD mengarah ${biasWordId} (${bullishProbability}% Bullish / ${bearishProbability}% Bearish) — ${regimeLabelId}.`;
	const headlineEn = `BTC/USD fundamentals lean ${biasWordEn} (${bullishProbability}% Bullish / ${bearishProbability}% Bearish) — ${regimeLabelEn}.`;
	const sectionA_Id = `${hasChanged ? "Pembaruan data 24/7 menempatkan" : "Belum ada perubahan fundamental berarti sejak pengecekan terakhir — struktur pasar menempatkan"} Bitcoin (BTC/USD) di posisi ${biasWordId} (${bullishProbability}% Bullish vs ${bearishProbability}% Bearish). ${topDriver ? `Penggerak terkuat saat ini adalah ${topDriver.labelId.toLowerCase()}: ${topDriver.explainId}` : ""}`.trim();
	const sectionB_Id = `Pada sisi likuiditas makro AS & Dolar: Indeks DXY berada di ${dxy.isAvailable !== false ? `${dxy.price.toFixed(2)} (${dxy.changePercent >= 0 ? "+" : ""}${dxy.changePercent.toFixed(2)}%)` : "—"} dengan yield obligasi AS 10Y di ${us10y.isAvailable !== false ? `${us10y.price.toFixed(2)}%` : "—"}${us02y?.isAvailable ? ` serta 2Y di ${us02y.price.toFixed(2)}%` : ""}. ${ibit?.isAvailable ? `Sementara ETF Spot Bitcoin (IBIT) mencatatkan perubahan ${ibit.changePercent >= 0 ? "+" : ""}${ibit.changePercent.toFixed(2)}% (1D) dan ${(ibit.change5dPercent ?? 0) >= 0 ? "+" : ""}${(ibit.change5dPercent ?? 0).toFixed(2)}% (5D) sebagai cermin arus institusional Wall Street.` : ""}`.trim();
	const sectionC_Id = [
		btcFeeds.isDerivativesAvailable ? `Di pasar derivatif 24/7, Funding Rate berada di ${funding >= 0 ? "+" : ""}${funding.toFixed(4)}% per 8 jam dengan Open Interest ${Math.round(btcFeeds.openInterestBtc).toLocaleString()} BTC${typeof oiChg24 === "number" ? ` (${oiChg24 >= 0 ? "+" : ""}${oiChg24.toFixed(1)}% 24J)` : ""}${typeof lsRatio === "number" ? ` dan rasio Long/Short akun ritel ${lsRatio.toFixed(2)}x.` : "."}` : "",
		typeof fng === "number" ? `Sentimen pasar global (Fear & Greed) terbaca di level ${fng}/100 (${btcFeeds.fearGreedLabel || "—"}).` : "",
		cotBtc?.isAvailable ? `${cotBtc.noteId}.` : ""
	].filter(Boolean).join(" ");
	const sectionD_Id = `Pemetaan 3 horizon: dalam 1 Hari ke depan (1D) BTC/USD condong ${bias1D} (${bull1D}% Bullish), rentang 1 Minggu (1W) ${bias1W} (${bull1W}% Bullish), dan struktural 1 Bulan (1M) ${bias1M} (${bull1M}% Bullish). Skenario ini berisiko berbalik bila terjadi lonjakan suku bunga / DXY secara mendadak, arus keluar besar dari Spot ETF, atau kaskade likuidasi leverage di pasar berjangka.`;
	const sectionA_En = `${hasChanged ? "Incoming 24/7 data places" : "No material shift since the last check — broader crypto structure keeps"} Bitcoin (BTC/USD) at a ${biasWordEn} (${bullishProbability}% Bullish vs ${bearishProbability}% Bearish). ${topDriver ? `The primary driver right now is ${topDriver.labelEn}: ${topDriver.explainEn}` : ""}`.trim();
	const sectionB_En = `On US macro & Dollar liquidity: DXY stands at ${dxy.isAvailable !== false ? `${dxy.price.toFixed(2)} (${dxy.changePercent >= 0 ? "+" : ""}${dxy.changePercent.toFixed(2)}%)` : "—"} alongside US 10Y Treasury yields at ${us10y.isAvailable !== false ? `${us10y.price.toFixed(2)}%` : "—"}${us02y?.isAvailable ? ` and 2Y at ${us02y.price.toFixed(2)}%` : ""}. ${ibit?.isAvailable ? `Meanwhile, Spot Bitcoin ETF IBIT moved ${ibit.changePercent >= 0 ? "+" : ""}${ibit.changePercent.toFixed(2)}% (1D) and ${(ibit.change5dPercent ?? 0) >= 0 ? "+" : ""}${(ibit.change5dPercent ?? 0).toFixed(2)}% (5D) tracking institutional ETF flows.` : ""}`.trim();
	const sectionC_En = [
		btcFeeds.isDerivativesAvailable ? `In 24/7 perpetual derivatives, 8H Funding prints ${funding >= 0 ? "+" : ""}${funding.toFixed(4)}% alongside ${Math.round(btcFeeds.openInterestBtc).toLocaleString()} BTC Open Interest${typeof oiChg24 === "number" ? ` (${oiChg24 >= 0 ? "+" : ""}${oiChg24.toFixed(1)}% 24H)` : ""}${typeof lsRatio === "number" ? ` and a ${lsRatio.toFixed(2)}x account Long/Short ratio.` : "."}` : "",
		typeof fng === "number" ? `Global sentiment (Fear & Greed) sits at ${fng}/100 (${btcFeeds.fearGreedLabel || "—"}).` : "",
		cotBtc?.isAvailable ? `${cotBtc.noteEn}.` : ""
	].filter(Boolean).join(" ");
	const sectionD_En = `3-Horizon roadmap: over the next 1 Day (1D) BTC/USD leans ${bias1D} (${bull1D}% Bullish), over 1 Week (1W) ${bias1W} (${bull1W}% Bullish), and structurally over 1 Month (1M) ${bias1M} (${bull1M}% Bullish). Watch for invalidation on sharp USD yield spikes, heavy ETF outflows, or sudden futures liquidation cascades.`;
	return {
		id: `fbtc-${nowMs}`,
		instrument: "BTCUSD",
		analyzedAt: new Date(nowMs).toISOString(),
		sourceMode: "DETERMINISTIC_FALLBACK",
		modelUsed: "fundamental-btc-engine-v1",
		overallBias,
		bullishProbability,
		bearishProbability,
		horizons: {
			daily1D: {
				horizon: "1D",
				bias: bias1D,
				bullishProbability: bull1D,
				bearishProbability: bear1D,
				headlineId: sanitizeBtcNoBuySell(`Harian (1 Hari): ${bias1D} (${bull1D}% Bullish / ${bear1D}% Bearish)`),
				headlineEn: sanitizeBtcNoBuySell(`1-Day Outlook: ${bias1D} (${bull1D}% Bullish / ${bear1D}% Bearish)`)
			},
			weekly1W: {
				horizon: "1W",
				bias: bias1W,
				bullishProbability: bull1W,
				bearishProbability: bear1W,
				headlineId: sanitizeBtcNoBuySell(`Mingguan (1 Minggu): ${bias1W} (${bull1W}% Bullish / ${bear1W}% Bearish)`),
				headlineEn: sanitizeBtcNoBuySell(`1-Week Outlook: ${bias1W} (${bull1W}% Bullish / ${bear1W}% Bearish)`)
			},
			monthly1M: {
				horizon: "1M",
				bias: bias1M,
				bullishProbability: bull1M,
				bearishProbability: bear1M,
				headlineId: sanitizeBtcNoBuySell(`Bulanan (1 Bulan): ${bias1M} (${bull1M}% Bullish / ${bear1M}% Bearish)`),
				headlineEn: sanitizeBtcNoBuySell(`1-Month Outlook: ${bias1M} (${bull1M}% Bullish / ${bear1M}% Bearish)`)
			}
		},
		marketRegime,
		regimeLabelId,
		regimeLabelEn,
		fundamentalFingerprint,
		changeDetection: {
			hasChanged,
			changeScore,
			previousAnalyzedAt: previousSnapshot?.analyzedAt || null,
			statusTitleId,
			statusTitleEn,
			statusDetailId: sanitizeBtcNoBuySell(statusDetailId),
			statusDetailEn: sanitizeBtcNoBuySell(statusDetailEn),
			changedFactorsId: changedFactorsId.map(sanitizeBtcNoBuySell),
			changedFactorsEn: changedFactorsEn.map(sanitizeBtcNoBuySell)
		},
		cadenceSchedule,
		narrative: {
			id: {
				headlineSummary: sanitizeBtcNoBuySell(headlineId),
				dataStatusNote: sanitizeBtcNoBuySell(statusDetailId),
				sectionA_StatusAndChange: sanitizeBtcNoBuySell(sectionA_Id),
				sectionB_RatesInflationAndGrowth: sanitizeBtcNoBuySell(sectionB_Id),
				sectionC_CrossMarketEquitiesCentralBanks: sanitizeBtcNoBuySell(sectionC_Id || "Posisi derivatif dan sentimen pasar kripto sedang bergerak netral."),
				sectionD_HorizonOutlookAndRisks: sanitizeBtcNoBuySell(sectionD_Id)
			},
			en: {
				headlineSummary: sanitizeBtcNoBuySell(headlineEn),
				dataStatusNote: sanitizeBtcNoBuySell(statusDetailEn),
				sectionA_StatusAndChange: sanitizeBtcNoBuySell(sectionA_En),
				sectionB_RatesInflationAndGrowth: sanitizeBtcNoBuySell(sectionB_En),
				sectionC_CrossMarketEquitiesCentralBanks: sanitizeBtcNoBuySell(sectionC_En || "Crypto derivatives positioning and global sentiment remain balanced."),
				sectionD_HorizonOutlookAndRisks: sanitizeBtcNoBuySell(sectionD_En)
			}
		},
		drivers,
		heatmap,
		evidenceSummary: {
			btcPrice: btcFeeds.isSpotAvailable ? btcFeeds.spotPrice : void 0,
			btcChange24hPct: btcFeeds.isSpotAvailable ? btcFeeds.spotChange24hPct : void 0,
			fundingRatePct: btcFeeds.isDerivativesAvailable ? btcFeeds.fundingRatePct : void 0,
			annualizedFundingPct: btcFeeds.isDerivativesAvailable ? btcFeeds.annualizedFundingPct : void 0,
			openInterestBtc: btcFeeds.isDerivativesAvailable ? btcFeeds.openInterestBtc : void 0,
			openInterestChange24hPct: btcFeeds.openInterestChange24hPct,
			longShortRatio: btcFeeds.longShortRatio,
			longAccountPct: btcFeeds.longAccountPct,
			fearGreedValue: btcFeeds.fearGreedValue,
			fearGreedLabel: btcFeeds.fearGreedLabel,
			btcDominancePct: btcFeeds.btcDominancePct,
			globalMcapChange24hPct: btcFeeds.globalMcapChange24hPct,
			ibitChangePct: ibit?.isAvailable ? ibit.changePercent : void 0,
			ibit5dChangePct: ibit?.isAvailable ? ibit.change5dPercent : void 0,
			qqqChangePct: qqq?.isAvailable ? qqq.changePercent : void 0,
			dxyPrice: dxy.isAvailable !== false && dxy.price > 0 ? dxy.price : void 0,
			dxyChangePct: dxy.isAvailable !== false ? dxy.changePercent : void 0,
			us10yPrice: us10y.isAvailable !== false && us10y.price > 0 ? us10y.price : void 0,
			us10yChangePct: us10y.isAvailable !== false ? us10y.changePercent : void 0,
			us02yPrice: us02y?.isAvailable !== false && us02y && us02y.price > 0 ? us02y.price : void 0,
			vixPrice: vix?.isAvailable ? vix.price : void 0,
			cftcBtcPercentile: cotBtc?.isAvailable ? cotBtc.netPercentile1y : void 0,
			cftcBtcReportDate: cotBtc?.isAvailable ? cotBtc.reportDate : void 0,
			fedWatchDominant: cmeFedWatch.isAvailable ? cmeFedWatch.dominantOutcome : void 0,
			fedWatchCutPct: cmeFedWatch.isAvailable ? cmeFedWatch.cutProbability : void 0,
			activeDriversCount: drivers.length
		}
	};
}
function loadLocalCachedFundamentalBtcSnapshotSync() {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return null;
	try {
		const raw = window.localStorage.getItem(FUNDAMENTAL_BTC_SNAPSHOT_STORAGE_KEY);
		if (!raw) return null;
		const parsed = JSON.parse(raw);
		if (parsed && parsed.instrument === "BTCUSD" && typeof parsed.bullishProbability === "number" && parsed.horizons && parsed.narrative && parsed.heatmap) return parsed;
	} catch {}
	return null;
}
function saveFundamentalBtcSnapshotToLocal(snapshot) {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return;
	try {
		window.localStorage.setItem(FUNDAMENTAL_BTC_SNAPSHOT_STORAGE_KEY, JSON.stringify(snapshot));
	} catch {}
}
function loadActiveFundamentalInstrumentSync() {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return "XAUUSD";
	try {
		return window.localStorage.getItem("tradevault_fundamental_active_instrument_v1") === "BTCUSD" ? "BTCUSD" : "XAUUSD";
	} catch {
		return "XAUUSD";
	}
}
function saveActiveFundamentalInstrument(inst) {
	if (typeof window === "undefined" || typeof window.localStorage === "undefined") return;
	try {
		window.localStorage.setItem(FUNDAMENTAL_ACTIVE_INSTRUMENT_STORAGE_KEY, inst);
	} catch {}
}
// src/utils/clientSideMacroAnalyzer.ts
/**
* Executes server-side Gemini analysis via /api/macro-news/analyze proxy.
* Eliminates browser-side Gemini API calls so the application functions for every user.
* Falls back deterministically to Master Playbook rules + live ZQ=F FedWatch backup if server or quota is unavailable.
*/
async function analyzeMacroWithGeminiClient(params) {
	const { calendarEvents: rawCalendarEvents, intermarketPulse, breakingNews, rssFeedHealth, cmeFedWatchBackup, selectedEventId, forceRefresh = false, priorCalendarEvents } = params;
	recordReleasedActualsToOfflineArchive(rawCalendarEvents, "LIVE_FEED");
	const calendarEvents = hydrateEventsWithOfflineArchive(rawCalendarEvents);
	const fallbackFedWatch = cmeFedWatchBackup && cmeFedWatchBackup.isAvailable ? cmeFedWatchBackup : createUnavailableFedWatchState();
	const baselineSnapshot = computeDeterministicMacroSnapshot({
		calendarEvents,
		intermarketPulse,
		breakingNews,
		cmeFedWatch: fallbackFedWatch,
		selectedEventId,
		sourceMode: "RULE_BASED_FALLBACK",
		modelUsed: "deterministic-playbook-v1",
		priorCalendarEvents
	});
	baselineSnapshot.rssFeedHealth = rssFeedHealth;
	baselineSnapshot.threeSystemState = computeMacroThreeSystemState({
		snapshot: baselineSnapshot,
		selectedEventId
	});
	const requestPayload = {
		forceRefresh,
		selectedEventId,
		baselineSnapshot,
		clientFeeds: {
			calendarEvents,
			intermarketPulse,
			breakingNews,
			rssFeedHealth,
			cmeFedWatch: fallbackFedWatch
		}
	};
	const isDeviceOffline = typeof navigator !== "undefined" && navigator.onLine === false;
	if (isNewsCycleOfflineMode() || isDeviceOffline) return baselineSnapshot;
	const endpoints = getApiEndpointCandidates("/api/macro-news/analyze");
	let bestFallbackSnapshot = null;
	for (const endpoint of endpoints) {
		const res = await nativeAwarePostJson(endpoint, requestPayload, 45e3);
		if (res.ok && res.json?.success && res.json?.snapshot) {
			const candidate = res.json.snapshot;
			const fallbackUsed = typeof res.json.fallbackUsed === "boolean" ? res.json.fallbackUsed : candidate.sourceMode !== "GEMINI_AI";
			const aiErrorCode = typeof res.json.aiErrorCode === "string" && res.json.aiErrorCode.trim() ? res.json.aiErrorCode.trim() : void 0;
			const enriched = {
				...candidate,
				fallbackUsed,
				aiErrorCode,
				isOfflineCached: false
			};
			if (!fallbackUsed && enriched.sourceMode === "GEMINI_AI") return enriched;
			if (!bestFallbackSnapshot) bestFallbackSnapshot = enriched;
		}
	}
	if (bestFallbackSnapshot) return bestFallbackSnapshot;
	return {
		...baselineSnapshot,
		fallbackUsed: true,
		aiErrorCode: "BACKEND_UNREACHABLE"
	};
}
/**
* End-to-end client-side workflow:
* 1. Parallel fetch of ForexFactory + Yahoo Finance 2x2 Grid (DXY, US02Y, US10Y, USOIL) + VIX + GC=F + ZQ=F / ^IRX + Breaking News RSS.
* 2. Analyze via server-side Gemini proxy (/api/macro-news/analyze) including Google Search Grounding for CME FedWatch & live ZQ=F Futures backup.
* 3. Persist verified actuals to Offline Archive & save snapshot to Supabase `macro_news_snapshots`.
*/
var HIST_BACKFILL_LAST_SYNC_KEY = "tradevault_macro_hist_backfill_last_v3";
var HIST_BACKFILL_COOLDOWN_MS = 216e5;
/**
* Ensures the offline archive has the verified Sep–Nov 2026 baseline and pulls up to 90 days
* of released USD macro actuals (CPI, PPI, NFP, PCE, FOMC, GDP, Retail Sales, ISM, Flash PMI, etc.) at 0 Gemini tokens.
*/
async function syncHistoricalActualsArchive(force = false) {
	const seeded = ensureHistoricalActualsArchiveSeeded();
	const isDeviceOffline = typeof navigator !== "undefined" && navigator.onLine === false;
	if (isNewsCycleOfflineMode() || isDeviceOffline) return {
		totalRecords: seeded.length,
		syncedLiveCount: 0
	};
	let shouldFetch = force || seeded.length < 25;
	if (!shouldFetch && typeof window !== "undefined" && typeof localStorage !== "undefined") try {
		const lastRaw = localStorage.getItem(HIST_BACKFILL_LAST_SYNC_KEY);
		const lastMs = lastRaw ? Number(lastRaw) : 0;
		if (!Number.isFinite(lastMs) || Date.now() - lastMs >= HIST_BACKFILL_COOLDOWN_MS) shouldFetch = true;
	} catch {
		shouldFetch = true;
	}
	if (!shouldFetch) return {
		totalRecords: seeded.length,
		syncedLiveCount: 0
	};
	try {
		const backfillEvents = await fetchClientHistoricalActualsBackfill(90);
		if (backfillEvents.length > 0) {
			const updated = recordReleasedActualsToOfflineArchive(backfillEvents, "TV_ENRICH");
			if (typeof window !== "undefined" && typeof localStorage !== "undefined") try {
				localStorage.setItem(HIST_BACKFILL_LAST_SYNC_KEY, String(Date.now()));
			} catch {}
			return {
				totalRecords: updated.length,
				syncedLiveCount: backfillEvents.length
			};
		}
	} catch {}
	return {
		totalRecords: loadOfflineActualsArchive().length,
		syncedLiveCount: 0
	};
}
async function executeClientSideMacroAnalysis(selectedEventId, forceRefresh = false, priorCalendarEvents) {
	ensureHistoricalActualsArchiveSeeded();
	const isManualOffline = isNewsCycleOfflineMode();
	const isDeviceOffline = typeof navigator !== "undefined" && navigator.onLine === false;
	if (isManualOffline || isDeviceOffline) {
		const cachedSnap = loadLocalCachedMacroSnapshotSync();
		if (cachedSnap) return {
			snapshot: {
				...cachedSnap,
				calendarEvents: hydrateEventsWithOfflineArchive(cachedSnap.calendarEvents),
				isOfflineCached: true
			},
			supabaseResult: {
				success: false,
				remoteSaved: false
			}
		};
		if (isManualOffline) throw new Error("Mode Offline aktif dan belum ada cache lokal Trade News tersimpan.");
		const offlineUnavailable = (symbol, yahooTicker, name) => ({
			symbol,
			yahooTicker,
			name,
			price: 0,
			previousClose: 0,
			change: 0,
			changePercent: 0,
			direction: "FLAT",
			goldCorrelationEffect: "NEUTRAL",
			summaryId: `${name} sementara tidak tersedia (Offline)`,
			summaryEn: `${name} unavailable (Offline)`,
			updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
			isAvailable: false
		});
		return {
			snapshot: {
				...analyzeMacroEvent({
					calendarEvents: hydrateEventsWithOfflineArchive([]),
					intermarketPulse: {
						dxy: offlineUnavailable("DXY", "DX-Y.NYB", "US Dollar Index (DXY)"),
						us02y: offlineUnavailable("US02Y", "2YY=F", "US 2Y Treasury Yield"),
						usoil: offlineUnavailable("USOIL", "CL=F", "US Oil WTI Crude"),
						us10y: offlineUnavailable("US10Y", "^TNX", "US 10Y Treasury Yield")
					},
					breakingNews: [],
					cmeFedWatch: resolveSyncedCmeFedWatchState({
						futuresBackup: createUnavailableFedWatchState(),
						forceRefresh: false
					}),
					selectedEventId,
					sourceMode: "RULE_BASED_FALLBACK",
					modelUsed: "rule-based-offline",
					priorCalendarEvents
				}),
				fallbackUsed: true,
				aiErrorCode: "DEVICE_OFFLINE",
				isOfflineCached: true
			},
			supabaseResult: {
				success: false,
				remoteSaved: false
			}
		};
	}
	const [rawCalendarEvents, backfillRes, dxy, us02y, usoil, us10y, vix, goldPositioning, rssResult, eurUsd] = await Promise.all([
		fetchClientForexFactoryCalendar(),
		syncHistoricalActualsArchive(forceRefresh),
		fetchClientYahooAsset("DXY", "DX-Y.NYB", "US Dollar Index (DXY)", 104.85, 104.42),
		fetchClientUs02yPulse(),
		fetchClientYahooAsset("USOIL", "CL=F", "US Oil WTI Crude", 73.4, 71.95),
		fetchClientYahooAsset("US10Y", "^TNX", "US 10Y Treasury Yield", 4.38, 4.31),
		fetchClientVixPulse(),
		fetchClientGoldPositioning(),
		fetchClientBreakingHeadlinesWithHealth(),
		fetchClientExtendedAsset({
			symbol: "EURUSD",
			yahooTicker: "EURUSD=X",
			name: "EUR/USD",
			category: "FX_G10",
			bullishWhenUp: true
		}).catch(() => void 0)
	]);
	if (rawCalendarEvents.length > 0) recordReleasedActualsToOfflineArchive(rawCalendarEvents, "LIVE_FEED");
	let calendarEvents = hydrateEventsWithOfflineArchive(rawCalendarEvents);
	const nowCheckMs = Date.now();
	if (calendarEvents.some((ev) => {
		const evMs = new Date(ev.date).getTime();
		return Number.isFinite(evMs) && isEventReleasedOrImminent(ev.date, nowCheckMs) && nowCheckMs - evMs <= 2592e5 && isPlaceholderMacroValue(ev.actual);
	}) && !forceRefresh && backfillRes.syncedLiveCount === 0) {
		await syncHistoricalActualsArchive(true);
		calendarEvents = hydrateEventsWithOfflineArchive(rawCalendarEvents, nowCheckMs);
	}
	const breakingNews = rssResult.headlines;
	if (breakingNews.length > 0) recordBreakingNewsToMonthlyArchive(breakingNews);
	const rssFeedHealth = rssResult.rssFeedHealth;
	const intermarketPulse = {
		dxy,
		us02y,
		usoil,
		us10y,
		vix,
		goldPositioning,
		eurUsd
	};
	const cmeFedWatchBackup = await fetchClientFedFundsFuturesBackup(us10y);
	const analyzedSnapshot = await analyzeMacroWithGeminiClient({
		calendarEvents,
		intermarketPulse,
		breakingNews,
		rssFeedHealth,
		cmeFedWatchBackup,
		selectedEventId,
		forceRefresh,
		priorCalendarEvents
	});
	if (!analyzedSnapshot.rssFeedHealth && rssFeedHealth) analyzedSnapshot.rssFeedHealth = rssFeedHealth;
	if (calendarEvents.length > 0 && calendarEvents.every((e) => e.isLiveFeed)) {
		const nowMs = Date.now();
		const serverActualBySlot = /* @__PURE__ */ new Map();
		const serverActualByDay = /* @__PURE__ */ new Map();
		if (Array.isArray(analyzedSnapshot.calendarEvents)) {
			const serverEnrichedWithNums = analyzedSnapshot.calendarEvents.filter((sEv) => {
				const sMs = new Date(sEv.date).getTime();
				return !isPlaceholderMacroValue(sEv.actual) && Number.isFinite(sMs) && sMs <= nowMs + 12e4;
			});
			if (serverEnrichedWithNums.length > 0) recordReleasedActualsToOfflineArchive(serverEnrichedWithNums, "TV_ENRICH", void 0, nowMs);
			for (const sEv of serverEnrichedWithNums) {
				const titleKey = normalizeCanonicalMacroTitleKey(sEv.title);
				const slotKey = `${titleKey}|${(sEv.date || "").slice(0, 13)}`;
				const dayKey = `${titleKey}|${(sEv.date || "").slice(0, 10)}`;
				const entry = {
					actual: sEv.actual.trim(),
					actualNum: sEv.actualNum ?? null,
					unit: sEv.unit
				};
				serverActualBySlot.set(slotKey, entry);
				if (!serverActualByDay.has(dayKey)) serverActualByDay.set(dayKey, entry);
			}
		}
		let anyActualUpdated = false;
		const mergedCal = calendarEvents.map((cEv) => {
			const cMs = new Date(cEv.date).getTime();
			if (!(Number.isFinite(cMs) && cMs <= nowMs + 12e4)) return cEv;
			if (isPlaceholderMacroValue(cEv.actual)) {
				const titleKey = normalizeCanonicalMacroTitleKey(cEv.title);
				const slotKey = `${titleKey}|${(cEv.date || "").slice(0, 13)}`;
				const dayKey = `${titleKey}|${(cEv.date || "").slice(0, 10)}`;
				const enriched = serverActualBySlot.get(slotKey) || serverActualByDay.get(dayKey);
				if (enriched) {
					anyActualUpdated = true;
					const evalResult = evaluateSingleEventForGold(cEv.title, enriched.actualNum, cEv.forecastNum, cEv.previousNum);
					return {
						...cEv,
						actual: enriched.actual,
						actualNum: enriched.actualNum,
						unit: enriched.unit || cEv.unit,
						eventBiasForGold: evalResult.bias,
						biasReasonId: evalResult.reasonId,
						biasReasonEn: evalResult.reasonEn,
						actualSource: "TV_ENRICH"
					};
				}
			}
			return cEv;
		});
		analyzedSnapshot.calendarEvents = hydrateEventsWithOfflineArchive(mergedCal, nowMs);
		if (anyActualUpdated) {
			const targetClusterIds = /* @__PURE__ */ new Set([analyzedSnapshot.scenarioMatrix.primaryEvent.id, ...(analyzedSnapshot.scenarioMatrix.simultaneousEvents || []).map((e) => e.id)]);
			const primaryClusterUpdated = mergedCal.some((ev, idx) => targetClusterIds.has(ev.id) && !isPlaceholderMacroValue(ev.actual) && isPlaceholderMacroValue(calendarEvents[idx]?.actual));
			const refreshed = analyzeMacroEvent({
				calendarEvents: analyzedSnapshot.calendarEvents,
				intermarketPulse: analyzedSnapshot.intermarketPulse,
				breakingNews: analyzedSnapshot.breakingNews,
				cmeFedWatch: analyzedSnapshot.cmeFedWatch,
				selectedEventId,
				sourceMode: analyzedSnapshot.sourceMode,
				modelUsed: analyzedSnapshot.modelUsed,
				priorCalendarEvents
			});
			if (analyzedSnapshot.sourceMode === "GEMINI_AI" && !primaryClusterUpdated) analyzedSnapshot.scenarioMatrix = {
				...analyzedSnapshot.scenarioMatrix,
				fomcPillarRecap: refreshed.scenarioMatrix.fomcPillarRecap,
				preNewsFlow: refreshed.scenarioMatrix.preNewsFlow
			};
			else {
				analyzedSnapshot.scenarioMatrix = refreshed.scenarioMatrix;
				analyzedSnapshot.dominantBias = refreshed.dominantBias;
			}
			analyzedSnapshot.dataFingerprint = refreshed.dataFingerprint;
		}
		analyzedSnapshot.isCalendarLiveFeed = true;
	} else {
		if (Array.isArray(analyzedSnapshot.calendarEvents)) {
			recordReleasedActualsToOfflineArchive(analyzedSnapshot.calendarEvents, "LIVE_FEED");
			analyzedSnapshot.calendarEvents = hydrateEventsWithOfflineArchive(analyzedSnapshot.calendarEvents);
		}
		analyzedSnapshot.isCalendarLiveFeed = Array.isArray(analyzedSnapshot.calendarEvents) && analyzedSnapshot.calendarEvents.length > 0 && analyzedSnapshot.calendarEvents.every((e) => e.isLiveFeed === true);
	}
	if (priorCalendarEvents && priorCalendarEvents.length > 0 && analyzedSnapshot.calendarEvents.length > 0) {
		const revCheck = detectPreviousRevisionsAndStreaks(analyzedSnapshot.calendarEvents, priorCalendarEvents);
		analyzedSnapshot.calendarEvents = revCheck.eventsWithRevisions;
		if (analyzedSnapshot.scenarioMatrix?.preNewsFlow && revCheck.previousRevisions.length > 0) analyzedSnapshot.scenarioMatrix.preNewsFlow = {
			...analyzedSnapshot.scenarioMatrix.preNewsFlow,
			previousRevisions: revCheck.previousRevisions
		};
	}
	if (analyzedSnapshot.intermarketPulse) {
		if (!analyzedSnapshot.intermarketPulse.vix?.isAvailable && vix.isAvailable) analyzedSnapshot.intermarketPulse.vix = vix;
		if (!analyzedSnapshot.intermarketPulse.goldPositioning?.isAvailable && goldPositioning.isAvailable) analyzedSnapshot.intermarketPulse.goldPositioning = goldPositioning;
		if (!analyzedSnapshot.intermarketPulse.eurUsd?.isAvailable && eurUsd?.isAvailable) analyzedSnapshot.intermarketPulse.eurUsd = eurUsd;
	}
	if (!analyzedSnapshot.cmeFedWatch || !analyzedSnapshot.cmeFedWatch.isAvailable) analyzedSnapshot.cmeFedWatch = analyzedSnapshot.scenarioMatrix?.cmeFedWatch?.isAvailable ? analyzedSnapshot.scenarioMatrix.cmeFedWatch : cmeFedWatchBackup.isAvailable ? cmeFedWatchBackup : createUnavailableFedWatchState();
	if (analyzedSnapshot.scenarioMatrix && (!analyzedSnapshot.scenarioMatrix.cmeFedWatch || !analyzedSnapshot.scenarioMatrix.cmeFedWatch.isAvailable)) analyzedSnapshot.scenarioMatrix.cmeFedWatch = analyzedSnapshot.cmeFedWatch;
	if (forceRefresh) analyzedSnapshot.analyzedAt = (/* @__PURE__ */ new Date()).toISOString();
	analyzedSnapshot.threeSystemState = computeMacroThreeSystemState({
		snapshot: analyzedSnapshot,
		selectedEventId
	});
	analyzedSnapshot.dominantBias = analyzedSnapshot.threeSystemState.effectiveFundamentalBias;
	if (analyzedSnapshot.cmeFedWatch?.isAvailable) saveCmeFedWatchToLocal(analyzedSnapshot.cmeFedWatch);
	return {
		snapshot: analyzedSnapshot,
		supabaseResult: await saveMacroSnapshotToCache(analyzedSnapshot)
	};
}
/**
* Resolves the cleanest, most up-to-date CME FedWatch state by combining:
* 1) Fresh Gemini Google Search Grounding data (cached via Trade News or dedicated FedWatch cache),
* 2) Live 30-Day Fed Funds Futures (`ZQ=F`) & `^IRX` T-Bill backup calculation.
*/
function resolveSyncedCmeFedWatchState(params) {
	const { futuresBackup, forceRefresh } = params;
	const cachedFedWatch = loadLocalCachedCmeFedWatchSync(144e5);
	const cachedMacroFedWatch = loadLocalCachedMacroSnapshotSync()?.cmeFedWatch;
	const groundedCandidate = [cachedFedWatch, cachedMacroFedWatch].find((item) => Boolean(item && item.isAvailable && typeof item.sourceLabel === "string" && item.sourceLabel.includes("Grounding")));
	if (!forceRefresh && groundedCandidate) return {
		...groundedCandidate,
		impliedFedFundsRate: futuresBackup.isAvailable && futuresBackup.impliedFedFundsRate != null ? futuresBackup.impliedFedFundsRate : groundedCandidate.impliedFedFundsRate,
		zqFuturesPrice: futuresBackup.isAvailable && futuresBackup.zqFuturesPrice != null ? futuresBackup.zqFuturesPrice : groundedCandidate.zqFuturesPrice,
		irxTbillYield: futuresBackup.isAvailable && futuresBackup.irxTbillYield != null ? futuresBackup.irxTbillYield : groundedCandidate.irxTbillYield,
		targetRateRange: groundedCandidate.targetRateRange || futuresBackup.targetRateRange
	};
	if (futuresBackup.isAvailable) {
		saveCmeFedWatchToLocal(futuresBackup);
		return futuresBackup;
	}
	if (cachedFedWatch?.isAvailable) return cachedFedWatch;
	if (cachedMacroFedWatch?.isAvailable) return cachedMacroFedWatch;
	return createUnavailableFedWatchState();
}
/**
* Executes comprehensive Structural Fundamental Gold (XAU/USD) analysis across
* 1-Day, 1-Week, and 1-Month horizons using all macro pillars, US equities, real yields,
* CFTC COT, China/G10 FX, bond stress, and geopolitical news wires.
* Uses a smart fingerprint check so unchanged fundamental conditions preserve existing
* AI narratives cleanly with an honest "Data masih sama" notice at 0 extra tokens.
*/
async function executeClientSideFundamentalGoldAnalysis(options) {
	const { forceRefresh = false, forceRewriteAi = false } = options || {};
	ensureHistoricalActualsArchiveSeeded();
	const previousSnapshot = loadLocalCachedFundamentalGoldSnapshotSync();
	const createUnavailableAsset = (symbol, yahooTicker, name) => ({
		symbol,
		yahooTicker,
		name,
		price: 0,
		previousClose: 0,
		change: 0,
		changePercent: 0,
		direction: "FLAT",
		goldCorrelationEffect: "NEUTRAL",
		summaryId: `${name} belum tersedia`,
		summaryEn: `${name} unavailable`,
		updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
		isAvailable: false
	});
	const isManualOffline = isNewsCycleOfflineMode();
	const isDeviceOffline = typeof navigator !== "undefined" && navigator.onLine === false;
	if (isManualOffline || isDeviceOffline) {
		if (previousSnapshot) return {
			...previousSnapshot,
			analyzedAt: previousSnapshot.analyzedAt,
			isOfflineCached: true,
			cadenceSchedule: computeFundamentalGoldCadenceSlot(),
			changeDetection: {
				...previousSnapshot.changeDetection,
				hasChanged: false,
				statusTitleId: isManualOffline ? "Mode Offline · Data Tersimpan" : "Koneksi Terputus · Data Tersimpan",
				statusTitleEn: isManualOffline ? "Offline Mode · Saved Readout" : "No Connection · Saved Readout",
				statusDetailId: isManualOffline ? "Mode Offline aktif. Menampilkan pembacaan fundamental terakhir yang tersimpan di perangkat." : "Perangkat sedang offline. Menampilkan pembacaan fundamental terakhir yang tersimpan tanpa menunggu timeout jaringan.",
				statusDetailEn: isManualOffline ? "Offline Mode is active. Displaying the latest fundamental readout stored on device." : "Device is offline. Displaying the latest stored fundamental readout instantly."
			}
		};
		const offlineCalendar = hydrateEventsWithOfflineArchive([]);
		const offlineSnap = computeFundamentalGoldSnapshot({
			calendarEvents: offlineCalendar,
			intermarketPulse: {
				dxy: createUnavailableAsset("DXY", "DX-Y.NYB", "US Dollar Index (DXY)"),
				us02y: createUnavailableAsset("US02Y", "2YY=F", "US 2Y Treasury Yield"),
				usoil: createUnavailableAsset("USOIL", "CL=F", "US Oil WTI Crude"),
				us10y: createUnavailableAsset("US10Y", "^TNX", "US 10Y Treasury Yield")
			},
			breakingNews: [],
			cmeFedWatch: createUnavailableFedWatchState(),
			previousSnapshot: null
		});
		saveFundamentalGoldSnapshotToLocal(offlineSnap);
		return offlineSnap;
	}
	const [rawCalendarEvents, _backfillRes, dxy, us02y, usoil, us10y, vix, goldPositioning, rssResult, extendedFeeds] = await Promise.all([
		fetchClientForexFactoryCalendar().catch(() => []),
		syncHistoricalActualsArchive(forceRefresh).catch(() => null),
		fetchClientYahooAsset("DXY", "DX-Y.NYB", "US Dollar Index (DXY)", 104.85, 104.42).catch(() => createUnavailableAsset("DXY", "DX-Y.NYB", "US Dollar Index (DXY)")),
		fetchClientUs02yPulse().catch(() => createUnavailableAsset("US02Y", "2YY=F", "US 2Y Treasury Yield")),
		fetchClientYahooAsset("USOIL", "CL=F", "US Oil WTI Crude", 73.4, 71.95).catch(() => createUnavailableAsset("USOIL", "CL=F", "US Oil WTI Crude")),
		fetchClientYahooAsset("US10Y", "^TNX", "US 10Y Treasury Yield", 4.38, 4.31).catch(() => createUnavailableAsset("US10Y", "^TNX", "US 10Y Treasury Yield")),
		fetchClientVixPulse().catch(() => void 0),
		fetchClientGoldPositioning().catch(() => void 0),
		fetchClientBreakingHeadlinesWithHealth().catch(() => ({
			headlines: [],
			health: []
		})),
		fetchClientExtendedFundamentalFeeds().catch(() => ({ externalEvents: [] }))
	]);
	if (rawCalendarEvents.length > 0) recordReleasedActualsToOfflineArchive(rawCalendarEvents, "LIVE_FEED");
	const calendarEvents = hydrateEventsWithOfflineArchive(rawCalendarEvents);
	const breakingNews = Array.isArray(rssResult?.headlines) ? rssResult.headlines : [];
	if (breakingNews.length > 0) recordBreakingNewsToMonthlyArchive(breakingNews);
	const intermarketPulse = {
		dxy,
		us02y,
		usoil,
		us10y,
		vix,
		goldPositioning,
		eurUsd: extendedFeeds?.eurUsd
	};
	const cmeFedWatch = resolveSyncedCmeFedWatchState({
		futuresBackup: await fetchClientFedFundsFuturesBackup(us10y).catch(() => createUnavailableFedWatchState()),
		forceRefresh
	});
	const deterministicSnapshot = computeFundamentalGoldSnapshot({
		calendarEvents,
		intermarketPulse,
		breakingNews,
		cmeFedWatch,
		extendedFeeds,
		previousSnapshot
	});
	if (!forceRewriteAi && previousSnapshot && previousSnapshot.sourceMode === "GEMINI_AI" && previousSnapshot.fundamentalFingerprint === deterministicSnapshot.fundamentalFingerprint && previousSnapshot) {
		const preservedUnchanged = {
			...deterministicSnapshot,
			sourceMode: "GEMINI_AI",
			modelUsed: previousSnapshot.modelUsed,
			narrative: {
				id: {
					...previousSnapshot.narrative.id,
					dataStatusNote: deterministicSnapshot.changeDetection.statusDetailId,
					sectionA_StatusAndChange: `Belum ada pergeseran fundamental besar sejak pengecekan terakhir — struktur makro tetap konsisten. ${previousSnapshot.narrative.id.sectionA_StatusAndChange.replace(/^(Data fundamental masih sama seperti pengecekan sebelumnya|Belum ada pergeseran fundamental besar sejak pengecekan terakhir)[^.]*\.\s*/i, "")}`
				},
				en: {
					...previousSnapshot.narrative.en,
					dataStatusNote: deterministicSnapshot.changeDetection.statusDetailEn,
					sectionA_StatusAndChange: `No major fundamental shift since the last check — the macro regime remains intact. ${previousSnapshot.narrative.en.sectionA_StatusAndChange.replace(/^(Fundamental data remains consistent with the previous check|No major fundamental shift since the last check)[^.]*\.\s*/i, "")}`
				}
			}
		};
		saveFundamentalGoldSnapshotToLocal(preservedUnchanged);
		return preservedUnchanged;
	}
	const endpoints = getApiEndpointCandidates("/api/macro-news/fundamental");
	const payload = {
		forceRefresh: forceRefresh || forceRewriteAi,
		baselineSnapshot: deterministicSnapshot,
		cmeFedWatch,
		previousSnapshot: previousSnapshot ? {
			fundamentalFingerprint: previousSnapshot.fundamentalFingerprint,
			analyzedAt: previousSnapshot.analyzedAt,
			overallBias: previousSnapshot.overallBias,
			bullishProbability: previousSnapshot.bullishProbability,
			marketRegime: previousSnapshot.marketRegime
		} : null,
		contextSummary: {
			topHeadlines: breakingNews.slice(0, 8).map((h) => ({
				title: h.title,
				sentiment: h.sentimentForGold,
				channel: h.channelType,
				source: h.source
			})),
			externalEvents: (extendedFeeds?.externalEvents || []).slice(0, 6),
			recentMacroActuals: calendarEvents.filter((ev) => {
				if (isFedSpeechEvent(ev.title) || isPlaceholderMacroValue(ev.actual)) return false;
				if (ev.impact === "Low" && !isPrimaryHighImpactEvent(ev) && !isRelevantUsdMacroEvent(ev)) return false;
				const ageDays = (Date.now() - new Date(ev.date).getTime()) / 864e5;
				return Number.isFinite(ageDays) && ageDays >= -.05 && ageDays <= 21;
			}).sort((a, b) => {
				const rank = (e) => e.impact === "High" ? 3 : e.impact === "Medium" ? 2 : isPrimaryHighImpactEvent(e) ? 1 : 0;
				if (rank(b) !== rank(a)) return rank(b) - rank(a);
				return new Date(b.date).getTime() - new Date(a.date).getTime();
			}).slice(0, 8).map((ev) => ({
				title: ev.title,
				impact: ev.impact,
				pillar: ev.pillar,
				actual: ev.actual,
				forecast: ev.forecast,
				previous: ev.previous,
				biasForGold: ev.eventBiasForGold
			})),
			upcomingMacroCatalysts: calendarEvents.filter((ev) => {
				if (isFedSpeechEvent(ev.title) || !isPlaceholderMacroValue(ev.actual)) return false;
				if (ev.impact !== "High" && ev.impact !== "Medium") return false;
				const hrsAhead = (new Date(ev.date).getTime() - Date.now()) / 36e5;
				return Number.isFinite(hrsAhead) && hrsAhead > 0 && hrsAhead <= 72;
			}).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()).slice(0, 5).map((ev) => ({
				title: ev.title,
				date: ev.date,
				impact: ev.impact,
				forecast: ev.forecast,
				previous: ev.previous
			}))
		}
	};
	let bestFallbackFundamental = null;
	for (const endpoint of endpoints) try {
		const res = await nativeAwarePostJson(endpoint, payload, 4e4);
		const candidate = res.json?.snapshot;
		if (res.json?.cmeFedWatch?.isAvailable) saveCmeFedWatchToLocal(res.json.cmeFedWatch);
		if (res.ok && res.json?.success && candidate && candidate.instrument === "XAUUSD" && candidate.horizons && candidate.narrative?.id && candidate.narrative?.en) {
			const fallbackUsed = typeof res.json.fallbackUsed === "boolean" ? res.json.fallbackUsed : candidate.sourceMode !== "GEMINI_AI";
			const aiErrorCode = typeof res.json.aiErrorCode === "string" && res.json.aiErrorCode.trim() ? res.json.aiErrorCode.trim() : void 0;
			const enriched = {
				...candidate,
				fallbackUsed,
				aiErrorCode,
				isOfflineCached: false
			};
			if (!fallbackUsed && enriched.sourceMode === "GEMINI_AI") {
				saveFundamentalGoldSnapshotToLocal(enriched);
				return enriched;
			}
			if (!bestFallbackFundamental) bestFallbackFundamental = enriched;
		}
	} catch {}
	if (bestFallbackFundamental) {
		saveFundamentalGoldSnapshotToLocal(bestFallbackFundamental);
		return bestFallbackFundamental;
	}
	const localFallback = {
		...deterministicSnapshot,
		fallbackUsed: true,
		aiErrorCode: "BACKEND_UNREACHABLE",
		isOfflineCached: false
	};
	saveFundamentalGoldSnapshotToLocal(localFallback);
	return localFallback;
}
/**
* Executes comprehensive Structural Fundamental Bitcoin (BTC/USD) analysis across
* 1-Day, 1-Week, and 1-Month horizons using 100% free 24/7 crypto feeds (Binance Spot,
* Perpetual Funding/OI/Long-Short, Alternative.me Fear & Greed, CoinGecko Dominance),
* Spot ETF IBIT & QQQ, CFTC CME BTC (133741), and US macro liquidity (DXY, US10Y, US02Y, FedWatch).
*/
async function executeClientSideFundamentalBtcAnalysis(options) {
	const { forceRefresh = false, forceRewriteAi = false } = options || {};
	const previousSnapshot = loadLocalCachedFundamentalBtcSnapshotSync();
	const createUnavailableAsset = (symbol, yahooTicker, name) => ({
		symbol,
		yahooTicker,
		name,
		price: 0,
		previousClose: 0,
		change: 0,
		changePercent: 0,
		direction: "FLAT",
		goldCorrelationEffect: "NEUTRAL",
		summaryId: `${name} belum tersedia`,
		summaryEn: `${name} unavailable`,
		updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
		isAvailable: false
	});
	const isManualOffline = isNewsCycleOfflineMode();
	const isDeviceOffline = typeof navigator !== "undefined" && navigator.onLine === false;
	if (isManualOffline || isDeviceOffline) {
		if (previousSnapshot) return {
			...previousSnapshot,
			analyzedAt: previousSnapshot.analyzedAt,
			isOfflineCached: true,
			cadenceSchedule: computeFundamentalBtcCadenceSlot(),
			changeDetection: {
				...previousSnapshot.changeDetection,
				hasChanged: false,
				statusTitleId: isManualOffline ? "Mode Offline · Data BTC Tersimpan" : "Koneksi Terputus · Data BTC Tersimpan",
				statusTitleEn: isManualOffline ? "Offline Mode · Saved BTC Readout" : "No Connection · Saved BTC Readout",
				statusDetailId: isManualOffline ? "Mode Offline aktif. Menampilkan analisis fundamental BTC/USD terakhir yang tersimpan di perangkat." : "Perangkat sedang offline. Menampilkan analisis fundamental BTC/USD terakhir yang tersimpan.",
				statusDetailEn: isManualOffline ? "Offline Mode is active. Displaying the latest saved BTC/USD fundamental readout." : "Device is offline. Displaying the latest saved BTC/USD fundamental readout."
			}
		};
		const offlineSnap = computeFundamentalBtcSnapshot({
			btcFeeds: {
				isSpotAvailable: false,
				spotPrice: 0,
				spotChange24hPct: 0,
				high24h: 0,
				low24h: 0,
				quoteVolume24hUsd: 0,
				isDerivativesAvailable: false,
				fundingRatePct: 0,
				annualizedFundingPct: 0,
				markPrice: 0,
				indexPrice: 0,
				openInterestBtc: 0,
				openInterestChange24hPct: null,
				openInterestChange7dPct: null,
				longShortRatio: null,
				longAccountPct: null,
				fearGreedValue: null,
				fearGreedLabel: null,
				fearGreedPrevValue: null,
				btcDominancePct: null,
				globalMcapChange24hPct: null,
				fetchedAt: (/* @__PURE__ */ new Date()).toISOString()
			},
			intermarketPulse: {
				dxy: createUnavailableAsset("DXY", "DX-Y.NYB", "US Dollar Index (DXY)"),
				us02y: createUnavailableAsset("US02Y", "2YY=F", "US 2Y Treasury Yield"),
				us10y: createUnavailableAsset("US10Y", "^TNX", "US 10Y Treasury Yield")
			},
			cmeFedWatch: createUnavailableFedWatchState(),
			previousSnapshot: null
		});
		saveFundamentalBtcSnapshotToLocal(offlineSnap);
		return offlineSnap;
	}
	const [btcFeeds, dxy, us02y, us10y, vix, extendedFeeds] = await Promise.all([
		fetchClientBtcFundamentalFeeds(forceRefresh),
		fetchClientYahooAsset("DXY", "DX-Y.NYB", "US Dollar Index (DXY)", 104.85, 104.42).catch(() => createUnavailableAsset("DXY", "DX-Y.NYB", "US Dollar Index (DXY)")),
		fetchClientUs02yPulse().catch(() => createUnavailableAsset("US02Y", "2YY=F", "US 2Y Treasury Yield")),
		fetchClientYahooAsset("US10Y", "^TNX", "US 10Y Treasury Yield", 4.38, 4.31).catch(() => createUnavailableAsset("US10Y", "^TNX", "US 10Y Treasury Yield")),
		fetchClientVixPulse().catch(() => void 0),
		fetchClientExtendedFundamentalFeeds().catch(() => ({ externalEvents: [] }))
	]);
	const cmeFedWatch = resolveSyncedCmeFedWatchState({
		futuresBackup: await fetchClientFedFundsFuturesBackup(us10y).catch(() => createUnavailableFedWatchState()),
		forceRefresh
	});
	const deterministicSnapshot = computeFundamentalBtcSnapshot({
		btcFeeds,
		intermarketPulse: {
			dxy,
			us02y,
			us10y,
			vix
		},
		cmeFedWatch,
		extendedFeeds,
		previousSnapshot
	});
	if (!forceRewriteAi && previousSnapshot && previousSnapshot.sourceMode === "GEMINI_AI" && previousSnapshot.fundamentalFingerprint === deterministicSnapshot.fundamentalFingerprint && previousSnapshot) {
		const preservedUnchanged = {
			...deterministicSnapshot,
			sourceMode: "GEMINI_AI",
			modelUsed: previousSnapshot.modelUsed,
			narrative: {
				id: {
					...previousSnapshot.narrative.id,
					dataStatusNote: deterministicSnapshot.changeDetection.statusDetailId,
					sectionA_StatusAndChange: `Belum ada perubahan besar sejak pengecekan terakhir — struktur BTC/USD tetap konsisten. ${previousSnapshot.narrative.id.sectionA_StatusAndChange.replace(/^(Belum ada perubahan[^.]*\.\s*)/i, "")}`
				},
				en: {
					...previousSnapshot.narrative.en,
					dataStatusNote: deterministicSnapshot.changeDetection.statusDetailEn,
					sectionA_StatusAndChange: `No material shift since the last check — BTC/USD fundamental structure remains intact. ${previousSnapshot.narrative.en.sectionA_StatusAndChange.replace(/^(No material shift[^.]*\.\s*)/i, "")}`
				}
			}
		};
		saveFundamentalBtcSnapshotToLocal(preservedUnchanged);
		return preservedUnchanged;
	}
	const endpoints = getApiEndpointCandidates("/api/macro-news/fundamental-btc");
	const payload = {
		forceRefresh: forceRefresh || forceRewriteAi,
		baselineSnapshot: deterministicSnapshot,
		cmeFedWatch,
		previousSnapshot: previousSnapshot ? {
			fundamentalFingerprint: previousSnapshot.fundamentalFingerprint,
			analyzedAt: previousSnapshot.analyzedAt,
			overallBias: previousSnapshot.overallBias,
			bullishProbability: previousSnapshot.bullishProbability,
			marketRegime: previousSnapshot.marketRegime
		} : null
	};
	let bestFallback = null;
	for (const endpoint of endpoints) try {
		const res = await nativeAwarePostJson(endpoint, payload, 35e3);
		const candidate = res.json?.snapshot;
		if (res.ok && res.json?.success && candidate && candidate.instrument === "BTCUSD" && candidate.horizons && candidate.narrative?.id && candidate.narrative?.en) {
			const fallbackUsed = typeof res.json.fallbackUsed === "boolean" ? res.json.fallbackUsed : candidate.sourceMode !== "GEMINI_AI";
			const aiErrorCode = typeof res.json.aiErrorCode === "string" && res.json.aiErrorCode.trim() ? res.json.aiErrorCode.trim() : void 0;
			const enriched = {
				...candidate,
				fallbackUsed,
				aiErrorCode,
				isOfflineCached: false
			};
			if (!fallbackUsed && enriched.sourceMode === "GEMINI_AI") {
				saveFundamentalBtcSnapshotToLocal(enriched);
				return enriched;
			}
			if (!bestFallback) bestFallback = enriched;
		}
	} catch {}
	if (bestFallback) {
		saveFundamentalBtcSnapshotToLocal(bestFallback);
		return bestFallback;
	}
	const localFallback = {
		...deterministicSnapshot,
		fallbackUsed: true,
		aiErrorCode: "BACKEND_UNREACHABLE",
		isOfflineCached: false
	};
	saveFundamentalBtcSnapshotToLocal(localFallback);
	return localFallback;
}
export { loadActiveFundamentalInstrumentSync as a, syncHistoricalActualsArchive as i, executeClientSideFundamentalGoldAnalysis as n, loadLocalCachedFundamentalBtcSnapshotSync as o, executeClientSideMacroAnalysis as r, saveActiveFundamentalInstrument as s, executeClientSideFundamentalBtcAnalysis as t };
