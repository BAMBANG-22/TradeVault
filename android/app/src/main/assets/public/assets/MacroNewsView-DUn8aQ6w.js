import { o as __toESM } from "./rolldown-runtime-DpEnGzO4.js";
import { T as isSupabaseConfigured, h as setNewsCycleOfflineMode, n as NEWS_CYCLE_OFFLINE_MODE_CHANGE_EVENT, sn as require_react, t as require_jsx_runtime, u as isNewsCycleOfflineMode } from "./jsx-runtime-CHQ_9HGC.js";
import { $t as formatLiveUpdateClockWib, At as analyzeMacroEvent, Bn as triggerHighImpactMacroNotification, Bt as computePreNewsLockState, Cn as loadMonthlyNewsSpeechArchive, En as loadPreNewsLockArchive, Fr as Lock, Gt as dispatchMacroLocalSyncEvent, Ht as createUnavailableFedWatchState, Jt as evaluateBreakingHeadlineContext, Ln as saveFrozenPreReleaseRecord, Lr as Info, Mr as RefreshCw, On as mergeBreakingHeadlinesForPulse, Pn as recordBreakingNewsToMonthlyArchive, Pt as computeDualHorizonAnalysis, Sn as loadMacroBiasHistory, Tn as loadPostNewsArchive, Tt as MACRO_LOCAL_SYNC_EVENT, Vt as computeTradeNewsPerformanceScorecard, Yr as Clock, Yt as evaluateSingleEventForGold, _n as loadFrozenPreReleaseRecord, _r as TriangleAlert, an as groupCalendarEventsBySlot, cn as isFedSpeechEvent, dn as isPlaceholderMacroValue, ei as ChevronUp, en as formatTimestampWib, fi as ArrowDownRight, fn as isPrimaryHighImpactEvent, gn as loadFrozenPreReleaseFromSupabase, hn as loadAllFrozenPreReleaseRecords, ii as Check, in as getWibMonthKey, kr as Search, kt as MACRO_SNAPSHOT_LOCAL_STORAGE_KEY, ln as isForeignCentralBankPolicyHeadline, mn as isSnapshotFresh, mr as WifiOff, ni as ChevronLeft, nn as getPreReleaseFreezeEventKey, on as hydrateEventsWithOfflineArchive, pn as isRelevantUsdMacroEvent, pr as X, q as pushMacroNewsShortNotification, qn as useLanguage, qt as ensureHistoricalActualsArchiveSeeded, ri as ChevronDown, rn as getSupportingContextEvents, ti as ChevronRight, tn as getAllOfflineActualCalendarEvents, ui as ArrowUpRight, vn as loadLatestCachedMacroSnapshot, vr as TrendingUp, yn as loadLocalCachedCmeFedWatchSync, zt as computeMacroThreeSystemState } from "./index-CYVE3QuW.js";
import { t as Minus } from "./minus-C2zxIwa_.js";
import { t as Wifi } from "./wifi-BEUUW1VR.js";
import { _ as loadStoredManualAmdOverride, a as SESSION_HOURS_WIB_CHANGE_EVENT, d as evaluateConfluenceMaster, h as getSessionLabelId, n as MANUAL_AMD_OVERRIDE_CHANGE_EVENT, p as formatSessionWindowWib, r as MANUAL_AMD_OVERRIDE_OPTIONS, u as computeIntradaySpikeTargetMap, v as loadStoredSessionHoursWib } from "./confluenceEngine-CcSzLoW_.js";
import { n as useCycleConfluenceData } from "./useCycleConfluenceData-Mykjt461.js";
import { i as syncHistoricalActualsArchive, r as executeClientSideMacroAnalysis } from "./clientSideMacroAnalyzer-DVm57fYQ.js";
import { f as fetchLiveIntermarketPulseBundle, t as fetchClientBreakingHeadlinesWithHealth } from "./macroFeedFetcher--FzNfw-T.js";
import { t as TrendingDown } from "./trending-down-CbyS8Ai1.js";
// src/components/news/MacroDetailPanels.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var QUICK_SEARCH_FILTERS = [
	"ALL",
	"PPI",
	"CPI",
	"NFP",
	"PCE",
	"FOMC",
	"GDP",
	"ISM",
	"JOLTS",
	"ADP",
	"RETAIL"
];
function useEscapeClose(isOpen, onClose) {
	(0, import_react.useEffect)(() => {
		if (!isOpen) return;
		const handleKeyDown = (e) => {
			if (e.key === "Escape") onClose();
		};
		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [isOpen, onClose]);
}
var IntermarketDetailSheet = ({ asset, onClose }) => {
	const { isEn, tr } = useLanguage();
	useEscapeClose(Boolean(asset), onClose);
	if (!asset) return null;
	const isAvailable = asset.isAvailable !== false && Number.isFinite(asset.price) && asset.price > 0;
	const formattedPrice = !isAvailable ? "—" : asset.symbol === "US02Y" || asset.symbol === "US10Y" ? `${asset.price.toFixed(3)}%` : asset.symbol === "USOIL" ? `$${asset.price.toFixed(2)}` : asset.price.toFixed(3);
	const formattedPrevClose = !isAvailable || !Number.isFinite(asset.previousClose) || asset.previousClose <= 0 ? "—" : asset.symbol === "US02Y" || asset.symbol === "US10Y" ? `${asset.previousClose.toFixed(3)}%` : asset.symbol === "USOIL" ? `$${asset.previousClose.toFixed(2)}` : asset.previousClose.toFixed(3);
	const isUp = isAvailable && asset.direction === "UP";
	const isDown = isAvailable && asset.direction === "DOWN";
	const changePercentText = !isAvailable ? "0.00%" : `${asset.changePercent > 0 ? "+" : ""}${asset.changePercent.toFixed(2)}%`;
	const changeNominalText = !isAvailable ? "—" : `${asset.change > 0 ? "+" : ""}${asset.change.toFixed(3)}`;
	const goldEffectLabel = asset.goldCorrelationEffect === "BULLISH_GOLD" ? tr("Mendukung BUY XAU/USD (Bullish Gold)", "Supports BUY XAU/USD (Bullish Gold)") : asset.goldCorrelationEffect === "BEARISH_GOLD" ? tr("Menekan XAU/USD (Bearish Gold)", "Pressures XAU/USD (Bearish Gold)") : tr("Netral terhadap XAU/USD", "Neutral for XAU/USD");
	const goldEffectColor = asset.goldCorrelationEffect === "BULLISH_GOLD" ? "text-[#059669] dark:text-[#00A878]" : asset.goldCorrelationEffect === "BEARISH_GOLD" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#526071] dark:text-[#929BA9]";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		role: "dialog",
		"aria-modal": "true",
		"aria-label": asset.name,
		"data-testid": "intermarket-detail-panel",
		onClick: onClose,
		className: "fixed inset-0 z-50 bg-black/60 dark:bg-black/75 flex items-end sm:items-center justify-center sm:p-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			onClick: (e) => e.stopPropagation(),
			className: "w-full sm:max-w-lg rounded-t-[20px] sm:rounded-2xl bg-white dark:bg-[#101318] border-t sm:border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_20px_50px_-12px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)] max-h-[85vh] overflow-y-auto px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:p-6 space-y-5",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-10 h-1 rounded-full bg-[#E4E4E7] dark:bg-[#20252D] mx-auto sm:hidden" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start justify-between gap-4 pb-3 border-b border-[#E4E4E7] dark:border-[#20252D]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-[11px] font-semibold uppercase tracking-[0.08em] text-[#526071] dark:text-[#929BA9] block",
							children: [
								asset.symbol,
								" · ",
								asset.yahooTicker
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-base font-bold text-[#0F172A] dark:text-[#F2F4F7] mt-0.5",
							children: asset.name
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						"aria-label": tr("Tutup Detail Indikator", "Close Indicator Detail"),
						className: "min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-full text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4 stroke-[2]" })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-baseline justify-between gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] text-[#526071] dark:text-[#929BA9] block",
						children: tr("Nilai Terkini", "Current Value")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-3xl font-bold font-mono-numbers tabular-nums tracking-tight text-[#0F172A] dark:text-[#F2F4F7]",
						children: formattedPrice
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "text-right font-mono-numbers tabular-nums",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] font-sans text-[#526071] dark:text-[#929BA9] block",
							children: tr("Perubahan", "Change")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: `inline-flex items-center gap-1 text-base font-bold ${isUp ? "text-[#059669] dark:text-[#00A878]" : isDown ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#526071] dark:text-[#929BA9]"}`,
							children: [isUp ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "w-4 h-4 stroke-[2]" }) : isDown ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDownRight, { className: "w-4 h-4 stroke-[2]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "w-4 h-4 stroke-[2]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: changePercentText })]
						})]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-3 gap-3 py-3 border-y border-[#E4E4E7] dark:border-[#20252D] font-mono-numbers tabular-nums",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] font-sans text-[#526071] dark:text-[#929BA9] block",
							children: tr("Penutupan Lalu", "Prev Close")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-sm font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
							children: formattedPrevClose
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] font-sans text-[#526071] dark:text-[#929BA9] block",
							children: tr("Selisih", "Delta")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-sm font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
							children: changeNominalText
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] font-sans text-[#526071] dark:text-[#929BA9] block",
							children: tr("Arah", "Direction")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-sm font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
							children: asset.direction
						})] })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-3",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526071] dark:text-[#929BA9] block",
						children: tr("Efek Korelasi XAU/USD", "XAU/USD Correlation Impact")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: `text-sm font-semibold mt-0.5 ${goldEffectColor}`,
						children: goldEffectLabel
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526071] dark:text-[#929BA9] block",
						children: tr("Ringkasan Kondisi", "Condition Summary")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-[#0F172A] dark:text-[#F2F4F7] leading-relaxed mt-0.5 text-editorial-justify",
						children: isEn ? asset.summaryEn : asset.summaryId
					})] })]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pt-2 border-t border-[#E4E4E7] dark:border-[#20252D] flex items-center justify-between text-xs text-[#526071] dark:text-[#929BA9]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isAvailable ? tr("Status: Feed Live Aktif", "Status: Live Feed Active") : tr("Status: Feed Tidak Tersedia", "Status: Feed Unavailable") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "font-mono-numbers tabular-nums",
						children: formatTimestampWib(asset.updatedAt, isEn ? "en" : "id")
					})]
				})
			]
		})
	});
};
var ArgumentDetailSheet = ({ selected, matrix, snapshot, pillarLabel, onClose }) => {
	const { isEn, tr } = useLanguage();
	useEscapeClose(Boolean(selected), onClose);
	if (!selected) return null;
	const { side, item } = selected;
	const isBuy = side === "BUY";
	const recapText = item.pillar === "INFLATION" ? isEn ? matrix.fomcPillarRecap?.inflationPillarSummaryEn : matrix.fomcPillarRecap?.inflationPillarSummaryId : item.pillar === "LABOR" ? isEn ? matrix.fomcPillarRecap?.laborPillarSummaryEn : matrix.fomcPillarRecap?.laborPillarSummaryId : item.pillar === "GROWTH" ? isEn ? matrix.fomcPillarRecap?.growthPillarSummaryEn : matrix.fomcPillarRecap?.growthPillarSummaryId : void 0;
	const relatedEvents = snapshot.calendarEvents.filter((ev) => ev.pillar === item.pillar).slice(0, 4);
	const relatedNews = item.pillar === "GEOPOLITICS" || item.pillar === "POLICY" ? snapshot.breakingNews.slice(0, 3) : [];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		role: "dialog",
		"aria-modal": "true",
		"aria-label": item.tag,
		"data-testid": "argument-detail-panel",
		onClick: onClose,
		className: "fixed inset-0 z-50 bg-black/60 dark:bg-black/75 flex items-end sm:items-center justify-center sm:p-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			onClick: (e) => e.stopPropagation(),
			className: "w-full sm:max-w-lg rounded-t-[20px] sm:rounded-2xl bg-white dark:bg-[#101318] border-t sm:border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_20px_50px_-12px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)] max-h-[85vh] overflow-y-auto px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:p-6 space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-10 h-1 rounded-full bg-[#E4E4E7] dark:bg-[#20252D] mx-auto sm:hidden" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start justify-between gap-4 pb-3 border-b border-[#E4E4E7] dark:border-[#20252D]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0 space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 text-xs font-semibold",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: `inline-flex items-center gap-1 ${isBuy ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
									children: [isBuy ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingUp, { className: "w-3.5 h-3.5 stroke-[2]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TrendingDown, { className: "w-3.5 h-3.5 stroke-[2]" }), isBuy ? tr("BULLISH · BUY XAU/USD", "BULLISH · BUY XAU/USD") : tr("BEARISH · SELL XAU/USD", "BEARISH · SELL XAU/USD")]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[#526071] dark:text-[#929BA9]",
									"aria-hidden": "true",
									children: "·"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[#526071] dark:text-[#929BA9]",
									children: pillarLabel(item.pillar)
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F2F4F7]",
							children: item.tag
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						"aria-label": tr("Tutup Detail Argumen", "Close Argument Detail"),
						className: "min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-full text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4 stroke-[2]" })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-1.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526071] dark:text-[#929BA9] block",
						children: tr("Penjelasan Fundamental", "Fundamental Explanation")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm text-[#0F172A] dark:text-[#F2F4F7] leading-relaxed text-editorial-justify",
						children: isEn ? item.textEn : item.textId
					})]
				}),
				recapText && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pt-3 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-1",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0F172A] dark:text-[#F2F4F7] block",
						children: tr("Konteks Pilar Terkait", "Related Pillar Context")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs sm:text-[13px] text-[#526071] dark:text-[#929BA9] leading-relaxed text-editorial-justify",
						children: recapText
					})]
				}),
				relatedEvents.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pt-3 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526071] dark:text-[#929BA9] block",
						children: tr("Indikator Pendukung pada Pilar Ini", "Supporting Calendar Indicators")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D]",
						children: relatedEvents.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-2 flex items-center justify-between gap-3 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7] truncate",
									children: ev.title
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-[#526071] dark:text-[#929BA9] font-mono-numbers tabular-nums",
									children: formatTimestampWib(ev.date, isEn ? "en" : "id")
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-right font-mono-numbers tabular-nums shrink-0 text-[11px] text-[#0F172A] dark:text-[#F2F4F7]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Prev ", ev.previous || "-"] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mx-1 text-[#526071] dark:text-[#929BA9]",
										children: "·"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Fcst ", ev.forecast || "-"] }),
									ev.actual && ev.actual.trim() !== "-" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "mx-1 text-[#526071] dark:text-[#929BA9]",
										children: "·"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: ev.eventBiasForGold === "SELL" ? "font-bold text-[#059669] dark:text-[#00A878]" : ev.eventBiasForGold === "BUY" ? "font-bold text-[#E11D48] dark:text-[#E05260]" : "font-bold text-[#0F172A] dark:text-[#F2F4F7]",
										children: ["Act ", ev.actual]
									})] })
								]
							})]
						}, ev.id))
					})]
				}),
				relatedNews.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pt-3 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526071] dark:text-[#929BA9] block",
						children: tr("Headline Pendukung Terkini", "Related Supporting Headlines")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D]",
						children: relatedNews.map((hl) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-2 space-y-0.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-[11px] text-[#526071] dark:text-[#929BA9]",
								children: [
									hl.source,
									" · ",
									hl.sentimentForGold
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
								children: hl.title
							})]
						}, hl.id))
					})]
				})
			]
		})
	});
};
var TargetReleaseSheet = ({ isOpen, onClose, explorerEventGroups, activeGroupId, searchQuery, onSearchChange, eventWindowFilter, onWindowFilterChange, onSelectGroup }) => {
	const { isEn, tr } = useLanguage();
	useEscapeClose(isOpen, onClose);
	if (!isOpen) return null;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		role: "dialog",
		"aria-modal": "true",
		"aria-label": tr("Pilih Target Rilis 14 Hari", "Select 14-Day Target Release"),
		"data-testid": "macro-upcoming-event-explorer",
		onClick: onClose,
		className: "fixed inset-0 z-50 bg-black/60 dark:bg-black/75 flex items-end sm:items-center justify-center sm:p-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			onClick: (e) => e.stopPropagation(),
			className: "w-full sm:max-w-2xl rounded-t-[20px] sm:rounded-2xl bg-white dark:bg-[#101318] border-t sm:border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_20px_50px_-12px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)] max-h-[85vh] flex flex-col",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "px-5 pt-3 pb-3 border-b border-[#E4E4E7] dark:border-[#20252D] space-y-3 shrink-0",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-10 h-1 rounded-full bg-[#E4E4E7] dark:bg-[#20252D] mx-auto sm:hidden" }),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] font-semibold uppercase tracking-[0.08em] text-[#526071] dark:text-[#929BA9] block",
							children: tr("TARGET ANALISIS (14 HARI)", "ANALYSIS TARGET (14 DAYS)")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-sm sm:text-base font-bold text-[#0F172A] dark:text-[#F2F4F7]",
							children: tr("Pilih Jadwal Rilis USD", "Select USD Release Schedule")
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: onClose,
							"aria-label": tr("Tutup Pemilih Target", "Close Target Selector"),
							className: "min-h-[44px] min-w-[44px] -mr-2 flex items-center justify-center rounded-full text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4 stroke-[2]" })
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "flex flex-wrap items-center justify-between gap-2",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "inline-flex items-center p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D]",
							children: [
								{
									key: "ALL",
									labelId: "Semua",
									labelEn: "All"
								},
								{
									key: "UPCOMING",
									labelId: "Mendatang",
									labelEn: "Upcoming"
								},
								{
									key: "RELEASED",
									labelId: "Sudah Rilis",
									labelEn: "Released"
								}
							].map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => onWindowFilterChange(opt.key),
								className: `min-h-[32px] px-3 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35 ${eventWindowFilter === opt.key ? "bg-white dark:bg-[#1B2029] text-[#0F172A] dark:text-[#F2F4F7] shadow-xs" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
								children: tr(opt.labelId, opt.labelEn)
							}, opt.key))
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-4 h-4 text-[#526071] dark:text-[#929BA9] absolute left-3 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
							type: "text",
							"data-testid": "macro-upcoming-search-input",
							value: searchQuery,
							onChange: (e) => onSearchChange(e.target.value),
							placeholder: tr("Cari rilis utama USD (PPI, CPI, NFP, ISM, JOLTS, ADP)...", "Search key USD release (PPI, CPI, NFP, ISM, JOLTS, ADP)..."),
							className: "w-full min-h-[40px] pl-9 pr-4 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] text-sm text-[#0F172A] dark:text-[#F2F4F7] placeholder-[#526071] dark:placeholder-[#929BA9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35 focus:border-[#0F172A] dark:focus:border-white"
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center gap-2 text-xs overflow-x-auto pb-0.5 no-scrollbar",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] text-[#526071] dark:text-[#929BA9] shrink-0",
							children: tr("Filter:", "Quick:")
						}), QUICK_SEARCH_FILTERS.map((tag, idx) => {
							const isSelected = tag === "ALL" && !searchQuery || searchQuery.toUpperCase() === tag;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_react.Fragment, { children: [idx > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[#D4D4D8] dark:text-[#2B313C]",
								"aria-hidden": "true",
								children: "·"
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => onSearchChange(tag === "ALL" ? "" : tag),
								className: `whitespace-nowrap shrink-0 cursor-pointer transition-colors ${isSelected ? "font-bold text-[#0F172A] dark:text-white underline underline-offset-4" : "font-medium text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
								children: tag === "ALL" ? tr("Semua", "All") : tag
							})] }, tag);
						})]
					})
				]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				"data-testid": "macro-upcoming-event-groups",
				className: "overflow-y-auto px-5 py-2 divide-y divide-[#E4E4E7] dark:divide-[#20252D] pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]",
				children: explorerEventGroups.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					"data-testid": "macro-empty-search-info-card",
					className: "py-10 text-center space-y-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-medium text-[#0F172A] dark:text-[#F2F4F7]",
						children: tr("Tidak ada jadwal Rilis Utama pada filter ini.", "No Key Releases match this filter.")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							onSearchChange("");
							onWindowFilterChange("ALL");
						},
						className: "min-h-[36px] px-4 py-1.5 rounded-full bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
						children: tr("Reset Filter", "Reset Filter")
					})]
				}) : explorerEventGroups.map((group) => {
					const isActive = group.groupId === activeGroupId;
					const isPast = !group.isUpcoming;
					const actualSummary = group.events.filter((e) => Boolean(e.actual && e.actual.trim())).map((e) => `${e.title}: Act ${e.actual} / Fcst ${e.forecast || "-"}`).join(" · ");
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						onClick: () => {
							onSelectGroup(group.groupId);
							onClose();
						},
						className: `w-full py-3.5 px-2.5 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35 ${isActive ? "bg-[#F4F4F5] dark:bg-[#0B0E13]" : "hover:bg-[#FAFAFA] dark:hover:bg-[#161A22]"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 flex-1 space-y-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center gap-1.5 text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Clock, { className: "w-3 h-3 shrink-0" }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatTimestampWib(group.releaseDateIso, isEn ? "en" : "id") }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											"aria-hidden": "true",
											children: "·"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											group.events.length,
											" ",
											tr("Data", "Items")
										] }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											"aria-hidden": "true",
											children: "·"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `font-semibold font-sans ${isPast ? "text-[#0F172A] dark:text-[#F2F4F7]" : "text-[#E11D48] dark:text-[#E05260]"}`,
											children: isPast ? tr("Sudah Rilis", "Released") : tr("Pre-News", "Pre-News")
										})
									]
								}),
								group.events.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: `grid grid-cols-1 gap-y-1 divide-y divide-[#E4E4E7]/70 dark:divide-[#20252D] pt-1 ${group.events.length === 2 ? "sm:grid-cols-2 sm:divide-y-0 sm:divide-x" : "sm:grid-cols-3 sm:divide-y-0 sm:divide-x"}`,
									children: group.events.map((ev, evIdx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[13px] font-semibold text-[#0F172A] dark:text-[#F2F4F7] leading-snug py-0.5 first:pt-0 last:pb-0 sm:py-0 sm:px-3 sm:first:pl-0 sm:last:pr-0",
										children: ev.title
									}, ev.id || `${ev.title}-${evIdx}`))
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
									children: group.combinedTitle
								}),
								actualSummary && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
									children: actualSummary
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "shrink-0",
							children: isActive ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1 text-xs font-bold text-[#0F172A] dark:text-white",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 stroke-[2.2]" }), tr("Aktif", "Active")]
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "inline-flex items-center text-xs font-medium text-[#526071] dark:text-[#929BA9]",
								children: tr("Pilih", "Select")
							})
						})]
					}, group.groupId);
				})
			})]
		})
	});
};
var PlaybookSheet = ({ isOpen, onClose }) => {
	const { tr } = useLanguage();
	useEscapeClose(isOpen, onClose);
	if (!isOpen) return null;
	const sections = [
		{
			badge: "01 · BIAS & ANTI-SWEEP",
			title: tr("Bias Dominan Bukan Perintah Instant Entry di Detik 00:00", "Dominant Bias Is Not a 00:00 Instant Entry Signal"),
			body: tr("Persentase BUY/SELL menunjukkan proyeksi arah sesi setelah volatilitas rilis mereda. Pada menit ke-0 hingga ke-3 pasca-rilis, algoritma likuiditas sering menyapu batas atas dan bawah (whipsaw) sebelum bergerak ke arah asli.", "The BUY/SELL percentage projects the session direction after initial release volatility settles. During minutes 0–3 post-release, liquidity algorithms frequently sweep both sides (whipsaw) before establishing the real trend.")
		},
		{
			badge: "02 · DUA HORIZON WAKTU",
			title: tr("Reaksi Awal (15–60 Menit) vs Arah Sesi Utama", "Initial Reaction (15–60 Min) vs Primary Session Trend"),
			body: tr("Reaksi awal membaca kejutan spontan angka rilis terhadap ekspektasi pasar, sedangkan Arah Sesi Utama menggabungkan struktur likuiditas AMD, posisi harga 6 jam terakhir (Priced-In 6H), dan keseimbangan 3 pilar FOMC.", "Initial Reaction captures the knee-jerk surprise against market consensus, while Primary Session Trend integrates AMD liquidity structure, 6-hour pre-release positioning (Priced-In 6H), and the 3-pillar FOMC balance.")
		},
		{
			badge: "03 · SKENARIO & ANGKA ACTUAL",
			title: tr("Cara Membaca Matriks Skenario & Warna Kalender", "Reading the Scenario Matrix & Calendar Colors"),
			body: tr("Gunakan Matriks Skenario (Bullish / Base / Bearish Gold) untuk mengetahui syarat angka Actual yang membatalkan atau memperkuat bias. Pada tabel kalender, angka Actual Hijau berarti menguatkan USD (tekanan jual XAU/USD), sedangkan Merah berarti melemahkan USD (dorongan beli XAU/USD).", "Use the Scenario Matrix (Bullish / Base / Bearish Gold) to see which Actual figures validate or invalidate the bias. In the calendar table, a Green Actual figure indicates USD strength (bearish pressure on XAU/USD), while Red indicates USD weakness (bullish support for XAU/USD).")
		},
		{
			badge: "04 · KONFIRMASI LINTAS ASET",
			title: tr("Validasi 4 Instrumen Intermarket & Aturan Pindah Haluan", "4-Asset Intermarket Validation & Dynamic Pivot Rules"),
			body: tr("Peluang BUY XAU/USD paling valid ketika DXY serta imbal hasil obligasi AS (US02Y & US10Y) melemah bersamaan. Jika angka Actual meleset ekstrem dari Forecast hingga memicu badge PINDAH HALUAN, ikuti arah skenario pasca-rilis yang baru.", "XAU/USD BUY setups are strongest when DXY and US Treasury yields (US02Y & US10Y) weaken together. If Actual figures deviate sharply from Forecast and trigger a PIVOT OVERRIDE badge, follow the updated post-release scenario.")
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
		role: "dialog",
		"aria-modal": "true",
		"aria-label": tr("Panduan Pre-News & 12 Hukum Makro", "Pre-News & 12 Macro Rules Playbook"),
		"data-testid": "macro-playbook-sheet",
		onClick: onClose,
		className: "fixed inset-0 z-50 bg-black/60 dark:bg-black/75 flex items-end sm:items-center justify-center sm:p-4",
		children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			onClick: (e) => e.stopPropagation(),
			className: "w-full sm:max-w-lg rounded-t-[20px] sm:rounded-2xl bg-white dark:bg-[#101318] border-t sm:border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_20px_50px_-12px_rgba(15,23,42,0.22)] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)] max-h-[85vh] overflow-y-auto px-5 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:p-6 space-y-4",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "w-10 h-1 rounded-full bg-[#E4E4E7] dark:bg-[#20252D] mx-auto sm:hidden" }),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-start justify-between gap-4 pb-3 border-b border-[#E4E4E7] dark:border-[#20252D]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "min-w-0",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] font-semibold uppercase tracking-[0.08em] text-[#526071] dark:text-[#929BA9] block",
							children: tr("PLAYBOOK EKSEKUSI MAKRO · XAU/USD", "MACRO EXECUTION PLAYBOOK · XAU/USD")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-base font-bold text-[#0F172A] dark:text-[#F2F4F7] mt-0.5",
							children: tr("Panduan Pre-News & 12 Hukum Makro", "Pre-News & 12 Macro Rules Playbook")
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						"aria-label": tr("Tutup Playbook", "Close Playbook"),
						className: "min-h-[44px] min-w-[44px] -mr-2 -mt-2 flex items-center justify-center rounded-full text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-4 h-4 stroke-[2]" })
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D]",
					children: sections.map((sec) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "py-3 first:pt-0 last:pb-0 space-y-1",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-bold uppercase tracking-[0.08em] font-mono-numbers text-[#526071] dark:text-[#929BA9] block",
								children: sec.badge
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h4", {
								className: "text-xs sm:text-sm font-bold text-[#0F172A] dark:text-[#F2F4F7]",
								children: sec.title
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-[#526071] dark:text-[#929BA9] leading-relaxed text-editorial-justify",
								children: sec.body
							})
						]
					}, sec.badge))
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pt-3 border-t border-[#E4E4E7] dark:border-[#20252D] flex items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] text-[#526071] dark:text-[#929BA9]",
						children: tr("Standar Risiko: Maksimal 0.5%–1.0% ekuitas saat rilis High-Impact.", "Risk Standard: Cap risk at 0.5%–1.0% equity during High-Impact releases.")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onClose,
						className: "min-h-[38px] px-5 py-2 rounded-full bg-[#0F172A] hover:bg-[#1E293B] dark:bg-white dark:hover:bg-[#E2E8F0] text-white dark:text-[#0F172A] text-xs font-semibold transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
						children: tr("Mengerti", "Got It")
					})]
				})
			]
		})
	});
};
// src/components/news/MacroDeepDivePanel.tsx
var MacroDeepDivePanel = ({ primaryEv, activeMatrix, dualHorizon, displayedPreNewsFlow, isPreReleaseUnrecorded, activeFrozenPreRelease, spikeTargetMap, hasConfluenceCandles, hasConfluenceLevels, amdPhase, amdGatekeeperStatus, amdIsManualOverride, amdHeadlineId, amdDetailId, amdNextSessionProjectionId, manualAmdOverride, sessionLabelForAmd, confluenceStatus, biasHistory, conciseExecutionPoints, conciseThesisPoints, pillarBadgeLabel }) => {
	const { isEn, tr } = useLanguage();
	const [activeSubTab, setActiveSubTab] = (0, import_react.useState)("EXECUTION");
	const tabs = [
		{
			id: "EXECUTION",
			label: tr("Rencana Eksekusi", "Execution Plan"),
			testId: "macro-tab-execution-plan"
		},
		{
			id: "THESIS",
			label: tr("Tesis & Leading", "Thesis & Leading"),
			testId: "macro-tab-thesis-pillars"
		},
		{
			id: "SPIKE_MAP",
			label: tr("Peta Likuiditas", "Spike Map"),
			testId: "macro-manipulation-map-toggle",
			meta: hasConfluenceLevels && spikeTargetMap.hasValidData ? spikeTargetMap.spikeTracking.overallState === "SWEPT" ? tr("Tersapu", "Swept") : spikeTargetMap.spikeTracking.overallState === "IN_ZONE" ? tr("Di POI", "In POI") : void 0 : void 0
		},
		{
			id: "HISTORY",
			label: tr("Riwayat Bias", "Bias History"),
			testId: "macro-bias-history-toggle",
			meta: biasHistory.length > 0 ? String(biasHistory.length) : void 0
		}
	];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": tr("Bedah Analisa Makro", "Macro Deep-Dive Analysis"),
		"data-testid": "macro-tactic-thesis-tab-card",
		className: "rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] overflow-hidden",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "px-4 sm:px-5 pt-3.5 border-b border-[#E4E4E7] dark:border-[#20252D] flex flex-wrap items-center justify-between gap-3",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
				"aria-label": tr("Sub-menu Bedah Analisa", "Deep-Dive Submenu"),
				className: "flex items-center gap-5 overflow-x-auto no-scrollbar",
				children: tabs.map((tab) => {
					const isSelected = activeSubTab === tab.id;
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						"data-testid": tab.testId,
						onClick: () => setActiveSubTab(tab.id),
						className: `pb-3 -mb-px border-b-2 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none ${isSelected ? "border-[#0F172A] dark:border-white text-[#0F172A] dark:text-[#F2F4F7]" : "border-transparent text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tab.label }), tab.meta && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
							children: ["· ", tab.meta]
						})]
					}, tab.id);
				})
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
				className: "pb-3 text-[11px] text-[#526071] dark:text-[#929BA9] whitespace-nowrap hidden sm:inline",
				children: activeMatrix.evaluationMode === "FOMC_MEETING" ? tr("Cakupan: 3 Pilar FOMC", "Scope: Full 3 FOMC Pillars") : pillarBadgeLabel(primaryEv.pillar)
			})]
		}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "p-4 sm:p-5",
			children: [
				activeSubTab === "EXECUTION" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D]",
					children: conciseExecutionPoints.slice(0, 3).map((pt, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "py-3.5 first:pt-0 last:pb-0 space-y-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-xs font-semibold flex items-center gap-1.5 text-[#526071] dark:text-[#929BA9]",
							children: [pt.tone === "warning" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-3.5 h-3.5 shrink-0 text-[#D97706] dark:text-[#F59E0B]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: pt.tone === "warning" ? "text-[#B45309] dark:text-[#F59E0B]" : "",
								children: pt.title
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs sm:text-[13px] text-[#0F172A] dark:text-[#F2F4F7] leading-relaxed",
							children: pt.body
						})]
					}, idx))
				}),
				activeSubTab === "THESIS" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D]",
						children: conciseThesisPoints.slice(0, 3).map((pt, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "py-3.5 first:pt-0 last:pb-0 space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold text-[#526071] dark:text-[#929BA9] block",
								children: pt.title
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs sm:text-[13px] text-[#0F172A] dark:text-[#F2F4F7] leading-relaxed",
								children: pt.body
							})]
						}, idx))
					}), displayedPreNewsFlow && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						"data-testid": "macro-prenews-flow-panel",
						className: "pt-4 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-3 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526071] dark:text-[#929BA9]",
								children: tr("Alur Pra-Rilis & Indikator Pendahulu", "Pre-Release Flow & Leading Chain")
							}), activeFrozenPreRelease && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1 text-[11px] font-mono-numbers text-[#526071] dark:text-[#929BA9]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3 h-3" }), formatLiveUpdateClockWib(activeFrozenPreRelease.capturedAtIso)]
							})]
						}), isPreReleaseUnrecorded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-[#526071] dark:text-[#929BA9] leading-relaxed",
							children: tr("Detail Alur Pra-Rilis tidak terekam karena aplikasi dibuka setelah waktu rilis lewat. Pilih news mendatang untuk pemantauan real-time.", "Pre-News Flow details were not captured because the app opened after release time. Select an upcoming release for real-time tracking.")
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 md:grid-cols-2 gap-4 pt-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7] block",
										children: [
											tr("Margin Konsensus", "Consensus Margin"),
											" · ",
											displayedPreNewsFlow.consensusTightness
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[#526071] dark:text-[#929BA9] leading-relaxed",
										children: isEn ? displayedPreNewsFlow.consensusNoteEn : displayedPreNewsFlow.consensusNoteId
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7] block",
										children: [
											tr("Rantai Indikator Pendahulu", "Leading Indicator Chain"),
											" ·",
											" ",
											displayedPreNewsFlow.leadingChain.direction
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[#526071] dark:text-[#929BA9] leading-relaxed",
										children: isEn ? displayedPreNewsFlow.leadingChain.summaryEn : displayedPreNewsFlow.leadingChain.summaryId
									})]
								}),
								displayedPreNewsFlow.marketSentiment && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7] block",
										children: [
											tr("Iklim Sentimen Pasar", "Market Sentiment Regime"),
											" ·",
											" ",
											isEn ? displayedPreNewsFlow.marketSentiment.labelEn : displayedPreNewsFlow.marketSentiment.labelId
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-[#526071] dark:text-[#929BA9] leading-relaxed",
										children: [displayedPreNewsFlow.riskRegime ? isEn ? displayedPreNewsFlow.riskRegime.regimeLabelEn : displayedPreNewsFlow.riskRegime.regimeLabelId : displayedPreNewsFlow.marketSentiment.regime, displayedPreNewsFlow.marketSentiment.stagflationDetected ? tr(" · Sinyal Stagflasi terdeteksi (Inflasi tinggi + Ekonomi melambat → Dukungan struktural Emas).", " · Stagflation regime detected (Hot inflation + Cooling growth → Structural Gold support).") : ""]
									})]
								}),
								Array.isArray(displayedPreNewsFlow.previousRevisions) && displayedPreNewsFlow.previousRevisions.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7] block",
										children: tr("Revisi Data Sebelumnya", "Prior Data Revisions")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
										className: "space-y-0.5 text-[#526071] dark:text-[#929BA9] font-mono-numbers tabular-nums",
										children: displayedPreNewsFlow.previousRevisions.slice(0, 3).map((rev, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
											"· ",
											rev.title,
											": ",
											rev.oldPrev,
											" → ",
											rev.newPrev
										] }, `${rev.title}-${idx}`))
									})]
								})
							]
						})]
					})]
				}),
				activeSubTab === "SPIKE_MAP" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					"data-testid": "macro-manipulation-map-box",
					className: "space-y-4",
					children: isPreReleaseUnrecorded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-[#526071] dark:text-[#929BA9] leading-relaxed",
						children: tr("Peta manipulasi sebelum rilis tidak terekam untuk event lampau ini. Pilih rilis mendatang untuk memantau zona sapuan BSL/SSL secara live.", "Pre-release manipulation map was not recorded for this past event. Select an upcoming release for live BSL/SSL sweep zones.")
					}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#E4E4E7] dark:border-[#20252D]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
								children: tr("Jembatan Likuiditas Cycle & Confluence", "Cycle & Confluence Liquidity Bridge")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								"data-testid": "macro-spike-map-subheader",
								className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
								children: [
									hasConfluenceCandles && amdPhase ? `${amdIsManualOverride ? "Manual · " : ""}${amdPhase} · ${amdGatekeeperStatus}` : manualAmdOverride !== "AUTO" ? `Manual · ${manualAmdOverride}` : tr("Menyinkronkan candle...", "Syncing candles..."),
									" ",
									"· TF 4H: ",
									spikeTargetMap.macro4hPdZone
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-1.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526071] dark:text-[#929BA9] block",
								children: tr("Deteksi Pra-Rilis & Pemicu Spike", "Pre-Release Detection & Spike Triggers")
							}), (dualHorizon.spikeTriggerReasonsId?.length ?? 0) > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
								className: "space-y-1 text-xs text-[#0F172A] dark:text-[#F2F4F7] leading-relaxed",
								children: (isEn ? dualHorizon.spikeTriggerReasonsEn : dualHorizon.spikeTriggerReasonsId)?.map((reason, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
									className: "flex items-start gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[#526071] dark:text-[#929BA9] shrink-0",
										children: "—"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: reason })]
								}, idx))
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-xs text-[#0F172A] dark:text-[#F2F4F7] leading-relaxed",
								children: isEn ? dualHorizon.movementSummaryEn : dualHorizon.movementSummaryId
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							"data-testid": "macro-manipulation-two-phases",
							className: "pt-3 border-t border-[#E4E4E7] dark:border-[#20252D] grid grid-cols-1 md:grid-cols-2 gap-4 text-xs leading-relaxed",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7] block",
										children: tr("Fase 1 (Menit 0–5 Rilis)", "Phase 1 (Min 0–5 Release)")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[#526071] dark:text-[#929BA9] font-mono-numbers tabular-nums",
										children: isEn ? dualHorizon.phase1Minute0to5En : dualHorizon.phase1Minute0to5Id
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7] block",
										children: tr("Fase 2 (Menit 15+ / Lanjutan)", "Phase 2 (Min 15+ / Continuation)")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[#526071] dark:text-[#929BA9] font-mono-numbers tabular-nums",
										children: isEn ? dualHorizon.phase2Minute15PlusEn : dualHorizon.phase2Minute15PlusId
									})]
								}),
								dualHorizon.movementType === "TWO_WAY_SWEEP_FIRST" && dualHorizon.sessionPrimaryBias !== "MIXED" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "md:col-span-2 text-xs font-medium text-[#B45309] dark:text-[#F59E0B]",
									children: tr(`Aturan Eksekusi: Potensi sapuan awal bukan sinyal entry lawan arah di detik ke-0 — tetap fokus cari ${dualHorizon.sessionPrimaryBias} searah Bias Utama.`, `Execution Rule: An initial sweep is not a 0-second counter-trend entry signal — stay focused strictly on ${dualHorizon.sessionPrimaryBias} with Main Bias.`)
								})
							]
						}),
						hasConfluenceLevels && spikeTargetMap.hasValidData && amdPhase ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							"data-testid": "macro-spike-levels-status-grid",
							className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#E4E4E7] dark:divide-[#20252D] border border-[#E4E4E7] dark:border-[#20252D] rounded-lg bg-[#FAFAFA] dark:bg-[#0B0E13] text-xs font-mono-numbers tabular-nums",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 space-y-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-1 text-[11px] font-sans text-[#526071] dark:text-[#929BA9]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"BSL (",
												getSessionLabelId(spikeTargetMap.bslSourceSession),
												")"
											] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold",
												children: spikeTargetMap.spikeTracking.bslState === "SWEPT" ? tr("Tersapu", "Swept") : spikeTargetMap.spikeTracking.bslState === "IN_ZONE" ? tr("Diuji", "Testing") : tr("Menunggu", "Pending")
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-sm font-bold text-[#0F172A] dark:text-[#F2F4F7]",
											children: ["$", spikeTargetMap.bslPrice.toFixed(2)]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] text-[#526071] dark:text-[#929BA9]",
											children: [
												"+$",
												spikeTargetMap.spikeTracking.bslDistanceUsd.toFixed(2),
												" ·",
												" ",
												spikeTargetMap.spikeTracking.bslCapRatioPct,
												"% ATR"
											]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 space-y-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-1 text-[11px] font-sans text-[#526071] dark:text-[#929BA9]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"SSL (",
												getSessionLabelId(spikeTargetMap.sslSourceSession),
												")"
											] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold",
												children: spikeTargetMap.spikeTracking.sslState === "SWEPT" ? tr("Tersapu", "Swept") : spikeTargetMap.spikeTracking.sslState === "IN_ZONE" ? tr("Diuji", "Testing") : tr("Menunggu", "Pending")
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-sm font-bold text-[#0F172A] dark:text-[#F2F4F7]",
											children: ["$", spikeTargetMap.sslPrice.toFixed(2)]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] text-[#526071] dark:text-[#929BA9]",
											children: [
												"-$",
												spikeTargetMap.spikeTracking.sslDistanceUsd.toFixed(2),
												" ·",
												" ",
												spikeTargetMap.spikeTracking.sslCapRatioPct,
												"% ATR"
											]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 space-y-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-1 text-[11px] font-sans text-[#526071] dark:text-[#929BA9]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("POI 1 (FVG/OTE)", "Layer 1 POI") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold",
												children: spikeTargetMap.spikeTracking.layer1State === "SWEPT" ? tr("Termitigasi", "Mitigated") : spikeTargetMap.spikeTracking.layer1State === "IN_ZONE" ? tr("Di Zona", "In Zone") : tr("Menunggu", "Pending")
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-sm font-bold text-[#0F172A] dark:text-[#F2F4F7]",
											children: [
												"$",
												spikeTargetMap.layer1FvgOte.low.toFixed(2),
												"–$",
												spikeTargetMap.layer1FvgOte.high.toFixed(2)
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] text-[#526071] dark:text-[#929BA9]",
											children: ["Δ $", spikeTargetMap.spikeTracking.layer1DistanceUsd.toFixed(2)]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 space-y-1",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-1 text-[11px] font-sans text-[#526071] dark:text-[#929BA9]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("POI 2 (Extreme OB)", "Layer 2 POI") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-semibold",
												children: spikeTargetMap.spikeTracking.layer2State === "SWEPT" ? tr("Termitigasi", "Mitigated") : spikeTargetMap.spikeTracking.layer2State === "IN_ZONE" ? tr("Di Zona", "In Zone") : tr("Cadangan", "Standby")
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-sm font-bold text-[#0F172A] dark:text-[#F2F4F7]",
											children: [
												"$",
												spikeTargetMap.layer2ExtremeOb.low.toFixed(2),
												"–$",
												spikeTargetMap.layer2ExtremeOb.high.toFixed(2)
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
											className: "text-[11px] text-[#526071] dark:text-[#929BA9]",
											children: ["Δ $", spikeTargetMap.spikeTracking.layer2DistanceUsd.toFixed(2)]
										})
									]
								})
							]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2 py-2 px-3 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] text-xs text-[#526071] dark:text-[#929BA9]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: confluenceStatus.isLoading || confluenceStatus.isRefreshing ? tr("Menarik level BSL/SSL & POI OB/OTE XAU/USD...", "Fetching XAU/USD BSL/SSL & OB/OTE levels...") : confluenceStatus.twelveDataError || tr("Level BSL/SSL belum tersedia karena data candle XAU/USD belum termuat.", "BSL/SSL levels unavailable until XAU/USD candles load.") }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: confluenceStatus.onRefresh,
									disabled: confluenceStatus.isRefreshing,
									className: "h-8 px-3 rounded-lg bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] transition-colors cursor-pointer disabled:opacity-50",
									children: tr("Sync Candle", "Sync Candles")
								}), !hasConfluenceCandles && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: confluenceStatus.onLoadSampleOrCache,
									className: "h-8 px-3 rounded-lg bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] text-xs font-medium text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] transition-colors cursor-pointer",
									children: tr("Muat Cache", "Load Cache")
								})]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-3 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-2 text-xs",
							children: [hasConfluenceCandles && amdHeadlineId ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "text-[#526071] dark:text-[#929BA9] leading-relaxed",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
										className: "text-[#0F172A] dark:text-[#F2F4F7] font-semibold",
										children: [sessionLabelForAmd ? `${sessionLabelForAmd} · ` : "", amdHeadlineId]
									}),
									" ",
									"— ",
									amdDetailId,
									" ",
									amdNextSessionProjectionId
								]
							}) : null, hasConfluenceLevels && spikeTargetMap.hasValidData && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								"data-testid": "macro-spike-integration-audit",
								className: "flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"Spot",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
											className: "text-[#0F172A] dark:text-[#F2F4F7]",
											children: ["$", spikeTargetMap.spotPrice.toFixed(2)]
										})
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"ATR(14) 1H",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
											className: "text-[#0F172A] dark:text-[#F2F4F7]",
											children: ["$", spikeTargetMap.atr14_1h.toFixed(2)]
										})
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"Cap 1.8x",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
											className: "text-[#0F172A] dark:text-[#F2F4F7]",
											children: ["±$", spikeTargetMap.maxSweepDistance.toFixed(2)]
										})
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"Priced-In 6H",
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
											className: "text-[#0F172A] dark:text-[#F2F4F7]",
											children: [
												dualHorizon.move6hUsd >= 0 ? "+" : "",
												"$",
												dualHorizon.move6hUsd.toFixed(2)
											]
										})
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										"Candle 4H(",
										spikeTargetMap.integrationAudit.candleCount4h,
										") · 1H(",
										spikeTargetMap.integrationAudit.candleCount1h,
										") · 15M(",
										spikeTargetMap.integrationAudit.candleCount15m,
										")"
									] })
								]
							})]
						})
					] })
				}),
				activeSubTab === "HISTORY" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					"data-testid": "macro-bias-history-panel",
					className: "space-y-3",
					children: biasHistory.length >= 2 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-2 text-xs text-[#526071] dark:text-[#929BA9]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Tren Pergeseran Probabilitas", "Probability Shift Trajectory") }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono-numbers tabular-nums",
								children: [
									biasHistory[0].dominantBias,
									" (",
									Math.max(biasHistory[0].buyProbability, biasHistory[0].sellProbability, biasHistory[0].mixedProbability),
									"%) →",
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
										className: "text-[#0F172A] dark:text-[#F2F4F7]",
										children: [
											biasHistory[biasHistory.length - 1].dominantBias,
											" (",
											Math.max(biasHistory[biasHistory.length - 1].buyProbability, biasHistory[biasHistory.length - 1].sellProbability, biasHistory[biasHistory.length - 1].mixedProbability),
											"%)"
										]
									})
								]
							})]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "w-full h-14",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
								viewBox: "0 0 320 56",
								preserveAspectRatio: "none",
								className: "w-full h-full overflow-visible",
								"aria-label": tr("Grafik riwayat pergeseran bias", "Bias shift history chart"),
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
									x1: "0",
									y1: "28",
									x2: "320",
									y2: "28",
									stroke: "currentColor",
									className: "text-[#E4E4E7] dark:text-[#20252D]",
									strokeWidth: "1",
									strokeDasharray: "3 3"
								}), [
									"buyProbability",
									"sellProbability",
									"mixedProbability"
								].map((key) => {
									const strokeClass = key === "buyProbability" ? "text-[#059669] dark:text-[#00A878]" : key === "sellProbability" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#526071] dark:text-[#929BA9]";
									const pts = biasHistory.map((pt, idx) => {
										const x = biasHistory.length === 1 ? 160 : idx / (biasHistory.length - 1) * 320;
										const y = 52 - Math.max(0, Math.min(100, pt[key])) / 100 * 48;
										return `${x.toFixed(1)},${y.toFixed(1)}`;
									}).join(" ");
									return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("polyline", {
										fill: "none",
										stroke: "currentColor",
										strokeWidth: "1.75",
										strokeLinejoin: "round",
										strokeLinecap: "round",
										className: strokeClass,
										points: pts
									}, key);
								})]
							})
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D] border-t border-[#E4E4E7] dark:border-[#20252D]",
							children: [...biasHistory].reverse().slice(0, 6).map((pt, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "py-2 flex items-center justify-between gap-3 text-xs font-mono-numbers tabular-nums",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 truncate text-[#526071] dark:text-[#929BA9]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatTimestampWib(pt.analyzedAt, isEn ? "en" : "id") }),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											"aria-hidden": "true",
											children: " · "
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-sans font-medium text-[#0F172A] dark:text-[#F2F4F7]",
											children: pt.isPostNews ? "Post-News" : "Pre-News"
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "shrink-0 flex items-center gap-2.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `font-bold ${pt.dominantBias === "BUY" ? "text-[#059669] dark:text-[#00A878]" : pt.dominantBias === "SELL" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#0F172A] dark:text-[#F2F4F7]"}`,
										children: pt.dominantBias
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[#526071] dark:text-[#929BA9]",
										children: [
											pt.buyProbability,
											"% / ",
											pt.mixedProbability,
											"% / ",
											pt.sellProbability,
											"%"
										]
									})]
								})]
							}, `${pt.analyzedAt}-${idx}`))
						})
					] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-[#526071] dark:text-[#929BA9] leading-relaxed",
						children: biasHistory.length === 1 ? tr("Titik histori bias pertama sudah tercatat. Grafik tren pergeseran probabilitas akan muncul otomatis setelah pembaruan snapshot berikutnya.", "First bias snapshot recorded. The probability shift trajectory will appear after the next refresh.") : tr("Belum ada riwayat pergeseran bias tersimpan untuk rilis ini.", "No bias shift history recorded yet for this release.")
					})
				})
			]
		})]
	});
};
// src/components/news/MacroPerformancePanel.tsx
var biasColorClass = (bias) => {
	if (bias === "BUY") return "text-[#059669] dark:text-[#00A878]";
	if (bias === "SELL") return "text-[#E11D48] dark:text-[#E05260]";
	return "text-[#526071] dark:text-[#929BA9]";
};
var MacroPerformancePanel = ({ summary, highImpactOnly, onHighImpactOnlyChange, selectableEventIds, activeClusterKey, onSelectEventGroup }) => {
	const { isEn, tr } = useLanguage();
	const [showAllRows, setShowAllRows] = (0, import_react.useState)(false);
	const [expandedClusterKey, setExpandedClusterKey] = (0, import_react.useState)(null);
	const visibleItems = showAllRows ? summary.items : summary.items.slice(0, 8);
	const accuracyPct = summary.accuracyPercent;
	const wrongPct = summary.directionalTotal > 0 && accuracyPct !== null ? Math.round((100 - accuracyPct) * 10) / 10 : null;
	const accuracyColorClass = accuracyPct === null ? "text-[#0F172A] dark:text-[#F2F4F7]" : accuracyPct >= 55 ? "text-[#059669] dark:text-[#00A878]" : accuracyPct < 45 ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#0F172A] dark:text-[#F2F4F7]";
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": tr("Kinerja Akurasi Trade News", "Trade News Accuracy Performance"),
		"data-testid": "macro-performance-scorecard-card",
		className: "rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] p-5 sm:p-6 space-y-5",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-0.5 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-[11px] font-semibold uppercase tracking-[0.08em] text-[#526071] dark:text-[#929BA9]",
						children: tr("KINERJA AKURASI PRA-RILIS VS ACTUAL", "PRE-RELEASE VS ACTUAL ACCURACY")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-[#526071] dark:text-[#929BA9]",
						children: tr("Perbandingan langsung bias Pra-Rilis terhadap hasil Actual pada data rilis sebelumnya.", "Direct comparison of Pre-Release bias against Actual outcomes across prior releases.")
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "inline-flex items-center p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] shrink-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"data-testid": "macro-perf-filter-all",
						onClick: () => onHighImpactOnlyChange(false),
						className: `h-7 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${!highImpactOnly ? "bg-white dark:bg-[#1B2029] text-[#0F172A] dark:text-[#F2F4F7] shadow-xs" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
						children: tr("Semua Tier", "All Tiers")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						"data-testid": "macro-perf-filter-high",
						onClick: () => onHighImpactOnlyChange(true),
						className: `h-7 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${highImpactOnly ? "bg-white dark:bg-[#1B2029] text-[#0F172A] dark:text-[#F2F4F7] shadow-xs" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
						children: tr("High Impact", "High Impact")
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "grid grid-cols-2 lg:grid-cols-4 gap-px bg-[#E4E4E7] dark:bg-[#20252D] border border-[#E4E4E7] dark:border-[#20252D] rounded-lg overflow-hidden",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-3.5 sm:p-4 bg-[#FAFAFA] dark:bg-[#0B0E13] flex flex-col justify-between gap-2 min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526071] dark:text-[#929BA9]",
								children: tr("Akurasi Arah (Win-Rate)", "Directional Win-Rate")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"data-testid": "macro-perf-winrate-value",
									className: `text-2xl sm:text-3xl font-bold font-mono-numbers tabular-nums tracking-tight block ${accuracyColorClass}`,
									children: accuracyPct !== null ? `${accuracyPct.toFixed(1)}%` : "—"
								}), summary.directionalTotal > 0 && accuracyPct !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "h-1.5 w-full rounded-full overflow-hidden flex bg-[#E4E4E7] dark:bg-[#161A22]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										style: { width: `${accuracyPct}%` },
										className: "bg-[#059669] dark:bg-[#00A878]"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										style: { width: `${Math.max(0, 100 - accuracyPct)}%` },
										className: "bg-[#E11D48] dark:bg-[#E05260]"
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
								children: [
									summary.directionalTotal,
									" ",
									tr("sesi terarah (BUY/SELL)", "directional calls")
								]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-3.5 sm:p-4 bg-[#FAFAFA] dark:bg-[#0B0E13] flex flex-col justify-between gap-2 min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526071] dark:text-[#929BA9]",
								children: tr("Keputusan Benar", "Correct Calls")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-baseline gap-2 font-mono-numbers tabular-nums",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"data-testid": "macro-perf-correct-count",
									className: "text-2xl sm:text-3xl font-bold text-[#059669] dark:text-[#00A878]",
									children: summary.correctCount
								}), accuracyPct !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs font-semibold text-[#526071] dark:text-[#929BA9]",
									children: [
										"(",
										accuracyPct.toFixed(1),
										"%)"
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] text-[#526071] dark:text-[#929BA9]",
								children: tr("Pra-Rilis searah hasil Actual", "Pre-Release matched Actual")
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-3.5 sm:p-4 bg-[#FAFAFA] dark:bg-[#0B0E13] flex flex-col justify-between gap-2 min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526071] dark:text-[#929BA9]",
								children: tr("Keputusan Salah", "Missed Calls")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-baseline gap-2 font-mono-numbers tabular-nums",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"data-testid": "macro-perf-wrong-count",
									className: "text-2xl sm:text-3xl font-bold text-[#E11D48] dark:text-[#E05260]",
									children: summary.wrongCount
								}), wrongPct !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs font-semibold text-[#526071] dark:text-[#929BA9]",
									children: [
										"(",
										wrongPct.toFixed(1),
										"%)"
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] text-[#526071] dark:text-[#929BA9]",
								children: tr("Kejutan Actual berbalik arah", "Actual surprise reversed")
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-3.5 sm:p-4 bg-[#FAFAFA] dark:bg-[#0B0E13] flex flex-col justify-between gap-2 min-w-0",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526071] dark:text-[#929BA9]",
								children: tr("Netral & Cakupan", "Neutral & Scope")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-baseline gap-2 font-mono-numbers tabular-nums",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-2xl sm:text-3xl font-bold text-[#0F172A] dark:text-[#F2F4F7]",
									children: summary.totalSessions
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-medium text-[#526071] dark:text-[#929BA9]",
									children: tr("sesi", "sessions")
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] truncate",
								children: [
									summary.neutralCount,
									" ",
									tr("netral", "neutral"),
									" · ",
									summary.capturedLockCount,
									" ",
									tr("terkunci", "locked")
								]
							})
						]
					})
				]
			}),
			summary.items.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "py-6 text-center border-t border-[#E4E4E7] dark:border-[#20252D]",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-[#526071] dark:text-[#929BA9]",
					children: tr("Belum ada riwayat rilis dengan angka Actual & Forecast/Previous yang lengkap untuk dievaluasi.", "No prior releases with verified Actual and Forecast/Previous baseline available yet.")
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "border-t border-[#E4E4E7] dark:border-[#20252D]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "hidden md:grid md:grid-cols-12 md:gap-x-3 py-2 px-1 border-b border-[#E4E4E7] dark:border-[#20252D] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526071] dark:text-[#929BA9]",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "md:col-span-2",
								children: tr("Waktu & Acuan", "Time & Source")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "md:col-span-5",
								children: tr("Rilis Berita & Data", "Release & Figures")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "md:col-span-2 text-right",
								children: tr("Pra-Rilis", "Pre-Release")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "md:col-span-2 text-right",
								children: tr("Actual", "Actual")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "md:col-span-1 text-right",
								children: tr("Hasil", "Result")
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						"data-testid": "macro-perf-comparison-list",
						className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D]",
						children: visibleItems.map((item) => {
							const isSelected = activeClusterKey === item.clusterKey;
							const isExpanded = expandedClusterKey === item.clusterKey;
							const canInspectTop = Boolean(selectableEventIds && selectableEventIds.has(item.primaryEventId));
							const outcomeLabel = item.outcome === "CORRECT" ? tr("Benar", "Hit") : item.outcome === "WRONG" ? tr("Salah", "Miss") : tr("Netral", "Neutral");
							const outcomeClass = item.outcome === "CORRECT" ? "text-[#059669] dark:text-[#00A878]" : item.outcome === "WRONG" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#526071] dark:text-[#929BA9]";
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: isSelected ? "bg-[#FAFAFA] dark:bg-[#0B0E13]" : void 0,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setExpandedClusterKey((prev) => prev === item.clusterKey ? null : item.clusterKey),
									className: "w-full text-left py-3 px-1.5 grid grid-cols-1 md:grid-cols-12 md:gap-x-3 gap-y-2 items-center hover:bg-[#FAFAFA] dark:hover:bg-[#161A22]/60 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "md:col-span-2 min-w-0 space-y-0.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] block",
												children: formatTimestampWib(item.releaseDateIso, isEn ? "en" : "id")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[11px] text-[#526071] dark:text-[#929BA9] block truncate",
												children: item.preSource === "CAPTURED_LOCK" ? tr("Terkunci Pra-Rilis", "Locked Pre-Release") : tr("Konsensus Fcst/Prev", "Fcst vs Prev")
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "md:col-span-5 min-w-0 space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
												children: item.titles.map((t, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_react.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: t }), idx < item.titles.length - 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													"aria-hidden": "true",
													className: "text-[#D4D4D8] dark:text-[#3A4250]",
													children: "|"
												})] }, `${t}-${idx}`))
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
												children: item.summaryMetrics.slice(0, 3).map((m, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "truncate max-w-full",
													children: [
														item.summaryMetrics.length > 1 ? `${m.title.split(" ")[0]}: ` : "",
														"Prev ",
														m.previous,
														" · Fcst ",
														m.forecast,
														" · Act",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
															className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
															children: m.actual
														})
													]
												}, `${m.title}-${idx}`))
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between gap-3 md:hidden pt-1 border-t border-[#E4E4E7]/60 dark:border-[#20252D]/60 text-xs font-mono-numbers tabular-nums",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-sans text-[#526071] dark:text-[#929BA9]",
													children: [tr("Pra:", "Pre:"), " "]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
													className: `font-bold ${biasColorClass(item.preBias)}`,
													children: [item.preBias, item.preProbability !== null ? ` ${item.preProbability}%` : ""]
												})] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-sans text-[#526071] dark:text-[#929BA9]",
													children: [tr("Act:", "Act:"), " "]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
													className: `font-bold ${biasColorClass(item.actualBias)}`,
													children: item.actualBias
												})] }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: `inline-flex items-center gap-1 font-sans font-bold ${outcomeClass}`,
													children: [
														item.outcome === "CORRECT" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "w-3.5 h-3.5 stroke-[2.2]" }),
														item.outcome === "WRONG" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: "w-3.5 h-3.5 stroke-[2.2]" }),
														outcomeLabel
													]
												})
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "hidden md:block md:col-span-2 text-right font-mono-numbers tabular-nums",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `text-xs font-bold ${biasColorClass(item.preBias)}`,
												children: item.preBias
											}), item.preProbability !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-[11px] text-[#526071] dark:text-[#929BA9] ml-1",
												children: [item.preProbability, "%"]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "hidden md:block md:col-span-2 text-right font-mono-numbers tabular-nums",
											children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `text-xs font-bold ${biasColorClass(item.actualBias)}`,
												children: item.actualBias
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "hidden md:flex md:col-span-1 items-center justify-end gap-1 text-xs font-bold",
											children: [
												item.outcome === "CORRECT" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: `w-3.5 h-3.5 stroke-[2.2] shrink-0 ${outcomeClass}` }),
												item.outcome === "WRONG" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(X, { className: `w-3.5 h-3.5 stroke-[2.2] shrink-0 ${outcomeClass}` }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: outcomeClass,
													children: outcomeLabel
												})
											]
										})
									]
								}), isExpanded && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "px-2 pb-3 pt-1 space-y-2 border-t border-dashed border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA]/70 dark:bg-[#0B0E13]/70",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "divide-y divide-[#E4E4E7]/70 dark:divide-[#20252D]",
										children: item.summaryMetrics.map((m, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono-numbers tabular-nums",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-sans font-medium text-[#0F172A] dark:text-[#F2F4F7]",
												children: [
													m.title,
													" ",
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: "text-[11px] text-[#526071] dark:text-[#929BA9]",
														children: [
															"(",
															m.impact,
															")"
														]
													})
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#526071] dark:text-[#929BA9]",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Prev ", m.previous] }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Fcst ", m.forecast] }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														"Act",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
															className: "text-[#0F172A] dark:text-[#F2F4F7]",
															children: m.actual
														})
													] }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														tr("Pra:", "Pre:"),
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
															className: biasColorClass(m.preBias),
															children: m.preBias
														})
													] }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														tr("Act:", "Act:"),
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
															className: biasColorClass(m.actualBias),
															children: m.actualBias
														})
													] })
												]
											})]
										}, `${m.title}-detail-${idx}`))
									}), canInspectTop && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex justify-end",
										children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => onSelectEventGroup(item.primaryEventId),
											className: "inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F172A] dark:text-[#F2F4F7] hover:underline cursor-pointer",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Buka di Evaluasi Post-News Atas", "Open in Post-News Inspector") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "w-3 h-3 stroke-[2]" })]
										})
									})]
								})]
							}, item.clusterKey);
						})
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#526071] dark:text-[#929BA9]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Win-rate dihitung dari rilis berarah tegas (BUY vs SELL); rilis Netral/Inline ditampilkan terpisah. Klik baris untuk rincian per indikator.", "Win-rate measures directional calls (BUY vs SELL); Neutral/Inline prints are tracked separately. Tap a row for indicator breakdown.") }), summary.items.length > 8 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						"data-testid": "macro-perf-toggle-all",
						onClick: () => setShowAllRows((prev) => !prev),
						className: "inline-flex items-center gap-1 text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] hover:underline whitespace-nowrap shrink-0 cursor-pointer",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showAllRows ? tr("Ringkas (8)", "Show Less (8)") : tr(`Lihat Semua (${summary.items.length})`, `Show All (${summary.items.length})`) }), showAllRows ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-3.5 h-3.5 stroke-[2]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-3.5 h-3.5 stroke-[2]" })]
					})]
				})]
			})
		]
	});
};
// src/components/news/MacroCalendarSection.tsx
var COMPACT_QUICK_KEYWORDS = [
	"ALL",
	"CPI",
	"PPI",
	"NFP",
	"FOMC",
	"PMI",
	"CLAIMS"
];
var InstitutionalEventRow = ({ ev, rowKey, isPrimaryItem, isActiveTarget, isPastItem, hasActualItem, isExpanded, showOfflineTag = false, onToggleExpand, onSelectTarget, pillarBadgeLabel }) => {
	const { isEn, tr } = useLanguage();
	const actualColorClass = !hasActualItem ? "text-[#0F172A] dark:text-[#F2F4F7]" : ev.eventBiasForGold === "BUY" ? "text-[#059669] dark:text-[#00A878]" : ev.eventBiasForGold === "SELL" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#0F172A] dark:text-[#F2F4F7]";
	const impactLabelColor = ev.eventBiasForGold === "BUY" ? "text-[#059669] dark:text-[#00A878]" : ev.eventBiasForGold === "SELL" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#526071] dark:text-[#929BA9]";
	const shortBiasLabel = !hasActualItem ? ev.eventBiasForGold === "BUY" ? tr("Pro BUY", "Pre BUY") : ev.eventBiasForGold === "SELL" ? tr("Pro SELL", "Pre SELL") : tr("Netral", "Neutral") : ev.eventBiasForGold === "BUY" ? tr("BUY XAU", "BUY XAU") : ev.eventBiasForGold === "SELL" ? tr("SELL XAU", "SELL XAU") : tr("Netral", "Neutral");
	const preNewsEval = hasActualItem && ev.forecastNum !== null && ev.previousNum !== null ? evaluateSingleEventForGold(ev.title, null, ev.forecastNum, ev.previousNum) : null;
	const isFlipped = Boolean(preNewsEval && preNewsEval.bias !== "MIXED" && ev.eventBiasForGold !== "MIXED" && preNewsEval.bias !== ev.eventBiasForGold);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "transition-colors hover:bg-[#FAFAFA] dark:hover:bg-[#131720]/70",
		children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
			type: "button",
			onClick: onToggleExpand,
			"aria-expanded": isExpanded,
			className: "w-full py-3 px-1 text-left grid grid-cols-1 lg:grid-cols-12 gap-y-2 lg:gap-x-4 items-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35 rounded-md",
			children: [
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "lg:col-span-3 min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] truncate",
						children: formatTimestampWib(ev.date, isEn ? "en" : "id")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-[11px] text-[#526071] dark:text-[#929BA9] truncate",
						children: [
							pillarBadgeLabel(ev.pillar),
							" · ",
							ev.impact,
							isActiveTarget ? ` · ${tr("Target Aktif", "Active Target")}` : "",
							showOfflineTag && (ev.isOfflineArchived || ev.actualSource === "OFFLINE_ARCHIVE") && hasActualItem ? ` · ${tr("Arsip", "Archived")}` : ""
						]
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "lg:col-span-4 min-w-0 flex items-center justify-between gap-2 lg:block",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-sm font-semibold text-[#0F172A] dark:text-[#F2F4F7] truncate",
						children: ev.title
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `lg:hidden text-xs font-semibold shrink-0 ${impactLabelColor}`,
						children: shortBiasLabel
					})]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "lg:col-span-3 grid grid-cols-3 gap-2 font-mono-numbers tabular-nums text-xs lg:text-right",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "lg:hidden text-[10px] font-sans text-[#526071] dark:text-[#929BA9] block",
							children: "Prev"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[#526071] dark:text-[#929BA9]",
							children: ev.previous || "—"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "lg:hidden text-[10px] font-sans text-[#526071] dark:text-[#929BA9] block",
							children: "Fcst"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-medium text-[#0F172A] dark:text-[#F2F4F7]",
							children: ev.forecast || "—"
						})] }),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "lg:hidden text-[10px] font-sans text-[#526071] dark:text-[#929BA9] block",
							children: "Actual"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							"data-testid": `calendar-actual-${ev.id}`,
							className: `font-bold ${actualColorClass}`,
							children: hasActualItem ? ev.actual : isPastItem ? tr("Sync", "Sync") : "—"
						})] })
					]
				}),
				/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hidden lg:flex lg:col-span-2 items-center justify-end gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: `text-xs font-semibold whitespace-nowrap ${impactLabelColor}`,
						children: shortBiasLabel
					}), isExpanded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-3.5 h-3.5 text-[#526071] dark:text-[#929BA9] shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-3.5 h-3.5 text-[#526071] dark:text-[#929BA9] shrink-0" })]
				})
			]
		}), isExpanded && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			className: "pb-3.5 px-2 pt-1 flex flex-col sm:flex-row sm:items-start justify-between gap-3 text-xs border-t border-dashed border-[#E4E4E7] dark:border-[#20252D]",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-1 min-w-0 flex-1",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2 text-[11px] text-[#526071] dark:text-[#929BA9]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: `font-semibold ${impactLabelColor}`,
							children: hasActualItem ? ev.eventBiasForGold === "SELL" ? tr("SELL XAU/USD · Menguatkan USD", "SELL XAU/USD · USD Positive") : ev.eventBiasForGold === "BUY" ? tr("BUY XAU/USD · Melemahkan USD", "BUY XAU/USD · USD Negative") : tr("Netral terhadap XAU/USD", "Neutral for XAU/USD") : ev.eventBiasForGold === "SELL" ? tr("Bias Data (Fcst vs Prev): Pro SELL XAU/USD", "Data Bias (Fcst vs Prev): Pre SELL XAU/USD") : ev.eventBiasForGold === "BUY" ? tr("Bias Data (Fcst vs Prev): Pro BUY XAU/USD", "Data Bias (Fcst vs Prev): Pre BUY XAU/USD") : tr("Bias Data (Fcst vs Prev): Netral", "Data Bias (Fcst vs Prev): Neutral")
						}),
						preNewsEval && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono-numbers tabular-nums",
							children: [
								"· Pre ",
								preNewsEval.bias,
								" → Post ",
								ev.eventBiasForGold
							]
						}),
						isFlipped && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
							children: ["· ", tr("Surprise Reversal", "Surprise Reversal")]
						}),
						ev.previousRevisedFrom && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "font-mono-numbers tabular-nums",
							children: ["· ", tr(`Rev. dari ${ev.previousRevisedFrom}`, `Rev. from ${ev.previousRevisedFrom}`)]
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-[#526071] dark:text-[#929BA9] leading-relaxed",
					children: isEn ? ev.biasReasonEn : ev.biasReasonId
				})]
			}), isPrimaryItem && !isActiveTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
				type: "button",
				onClick: onSelectTarget,
				className: "h-8 px-3.5 rounded-lg bg-[#0F172A] dark:bg-white text-white dark:text-[#050607] text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer",
				children: tr("Jadikan Target Analisis", "Set as Analysis Target")
			})]
		})]
	}, rowKey);
};
var PreNewsCalendarSection = ({ events, timelineClusters, clusterEvents, nowMs, calendarViewMode, onCalendarViewModeChange, showFullCalendar, onShowFullCalendarChange, searchQuery, onSearchQueryChange, expandedIds, onToggleExpand, onSelectEventGroup, onSwitchToPostNews, pillarBadgeLabel }) => {
	const { isEn, tr } = useLanguage();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": tr("Kalender Pra-News USD", "USD Pre-News Calendar"),
		"data-testid": "macro-calendar-section",
		className: "space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-0.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-xs font-bold uppercase tracking-[0.08em] text-[#0F172A] dark:text-[#F2F4F7]",
						children: tr("Kalender Rilis Mendatang (USD)", "Upcoming USD Release Calendar")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-[#526071] dark:text-[#929BA9] font-mono-numbers tabular-nums",
						children: [
							events.length,
							" ",
							tr("jadwal mendatang · klik baris untuk detail interpretasi", "upcoming events · tap any row for details")
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						"data-testid": "macro-calendar-view-switch",
						className: "inline-flex items-center p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onCalendarViewModeChange("LIST"),
							className: `h-7 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${calendarViewMode === "LIST" ? "bg-white dark:bg-[#1B2029] text-[#0F172A] dark:text-[#F2F4F7] shadow-xs" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
							children: tr("Tabel", "Table")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onCalendarViewModeChange("TIMELINE"),
							className: `h-7 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${calendarViewMode === "TIMELINE" ? "bg-white dark:bg-[#1B2029] text-[#0F172A] dark:text-[#F2F4F7] shadow-xs" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
							children: tr("Timeline", "Timeline")
						})]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "inline-flex items-center p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onShowFullCalendarChange(false),
							className: `h-7 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${!showFullCalendar ? "bg-white dark:bg-[#1B2029] text-[#0F172A] dark:text-[#F2F4F7] shadow-xs" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
							children: tr("Rilis Utama", "Key Releases")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onShowFullCalendarChange(true),
							className: `h-7 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${showFullCalendar ? "bg-white dark:bg-[#1B2029] text-[#0F172A] dark:text-[#F2F4F7] shadow-xs" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
							children: tr("Semua Tier", "All Tiers")
						})]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative flex-1 max-w-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-3.5 h-3.5 text-[#526071] dark:text-[#929BA9] absolute left-3 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: searchQuery,
						onChange: (e) => onSearchQueryChange(e.target.value),
						placeholder: tr("Cari jadwal (CPI, PPI, NFP, ISM, Claims, PMI)...", "Search releases (CPI, PPI, NFP, ISM, Claims, PMI)..."),
						className: "w-full h-9 pl-9 pr-3 rounded-lg bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] text-xs text-[#0F172A] dark:text-[#F2F4F7] placeholder-[#526071] dark:placeholder-[#929BA9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 text-xs overflow-x-auto no-scrollbar",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] text-[#526071] dark:text-[#929BA9] shrink-0",
						children: tr("Filter:", "Quick:")
					}), COMPACT_QUICK_KEYWORDS.map((kw, idx) => {
						const active = kw === "ALL" && !searchQuery || searchQuery.toUpperCase() === kw;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_react.Fragment, { children: [idx > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[#D4D4D8] dark:text-[#2B313C]",
							"aria-hidden": "true",
							children: "·"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onSearchQueryChange(kw === "ALL" ? "" : kw),
							className: `whitespace-nowrap shrink-0 cursor-pointer transition-colors ${active ? "font-bold text-[#0F172A] dark:text-white underline underline-offset-4" : "font-medium text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
							children: kw === "ALL" ? tr("Semua", "All") : kw
						})] }, kw);
					})]
				})]
			}),
			events.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "py-8 text-center space-y-2.5 border-t border-[#E4E4E7] dark:border-[#20252D]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-[#526071] dark:text-[#929BA9]",
					children: tr("Tidak ada jadwal Pra-News mendatang yang cocok dengan filter ini.", "No upcoming Pre-News events match this filter.")
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center justify-center gap-2",
					children: [(searchQuery || !showFullCalendar) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: () => {
							onSearchQueryChange("");
							onShowFullCalendarChange(true);
						},
						className: "h-8 px-3.5 rounded-lg bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] cursor-pointer",
						children: tr("Tampilkan Semua Jadwal", "Show All Upcoming")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
						type: "button",
						onClick: onSwitchToPostNews,
						className: "h-8 px-3.5 rounded-lg bg-[#0F172A] dark:bg-white text-white dark:text-[#050607] text-xs font-semibold hover:opacity-90 cursor-pointer",
						children: tr("Lihat Arsip Actual di Post-News →", "Open Post-News Archive →")
					})]
				})]
			}) : calendarViewMode === "TIMELINE" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				"data-testid": "macro-event-impact-timeline",
				className: "relative border-t border-[#E4E4E7] dark:border-[#20252D] pt-4 space-y-5",
				children: timelineClusters.map((grp, idx) => {
					const grpTimeMs = new Date(grp.releaseDateIso).getTime();
					const isPastGrp = Number.isFinite(grpTimeMs) && grpTimeMs <= nowMs;
					const isTargetGrp = grp.events.some((e) => clusterEvents.some((c) => c.id === e.id));
					const hasActualInGrp = isPastGrp && grp.events.some((e) => Boolean(e.actual && e.actual.trim() && e.actual.trim() !== "-"));
					const hasPrimaryInGrp = grp.events.some((e) => isPrimaryHighImpactEvent(e));
					const nodeColorClass = isTargetGrp ? "bg-[#0F172A] dark:bg-white" : hasActualInGrp ? "bg-[#526071] dark:bg-[#929BA9]" : "bg-[#D4D4D8] dark:bg-[#3A4250]";
					return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "relative pl-6",
						children: [
							idx < timelineClusters.length - 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								"aria-hidden": "true",
								className: "absolute left-[3.5px] top-3 bottom-[-22px] w-px bg-[#E4E4E7] dark:bg-[#20252D]"
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								"aria-hidden": "true",
								className: `absolute left-0 top-1.5 w-2 h-2 rounded-sm ${nodeColorClass}`
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-1.5 pb-3 border-b border-[#E4E4E7] dark:border-[#20252D]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 flex-1 space-y-1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center gap-1.5 text-xs text-[#526071] dark:text-[#929BA9] font-mono-numbers tabular-nums",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isEn ? grp.formattedScheduleEn : grp.formattedScheduleId }),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													"aria-hidden": "true",
													children: "·"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-sans font-medium text-[#0F172A] dark:text-[#F2F4F7]",
													children: hasActualInGrp ? tr("Post-News", "Post-News") : isPastGrp ? tr("Menunggu Actual", "Pending Actual") : tr("Pre-News", "Pre-News")
												}),
												isTargetGrp && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													"aria-hidden": "true",
													children: "·"
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-sans font-semibold text-[#0F172A] dark:text-white",
													children: tr("Target Aktif", "Active Target")
												})] })
											]
										}), grp.events.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-sm font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
											children: grp.events.map((ev, evIdx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "leading-snug",
												children: ev.title
											}, ev.id || `${ev.title}-${evIdx}`))
										}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-sm font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
											children: grp.combinedTitle
										})]
									}), hasPrimaryInGrp && !isTargetGrp && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => onSelectEventGroup(grp.primaryEvent.id),
										className: "h-8 px-3 rounded-lg bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] whitespace-nowrap shrink-0 cursor-pointer",
										children: tr("Analisis", "Analyze")
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "space-y-1",
									children: grp.events.map((ev) => {
										const evMs = new Date(ev.date).getTime();
										const hasAct = (isPastGrp || Number.isFinite(evMs) && evMs <= nowMs) && Boolean(ev.actual && ev.actual.trim() && ev.actual.trim() !== "-");
										const actColor = !hasAct ? "text-[#0F172A] dark:text-[#F2F4F7]" : ev.eventBiasForGold === "BUY" ? "text-[#059669] dark:text-[#00A878]" : ev.eventBiasForGold === "SELL" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#0F172A] dark:text-[#F2F4F7]";
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-2 text-xs font-mono-numbers tabular-nums",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-sans text-[#526071] dark:text-[#929BA9]",
												children: [
													ev.title,
													" · ",
													pillarBadgeLabel(ev.pillar)
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-2 text-[#0F172A] dark:text-[#F2F4F7]",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Prev ", ev.previous || "—"] }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["· Fcst ", ev.forecast || "—"] }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														"· Act",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: `font-bold ${actColor}`,
															children: hasAct ? ev.actual : tr("Menunggu", "Pending")
														})
													] })
												]
											})]
										}, ev.id);
									})
								})]
							})
						]
					}, grp.groupId);
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "border-t border-[#E4E4E7] dark:border-[#20252D]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hidden lg:grid lg:grid-cols-12 lg:gap-x-4 py-2 px-1 border-b border-[#E4E4E7] dark:border-[#20252D] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526071] dark:text-[#929BA9]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "lg:col-span-3",
							children: tr("Jadwal & Pilar", "Schedule & Pillar")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "lg:col-span-4",
							children: tr("Indikator Ekonomi", "Economic Indicator")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "lg:col-span-3 grid grid-cols-3 gap-2 text-right",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Prev" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Fcst" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Actual" })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "lg:col-span-2 text-right",
							children: tr("Bias Data (Fcst)", "Data Bias (Fcst)")
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D]",
					children: events.map((ev) => {
						const evTimeMs = new Date(ev.date).getTime();
						const isPastItem = Number.isFinite(evTimeMs) && evTimeMs <= nowMs;
						const hasActualItem = isPastItem && Boolean(ev.actual && ev.actual.trim() && ev.actual.trim() !== "-");
						return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InstitutionalEventRow, {
							rowKey: ev.id,
							ev,
							isPrimaryItem: isPrimaryHighImpactEvent(ev),
							isActiveTarget: clusterEvents.some((c) => c.id === ev.id),
							isPastItem,
							hasActualItem,
							isExpanded: Boolean(expandedIds[ev.id]),
							showOfflineTag: true,
							onToggleExpand: () => onToggleExpand(ev.id),
							onSelectTarget: () => onSelectEventGroup(ev.id),
							pillarBadgeLabel
						}, ev.id);
					})
				})]
			})
		]
	});
};
var PostNewsArchiveSection = ({ events, calendarEventsLive, clusterEvents, isOfflineMode, isSyncingArchive, archiveSyncFeedback, postNewsHighImpactOnly, onPostNewsHighImpactOnlyChange, postNewsSearch, onPostNewsSearchChange, expandedIds, onToggleExpand, onManualArchiveBackfill, onSelectEventGroup, pillarBadgeLabel }) => {
	const { tr } = useLanguage();
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
		"aria-label": tr("Arsip Actual News Offline", "Offline Released Actuals Archive"),
		"data-testid": "macro-post-news-actuals-archive",
		className: "space-y-4",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-3",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "space-y-0.5",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-xs font-bold uppercase tracking-[0.08em] text-[#0F172A] dark:text-[#F2F4F7]",
						children: tr("Arsip Data Actual (Lintas Bulan)", "Released Actuals Archive (Cross-Month)")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
						className: "text-xs text-[#526071] dark:text-[#929BA9] font-mono-numbers tabular-nums",
						children: [
							events.length,
							" ",
							tr("rilis tersimpan offline · klik baris untuk interpretasi", "releases stored offline · tap row for note")
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-wrap items-center gap-2",
					children: [!isOfflineMode && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
						type: "button",
						"data-testid": "macro-sync-archive-button",
						onClick: onManualArchiveBackfill,
						disabled: isSyncingArchive,
						className: "h-8 px-3 rounded-lg bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 ${isSyncingArchive ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isSyncingArchive ? tr("Sync...", "Syncing...") : tr("Sinkron 90H", "Sync 90D") })]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "inline-flex items-center p-0.5 rounded-lg bg-[#F4F4F5] dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onPostNewsHighImpactOnlyChange(false),
							className: `h-7 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${!postNewsHighImpactOnly ? "bg-white dark:bg-[#1B2029] text-[#0F172A] dark:text-[#F2F4F7] shadow-xs" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
							children: tr("Semua Tier", "All Tiers")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onPostNewsHighImpactOnlyChange(true),
							className: `h-7 px-3 rounded-md text-xs font-semibold transition-colors cursor-pointer ${postNewsHighImpactOnly ? "bg-white dark:bg-[#1B2029] text-[#0F172A] dark:text-[#F2F4F7] shadow-xs" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
							children: tr("Rilis Utama", "Key Only")
						})]
					})]
				})]
			}),
			archiveSyncFeedback && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs text-[#526071] dark:text-[#929BA9] px-3 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D]",
				children: archiveSyncFeedback
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-col sm:flex-row sm:items-center justify-between gap-2.5",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "relative flex-1 max-w-md",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-3.5 h-3.5 text-[#526071] dark:text-[#929BA9] absolute left-3 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
						type: "text",
						value: postNewsSearch,
						onChange: (e) => onPostNewsSearchChange(e.target.value),
						placeholder: tr("Cari arsip actual (CPI, PPI, NFP, ISM, Claims)...", "Search actual archive (CPI, PPI, NFP, ISM, Claims)..."),
						className: "w-full h-9 pl-9 pr-3 rounded-lg bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] text-xs text-[#0F172A] dark:text-[#F2F4F7] placeholder-[#526071] dark:placeholder-[#929BA9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35"
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 text-xs overflow-x-auto no-scrollbar",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[11px] text-[#526071] dark:text-[#929BA9] shrink-0",
						children: tr("Filter:", "Quick:")
					}), COMPACT_QUICK_KEYWORDS.map((kw, idx) => {
						const active = kw === "ALL" && !postNewsSearch || postNewsSearch.toUpperCase() === kw;
						return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_react.Fragment, { children: [idx > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[#D4D4D8] dark:text-[#2B313C]",
							"aria-hidden": "true",
							children: "·"
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => onPostNewsSearchChange(kw === "ALL" ? "" : kw),
							className: `whitespace-nowrap shrink-0 cursor-pointer transition-colors ${active ? "font-bold text-[#0F172A] dark:text-white underline underline-offset-4" : "font-medium text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
							children: kw === "ALL" ? tr("Semua", "All") : kw
						})] }, `post-${kw}`);
					})]
				})]
			}),
			events.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: "py-8 text-center border-t border-[#E4E4E7] dark:border-[#20252D]",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-sm text-[#526071] dark:text-[#929BA9]",
					children: tr("Belum ada arsip data actual offline yang cocok dengan filter ini.", "No offline actual releases match this filter yet.")
				})
			}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "border-t border-[#E4E4E7] dark:border-[#20252D]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "hidden lg:grid lg:grid-cols-12 lg:gap-x-4 py-2 px-1 border-b border-[#E4E4E7] dark:border-[#20252D] text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526071] dark:text-[#929BA9]",
					children: [
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "lg:col-span-3",
							children: tr("Waktu & Pilar", "Time & Pillar")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "lg:col-span-4",
							children: tr("Indikator Ekonomi", "Economic Indicator")
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "lg:col-span-3 grid grid-cols-3 gap-2 text-right",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Prev" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Fcst" }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "Actual" })
							]
						}),
						/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "lg:col-span-2 text-right",
							children: tr("Dampak XAU", "XAU Bias")
						})
					]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D]",
					children: events.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(InstitutionalEventRow, {
						rowKey: `post-ev-${ev.id}-${ev.date}`,
						ev,
						isPrimaryItem: isPrimaryHighImpactEvent(ev) && calendarEventsLive.some((c) => c.id === ev.id),
						isActiveTarget: clusterEvents.some((c) => c.id === ev.id),
						isPastItem: true,
						hasActualItem: true,
						isExpanded: Boolean(expandedIds[`post-${ev.id}`]),
						showOfflineTag: true,
						onToggleExpand: () => onToggleExpand(`post-${ev.id}`),
						onSelectTarget: () => onSelectEventGroup(ev.id),
						pillarBadgeLabel
					}, `post-ev-${ev.id}-${ev.date}`))
				})]
			})
		]
	});
};
// src/components/news/MacroNewsView.tsx
var AUTO_REFRESH_TTL_MINUTES = 45;
var INTERMARKET_LIVE_POLL_MS = 45e3;
var ADAPTIVE_RSS_CHECK_MS = 6e4;
var HIGH_CATALYST_AI_COOLDOWN_MS = 12e5;
var NEWS_SPEECH_ITEMS_PER_PAGE = 5;
var SPEECH_SCHEDULE_ITEMS_PER_PAGE = 5;
var MacroNewsView = ({ isActive = true }) => {
	const { language, isEn, tr } = useLanguage();
	const [activeNewsTab, setActiveNewsTab] = (0, import_react.useState)("PRE_NEWS");
	const [snapshot, setSnapshot] = (0, import_react.useState)(null);
	const [monthlyNewsArchive, setMonthlyNewsArchive] = (0, import_react.useState)(() => loadMonthlyNewsSpeechArchive());
	const [newsSpeechFilter, setNewsSpeechFilter] = (0, import_react.useState)("ALL");
	const [newsSpeechSearch, setNewsSpeechSearch] = (0, import_react.useState)("");
	const [newsSpeechPage, setNewsSpeechPage] = (0, import_react.useState)(1);
	const [speechSchedulePage, setSpeechSchedulePage] = (0, import_react.useState)(1);
	const newsSpeechSectionRef = (0, import_react.useRef)(null);
	const speechScheduleSectionRef = (0, import_react.useRef)(null);
	const [postNewsSearch, setPostNewsSearch] = (0, import_react.useState)("");
	const [postNewsHighImpactOnly, setPostNewsHighImpactOnly] = (0, import_react.useState)(false);
	const [perfHighImpactOnly, setPerfHighImpactOnly] = (0, import_react.useState)(false);
	const [archiveRevision, setArchiveRevision] = (0, import_react.useState)(0);
	const [isSyncingArchive, setIsSyncingArchive] = (0, import_react.useState)(false);
	const [archiveSyncFeedback, setArchiveSyncFeedback] = (0, import_react.useState)(null);
	const [isLoading, setIsLoading] = (0, import_react.useState)(true);
	const [isRefreshing, setIsRefreshing] = (0, import_react.useState)(false);
	const [refreshStepMessage, setRefreshStepMessage] = (0, import_react.useState)("");
	const [supabaseFeedback, setSupabaseFeedback] = (0, import_react.useState)(null);
	const [selectedEventId, setSelectedEventId] = (0, import_react.useState)(null);
	const [searchQuery, setSearchQuery] = (0, import_react.useState)("");
	const [eventWindowFilter, setEventWindowFilter] = (0, import_react.useState)("ALL");
	const [argumentTab, setArgumentTab] = (0, import_react.useState)("BOTH");
	const [showPlaybookGuide, setShowPlaybookGuide] = (0, import_react.useState)(false);
	const [showFullCalendar, setShowFullCalendar] = (0, import_react.useState)(false);
	const [showTargetSelector, setShowTargetSelector] = (0, import_react.useState)(false);
	const [showAntiSweepDetails, setShowAntiSweepDetails] = (0, import_react.useState)(false);
	const [biasHistory, setBiasHistory] = (0, import_react.useState)([]);
	const [calendarViewMode, setCalendarViewMode] = (0, import_react.useState)("LIST");
	const [expandedCalendarEventIds, setExpandedCalendarEventIds] = (0, import_react.useState)({});
	const [selectedIntermarketAsset, setSelectedIntermarketAsset] = (0, import_react.useState)(null);
	const [selectedArgument, setSelectedArgument] = (0, import_react.useState)(null);
	const [nowMs, setNowMs] = (0, import_react.useState)(() => Date.now());
	const [lastIntermarketSyncIso, setLastIntermarketSyncIso] = (0, import_react.useState)(null);
	const [liveRssFeedHealth, setLiveRssFeedHealth] = (0, import_react.useState)(null);
	const [manualAmdOverride, setManualAmdOverride] = (0, import_react.useState)(() => loadStoredManualAmdOverride());
	const [sessionConfig, setSessionConfig] = (0, import_react.useState)(() => loadStoredSessionHoursWib());
	const [isOfflineMode, setIsOfflineMode] = (0, import_react.useState)(() => isNewsCycleOfflineMode());
	const confluenceData = useCycleConfluenceData("SWING", isActive);
	(0, import_react.useEffect)(() => {
		const syncOffline = () => setIsOfflineMode(isNewsCycleOfflineMode());
		const syncCrossModuleArchive = () => {
			const latestFedWatch = loadLocalCachedCmeFedWatchSync();
			setSnapshot((prev) => {
				if (!prev) return prev;
				const hydratedEvents = hydrateEventsWithOfflineArchive(prev.calendarEvents);
				const eventsChanged = hydratedEvents.some((ev, idx) => ev.actual !== prev.calendarEvents[idx]?.actual);
				const prevFedMs = prev.cmeFedWatch?.updatedAt ? Date.parse(prev.cmeFedWatch.updatedAt) : 0;
				const nextFedMs = latestFedWatch?.updatedAt ? Date.parse(latestFedWatch.updatedAt) : 0;
				const fedWatchNewer = Boolean(latestFedWatch?.isAvailable && (!prev.cmeFedWatch?.isAvailable || Number.isFinite(nextFedMs) && nextFedMs > (Number.isFinite(prevFedMs) ? prevFedMs : 0)));
				if (!eventsChanged && !fedWatchNewer) return prev;
				return {
					...prev,
					calendarEvents: eventsChanged ? hydratedEvents : prev.calendarEvents,
					cmeFedWatch: fedWatchNewer && latestFedWatch ? latestFedWatch : prev.cmeFedWatch
				};
			});
		};
		const handleStorage = (e) => {
			if (e.key === "tradevault_news_cycle_offline_mode_v1") syncOffline();
			else if (e.key === "tradevault_cme_fedwatch_cache_v1") syncCrossModuleArchive();
		};
		window.addEventListener(NEWS_CYCLE_OFFLINE_MODE_CHANGE_EVENT, syncOffline);
		window.addEventListener(MACRO_LOCAL_SYNC_EVENT, syncCrossModuleArchive);
		window.addEventListener("storage", handleStorage);
		return () => {
			window.removeEventListener(NEWS_CYCLE_OFFLINE_MODE_CHANGE_EVENT, syncOffline);
			window.removeEventListener(MACRO_LOCAL_SYNC_EVENT, syncCrossModuleArchive);
			window.removeEventListener("storage", handleStorage);
		};
	}, []);
	const handleToggleOfflineMode = (0, import_react.useCallback)(() => {
		const next = !isOfflineMode;
		setNewsCycleOfflineMode(next);
		setIsOfflineMode(next);
	}, [isOfflineMode]);
	(0, import_react.useEffect)(() => {
		const syncOverride = () => {
			setManualAmdOverride(loadStoredManualAmdOverride());
		};
		const syncSessionConfig = () => {
			setSessionConfig(loadStoredSessionHoursWib());
		};
		const handleStorage = (e) => {
			if (e.key === "tradevault_manual_amd_override_v1") syncOverride();
			else if (e.key === "tradevault_cycle_session_wib_v1") syncSessionConfig();
		};
		window.addEventListener(MANUAL_AMD_OVERRIDE_CHANGE_EVENT, syncOverride);
		window.addEventListener(SESSION_HOURS_WIB_CHANGE_EVENT, syncSessionConfig);
		window.addEventListener("storage", handleStorage);
		return () => {
			window.removeEventListener(MANUAL_AMD_OVERRIDE_CHANGE_EVENT, syncOverride);
			window.removeEventListener(SESSION_HOURS_WIB_CHANGE_EVENT, syncSessionConfig);
			window.removeEventListener("storage", handleStorage);
		};
	}, []);
	const t5FinalFetchedEventIdRef = (0, import_react.useRef)(null);
	const isRefreshingRef = (0, import_react.useRef)(false);
	const isIntermarketPollingRef = (0, import_react.useRef)(false);
	const isRssPollingRef = (0, import_react.useRef)(false);
	const lastAutoRefreshMsRef = (0, import_react.useRef)(Date.now());
	const lastAiTriggerMsRef = (0, import_react.useRef)(Date.now());
	const seenHighCatalystTitlesRef = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	const postNewsAiTriggeredClustersRef = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	const postReleaseSyncAttemptsRef = (0, import_react.useRef)({});
	const syncLiveIntermarketPulse = (0, import_react.useCallback)(async () => {
		if (isNewsCycleOfflineMode() || isIntermarketPollingRef.current || isRefreshingRef.current) return;
		isIntermarketPollingRef.current = true;
		try {
			const liveBundle = await fetchLiveIntermarketPulseBundle();
			if (!liveBundle) return;
			setLastIntermarketSyncIso(liveBundle.fetchedAt);
			setSnapshot((prev) => {
				if (!prev) return prev;
				const pickAsset = (fresh, fallback) => fresh && fresh.isAvailable !== false && Number.isFinite(fresh.price) && fresh.price > 0 ? fresh : fallback;
				const nextDxy = pickAsset(liveBundle.dxy, prev.intermarketPulse.dxy) || prev.intermarketPulse.dxy;
				const nextUs02y = pickAsset(liveBundle.us02y, prev.intermarketPulse.us02y);
				const nextUsoil = pickAsset(liveBundle.usoil, prev.intermarketPulse.usoil) || prev.intermarketPulse.usoil;
				const nextUs10y = pickAsset(liveBundle.us10y, prev.intermarketPulse.us10y) || prev.intermarketPulse.us10y;
				const nextVix = liveBundle.vix && liveBundle.vix.isAvailable && liveBundle.vix.price > 0 ? liveBundle.vix : prev.intermarketPulse.vix;
				const nextGoldPos = liveBundle.goldPositioning && liveBundle.goldPositioning.isAvailable && liveBundle.goldPositioning.price > 0 ? liveBundle.goldPositioning : prev.intermarketPulse.goldPositioning;
				return {
					...prev,
					intermarketPulse: {
						...prev.intermarketPulse,
						dxy: nextDxy,
						us02y: nextUs02y,
						usoil: nextUsoil,
						us10y: nextUs10y,
						vix: nextVix,
						goldPositioning: nextGoldPos
					}
				};
			});
			setSelectedIntermarketAsset((prevSelected) => {
				if (!prevSelected) return null;
				if (prevSelected.symbol === "DXY" && liveBundle.dxy.isAvailable) return liveBundle.dxy;
				if (prevSelected.symbol === "US02Y" && liveBundle.us02y.isAvailable) return liveBundle.us02y;
				if (prevSelected.symbol === "US10Y" && liveBundle.us10y.isAvailable) return liveBundle.us10y;
				if (prevSelected.symbol === "USOIL" && liveBundle.usoil.isAvailable) return liveBundle.usoil;
				return prevSelected;
			});
		} catch {} finally {
			isIntermarketPollingRef.current = false;
		}
	}, []);
	const runLiveAnalysis = (0, import_react.useCallback)(async (_forceRefresh, existingSnap, targetEventId) => {
		if (isNewsCycleOfflineMode()) {
			setIsLoading(false);
			setIsRefreshing(false);
			return;
		}
		if (isRefreshingRef.current) return;
		isRefreshingRef.current = true;
		setIsRefreshing(true);
		setRefreshStepMessage(tr("Menganalisis Pasar...", "Analyzing Market..."));
		setSupabaseFeedback(null);
		try {
			lastAiTriggerMsRef.current = Date.now();
			const { snapshot: analyzedSnap, supabaseResult } = await executeClientSideMacroAnalysis(targetEventId || void 0, Boolean(_forceRefresh), existingSnap?.calendarEvents);
			let finalSnap = analyzedSnap;
			const priorSnap = existingSnap;
			if (priorSnap) {
				const isAssetValid = (a) => Boolean(a && a.isAvailable !== false && Number.isFinite(a.price) && a.price > 0);
				const needCalendarPreserve = analyzedSnap.calendarEvents.length === 0 && priorSnap.calendarEvents.length > 0;
				const needFedWatchPreserve = !analyzedSnap.cmeFedWatch?.isAvailable && Boolean(priorSnap.cmeFedWatch?.isAvailable);
				const needPulsePreserve = !isAssetValid(analyzedSnap.intermarketPulse?.dxy) && isAssetValid(priorSnap.intermarketPulse?.dxy) || !isAssetValid(analyzedSnap.intermarketPulse?.us02y) && isAssetValid(priorSnap.intermarketPulse?.us02y) || !isAssetValid(analyzedSnap.intermarketPulse?.us10y) && isAssetValid(priorSnap.intermarketPulse?.us10y) || !isAssetValid(analyzedSnap.intermarketPulse?.usoil) && isAssetValid(priorSnap.intermarketPulse?.usoil);
				const needNewsPreserve = analyzedSnap.breakingNews.length === 0 && priorSnap.breakingNews.length > 0;
				if (needCalendarPreserve || needFedWatchPreserve || needPulsePreserve || needNewsPreserve) {
					const mergedCalendar = needCalendarPreserve ? priorSnap.calendarEvents : analyzedSnap.calendarEvents;
					const mergedFedWatch = needFedWatchPreserve ? priorSnap.cmeFedWatch : analyzedSnap.cmeFedWatch;
					const mergedPulse = {
						dxy: isAssetValid(analyzedSnap.intermarketPulse?.dxy) ? analyzedSnap.intermarketPulse.dxy : priorSnap.intermarketPulse.dxy,
						us02y: isAssetValid(analyzedSnap.intermarketPulse?.us02y) ? analyzedSnap.intermarketPulse.us02y : priorSnap.intermarketPulse.us02y,
						us10y: isAssetValid(analyzedSnap.intermarketPulse?.us10y) ? analyzedSnap.intermarketPulse.us10y : priorSnap.intermarketPulse.us10y,
						usoil: isAssetValid(analyzedSnap.intermarketPulse?.usoil) ? analyzedSnap.intermarketPulse.usoil : priorSnap.intermarketPulse.usoil,
						vix: analyzedSnap.intermarketPulse?.vix?.isAvailable ? analyzedSnap.intermarketPulse.vix : priorSnap.intermarketPulse?.vix,
						goldPositioning: analyzedSnap.intermarketPulse?.goldPositioning?.isAvailable ? analyzedSnap.intermarketPulse.goldPositioning : priorSnap.intermarketPulse?.goldPositioning
					};
					const mergedNews = needNewsPreserve ? priorSnap.breakingNews : analyzedSnap.breakingNews;
					finalSnap = {
						...analyzeMacroEvent({
							calendarEvents: mergedCalendar,
							intermarketPulse: mergedPulse,
							breakingNews: mergedNews,
							cmeFedWatch: mergedFedWatch,
							selectedEventId: targetEventId || void 0,
							sourceMode: analyzedSnap.sourceMode,
							modelUsed: analyzedSnap.modelUsed,
							priorCalendarEvents: priorSnap.calendarEvents
						}),
						isCalendarLiveFeed: needCalendarPreserve ? priorSnap.isCalendarLiveFeed : analyzedSnap.isCalendarLiveFeed,
						analyzedAt: needCalendarPreserve ? priorSnap.analyzedAt : analyzedSnap.analyzedAt
					};
				}
			}
			setSnapshot(finalSnap);
			if (finalSnap.breakingNews && finalSnap.breakingNews.length > 0) setMonthlyNewsArchive(recordBreakingNewsToMonthlyArchive(finalSnap.breakingNews));
			pushMacroNewsShortNotification(finalSnap, language === "en");
			if (finalSnap.rssFeedHealth) setLiveRssFeedHealth(finalSnap.rssFeedHealth);
			lastAutoRefreshMsRef.current = Date.now();
			if (_forceRefresh && supabaseResult.remoteSaved) setSupabaseFeedback({
				type: "success",
				message: tr("Snapshot berhasil disimpan ke tabel Supabase public.macro_news_snapshots!", "Snapshot successfully stored into Supabase public.macro_news_snapshots table!")
			});
			else if (!isSupabaseConfigured()) setSupabaseFeedback({
				type: "warning",
				message: tr("Supabase belum terkonfigurasi. Data tersimpan di penyimpanan lokal aplikasi (Offline Cache).", "Supabase is not configured yet. Data stored in local app storage (Offline Cache).")
			});
			else if (supabaseResult.error) setSupabaseFeedback({
				type: "error",
				message: tr(`Gagal menyimpan ke tabel Supabase: ${supabaseResult.error}. Data tetap tersimpan di cache lokal.`, `Failed to insert into Supabase table: ${supabaseResult.error}. Data preserved in local cache.`)
			});
			if (finalSnap.impactLevel === "HIGH") await triggerHighImpactMacroNotification(finalSnap, language);
		} catch (err) {
			console.error("[MacroNewsView] Error during client analysis:", err);
			setSupabaseFeedback({
				type: "error",
				message: tr(`Terjadi kendala saat analisis: ${err?.message || "Error tidak diketahui"}.`, `An issue occurred during analysis: ${err?.message || "Unknown error"}.`)
			});
		} finally {
			isRefreshingRef.current = false;
			setIsRefreshing(false);
			setRefreshStepMessage("");
			setIsLoading(false);
		}
	}, [language, tr]);
	(0, import_react.useEffect)(() => {
		if (!isActive) return;
		setNowMs(Date.now());
		const interval = setInterval(() => {
			setNowMs(Date.now());
		}, 1e3);
		return () => clearInterval(interval);
	}, [isActive]);
	(0, import_react.useEffect)(() => {
		let mounted = true;
		(async () => {
			ensureHistoricalActualsArchiveSeeded();
			if (mounted) setArchiveRevision((v) => v + 1);
			if (isOfflineMode) {
				const localCached = await loadLatestCachedMacroSnapshot({ localOnly: true });
				if (!mounted) return;
				if (localCached) {
					setSnapshot({
						...localCached,
						calendarEvents: hydrateEventsWithOfflineArchive(localCached.calendarEvents)
					});
					if (localCached.breakingNews && localCached.breakingNews.length > 0) setMonthlyNewsArchive(recordBreakingNewsToMonthlyArchive(localCached.breakingNews));
				}
				setIsLoading(false);
				return;
			}
			setIsLoading(true);
			const cached = await loadLatestCachedMacroSnapshot();
			if (!mounted) return;
			syncHistoricalActualsArchive(false).then((res) => {
				if (!mounted) return;
				if (res.syncedLiveCount > 0) {
					setArchiveRevision((v) => v + 1);
					setSnapshot((prev) => prev ? {
						...prev,
						calendarEvents: hydrateEventsWithOfflineArchive(prev.calendarEvents)
					} : prev);
				}
			});
			if (cached) {
				const hydratedCachedCalendar = hydrateEventsWithOfflineArchive(cached.calendarEvents);
				setSnapshot({
					...cached,
					calendarEvents: hydratedCachedCalendar
				});
				if (cached.breakingNews && cached.breakingNews.length > 0) setMonthlyNewsArchive(recordBreakingNewsToMonthlyArchive(cached.breakingNews));
				pushMacroNewsShortNotification(cached, language === "en");
				setIsLoading(false);
				syncLiveIntermarketPulse();
				const checkNowMs = Date.now();
				const hasRecentMissingActualInCache = hydratedCachedCalendar.some((ev) => {
					if (!ev || ev.impact !== "High" && ev.impact !== "Medium") return false;
					if (!isPlaceholderMacroValue(ev.actual)) return false;
					if (ev.forecastNum === null && ev.previousNum === null) return false;
					const evMs = new Date(ev.date).getTime();
					return Number.isFinite(evMs) && evMs <= checkNowMs - 6e4 && checkNowMs - evMs <= 2592e5;
				});
				const initialLock = computePreNewsLockState(hydratedCachedCalendar, checkNowMs, selectedEventId);
				if (initialLock.isLockedT5M && initialLock.targetEvent) {
					if (!isSnapshotFresh(cached, 5)) {
						t5FinalFetchedEventIdRef.current = initialLock.targetEvent.id;
						await runLiveAnalysis(true, cached, initialLock.targetEvent.id);
					} else t5FinalFetchedEventIdRef.current = initialLock.targetEvent.id;
				} else if (!isSnapshotFresh(cached, AUTO_REFRESH_TTL_MINUTES) || hasRecentMissingActualInCache) await runLiveAnalysis(hasRecentMissingActualInCache, cached);
			} else await runLiveAnalysis(false, null);
		})();
		return () => {
			mounted = false;
		};
	}, [
		isOfflineMode,
		runLiveAnalysis,
		syncLiveIntermarketPulse
	]);
	(0, import_react.useEffect)(() => {
		if (!isActive || isOfflineMode || !confluenceData.isMarketOpen) return;
		syncLiveIntermarketPulse();
		const timer = setInterval(() => {
			syncLiveIntermarketPulse();
		}, INTERMARKET_LIVE_POLL_MS);
		return () => clearInterval(timer);
	}, [
		isActive,
		isOfflineMode,
		confluenceData.isMarketOpen,
		syncLiveIntermarketPulse
	]);
	(0, import_react.useEffect)(() => {
		if (isOfflineMode) return;
		let active = true;
		fetchClientBreakingHeadlinesWithHealth().then((res) => {
			if (!active) return;
			setLiveRssFeedHealth(res.rssFeedHealth);
			if (res.headlines.length > 0) setMonthlyNewsArchive(recordBreakingNewsToMonthlyArchive(res.headlines));
			setSnapshot((prev) => prev ? {
				...prev,
				rssFeedHealth: res.rssFeedHealth,
				breakingNews: res.headlines.length > 0 ? res.headlines : prev.breakingNews,
				topBreakingAlert: res.headlines[0] || prev.topBreakingAlert
			} : prev);
		}).catch(() => {});
		return () => {
			active = false;
		};
	}, [isOfflineMode]);
	const lockState = (0, import_react.useMemo)(() => {
		if (!snapshot) return computePreNewsLockState([], nowMs, selectedEventId);
		return computePreNewsLockState(snapshot.calendarEvents, nowMs, selectedEventId);
	}, [
		snapshot,
		nowMs,
		selectedEventId
	]);
	const isInAdaptiveFastWindow = (0, import_react.useMemo)(() => {
		if (!snapshot) return false;
		const THIRTY_MIN_MS = 18e5;
		const FIFTEEN_MIN_MS = 9e5;
		return snapshot.calendarEvents.some((ev) => {
			if (!isPrimaryHighImpactEvent(ev)) return false;
			const evMs = new Date(ev.date).getTime();
			if (!Number.isFinite(evMs)) return false;
			const diffMs = evMs - nowMs;
			return diffMs > 0 && diffMs <= THIRTY_MIN_MS || diffMs <= 0 && Math.abs(diffMs) <= FIFTEEN_MIN_MS;
		});
	}, [snapshot, nowMs]);
	(0, import_react.useEffect)(() => {
		if (!isActive || isOfflineMode || !snapshot) return;
		const timer = setInterval(async () => {
			if (isNewsCycleOfflineMode() || isRefreshingRef.current || isRssPollingRef.current) return;
			isRssPollingRef.current = true;
			try {
				const rssRes = await fetchClientBreakingHeadlinesWithHealth();
				setLiveRssFeedHealth(rssRes.rssFeedHealth);
				const nextHeadlines = rssRes.headlines || [];
				if (nextHeadlines.length > 0) {
					setMonthlyNewsArchive(recordBreakingNewsToMonthlyArchive(nextHeadlines));
					setSnapshot((prev) => prev ? {
						...prev,
						rssFeedHealth: rssRes.rssFeedHealth,
						breakingNews: nextHeadlines,
						topBreakingAlert: nextHeadlines[0] || prev.topBreakingAlert
					} : prev);
				} else setSnapshot((prev) => prev ? {
					...prev,
					rssFeedHealth: rssRes.rssFeedHealth
				} : prev);
				let hasNewHighCatalyst = false;
				for (const h of nextHeadlines.slice(0, 6)) {
					const normKey = h.title.toLowerCase().replace(/[^a-z0-9\s]/g, "").replace(/\s+/g, " ").trim().slice(0, 65);
					if (!normKey || seenHighCatalystTitlesRef.current.has(normKey)) continue;
					seenHighCatalystTitlesRef.current.add(normKey);
					const ctx = evaluateBreakingHeadlineContext(h.title, void 0, h.matchedKeywords || []);
					if (ctx.impact === "HIGH" && (ctx.channelType === "FED_SPEECH" || ctx.channelType === "GEOPOLITICS_SAFEN_HAVEN" || ctx.channelType === "OIL_INFLATION_CHANNEL")) hasNewHighCatalyst = true;
				}
				const elapsedSinceLastAi = Date.now() - lastAiTriggerMsRef.current;
				const elapsedSinceLastAnalysis = Date.now() - lastAutoRefreshMsRef.current;
				if (confluenceData.isMarketOpen && (hasNewHighCatalyst && elapsedSinceLastAi >= HIGH_CATALYST_AI_COOLDOWN_MS || elapsedSinceLastAnalysis >= AUTO_REFRESH_TTL_MINUTES * 6e4)) runLiveAnalysis(false, snapshot, selectedEventId);
			} catch {} finally {
				isRssPollingRef.current = false;
			}
		}, ADAPTIVE_RSS_CHECK_MS);
		return () => clearInterval(timer);
	}, [
		isActive,
		isOfflineMode,
		confluenceData.isMarketOpen,
		snapshot,
		selectedEventId,
		runLiveAnalysis
	]);
	(0, import_react.useEffect)(() => {
		if (isOfflineMode || !snapshot || !confluenceData.isMarketOpen) return;
		const targetEv = lockState.targetEvent;
		if (lockState.isLockedT5M && targetEv) {
			if (t5FinalFetchedEventIdRef.current !== targetEv.id) {
				t5FinalFetchedEventIdRef.current = targetEv.id;
				runLiveAnalysis(true, snapshot, targetEv.id);
			}
			return;
		}
		if (targetEv) {
			const targetMs = new Date(targetEv.date).getTime();
			const elapsedAfterRelease = Number.isFinite(targetMs) ? nowMs - targetMs : -1;
			const hasAct = !isPlaceholderMacroValue(targetEv.actual);
			const clusterKey = `${targetEv.title.trim().toLowerCase()}|${String(targetEv.date || "").slice(0, 13)}`;
			if (hasAct && elapsedAfterRelease >= 0 && elapsedAfterRelease <= 72e5 && !postNewsAiTriggeredClustersRef.current.has(clusterKey) && !isRefreshingRef.current) {
				postNewsAiTriggeredClustersRef.current.add(clusterKey);
				runLiveAnalysis(false, snapshot, targetEv.id);
				return;
			}
			if (!hasAct && elapsedAfterRelease >= 6e4 && elapsedAfterRelease <= 9e5 && !isRefreshingRef.current) {
				const tracker = postReleaseSyncAttemptsRef.current[clusterKey] || {
					count: 0,
					lastAttemptMs: 0
				};
				if (tracker.count < 3 && nowMs - tracker.lastAttemptMs >= 12e4) {
					postReleaseSyncAttemptsRef.current[clusterKey] = {
						count: tracker.count + 1,
						lastAttemptMs: nowMs
					};
					runLiveAnalysis(false, snapshot, targetEv.id);
					return;
				}
			}
		}
		if (!isRefreshingRef.current && Array.isArray(snapshot.calendarEvents)) {
			const recentMissingEv = snapshot.calendarEvents.find((ev) => {
				if (!ev || isFedSpeechEvent(ev.title)) return false;
				if (!(ev.impact === "High" || ev.impact === "Medium" || ev.impact === "Low" && isRelevantUsdMacroEvent(ev))) return false;
				if (!isPlaceholderMacroValue(ev.actual)) return false;
				if (ev.forecastNum === null && ev.previousNum === null) return false;
				const evMs = new Date(ev.date).getTime();
				if (!Number.isFinite(evMs)) return false;
				const elapsed = nowMs - evMs;
				return elapsed >= 6e4 && elapsed <= 9e5;
			});
			if (recentMissingEv) {
				const mKey = `${recentMissingEv.title.trim().toLowerCase()}|${String(recentMissingEv.date || "").slice(0, 13)}`;
				const tracker = postReleaseSyncAttemptsRef.current[mKey] || {
					count: 0,
					lastAttemptMs: 0
				};
				if (tracker.count < 3 && nowMs - tracker.lastAttemptMs >= 12e4) {
					postReleaseSyncAttemptsRef.current[mKey] = {
						count: tracker.count + 1,
						lastAttemptMs: nowMs
					};
					runLiveAnalysis(false, snapshot, selectedEventId);
					return;
				}
			}
		}
		if (!lockState.isLockedT5M && !isSnapshotFresh(snapshot, AUTO_REFRESH_TTL_MINUTES) && !isRefreshingRef.current && Date.now() - lastAutoRefreshMsRef.current >= AUTO_REFRESH_TTL_MINUTES * 6e4) runLiveAnalysis(false, snapshot, selectedEventId);
	}, [
		isOfflineMode,
		confluenceData.isMarketOpen,
		lockState.isLockedT5M,
		lockState.targetEvent,
		nowMs,
		snapshot,
		selectedEventId,
		runLiveAnalysis
	]);
	const allEventGroups = (0, import_react.useMemo)(() => {
		if (!snapshot) return [];
		return groupCalendarEventsBySlot(snapshot.calendarEvents, nowMs, true);
	}, [snapshot, nowMs]);
	const supportingContextEvents = (0, import_react.useMemo)(() => {
		if (!snapshot) return [];
		return getSupportingContextEvents(snapshot.calendarEvents, nowMs);
	}, [snapshot, nowMs]);
	const nearestUpcomingGroup = (0, import_react.useMemo)(() => {
		const upcoming = allEventGroups.filter((g) => g.isUpcoming);
		const active2h = allEventGroups.filter((g) => !g.isUpcoming && g.isRecentlyReleased).sort((a, b) => new Date(b.releaseDateIso).getTime() - new Date(a.releaseDateIso).getTime());
		const nextUpcomingMs = upcoming[0] ? new Date(upcoming[0].releaseDateIso).getTime() : Infinity;
		return (!(Number.isFinite(nextUpcomingMs) && nextUpcomingMs - nowMs <= 18e5) ? active2h[0] : void 0) || upcoming[0] || allEventGroups[0] || null;
	}, [allEventGroups, nowMs]);
	const explorerEventGroups = (0, import_react.useMemo)(() => {
		if (allEventGroups.length === 0) return [];
		const q = searchQuery.trim().toLowerCase();
		let base = allEventGroups;
		if (eventWindowFilter === "UPCOMING") base = allEventGroups.filter((g) => g.isUpcoming || g.isRecentlyReleased);
		else if (eventWindowFilter === "RELEASED") base = [...allEventGroups].filter((g) => !g.isUpcoming).sort((a, b) => new Date(b.releaseDateIso).getTime() - new Date(a.releaseDateIso).getTime());
		if (q && q !== "all") return base.filter((g) => g.searchKeywords.includes(q));
		return base;
	}, [
		allEventGroups,
		searchQuery,
		eventWindowFilter
	]);
	(0, import_react.useEffect)(() => {
		if (!snapshot || !nearestUpcomingGroup?.groupId) return;
		if (!selectedEventId) {
			setSelectedEventId(nearestUpcomingGroup.groupId);
			return;
		}
		if (!allEventGroups.find((g) => g.events.some((e) => e.id === selectedEventId))) setSelectedEventId(nearestUpcomingGroup.groupId);
	}, [
		snapshot,
		selectedEventId,
		nearestUpcomingGroup,
		allEventGroups
	]);
	const handleSelectEventGroup = (0, import_react.useCallback)((groupId) => {
		const targetEv = snapshot?.calendarEvents.find((e) => e.id === groupId);
		if (targetEv && !isPrimaryHighImpactEvent(targetEv)) return;
		setSelectedEventId(groupId);
		const nowCheck = Date.now();
		const targetMs = targetEv ? new Date(targetEv.date).getTime() : NaN;
		if (Number.isFinite(targetMs) && targetMs <= nowCheck && targetEv && !isPlaceholderMacroValue(targetEv.actual)) return;
		if ((snapshot ? computePreNewsLockState(snapshot.calendarEvents, nowCheck, groupId) : null)?.isLockedT5M && t5FinalFetchedEventIdRef.current === groupId) return;
		runLiveAnalysis(true, snapshot, groupId);
	}, [snapshot, runLiveAnalysis]);
	const activeMatrix = (0, import_react.useMemo)(() => {
		if (!snapshot) return null;
		const effectiveSelectedId = selectedEventId || nearestUpcomingGroup?.groupId;
		if (effectiveSelectedId && effectiveSelectedId === snapshot.scenarioMatrix.primaryEvent.id && isPrimaryHighImpactEvent(snapshot.scenarioMatrix.primaryEvent)) return snapshot.scenarioMatrix;
		return analyzeMacroEvent({
			calendarEvents: snapshot.calendarEvents,
			intermarketPulse: snapshot.intermarketPulse,
			breakingNews: snapshot.breakingNews.map((item) => {
				const ctx = evaluateBreakingHeadlineContext(item.title, item.descriptionSummary, item.matchedKeywords || []);
				if (ctx.sentimentForGold !== "NEUTRAL" || isForeignCentralBankPolicyHeadline(item.title)) return {
					...item,
					impact: ctx.impact,
					sentimentForGold: ctx.sentimentForGold,
					channelType: ctx.channelType,
					aiEvaluationId: ctx.aiEvaluationId,
					aiEvaluationEn: ctx.aiEvaluationEn
				};
				return item;
			}),
			cmeFedWatch: snapshot.cmeFedWatch || snapshot.scenarioMatrix?.cmeFedWatch,
			selectedEventId: effectiveSelectedId,
			sourceMode: snapshot.sourceMode,
			modelUsed: snapshot.modelUsed
		}).scenarioMatrix;
	}, [
		snapshot,
		selectedEventId,
		nearestUpcomingGroup
	]);
	(0, import_react.useEffect)(() => {
		let active = true;
		const targetTitle = activeMatrix?.primaryEvent?.title;
		loadMacroBiasHistory(targetTitle, 8).then((pts) => {
			if (active) setBiasHistory(pts);
		}).catch(() => {});
		return () => {
			active = false;
		};
	}, [snapshot?.analyzedAt, activeMatrix?.primaryEvent?.title]);
	const activeFedWatch = (0, import_react.useMemo)(() => {
		return activeMatrix?.cmeFedWatch || snapshot?.cmeFedWatch || createUnavailableFedWatchState();
	}, [activeMatrix, snapshot]);
	const contextualBreakingNews = (0, import_react.useMemo)(() => {
		return (snapshot?.breakingNews || []).map((item) => {
			const ctx = evaluateBreakingHeadlineContext(item.title, item.descriptionSummary, item.matchedKeywords || []);
			if (ctx.sentimentForGold !== "NEUTRAL" || isForeignCentralBankPolicyHeadline(item.title)) return {
				...item,
				impact: ctx.impact,
				sentimentForGold: ctx.sentimentForGold,
				channelType: ctx.channelType,
				aiEvaluationId: ctx.aiEvaluationId,
				aiEvaluationEn: ctx.aiEvaluationEn
			};
			return item;
		});
	}, [snapshot?.breakingNews]);
	const currentWibMonthKey = getWibMonthKey(nowMs);
	(0, import_react.useEffect)(() => {
		if (monthlyNewsArchive.monthKey !== currentWibMonthKey) setMonthlyNewsArchive(loadMonthlyNewsSpeechArchive(nowMs));
	}, [
		currentWibMonthKey,
		monthlyNewsArchive.monthKey,
		nowMs
	]);
	const threeSystemState = (0, import_react.useMemo)(() => {
		if (!snapshot) return null;
		const effectiveBreaking = mergeBreakingHeadlinesForPulse(contextualBreakingNews, monthlyNewsArchive.items || []).map((item) => {
			if (isForeignCentralBankPolicyHeadline(item.title)) {
				const ctx = evaluateBreakingHeadlineContext(item.title, item.descriptionSummary, item.matchedKeywords || []);
				return {
					...item,
					impact: ctx.impact,
					sentimentForGold: ctx.sentimentForGold,
					channelType: ctx.channelType,
					aiEvaluationId: ctx.aiEvaluationId,
					aiEvaluationEn: ctx.aiEvaluationEn
				};
			}
			return item;
		});
		return computeMacroThreeSystemState({
			snapshot: effectiveBreaking.length > 0 ? {
				...snapshot,
				breakingNews: effectiveBreaking,
				topBreakingAlert: effectiveBreaking[0] || snapshot.topBreakingAlert
			} : {
				...snapshot,
				breakingNews: contextualBreakingNews
			},
			selectedEventId: activeMatrix?.primaryEvent?.id || selectedEventId,
			nowMs
		});
	}, [
		snapshot,
		contextualBreakingNews,
		monthlyNewsArchive.items,
		activeMatrix?.primaryEvent?.id,
		selectedEventId,
		nowMs
	]);
	(0, import_react.useEffect)(() => {
		if (!snapshot || !threeSystemState || typeof localStorage === "undefined") return;
		const biasChanged = snapshot.dominantBias !== threeSystemState.effectiveFundamentalBias;
		const sourceChanged = snapshot.threeSystemState?.effectiveSourceSystem !== threeSystemState.effectiveSourceSystem;
		if (!biasChanged && !sourceChanged) return;
		try {
			const updated = {
				...snapshot,
				dominantBias: threeSystemState.effectiveFundamentalBias,
				threeSystemState
			};
			localStorage.setItem(MACRO_SNAPSHOT_LOCAL_STORAGE_KEY, JSON.stringify(updated));
			dispatchMacroLocalSyncEvent();
		} catch {}
	}, [snapshot, threeSystemState]);
	const confluenceBridge = (0, import_react.useMemo)(() => {
		const macroBias = threeSystemState?.effectiveFundamentalBias || activeMatrix?.dominantBias || snapshot?.dominantBias || "MIXED";
		return evaluateConfluenceMaster({
			viewMode: "FULL",
			tradingMode: "SWING",
			livePrice: confluenceData.livePrice,
			macroBias,
			rawMacroContext: confluenceData.rawMacroContext,
			candlesByTf: confluenceData.candlesByTf,
			sessionConfig,
			manualAmdOverride
		});
	}, [
		threeSystemState?.effectiveFundamentalBias,
		activeMatrix?.dominantBias,
		snapshot?.dominantBias,
		confluenceData.livePrice,
		confluenceData.rawMacroContext,
		confluenceData.candlesByTf,
		sessionConfig,
		manualAmdOverride
	]);
	const hasConfluenceCandles = (confluenceData.candlesByTf["15min"]?.length ?? 0) >= 10 || (confluenceData.candlesByTf["1h"]?.length ?? 0) >= 10 || (confluenceData.candlesByTf["4h"]?.length ?? 0) >= 10 || (confluenceData.candlesByTf["1day"]?.length ?? 0) >= 10;
	const amdState = confluenceBridge.amdState;
	const activeSmc = confluenceBridge.ltfAnalysis || confluenceBridge.mtfAnalysis || confluenceBridge.htfAnalysis;
	const hasConfluenceLevels = Boolean(hasConfluenceCandles && activeSmc && activeSmc.swingHigh > 0 && activeSmc.swingLow > 0 && amdState && amdState.nearestBslPrice > 0 && amdState.nearestSslPrice > 0);
	const isLiveCalendar = Boolean(snapshot?.isCalendarLiveFeed && Array.isArray(snapshot?.calendarEvents) && snapshot.calendarEvents.length > 0 && snapshot.calendarEvents.every((e) => e.isLiveFeed === true));
	const preNewsUpcomingEvents = (0, import_react.useMemo)(() => {
		if (!snapshot) return [];
		const upcomingOnly = (showFullCalendar ? snapshot.calendarEvents : snapshot.calendarEvents.filter((ev) => isPrimaryHighImpactEvent(ev))).filter((ev) => {
			const evMs = new Date(ev.date).getTime();
			if (!Number.isFinite(evMs)) return false;
			return evMs > nowMs - 3e5;
		});
		const q = searchQuery.trim().toLowerCase();
		if (!q || q === "all") return upcomingOnly;
		return upcomingOnly.filter((ev) => {
			return `${ev.title} ${ev.pillar} ${ev.impact} ${formatTimestampWib(ev.date, isEn ? "en" : "id")}`.toLowerCase().includes(q);
		});
	}, [
		snapshot,
		showFullCalendar,
		nowMs,
		searchQuery,
		isEn
	]);
	const preNewsTimelineClusters = (0, import_react.useMemo)(() => {
		if (preNewsUpcomingEvents.length === 0) return [];
		return groupCalendarEventsBySlot(preNewsUpcomingEvents, nowMs, !showFullCalendar);
	}, [
		preNewsUpcomingEvents,
		nowMs,
		showFullCalendar
	]);
	const postNewsActualEvents = (0, import_react.useMemo)(() => {
		const liveCal = snapshot?.calendarEvents || [];
		const allActuals = getAllOfflineActualCalendarEvents(liveCal, nowMs);
		const base = postNewsHighImpactOnly ? allActuals.filter((ev) => isPrimaryHighImpactEvent(ev)) : allActuals;
		const q = postNewsSearch.trim().toLowerCase();
		if (!q || q === "all") return base;
		return base.filter((ev) => {
			return `${ev.title} ${ev.pillar} ${ev.impact} ${formatTimestampWib(ev.date, isEn ? "en" : "id")}`.toLowerCase().includes(q);
		});
	}, [
		snapshot,
		nowMs,
		postNewsHighImpactOnly,
		postNewsSearch,
		isEn,
		archiveRevision
	]);
	const handleManualArchiveBackfill = (0, import_react.useCallback)(async () => {
		if (isOfflineMode || isSyncingArchive) return;
		setIsSyncingArchive(true);
		setArchiveSyncFeedback(null);
		try {
			const res = await syncHistoricalActualsArchive(true);
			setArchiveRevision((v) => v + 1);
			setSnapshot((prev) => prev ? {
				...prev,
				calendarEvents: hydrateEventsWithOfflineArchive(prev.calendarEvents)
			} : prev);
			setArchiveSyncFeedback(res.syncedLiveCount > 0 ? tr(`Sinkron selesai: ${res.totalRecords} data actual tersimpan permanen di memori offline APK (0 token Gemini).`, `Sync complete: ${res.totalRecords} actual releases stored permanently offline (0 Gemini tokens).`) : tr(`Arsip lokal aktif (${res.totalRecords} rilis tersimpan offline).`, `Local archive active (${res.totalRecords} releases stored offline).`));
		} catch {
			setArchiveSyncFeedback(tr("Gagal menarik pembaruan online; basis data offline lokal tetap aktif.", "Failed to fetch online updates; local offline archive remains active."));
		} finally {
			setIsSyncingArchive(false);
		}
	}, [
		isOfflineMode,
		isSyncingArchive,
		tr
	]);
	const savedPostNewsEvaluations = (0, import_react.useMemo)(() => {
		const rawMap = loadPostNewsArchive();
		return Object.values(rawMap).sort((a, b) => new Date(b.releaseDateIso).getTime() - new Date(a.releaseDateIso).getTime());
	}, [snapshot?.analyzedAt, nowMs]);
	const monthlyBreakingItems = (0, import_react.useMemo)(() => {
		return (monthlyNewsArchive.items.length > 0 ? monthlyNewsArchive.items : snapshot?.breakingNews || []).map((item) => {
			const ctx = evaluateBreakingHeadlineContext(item.title, item.descriptionSummary, item.matchedKeywords || []);
			if (ctx.sentimentForGold !== "NEUTRAL" || isForeignCentralBankPolicyHeadline(item.title)) return {
				...item,
				impact: ctx.impact,
				sentimentForGold: ctx.sentimentForGold,
				channelType: ctx.channelType,
				aiEvaluationId: ctx.aiEvaluationId,
				aiEvaluationEn: ctx.aiEvaluationEn
			};
			return item;
		});
	}, [monthlyNewsArchive.items, snapshot?.breakingNews]);
	const filteredMonthlyNewsItems = (0, import_react.useMemo)(() => {
		const q = newsSpeechSearch.trim().toLowerCase();
		return monthlyBreakingItems.filter((item) => {
			if (newsSpeechFilter === "SPEECH" && item.channelType !== "FED_SPEECH") return false;
			if (newsSpeechFilter === "HIGH" && item.impact !== "HIGH") return false;
			if (!q) return true;
			return `${item.title} ${item.source} ${item.channelType} ${item.aiEvaluationId}`.toLowerCase().includes(q);
		});
	}, [
		monthlyBreakingItems,
		newsSpeechFilter,
		newsSpeechSearch
	]);
	const speechCalendarEvents = (0, import_react.useMemo)(() => {
		return supportingContextEvents.filter((ev) => isFedSpeechEvent(ev.title));
	}, [supportingContextEvents]);
	const totalSpeechSchedulePages = Math.max(1, Math.ceil(speechCalendarEvents.length / SPEECH_SCHEDULE_ITEMS_PER_PAGE));
	const safeSpeechSchedulePage = Math.min(speechSchedulePage, totalSpeechSchedulePages);
	const paginatedSpeechCalendarEvents = (0, import_react.useMemo)(() => {
		const start = (safeSpeechSchedulePage - 1) * SPEECH_SCHEDULE_ITEMS_PER_PAGE;
		return speechCalendarEvents.slice(start, start + SPEECH_SCHEDULE_ITEMS_PER_PAGE);
	}, [speechCalendarEvents, safeSpeechSchedulePage]);
	const totalNewsSpeechPages = Math.max(1, Math.ceil(filteredMonthlyNewsItems.length / NEWS_SPEECH_ITEMS_PER_PAGE));
	const safeNewsSpeechPage = Math.min(newsSpeechPage, totalNewsSpeechPages);
	const paginatedMonthlyNewsItems = (0, import_react.useMemo)(() => {
		const start = (safeNewsSpeechPage - 1) * NEWS_SPEECH_ITEMS_PER_PAGE;
		return filteredMonthlyNewsItems.slice(start, start + NEWS_SPEECH_ITEMS_PER_PAGE);
	}, [filteredMonthlyNewsItems, safeNewsSpeechPage]);
	const scrollSectionTopIfNeeded = (0, import_react.useCallback)((el) => {
		if (!el) return;
		if (el.getBoundingClientRect().top < 72) el.scrollIntoView({
			behavior: "smooth",
			block: "start"
		});
	}, []);
	const monthlyMonthLabel = (0, import_react.useMemo)(() => {
		const [yr, mo] = monthlyNewsArchive.monthKey.split("-").map(Number);
		if (!yr || !mo) return monthlyNewsArchive.monthKey;
		return new Date(Date.UTC(yr, mo - 1, 1)).toLocaleDateString(isEn ? "en-US" : "id-ID", {
			month: "long",
			year: "numeric",
			timeZone: "UTC"
		});
	}, [monthlyNewsArchive.monthKey, isEn]);
	const pillarBadgeLabel = (pillar) => {
		switch (pillar) {
			case "INFLATION": return tr("Pilar Inflasi", "Inflation Pillar");
			case "LABOR": return tr("Pilar Tenaga Kerja", "Labor Market Pillar");
			case "GROWTH": return tr("Pilar Pertumbuhan", "Growth Pillar");
			case "GEOPOLITICS": return tr("Dual-Channel Oil", "Dual-Channel Oil");
			case "INTERMARKET": return tr("Intermarket Pulse", "Intermarket Pulse");
			default: return tr("Kebijakan FOMC", "FOMC Policy");
		}
	};
	const [frozenArchiveTick, setFrozenArchiveTick] = (0, import_react.useState)(0);
	const [remoteFrozenState, setRemoteFrozenState] = (0, import_react.useState)({
		eventKey: "",
		record: null,
		loading: false
	});
	const tradeNewsPerformance = (0, import_react.useMemo)(() => {
		const liveCal = snapshot?.calendarEvents || [];
		const allActuals = getAllOfflineActualCalendarEvents(liveCal, nowMs);
		return computeTradeNewsPerformanceScorecard({
			releasedEvents: allActuals,
			preLocks: loadPreNewsLockArchive(),
			frozenRecords: loadAllFrozenPreReleaseRecords(),
			highImpactOnly: perfHighImpactOnly,
			nowMs
		});
	}, [
		snapshot?.calendarEvents,
		snapshot?.analyzedAt,
		nowMs,
		perfHighImpactOnly,
		archiveRevision,
		frozenArchiveTick
	]);
	const selectablePostNewsEventIds = (0, import_react.useMemo)(() => {
		const set = /* @__PURE__ */ new Set();
		for (const ev of snapshot?.calendarEvents || []) if (isPrimaryHighImpactEvent(ev)) set.add(ev.id);
		return set;
	}, [snapshot?.calendarEvents]);
	const livePreReleaseBundle = (0, import_react.useMemo)(() => {
		if (!snapshot || !activeMatrix) return null;
		const primaryEv = activeMatrix.primaryEvent;
		const primaryTimeMs = new Date(primaryEv.date).getTime();
		const isReleased = Number.isFinite(primaryTimeMs) && primaryTimeMs <= nowMs;
		const eventKey = getPreReleaseFreezeEventKey(primaryEv);
		const goldPosData = activeMatrix.preNewsFlow?.goldPositioning || snapshot.intermarketPulse?.goldPositioning;
		const sessionLabelForAmd = amdState ? `${getSessionLabelId(amdState.currentSession)} (${formatSessionWindowWib(amdState.currentSession, sessionConfig)})` : void 0;
		const candles1h = confluenceData.candlesByTf["1h"] || [];
		let candleMove6hUsd = goldPosData?.change6hUsd;
		if (candles1h.length >= 7) {
			const latestClose = candles1h[candles1h.length - 1]?.close;
			const close6hAgo = candles1h[candles1h.length - 7]?.close;
			if (Number.isFinite(latestClose) && Number.isFinite(close6hAgo) && close6hAgo > 0) candleMove6hUsd = Number((latestClose - close6hAgo).toFixed(2));
		}
		const prelimDualHorizon = computeDualHorizonAnalysis({
			breakingNews: contextualBreakingNews,
			goldPositioning: goldPosData,
			dominantBias: activeMatrix.dominantBias,
			buyProbability: activeMatrix.buyProbability,
			sellProbability: activeMatrix.sellProbability,
			mixedProbability: activeMatrix.mixedProbability,
			cmeFedWatch: activeFedWatch,
			dxy: snapshot.intermarketPulse.dxy,
			us02y: snapshot.intermarketPulse.us02y,
			us10y: snapshot.intermarketPulse.us10y,
			primaryEvent: primaryEv,
			isSimultaneousRelease: activeMatrix.isSimultaneousRelease,
			simultaneousAlignment: activeMatrix.simultaneousAlignment,
			amdContext: {
				phase: hasConfluenceCandles ? amdState?.phase : void 0,
				gatekeeperStatus: hasConfluenceCandles ? amdState?.gatekeeperStatus : void 0,
				manualOverrideMode: manualAmdOverride,
				isManualOverride: manualAmdOverride !== "AUTO",
				currentSessionLabel: sessionLabelForAmd
			},
			calendarEvents: snapshot.calendarEvents,
			intradayContext: {
				change6hUsd: candleMove6hUsd,
				atr14_1h: goldPosData?.atr14_1h
			}
		});
		const spikeTargetMap = computeIntradaySpikeTargetMap({
			candlesByTf: confluenceData.candlesByTf,
			livePrice: confluenceData.livePrice,
			sessionConfig,
			initialCatalystBias: prelimDualHorizon.initialCatalystBias,
			sessionPrimaryBias: prelimDualHorizon.sessionPrimaryBias,
			amdState
		});
		return {
			primaryEv,
			primaryTimeMs,
			isReleased,
			eventKey,
			spikeTargetMap,
			liveDualHorizon: computeDualHorizonAnalysis({
				breakingNews: contextualBreakingNews,
				goldPositioning: goldPosData,
				dominantBias: activeMatrix.dominantBias,
				buyProbability: activeMatrix.buyProbability,
				sellProbability: activeMatrix.sellProbability,
				mixedProbability: activeMatrix.mixedProbability,
				cmeFedWatch: activeFedWatch,
				dxy: snapshot.intermarketPulse.dxy,
				us02y: snapshot.intermarketPulse.us02y,
				us10y: snapshot.intermarketPulse.us10y,
				primaryEvent: primaryEv,
				isSimultaneousRelease: activeMatrix.isSimultaneousRelease,
				simultaneousAlignment: activeMatrix.simultaneousAlignment,
				amdContext: {
					phase: hasConfluenceCandles ? amdState?.phase : void 0,
					gatekeeperStatus: hasConfluenceCandles ? amdState?.gatekeeperStatus : void 0,
					manualOverrideMode: manualAmdOverride,
					isManualOverride: manualAmdOverride !== "AUTO",
					currentSessionLabel: sessionLabelForAmd
				},
				calendarEvents: snapshot.calendarEvents,
				intradayContext: {
					change6hUsd: candleMove6hUsd,
					atr14_1h: spikeTargetMap.hasValidData ? spikeTargetMap.atr14_1h : goldPosData?.atr14_1h,
					bslPrice: spikeTargetMap.hasValidData ? spikeTargetMap.bslPrice : void 0,
					sslPrice: spikeTargetMap.hasValidData ? spikeTargetMap.sslPrice : void 0,
					poiLow: spikeTargetMap.hasValidData ? spikeTargetMap.layer1FvgOte.low : void 0,
					poiHigh: spikeTargetMap.hasValidData ? spikeTargetMap.layer1FvgOte.high : void 0,
					macro4hPdZone: spikeTargetMap.macro4hPdZone
				}
			})
		};
	}, [
		snapshot,
		activeMatrix,
		nowMs,
		amdState,
		sessionConfig,
		confluenceData.candlesByTf,
		confluenceData.livePrice,
		contextualBreakingNews,
		activeFedWatch,
		hasConfluenceCandles,
		manualAmdOverride
	]);
	const localFrozenPreRelease = (0, import_react.useMemo)(() => {
		if (!livePreReleaseBundle || !livePreReleaseBundle.isReleased) return null;
		return loadFrozenPreReleaseRecord(livePreReleaseBundle.primaryEv);
	}, [
		livePreReleaseBundle?.isReleased,
		livePreReleaseBundle?.eventKey,
		frozenArchiveTick
	]);
	(0, import_react.useEffect)(() => {
		if (!livePreReleaseBundle || livePreReleaseBundle.isReleased || !activeMatrix) return;
		const nowCheck = Date.now();
		if (!Number.isFinite(livePreReleaseBundle.primaryTimeMs) || nowCheck >= livePreReleaseBundle.primaryTimeMs) return;
		const { primaryEv, eventKey, liveDualHorizon, spikeTargetMap } = livePreReleaseBundle;
		if (!eventKey) return;
		const record = {
			eventKey,
			eventId: primaryEv.id,
			eventTitle: primaryEv.title,
			releaseDateIso: primaryEv.date,
			capturedAtIso: new Date(nowCheck).toISOString(),
			isFinalT5Lock: lockState.isLockedT5M,
			source: "LOCAL_PRE_RELEASE",
			dominantBias: activeMatrix.dominantBias,
			buyProbability: activeMatrix.buyProbability,
			sellProbability: activeMatrix.sellProbability,
			mixedProbability: activeMatrix.mixedProbability,
			dualHorizon: liveDualHorizon,
			preNewsFlow: activeMatrix.preNewsFlow,
			spikeLevels: hasConfluenceLevels && spikeTargetMap.hasValidData ? {
				hasValidData: true,
				bslPrice: spikeTargetMap.bslPrice,
				sslPrice: spikeTargetMap.sslPrice,
				poiLow: spikeTargetMap.layer1FvgOte.low,
				poiHigh: spikeTargetMap.layer1FvgOte.high,
				macro4hPdZone: spikeTargetMap.macro4hPdZone
			} : void 0
		};
		saveFrozenPreReleaseRecord(record, nowCheck);
	}, [
		livePreReleaseBundle,
		activeMatrix,
		lockState.isLockedT5M,
		hasConfluenceLevels
	]);
	(0, import_react.useEffect)(() => {
		if (!livePreReleaseBundle || !livePreReleaseBundle.isReleased) {
			if (remoteFrozenState.eventKey !== "" || remoteFrozenState.loading) setRemoteFrozenState({
				eventKey: "",
				record: null,
				loading: false
			});
			return;
		}
		const { primaryEv, eventKey } = livePreReleaseBundle;
		if (!eventKey) return;
		if (localFrozenPreRelease) {
			if (remoteFrozenState.loading || remoteFrozenState.eventKey !== eventKey) setRemoteFrozenState({
				eventKey,
				record: localFrozenPreRelease,
				loading: false
			});
			return;
		}
		if (remoteFrozenState.eventKey === eventKey && !remoteFrozenState.loading) return;
		let cancelled = false;
		setRemoteFrozenState({
			eventKey,
			record: null,
			loading: true
		});
		loadFrozenPreReleaseFromSupabase(primaryEv).then((recovered) => {
			if (cancelled) return;
			setRemoteFrozenState({
				eventKey,
				record: recovered,
				loading: false
			});
			if (recovered) setFrozenArchiveTick((t) => t + 1);
		}).catch(() => {
			if (cancelled) return;
			setRemoteFrozenState({
				eventKey,
				record: null,
				loading: false
			});
		});
		return () => {
			cancelled = true;
		};
	}, [
		livePreReleaseBundle?.isReleased,
		livePreReleaseBundle?.eventKey,
		livePreReleaseBundle?.primaryEv,
		localFrozenPreRelease,
		remoteFrozenState.eventKey,
		remoteFrozenState.loading
	]);
	if (isLoading && !snapshot) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "min-h-[60vh] flex flex-col items-center justify-center p-8 text-center font-sans",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-5 h-5 text-[#0F172A] dark:text-[#F2F4F7] animate-spin mb-4" }),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
				className: "text-sm sm:text-base font-semibold text-[#0F172A] dark:text-[#F2F4F7] tracking-tight",
				children: tr("Memuat Trade News...", "Loading Trade News...")
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
				className: "text-xs sm:text-sm text-[#526071] dark:text-[#929BA9] mt-1.5 max-w-sm leading-relaxed",
				children: tr("Menghubungkan ke kalender ekonomi USD, data intermarket, dan umpan berita makro.", "Connecting to USD economic calendar, intermarket data, and macro news feeds.")
			})
		]
	});
	if (!snapshot || !activeMatrix) {
		if (isOfflineMode) return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
			"data-testid": "macro-news-view",
			className: "space-y-5 pb-10 text-[#0F172A] dark:text-[#F2F4F7] font-sans",
			children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E4E4E7] dark:border-[#20252D]",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "min-w-0",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
						className: "text-xs font-bold uppercase tracking-[0.12em] text-[#0F172A] dark:text-[#F2F4F7] truncate",
						children: tr("TRADE NEWS · XAU/USD", "TRADE NEWS · XAU/USD")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] text-[#D97706] dark:text-[#F59E0B] font-medium mt-0.5",
						children: tr("Mode Offline Aktif · Hemat Kuota Gemini News (0 Token)", "Offline Mode Active · Zero Gemini News Quota Used")
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
					type: "button",
					onClick: handleToggleOfflineMode,
					className: "h-9 inline-flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-full bg-[#0F172A] dark:bg-white text-white dark:text-[#050607] hover:opacity-90 transition-opacity text-xs font-semibold cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "w-3.5 h-3.5 stroke-[2]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Aktifkan Online & Muat Data", "Go Online & Load Data") })]
				})]
			}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none p-5 space-y-2",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex items-center gap-2 text-sm font-semibold",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, { className: "w-4 h-4 text-[#D97706] dark:text-[#F59E0B]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Belum Ada Cache Lokal Trade News", "No Local Trade News Cache Yet") })]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
					className: "text-xs text-[#526071] dark:text-[#929BA9] leading-relaxed",
					children: tr("Mode Offline aktif untuk Trade News & Cycle agar kuota Gemini News tidak terpakai. Silakan aktifkan Mode Online sebentar untuk menyimpan snapshot berita terbaru ke perangkat, lalu nyalakan kembali Mode Offline kapan saja. Scan Kilat AI tetap aktif online.", "Offline Mode is active for Trade News & Cycle so Gemini News quota is not spent. Go Online briefly to cache the latest news snapshot locally, then re-enable Offline Mode anytime. Instant AI Scan remains online.")
				})]
			})]
		});
		return null;
	}
	const topBreaking = snapshot.topBreakingAlert || snapshot.breakingNews[0] || null;
	const us02yPulse = snapshot.intermarketPulse.us02y || {
		symbol: "US02Y",
		yahooTicker: "2YY=F",
		name: "US 2Y Treasury Yield",
		price: 0,
		previousClose: 0,
		change: 0,
		changePercent: 0,
		direction: "FLAT",
		goldCorrelationEffect: "NEUTRAL",
		summaryId: "Data US02Y belum tersedia",
		summaryEn: "US02Y data unavailable",
		updatedAt: snapshot.analyzedAt || (/* @__PURE__ */ new Date()).toISOString(),
		isAvailable: false
	};
	const intermarketList = [
		snapshot.intermarketPulse.dxy,
		us02yPulse,
		snapshot.intermarketPulse.us10y,
		snapshot.intermarketPulse.usoil
	];
	const primaryEv = activeMatrix.primaryEvent;
	const clusterEvents = [primaryEv, ...activeMatrix.simultaneousEvents || []];
	const simultaneousCount = clusterEvents.length;
	const activeClusterTitles = clusterEvents.map((e) => e.title).join(" & ");
	const isStrongOneWay = activeMatrix.isStrongOneWayBias ?? (activeMatrix.buyProbability >= 60 || activeMatrix.sellProbability >= 60);
	const t5TacticId = activeMatrix.t5ExecutionTacticId || (isStrongOneWay ? "BIAS 1 ARAH KUAT (FINAL T-5M) — Siapkan setup dan kalkulasi lot di area struktur M1/M5 sebelum detik rilis, gunakan SL ketat." : "POTENSI SPIKE 2 ARAH / WHIPSAW (FINAL T-5M) — Tahan entry sebelum rilis; biarkan likuiditas 1–2 menit pertama tersapu terlebih dahulu.");
	const t5TacticEn = activeMatrix.t5ExecutionTacticEn || (isStrongOneWay ? "STRONG 1-WAY BIAS (FINAL T-5M) — Prepare setup and lot calculation at M1/M5 structure before release second, use tight SL." : "2-WAY SPIKE / WHIPSAW RISK (FINAL T-5M) — Hold entry before release; let the first 1–2 minutes liquidity sweep complete first.");
	const lockInfo = computePreNewsLockState(snapshot.calendarEvents, nowMs, primaryEv.id);
	const primaryTimeMs = new Date(primaryEv.date).getTime();
	const isSelectedPrimaryReleased = Number.isFinite(primaryTimeMs) && primaryTimeMs <= nowMs;
	const clusterHasAnyActual = clusterEvents.some((e) => Boolean(e.actual && e.actual.trim()));
	const FIFTEEN_MINUTES_MS = 9e5;
	const THREE_MINUTES_MS = 18e4;
	const msUntilRelease = Number.isFinite(primaryTimeMs) ? Math.max(0, primaryTimeMs - nowMs) : lockInfo.remainingMs;
	const msAfterRelease = isSelectedPrimaryReleased && Number.isFinite(primaryTimeMs) ? Math.max(0, nowMs - primaryTimeMs) : 0;
	const releaseTimerPhase = !isSelectedPrimaryReleased ? msUntilRelease > FIFTEEN_MINUTES_MS ? "PHASE_1_NORMAL" : "PHASE_2_SPIKE_ZONE" : msAfterRelease <= THREE_MINUTES_MS ? "PHASE_3_SWEEP" : "PHASE_4_CONFIRM";
	const formatForwardTimerMmSs = (elapsedMs) => {
		const totalSec = Math.max(1, Math.floor(elapsedMs / 1e3));
		return `+${String(Math.floor(totalSec / 60)).padStart(2, "0")}:${String(totalSec % 60).padStart(2, "0")}`;
	};
	const releaseTimerDisplayValue = releaseTimerPhase === "PHASE_1_NORMAL" || releaseTimerPhase === "PHASE_2_SPIKE_ZONE" ? lockInfo.formattedCountdown || "--:--:--" : releaseTimerPhase === "PHASE_3_SWEEP" ? formatForwardTimerMmSs(Math.min(THREE_MINUTES_MS, msAfterRelease)) : msAfterRelease < 36e5 ? `${formatForwardTimerMmSs(msAfterRelease)} · ${clusterHasAnyActual ? tr("POST-NEWS", "POST-NEWS") : tr("RILIS", "RELEASED")}` : clusterHasAnyActual ? tr("POST-NEWS", "POST-NEWS") : tr("SUDAH RILIS", "RELEASED");
	const goldPosData = activeMatrix.preNewsFlow?.goldPositioning || snapshot.intermarketPulse?.goldPositioning;
	const gold3dChangePct = goldPosData && goldPosData.isAvailable !== false && Number.isFinite(goldPosData.change3dPercent) ? goldPosData.change3dPercent : null;
	const isExhaustionSell = activeMatrix.dominantBias === "SELL" && gold3dChangePct !== null && gold3dChangePct <= -2.5;
	const isExhaustionBuy = activeMatrix.dominantBias === "BUY" && gold3dChangePct !== null && gold3dChangePct >= 2.5;
	const isWideConsensusDeviation = activeMatrix.preNewsFlow?.consensusTightness === "WIDE";
	const dxyAssetPulse = snapshot.intermarketPulse?.dxy;
	const dxyChangePct = dxyAssetPulse && dxyAssetPulse.isAvailable !== false && Number.isFinite(dxyAssetPulse.changePercent) ? dxyAssetPulse.changePercent : null;
	const us02yChangePct = us02yPulse && us02yPulse.isAvailable !== false && Number.isFinite(us02yPulse.changePercent) ? us02yPulse.changePercent : null;
	const isDxyUpYieldDown = dxyChangePct !== null && us02yChangePct !== null && dxyChangePct >= .5 && us02yChangePct <= -.3;
	const isDxyDownYieldUp = dxyChangePct !== null && us02yChangePct !== null && dxyChangePct <= -.5 && us02yChangePct >= .3;
	const amdPhaseUpper = String(amdState?.phase || "").toUpperCase();
	const isAutoAmdSweepPhase = manualAmdOverride === "AUTO" && hasConfluenceCandles && (amdPhaseUpper === "ACCUMULATION" || amdPhaseUpper === "DOUBLE_ACCUMULATION" || amdPhaseUpper === "RE-ACCUMULATION" || amdPhaseUpper === "MANIPULATION");
	const antiSweepReasons = [];
	if (manualAmdOverride === "ACCUMULATION") antiSweepReasons.push(tr("Teknikal AMD (Manual Lock: Akumulasi): Pasar sedang terkompresi membangun likuiditas BSL/SSL — rilis berita berisiko tinggi memicu spike/sweep 2 arah (manipulasi) sebelum ekspansi tren.", "AMD Technical (Manual Lock: Accumulation): Market is compressed building BSL/SSL liquidity — news release carries high risk of triggering a 2-way manipulation sweep before trend expansion."));
	else if (manualAmdOverride === "MANIPULATION") antiSweepReasons.push(tr("Teknikal AMD (Manual Lock: Manipulasi): Pasar sedang dalam fase sapuan likuiditas / stop-hunt — hindari eksekusi instan saat rilis berita dan wajib tunggu konfirmasi penolakan (rejection) atau MSS.", "AMD Technical (Manual Lock: Manipulation): Market is in an active liquidity sweep / stop-hunt phase — avoid instant news execution and wait for rejection or MSS confirmation."));
	else if (isAutoAmdSweepPhase) antiSweepReasons.push(amdPhaseUpper === "MANIPULATION" ? tr(`Teknikal AMD Gatekeeper (${amdState?.phase}): Pasar terdeteksi sedang melakukan sapuan likuiditas / stop-hunt — hindari instant entry saat detik rilis dan tunggu konfirmasi MSS.`, `AMD Gatekeeper Technical (${amdState?.phase}): Market is actively sweeping liquidity / stop-hunting — avoid instant release execution and wait for MSS confirmation.`) : tr(`Teknikal AMD Gatekeeper (${amdState?.phase}): Rentang sesi terkompresi membangun likuiditas BSL/SSL — rilis berita berpotensi tinggi memicu spike/sweep manipulasi lebih dulu.`, `AMD Gatekeeper Technical (${amdState?.phase}): Compressed session box building BSL/SSL liquidity — news release carries high risk of an initial manipulation sweep.`));
	if (isExhaustionSell && gold3dChangePct !== null) antiSweepReasons.push(tr(`Exhaustion GC=F 3D (${gold3dChangePct.toFixed(2)}% ≤ -2.5%): Posisi jual sudah jenuh, rawan short-squeeze ke atas lebih dulu sebelum turun.`, `GC=F 3D Exhaustion (${gold3dChangePct.toFixed(2)}% ≤ -2.5%): Crowded short positioning, prone to an upward short-squeeze first before dropping.`));
	if (isExhaustionBuy && gold3dChangePct !== null) antiSweepReasons.push(tr(`Exhaustion GC=F 3D (+${gold3dChangePct.toFixed(2)}% ≥ +2.5%): Posisi beli sudah jenuh, rawan long-liquidation ke bawah lebih dulu sebelum naik.`, `GC=F 3D Exhaustion (+${gold3dChangePct.toFixed(2)}% ≥ +2.5%): Crowded long positioning, prone to a downward long-liquidation first before rallying.`));
	if (isWideConsensusDeviation) antiSweepReasons.push(tr("Deviasi Konsensus Lebar: Ekspektasi pasar sudah timpang terhadap Previous, rawan memicu whipsaw / spike 2 arah di detik rilis.", "Wide Consensus Deviation: Market consensus is heavily skewed vs Previous, prone to triggering a 2-way whipsaw spike at release."));
	if (isDxyUpYieldDown && dxyChangePct !== null && us02yChangePct !== null) antiSweepReasons.push(tr(`Divergensi Intermarket: DXY naik +${dxyChangePct.toFixed(2)}% sementara US02Y Yield turun ${us02yChangePct.toFixed(2)}% (arus lintas aset berlawanan).`, `Intermarket Divergence: DXY up +${dxyChangePct.toFixed(2)}% while US02Y Yield down ${us02yChangePct.toFixed(2)}% (conflicting cross-asset flows).`));
	else if (isDxyDownYieldUp && dxyChangePct !== null && us02yChangePct !== null) antiSweepReasons.push(tr(`Divergensi Intermarket: DXY turun ${dxyChangePct.toFixed(2)}% sementara US02Y Yield naik +${us02yChangePct.toFixed(2)}% (arus lintas aset berlawanan).`, `Intermarket Divergence: DXY down ${dxyChangePct.toFixed(2)}% while US02Y Yield up +${us02yChangePct.toFixed(2)}% (conflicting cross-asset flows).`));
	const antiSweepVerb = activeMatrix.dominantBias === "BUY" ? "BUY" : activeMatrix.dominantBias === "SELL" ? "SELL" : "BUY/SELL";
	activeMatrix.dominantBias === "BUY" || activeMatrix.dominantBias;
	activeMatrix.dominantBias === "BUY" ? activeMatrix.buyProbability : activeMatrix.dominantBias === "SELL" ? activeMatrix.sellProbability : activeMatrix.mixedProbability;
	const actionPlanLines = (isEn ? activeMatrix.actionPlanEn : activeMatrix.actionPlanId).split("\n").map((line) => line.trim()).filter(Boolean);
	const manualAmdOptionMeta = MANUAL_AMD_OVERRIDE_OPTIONS.find((o) => o.id === manualAmdOverride);
	const sessionLabelForAmd = amdState ? `${getSessionLabelId(amdState.currentSession)} (${formatSessionWindowWib(amdState.currentSession, sessionConfig)})` : void 0;
	const selectedPrimaryEventKey = livePreReleaseBundle?.eventKey || getPreReleaseFreezeEventKey(primaryEv);
	const spikeTargetMap = livePreReleaseBundle.spikeTargetMap;
	const activeFrozenPreRelease = isSelectedPrimaryReleased ? localFrozenPreRelease || (remoteFrozenState.eventKey === selectedPrimaryEventKey ? remoteFrozenState.record : null) : null;
	const isCheckingRemotePreRelease = Boolean(isSelectedPrimaryReleased && !activeFrozenPreRelease && remoteFrozenState.loading && remoteFrozenState.eventKey === selectedPrimaryEventKey);
	const isPreReleaseUnrecorded = Boolean(isSelectedPrimaryReleased && !activeFrozenPreRelease && !isCheckingRemotePreRelease);
	const dualHorizon = activeFrozenPreRelease ? activeFrozenPreRelease.dualHorizon : livePreReleaseBundle.liveDualHorizon;
	const displayedPreNewsFlow = activeFrozenPreRelease?.preNewsFlow || activeMatrix.preNewsFlow;
	activeFrozenPreRelease?.spikeLevels?.hasValidData ? activeFrozenPreRelease.spikeLevels : hasConfluenceLevels && spikeTargetMap.hasValidData && (spikeTargetMap.bslPrice, spikeTargetMap.sslPrice, spikeTargetMap.layer1FvgOte.low, spikeTargetMap.layer1FvgOte.high, spikeTargetMap.macro4hPdZone);
	if (dualHorizon.hasSpeechEvent && (isEn ? dualHorizon.speechAlertNoteEn : dualHorizon.speechAlertNoteId)) {
		const note = isEn ? dualHorizon.speechAlertNoteEn : dualHorizon.speechAlertNoteId;
		if (!antiSweepReasons.includes(note)) antiSweepReasons.unshift(note);
	}
	if (dualHorizon.isPricedIn && (isEn ? dualHorizon.pricedInNoteEn : dualHorizon.pricedInNoteId)) {
		const note = isEn ? dualHorizon.pricedInNoteEn : dualHorizon.pricedInNoteId;
		if (!antiSweepReasons.includes(note)) antiSweepReasons.unshift(note);
	}
	const effectiveRssHealth = liveRssFeedHealth || snapshot.rssFeedHealth || {
		activeCount: contextualBreakingNews.length > 0 ? 4 : 0,
		totalCount: 4,
		sources: [
			{
				id: "FINANCIAL_JUICE",
				name: "FinancialJuice",
				active: true,
				itemCount: 0
			},
			{
				id: "CNBC",
				name: "CNBC Fed/Econ",
				active: true,
				itemCount: 0
			},
			{
				id: "MARKETWATCH",
				name: "MarketWatch",
				active: true,
				itemCount: 0
			},
			{
				id: "FXSTREET",
				name: "FXStreet",
				active: true,
				itemCount: 0
			}
		],
		updatedAt: snapshot.analyzedAt || (/* @__PURE__ */ new Date()).toISOString()
	};
	const wireBreadth = {
		bullish: contextualBreakingNews.filter((h) => h.sentimentForGold === "BULLISH").length,
		bearish: contextualBreakingNews.filter((h) => h.sentimentForGold === "BEARISH").length,
		neutral: contextualBreakingNews.filter((h) => h.sentimentForGold === "NEUTRAL").length,
		total: contextualBreakingNews.length
	};
	const stripBiasRepetition = (raw) => {
		if (!raw) return "";
		return raw.replace(/\b(BUY|SELL|MIXED)\s+\d{1,3}%/gi, "$1").replace(/\(\s*\d{1,3}%\s*\)/g, "").replace(/\s{2,}/g, " ").trim();
	};
	const conciseExecutionPoints = [
		{
			title: isSelectedPrimaryReleased ? tr("1. Validasi Pasca-Rilis (Post-News)", "1. Post-News Release Validation") : tr("1. Protokol Timing & Struktur (T-5M → +3M)", "1. Timing & Structure Protocol (T-5M → +3M)"),
			body: isSelectedPrimaryReleased ? clusterHasAnyActual ? tr("Angka Actual telah rilis — tunggu candle M1/M5 menyelesaikan sapuan likuiditas awal, lalu konfirmasi Higher Low (untuk BUY) atau Lower High (untuk SELL) sebelum eksekusi.", "Actual figures are out — wait for M1/M5 candles to finish the initial liquidity sweep, then confirm a Higher Low (for BUY) or Lower High (for SELL) before entry.") : tr("Jadwal rilis telah lewat namun angka Actual sedang disinkronkan. Tahan entry hingga selisih Actual vs Forecast terkonfirmasi.", "Release time has passed while Actual figures are syncing. Hold entry until Actual vs Forecast deviation is confirmed.") : stripBiasRepetition(isEn ? t5TacticEn : t5TacticId),
			tone: "normal"
		},
		{
			title: tr("2. Mitigasi Whipsaw & Likuiditas", "2. Whipsaw & Liquidity Mitigation"),
			body: stripBiasRepetition((isEn ? activeMatrix.whipsawWarningEn : activeMatrix.whipsawWarningId) || (dualHorizon.movementType === "TWO_WAY_SWEEP_FIRST" ? isEn ? dualHorizon.movementSummaryEn : dualHorizon.movementSummaryId : tr("Hindari market order di detik 00:00 saat spread melebar; gunakan limit/stop terukur setelah struktur M5 tervalidasi.", "Avoid market orders at 00:00 when spreads widen; use measured orders after M5 structure validates."))),
			tone: dualHorizon.movementType === "TWO_WAY_SWEEP_FIRST" || Boolean(activeMatrix.whipsawWarningId) ? "warning" : "normal"
		},
		{
			title: tr("3. Eksekusi & Manajemen Risiko", "3. Execution & Risk Management"),
			body: actionPlanLines.slice(0, 2).map((l) => stripBiasRepetition(l.replace(/^\d+[\).\s-]*/, ""))).join(" ") || tr("Batasi risiko maksimal 0.5%–1.0% ekuitas per transaksi dan tempatkan Stop Loss di luar ekor spike M5.", "Cap risk at 0.5%–1.0% equity per trade and place Stop Loss beyond the M5 spike wick."),
			tone: "normal"
		}
	];
	const conciseThesisPoints = [
		{
			title: tr("1. Tesis Lintas Aset", "1. Cross-Asset Thesis"),
			body: stripBiasRepetition((isEn ? activeMatrix.institutionalDeskThesisEn || activeMatrix.finalTakeEn : activeMatrix.institutionalDeskThesisId || activeMatrix.finalTakeId) || "")
		},
		{
			title: tr("2. Kesimpulan Fundamental Utama", "2. Core Fundamental Driver"),
			body: stripBiasRepetition((isEn ? activeMatrix.finalTakeEn : activeMatrix.finalTakeId) || "")
		},
		{
			title: tr("3. Keseimbangan 3 Pilar FOMC", "3. 3-Pillar FOMC Balance"),
			body: activeMatrix.fomcPillarRecap ? `${tr("Inflasi", "Inflation")}: ${activeMatrix.fomcPillarRecap.inflationPillarBias} · ${tr("Tenaga Kerja", "Labor")}: ${activeMatrix.fomcPillarRecap.laborPillarBias} · ${tr("Pertumbuhan", "Growth")}: ${activeMatrix.fomcPillarRecap.growthPillarBias}. ${isEn ? activeMatrix.fomcPillarRecap.inflationPillarSummaryEn : activeMatrix.fomcPillarRecap.inflationPillarSummaryId}` : isEn ? dualHorizon.sessionPrimaryReasonEn : dualHorizon.sessionPrimaryReasonId
		}
	];
	const toggleExpandedEvent = (evId) => {
		setExpandedCalendarEventIds((prev) => ({
			...prev,
			[evId]: !prev[evId]
		}));
	};
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		"data-testid": "macro-news-view",
		className: "space-y-6 pb-10 text-[#0F172A] dark:text-[#F2F4F7] font-sans transition-colors duration-150",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("header", {
				className: "space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "min-w-0 space-y-1",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
									className: "text-base sm:text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F2F4F7]",
									children: tr("Trade News · XAU/USD", "Trade News · XAU/USD")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									"data-testid": "macro-market-hours-badge",
									className: `text-[11px] font-semibold uppercase tracking-wider ${confluenceData.isMarketOpen ? "text-[#059669] dark:text-[#00A878]" : "text-[#D97706] dark:text-[#F59E0B]"}`,
									children: confluenceData.isMarketOpen ? tr("LIVE", "LIVE") : tr("AKHIR PEKAN", "WEEKEND")
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								"data-testid": "macro-compact-top-status-card",
								className: "flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"data-testid": "macro-projection-status-badge",
										className: `font-sans font-semibold ${isSelectedPrimaryReleased ? "text-[#0F172A] dark:text-[#F2F4F7]" : "text-[#E11D48] dark:text-[#E05260]"}`,
										children: isSelectedPrimaryReleased ? clusterHasAnyActual ? "Post-News" : tr("Menunggu Actual", "Pending Actual") : lockInfo.isLockedT5M ? "T-5M Lock" : "Pre-News"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										children: "·"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										isOfflineMode ? tr("Offline Cache", "Offline Cache") : isInAdaptiveFastWindow ? tr("Sync 60d", "Sync 60s") : tr("Sync 5m", "Sync 5m"),
										" ",
										"(",
										formatLiveUpdateClockWib(effectiveRssHealth.updatedAt || snapshot.analyzedAt, isEn ? "en" : "id"),
										")"
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										children: "·"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										"data-testid": "macro-rss-feed-health-badge",
										title: effectiveRssHealth.sources.map((s) => `${s.name}: ${s.active ? `Aktif (${s.itemCount})` : "Off"}`).join(" · "),
										children: [
											effectiveRssHealth.activeCount,
											"/",
											effectiveRssHealth.totalCount,
											" RSS"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"aria-hidden": "true",
										children: "·"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										"data-testid": "macro-market-sentiment-bar",
										children: [
											"Wire ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
												className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
												children: [wireBreadth.bullish, "B"]
											}),
											"/",
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
												className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
												children: [wireBreadth.bearish, "S"]
											}),
											"/",
											wireBreadth.neutral,
											"N"
										]
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2 shrink-0",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"data-testid": "news-offline-mode-toggle",
									onClick: handleToggleOfflineMode,
									title: isOfflineMode ? tr("Mode Offline aktif. Klik untuk kembali Online.", "Offline Mode active. Click to go Online.") : tr("Aktifkan Mode Offline untuk hemat kuota Gemini News.", "Enable Offline Mode to save Gemini quota."),
									className: `h-9 px-3 inline-flex items-center gap-1.5 rounded-lg border text-xs font-semibold transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35 ${isOfflineMode ? "bg-[#D97706]/10 dark:bg-[#F59E0B]/15 border-[#D97706]/35 dark:border-[#F59E0B]/35 text-[#B45309] dark:text-[#F59E0B]" : "bg-white dark:bg-[#101318] border-[#E4E4E7] dark:border-[#20252D] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7]"}`,
									children: [isOfflineMode ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(WifiOff, { className: "w-3.5 h-3.5 stroke-[2]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Wifi, { className: "w-3.5 h-3.5 stroke-[1.75] text-[#059669] dark:text-[#00A878]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "hidden sm:inline",
										children: isOfflineMode ? tr("Offline", "Offline") : tr("Online", "Online")
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setShowPlaybookGuide(true),
									title: tr("Playbook Pre-News & 12 Hukum Makro", "Pre-News & 12 Macro Rules Playbook"),
									className: "h-9 px-3 inline-flex items-center gap-1.5 rounded-lg bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] text-xs font-semibold text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Info, { className: "w-3.5 h-3.5 stroke-[1.75]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "hidden sm:inline",
										children: tr("Playbook", "Playbook")
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => void runLiveAnalysis(true, snapshot, selectedEventId || void 0),
									disabled: isRefreshing || isOfflineMode,
									className: "h-9 inline-flex items-center justify-center gap-1.5 px-4 rounded-lg bg-[#0F172A] dark:bg-white text-white dark:text-[#050607] hover:opacity-90 text-xs font-semibold transition-opacity disabled:opacity-45 disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: `w-3.5 h-3.5 stroke-[2] ${isRefreshing ? "animate-spin" : ""}` }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isOfflineMode ? tr("Dijeda", "Paused") : isRefreshing ? refreshStepMessage || tr("Sync...", "Syncing...") : tr("Analisis Live", "Live Sync") })]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						"data-testid": "macro-supporting-context-section",
						className: "flex items-center justify-between gap-3 px-3.5 py-2 rounded-lg bg-[#FAFAFA] dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] text-xs",
						children: [topBreaking ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "min-w-0 flex-1 truncate text-[#526071] dark:text-[#929BA9]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[10px] font-bold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7] mr-2",
								children: topBreaking.source
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: topBreaking.title })]
						}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs text-[#526071] dark:text-[#929BA9] truncate",
							children: tr("Multi-RSS Wire: FinancialJuice · CNBC · MarketWatch · FXStreet", "Multi-RSS Wire: FinancialJuice · CNBC · MarketWatch · FXStreet")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
							type: "button",
							onClick: () => setActiveNewsTab("NEWS_SPEECH"),
							className: "text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] hover:underline whitespace-nowrap shrink-0 cursor-pointer",
							children: [
								tr("Arsip Berita", "Wire Feed"),
								" (",
								monthlyBreakingItems.length,
								") →"
							]
						})]
					}),
					!isLiveCalendar && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "py-2 px-3.5 rounded-lg bg-[#FAFAFA] dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] text-xs text-[#526071] dark:text-[#929BA9]",
						children: tr("Koneksi Kalender Live Gagal — Tekan Analisis Live untuk menyegarkan.", "Live Calendar Connection Failed — Tap Live Sync to refresh.")
					}),
					supabaseFeedback && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						"data-testid": "macro-supabase-feedback-banner",
						className: "flex items-center justify-between gap-3 py-2 px-3.5 rounded-lg bg-[#FAFAFA] dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] text-xs text-[#526071] dark:text-[#929BA9]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "leading-snug",
							children: supabaseFeedback.message
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setSupabaseFeedback(null),
							className: "h-7 px-2.5 rounded-md bg-white dark:bg-[#161A22] border border-[#E4E4E7] dark:border-[#20252D] text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] shrink-0 cursor-pointer",
							children: tr("Tutup", "Dismiss")
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("nav", {
						"aria-label": tr("Menu 3 Tampilan Trade News", "3 Trade News Views Menu"),
						"data-testid": "macro-three-view-tabs",
						className: "flex items-center gap-6 overflow-x-auto no-scrollbar border-b border-[#E4E4E7] dark:border-[#20252D]",
						children: [
							{
								id: "PRE_NEWS",
								titleId: "1. Pra-News",
								titleEn: "1. Pre-News",
								badge: threeSystemState?.system1PreNews.phase === "OFF_RELEASED" ? "OFF" : threeSystemState?.system1PreNews.phase === "T5M_LOCKED" ? "T-5M" : tr("AKTIF", "ACTIVE")
							},
							{
								id: "POST_NEWS",
								titleId: "2. Post-News",
								titleEn: "2. Post-News",
								badge: threeSystemState?.system2PostNews.status === "ACTIVE_2H" ? "2J" : threeSystemState?.system2PostNews.status === "PENDING_ACTUAL" ? "SYNC" : `${postNewsActualEvents.length}`
							},
							{
								id: "NEWS_SPEECH",
								titleId: "3. Berita & Speech",
								titleEn: "3. News & Speech",
								badge: `${monthlyBreakingItems.length}`
							}
						].map((tab) => {
							const isTabActive = activeNewsTab === tab.id;
							return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								"data-testid": `macro-view-tab-${tab.id.toLowerCase()}`,
								onClick: () => setActiveNewsTab(tab.id),
								className: `pb-2.5 border-b-2 -mb-px text-xs sm:text-[13px] font-semibold inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none ${isTabActive ? "border-[#0F172A] dark:border-white text-[#0F172A] dark:text-[#F2F4F7]" : "border-transparent text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr(tab.titleId, tab.titleEn) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
									children: tab.badge
								})]
							}, tab.id);
						})
					})
				]
			}),
			activeNewsTab === "PRE_NEWS" && (() => {
				const preSys = threeSystemState?.system1PreNews;
				const isPreOff = preSys?.phase === "OFF_RELEASED";
				const isPreLockedOrOff = preSys?.phase === "OFF_RELEASED" || preSys?.phase === "T5M_LOCKED";
				const preBuyProb = isPreLockedOrOff && preSys ? preSys.buyProbability : activeMatrix.buyProbability;
				const preMixProb = isPreLockedOrOff && preSys ? preSys.mixedProbability : activeMatrix.mixedProbability;
				const preSellProb = isPreLockedOrOff && preSys ? preSys.sellProbability : activeMatrix.sellProbability;
				const preDomBias = isPreLockedOrOff && preSys ? preSys.dominantBias : activeMatrix.dominantBias;
				const preDomProb = preDomBias === "BUY" ? preBuyProb : preDomBias === "SELL" ? preSellProb : preMixProb;
				const preDomColorClass = preDomBias === "BUY" ? "text-[#059669] dark:text-[#00A878]" : preDomBias === "SELL" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#0F172A] dark:text-[#F2F4F7]";
				const preReasonsList = (() => {
					const stored = isPreLockedOrOff ? isEn ? preSys?.reasonsEn : preSys?.reasonsId : isEn ? activeMatrix.biasSummaryReasonsEn : activeMatrix.biasSummaryReasonsId;
					if (stored && stored.length > 0) return stored.slice(0, 3);
					const extracted = (preDomBias === "BUY" ? activeMatrix.buyArguments : preDomBias === "SELL" ? activeMatrix.sellArguments : [...activeMatrix.buyArguments.slice(0, 1), ...activeMatrix.sellArguments.slice(0, 1)]).filter((a) => !a.tag.startsWith("SKENARIO KONTRA")).slice(0, 3).map((a) => isEn ? a.textEn : a.textId);
					if (extracted.length > 0) return extracted;
					const fallbackThesis = isEn ? preSys?.thesisEn || activeMatrix.finalTakeEn : preSys?.thesisId || activeMatrix.finalTakeId;
					return fallbackThesis ? [stripBiasRepetition(fallbackThesis)] : [];
				})();
				return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						"aria-label": tr("Pra-News Bias Dominan", "Pre-News Dominant Bias"),
						"data-testid": "macro-tab-view-pre-news",
						className: "space-y-5",
						children: [isPreOff && preSys && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							"data-testid": "macro-pre-news-off-banner",
							className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-[#FAFAFA] dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] px-4 py-3 text-xs",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "min-w-0 space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-bold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7] block",
									children: tr("PRA-NEWS OFF · PERSENTASE TERKUNCI SEBELUM RILIS", "PRE-NEWS OFF · LOCKED AT PRE-RELEASE")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[#526071] dark:text-[#929BA9] leading-relaxed",
									children: tr("Berita sudah rilis — Pra-News dibekukan agar tidak tercampur data Actual. Lihat hasil evaluasi di Post-News.", "Release has occurred — Pre-News stays frozen. View post-release evaluation in Post-News.")
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setActiveNewsTab("POST_NEWS"),
								className: "h-8 px-3.5 rounded-lg bg-[#0F172A] dark:bg-white text-white dark:text-[#050607] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer hover:opacity-90 transition-opacity",
								children: tr("Buka 2. Post-News →", "Open 2. Post-News →")
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] p-4 sm:p-6 space-y-5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pb-4 border-b border-[#E4E4E7] dark:border-[#20252D] space-y-3.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-3",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#526071] dark:text-[#929BA9]",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: isPreOff ? tr("PRA-NEWS TERKUNCI", "PRE-NEWS FROZEN") : preSys?.phase === "T5M_LOCKED" ? tr("LOCK T-5M", "T-5M LOCK") : tr("TARGET PRA-NEWS AKTIF", "ACTIVE PRE-NEWS TARGET") }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: "·"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"data-testid": "macro-top-movement-status-badge",
												className: "font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
												children: isEn ? dualHorizon.movementBadgeEn : dualHorizon.movementBadgeId
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: "·"
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono-numbers tabular-nums normal-case tracking-normal font-medium",
												children: formatTimestampWib(primaryEv.date, isEn ? "en" : "id")
											}),
											simultaneousCount > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: "·"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "normal-case tracking-normal font-medium",
												children: tr(`${simultaneousCount} Rilis Bersamaan`, `${simultaneousCount} Simultaneous Releases`)
											})] }),
											dualHorizon.isPricedIn && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: "·"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												"data-testid": "macro-priced-in-badge",
												className: "font-mono-numbers tabular-nums text-[#D97706] dark:text-[#F59E0B]",
												children: [
													"PRICED-IN 6H (",
													dualHorizon.move6hUsd >= 0 ? "+" : "",
													"$",
													dualHorizon.move6hUsd.toFixed(1),
													")"
												]
											})] }),
											dualHorizon.hasSpeechEvent && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"aria-hidden": "true",
												children: "·"
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												"data-testid": "macro-speech-event-badge",
												children: "SPEECH / FOMC WINDOW"
											})] })
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setShowTargetSelector(true),
										className: "h-9 inline-flex items-center gap-1.5 px-3.5 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											tr("Ganti Target (14H)", "Target Release (14D)"),
											" · ",
											allEventGroups.length
										] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-3.5 h-3.5 stroke-[2] text-[#526071] dark:text-[#929BA9]" })]
									})]
								}), simultaneousCount > 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "sr-only",
									children: activeClusterTitles
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									"data-testid": "macro-cluster-events-strip",
									className: `grid grid-cols-1 divide-y divide-[#E4E4E7] dark:divide-[#20252D] ${simultaneousCount === 2 ? "md:grid-cols-2 md:divide-y-0 md:divide-x" : simultaneousCount === 3 ? "md:grid-cols-3 md:divide-y-0 md:divide-x" : "lg:grid-cols-4 lg:divide-y-0 lg:divide-x"}`,
									children: clusterEvents.map((ev, idx) => {
										const hasEvAct = isSelectedPrimaryReleased && Boolean(ev.actual && ev.actual.trim() && ev.actual.trim() !== "-");
										const biasText = ev.eventBiasForGold === "BUY" ? "Pro BUY" : ev.eventBiasForGold === "SELL" ? "Pro SELL" : tr("Netral", "Neutral");
										const biasClass = ev.eventBiasForGold === "BUY" ? "text-[#059669] dark:text-[#00A878]" : ev.eventBiasForGold === "SELL" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#526071] dark:text-[#929BA9]";
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: `${simultaneousCount >= 4 ? "py-2.5 first:pt-0 last:pb-0 lg:py-0.5 lg:px-4 lg:first:pl-0 lg:last:pr-0" : "py-2.5 first:pt-0 last:pb-0 md:py-0.5 md:px-4 md:first:pl-0 md:last:pr-0"} flex flex-col justify-between gap-1 min-w-0`,
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-baseline justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-sm sm:text-[15px] font-bold text-[#0F172A] dark:text-[#F2F4F7] leading-snug",
													children: ev.title
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `text-[11px] font-semibold font-mono-numbers tabular-nums whitespace-nowrap shrink-0 ${biasClass}`,
													children: biasText
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2 text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-sans truncate",
													children: pillarBadgeLabel(ev.pillar)
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "whitespace-nowrap shrink-0",
													children: hasEvAct ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
														"Act",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
															className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
															children: ev.actual
														}),
														" · Fcst ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
															className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
															children: ev.forecast || "—"
														})
													] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
														"Fcst",
														" ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
															className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
															children: ev.forecast || "—"
														}),
														" · Prev ",
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
															className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
															children: ev.previous || "—"
														})
													] })
												})]
											})]
										}, ev.id || `${ev.title}-${idx}`);
									})
								})] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-base sm:text-lg font-bold text-[#0F172A] dark:text-[#F2F4F7] leading-snug",
										children: primaryEv.title
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-[#526071] dark:text-[#929BA9] font-mono-numbers tabular-nums shrink-0",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-sans",
												children: pillarBadgeLabel(primaryEv.pillar)
											}),
											" · Fcst ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
												children: preSys?.forecast || primaryEv.forecast || "—"
											}),
											" · Prev ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
												children: preSys?.previous || primaryEv.previous || "—"
											})
										]
									})]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 lg:grid-cols-12 gap-6",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "lg:col-span-7 space-y-4",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-2.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-baseline gap-2.5",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													"data-testid": "macro-pre-news-dominant-bias",
													className: `text-3xl sm:text-4xl font-bold tracking-tight font-mono-numbers tabular-nums ${preDomColorClass}`,
													children: [
														preDomBias,
														" ",
														preDomProb,
														"%"
													]
												}), !isPreOff && activeMatrix.dynamicPivotTriggered && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: `text-xs font-bold uppercase tracking-wider ${preDomBias === "BUY" ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
													children: ["· ", tr("PINDAH HALUAN", "PIVOT OVERRIDE")]
												})]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-1.5 max-w-lg",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "h-1.5 w-full rounded-full overflow-hidden flex bg-[#F4F4F5] dark:bg-[#161A22]",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															style: { width: `${preBuyProb}%` },
															className: "bg-[#059669] dark:bg-[#00A878] transition-all duration-200"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															style: { width: `${preMixProb}%` },
															className: "bg-[#D4D4D8] dark:bg-[#3A4250] transition-all duration-200"
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
															style: { width: `${preSellProb}%` },
															className: "bg-[#E11D48] dark:bg-[#E05260] transition-all duration-200"
														})
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between text-[11px] font-mono-numbers tabular-nums",
													children: [
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "font-semibold text-[#059669] dark:text-[#00A878]",
															children: [
																"BUY ",
																preBuyProb,
																"%"
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "font-medium text-[#526071] dark:text-[#929BA9]",
															children: [
																"MIXED ",
																preMixProb,
																"%"
															]
														}),
														/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
															className: "font-semibold text-[#E11D48] dark:text-[#E05260]",
															children: [
																"SELL ",
																preSellProb,
																"%"
															]
														})
													]
												})]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											"data-testid": "macro-bias-expectation-microcopy",
											className: "border-l-2 border-[#E4E4E7] dark:border-[#2B313C] pl-3.5 space-y-1.5",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526071] dark:text-[#929BA9] block",
													children: tr(`Alasan Utama (${preDomBias})`, `Key Drivers (${preDomBias})`)
												}),
												(() => {
													const cBuy = clusterEvents.filter((e) => e.eventBiasForGold === "BUY").length;
													const cSell = clusterEvents.filter((e) => e.eventBiasForGold === "SELL").length;
													const cMix = clusterEvents.filter((e) => e.eventBiasForGold === "MIXED").length;
													if (cBuy === 0 && cSell === 0) return null;
													const calendarLean = cBuy > cSell ? "BUY" : cSell > cBuy ? "SELL" : "MIXED";
													const isDivergent = calendarLean !== "MIXED" && preDomBias !== "MIXED" && calendarLean !== preDomBias;
													return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
														className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
														children: [
															tr("Konsensus Data Rilis", "Release Data Consensus"),
															":",
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
																className: "font-sans font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
																children: [
																	cBuy,
																	"B / ",
																	cSell,
																	"S",
																	cMix > 0 ? ` / ${cMix}N` : "",
																	" (",
																	calendarLean === "BUY" ? "Pro BUY" : calendarLean === "SELL" ? "Pro SELL" : "Mixed",
																	")"
																]
															}),
															isDivergent ? ` · ${tr("Bias Sesi mempertimbangkan DXY/Yield/Leading/Fed", "Session Bias weighs DXY/Yields/Leading/Fed")}` : ` · ${tr("Searah Bias Sesi", "Aligned with Session Bias")}`
														]
													});
												})(),
												preReasonsList.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
													className: "space-y-1 text-xs text-[#0F172A] dark:text-[#F2F4F7] leading-relaxed",
													children: preReasonsList.map((reason, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
														className: "flex items-start gap-2",
														children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
															className: "font-mono-numbers text-[#526071] dark:text-[#929BA9] shrink-0",
															"aria-hidden": "true",
															children: "—"
														}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: reason })]
													}, idx))
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
													className: "text-xs text-[#526071] dark:text-[#929BA9] leading-relaxed",
													children: tr("Probabilitas Pra-News dihitung dari konsensus Forecast vs Previous & konteks lintas aset sebelum rilis.", "Pre-News probabilities derive from Forecast vs Previous consensus & pre-release cross-asset context.")
												})
											]
										}),
										!isPreOff && antiSweepReasons.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											"data-testid": "macro-anti-sweep-alert",
											className: "rounded-lg bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#D97706]/35 dark:border-[#F59E0B]/35 px-3.5 py-2.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
												type: "button",
												onClick: () => setShowAntiSweepDetails((prev) => !prev),
												className: "w-full flex items-center justify-between gap-2 text-left text-xs font-semibold text-[#D97706] dark:text-[#F59E0B] cursor-pointer",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "inline-flex items-center gap-2 min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "w-3.5 h-3.5 shrink-0" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "truncate",
														children: tr(`Protokol Anti-Sweep: Tahan Instant ${antiSweepVerb} di Detik ke-0 (${antiSweepReasons.length})`, `Anti-Sweep Protocol: Hold Instant ${antiSweepVerb} at T-0 (${antiSweepReasons.length})`)
													})]
												}), showAntiSweepDetails ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronUp, { className: "w-3.5 h-3.5 shrink-0" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-3.5 h-3.5 shrink-0" })]
											}), showAntiSweepDetails && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
												className: "mt-2 pt-2 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-1.5 text-xs text-[#0F172A] dark:text-[#F2F4F7] leading-relaxed",
												children: antiSweepReasons.map((reason, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
													className: "flex items-start gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono-numbers shrink-0 text-[#D97706] dark:text-[#F59E0B]",
														"aria-hidden": "true",
														children: "—"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: reason })]
												}, idx))
											})]
										}) : !isPreOff && activeMatrix.preNewsFlow && (activeMatrix.preNewsFlow.fomcBlackoutActive || activeMatrix.preNewsFlow.consensusTightness === "TIGHT" || activeMatrix.preNewsFlow.goldPositioning?.isAvailable && activeMatrix.preNewsFlow.goldPositioning.state !== "NEUTRAL") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											"data-testid": "macro-prenews-meta-line",
											className: "text-xs text-[#526071] dark:text-[#929BA9] leading-snug",
											children: [
												activeMatrix.preNewsFlow.fomcBlackoutActive ? tr("FOMC Blackout Aktif", "FOMC Blackout Active") : null,
												activeMatrix.preNewsFlow.consensusTightness === "TIGHT" ? tr("Konsensus Ketat (Rawan Whipsaw)", "Tight Consensus (Whipsaw Risk)") : null,
												activeMatrix.preNewsFlow.goldPositioning?.isAvailable && activeMatrix.preNewsFlow.goldPositioning.state === "CROWDED_HIGH" ? `GC=F 3D Crowded Long (+${activeMatrix.preNewsFlow.goldPositioning.change3dPercent.toFixed(2)}%)` : activeMatrix.preNewsFlow.goldPositioning?.isAvailable && activeMatrix.preNewsFlow.goldPositioning.state === "OVERSOLD_LOW" ? `GC=F 3D Oversold (${activeMatrix.preNewsFlow.goldPositioning.change3dPercent.toFixed(2)}%)` : null
											].filter(Boolean).join(" · ")
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "lg:col-span-5 pt-4 lg:pt-0 border-t lg:border-t-0 lg:border-l border-[#E4E4E7] dark:border-[#20252D] lg:pl-6 flex flex-col justify-between gap-4",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										"data-testid": "macro-release-phase-timer",
										className: "space-y-1",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[11px] font-semibold uppercase tracking-[0.06em] block text-[#526071] dark:text-[#929BA9]",
												children: releaseTimerPhase === "PHASE_2_SPIKE_ZONE" ? tr("ZONA RAWAN SPIKE · TAHAN ENTRY", "SPIKE RISK ZONE · HOLD ENTRY") : releaseTimerPhase === "PHASE_3_SWEEP" ? tr("FASE LIQUIDITY SWEEP (0–3 MENIT)", "LIQUIDITY SWEEP PHASE (0–3 MIN)") : releaseTimerPhase === "PHASE_4_CONFIRM" ? tr("FASE KONFIRMASI PASCA-SPIKE", "POST-SPIKE CONFIRMATION") : tr("HITUNG MUNDUR RILIS", "RELEASE COUNTDOWN")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-baseline justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `text-2xl sm:text-3xl font-bold font-mono-numbers tabular-nums ${isSelectedPrimaryReleased ? "text-[#0F172A] dark:text-[#F2F4F7]" : "text-[#E11D48] dark:text-[#E05260]"}`,
													children: releaseTimerDisplayValue
												}), lockInfo.isLockedT5M && !isSelectedPrimaryReleased && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[11px] font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
													children: tr("T-5M Lock", "T-5M Lock")
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs text-[#526071] dark:text-[#929BA9] leading-relaxed",
												children: releaseTimerPhase === "PHASE_2_SPIKE_ZONE" ? tr("Hindari pending order terlalu dekat harga berjalan karena spread melebar.", "Avoid close pending orders as spreads widen before release.") : releaseTimerPhase === "PHASE_3_SWEEP" ? tr("Tunggu spike selesai menyapu likuiditas high/low sebelum entry.", "Wait for the initial spike sweep before executing.") : releaseTimerPhase === "PHASE_4_CONFIRM" ? activeMatrix.dominantBias === "SELL" ? tr("Validasi Lower High di bawah puncak spike sebelum SELL.", "Validate Lower High below spike peak before SELL.") : activeMatrix.dominantBias === "BUY" ? tr("Validasi Higher Low di atas dasar spike sebelum BUY.", "Validate Higher Low above spike low before BUY.") : tr("Validasi struktur M1/M5 setelah ekor spike terbentuk.", "Validate M1/M5 structure after spike wick.") : tr("Pantau spread dan area likuiditas sebelum memasuki jendela T-5M.", "Monitor spreads and liquidity pools ahead of T-5M window.")
											})
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										"data-testid": "macro-dual-horizon-box",
										className: "pt-3 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-2.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[11px] font-semibold uppercase tracking-[0.06em] text-[#526071] dark:text-[#929BA9]",
													children: tr("2 HORIZON EKSEKUSI", "DUAL-HORIZON VERDICT")
												}), !isSelectedPrimaryReleased ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													"data-testid": "macro-prerelease-live-badge",
													className: "text-[10px] font-semibold uppercase tracking-wider text-[#059669] dark:text-[#00A878]",
													children: lockInfo.isLockedT5M ? "T-5M LOCK" : "REAL-TIME"
												}) : activeFrozenPreRelease ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													"data-testid": "macro-prerelease-frozen-badge",
													className: "inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-2.5 h-2.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
														tr("DIKUNCI", "FROZEN"),
														" · ",
														formatLiveUpdateClockWib(activeFrozenPreRelease.capturedAtIso)
													] })]
												}) : isCheckingRemotePreRelease ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "inline-flex items-center gap-1 text-[10px] font-semibold text-[#526071] dark:text-[#929BA9]",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "w-2.5 h-2.5 animate-spin" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("MEMERIKSA...", "CHECKING...") })]
												}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													"data-testid": "macro-prerelease-unrecorded-badge",
													className: "inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider text-[#B45309] dark:text-[#F59E0B]",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-2.5 h-2.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("TIDAK TEREKAM", "UNRECORDED") })]
												})]
											}),
											manualAmdOverride !== "AUTO" && manualAmdOptionMeta ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												"data-testid": "macro-synced-amd-override-badge",
												className: "inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Lock, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["AMD Manual: ", isEn ? manualAmdOptionMeta.labelEn : manualAmdOptionMeta.labelId] })]
											}) : hasConfluenceCandles && amdState ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												"data-testid": "macro-auto-amd-status-badge",
												className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] block",
												children: [
													"AMD: ",
													amdState.phase,
													" · ",
													amdState.gatekeeperStatus
												]
											}) : null,
											isPreReleaseUnrecorded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												"data-testid": "macro-prerelease-unrecorded-notice",
												className: "text-xs text-[#526071] dark:text-[#929BA9] leading-relaxed",
												children: tr("Catatan Pra-Rilis tidak terekam sebelum jam rilis. Gunakan tab Post-News untuk evaluasi Actual atau pilih jadwal mendatang.", "Pre-Release notes were not captured prior to release. Use Post-News for Actual evaluation or pick an upcoming release.")
											}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "space-y-2.5 text-xs",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													"data-testid": "macro-initial-catalyst-card",
													className: "flex items-start justify-between gap-2",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "min-w-0",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
																children: tr("Katalis Awal:", "Initial Push:")
															}),
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[#526071] dark:text-[#929BA9]",
																children: isEn ? dualHorizon.initialCatalystReasonEn : dualHorizon.initialCatalystReasonId
															})
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: `font-bold font-mono-numbers shrink-0 ${dualHorizon.initialCatalystBias === "BUY" ? "text-[#059669] dark:text-[#00A878]" : dualHorizon.initialCatalystBias === "SELL" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#0F172A] dark:text-[#F2F4F7]"}`,
														children: isEn ? dualHorizon.initialCatalystLabelEn : dualHorizon.initialCatalystLabelId
													})]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													"data-testid": "macro-session-bias-card",
													className: "flex items-start justify-between gap-2 pt-2 border-t border-[#E4E4E7] dark:border-[#20252D]",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
														className: "min-w-0",
														children: [
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
																children: tr("Bias Utama Sesi:", "Session Bias:")
															}),
															" ",
															/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-[#526071] dark:text-[#929BA9]",
																children: isEn ? dualHorizon.sessionPrimaryReasonEn : dualHorizon.sessionPrimaryReasonId
															})
														]
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: `font-bold font-mono-numbers shrink-0 ${dualHorizon.sessionPrimaryBias === "BUY" ? "text-[#059669] dark:text-[#00A878]" : dualHorizon.sessionPrimaryBias === "SELL" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#0F172A] dark:text-[#F2F4F7]"}`,
														children: [
															dualHorizon.sessionPrimaryBias,
															" ",
															dualHorizon.sessionPrimaryProbability,
															"%"
														]
													})]
												})]
											})
										]
									})]
								})]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						"aria-label": tr("Verifikasi Lintas Pasar dan CME FedWatch", "Cross-Asset Verification & CME FedWatch"),
						className: "grid grid-cols-1 lg:grid-cols-12 gap-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "lg:col-span-7 min-w-0 overflow-hidden rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] p-4 sm:p-5 flex flex-col justify-between gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex flex-wrap items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-xs font-bold uppercase tracking-[0.08em] text-[#0F172A] dark:text-[#F2F4F7]",
										children: tr("Intermarket Pulse", "Intermarket Pulse")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] shrink-0",
										children: [
											tr("Live", "Live"),
											" ·",
											" ",
											formatLiveUpdateClockWib(lastIntermarketSyncIso || snapshot.intermarketPulse.dxy?.updatedAt || snapshot.analyzedAt)
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									"data-testid": "macro-intermarket-grid",
									className: "grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-px bg-[#E4E4E7] dark:bg-[#20252D] border border-[#E4E4E7] dark:border-[#20252D] rounded-lg overflow-hidden",
									children: intermarketList.map((asset) => {
										const displayLabel = asset.symbol === "US02Y" ? "US02Y" : asset.symbol === "US10Y" ? "US10Y" : asset.symbol === "USOIL" ? "US Oil" : "DXY";
										const isAssetAvailable = asset.isAvailable !== false && asset.price > 0;
										const formattedPrice = !isAssetAvailable ? "—" : asset.symbol === "US02Y" || asset.symbol === "US10Y" ? `${asset.price.toFixed(3)}%` : asset.symbol === "USOIL" ? `$${asset.price.toFixed(2)}` : asset.price.toFixed(3);
										const isUp = isAssetAvailable && asset.changePercent > 0;
										const isDown = isAssetAvailable && asset.changePercent < 0;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											"data-testid": `intermarket-card-${asset.symbol.toLowerCase()}`,
											onClick: () => setSelectedIntermarketAsset(asset),
											className: "min-w-0 w-full text-left p-3 sm:py-3.5 sm:px-3.5 bg-white dark:bg-[#101318] hover:bg-[#FAFAFA] dark:hover:bg-[#161A22] transition-colors flex flex-col justify-between gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex items-center justify-between gap-1.5 w-full min-w-0",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-[11px] font-semibold text-[#526071] dark:text-[#929BA9] truncate",
														children: displayLabel
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
														className: `inline-flex items-center gap-0.5 text-[11px] font-semibold font-mono-numbers tabular-nums whitespace-nowrap shrink-0 ${isUp ? "text-[#059669] dark:text-[#00A878]" : isDown ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#526071] dark:text-[#929BA9]"}`,
														children: [isUp ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "w-3 h-3 stroke-[2]" }) : isDown ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDownRight, { className: "w-3 h-3 stroke-[2]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "w-3 h-3 stroke-[2]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: !isAssetAvailable ? "0.00%" : isUp ? `+${asset.changePercent.toFixed(2)}%` : `${asset.changePercent.toFixed(2)}%` })]
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													className: "text-base sm:text-lg font-bold font-mono-numbers tabular-nums tracking-tight text-[#0F172A] dark:text-[#F2F4F7] truncate",
													children: formattedPrice
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													"data-testid": `intermarket-xau-badge-${asset.symbol.toLowerCase()}`,
													className: `text-[10px] font-semibold uppercase tracking-[0.04em] truncate block ${asset.goldCorrelationEffect === "BULLISH_GOLD" ? "text-[#059669] dark:text-[#00A878]" : asset.goldCorrelationEffect === "BEARISH_GOLD" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#526071] dark:text-[#929BA9]"}`,
													children: asset.goldCorrelationEffect === "BULLISH_GOLD" ? "BULLISH XAU" : asset.goldCorrelationEffect === "BEARISH_GOLD" ? "BEARISH XAU" : tr("NETRAL XAU", "NEUTRAL XAU")
												})
											]
										}, asset.symbol);
									})
								}),
								(activeMatrix.preNewsFlow?.yieldCurve || snapshot.intermarketPulse.us10y?.isAvailable !== false && snapshot.intermarketPulse.us10y?.price > 0 && us02yPulse.isAvailable !== false && us02yPulse.price > 0 || snapshot.intermarketPulse.vix?.isAvailable || snapshot.intermarketPulse.goldPositioning?.isAvailable) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									"data-testid": "macro-intermarket-context-bar",
									className: "flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#526071] dark:text-[#929BA9] font-mono-numbers tabular-nums",
									children: [
										(() => {
											const liveSpread = snapshot.intermarketPulse.us10y?.isAvailable !== false && snapshot.intermarketPulse.us10y?.price > 0 && us02yPulse.isAvailable !== false && us02yPulse.price > 0 ? Number((snapshot.intermarketPulse.us10y.price - us02yPulse.price).toFixed(3)) : activeMatrix.preNewsFlow?.yieldCurve?.spread2s10s ?? null;
											if (liveSpread === null || !Number.isFinite(liveSpread)) return null;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												"2s10s",
												" ",
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
													className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
													children: [
														liveSpread >= 0 ? "+" : "",
														liveSpread.toFixed(2),
														"%"
													]
												})
											] });
										})(),
										snapshot.intermarketPulse.vix?.isAvailable && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											"VIX",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
												children: snapshot.intermarketPulse.vix.price.toFixed(2)
											}),
											" ",
											"(",
											snapshot.intermarketPulse.vix.changePercent >= 0 ? "+" : "",
											snapshot.intermarketPulse.vix.changePercent.toFixed(2),
											"%)"
										] }),
										snapshot.intermarketPulse.goldPositioning?.isAvailable && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											"GC=F 3D",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
												className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
												children: [
													snapshot.intermarketPulse.goldPositioning.change3dPercent >= 0 ? "+" : "",
													snapshot.intermarketPulse.goldPositioning.change3dPercent.toFixed(2),
													"%"
												]
											})
										] })
									]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							"data-testid": "macro-cme-fedwatch-card",
							className: "lg:col-span-5 min-w-0 overflow-hidden rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] p-4 sm:p-5 flex flex-col justify-between gap-3",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-start justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-0.5 min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
											className: "text-xs font-bold uppercase tracking-[0.08em] text-[#0F172A] dark:text-[#F2F4F7]",
											children: tr("CME FedWatch · FOMC", "CME FedWatch · FOMC")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] truncate",
											children: activeFedWatch.fomcMeetingDate
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										"data-testid": "macro-cme-fedwatch-source",
										className: "text-[11px] text-[#526071] dark:text-[#929BA9] text-right max-w-[55%] truncate shrink-0",
										children: activeFedWatch.isAvailable ? activeFedWatch.sourceLabel || tr("Live Sync", "Live Sync") : tr("Belum tersedia", "Unavailable")
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-3 divide-x divide-[#E4E4E7] dark:divide-[#20252D] py-2.5 border-y border-[#E4E4E7] dark:border-[#20252D] font-mono-numbers tabular-nums",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "pr-2.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[11px] font-sans text-[#526071] dark:text-[#929BA9] block",
												children: tr("Rate Hike", "Hike")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F2F4F7] mt-0.5 block",
												children: activeFedWatch.isAvailable && activeFedWatch.hikeProbability !== null ? `${activeFedWatch.hikeProbability.toFixed(1)}%` : "—"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "px-2.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[11px] font-sans text-[#526071] dark:text-[#929BA9] block",
												children: tr("Hold", "Hold")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F2F4F7] mt-0.5 block",
												children: activeFedWatch.isAvailable && activeFedWatch.holdProbability !== null ? `${activeFedWatch.holdProbability.toFixed(1)}%` : "—"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "pl-2.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[11px] font-sans text-[#526071] dark:text-[#929BA9] block",
												children: tr("Rate Cut", "Cut")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-lg sm:text-xl font-bold text-[#0F172A] dark:text-[#F2F4F7] mt-0.5 block",
												children: activeFedWatch.isAvailable && activeFedWatch.cutProbability !== null ? `${activeFedWatch.cutProbability.toFixed(1)}%` : "—"
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-1 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between gap-2 font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											"Implied:",
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "text-[#0F172A] dark:text-[#F2F4F7]",
												children: activeFedWatch.isAvailable && typeof activeFedWatch.impliedFedFundsRate === "number" ? `${activeFedWatch.impliedFedFundsRate.toFixed(2)}%` : "—"
											})
										] }), activeFedWatch.isAvailable && activeFedWatch.targetRateRange && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: activeFedWatch.targetRateRange })]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-[#526071] dark:text-[#929BA9] leading-relaxed line-clamp-2",
										children: activeFedWatch.isAvailable ? isEn ? activeFedWatch.summaryNoteEn : activeFedWatch.summaryNoteId : tr("Menunggu sinkronisasi probabilitas futures atau grounding berikutnya.", "Awaiting next futures or grounding sync.")
									})]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MacroDeepDivePanel, {
						primaryEv,
						activeMatrix,
						dualHorizon,
						displayedPreNewsFlow,
						isPreReleaseUnrecorded,
						activeFrozenPreRelease,
						spikeTargetMap,
						hasConfluenceCandles,
						hasConfluenceLevels,
						amdPhase: amdState?.phase,
						amdGatekeeperStatus: amdState?.gatekeeperStatus,
						amdIsManualOverride: amdState?.isManualOverride,
						amdHeadlineId: amdState?.headlineId,
						amdDetailId: amdState?.detailId,
						amdNextSessionProjectionId: amdState?.nextSessionProjectionId,
						manualAmdOverride,
						sessionLabelForAmd,
						confluenceStatus: {
							isLoading: confluenceData.isLoading,
							isRefreshing: confluenceData.isRefreshing,
							isMarketOpen: confluenceData.isMarketOpen,
							twelveDataError: confluenceData.twelveDataError,
							onRefresh: () => void confluenceData.refresh(true),
							onLoadSampleOrCache: () => confluenceData.loadSampleOrCachedCandles()
						},
						biasHistory,
						conciseExecutionPoints,
						conciseThesisPoints,
						pillarBadgeLabel
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PreNewsCalendarSection, {
						events: preNewsUpcomingEvents,
						timelineClusters: preNewsTimelineClusters,
						clusterEvents,
						nowMs,
						calendarViewMode,
						onCalendarViewModeChange: setCalendarViewMode,
						showFullCalendar,
						onShowFullCalendarChange: setShowFullCalendar,
						searchQuery,
						onSearchQueryChange: setSearchQuery,
						expandedIds: expandedCalendarEventIds,
						onToggleExpand: toggleExpandedEvent,
						onSelectEventGroup: handleSelectEventGroup,
						onSwitchToPostNews: () => setActiveNewsTab("POST_NEWS"),
						pillarBadgeLabel
					})
				] });
			})(),
			activeNewsTab === "POST_NEWS" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				"data-testid": "macro-tab-view-post-news",
				className: "space-y-6",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						"aria-label": tr("Evaluasi Post-News", "Post-News Evaluation"),
						"data-testid": "macro-post-news-evaluation-card",
						className: "rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] p-5 sm:p-6 space-y-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-[11px] font-semibold uppercase tracking-[0.08em] text-[#526071] dark:text-[#929BA9]",
									children: tr("2. EVALUASI POST-NEWS (JENDELA 2 JAM)", "2. POST-NEWS EVALUATION (2H WINDOW)")
								}), threeSystemState && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: `inline-flex items-center gap-1.5 text-[11px] font-mono-numbers uppercase font-bold ${threeSystemState.system2PostNews.status === "ACTIVE_2H" ? "text-[#059669] dark:text-[#00A878]" : threeSystemState.system2PostNews.status === "PENDING_ACTUAL" ? "text-[#D97706] dark:text-[#F59E0B]" : "text-[#526071] dark:text-[#929BA9]"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[#E4E4E7] dark:text-[#20252D]",
										children: "·"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: threeSystemState.system2PostNews.status === "ACTIVE_2H" ? tr(`AKTIF · ${Math.max(1, Math.ceil(threeSystemState.system2PostNews.windowRemainingMs / 6e4))}M`, `ACTIVE · ${Math.max(1, Math.ceil(threeSystemState.system2PostNews.windowRemainingMs / 6e4))}M`) : threeSystemState.system2PostNews.status === "PENDING_ACTUAL" ? tr("SINKRON ACTUAL", "SYNCING ACTUAL") : threeSystemState.system2PostNews.status === "OFF_ARCHIVED_2H" ? tr("OFF · ARSIP >2 JAM", "OFF · ARCHIVED >2H") : tr("MENUNGGU RILIS", "WAITING RELEASE") })]
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setShowTargetSelector(true),
								className: "h-8 inline-flex items-center gap-1.5 px-3 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] hover:border-[#0F172A]/40 dark:hover:border-white/40 text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									tr("Ganti Target (14H)", "Change Target (14D)"),
									" · ",
									allEventGroups.length
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: "w-3.5 h-3.5 stroke-[2] text-[#526071] dark:text-[#929BA9]" })]
							})]
						}), threeSystemState && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
										children: [
											formatTimestampWib(threeSystemState.system2PostNews.releaseDateIso, isEn ? "en" : "id"),
											" ",
											"· Actual: ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
												className: "text-[#0F172A] dark:text-[#F2F4F7]",
												children: threeSystemState.system2PostNews.actualSummary
											})
										]
									}), (() => {
										const postTitles = threeSystemState.system2PostNews.primaryTitle.split(/\s*&\s*/).filter(Boolean);
										if (postTitles.length <= 1) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "text-base sm:text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F2F4F7]",
											children: threeSystemState.system2PostNews.primaryTitle
										});
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
											className: "sr-only",
											children: threeSystemState.system2PostNews.primaryTitle
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: `grid grid-cols-1 divide-y divide-[#E4E4E7] dark:divide-[#20252D] ${postTitles.length === 2 ? "md:grid-cols-2 md:divide-y-0 md:divide-x" : postTitles.length === 3 ? "md:grid-cols-3 md:divide-y-0 md:divide-x" : "lg:grid-cols-4 lg:divide-y-0 lg:divide-x"}`,
											children: postTitles.map((titlePart, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `text-sm sm:text-[15px] font-bold tracking-tight text-[#0F172A] dark:text-[#F2F4F7] leading-snug ${postTitles.length >= 4 ? "py-1.5 first:pt-0 last:pb-0 lg:py-0 lg:px-4 lg:first:pl-0 lg:last:pr-0" : "py-1.5 first:pt-0 last:pb-0 md:py-0 md:px-4 md:first:pl-0 md:last:pr-0"}`,
												children: titlePart
											}, `${titlePart}-${idx}`))
										})] });
									})()]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#E4E4E7] dark:divide-[#20252D] rounded-lg bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-4 space-y-2.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
													children: tr("Acuan Pre-News (Terkunci)", "Pre-News Reference (Locked)")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-[11px] font-mono-numbers text-[#526071] dark:text-[#929BA9]",
													children: [
														"Fcst ",
														threeSystemState.system1PreNews.forecast,
														" · Prev ",
														threeSystemState.system1PreNews.previous
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-baseline justify-between gap-2 font-mono-numbers tabular-nums",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: `text-2xl font-bold ${threeSystemState.system1PreNews.dominantBias === "BUY" ? "text-[#059669] dark:text-[#00A878]" : threeSystemState.system1PreNews.dominantBias === "SELL" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#0F172A] dark:text-[#F2F4F7]"}`,
													children: threeSystemState.system1PreNews.dominantBias
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-xs text-[#526071] dark:text-[#929BA9]",
													children: [
														"BUY ",
														threeSystemState.system1PreNews.buyProbability,
														"% · MIXED ",
														threeSystemState.system1PreNews.mixedProbability,
														"% · SELL ",
														threeSystemState.system1PreNews.sellProbability,
														"%"
													]
												})]
											}),
											(() => {
												const preDrivers = isEn ? threeSystemState.system1PreNews.reasonsEn : threeSystemState.system1PreNews.reasonsId;
												const items = preDrivers && preDrivers.length > 0 ? preDrivers.slice(0, 2) : [isEn ? threeSystemState.system1PreNews.thesisEn : threeSystemState.system1PreNews.thesisId].filter(Boolean);
												if (items.length === 0) return null;
												return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "pt-2.5 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-1",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "text-[10px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] block",
														children: tr("Alasan Pre-News:", "Pre-News Drivers:")
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", {
														className: "space-y-1 text-xs text-[#0F172A] dark:text-[#F2F4F7] leading-relaxed",
														children: items.map((reason, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", {
															className: "flex items-start gap-1.5",
															children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "font-mono-numbers text-[#526071] dark:text-[#929BA9] shrink-0",
																"aria-hidden": "true",
																children: "—"
															}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
																className: "text-editorial-justify",
																children: reason
															})]
														}, idx))
													})]
												});
											})()
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "p-4 space-y-2.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[11px] font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7]",
													children: tr("Hasil Post-News (Setelah Actual)", "Post-News Outcome (After Actual)")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "text-[11px] font-mono-numbers font-bold uppercase text-[#0F172A] dark:text-[#F2F4F7]",
													children: threeSystemState.system2PostNews.shiftVsPreNews === "REVERSED_PIVOT" ? tr("PINDAH HALUAN", "REVERSED PIVOT") : threeSystemState.system2PostNews.shiftVsPreNews === "STRENGTHENED" ? tr("MENINGKAT", "STRENGTHENED") : threeSystemState.system2PostNews.shiftVsPreNews === "WEAKENED" ? tr("MELEMAH", "WEAKENED") : threeSystemState.system2PostNews.shiftVsPreNews === "UNCHANGED" ? tr("SEJALAN", "ALIGNED") : tr("MENUNGGU ACTUAL", "PENDING ACTUAL")
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-baseline justify-between gap-2 font-mono-numbers tabular-nums",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: `text-2xl font-bold ${threeSystemState.system2PostNews.dominantBias === "BUY" ? "text-[#059669] dark:text-[#00A878]" : threeSystemState.system2PostNews.dominantBias === "SELL" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#0F172A] dark:text-[#F2F4F7]"}`,
													children: [
														threeSystemState.system2PostNews.dominantBias,
														" ",
														threeSystemState.system2PostNews.dominantBias === "BUY" ? threeSystemState.system2PostNews.buyProbability : threeSystemState.system2PostNews.dominantBias === "SELL" ? threeSystemState.system2PostNews.sellProbability : threeSystemState.system2PostNews.mixedProbability,
														"%"
													]
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "text-xs text-[#526071] dark:text-[#929BA9]",
													children: [
														"BUY ",
														threeSystemState.system2PostNews.buyProbability,
														"% · SELL ",
														threeSystemState.system2PostNews.sellProbability,
														"%"
													]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "h-1.5 w-full rounded-full overflow-hidden flex bg-[#E4E4E7] dark:bg-[#161A22]",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														style: { width: `${threeSystemState.system2PostNews.buyProbability}%` },
														className: "bg-[#059669] dark:bg-[#00A878]"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														style: { width: `${threeSystemState.system2PostNews.mixedProbability}%` },
														className: "bg-[#A1A1AA] dark:bg-[#3A4250]"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
														style: { width: `${threeSystemState.system2PostNews.sellProbability}%` },
														className: "bg-[#E11D48] dark:bg-[#E05260]"
													})
												]
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pt-1 space-y-1.5 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[#0F172A] dark:text-[#F2F4F7] leading-relaxed text-editorial-justify",
										children: isEn ? threeSystemState.system2PostNews.summaryEn : threeSystemState.system2PostNews.summaryId
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[#526071] dark:text-[#929BA9] leading-relaxed text-editorial-justify",
										children: threeSystemState.system2PostNews.status === "OFF_ARCHIVED_2H" ? tr("Jendela aktif 2 jam Post-News telah selesai dan otomatis OFF menjadi arsip. Pembaruan fundamental berkelanjutan dilanjutkan di tab 3. Berita & Speech.", "The 2-hour Post-News active window has ended and is now OFF/archived. Continuous fundamental tracking continues in 3. News & Speech.") : tr("Validasi M1/M5 Post-News: Tunggu sapuan likuiditas awal (detik 0–3 menit) selesai, lalu konfirmasi Higher Low (BUY) atau Lower High (SELL) sebelum entry.", "Post-News M1/M5 Validation: Wait for the initial liquidity sweep (0–3m) to finish, then confirm Higher Low (BUY) or Lower High (SELL) before entering.")
									})]
								})
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(MacroPerformancePanel, {
						summary: tradeNewsPerformance,
						highImpactOnly: perfHighImpactOnly,
						onHighImpactOnlyChange: setPerfHighImpactOnly,
						selectableEventIds: selectablePostNewsEventIds,
						activeClusterKey: threeSystemState?.system2PostNews.clusterKey,
						onSelectEventGroup: handleSelectEventGroup
					}),
					savedPostNewsEvaluations.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						"aria-label": tr("Riwayat Evaluasi Post-News", "Saved Post-News Evaluations"),
						className: "rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] p-5 space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-[11px] font-semibold uppercase tracking-[0.08em] text-[#526071] dark:text-[#929BA9]",
								children: tr("RIWAYAT EVALUASI POST-NEWS (OFFLINE)", "POST-NEWS EVALUATION ARCHIVE (OFFLINE)")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
								children: [
									savedPostNewsEvaluations.length,
									" ",
									tr("sesi", "sessions")
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D] border-t border-[#E4E4E7] dark:border-[#20252D]",
							children: savedPostNewsEvaluations.slice(0, 8).map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "min-w-0 space-y-0.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono-numbers tabular-nums text-[11px] text-[#526071] dark:text-[#929BA9] block",
										children: [
											formatTimestampWib(item.releaseDateIso, isEn ? "en" : "id"),
											" · ",
											item.actualSummary
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
										children: item.primaryTitle.split(/\s*&\s*/).filter(Boolean).map((titlePart, idx, arr) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_react.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: titlePart }), idx < arr.length - 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											"aria-hidden": "true",
											className: "text-[#D4D4D8] dark:text-[#3A4250]",
											children: "|"
										})] }, `${titlePart}-${idx}`))
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-3 font-mono-numbers tabular-nums shrink-0",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `font-bold ${item.dominantBias === "BUY" ? "text-[#059669] dark:text-[#00A878]" : item.dominantBias === "SELL" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#0F172A] dark:text-[#F2F4F7]"}`,
										children: item.dominantBias
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[#526071] dark:text-[#929BA9]",
										children: [
											"BUY ",
											item.buyProbability,
											"% · SELL ",
											item.sellProbability,
											"%"
										]
									})]
								})]
							}, item.clusterKey))
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PostNewsArchiveSection, {
						events: postNewsActualEvents,
						calendarEventsLive: snapshot.calendarEvents,
						clusterEvents,
						isOfflineMode,
						isSyncingArchive,
						archiveSyncFeedback,
						postNewsHighImpactOnly,
						onPostNewsHighImpactOnlyChange: setPostNewsHighImpactOnly,
						postNewsSearch,
						onPostNewsSearchChange: setPostNewsSearch,
						expandedIds: expandedCalendarEventIds,
						onToggleExpand: toggleExpandedEvent,
						onManualArchiveBackfill: handleManualArchiveBackfill,
						onSelectEventGroup: handleSelectEventGroup,
						pillarBadgeLabel
					})
				]
			}),
			activeNewsTab === "NEWS_SPEECH" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				"data-testid": "macro-tab-view-news-speech",
				className: "space-y-6",
				children: [
					threeSystemState && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						"aria-label": tr("Pulse Fundamental Berita & Pidato", "News & Speech Fundamental Pulse"),
						"data-testid": "macro-news-speech-pulse-card",
						className: "rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] p-5 sm:p-6 space-y-5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-[11px] font-semibold uppercase tracking-[0.08em] text-[#526071] dark:text-[#929BA9]",
									children: tr("3. PULSE FUNDAMENTAL BERITA & PIDATO (ON-GOING)", "3. CONTINUOUS NEWS & SPEECH FUNDAMENTAL PULSE")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: `text-[10px] font-mono-numbers uppercase font-bold ${threeSystemState.system3LivePulse.status === "LIVE_CONTINUOUS" ? "text-[#059669] dark:text-[#00A878]" : "text-[#526071] dark:text-[#929BA9]"}`,
									children: threeSystemState.system3LivePulse.status === "LIVE_CONTINUOUS" ? tr("AKTIF TERUS · 0 TOKEN GEMINI", "LIVE CONTINUOUS · 0 GEMINI TOKENS") : tr("AKHIR PEKAN · FROZEN", "WEEKEND · FROZEN")
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-3 max-w-2xl",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex flex-wrap items-baseline gap-2.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: `text-3xl sm:text-4xl font-bold tracking-tight font-mono-numbers tabular-nums ${threeSystemState.system3LivePulse.dominantBias === "BUY" ? "text-[#059669] dark:text-[#00A878]" : threeSystemState.system3LivePulse.dominantBias === "SELL" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#0F172A] dark:text-[#F2F4F7]"}`,
											children: [
												threeSystemState.system3LivePulse.dominantBias,
												" ",
												threeSystemState.system3LivePulse.dominantBias === "BUY" ? threeSystemState.system3LivePulse.buyProbability : threeSystemState.system3LivePulse.dominantBias === "SELL" ? threeSystemState.system3LivePulse.sellProbability : threeSystemState.system3LivePulse.mixedProbability,
												"%"
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
											children: [
												"· ",
												tr("Arsip Actual Offline:", "Offline Actuals:"),
												" ",
												threeSystemState.system3LivePulse.offlineActualsCount
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "space-y-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "h-1.5 w-full rounded-full overflow-hidden flex bg-[#F4F4F5] dark:bg-[#161A22]",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													style: { width: `${threeSystemState.system3LivePulse.buyProbability}%` },
													className: "bg-[#059669] dark:bg-[#00A878]"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													style: { width: `${threeSystemState.system3LivePulse.mixedProbability}%` },
													className: "bg-[#D4D4D8] dark:bg-[#3A4250]"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
													style: { width: `${threeSystemState.system3LivePulse.sellProbability}%` },
													className: "bg-[#E11D48] dark:bg-[#E05260]"
												})
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between text-[11px] font-mono-numbers tabular-nums",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-semibold text-[#059669] dark:text-[#00A878]",
													children: [
														"BUY ",
														threeSystemState.system3LivePulse.buyProbability,
														"%"
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-semibold text-[#526071] dark:text-[#929BA9]",
													children: [
														"MIXED ",
														threeSystemState.system3LivePulse.mixedProbability,
														"%"
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: "font-semibold text-[#E11D48] dark:text-[#E05260]",
													children: [
														"SELL ",
														threeSystemState.system3LivePulse.sellProbability,
														"%"
													]
												})
											]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs sm:text-[13px] text-[#0F172A] dark:text-[#F2F4F7] leading-relaxed text-editorial-justify",
										children: isEn ? threeSystemState.system3LivePulse.summaryEn : threeSystemState.system3LivePulse.summaryId
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-xs text-[#526071] dark:text-[#929BA9] leading-relaxed text-editorial-justify",
										children: isEn ? threeSystemState.system3LivePulse.offlinePillarSummaryEn : threeSystemState.system3LivePulse.offlinePillarSummaryId
									}),
									threeSystemState.system3LivePulse.tacticalOverlay && threeSystemState.system3LivePulse.tacticalOverlay.status !== "NORMAL" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										"data-testid": "system3-tactical-overlay-note",
										className: `mt-2 pl-3 border-l-2 space-y-0.5 ${threeSystemState.system3LivePulse.tacticalOverlay.status === "COUNTER_RALLY_RISK" ? "border-[#059669] dark:border-[#00A878]" : threeSystemState.system3LivePulse.tacticalOverlay.status === "COUNTER_DROP_RISK" ? "border-[#E11D48] dark:border-[#E05260]" : "border-[#D97706] dark:border-[#F59E0B]"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-[10px] font-bold uppercase tracking-[0.06em] text-[#0F172A] dark:text-[#F2F4F7]",
											children: isEn ? threeSystemState.system3LivePulse.tacticalOverlay.badgeEn : threeSystemState.system3LivePulse.tacticalOverlay.badgeId
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[11px] text-[#526071] dark:text-[#929BA9] leading-relaxed",
											children: isEn ? threeSystemState.system3LivePulse.tacticalOverlay.detailEn : threeSystemState.system3LivePulse.tacticalOverlay.detailId
										})]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								"data-testid": "tab3-macro-intermarket-grid",
								className: "grid grid-cols-2 sm:grid-cols-4 gap-px bg-[#E4E4E7] dark:bg-[#20252D] border border-[#E4E4E7] dark:border-[#20252D] rounded-lg overflow-hidden",
								children: intermarketList.map((asset) => {
									const displayLabel = asset.symbol === "US02Y" ? "US02Y Yield" : asset.symbol === "US10Y" ? "US10Y Yield" : asset.symbol === "USOIL" ? "US Oil (WTI)" : "DXY";
									const isOk = asset.isAvailable !== false && asset.price > 0;
									const val = !isOk ? "—" : asset.symbol === "US02Y" || asset.symbol === "US10Y" ? `${asset.price.toFixed(3)}%` : asset.symbol === "USOIL" ? `$${asset.price.toFixed(2)}` : asset.price.toFixed(3);
									const isUp = isOk && asset.changePercent > 0;
									const isDown = isOk && asset.changePercent < 0;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										"data-testid": `tab3-intermarket-card-${asset.symbol.toLowerCase()}`,
										onClick: () => setSelectedIntermarketAsset(asset),
										className: "min-w-0 w-full p-3 text-left bg-[#FAFAFA] dark:bg-[#0B0E13] hover:bg-white dark:hover:bg-[#161A22] transition-colors flex flex-col justify-between gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-1 text-[11px]",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													className: "font-semibold text-[#526071] dark:text-[#929BA9] truncate",
													children: displayLabel
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
													className: `inline-flex items-center gap-0.5 font-semibold font-mono-numbers tabular-nums shrink-0 ${isUp ? "text-[#059669] dark:text-[#00A878]" : isDown ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#526071] dark:text-[#929BA9]"}`,
													children: [isUp ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowUpRight, { className: "w-3 h-3 stroke-[2]" }) : isDown ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowDownRight, { className: "w-3 h-3 stroke-[2]" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(Minus, { className: "w-3 h-3 stroke-[2]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: !isOk ? "0.00%" : isUp ? `+${asset.changePercent.toFixed(2)}%` : `${asset.changePercent.toFixed(2)}%` })]
												})]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
												className: "text-base font-bold font-mono-numbers tabular-nums tracking-tight text-[#0F172A] dark:text-[#F2F4F7]",
												children: val
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex items-center justify-between gap-2 pt-0.5 w-full",
												children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
													"data-testid": `tab3-intermarket-xau-badge-${asset.symbol.toLowerCase()}`,
													className: `inline-flex items-center text-[10px] font-semibold uppercase tracking-wider ${asset.goldCorrelationEffect === "BULLISH_GOLD" ? "text-[#059669] dark:text-[#00A878]" : asset.goldCorrelationEffect === "BEARISH_GOLD" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#526071] dark:text-[#929BA9]"}`,
													children: asset.goldCorrelationEffect === "BULLISH_GOLD" ? "BULLISH XAU" : asset.goldCorrelationEffect === "BEARISH_GOLD" ? "BEARISH XAU" : tr("NETRAL XAU", "NEUTRAL XAU")
												}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-3.5 h-3.5 text-[#526071] dark:text-[#929BA9] shrink-0" })]
											})
										]
									}, `tab3-im-${asset.symbol}`);
								})
							}),
							(activeMatrix.preNewsFlow?.yieldCurve || snapshot.intermarketPulse.us10y?.isAvailable !== false && snapshot.intermarketPulse.us10y?.price > 0 && us02yPulse.isAvailable !== false && us02yPulse.price > 0 || snapshot.intermarketPulse.vix?.isAvailable || snapshot.intermarketPulse.goldPositioning?.isAvailable) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								"data-testid": "tab3-macro-intermarket-context-bar",
								className: "pt-0.5 flex flex-wrap items-center gap-x-5 gap-y-1 text-xs text-[#526071] dark:text-[#929BA9] font-mono-numbers tabular-nums",
								children: [
									(() => {
										const liveSpread = snapshot.intermarketPulse.us10y?.isAvailable !== false && snapshot.intermarketPulse.us10y?.price > 0 && us02yPulse.isAvailable !== false && us02yPulse.price > 0 ? Number((snapshot.intermarketPulse.us10y.price - us02yPulse.price).toFixed(3)) : activeMatrix.preNewsFlow?.yieldCurve?.spread2s10s ?? null;
										if (liveSpread === null || !Number.isFinite(liveSpread)) return null;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-sans font-medium text-[#526071] dark:text-[#929BA9]",
												children: "2s10s:"
											}),
											" ",
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
												children: [
													liveSpread >= 0 ? "+" : "",
													liveSpread.toFixed(2),
													"%"
												]
											})
										] });
									})(),
									snapshot.intermarketPulse.vix?.isAvailable && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-sans font-medium text-[#526071] dark:text-[#929BA9]",
											children: "VIX:"
										}),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
											children: snapshot.intermarketPulse.vix.price.toFixed(2)
										}),
										" ",
										"(",
										snapshot.intermarketPulse.vix.changePercent >= 0 ? "+" : "",
										snapshot.intermarketPulse.vix.changePercent.toFixed(2),
										"%)"
									] }),
									snapshot.intermarketPulse.goldPositioning?.isAvailable && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-sans font-medium text-[#526071] dark:text-[#929BA9]",
											children: "GC=F 3D:"
										}),
										" ",
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
											children: [
												snapshot.intermarketPulse.goldPositioning.change3dPercent >= 0 ? "+" : "",
												snapshot.intermarketPulse.goldPositioning.change3dPercent.toFixed(2),
												"%"
											]
										})
									] })
								]
							})
						]
					}),
					speechCalendarEvents.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						ref: speechScheduleSectionRef,
						"aria-label": tr("Jadwal Pidato Fed", "Fed Speech Schedule"),
						className: "rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] p-5 space-y-3 scroll-mt-20",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
									className: "text-[11px] font-semibold uppercase tracking-[0.08em] text-[#526071] dark:text-[#929BA9]",
									children: tr("JADWAL PIDATO FED", "FED SPEECH SCHEDULE")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
									children: speechCalendarEvents.length
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D] border-t border-[#E4E4E7] dark:border-[#20252D]",
								children: paginatedSpeechCalendarEvents.map((ev) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "py-2.5 flex items-center justify-between gap-3 text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0 space-y-0.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-mono-numbers tabular-nums text-[11px] text-[#526071] dark:text-[#929BA9] block",
											children: formatTimestampWib(ev.date, isEn ? "en" : "id")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7] block",
											children: ev.title
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] font-semibold font-mono-numbers text-[#526071] dark:text-[#929BA9] shrink-0",
										children: ev.eventBiasForGold
									})]
								}, `speech-${ev.id}`))
							}),
							totalSpeechSchedulePages > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#E4E4E7] dark:border-[#20252D]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
									children: [
										(safeSpeechSchedulePage - 1) * SPEECH_SCHEDULE_ITEMS_PER_PAGE + 1,
										"–",
										Math.min(safeSpeechSchedulePage * SPEECH_SCHEDULE_ITEMS_PER_PAGE, speechCalendarEvents.length),
										" ",
										tr("dari", "of"),
										" ",
										speechCalendarEvents.length
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: safeSpeechSchedulePage <= 1,
											onClick: () => {
												setSpeechSchedulePage(Math.max(1, safeSpeechSchedulePage - 1));
												scrollSectionTopIfNeeded(speechScheduleSectionRef.current);
											},
											className: "h-8 px-3 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0E13] text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
											"aria-label": tr("Jadwal Pidato Sebelumnya", "Previous Fed Speech Page"),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "w-3.5 h-3.5 stroke-[2]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "hidden sm:inline",
												children: tr("Sebelumnya", "Prev")
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "px-2 text-xs font-mono-numbers tabular-nums font-semibold text-[#0F172A] dark:text-[#F2F4F7] whitespace-nowrap shrink-0",
											children: [
												safeSpeechSchedulePage,
												" / ",
												totalSpeechSchedulePages
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: safeSpeechSchedulePage >= totalSpeechSchedulePages,
											onClick: () => {
												setSpeechSchedulePage(Math.min(totalSpeechSchedulePages, safeSpeechSchedulePage + 1));
												scrollSectionTopIfNeeded(speechScheduleSectionRef.current);
											},
											className: "h-8 px-3 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0E13] text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
											"aria-label": tr("Jadwal Pidato Berikutnya", "Next Fed Speech Page"),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "hidden sm:inline",
												children: tr("Berikutnya", "Next")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-3.5 h-3.5 stroke-[2]" })]
										})
									]
								})]
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						ref: newsSpeechSectionRef,
						"aria-label": tr("Arsip Berita dan Speech Bulanan", "Monthly News & Speech Offline Feed"),
						"data-testid": "macro-monthly-news-speech-feed",
						className: "rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] p-5 sm:p-6 space-y-4 scroll-mt-20",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center justify-between gap-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-0.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
										className: "text-[11px] font-semibold uppercase tracking-[0.08em] text-[#526071] dark:text-[#929BA9]",
										children: tr(`ARSIP BERITA & SPEECH (${monthlyMonthLabel.toUpperCase()})`, `NEWS & SPEECH ARCHIVE (${monthlyMonthLabel.toUpperCase()})`)
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
										className: "text-xs text-[#526071] dark:text-[#929BA9] font-mono-numbers tabular-nums",
										children: [
											monthlyBreakingItems.length,
											" ",
											tr(`item tersimpan offline (${monthlyNewsArchive.monthKey}) · otomatis reset saat masuk bulan kalender baru`, `items stored offline (${monthlyNewsArchive.monthKey}) · auto-resets on new calendar month`)
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "inline-flex items-center p-0.5 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D]",
									children: [
										{
											id: "ALL",
											labelId: "Semua",
											labelEn: "All"
										},
										{
											id: "SPEECH",
											labelId: "Pidato Fed",
											labelEn: "Fed Speech"
										},
										{
											id: "HIGH",
											labelId: "High-Impact",
											labelEn: "High-Impact"
										}
									].map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => {
											setNewsSpeechFilter(opt.id);
											setNewsSpeechPage(1);
										},
										className: `h-7 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${newsSpeechFilter === opt.id ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
										children: tr(opt.labelId, opt.labelEn)
									}, opt.id))
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "relative",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Search, { className: "w-3.5 h-3.5 text-[#526071] dark:text-[#929BA9] absolute left-3 top-1/2 -translate-y-1/2" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "text",
									value: newsSpeechSearch,
									onChange: (e) => {
										setNewsSpeechSearch(e.target.value);
										setNewsSpeechPage(1);
									},
									placeholder: tr("Cari berita, Powell, Trump, FOMC, Tariff, Oil...", "Search news, Powell, Trump, FOMC, Tariff, Oil..."),
									className: "w-full h-9 pl-9 pr-4 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] text-xs text-[#0F172A] dark:text-[#F2F4F7] placeholder-[#526071] dark:placeholder-[#929BA9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35"
								})]
							}),
							filteredMonthlyNewsItems.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "py-8 text-center border-t border-[#E4E4E7] dark:border-[#20252D]",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-sm text-[#526071] dark:text-[#929BA9]",
									children: tr("Belum ada berita atau pidato di bulan ini yang cocok dengan filter.", "No monthly news or speeches match this filter yet.")
								})
							}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D] border-t border-[#E4E4E7] dark:border-[#20252D]",
								children: paginatedMonthlyNewsItems.map((item) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "py-3.5 space-y-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono-numbers tabular-nums",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
												className: "flex flex-wrap items-center gap-1.5 text-[#526071] dark:text-[#929BA9]",
												children: [
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-sans font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
														children: item.source
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														"aria-hidden": "true",
														children: "·"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: formatTimestampWib(item.pubDate, isEn ? "en" : "id") }),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														"aria-hidden": "true",
														children: "·"
													}),
													/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-sans uppercase",
														children: item.channelType.replace(/_/g, " ")
													}),
													item.impact === "HIGH" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														"aria-hidden": "true",
														children: "·"
													}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-sans font-bold text-[#D97706] dark:text-[#F59E0B]",
														children: "HIGH"
													})] })
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: `font-bold shrink-0 ${item.sentimentForGold === "BULLISH" ? "text-[#059669] dark:text-[#00A878]" : item.sentimentForGold === "BEARISH" ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#526071] dark:text-[#929BA9]"}`,
												children: [item.sentimentForGold, " XAU"]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs sm:text-sm font-semibold text-[#0F172A] dark:text-[#F2F4F7] leading-snug",
											children: item.title
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-xs text-[#526071] dark:text-[#929BA9] leading-relaxed text-editorial-justify",
											children: isEn ? item.aiEvaluationEn : item.aiEvaluationId
										})
									]
								}, item.id))
							}), totalNewsSpeechPages > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								"data-testid": "macro-news-speech-pagination",
								className: "flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E4E4E7] dark:border-[#20252D]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
									children: [
										tr("Menampilkan", "Showing"),
										" ",
										(safeNewsSpeechPage - 1) * NEWS_SPEECH_ITEMS_PER_PAGE + 1,
										"–",
										Math.min(safeNewsSpeechPage * NEWS_SPEECH_ITEMS_PER_PAGE, filteredMonthlyNewsItems.length),
										" ",
										tr("dari", "of"),
										" ",
										filteredMonthlyNewsItems.length
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-1.5",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: safeNewsSpeechPage <= 1,
											onClick: () => {
												setNewsSpeechPage(Math.max(1, safeNewsSpeechPage - 1));
												scrollSectionTopIfNeeded(newsSpeechSectionRef.current);
											},
											className: "h-8 px-3 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0E13] text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
											"aria-label": tr("Halaman Berita Sebelumnya", "Previous News Page"),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronLeft, { className: "w-3.5 h-3.5 stroke-[2]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "hidden sm:inline",
												children: tr("Sebelumnya", "Prev")
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "px-2.5 text-xs font-mono-numbers tabular-nums font-semibold text-[#0F172A] dark:text-[#F2F4F7] whitespace-nowrap shrink-0",
											children: [
												safeNewsSpeechPage,
												" / ",
												totalNewsSpeechPages
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											disabled: safeNewsSpeechPage >= totalNewsSpeechPages,
											onClick: () => {
												setNewsSpeechPage(Math.min(totalNewsSpeechPages, safeNewsSpeechPage + 1));
												scrollSectionTopIfNeeded(newsSpeechSectionRef.current);
											},
											className: "h-8 px-3 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0E13] text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#161A22] disabled:opacity-40 disabled:cursor-not-allowed inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
											"aria-label": tr("Halaman Berita Berikutnya", "Next News Page"),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "hidden sm:inline",
												children: tr("Berikutnya", "Next")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-3.5 h-3.5 stroke-[2]" })]
										})
									]
								})]
							})] })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", {
						"aria-label": tr("Adu Argumen Fundamental", "Fundamental Arguments"),
						"data-testid": "macro-arguments-section",
						className: "rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] p-5 sm:p-6 space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center justify-between gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-0.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
									className: "text-[11px] font-semibold uppercase tracking-[0.08em] text-[#526071] dark:text-[#929BA9]",
									children: tr("ADU ARGUMEN FUNDAMENTAL", "FUNDAMENTAL ARGUMENTS")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-[#526071] dark:text-[#929BA9]",
									children: tr("Ketuk faktor argumen untuk detail pendukung", "Tap any argument for supporting detail")
								})]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "inline-flex items-center p-0.5 rounded-lg bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D]",
								children: [
									"BOTH",
									"BUY",
									"SELL"
								].map((tab) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setArgumentTab(tab),
									className: `h-7 px-3 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35 ${argumentTab === tab ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
									children: tab === "BOTH" ? tr("Semua", "Both") : tab
								}, tab))
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: `grid grid-cols-1 gap-6 ${argumentTab === "BOTH" ? "md:grid-cols-2 md:gap-8" : ""}`,
							children: [(argumentTab === "BOTH" || argumentTab === "BUY") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pb-2 border-b border-[#E4E4E7] dark:border-[#20252D] flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-xs font-bold uppercase tracking-[0.08em] text-[#059669] dark:text-[#00A878]",
										children: tr("BULLISH ARGUMENTS · BUY", "BULLISH ARGUMENTS · BUY")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
										children: activeMatrix.buyArguments.length
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D]",
									children: activeMatrix.buyArguments.map((arg, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setSelectedArgument({
											side: "BUY",
											item: arg
										}),
										className: "w-full py-3 px-2 text-left flex items-start justify-between gap-3 rounded-lg hover:bg-[#FAFAFA] dark:hover:bg-[#161A22] transition-colors cursor-pointer min-h-[52px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-[11px] font-semibold text-[#059669] dark:text-[#00A878] block",
												children: [
													pillarBadgeLabel(arg.pillar),
													" · ",
													arg.tag
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs sm:text-[13px] text-[#0F172A] dark:text-[#F2F4F7] leading-relaxed text-editorial-justify",
												children: isEn ? arg.textEn : arg.textId
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-4 h-4 text-[#526071] dark:text-[#929BA9] shrink-0 mt-1" })]
									}, `buy-${i}`))
								})]
							}), (argumentTab === "BOTH" || argumentTab === "SELL") && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pb-2 border-b border-[#E4E4E7] dark:border-[#20252D] flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
										className: "text-xs font-bold uppercase tracking-[0.08em] text-[#E11D48] dark:text-[#E05260]",
										children: tr("BEARISH ARGUMENTS · SELL", "BEARISH ARGUMENTS · SELL")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
										children: activeMatrix.sellArguments.length
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D]",
									children: activeMatrix.sellArguments.map((arg, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setSelectedArgument({
											side: "SELL",
											item: arg
										}),
										className: "w-full py-3 px-2 text-left flex items-start justify-between gap-3 rounded-lg hover:bg-[#FAFAFA] dark:hover:bg-[#161A22] transition-colors cursor-pointer min-h-[52px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/35 dark:focus-visible:ring-white/35",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "min-w-0 space-y-1",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "text-[11px] font-semibold text-[#E11D48] dark:text-[#E05260] block",
												children: [
													pillarBadgeLabel(arg.pillar),
													" · ",
													arg.tag
												]
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
												className: "text-xs sm:text-[13px] text-[#0F172A] dark:text-[#F2F4F7] leading-relaxed text-editorial-justify",
												children: isEn ? arg.textEn : arg.textId
											})]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronRight, { className: "w-4 h-4 text-[#526071] dark:text-[#929BA9] shrink-0 mt-1" })]
									}, `sell-${i}`))
								})]
							})]
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(IntermarketDetailSheet, {
				asset: selectedIntermarketAsset,
				onClose: () => setSelectedIntermarketAsset(null)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArgumentDetailSheet, {
				selected: selectedArgument,
				matrix: activeMatrix,
				snapshot: {
					...snapshot,
					breakingNews: contextualBreakingNews
				},
				pillarLabel: pillarBadgeLabel,
				onClose: () => setSelectedArgument(null)
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TargetReleaseSheet, {
				isOpen: showTargetSelector,
				onClose: () => setShowTargetSelector(false),
				explorerEventGroups,
				activeGroupId: selectedEventId || nearestUpcomingGroup?.groupId,
				searchQuery,
				onSearchChange: setSearchQuery,
				eventWindowFilter,
				onWindowFilterChange: setEventWindowFilter,
				onSelectGroup: handleSelectEventGroup
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)(PlaybookSheet, {
				isOpen: showPlaybookGuide,
				onClose: () => setShowPlaybookGuide(false)
			})
		]
	});
};
export { MacroNewsView };
