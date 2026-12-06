import { o as __toESM } from "./rolldown-runtime-DpEnGzO4.js";
import { h as setNewsCycleOfflineMode, n as NEWS_CYCLE_OFFLINE_MODE_CHANGE_EVENT, sn as require_react, t as require_jsx_runtime, u as isNewsCycleOfflineMode } from "./jsx-runtime-CHQ_9HGC.js";
import { $t as formatLiveUpdateClockWib, Dr as ShieldAlert, Ir as Layers, Mr as RefreshCw, Tt as MACRO_LOCAL_SYNC_EVENT, Ur as ExternalLink, Yr as Clock, bn as loadLocalCachedFundamentalGoldSnapshotSync, ei as ChevronUp, en as formatTimestampWib, fi as ArrowDownRight, mr as WifiOff, qn as useLanguage, ri as ChevronDown, ui as ArrowUpRight, xn as loadLocalCachedMacroSnapshotSync } from "./index-CYVE3QuW.js";
import { t as Minus } from "./minus-C2zxIwa_.js";
import { t as Wifi } from "./wifi-BEUUW1VR.js";
import { a as loadActiveFundamentalInstrumentSync, n as executeClientSideFundamentalGoldAnalysis, o as loadLocalCachedFundamentalBtcSnapshotSync, s as saveActiveFundamentalInstrument, t as executeClientSideFundamentalBtcAnalysis } from "./clientSideMacroAnalyzer-DVm57fYQ.js";
import { n as buildXauSmartHeatmap } from "./xauSmartHeatmap-Ccr6u04q.js";
import { t as CircleQuestionMark } from "./circle-question-mark-OLA-mxjI.js";
import { i as loadCachedPolymarketMacroSnapshot, n as formatCompactUsdVolume, r as formatPolymarketEndDate, t as fetchPolymarketMacroSentiment } from "./polymarketMacroSentiment-Diu8kNcs.js";
// src/components/news/XauSmartHeatmapCard.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
/**
* @license
* SPDX-License-Identifier: Apache-2.0
*/
function getTileStyleClasses(isSelected) {
	return isSelected ? "bg-[#F4F4F5] dark:bg-[#161A22]" : "bg-white dark:bg-[#101318] hover:bg-[#FAFAFA] dark:hover:bg-[#161A22]";
}
function getVerdictColorClass$1(verdict) {
	if (verdict === "STRONG_BULLISH" || verdict === "BULLISH") return "text-[#059669] dark:text-[#00A878]";
	if (verdict === "STRONG_BEARISH" || verdict === "BEARISH") return "text-[#E11D48] dark:text-[#E05260]";
	return "text-[#526071] dark:text-[#929BA9]";
}
var XauSmartHeatmapCard = import_react.memo(({ snapshot, macroSnapshot, syncVersion = 0 }) => {
	const { isEn, tr } = useLanguage();
	const [selectedTileId, setSelectedTileId] = (0, import_react.useState)(null);
	const model = (0, import_react.useMemo)(() => buildXauSmartHeatmap(snapshot, macroSnapshot), [
		snapshot,
		macroSnapshot,
		syncVersion
	]);
	const selectedTile = (0, import_react.useMemo)(() => model.tiles.find((t) => t.id === selectedTileId) || null, [model.tiles, selectedTileId]);
	const verdictColor = getVerdictColorClass$1(model.verdict);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"data-testid": "xau-smart-heatmap",
		"aria-label": tr("Smart Heatmap XAU/USD", "XAU/USD Smart Heatmap"),
		className: "space-y-4 pb-8 border-b border-[#E4E4E7] dark:border-[#20252D]",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "block text-[10px] font-bold uppercase tracking-[0.14em] text-[#526071] dark:text-[#929BA9]",
						children: tr("02 / SMART HEATMAP · DAMPAK KE XAU/USD", "02 / SMART HEATMAP · IMPACT ON XAU/USD")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-baseline gap-2.5 flex-wrap",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							"data-testid": "smart-heatmap-verdict",
							className: `text-base sm:text-lg font-bold tracking-tight ${verdictColor}`,
							children: isEn ? model.verdictTitleEn : model.verdictTitleId
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
							children: [
								model.bullishCount,
								" Bullish · ",
								model.bearishCount,
								" Bearish · ",
								model.neutralCount,
								" ",
								tr("Netral", "Neutral")
							]
						})]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-3.5 text-[11px] text-[#526071] dark:text-[#929BA9] shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-[#059669] dark:bg-[#00A878]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Dukung XAU", "Bullish XAU") })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-[#E11D48] dark:bg-[#E05260]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Tekan XAU", "Bearish XAU") })]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs sm:text-sm text-[#526071] dark:text-[#929BA9] leading-relaxed text-editorial-justify",
				children: isEn ? model.verdictSummaryEn : model.verdictSummaryId
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				"data-testid": "smart-heatmap-grid",
				className: "grid grid-cols-2 sm:grid-cols-4 gap-px bg-[#E4E4E7] dark:bg-[#20252D] border border-[#E4E4E7] dark:border-[#20252D] rounded-xl overflow-hidden",
				children: model.tiles.map((tile) => {
					const isSelected = selectedTileId === tile.id;
					const effectTextClass = tile.xauEffect === "BULLISH" ? "text-[#059669] dark:text-[#00A878]" : tile.xauEffect === "BEARISH" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#526071] dark:text-[#929BA9]";
					const metricSubText = isEn && tile.metricSubEn ? tile.metricSubEn : tile.metricSub;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						"data-testid": `smart-heatmap-tile-${tile.id}`,
						"aria-pressed": isSelected,
						onClick: () => setSelectedTileId((prev) => prev === tile.id ? null : tile.id),
						className: `text-left p-3.5 sm:px-4 sm:py-3.5 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35 flex flex-col justify-between gap-2 min-h-[104px] ${getTileStyleClasses(isSelected)}`,
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-2 w-full",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-semibold text-[#526071] dark:text-[#929BA9] leading-snug break-words min-w-0",
									children: isEn ? tile.labelEn : tile.labelId
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `shrink-0 mt-0.5 ${effectTextClass}`,
									"aria-hidden": "true",
									children: tile.xauEffect === "BULLISH" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "w-3.5 h-3.5 stroke-[2]" }) : tile.xauEffect === "BEARISH" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDownRight, { className: "w-3.5 h-3.5 stroke-[2]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "w-3.5 h-3.5 stroke-[2]" })
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-0.5 min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-base sm:text-lg font-bold font-mono-numbers tabular-nums tracking-tight text-[#0F172A] dark:text-[#F2F4F7] leading-tight break-words",
									children: tile.metricValue
								}), metricSubText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] leading-snug break-words",
									children: metricSubText
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-baseline justify-between gap-2 pt-0.5 w-full",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `text-[10px] font-semibold uppercase tracking-wider leading-snug break-words min-w-0 ${effectTextClass}`,
									children: isEn ? tile.impactShortEn : tile.impactShortId
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `text-[10px] font-sans font-medium shrink-0 ${isSelected ? "text-[#0F172A] dark:text-[#F2F4F7] font-semibold" : "text-[#526071] dark:text-[#929BA9]"}`,
									children: isSelected ? tr("Tutup", "Close") : tr("Detail", "Detail")
								})]
							})
						]
					}, tile.id);
				})
			}),
			selectedTile && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				"data-testid": "smart-heatmap-detail-tray",
				className: "pt-3.5 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-1.5 animate-in fade-in duration-150",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-bold text-[#0F172A] dark:text-[#F2F4F7]",
								children: isEn ? selectedTile.labelEn : selectedTile.labelId
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
								children: [selectedTile.metricValue, isEn && selectedTile.metricSubEn ? ` (${selectedTile.metricSubEn})` : selectedTile.metricSub ? ` (${selectedTile.metricSub})` : ""]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: `text-[10px] font-semibold uppercase tracking-wider ${selectedTile.xauEffect === "BULLISH" ? "text-[#059669] dark:text-[#00A878]" : selectedTile.xauEffect === "BEARISH" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#526071] dark:text-[#929BA9]"}`,
								children: isEn ? selectedTile.impactShortEn : selectedTile.impactShortId
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[10px] font-semibold uppercase tracking-[0.08em] text-[#526071] dark:text-[#929BA9] shrink-0",
						children: isEn ? selectedTile.sourceTagEn : selectedTile.sourceTagId
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-[#334155] dark:text-[#CBD5E1] leading-relaxed text-editorial-justify",
					children: isEn ? selectedTile.detailEn : selectedTile.detailId
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#526071] dark:text-[#929BA9]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
					className: "inline-flex items-center gap-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
						tr("Sinkron:", "Synced:"),
						" ",
						isEn ? model.syncedSourcesEn : model.syncedSourcesId
					] })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Ketuk sel untuk detail dampak XAU/USD", "Tap any cell for XAU/USD impact") })]
			})
		]
	});
});
XauSmartHeatmapCard.displayName = "XauSmartHeatmapCard";
// src/components/news/PolymarketMacroSentimentPanel.tsx
/**
* @license
* SPDX-License-Identifier: Apache-2.0
*
* Isolated, read-only collapsible panel displaying external Polymarket prediction odds
* as supplementary macro sentiment at the bottom of Fundamental Gold.
* Strictly decoupled from XAUUSD bias scores, macro rules, and Trade News execution logic.
*/
var AUTO_REFRESH_INTERVAL_MS = 3e5;
var PolymarketMacroSentimentPanel = ({ isOfflineMode }) => {
	const { isEn, tr } = useLanguage();
	const [isExpanded, setIsExpanded] = (0, import_react.useState)(false);
	const [showGuide, setShowGuide] = (0, import_react.useState)(false);
	const [activeCategory, setActiveCategory] = (0, import_react.useState)("ALL");
	const [isLoading, setIsLoading] = (0, import_react.useState)(false);
	const [snapshot, setSnapshot] = (0, import_react.useState)(() => loadCachedPolymarketMacroSnapshot());
	const hasAutoFetchedRef = (0, import_react.useRef)(false);
	const isFetchingRef = (0, import_react.useRef)(false);
	const loadSentiment = (0, import_react.useCallback)(async (forceRefresh = false) => {
		if (isFetchingRef.current && !forceRefresh) return;
		isFetchingRef.current = true;
		setIsLoading(true);
		try {
			const next = await fetchPolymarketMacroSentiment({ forceRefresh });
			setSnapshot(next);
		} finally {
			isFetchingRef.current = false;
			setIsLoading(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		if (!isExpanded) return;
		if (!hasAutoFetchedRef.current) {
			hasAutoFetchedRef.current = true;
			loadSentiment(false);
		}
	}, [isExpanded, loadSentiment]);
	(0, import_react.useEffect)(() => {
		if (!isExpanded || !hasAutoFetchedRef.current) return;
		loadSentiment(false);
	}, [
		isOfflineMode,
		isExpanded,
		loadSentiment
	]);
	(0, import_react.useEffect)(() => {
		if (!isExpanded || isOfflineMode) return;
		const timer = window.setInterval(() => {
			loadSentiment(true);
		}, AUTO_REFRESH_INTERVAL_MS);
		return () => window.clearInterval(timer);
	}, [
		isExpanded,
		isOfflineMode,
		loadSentiment
	]);
	const categoryLabels = (0, import_react.useMemo)(() => ({
		GOLD: "Gold / XAU",
		FED_RATES: "The Fed",
		MACRO_ECONOMY: tr("Makro AS", "US Macro"),
		GEOPOLITICS: tr("Geopolitik", "Geopolitics")
	}), [tr]);
	const filterTabs = (0, import_react.useMemo)(() => [
		{
			id: "ALL",
			label: tr("Semua", "All")
		},
		{
			id: "GOLD",
			label: "Gold / XAU"
		},
		{
			id: "FED_RATES",
			label: "The Fed"
		},
		{
			id: "MACRO_ECONOMY",
			label: tr("Makro AS", "US Macro")
		},
		{
			id: "GEOPOLITICS",
			label: tr("Geopolitik", "Geopolitics")
		}
	], [tr]);
	const visibleEvents = (0, import_react.useMemo)(() => {
		if (!snapshot?.events?.length) return [];
		if (activeCategory === "ALL") return snapshot.events;
		return snapshot.events.filter((ev) => ev.category === activeCategory);
	}, [snapshot, activeCategory]);
	const statusMeta = (0, import_react.useMemo)(() => {
		if (isLoading && !snapshot) return {
			label: tr("Memuat Polymarket...", "Loading Polymarket..."),
			className: "text-[#526071] dark:text-[#929BA9]"
		};
		if (!snapshot) return {
			label: tr("Belum dimuat", "Not loaded"),
			className: "text-[#526071] dark:text-[#929BA9]"
		};
		if (snapshot.source === "LIVE_DIRECT" || snapshot.source === "LIVE_PROXY") return {
			label: snapshot.source === "LIVE_PROXY" ? tr("Live · Polymarket (Proxy)", "Live · Polymarket (Proxy)") : tr("Live · Polymarket", "Live · Polymarket"),
			className: "text-[#059669] dark:text-[#00A878]"
		};
		if (snapshot.source === "CACHE_OFFLINE") return {
			label: tr("Cache Offline", "Offline Cache"),
			className: "text-[#D97706] dark:text-[#F59E0B]"
		};
		return {
			label: tr("Tidak Terjangkau", "Unreachable"),
			className: "text-[#E11D48] dark:text-[#E05260]"
		};
	}, [
		isLoading,
		snapshot,
		tr
	]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"data-testid": "polymarket-macro-sentiment-section",
		className: "pt-6 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-4",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			onClick: () => setIsExpanded((prev) => !prev),
			"data-testid": "polymarket-macro-sentiment-toggle",
			className: "w-full py-2 flex items-center justify-between text-left hover:opacity-80 transition-opacity cursor-pointer",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-0.5 pr-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-xs font-bold uppercase tracking-[0.08em] text-[#0F172A] dark:text-[#F2F4F7]",
						children: tr("Sentimen Pasar Prediksi (Polymarket)", "Prediction Market Sentiment (Polymarket)")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[10px] font-semibold uppercase tracking-[0.06em] px-1.5 py-0.5 rounded border border-[#E4E4E7] dark:border-[#2A303C] text-[#526071] dark:text-[#929BA9]",
						children: tr("Referensi Tambahan · Non-Rule", "Supplementary · Non-Rule")
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
					className: "text-xs text-[#526071] dark:text-[#929BA9] block",
					children: tr("Hanya kontrak aktif mendatang (Gold, The Fed, Makro AS & Geopolitik) — terpisah 100% dari skor & hukum bias XAUUSD.", "Upcoming active contracts only (Gold, Fed, US Macro & Geopolitics) — 100% isolated from XAUUSD bias rules and scoring.")
				})]
			}), isExpanded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-4 h-4 text-[#526071] dark:text-[#929BA9] shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-4 h-4 text-[#526071] dark:text-[#929BA9] shrink-0" })]
		}), isExpanded && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			"data-testid": "polymarket-macro-sentiment-panel",
			className: "space-y-4 pt-1",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5 pb-3 border-b border-[#E4E4E7] dark:border-[#20252D]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-start gap-2 text-[11px] text-[#526071] dark:text-[#929BA9] leading-relaxed",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ShieldAlert, { className: "w-3.5 h-3.5 mt-0.5 shrink-0 text-[#526071] dark:text-[#929BA9]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Read-only & otomatis filter kontrak yang belum lewat jatuh tempo. Tidak masuk ke formula bias Fundamental Gold, Trade News, maupun Cycle Confluence.", "Read-only & strictly filtered to unexpired contracts. Excluded from Fundamental Gold, Trade News, and Cycle Confluence bias formulas.") })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-3 shrink-0 text-[11px] font-mono-numbers tabular-nums",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								"data-testid": "polymarket-feed-status",
								className: `font-semibold ${statusMeta.className}`,
								children: statusMeta.label
							}),
							snapshot?.fetchedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[#526071] dark:text-[#929BA9]",
								children: formatTimestampWib(snapshot.fetchedAt)
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								disabled: isLoading,
								onClick: () => void loadSentiment(true),
								"data-testid": "polymarket-refresh-button",
								className: "inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F172A] dark:text-[#F2F4F7] hover:opacity-75 disabled:opacity-40 transition-opacity cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3 h-3 ${isLoading ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Perbarui", "Refresh") })]
							})
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap items-center gap-1.5",
						children: filterTabs.map((tab) => {
							const isSelected = activeCategory === tab.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setActiveCategory(tab.id),
								className: `px-2.5 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer ${isSelected ? "bg-[#0F172A] text-white dark:bg-[#F2F4F7] dark:text-[#0B0E13]" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] border border-[#E4E4E7] dark:border-[#20252D]"}`,
								children: tab.label
							}, tab.id);
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setShowGuide((prev) => !prev),
						className: "inline-flex items-center gap-1 text-[11px] font-semibold text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleQuestionMark, { className: "w-3.5 h-3.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Cara Membaca", "How to Read") })]
					})]
				}),
				showGuide && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "rounded-lg border border-[#E4E4E7] dark:border-[#20252D] px-3.5 py-3 space-y-1.5 text-[11px] text-[#526071] dark:text-[#929BA9] leading-relaxed",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
							children: tr("Panduan singkat membaca sentimen Polymarket untuk XAUUSD:", "Quick guide to reading Polymarket odds for XAUUSD:")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-[#0F172A] dark:text-[#F2F4F7]",
								children: "1. The Fed:"
							}),
							" ",
							tr("Peluang Rate Cut naik -> cenderung mendukung XAUUSD naik (dovish). Peluang Rate Hike / 0 cut tinggi -> cenderung menekan XAUUSD (hawkish/USD kuat).", "Higher Rate Cut odds -> generally bullish Gold (dovish). Higher Rate Hike / hold odds -> generally bearish Gold (hawkish/strong USD).")
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-[#0F172A] dark:text-[#F2F4F7]",
								children: "2. Gold / XAU:"
							}),
							" ",
							tr("Menunjukkan probabilitas harga menyentuh level target (↑ naik / ↓ turun) sebelum tanggal tutup kontrak. Perhatikan Vol 24j besar agar tidak terkecoh market sepi.", "Shows crowd odds of Gold touching a level (↑ up / ↓ down) before contract expiry. Prioritize higher 24h Volume for more reliable pricing.")
						] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
								className: "text-[#0F172A] dark:text-[#F2F4F7]",
								children: "3. Geopolitik & Makro AS:"
							}),
							" ",
							tr("Peluang eskalasi konflik naik atau peluang gencatan senjata (ceasefire) turun -> memicu permintaan safe-haven XAUUSD. Sebaliknya, ceasefire tinggi cenderung meredakan premi risiko emas.", "Rising conflict risk or falling ceasefire odds -> supports safe-haven Gold demand. High ceasefire odds tend to ease risk premiums.")
						] })
					]
				}),
				snapshot?.errorDetailId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[11px] text-[#D97706] dark:text-[#F59E0B] leading-relaxed",
					children: tr(snapshot.errorDetailId, snapshot.errorDetailEn || snapshot.errorDetailId)
				}),
				isLoading && visibleEvents.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "py-6 text-xs text-[#526071] dark:text-[#929BA9]",
					children: tr("Mengambil data probabilitas pasar dari Polymarket...", "Fetching live market probabilities from Polymarket...")
				}) : visibleEvents.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "py-6 text-xs text-[#526071] dark:text-[#929BA9]",
					children: tr("Belum ada kontrak aktif mendatang pada kategori ini atau koneksi Polymarket sedang tidak tersedia.", "No upcoming active contracts available in this category or Polymarket feed is currently unavailable.")
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D] border-t border-b border-[#E4E4E7] dark:border-[#20252D]",
					children: visibleEvents.map((ev) => {
						const formattedEnd = formatPolymarketEndDate(ev.endDate, isEn);
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-3.5 space-y-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#526071] dark:text-[#929BA9]",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: categoryLabels[ev.category] }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: "·"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono-numbers tabular-nums",
												children: [
													tr("Vol 24j", "24h Vol"),
													" ",
													formatCompactUsdVolume(ev.volume24hr)
												]
											}),
											formattedEnd && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: "·"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono-numbers tabular-nums",
												children: tr(`Tutup ${formattedEnd}`, `Ends ${formattedEnd}`)
											})] })
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
										className: "text-xs sm:text-[13px] font-semibold text-[#0F172A] dark:text-[#F2F4F7] leading-snug",
										children: ev.title
									})]
								}), ev.polymarketUrl && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("a", {
									href: ev.polymarketUrl,
									target: "_blank",
									rel: "noopener noreferrer",
									title: tr("Buka kontrak di Polymarket", "Open market on Polymarket"),
									className: "inline-flex items-center gap-1 text-[10px] font-medium text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] shrink-0 pt-0.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Polymarket" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ExternalLink, { className: "w-3 h-3" })]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "space-y-1.5",
								children: ev.outcomes.map((outcome) => {
									const clampedPct = Math.min(100, Math.max(0, outcome.probabilityPct));
									const isLeading = outcome.probabilityPct >= 50;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-2 text-[11px]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[#334155] dark:text-[#CBD5E1] truncate",
												children: outcome.label
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: `font-mono-numbers tabular-nums font-bold shrink-0 ${isLeading ? "text-[#0F172A] dark:text-[#F2F4F7]" : "text-[#526071] dark:text-[#929BA9]"}`,
												children: [outcome.probabilityPct.toFixed(1), "%"]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "h-1.5 w-full rounded-full bg-[#E4E4E7] dark:bg-[#1E242E] overflow-hidden",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: `h-full rounded-full transition-all ${isLeading ? "bg-[#0F172A] dark:bg-[#D1D5DB]" : "bg-[#94A3B8] dark:bg-[#475569]"}`,
												style: { width: `${clampedPct}%` }
											})
										})]
									}, `${ev.id}-${outcome.label}`);
								})
							})]
						}, ev.id);
					})
				})
			]
		})]
	});
};
// src/components/news/FundamentalGoldView.tsx
var AUTO_REFRESH_TTL_MS = 36e5;
var BTC_AUTO_REFRESH_TTL_MS = 12e5;
function getBiasTextColor(bias) {
	if (bias === "BULLISH") return "text-[#059669] dark:text-[#00A878]";
	if (bias === "BEARISH") return "text-[#E11D48] dark:text-[#E05260]";
	return "text-[#526071] dark:text-[#929BA9]";
}
function getVerdictColorClass(verdict) {
	if (verdict === "STRONG_BULLISH" || verdict === "BULLISH") return "text-[#059669] dark:text-[#00A878]";
	if (verdict === "STRONG_BEARISH" || verdict === "BEARISH") return "text-[#E11D48] dark:text-[#E05260]";
	return "text-[#526071] dark:text-[#929BA9]";
}
function BiasArrow({ bias, className = "w-4 h-4" }) {
	if (bias === "BULLISH") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className });
	if (bias === "BEARISH") return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDownRight, { className });
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className });
}
function formatSignedPct(val) {
	if (typeof val !== "number" || !Number.isFinite(val)) return "—";
	return `${val >= 0 ? "+" : ""}${val.toFixed(2)}%`;
}
var FundamentalGoldView = ({ isActive = true }) => {
	const { isEn, tr } = useLanguage();
	const [activeInstrument, setActiveInstrument] = (0, import_react.useState)(() => loadActiveFundamentalInstrumentSync());
	const [snapshot, setSnapshot] = (0, import_react.useState)(() => loadLocalCachedFundamentalGoldSnapshotSync());
	const [macroSnapshot, setMacroSnapshot] = (0, import_react.useState)(() => loadLocalCachedMacroSnapshotSync());
	const [heatmapSyncVersion, setHeatmapSyncVersion] = (0, import_react.useState)(0);
	const [isLoading, setIsLoading] = (0, import_react.useState)(false);
	const [showSupportingData, setShowSupportingData] = (0, import_react.useState)(false);
	const isRunningCheckRef = (0, import_react.useRef)(false);
	const lastSyncedMacroAnalyzedAtRef = (0, import_react.useRef)(null);
	const [btcSnapshot, setBtcSnapshot] = (0, import_react.useState)(() => loadLocalCachedFundamentalBtcSnapshotSync());
	const [isBtcLoading, setIsBtcLoading] = (0, import_react.useState)(false);
	const [selectedBtcTileId, setSelectedBtcTileId] = (0, import_react.useState)(null);
	const [showBtcSupportingData, setShowBtcSupportingData] = (0, import_react.useState)(false);
	const isRunningBtcCheckRef = (0, import_react.useRef)(false);
	const [isOfflineMode, setIsOfflineMode] = (0, import_react.useState)(() => isNewsCycleOfflineMode());
	const syncCrossModuleFeeds = (0, import_react.useCallback)(() => {
		setMacroSnapshot(loadLocalCachedMacroSnapshotSync());
		setHeatmapSyncVersion((v) => v + 1);
	}, []);
	const runCheck = (0, import_react.useCallback)(async (opts) => {
		if (isRunningCheckRef.current && !opts?.forceRefresh) return;
		isRunningCheckRef.current = true;
		setIsLoading(true);
		try {
			const next = await executeClientSideFundamentalGoldAnalysis({
				forceRefresh: Boolean(opts?.forceRefresh),
				forceRewriteAi: Boolean(opts?.forceRewriteAi)
			});
			setSnapshot(next);
			const latestMacro = loadLocalCachedMacroSnapshotSync();
			if (latestMacro?.analyzedAt) lastSyncedMacroAnalyzedAtRef.current = latestMacro.analyzedAt;
			syncCrossModuleFeeds();
		} catch {
			const cached = loadLocalCachedFundamentalGoldSnapshotSync();
			if (cached) setSnapshot(cached);
			syncCrossModuleFeeds();
		} finally {
			isRunningCheckRef.current = false;
			setIsLoading(false);
		}
	}, [syncCrossModuleFeeds]);
	const runBtcCheck = (0, import_react.useCallback)(async (opts) => {
		if (isRunningBtcCheckRef.current && !opts?.forceRefresh) return;
		isRunningBtcCheckRef.current = true;
		setIsBtcLoading(true);
		try {
			const next = await executeClientSideFundamentalBtcAnalysis({
				forceRefresh: Boolean(opts?.forceRefresh),
				forceRewriteAi: Boolean(opts?.forceRewriteAi)
			});
			setBtcSnapshot(next);
		} catch {
			const cached = loadLocalCachedFundamentalBtcSnapshotSync();
			if (cached) setBtcSnapshot(cached);
		} finally {
			isRunningBtcCheckRef.current = false;
			setIsBtcLoading(false);
		}
	}, []);
	(0, import_react.useEffect)(() => {
		const syncOfflineFlag = () => setIsOfflineMode(isNewsCycleOfflineMode());
		const handleMacroSync = () => {
			syncCrossModuleFeeds();
			if (!isActive || isNewsCycleOfflineMode() || activeInstrument !== "XAUUSD") return;
			const latestMacro = loadLocalCachedMacroSnapshotSync();
			const cachedFg = loadLocalCachedFundamentalGoldSnapshotSync();
			const macroMs = latestMacro?.analyzedAt ? new Date(latestMacro.analyzedAt).getTime() : 0;
			const fgMs = cachedFg?.analyzedAt ? new Date(cachedFg.analyzedAt).getTime() : 0;
			if (Number.isFinite(macroMs) && macroMs > fgMs + 15e3 && latestMacro?.analyzedAt !== lastSyncedMacroAnalyzedAtRef.current) {
				lastSyncedMacroAnalyzedAtRef.current = latestMacro?.analyzedAt || null;
				runCheck({ forceRefresh: false });
			}
		};
		const handleStorage = (e) => {
			if (e.key === "tradevault_news_cycle_offline_mode_v1") syncOfflineFlag();
			if (e.key === "tradevault_macro_news_snapshot_v1" || e.key === "tradevault_cme_fedwatch_cache_v1" || e.key === "tradevault_smc_offline_signals_v1") handleMacroSync();
		};
		window.addEventListener(NEWS_CYCLE_OFFLINE_MODE_CHANGE_EVENT, syncOfflineFlag);
		window.addEventListener(MACRO_LOCAL_SYNC_EVENT, handleMacroSync);
		window.addEventListener("storage", handleStorage);
		return () => {
			window.removeEventListener(NEWS_CYCLE_OFFLINE_MODE_CHANGE_EVENT, syncOfflineFlag);
			window.removeEventListener(MACRO_LOCAL_SYNC_EVENT, handleMacroSync);
			window.removeEventListener("storage", handleStorage);
		};
	}, [
		activeInstrument,
		isActive,
		runCheck,
		syncCrossModuleFeeds
	]);
	(0, import_react.useEffect)(() => {
		if (!isActive) return;
		if (activeInstrument === "BTCUSD") {
			const cachedBtc = loadLocalCachedFundamentalBtcSnapshotSync();
			if (cachedBtc) {
				setBtcSnapshot(cachedBtc);
				const analyzedMs = new Date(cachedBtc.analyzedAt).getTime();
				if ((!Number.isFinite(analyzedMs) || Date.now() - analyzedMs > BTC_AUTO_REFRESH_TTL_MS) && !isNewsCycleOfflineMode()) runBtcCheck({ forceRefresh: false });
			} else runBtcCheck({ forceRefresh: false });
			return;
		}
		syncCrossModuleFeeds();
		const cached = loadLocalCachedFundamentalGoldSnapshotSync();
		const latestMacro = loadLocalCachedMacroSnapshotSync();
		if (cached) {
			setSnapshot(cached);
			const analyzedMs = new Date(cached.analyzedAt).getTime();
			const macroMs = latestMacro?.analyzedAt ? new Date(latestMacro.analyzedAt).getTime() : 0;
			const nowMs = Date.now();
			const isStale = !Number.isFinite(analyzedMs) || nowMs - analyzedMs > AUTO_REFRESH_TTL_MS;
			const isMacroNewer = Number.isFinite(macroMs) && macroMs > analyzedMs + 15e3 && latestMacro?.analyzedAt !== lastSyncedMacroAnalyzedAtRef.current;
			const hasRecentMissingActual = Boolean(latestMacro?.calendarEvents?.some((ev) => {
				const evMs = new Date(ev.date).getTime();
				return Number.isFinite(evMs) && evMs <= nowMs - 6e4 && nowMs - evMs <= 2592e5 && (ev.impact === "High" || ev.impact === "Medium") && (ev.forecastNum !== null || ev.previousNum !== null) && (!ev.actual || !ev.actual.trim());
			}));
			if ((isStale || isMacroNewer || hasRecentMissingActual) && !isNewsCycleOfflineMode()) {
				if (latestMacro?.analyzedAt) lastSyncedMacroAnalyzedAtRef.current = latestMacro.analyzedAt;
				runCheck({ forceRefresh: false });
			}
		} else runCheck({ forceRefresh: false });
	}, [
		activeInstrument,
		isActive,
		runCheck,
		runBtcCheck,
		syncCrossModuleFeeds
	]);
	const handleSwitchInstrument = (next) => {
		if (next === activeInstrument) return;
		setActiveInstrument(next);
		saveActiveFundamentalInstrument(next);
	};
	const handleToggleOffline = () => {
		const next = !isOfflineMode;
		setNewsCycleOfflineMode(next);
		setIsOfflineMode(next);
		if (activeInstrument === "BTCUSD") runBtcCheck({ forceRefresh: !next });
		else runCheck({ forceRefresh: !next });
	};
	const handleRefreshActive = () => {
		if (activeInstrument === "BTCUSD") runBtcCheck({
			forceRefresh: true,
			forceRewriteAi: true
		});
		else runCheck({
			forceRefresh: true,
			forceRewriteAi: true
		});
	};
	const activeLoading = activeInstrument === "BTCUSD" ? isBtcLoading : isLoading;
	const activeHeaderSnapshot = activeInstrument === "BTCUSD" ? btcSnapshot : snapshot;
	const langBlock = snapshot ? isEn ? snapshot.narrative.en : snapshot.narrative.id : null;
	const overallTextClass = getBiasTextColor(snapshot?.overallBias || "NEUTRAL");
	const dominantPercent = snapshot ? snapshot.overallBias === "BEARISH" ? snapshot.bearishProbability : snapshot.bullishProbability : 50;
	const horizonItems = snapshot ? [
		{
			key: "1D",
			label: tr("1 Hari ke Depan", "Next 1 Day"),
			subLabel: tr("Sentimen Harian", "Near-Term Pulse"),
			data: snapshot.horizons.daily1D
		},
		{
			key: "1W",
			label: tr("1 Minggu ke Depan", "Next 1 Week"),
			subLabel: tr("Arah Mingguan", "Weekly Swing"),
			data: snapshot.horizons.weekly1W
		},
		{
			key: "1M",
			label: tr("1 Bulan ke Depan", "Next 1 Month"),
			subLabel: tr("Struktur Besar", "Broad Trend"),
			data: snapshot.horizons.monthly1M
		}
	] : [];
	const ev = snapshot?.evidenceSummary;
	const supportingMetrics = ev ? [
		{
			label: "DXY (US Dollar)",
			value: ev.dxyPrice ? ev.dxyPrice.toFixed(2) : "—",
			sub: formatSignedPct(ev.dxyChangePct)
		},
		{
			label: "US10Y Yield",
			value: ev.us10yPrice ? `${ev.us10yPrice.toFixed(2)}%` : "—",
			sub: formatSignedPct(ev.us10yChangePct)
		},
		{
			label: "US02Y Yield",
			value: ev.us02yPrice ? `${ev.us02yPrice.toFixed(2)}%` : "—",
			sub: tr("Bunga Jangka Pendek", "Front-End Rate")
		},
		{
			label: "Real Yield (TIP vs IEF)",
			value: formatSignedPct(ev.tipIefChangePct),
			sub: tr("Ekspektasi Inflasi Riil", "Inflation-Adjusted Proxy")
		},
		{
			label: "S&P 500 (ES=F)",
			value: formatSignedPct(ev.esChangePct),
			sub: tr("Saham Utama AS", "US Broad Equities")
		},
		{
			label: "Nasdaq 100 (NQ=F)",
			value: formatSignedPct(ev.nqChangePct),
			sub: tr("Saham Teknologi AS", "Tech & Growth Appetite")
		},
		{
			label: "VIX / MOVE",
			value: `${ev.vixPrice ? ev.vixPrice.toFixed(1) : "—"} / ${ev.movePrice ? ev.movePrice.toFixed(0) : "—"}`,
			sub: tr("Volatilitas Saham & Obligasi", "Equity & Bond Volatility")
		},
		{
			label: "GLD ETF / GVZ",
			value: `${formatSignedPct(ev.gldChangePct)} · ${ev.gvzPrice ? ev.gvzPrice.toFixed(1) : "—"}`,
			sub: tr("Arus ETF Emas Dunia", "Gold ETF Flow & Vol")
		},
		{
			label: "USD/CNH (Yuan)",
			value: formatSignedPct(ev.usdCnhChangePct),
			sub: tr("Daya Beli Asia & PBoC", "Asia & China FX Tone")
		},
		{
			label: "WTI Oil",
			value: formatSignedPct(ev.usOilChangePct),
			sub: tr("Tekanan Energi Inflasi", "Energy Inflation Channel")
		},
		{
			label: "CFTC COT Gold",
			value: typeof ev.cftcNetPercentile === "number" ? `${ev.cftcNetPercentile}/100` : "—",
			sub: ev.cftcReportDate || tr("Posisi Institusi", "Managed Money")
		},
		{
			label: "CME FedWatch",
			value: ev.fedWatchDominant && ev.fedWatchDominant !== "UNAVAILABLE" ? ev.fedWatchDominant === "CUT" && typeof ev.fedWatchCutPct === "number" ? `CUT ${ev.fedWatchCutPct.toFixed(1)}%` : ev.fedWatchDominant === "HIKE" && typeof ev.fedWatchHikePct === "number" ? `HIKE ${ev.fedWatchHikePct.toFixed(1)}%` : ev.fedWatchDominant === "HOLD" && typeof ev.fedWatchHoldPct === "number" ? `HOLD ${ev.fedWatchHoldPct.toFixed(1)}%` : ev.fedWatchDominant : "—",
			sub: ev.fedWatchMeeting ? `${ev.fedWatchMeeting}${typeof ev.fedWatchCutPct === "number" && ev.fedWatchDominant !== "CUT" ? ` · Cut ${ev.fedWatchCutPct.toFixed(0)}%` : ""}` : tr("Ekspektasi Suku Bunga", "Fed Rate Pricing")
		}
	] : [];
	const btcLangBlock = btcSnapshot ? isEn ? btcSnapshot.narrative.en : btcSnapshot.narrative.id : null;
	const btcOverallTextClass = getBiasTextColor(btcSnapshot?.overallBias || "NEUTRAL");
	const btcDominantPercent = btcSnapshot ? btcSnapshot.overallBias === "BEARISH" ? btcSnapshot.bearishProbability : btcSnapshot.bullishProbability : 50;
	const btcHorizonItems = btcSnapshot ? [
		{
			key: "1D",
			label: tr("1 Hari ke Depan", "Next 1 Day"),
			subLabel: tr("Aliran 24J & Leverage", "24H Tape & Leverage"),
			data: btcSnapshot.horizons.daily1D
		},
		{
			key: "1W",
			label: tr("1 Minggu ke Depan", "Next 1 Week"),
			subLabel: tr("Arus ETF & Swing", "ETF Flows & Swing"),
			data: btcSnapshot.horizons.weekly1W
		},
		{
			key: "1M",
			label: tr("1 Bulan ke Depan", "Next 1 Month"),
			subLabel: tr("Siklus Likuiditas", "Macro Liquidity Cycle"),
			data: btcSnapshot.horizons.monthly1M
		}
	] : [];
	const btcEv = btcSnapshot?.evidenceSummary;
	const btcSupportingMetrics = btcEv ? [
		{
			label: "BTC Spot (Binance)",
			value: btcEv.btcPrice ? `$${Math.round(btcEv.btcPrice).toLocaleString()}` : "—",
			sub: `${formatSignedPct(btcEv.btcChange24hPct)} (24J)`
		},
		{
			label: "Funding Rate (8H)",
			value: typeof btcEv.fundingRatePct === "number" ? `${btcEv.fundingRatePct >= 0 ? "+" : ""}${btcEv.fundingRatePct.toFixed(4)}%` : "—",
			sub: typeof btcEv.annualizedFundingPct === "number" ? `${btcEv.annualizedFundingPct.toFixed(1)}% APR` : tr("Suku Bunga Perps", "Perp Carry")
		},
		{
			label: "Open Interest Futures",
			value: btcEv.openInterestBtc ? `${Math.round(btcEv.openInterestBtc).toLocaleString()} BTC` : "—",
			sub: `24J ${formatSignedPct(btcEv.openInterestChange24hPct)}`
		},
		{
			label: "Long / Short Ratio",
			value: typeof btcEv.longShortRatio === "number" ? `${btcEv.longShortRatio.toFixed(2)}x` : "—",
			sub: typeof btcEv.longAccountPct === "number" ? `${btcEv.longAccountPct.toFixed(1)}% Akun Long` : tr("Distribusi Akun", "Account Skew")
		},
		{
			label: "Crypto Fear & Greed",
			value: typeof btcEv.fearGreedValue === "number" ? `${btcEv.fearGreedValue}/100` : "—",
			sub: btcEv.fearGreedLabel || tr("Sentimen Kripto", "Market Mood")
		},
		{
			label: "BTC Dominance (BTC.D)",
			value: typeof btcEv.btcDominancePct === "number" ? `${btcEv.btcDominancePct.toFixed(2)}%` : "—",
			sub: `Cap 24J ${formatSignedPct(btcEv.globalMcapChange24hPct)}`
		},
		{
			label: "Spot ETF (IBIT)",
			value: formatSignedPct(btcEv.ibitChangePct),
			sub: `5D ${formatSignedPct(btcEv.ibit5dChangePct)}`
		},
		{
			label: "Nasdaq 100 (QQQ)",
			value: formatSignedPct(btcEv.qqqChangePct),
			sub: tr("Korelasi Saham Tech", "Risk-On Beta")
		},
		{
			label: "DXY (US Dollar)",
			value: btcEv.dxyPrice ? btcEv.dxyPrice.toFixed(2) : "—",
			sub: formatSignedPct(btcEv.dxyChangePct)
		},
		{
			label: "US10Y / US02Y",
			value: `${btcEv.us10yPrice ? `${btcEv.us10yPrice.toFixed(2)}%` : "—"} / ${btcEv.us02yPrice ? `${btcEv.us02yPrice.toFixed(2)}%` : "—"}`,
			sub: tr("Yield Obligasi AS", "US Treasury Yields")
		},
		{
			label: "VIX Fear Index",
			value: btcEv.vixPrice ? btcEv.vixPrice.toFixed(1) : "—",
			sub: tr("Tekanan Risiko Saham", "Equity Stress")
		},
		{
			label: "CFTC CME Bitcoin",
			value: typeof btcEv.cftcBtcPercentile === "number" ? `${btcEv.cftcBtcPercentile}/100` : "—",
			sub: btcEv.cftcBtcReportDate || tr("Kontrak CME 133741", "CME Futures COT")
		}
	] : [];
	const selectedBtcTile = btcSnapshot?.heatmap.tiles.find((t) => t.id === selectedBtcTileId) || null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"data-testid": "fundamental-gold-view",
		className: "space-y-8 pb-12 text-[#0F172A] dark:text-[#F2F4F7] font-sans",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-2.5 pb-4 border-b border-[#E4E4E7] dark:border-[#20252D]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
								className: "text-xs font-bold uppercase tracking-[0.12em] text-[#0F172A] dark:text-[#F2F4F7] truncate",
								children: activeInstrument === "BTCUSD" ? tr("FUNDAMENTAL BITCOIN · BTC/USD", "FUNDAMENTAL BITCOIN · BTC/USD") : tr("FUNDAMENTAL GOLD · XAU/USD", "FUNDAMENTAL GOLD · XAU/USD")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: `w-1.5 h-1.5 rounded-full shrink-0 ${isOfflineMode ? "bg-[#D97706] dark:bg-[#F59E0B]" : "bg-[#059669] dark:bg-[#00A878]"}` })]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-[#526071] dark:text-[#929BA9] font-mono-numbers tabular-nums truncate mt-0.5",
							children: activeHeaderSnapshot ? `${isEn ? activeHeaderSnapshot.cadenceSchedule.currentSlotLabelEn : activeHeaderSnapshot.cadenceSchedule.currentSlotLabelId} · ${formatLiveUpdateClockWib(activeHeaderSnapshot.analyzedAt, isEn ? "en" : "id")}` : activeInstrument === "BTCUSD" ? tr("Pasar 24/7 aktif · Spot, Funding/OI, ETF IBIT & Likuiditas AS", "24/7 live market · Spot, Funding/OI, IBIT ETF & US Liquidity") : tr("Jadwal optimal 3x/hari (07:30 · 14:30 · 20:30 WIB)", "Optimal cadence 3x/day (07:30 · 14:30 · 20:30 WIB)")
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-1.5 shrink-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								"data-testid": "fundamental-instrument-switch",
								role: "group",
								"aria-label": tr("Pilih Instrumen Fundamental", "Select Fundamental Instrument"),
								className: "inline-flex items-center p-0.5 rounded-full bg-[#F4F4F5] dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"data-testid": "switch-instrument-xau",
									"aria-pressed": activeInstrument === "XAUUSD",
									onClick: () => handleSwitchInstrument("XAUUSD"),
									className: `h-7 px-3 rounded-full text-[11px] font-mono-numbers tracking-tight transition-colors cursor-pointer ${activeInstrument === "XAUUSD" ? "bg-[#0F172A] dark:bg-white text-white dark:text-[#050607] font-bold" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] font-semibold"}`,
									children: "XAU/USD"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									"data-testid": "switch-instrument-btc",
									"aria-pressed": activeInstrument === "BTCUSD",
									onClick: () => handleSwitchInstrument("BTCUSD"),
									className: `h-7 px-3 rounded-full text-[11px] font-mono-numbers tracking-tight transition-colors cursor-pointer ${activeInstrument === "BTCUSD" ? "bg-[#0F172A] dark:bg-white text-white dark:text-[#050607] font-bold" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] font-semibold"}`,
									children: "BTC/USD"
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: handleToggleOffline,
								"data-testid": "fundamental-offline-toggle",
								"aria-label": isOfflineMode ? tr("Mode Offline Aktif", "Offline Mode Active") : tr("Mode Online Aktif", "Online Mode Active"),
								title: isOfflineMode ? tr("Mode Offline aktif. Klik untuk kembali Online.", "Offline Mode active. Click to go Online.") : tr("Aktifkan Mode Offline untuk hemat kuota.", "Enable Offline Mode to save quota."),
								className: `h-8 w-8 p-0 inline-flex items-center justify-center rounded-full border transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35 ${isOfflineMode ? "bg-[#D97706]/10 dark:bg-[#F59E0B]/15 border-[#D97706]/40 dark:border-[#F59E0B]/40 text-[#B45309] dark:text-[#F59E0B]" : "bg-white dark:bg-[#101318] border-[#E4E4E7] dark:border-[#20252D] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] text-[#059669] dark:text-[#00A878]"}`,
								children: isOfflineMode ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, { className: "w-3.5 h-3.5 stroke-[2]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "w-3.5 h-3.5 stroke-[1.75]" })
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleRefreshActive,
								disabled: activeLoading,
								"data-testid": "fundamental-refresh-button",
								className: "h-8 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-full bg-[#0F172A] dark:bg-white text-white dark:text-[#050607] hover:opacity-90 text-xs font-semibold transition-opacity disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 stroke-[2] ${activeLoading ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: activeLoading ? tr("Menyusun...", "Checking...") : tr("Cek Pembaruan", "Check Updates") })]
							})
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					"data-testid": "fundamental-status-strip",
					className: "flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[11px] text-[#526071] dark:text-[#929BA9]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "inline-flex items-center gap-1.5 min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3 h-3 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "truncate",
							children: activeHeaderSnapshot ? isEn ? activeHeaderSnapshot.changeDetection.statusTitleEn : activeHeaderSnapshot.changeDetection.statusTitleId : tr("Menunggu pembacaan awal...", "Waiting for initial readout...")
						})]
					}), activeHeaderSnapshot?.changeDetection.previousAnalyzedAt && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-mono-numbers tabular-nums shrink-0",
						children: [
							tr("Pembanding:", "Previous:"),
							" ",
							formatTimestampWib(activeHeaderSnapshot.changeDetection.previousAnalyzedAt, isEn ? "en" : "id")
						]
					})]
				})]
			}),
			activeInstrument === "BTCUSD" ? !btcSnapshot ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-6 vlo-view-fade",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4 pb-8 border-b border-[#E4E4E7] dark:border-[#20252D]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3 w-48 rounded vlo-skeleton" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-9 w-56 rounded-xl vlo-skeleton" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-2 w-full rounded-full vlo-skeleton" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-14 rounded-lg vlo-skeleton" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-14 rounded-lg vlo-skeleton" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-14 rounded-lg vlo-skeleton" })
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-4 w-44 rounded vlo-skeleton" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3.5 w-full rounded vlo-skeleton" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3.5 w-11/12 rounded vlo-skeleton" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-[#526071] dark:text-[#929BA9] pt-1",
							children: tr("Mengambil data 24/7 Spot Binance, Funding Rate, Open Interest, Spot ETF IBIT, Fear & Greed, serta DXY & Yield AS...", "Fetching 24/7 Binance Spot, Funding Rate, Open Interest, IBIT Spot ETF, Fear & Greed, and US liquidity feeds...")
						})
					]
				})]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				"data-testid": "fundamental-btc-panel",
				className: "space-y-8",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						"data-testid": "btc-hero-card",
						className: "space-y-5 pb-8 border-b border-[#E4E4E7] dark:border-[#20252D]",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "block text-[10px] font-bold uppercase tracking-[0.14em] text-[#526071] dark:text-[#929BA9]",
											children: tr("01 / ARAH FUNDAMENTAL BITCOIN & HORIZON", "01 / BITCOIN FUNDAMENTAL DIRECTION & HORIZONS")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center gap-3 flex-wrap pt-0.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												"data-testid": "btc-overall-bias",
												className: `inline-flex items-center gap-1.5 text-3xl sm:text-4xl font-bold tracking-tight font-mono-numbers tabular-nums ${btcOverallTextClass}`,
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BiasArrow, {
														bias: btcSnapshot.overallBias,
														className: "w-7 h-7 sm:w-8 sm:h-8"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: btcSnapshot.overallBias === "NEUTRAL" ? tr("SEIMBANG", "NEUTRAL") : btcSnapshot.overallBias }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [btcDominantPercent, "%"] })
												]
											}), typeof btcEv?.btcPrice === "number" && btcEv.btcPrice > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] pt-1",
												children: [
													"Spot $",
													Math.round(btcEv.btcPrice).toLocaleString(),
													" (",
													formatSignedPct(btcEv.btcChange24hPct),
													" 24J)"
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-xs sm:text-sm text-[#526071] dark:text-[#929BA9]",
											children: [
												tr("Regime Pasar:", "Market Regime:"),
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[#0F172A] dark:text-[#F2F4F7] font-semibold",
													children: isEn ? btcSnapshot.regimeLabelEn : btcSnapshot.regimeLabelId
												})
											]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-4 text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-[#059669] dark:bg-[#00A878]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											"BULLISH ",
											btcSnapshot.bullishProbability,
											"%"
										] })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-[#E11D48] dark:bg-[#E05260]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											"BEARISH ",
											btcSnapshot.bearishProbability,
											"%"
										] })]
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "h-1.5 w-full rounded-full overflow-hidden flex bg-[#F4F4F5] dark:bg-[#1B2029]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "h-full bg-[#059669] dark:bg-[#00A878] transition-all duration-300",
										style: { width: `${btcSnapshot.bullishProbability}%` }
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "h-full bg-[#E11D48] dark:bg-[#E05260] transition-all duration-300",
										style: { width: `${btcSnapshot.bearishProbability}%` }
									})]
								}), btcLangBlock?.headlineSummary && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm sm:text-base font-medium leading-relaxed text-[#0F172A] dark:text-[#F2F4F7] text-editorial-justify",
									children: btcLangBlock.headlineSummary
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E4E4E7] dark:divide-[#20252D] pt-4 border-t border-[#E4E4E7] dark:border-[#20252D]",
								children: btcHorizonItems.map((h, idx) => {
									const hTextClass = getBiasTextColor(h.data.bias);
									const hPct = h.data.bias === "BEARISH" ? h.data.bearishProbability : h.data.bullishProbability;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										"data-testid": `btc-horizon-${h.key}`,
										className: `flex items-center justify-between gap-3 py-2.5 sm:py-1 ${idx === 0 ? "sm:pr-5" : idx === 1 ? "sm:px-5" : "sm:pl-5"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
											children: h.label
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[11px] text-[#526071] dark:text-[#929BA9]",
											children: h.subLabel
										})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "text-right font-mono-numbers tabular-nums",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: `text-sm font-bold ${hTextClass}`,
												children: [
													h.data.bias === "NEUTRAL" ? tr("NETRAL", "NEUTRAL") : h.data.bias,
													" ",
													hPct,
													"%"
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "text-[10px] text-[#526071] dark:text-[#929BA9]",
												children: [
													h.data.bullishProbability,
													"% / ",
													h.data.bearishProbability,
													"%"
												]
											})]
										})]
									}, h.key);
								})
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						"data-testid": "btc-smart-heatmap",
						"aria-label": tr("Smart Heatmap BTC/USD", "BTC/USD Smart Heatmap"),
						className: "space-y-4 pb-8 border-b border-[#E4E4E7] dark:border-[#20252D]",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1 min-w-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[10px] font-bold uppercase tracking-[0.14em] text-[#526071] dark:text-[#929BA9]",
										children: tr("02 / SMART HEATMAP · DAMPAK KE BTC/USD", "02 / SMART HEATMAP · IMPACT ON BTC/USD")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-baseline gap-2.5 flex-wrap",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
											className: `text-base sm:text-lg font-bold tracking-tight ${getVerdictColorClass(btcSnapshot.heatmap.verdict)}`,
											children: isEn ? btcSnapshot.heatmap.verdictTitleEn : btcSnapshot.heatmap.verdictTitleId
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
											children: [
												btcSnapshot.heatmap.bullishCount,
												" Bullish · ",
												btcSnapshot.heatmap.bearishCount,
												" ",
												"Bearish · ",
												btcSnapshot.heatmap.neutralCount,
												" ",
												tr("Netral", "Neutral")
											]
										})]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3.5 text-[11px] text-[#526071] dark:text-[#929BA9] shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-[#059669] dark:bg-[#00A878]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Dukung BTC", "Bullish BTC") })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "inline-flex items-center gap-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-[#E11D48] dark:bg-[#E05260]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Tekan BTC", "Bearish BTC") })]
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs sm:text-sm text-[#526071] dark:text-[#929BA9] leading-relaxed text-editorial-justify",
								children: isEn ? btcSnapshot.heatmap.verdictSummaryEn : btcSnapshot.heatmap.verdictSummaryId
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 sm:grid-cols-3 gap-px bg-[#E4E4E7] dark:bg-[#20252D] border border-[#E4E4E7] dark:border-[#20252D] rounded-xl overflow-hidden",
								children: btcSnapshot.heatmap.tiles.map((tile) => {
									const isSelected = selectedBtcTileId === tile.id;
									const effectTextClass = tile.xauEffect === "BULLISH" ? "text-[#059669] dark:text-[#00A878]" : tile.xauEffect === "BEARISH" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#526071] dark:text-[#929BA9]";
									const metricSubText = isEn && tile.metricSubEn ? tile.metricSubEn : tile.metricSub;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										"data-testid": `btc-heatmap-tile-${tile.id}`,
										"aria-pressed": isSelected,
										onClick: () => setSelectedBtcTileId((prev) => prev === tile.id ? null : tile.id),
										className: `text-left p-3.5 sm:px-4 sm:py-3.5 transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35 flex flex-col justify-between gap-2 min-h-[104px] ${isSelected ? "bg-[#F4F4F5] dark:bg-[#161A22]" : "bg-white dark:bg-[#101318] hover:bg-[#FAFAFA] dark:hover:bg-[#161A22]"}`,
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-start justify-between gap-2 w-full",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[11px] font-semibold text-[#526071] dark:text-[#929BA9] leading-snug break-words min-w-0",
													children: isEn ? tile.labelEn : tile.labelId
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `shrink-0 mt-0.5 ${effectTextClass}`,
													"aria-hidden": "true",
													children: tile.xauEffect === "BULLISH" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "w-3.5 h-3.5 stroke-[2]" }) : tile.xauEffect === "BEARISH" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDownRight, { className: "w-3.5 h-3.5 stroke-[2]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "w-3.5 h-3.5 stroke-[2]" })
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-0.5 min-w-0",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-base sm:text-lg font-bold font-mono-numbers tabular-nums tracking-tight text-[#0F172A] dark:text-[#F2F4F7] leading-tight break-words",
													children: tile.metricValue
												}), metricSubText && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] leading-snug break-words",
													children: metricSubText
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-baseline justify-between gap-2 pt-0.5 w-full",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `text-[10px] font-semibold uppercase tracking-wider leading-snug break-words min-w-0 ${effectTextClass}`,
													children: isEn ? tile.impactShortEn : tile.impactShortId
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `text-[10px] font-sans font-medium shrink-0 ${isSelected ? "text-[#0F172A] dark:text-[#F2F4F7] font-semibold" : "text-[#526071] dark:text-[#929BA9]"}`,
													children: isSelected ? tr("Tutup", "Close") : tr("Detail", "Detail")
												})]
											})
										]
									}, tile.id);
								})
							}),
							selectedBtcTile && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pt-3.5 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-1.5 animate-in fade-in duration-150",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-baseline gap-x-2 gap-y-0.5 min-w-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs font-bold text-[#0F172A] dark:text-[#F2F4F7]",
												children: isEn ? selectedBtcTile.labelEn : selectedBtcTile.labelId
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
												children: selectedBtcTile.metricValue
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `text-[10px] font-semibold uppercase tracking-wider ${getBiasTextColor(selectedBtcTile.xauEffect)}`,
												children: isEn ? selectedBtcTile.impactShortEn : selectedBtcTile.impactShortId
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10px] font-semibold uppercase tracking-[0.08em] text-[#526071] dark:text-[#929BA9] shrink-0",
										children: isEn ? selectedBtcTile.sourceTagEn : selectedBtcTile.sourceTagId
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-[#334155] dark:text-[#CBD5E1] leading-relaxed text-editorial-justify",
									children: isEn ? selectedBtcTile.detailEn : selectedBtcTile.detailId
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#526071] dark:text-[#929BA9]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Layers, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Sumber: Binance 24/7, Alternative.me, CoinGecko, Yahoo ETF & CFTC CME", "Sources: Binance 24/7, Alternative.me, CoinGecko, Yahoo ETF & CFTC CME") })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Ketuk sel untuk detail dampak BTC/USD", "Tap any cell for BTC/USD impact") })]
							})
						]
					}),
					btcLangBlock && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						"data-testid": "btc-narrative-reader",
						className: "space-y-5 pb-6 border-b border-[#E4E4E7] dark:border-[#20252D]",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-baseline justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[10px] font-bold uppercase tracking-[0.14em] text-[#526071] dark:text-[#929BA9]",
										children: tr("03 / MACRO & CRYPTO BRIEF (A – D)", "03 / MACRO & CRYPTO BRIEF (A – D)")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F2F4F7]",
										children: tr("Narasi Fundamental BTC/USD Terstruktur", "Structured BTC/USD Fundamental Narrative")
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] text-[#526071] dark:text-[#929BA9]",
									children: btcSnapshot.isOfflineCached || isOfflineMode ? btcSnapshot.sourceMode === "GEMINI_AI" ? tr("Cache Offline · Sintesis AI Tersimpan", "Offline Cache · Saved AI Synthesis") : tr("Cache Offline · Kalkulasi Struktural", "Offline Cache · Structural Engine") : btcSnapshot.sourceMode === "GEMINI_AI" && !btcSnapshot.fallbackUsed ? tr("Sintesis AI", "AI Synthesis") : tr("Kalkulasi Struktural (Real-Time)", "Structural Engine (Real-Time)")
								})]
							}),
							(btcLangBlock.dataStatusNote || btcSnapshot.changeDetection.statusDetailId) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-[#526071] dark:text-[#929BA9] pl-3 border-l-2 border-[#E4E4E7] dark:border-[#20252D] leading-relaxed text-editorial-justify",
								children: btcSnapshot.isOfflineCached ? isEn ? btcSnapshot.changeDetection.statusDetailEn : btcSnapshot.changeDetection.statusDetailId : btcLangBlock.dataStatusNote
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "py-4 space-y-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-xs font-bold uppercase tracking-[0.06em] text-[#0F172A] dark:text-[#F2F4F7]",
											children: tr("A · Regime Kripto & Pergeseran Data", "A · Crypto Regime & What Shifted")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1] text-editorial-justify",
											children: btcLangBlock.sectionA_StatusAndChange
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "py-4 space-y-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-xs font-bold uppercase tracking-[0.06em] text-[#0F172A] dark:text-[#F2F4F7]",
											children: tr("B · Likuiditas Dolar AS (DXY), Yield & Arus Spot ETF (IBIT)", "B · US Liquidity (DXY), Treasury Yields & Spot ETF (IBIT) Flows")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1] text-editorial-justify",
											children: btcLangBlock.sectionB_RatesInflationAndGrowth
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "py-4 space-y-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-xs font-bold uppercase tracking-[0.06em] text-[#0F172A] dark:text-[#F2F4F7]",
											children: tr("C · Leverage Derivatif 24/7 (Funding & OI), Sentimen & CME", "C · 24/7 Perpetual Leverage (Funding & OI), Sentiment & CME")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1] text-editorial-justify",
											children: btcLangBlock.sectionC_CrossMarketEquitiesCentralBanks
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "py-4 space-y-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-xs font-bold uppercase tracking-[0.06em] text-[#0F172A] dark:text-[#F2F4F7]",
											children: tr("D · Peta 1 Hari, 1 Minggu, 1 Bulan & Skenario Pembalik", "D · 1-Day, 1-Week, 1-Month Roadmap & Invalidation Triggers")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1] text-editorial-justify",
											children: btcLangBlock.sectionD_HorizonOutlookAndRisks
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pt-2 space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-[10px] font-bold uppercase tracking-[0.08em] text-[#526071] dark:text-[#929BA9]",
									children: tr("Catatan Kejujuran · Likuiditas Kripto 24/7 vs ETF Wall Street", "Transparency Note · 24/7 Crypto Leverage vs Wall Street ETF")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs leading-relaxed text-[#526071] dark:text-[#929BA9] text-editorial-justify",
									children: tr("Bitcoin bergerak 24/7 sehingga guncangan leverage futures (likuidasi long/short berantai) dapat memicu lonjakan cepat di luar jam bursa AS. Pada akhir pekan ketika ETF IBIT & Nasdaq tutup, bobot ETF otomatis diturunkan agar pembacaan 1 Hari tidak bias oleh harga penutupan Jumat.", "Bitcoin trades 24/7, meaning perpetual futures liquidation cascades can drive sharp intraday swings outside Wall Street hours. Over weekends when IBIT ETF and Nasdaq are closed, ETF weighting automatically scales down so Friday closes do not distort live 1-Day momentum.")
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						className: "space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setShowBtcSupportingData((prev) => !prev),
							"data-testid": "btc-supporting-data-toggle",
							className: "w-full py-2 flex items-center justify-between text-left hover:opacity-80 transition-opacity cursor-pointer",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-bold uppercase tracking-[0.08em] text-[#0F172A] dark:text-[#F2F4F7] block",
									children: tr("Lihat Bukti Data Pendukung BTC", "View BTC Supporting Market Evidence")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs text-[#526071] dark:text-[#929BA9] block",
									children: tr(`${btcSnapshot.drivers.length} faktor utama terukur · Spot 24/7, Funding, OI, IBIT, QQQ, Fear & Greed, DXY & CFTC CME`, `${btcSnapshot.drivers.length} active factors · 24/7 Spot, Funding, OI, IBIT, QQQ, Fear & Greed, DXY & CFTC CME`)
								})]
							}), showBtcSupportingData ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-4 h-4 text-[#526071] dark:text-[#929BA9] shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-4 h-4 text-[#526071] dark:text-[#929BA9] shrink-0" })]
						}), showBtcSupportingData && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							"data-testid": "btc-supporting-data-panel",
							className: "pt-2 space-y-6",
							children: [btcSnapshot.drivers.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
									className: "text-[10px] font-bold uppercase tracking-[0.12em] text-[#526071] dark:text-[#929BA9]",
									children: tr("Faktor Pendorong Utama BTC", "Key Weighted BTC Drivers")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D] border-t border-b border-[#E4E4E7] dark:border-[#20252D]",
									children: btcSnapshot.drivers.map((drv) => {
										const drvColor = getBiasTextColor(drv.effect);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "py-3 space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
													children: isEn ? drv.labelEn : drv.labelId
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center gap-2 font-mono-numbers text-[11px] tabular-nums",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-[#526071] dark:text-[#929BA9]",
														children: drv.metricText
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `font-bold ${drvColor}`,
														children: drv.effect
													})]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-[#526071] dark:text-[#929BA9] leading-relaxed text-editorial-justify",
												children: isEn ? drv.explainEn : drv.explainId
											})]
										}, drv.id);
									})
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
									className: "text-[10px] font-bold uppercase tracking-[0.12em] text-[#526071] dark:text-[#929BA9]",
									children: tr("Ringkasan Angka Kripto & Makro", "Crypto & Macro Reference Numbers")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-px bg-[#E4E4E7] dark:bg-[#20252D] border border-[#E4E4E7] dark:border-[#20252D] rounded-xl overflow-hidden",
									children: btcSupportingMetrics.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "bg-white dark:bg-[#0B0E13] px-3.5 py-2.5 space-y-0.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-[11px] font-medium text-[#526071] dark:text-[#929BA9] truncate",
												children: m.label
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-xs font-bold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
												children: m.value
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-[10px] text-[#526071] dark:text-[#929BA9] truncate",
												children: m.sub
											})
										]
									}, m.label))
								})]
							})]
						})]
					})
				]
			}) : !snapshot ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-6 vlo-view-fade",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4 pb-8 border-b border-[#E4E4E7] dark:border-[#20252D]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3 w-48 rounded vlo-skeleton" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-9 w-56 rounded-xl vlo-skeleton" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-2 w-full rounded-full vlo-skeleton" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-14 rounded-lg vlo-skeleton" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-14 rounded-lg vlo-skeleton" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-14 rounded-lg vlo-skeleton" })
							]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-4 w-44 rounded vlo-skeleton" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3.5 w-full rounded vlo-skeleton" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "h-3.5 w-11/12 rounded vlo-skeleton" }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[11px] text-[#526071] dark:text-[#929BA9] pt-1",
							children: tr("Mengumpulkan data suku bunga, dolar AS, saham Wall Street, obligasi, dan berita global...", "Gathering US rates, Dollar, Wall Street equities, Treasury yields, and global headlines...")
						})
					]
				})]
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					"data-testid": "fundamental-hero-card",
					className: "space-y-5 pb-8 border-b border-[#E4E4E7] dark:border-[#20252D]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "block text-[10px] font-bold uppercase tracking-[0.14em] text-[#526071] dark:text-[#929BA9]",
										children: tr("01 / ARAH FUNDAMENTAL EMAS & HORIZON", "01 / GOLD FUNDAMENTAL DIRECTION & HORIZONS")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex items-center gap-2 flex-wrap pt-0.5",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											"data-testid": "fundamental-overall-bias",
											className: `inline-flex items-center gap-1.5 text-3xl sm:text-4xl font-bold tracking-tight font-mono-numbers tabular-nums ${overallTextClass}`,
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)(BiasArrow, {
													bias: snapshot.overallBias,
													className: "w-7 h-7 sm:w-8 sm:h-8"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: snapshot.overallBias === "NEUTRAL" ? tr("SEIMBANG", "NEUTRAL") : snapshot.overallBias }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [dominantPercent, "%"] })
											]
										})
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs sm:text-sm text-[#526071] dark:text-[#929BA9]",
										children: [
											tr("Regime Pasar:", "Market Regime:"),
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[#0F172A] dark:text-[#F2F4F7] font-semibold",
												children: isEn ? snapshot.regimeLabelEn : snapshot.regimeLabelId
											})
										]
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-4 text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-[#059669] dark:bg-[#00A878]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"BULLISH ",
										snapshot.bullishProbability,
										"%"
									] })]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "inline-flex items-center gap-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "w-1.5 h-1.5 rounded-full bg-[#E11D48] dark:bg-[#E05260]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"BEARISH ",
										snapshot.bearishProbability,
										"%"
									] })]
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "h-1.5 w-full rounded-full overflow-hidden flex bg-[#F4F4F5] dark:bg-[#1B2029]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "h-full bg-[#059669] dark:bg-[#00A878] transition-all duration-300",
									style: { width: `${snapshot.bullishProbability}%` }
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "h-full bg-[#E11D48] dark:bg-[#E05260] transition-all duration-300",
									style: { width: `${snapshot.bearishProbability}%` }
								})]
							}), langBlock?.headlineSummary && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-sm sm:text-base font-medium leading-relaxed text-[#0F172A] dark:text-[#F2F4F7] text-editorial-justify",
								children: langBlock.headlineSummary
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#E4E4E7] dark:divide-[#20252D] pt-4 border-t border-[#E4E4E7] dark:border-[#20252D]",
							children: horizonItems.map((h, idx) => {
								const hTextClass = getBiasTextColor(h.data.bias);
								const hPct = h.data.bias === "BEARISH" ? h.data.bearishProbability : h.data.bullishProbability;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									"data-testid": `fundamental-horizon-${h.key}`,
									className: `flex items-center justify-between gap-3 py-2.5 sm:py-1 ${idx === 0 ? "sm:pr-5" : idx === 1 ? "sm:px-5" : "sm:pl-5"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
										children: h.label
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-[11px] text-[#526071] dark:text-[#929BA9]",
										children: h.subLabel
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-right font-mono-numbers tabular-nums",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `text-sm font-bold ${hTextClass}`,
											children: [
												h.data.bias === "NEUTRAL" ? tr("NETRAL", "NEUTRAL") : h.data.bias,
												" ",
												hPct,
												"%"
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "text-[10px] text-[#526071] dark:text-[#929BA9]",
											children: [
												h.data.bullishProbability,
												"% / ",
												h.data.bearishProbability,
												"%"
											]
										})]
									})]
								}, h.key);
							})
						}),
						snapshot.tacticalOverlay && snapshot.tacticalOverlay.status !== "NORMAL" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							"data-testid": "fundamental-tactical-overlay-note",
							className: `pl-3 border-l-2 space-y-0.5 ${snapshot.tacticalOverlay.status === "COUNTER_RALLY_RISK" ? "border-[#059669] dark:border-[#00A878]" : snapshot.tacticalOverlay.status === "COUNTER_DROP_RISK" ? "border-[#E11D48] dark:border-[#E05260]" : "border-[#D97706] dark:border-[#F59E0B]"}`,
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-[10px] font-bold uppercase tracking-[0.08em] text-[#0F172A] dark:text-[#F2F4F7]",
								children: isEn ? snapshot.tacticalOverlay.badgeEn : snapshot.tacticalOverlay.badgeId
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-[#526071] dark:text-[#929BA9] leading-relaxed text-editorial-justify",
								children: isEn ? snapshot.tacticalOverlay.detailEn : snapshot.tacticalOverlay.detailId
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)(XauSmartHeatmapCard, {
					snapshot,
					macroSnapshot,
					syncVersion: heatmapSyncVersion
				}),
				langBlock && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					"data-testid": "fundamental-narrative-reader",
					className: "space-y-5 pb-6 border-b border-[#E4E4E7] dark:border-[#20252D]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-baseline justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "block text-[10px] font-bold uppercase tracking-[0.14em] text-[#526071] dark:text-[#929BA9]",
									children: tr("03 / MACRO DESK BRIEF (A – D)", "03 / MACRO DESK BRIEF (A – D)")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F2F4F7]",
									children: tr("Narasi Fundamental Terstruktur", "Structured Fundamental Narrative")
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] text-[#526071] dark:text-[#929BA9]",
								children: snapshot.isOfflineCached || isOfflineMode ? snapshot.sourceMode === "GEMINI_AI" ? tr("Cache Offline · Sintesis AI Tersimpan", "Offline Cache · Saved AI Synthesis") : tr("Cache Offline · Kalkulasi Struktural", "Offline Cache · Structural Engine") : snapshot.sourceMode === "GEMINI_AI" && !snapshot.fallbackUsed ? tr("Sintesis AI", "AI Synthesis") : tr("Kalkulasi Struktural (Fallback)", "Structural Engine (Fallback)")
							})]
						}),
						(langBlock.dataStatusNote || snapshot.changeDetection.statusDetailId || snapshot.fallbackUsed && snapshot.aiErrorCode) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-[#526071] dark:text-[#929BA9] pl-3 border-l-2 border-[#E4E4E7] dark:border-[#20252D] leading-relaxed text-editorial-justify",
							children: [snapshot.isOfflineCached ? isEn ? snapshot.changeDetection.statusDetailEn : snapshot.changeDetection.statusDetailId : langBlock.dataStatusNote || (isEn ? snapshot.changeDetection.statusDetailEn : snapshot.changeDetection.statusDetailId), !snapshot.isOfflineCached && snapshot.fallbackUsed && snapshot.aiErrorCode ? ` (${tr("Fallback AI", "AI Fallback")}: ${snapshot.aiErrorCode})` : ""]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D]",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "py-4 space-y-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-xs font-bold uppercase tracking-[0.06em] text-[#0F172A] dark:text-[#F2F4F7]",
										children: tr("A · Ringkasan Regime & Pergeseran Data", "A · Macro Regime & What Shifted")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1] text-editorial-justify",
										children: langBlock.sectionA_StatusAndChange
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "py-4 space-y-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-xs font-bold uppercase tracking-[0.06em] text-[#0F172A] dark:text-[#F2F4F7]",
										children: tr("B · Suku Bunga AS, Real Yield & Dolar (DXY)", "B · US Rates, Real Yields & US Dollar (DXY)")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1] text-editorial-justify",
										children: langBlock.sectionB_RatesInflationAndGrowth
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "py-4 space-y-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-xs font-bold uppercase tracking-[0.06em] text-[#0F172A] dark:text-[#F2F4F7]",
										children: tr("C · Arus Modal Global, Saham AS & Institusi", "C · Global Capital Flows, US Equities & Institutions")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1] text-editorial-justify",
										children: langBlock.sectionC_CrossMarketEquitiesCentralBanks
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "py-4 space-y-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-xs font-bold uppercase tracking-[0.06em] text-[#0F172A] dark:text-[#F2F4F7]",
										children: tr("D · Peta 1 Hari, 1 Minggu, 1 Bulan & Skenario Pembalik", "D · 1-Day, 1-Week, 1-Month Roadmap & Invalidation Triggers")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1] text-editorial-justify",
										children: langBlock.sectionD_HorizonOutlookAndRisks
									})]
								})
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-2 space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "text-[10px] font-bold uppercase tracking-[0.08em] text-[#526071] dark:text-[#929BA9]",
								children: tr("Catatan Kejujuran · Risiko Divergensi 1 Minggu", "Transparency Note · 1-Week Divergence Risk")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs leading-relaxed text-[#526071] dark:text-[#929BA9] text-editorial-justify",
								children: snapshot.marketRegime === "DELEVERAGING_DASH_FOR_CASH" ? tr("Saat saham jatuh berbarengan dengan VIX tinggi seperti sekarang, dana besar sering menjual Emas secara paksa untuk memenuhi margin call (Dash-for-Cash). Fase jual likuiditas bisa membuat harga mingguan terus tertekan meski nilai jangka panjang belum berubah — selalu tunggu struktur chart stabil sebelum mengambil keputusan.", "During acute equity selloffs with elevated VIX, funds often liquidate profitable Gold positions to raise USD cash and cover margin calls (Dash-for-Cash). Weekly prices can stay pressured until forced selling clears — always verify price structure on the chart first.") : tr("Persentase di atas mengukur bobot peluang dari data makro, bukan kepastian mutlak. Dalam 1 minggu, arah bisa menyimpang akibat likuidasi tunai (margin call), berita geopolitik/tarif mendadak, atau ambil untung institusi — gunakan persentase ini sebagai kompas arah besar dan validasikan kembali dengan struktur chart.", "These percentages measure macro odds rather than certainty. Over any 1-week window, forced cash liquidation (margin calls), surprise headlines, or profit-taking can push price against fundamentals — use this as a structural compass alongside chart price action.")
							})]
						})
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => setShowSupportingData((prev) => !prev),
						"data-testid": "fundamental-supporting-data-toggle",
						className: "w-full py-2 flex items-center justify-between text-left hover:opacity-80 transition-opacity cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-bold uppercase tracking-[0.08em] text-[#0F172A] dark:text-[#F2F4F7] block",
								children: tr("Lihat Bukti Data Pendukung", "View Supporting Market Evidence")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs text-[#526071] dark:text-[#929BA9] block",
								children: tr(`${snapshot.drivers.length} faktor utama terukur · DXY, Obligasi, Saham AS, VIX, CFTC & Bank Sentral`, `${snapshot.drivers.length} active factors · DXY, Yields, US Equities, VIX, CFTC & Central Banks`)
							})]
						}), showSupportingData ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-4 h-4 text-[#526071] dark:text-[#929BA9] shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-4 h-4 text-[#526071] dark:text-[#929BA9] shrink-0" })]
					}), showSupportingData && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						"data-testid": "fundamental-supporting-data-panel",
						className: "pt-2 space-y-6",
						children: [snapshot.drivers.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
								className: "text-[10px] font-bold uppercase tracking-[0.12em] text-[#526071] dark:text-[#929BA9]",
								children: tr("Faktor Pendorong Utama", "Key Weighted Drivers")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D] border-t border-b border-[#E4E4E7] dark:border-[#20252D]",
								children: snapshot.drivers.map((drv) => {
									const drvColor = getBiasTextColor(drv.effect);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "py-3 space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-2",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
												children: isEn ? drv.labelEn : drv.labelId
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center gap-2 font-mono-numbers text-[11px] tabular-nums",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[#526071] dark:text-[#929BA9]",
													children: drv.metricText
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `font-bold ${drvColor}`,
													children: drv.effect
												})]
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-[#526071] dark:text-[#929BA9] leading-relaxed text-editorial-justify",
											children: isEn ? drv.explainEn : drv.explainId
										})]
									}, drv.id);
								})
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
								className: "text-[10px] font-bold uppercase tracking-[0.12em] text-[#526071] dark:text-[#929BA9]",
								children: tr("Ringkasan Angka Lintas Pasar", "Cross-Asset Reference Numbers")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-px bg-[#E4E4E7] dark:bg-[#20252D] border border-[#E4E4E7] dark:border-[#20252D] rounded-xl overflow-hidden",
								children: supportingMetrics.map((m) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "bg-white dark:bg-[#0B0E13] px-3.5 py-2.5 space-y-0.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[11px] font-medium text-[#526071] dark:text-[#929BA9] truncate",
											children: m.label
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-xs font-bold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
											children: m.value
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[10px] text-[#526071] dark:text-[#929BA9] truncate",
											children: m.sub
										})
									]
								}, m.label))
							})]
						})]
					})]
				})
			] }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PolymarketMacroSentimentPanel, { isOfflineMode })
		]
	});
};
export { FundamentalGoldView };
