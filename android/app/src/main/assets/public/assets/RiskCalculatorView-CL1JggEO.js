import { o as __toESM } from "./rolldown-runtime-DpEnGzO4.js";
import { Ht as isClosedLifecycleTrade, It as formatCurrency, Mt as computeTradeNetProfit, _t as evaluateTradingDiscipline, at as MT5_SYMBOL_REGISTRY, ft as calculateManualPositionPlan, lt as calculateAutomaticLotSizing, on as createLucideIcon, ot as POSITION_SIZING_RISK_PRESETS, sn as require_react, t as require_jsx_runtime, vt as getInstrumentPipSpec, yt as simulateConsecutiveLosses } from "./jsx-runtime-CHQ_9HGC.js";
import { G as formatExactCurrency, K as useGlobalCurrency, Mr as RefreshCw, _r as TriangleAlert, ii as Check, qn as useLanguage, ri as ChevronDown } from "./index-CYVE3QuW.js";
import { i as simulateTrades, n as MONTE_CARLO_ITERATION_OPTIONS, s as calculateCompoundingGrowth, t as CONSECUTIVE_LOSS_PRESETS } from "./tradeSimulation-D4xU6-4j.js";
import { t as CircleQuestionMark } from "./circle-question-mark-OLA-mxjI.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var ArrowRightLeft = createLucideIcon("arrow-right-left", [
	["path", {
		d: "m16 3 4 4-4 4",
		key: "1x1c3m"
	}],
	["path", {
		d: "M20 7H4",
		key: "zbl0bi"
	}],
	["path", {
		d: "m8 21-4-4 4-4",
		key: "h9nckh"
	}],
	["path", {
		d: "M4 17h16",
		key: "g4d7ey"
	}]
]);
// src/components/risk/CompoundingCalculatorTab.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
var DURATION_PRESETS = [
	{
		labelId: "3 Bulan",
		labelEn: "3 Months",
		shortLabelId: "3B",
		shortLabelEn: "3M",
		interval: "monthly",
		duration: "3"
	},
	{
		labelId: "6 Bulan",
		labelEn: "6 Months",
		shortLabelId: "6B",
		shortLabelEn: "6M",
		interval: "monthly",
		duration: "6"
	},
	{
		labelId: "12 Bulan",
		labelEn: "12 Months",
		shortLabelId: "12B",
		shortLabelEn: "12M",
		interval: "monthly",
		duration: "12"
	},
	{
		labelId: "24 Bulan",
		labelEn: "24 Months",
		shortLabelId: "24B",
		shortLabelEn: "24M",
		interval: "monthly",
		duration: "24"
	},
	{
		labelId: "30 Hari",
		labelEn: "30 Days",
		shortLabelId: "30H",
		shortLabelEn: "30D",
		interval: "daily",
		duration: "30"
	}
];
var CAPITAL_PRESETS_USD$2 = [
	{
		label: "$100",
		value: 100
	},
	{
		label: "$500",
		value: 500
	},
	{
		label: "$1,000",
		value: 1e3
	},
	{
		label: "$2,500",
		value: 2500
	},
	{
		label: "$5,000",
		value: 5e3
	},
	{
		label: "$10,000",
		value: 1e4
	}
];
var CAPITAL_PRESETS_IDR$2 = [
	{
		label: "Rp 1 Jt",
		value: 1e6
	},
	{
		label: "Rp 5 Jt",
		value: 5e6
	},
	{
		label: "Rp 10 Jt",
		value: 1e7
	},
	{
		label: "Rp 25 Jt",
		value: 25e6
	},
	{
		label: "Rp 50 Jt",
		value: 5e7
	},
	{
		label: "Rp 100 Jt",
		value: 1e8
	}
];
/**
* Formats integer/decimal strings with Indonesian thousand dots when currency is IDR,
* e.g. "10000000" -> "10.000.000" so users can read and type Rupiah amounts effortlessly.
*/
function formatCapitalInputForDisplay(rawNumericStr, currency) {
	if (!rawNumericStr) return "";
	if (currency === "IDR") {
		const digitsOnly = rawNumericStr.replace(/[^0-9]/g, "");
		if (!digitsOnly) return "";
		return digitsOnly.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
	}
	return rawNumericStr;
}
/**
* Compact axis formatter so large IDR values (e.g. Rp 17.958.563) never clip on SVG Y-axis.
*/
function formatAxisValue$1(amount, currency) {
	if (!Number.isFinite(amount)) return "0";
	const abs = Math.abs(amount);
	const sign = amount < 0 ? "-" : "";
	if (currency === "IDR") {
		if (abs >= 0xe8d4a51000) return `${sign}Rp ${(abs / 0xe8d4a51000).toFixed(1).replace(/\.0$/, "")} T`;
		if (abs >= 1e9) return `${sign}Rp ${(abs / 1e9).toFixed(1).replace(/\.0$/, "")} M`;
		if (abs >= 1e6) return `${sign}Rp ${(abs / 1e6).toFixed(1).replace(/\.0$/, "")} Jt`;
		if (abs >= 1e3) return `${sign}Rp ${Math.round(abs / 1e3)} Rb`;
		return `${sign}Rp ${Math.round(abs)}`;
	}
	const sym = currency === "EUR" ? "€" : "$";
	if (abs >= 1e9) return `${sign}${sym}${(abs / 1e9).toFixed(1).replace(/\.0$/, "")}B`;
	if (abs >= 1e6) return `${sign}${sym}${(abs / 1e6).toFixed(1).replace(/\.0$/, "")}M`;
	if (abs >= 1e4) return `${sign}${sym}${(abs / 1e3).toFixed(1).replace(/\.0$/, "")}K`;
	return `${sign}${sym}${abs.toLocaleString("en-US", {
		minimumFractionDigits: 0,
		maximumFractionDigits: 0
	})}`;
}
var CompoundingCalculatorTab = ({ settings, currentEquity }) => {
	const { preferredCurrency, effectiveRate } = useGlobalCurrency();
	const { tr } = useLanguage();
	const initialCurrency = preferredCurrency === "IDR" || settings.currency === "IDR" ? "IDR" : settings.currency || "USD";
	const [currency, setCurrency] = (0, import_react.useState)(initialCurrency);
	const [startingCapitalInput, setStartingCapitalInput] = (0, import_react.useState)(() => {
		if (initialCurrency === "IDR") {
			const baseUsd = currentEquity > 0 ? currentEquity : settings.startingBalance || 1e3;
			const converted = settings.currency === "IDR" ? Math.round(baseUsd) : Math.round(baseUsd * (effectiveRate || 16250));
			return String(converted >= 1e5 ? converted : 1e7);
		}
		return "1000";
	});
	const [interval, setInterval] = (0, import_react.useState)("monthly");
	const [growthRateInput, setGrowthRateInput] = (0, import_react.useState)("5");
	const [durationInput, setDurationInput] = (0, import_react.useState)("12");
	const [depositInput, setDepositInput] = (0, import_react.useState)("0");
	const [depositTiming, setDepositTiming] = (0, import_react.useState)("end_of_period");
	const [showAdvancedDeposit, setShowAdvancedDeposit] = (0, import_react.useState)(false);
	const [tableViewMode, setTableViewMode] = (0, import_react.useState)("comparison");
	const [showReadingGuide, setShowReadingGuide] = (0, import_react.useState)(true);
	const [tablePage, setTablePage] = (0, import_react.useState)(1);
	const rowsPerPage = 12;
	const liveAccountBalanceInSelectedCurrency = (0, import_react.useMemo)(() => {
		const rawLiveBalance = currentEquity > 0 ? currentEquity : settings.startingBalance || 1e3;
		const baseIsIdr = settings.currency === "IDR";
		const rate = effectiveRate > 0 ? effectiveRate : 16250;
		if (currency === "IDR") return baseIsIdr ? Math.round(rawLiveBalance) : Math.round(rawLiveBalance * rate);
		if (currency === "USD") return baseIsIdr ? Number((rawLiveBalance / rate).toFixed(2)) : Number(rawLiveBalance.toFixed(2));
		return baseIsIdr ? Number((rawLiveBalance / rate).toFixed(2)) : Number(rawLiveBalance.toFixed(2));
	}, [
		currentEquity,
		settings.startingBalance,
		settings.currency,
		currency,
		effectiveRate
	]);
	(0, import_react.useEffect)(() => {
		if (preferredCurrency && preferredCurrency !== currency && (currency === "USD" || currency === "IDR")) handleCurrencySwitch(preferredCurrency);
	}, [preferredCurrency]);
	const handleCurrencySwitch = (nextCurrency) => {
		if (nextCurrency === currency) return;
		const rate = effectiveRate > 0 ? effectiveRate : 16250;
		const currentCap = Math.max(0, parseFloat(startingCapitalInput) || 0);
		const currentDep = Math.max(0, parseFloat(depositInput) || 0);
		if (currency !== "IDR" && nextCurrency === "IDR") {
			const nextCap = currentCap > 0 ? Math.round(currentCap * rate) : 1e7;
			const nextDep = currentDep > 0 ? Math.round(currentDep * rate) : 0;
			setStartingCapitalInput(String(nextCap));
			setDepositInput(String(nextDep));
		} else if (currency === "IDR" && nextCurrency !== "IDR") {
			const nextCap = currentCap > 0 ? Number((currentCap / rate).toFixed(2)) : 1e3;
			const nextDep = currentDep > 0 ? Number((currentDep / rate).toFixed(2)) : 0;
			setStartingCapitalInput(String(nextCap));
			setDepositInput(String(nextDep));
		}
		setCurrency(nextCurrency);
		setTablePage(1);
	};
	const startingCapital = Math.max(0, currency === "IDR" ? Math.round(parseFloat(startingCapitalInput) || 0) : parseFloat(startingCapitalInput) || 0);
	const rawParsedGrowthRate = growthRateInput === "" || growthRateInput === "-" || growthRateInput === "-." ? 0 : parseFloat(growthRateInput);
	const growthRate = Number.isFinite(rawParsedGrowthRate) ? rawParsedGrowthRate : 0;
	const isGrowthRateOutOfBounds = Number.isFinite(rawParsedGrowthRate) && (rawParsedGrowthRate < -99.99 || rawParsedGrowthRate > 1e3);
	const duration = Math.max(1, Math.min(365, parseInt(durationInput, 10) || 1));
	const regularDeposit = Math.max(0, currency === "IDR" ? Math.round(parseFloat(depositInput) || 0) : parseFloat(depositInput) || 0);
	const activeSettings = (0, import_react.useMemo)(() => {
		let symbol = "$";
		if (currency === "IDR") symbol = "Rp";
		if (currency === "EUR") symbol = "€";
		return {
			...settings,
			currency,
			currencySymbol: symbol
		};
	}, [settings, currency]);
	const compoundingResult = (0, import_react.useMemo)(() => {
		return calculateCompoundingGrowth({
			startingCapital,
			growthRatePercent: growthRate,
			interval,
			duration,
			regularDeposit,
			depositTiming,
			mode: "compounding"
		});
	}, [
		startingCapital,
		growthRate,
		interval,
		duration,
		regularDeposit,
		depositTiming
	]);
	const withdrawnResult = (0, import_react.useMemo)(() => {
		return calculateCompoundingGrowth({
			startingCapital,
			growthRatePercent: growthRate,
			interval,
			duration,
			regularDeposit,
			depositTiming,
			mode: "fixed_withdrawn"
		});
	}, [
		startingCapital,
		growthRate,
		interval,
		duration,
		regularDeposit,
		depositTiming
	]);
	const intervalUnitLabel = interval === "daily" ? tr("Hari", "Day") : interval === "weekly" ? tr("Minggu", "Week") : tr("Bulan", "Month");
	const intervalReturnLabel = interval === "daily" ? tr("Target Return Harian (%)", "Daily Target Return (%)") : interval === "weekly" ? tr("Target Return Mingguan (%)", "Weekly Target Return (%)") : tr("Target Return Bulanan (%)", "Monthly Target Return (%)");
	const handleCapitalOrDepositInput = (rawVal, setter) => {
		if (rawVal === "") {
			setter("");
			return;
		}
		if (currency === "IDR") {
			setter(rawVal.replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, ""));
			return;
		}
		let cleaned = rawVal.replace(/,/g, ".").replace(/^0+(?=\d)/, "");
		cleaned = cleaned.replace(/[^0-9.]/g, "");
		const parts = cleaned.split(".");
		if (parts.length > 2) cleaned = `${parts[0]}.${parts.slice(1).join("")}`;
		setter(cleaned);
	};
	const handleCleanNumberInput = (val, setter, allowDecimal = true, allowNegative = false) => {
		if (val === "") {
			setter("");
			return;
		}
		if (allowNegative && (val === "-" || val === "-0" || val === "-.")) {
			setter(val);
			return;
		}
		const isNeg = allowNegative && val.startsWith("-");
		let cleaned = (isNeg ? val.slice(1) : val).replace(/,/g, ".").replace(/^0+(?=\d)/, "");
		if (!allowDecimal) cleaned = cleaned.replace(/[^0-9]/g, "");
		else {
			cleaned = cleaned.replace(/[^0-9.]/g, "");
			const parts = cleaned.split(".");
			if (parts.length > 2) cleaned = `${parts[0]}.${parts.slice(1).join("")}`;
		}
		setter(isNeg ? `-${cleaned}` : cleaned);
	};
	const formatSignedCurrency = (amount) => {
		if (amount > 0) return `+${formatCurrency(amount, activeSettings)}`;
		if (amount < 0) return `-${formatCurrency(Math.abs(amount), activeSettings)}`;
		return formatCurrency(0, activeSettings);
	};
	const formatSignedPercent = (pct) => {
		if (pct > 0) return `+${pct.toFixed(2)}%`;
		return `${pct.toFixed(2)}%`;
	};
	const crossCurrencyHint = (0, import_react.useMemo)(() => {
		const rate = effectiveRate > 0 ? effectiveRate : 16250;
		if (currency === "IDR") return `≈ $${(startingCapital / rate).toLocaleString("en-US", {
			minimumFractionDigits: 2,
			maximumFractionDigits: 2
		})} USD (${tr("Kurs", "Rate")} Rp ${Math.round(rate).toLocaleString("id-ID")})`;
		if (currency === "USD") return `≈ Rp ${Math.round(startingCapital * rate).toLocaleString("id-ID")} (${tr("Kurs", "Rate")} Rp ${Math.round(rate).toLocaleString("id-ID")})`;
		return null;
	}, [
		currency,
		startingCapital,
		effectiveRate,
		tr
	]);
	const compoundingAdvantageAmount = compoundingResult.combinedTotalWealth - withdrawnResult.combinedTotalWealth;
	const compoundingAdvantagePercent = compoundingResult.totalContributedCapital > 0 ? compoundingAdvantageAmount / compoundingResult.totalContributedCapital * 100 : 0;
	const fixedPeriodProfit = withdrawnResult.steps.length > 0 ? withdrawnResult.steps[0].growthProfit : 0;
	const totalPages = Math.max(1, Math.ceil(compoundingResult.steps.length / rowsPerPage));
	const startIdx = (tablePage - 1) * rowsPerPage;
	const paginatedCompSteps = compoundingResult.steps.slice(startIdx, startIdx + rowsPerPage);
	const chartHeight = 235;
	const chartWidth = 720;
	const padding = {
		top: 22,
		right: 24,
		bottom: 30,
		left: 86
	};
	const innerWidth = chartWidth - padding.left - padding.right;
	const innerHeight = chartHeight - padding.top - padding.bottom;
	const allPlottedValues = [
		startingCapital,
		...compoundingResult.steps.map((s) => s.endBalance),
		...withdrawnResult.steps.map((s) => s.endBalance),
		...withdrawnResult.steps.map((s) => s.combinedWealth)
	];
	const maxBalance = Math.max(...allPlottedValues, 1);
	const minBalance = Math.min(...allPlottedValues);
	const getY = (val) => {
		if (maxBalance === minBalance) return padding.top + innerHeight / 2;
		const norm = (val - minBalance) / (maxBalance - minBalance);
		return padding.top + innerHeight - norm * innerHeight;
	};
	const getX = (idx, total) => {
		if (total <= 1) return padding.left;
		return padding.left + idx / (total - 1) * innerWidth;
	};
	const totalPoints = compoundingResult.steps.length + 1;
	const points = [{
		x: getX(0, totalPoints),
		compY: getY(startingCapital),
		fixedWealthY: getY(startingCapital),
		fixedBalY: getY(startingCapital),
		period: 0
	}, ...compoundingResult.steps.map((s, idx) => {
		const wStep = withdrawnResult.steps[idx];
		return {
			x: getX(idx + 1, totalPoints),
			compY: getY(s.endBalance),
			fixedWealthY: getY(wStep ? wStep.combinedWealth : startingCapital),
			fixedBalY: getY(wStep ? wStep.endBalance : startingCapital),
			period: s.period
		};
	})];
	const compLinePath = points.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.compY.toFixed(1)}`).join(" ");
	const compAreaPath = `${compLinePath} L ${points[points.length - 1].x.toFixed(1)} ${chartHeight - padding.bottom} L ${points[0].x.toFixed(1)} ${chartHeight - padding.bottom} Z`;
	const fixedWealthLinePath = points.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.fixedWealthY.toFixed(1)}`).join(" ");
	const fixedBalanceLinePath = points.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.fixedBalY.toFixed(1)}`).join(" ");
	const primaryStrokeColor = compoundingResult.clampedGrowthRatePercent < 0 ? "#E05260" : "#00A878";
	const capitalPresets = currency === "IDR" ? CAPITAL_PRESETS_IDR$2 : CAPITAL_PRESETS_USD$2;
	const step1Comp = compoundingResult.steps[0];
	const step2Comp = compoundingResult.steps[1];
	const step1Fixed = withdrawnResult.steps[0];
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6 pt-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E4E4E7] dark:border-[#20252D]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7]",
							children: tr("Simulator Compounding", "Compounding Simulator")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-[#526071] dark:text-[#929BA9] mt-0.5",
							children: tr("Proyeksi pertumbuhan modal (Compounding vs Saldo Tetap / Tarik Profit) dalam USD & IDR", "Capital growth projection (Compounding vs Fixed Balance / Profit Withdrawal) in USD & IDR")
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "inline-flex items-center p-0.5 rounded-full bg-[#F4F4F5] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D]",
								children: [
									"USD",
									"IDR",
									"EUR"
								].map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => handleCurrencySwitch(c),
									className: `px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${currency === c ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
									children: c === "IDR" ? "IDR (Rp)" : c === "USD" ? "USD ($)" : "EUR (€)"
								}, c))
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => {
									setStartingCapitalInput(String(liveAccountBalanceInSelectedCurrency));
									setTablePage(1);
								},
								className: "px-3.5 py-1.5 rounded-full border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] hover:border-[#0F172A]/45 dark:hover:border-white/45 text-xs font-medium text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none transition-colors font-mono-numbers tabular-nums cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
								children: [
									tr("Gunakan Saldo Akun", "Use Account Balance"),
									" (",
									formatCurrency(liveAccountBalanceInSelectedCurrency, activeSettings),
									")"
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "sm:col-span-2 lg:col-span-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between mb-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
											children: [
												tr("Modal Awal", "Initial Capital"),
												" (",
												activeSettings.currencySymbol,
												")"
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => handleCurrencySwitch(currency === "IDR" ? "USD" : "IDR"),
											className: "inline-flex items-center gap-1 text-[10px] font-semibold text-[#0F172A] dark:text-[#F2F4F7] hover:underline cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
											title: tr("Ubah mata uang dan konversi otomatis", "Switch currency and convert automatically"),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRightLeft, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												tr("Ke", "To"),
												" ",
												currency === "IDR" ? "USD" : "IDR"
											] })]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold font-mono-numbers text-[#526071] dark:text-[#929BA9] pointer-events-none",
											children: activeSettings.currencySymbol
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											inputMode: "decimal",
											value: formatCapitalInputForDisplay(startingCapitalInput, currency),
											onChange: (e) => {
												handleCapitalOrDepositInput(e.target.value, setStartingCapitalInput);
												setTablePage(1);
											},
											className: `w-full rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none ${currency === "IDR" ? "pl-9" : "pl-7"} pr-3.5 py-2.5 text-sm font-semibold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus:outline-none transition-colors`,
											placeholder: currency === "IDR" ? "10.000.000" : "1000"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex flex-wrap items-center gap-1 mt-2",
										children: capitalPresets.map((preset) => {
											const isSelected = Math.abs(startingCapital - preset.value) < .01;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => {
													setStartingCapitalInput(String(preset.value));
													setTablePage(1);
												},
												className: `px-2.5 py-0.5 rounded-full text-[10px] font-mono-numbers tabular-nums transition-colors border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${isSelected ? "bg-[#0F172A] text-white border-[#0F172A] dark:bg-white dark:text-[#050607] dark:border-white" : "bg-transparent text-[#526071] dark:text-[#929BA9] border-[#E4E4E7] dark:border-[#20252D] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
												children: preset.label
											}, preset.label);
										})
									}),
									crossCurrencyHint && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] mt-1.5",
										children: crossCurrencyHint
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between mb-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
										children: intervalReturnLabel
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
										value: interval,
										onChange: (e) => {
											setInterval(e.target.value);
											setTablePage(1);
										},
										className: "bg-transparent text-[11px] font-semibold text-[#0F172A] dark:text-[#F2F4F7] focus:outline-none cursor-pointer rounded",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "monthly",
												className: "bg-white dark:bg-[#101318] text-[#0F172A] dark:text-[#F2F4F7]",
												children: tr("Per Bulan", "Monthly")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "weekly",
												className: "bg-white dark:bg-[#101318] text-[#0F172A] dark:text-[#F2F4F7]",
												children: tr("Per Minggu", "Weekly")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "daily",
												className: "bg-white dark:bg-[#101318] text-[#0F172A] dark:text-[#F2F4F7]",
												children: tr("Per Hari", "Daily")
											})
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										inputMode: "decimal",
										value: growthRateInput,
										onChange: (e) => handleCleanNumberInput(e.target.value, setGrowthRateInput, true, true),
										className: "w-full rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none px-3.5 pr-8 py-2.5 text-sm font-semibold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus:outline-none transition-colors",
										placeholder: "5"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono-numbers text-[#526071] dark:text-[#929BA9] pointer-events-none",
										children: "%"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] mt-1.5",
									children: [
										tr("Profit periode ke-1", "1st period profit"),
										": ",
										formatSignedCurrency(step1Comp ? step1Comp.growthProfit : 0)
									]
								})
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between mb-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
										children: [
											tr("Durasi", "Duration"),
											" (",
											intervalUnitLabel,
											")"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex items-center gap-1",
										children: DURATION_PRESETS.slice(0, 4).map((p) => {
											const isActive = interval === p.interval && durationInput === p.duration;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => {
													setInterval(p.interval);
													setDurationInput(p.duration);
													setTablePage(1);
												},
												className: `px-2.5 py-0.5 rounded-full text-[10px] font-mono-numbers tabular-nums transition-colors border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${isActive ? "bg-[#0F172A] text-white border-[#0F172A] dark:bg-white dark:text-[#050607] dark:border-white font-semibold" : "bg-transparent text-[#526071] dark:text-[#929BA9] border-transparent hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
												children: tr(p.shortLabelId, p.shortLabelEn)
											}, p.labelId);
										})
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: "1",
									min: "1",
									max: "365",
									value: durationInput,
									onChange: (e) => {
										handleCleanNumberInput(e.target.value, setDurationInput, false);
										setTablePage(1);
									},
									className: "w-full rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none px-3.5 py-2.5 text-sm font-semibold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus:outline-none transition-colors",
									placeholder: "12"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] text-[#526071] dark:text-[#929BA9] mt-1.5",
									children: tr(`Simulasi selama ${duration} ${intervalUnitLabel.toLowerCase()} ke depan`, `Simulated over the next ${duration} ${intervalUnitLabel.toLowerCase()}${duration > 1 ? "s" : ""}`)
								})
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col justify-between gap-2",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
											children: tr("Setoran Tambahan", "Recurring Deposit")
										}), regularDeposit > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => {
												setDepositInput("0");
												setShowAdvancedDeposit(false);
											},
											className: "text-[10px] text-[#E11D48] dark:text-[#E05260] hover:underline cursor-pointer",
											children: tr("Reset Deposit", "Reset Deposit")
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setShowAdvancedDeposit((prev) => !prev),
										className: `w-full rounded-full border px-4 py-2.5 text-xs font-semibold shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none transition-colors flex items-center justify-between cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${showAdvancedDeposit || regularDeposit > 0 ? "bg-[#F4F4F5] dark:bg-[#161A22] border-[#0F172A]/45 dark:border-white/45 text-[#0F172A] dark:text-[#F2F4F7]" : "bg-white dark:bg-[#101318] border-[#E4E4E7] dark:border-[#20252D] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "truncate font-mono-numbers tabular-nums",
											children: regularDeposit > 0 ? `+${formatCurrency(regularDeposit, activeSettings)} / ${intervalUnitLabel}` : tr("+ Tambah Deposit Rutin (Opsional)", "+ Add Recurring Deposit (Optional)")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: `w-3.5 h-3.5 shrink-0 transition-transform ${showAdvancedDeposit ? "rotate-180" : ""}` })]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] text-[#526071] dark:text-[#929BA9]",
										children: regularDeposit > 0 ? `${tr("Total setoran", "Total deposits")}: ${formatCurrency(compoundingResult.totalDeposits, activeSettings)}` : tr("Tanpa deposit tambahan per periode", "No additional deposit per period")
									})
								]
							})
						]
					}),
					(showAdvancedDeposit || regularDeposit > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-4 rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none grid grid-cols-1 sm:grid-cols-2 gap-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
							className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
							children: [
								tr(`Deposit Rutin per ${intervalUnitLabel}`, `Recurring Deposit per ${intervalUnitLabel}`),
								" (",
								activeSettings.currencySymbol,
								")"
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "relative",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold font-mono-numbers text-[#526071] dark:text-[#929BA9] pointer-events-none",
								children: activeSettings.currencySymbol
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "text",
								inputMode: "decimal",
								value: formatCapitalInputForDisplay(depositInput, currency),
								onChange: (e) => handleCapitalOrDepositInput(e.target.value, setDepositInput),
								className: `w-full rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] ${currency === "IDR" ? "pl-9" : "pl-7"} pr-3.5 py-2 text-sm font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus:outline-none transition-colors`,
								placeholder: "0"
							})]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
							className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
							children: tr("Waktu Setor Deposit (Mode Compounding)", "Deposit Timing (Compounding Mode)")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setDepositTiming("end_of_period"),
								className: `py-2 px-3 rounded-full border text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${depositTiming === "end_of_period" ? "bg-[#0F172A] text-white border-[#0F172A] dark:bg-white dark:text-[#050607] dark:border-white" : "bg-[#FAFAFA] dark:bg-[#0B0E13] text-[#526071] dark:text-[#929BA9] border-[#E4E4E7] dark:border-[#20252D]"}`,
								children: tr("Akhir Periode", "End of Period")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setDepositTiming("start_of_period"),
								className: `py-2 px-3 rounded-full border text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${depositTiming === "start_of_period" ? "bg-[#0F172A] text-white border-[#0F172A] dark:bg-white dark:text-[#050607] dark:border-white" : "bg-[#FAFAFA] dark:bg-[#0B0E13] text-[#526071] dark:text-[#929BA9] border-[#E4E4E7] dark:border-[#20252D]"}`,
								children: tr("Awal Periode", "Start of Period")
							})]
						})] })]
					}),
					isGrowthRateOutOfBounds && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-3 rounded-xl bg-[#D97706]/10 dark:bg-[#F59E0B]/10 border border-[#D97706]/25 dark:border-[#F59E0B]/25 text-[#D97706] dark:text-[#F59E0B] text-xs flex items-start gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr(`Persentase return dibatasi pada rentang matematis (-99.99% s/d +1000%). Nilai yang digunakan: ${compoundingResult.clampedGrowthRatePercent}%.`, `Return percentage is bounded within mathematical limits (-99.99% to +1000%). Applied value: ${compoundingResult.clampedGrowthRatePercent}%.`) })]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pt-5 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 lg:grid-cols-2 gap-4",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-4 rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none space-y-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-2 pb-3 border-b border-[#E4E4E7] dark:border-[#20252D]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-bold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7] block",
									children: tr("Skenario 1: Mode Compounding", "Scenario 1: Compounding Mode")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-[#526071] dark:text-[#929BA9] mt-1",
									children: tr(`Profit tidak ditarik — langsung digabung ke modal ${intervalUnitLabel.toLowerCase()} berikutnya (bunga berbunga).`, `Profits are not withdrawn — reinvested directly into the next ${intervalUnitLabel.toLowerCase()}'s principal.`)
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7] shrink-0",
									children: tr("Profit Digulung", "Reinvested")
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[11px] text-[#526071] dark:text-[#929BA9] block mb-1",
										children: [
											tr("Saldo Akhir Akun", "Ending Account Balance"),
											" (",
											duration,
											" ",
											intervalUnitLabel,
											")"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-lg sm:text-xl font-bold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
										children: formatCurrency(compoundingResult.endingBalance, activeSettings)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] block mt-0.5",
										children: [
											tr("Modal Awal", "Initial Capital"),
											": ",
											formatCurrency(startingCapital, activeSettings)
										]
									})
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] text-[#526071] dark:text-[#929BA9] block mb-1",
										children: tr("Total Profit Compound", "Total Compounded Profit")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: `text-lg sm:text-xl font-bold font-mono-numbers tabular-nums ${compoundingResult.pureGrowthProfit >= 0 ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
										children: formatSignedCurrency(compoundingResult.pureGrowthProfit)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] block mt-0.5",
										children: [
											tr("Pertumbuhan", "Total Growth"),
											": ",
											formatSignedPercent(compoundingResult.profitToTotalContributedPercent)
										]
									})
								] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pt-2.5 border-t border-[#E4E4E7] dark:border-[#20252D] flex items-center justify-between text-[11px] text-[#526071] dark:text-[#929BA9]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr(`Alur Profit per ${intervalUnitLabel}:`, `Profit Flow per ${intervalUnitLabel}:`) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
									children: [
										step1Comp ? formatSignedCurrency(step1Comp.growthProfit) : "0",
										step2Comp ? ` → ${formatSignedCurrency(step2Comp.growthProfit)} → ...` : "",
										" (",
										tr("Makin Besar", "Growing"),
										")"
									]
								})]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-4 rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none space-y-3.5",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-start justify-between gap-2 pb-3 border-b border-[#E4E4E7] dark:border-[#20252D]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-bold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7] block",
									children: tr("Skenario 2: Mode Saldo Tetap", "Scenario 2: Fixed Balance Mode")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[11px] text-[#526071] dark:text-[#929BA9] mt-1",
									children: tr(`Profit selalu ditarik keluar setiap akhir ${intervalUnitLabel.toLowerCase()} — modal di akun dijaga tetap.`, `Profits are withdrawn at the end of every ${intervalUnitLabel.toLowerCase()} — principal in account stays constant.`)
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-semibold uppercase tracking-wider text-[#059669] dark:text-[#00A878] shrink-0",
									children: tr("Profit Ditarik", "Withdrawn")
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-3 gap-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] text-[#526071] dark:text-[#929BA9] block mb-1",
											children: tr("Saldo Tetap di Akun", "Fixed Account Balance")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-sm sm:text-base font-bold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
											children: formatCurrency(withdrawnResult.endingBalance, activeSettings)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[10px] text-[#526071] dark:text-[#929BA9] block mt-0.5",
											children: tr("Modal tidak berubah", "Principal unchanged")
										})
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] text-[#526071] dark:text-[#929BA9] block mb-1",
											children: tr("Total Profit Ditarik", "Total Withdrawn Profit")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: `text-sm sm:text-base font-bold font-mono-numbers tabular-nums ${withdrawnResult.totalWithdrawnProfit >= 0 ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
											children: formatSignedCurrency(withdrawnResult.totalWithdrawnProfit)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] block mt-0.5",
											children: [
												duration,
												"x ",
												tr("tarik", "withdrawals"),
												" @ ",
												formatCurrency(Math.max(0, fixedPeriodProfit), activeSettings)
											]
										})
									] }),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[11px] text-[#526071] dark:text-[#929BA9] block mb-1",
											children: tr("Total Hasil Gabungan", "Combined Total Wealth")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "text-sm sm:text-base font-bold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
											children: formatCurrency(withdrawnResult.combinedTotalWealth, activeSettings)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-[10px] text-[#526071] dark:text-[#929BA9] block mt-0.5",
											children: tr("Saldo Akun + Tarik", "Account + Withdrawn")
										})
									] })
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pt-2.5 border-t border-[#E4E4E7] dark:border-[#20252D] flex items-center justify-between text-[11px] text-[#526071] dark:text-[#929BA9]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr(`Alur Profit per ${intervalUnitLabel}:`, `Profit Flow per ${intervalUnitLabel}:`) }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
									children: tr(`Tetap ${step1Fixed ? formatSignedCurrency(step1Fixed.growthProfit) : "0"} setiap ${intervalUnitLabel.toLowerCase()}`, `Constant ${step1Fixed ? formatSignedCurrency(step1Fixed.growthProfit) : "0"} each ${intervalUnitLabel.toLowerCase()}`)
								})]
							})
						]
					})]
				}), compoundingAdvantageAmount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "px-4 py-3 rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
						className: "text-[#526071] dark:text-[#929BA9]",
						children: tr(`Keunggulan Mode Compounding dibanding Saldo Tetap setelah ${duration} ${intervalUnitLabel.toLowerCase()}:`, `Compounding Mode advantage over Fixed Balance after ${duration} ${intervalUnitLabel.toLowerCase()}${duration > 1 ? "s" : ""}:`)
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
						className: "font-mono-numbers tabular-nums font-bold text-[#059669] dark:text-[#00A878]",
						children: [
							"+",
							formatCurrency(compoundingAdvantageAmount, activeSettings),
							" ",
							tr("lebih besar", "higher"),
							" (",
							formatSignedPercent(compoundingAdvantagePercent),
							")"
						]
					})]
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pt-5 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-4",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col lg:flex-row lg:items-center justify-between gap-2",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
						className: "text-xs font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7]",
						children: tr("Grafik Proyeksi Pertumbuhan", "Growth Projection Chart")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-[11px] text-[#526071] dark:text-[#929BA9] mt-0.5",
						children: tr("Perbandingan kurva eksponensial Compounding vs garis lurus Saldo Tetap", "Comparison of exponential Compounding curve vs linear Fixed Balance growth")
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-wrap items-center gap-4 text-[11px]",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5 text-[#0F172A] dark:text-[#F2F4F7] font-medium",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "h-0.5 w-3.5 inline-block",
									style: { backgroundColor: primaryStrokeColor }
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									tr("Saldo Compounding", "Compounding Balance"),
									" (",
									formatCurrency(compoundingResult.endingBalance, activeSettings),
									")"
								] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5 text-[#526071] dark:text-[#929BA9]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-0.5 w-3.5 bg-[#059669] dark:bg-[#00A878] inline-block" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									tr("Total Hasil Tetap: Modal + Profit Ditarik", "Fixed Total Wealth: Principal + Withdrawn"),
									" (",
									formatCurrency(withdrawnResult.combinedTotalWealth, activeSettings),
									")"
								] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "inline-flex items-center gap-1.5 text-[#526071] dark:text-[#929BA9]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "h-0.5 w-3.5 bg-[#526071] dark:bg-[#929BA9] inline-block opacity-70" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									tr("Saldo Tetap di Akun", "Fixed Account Balance"),
									" (",
									formatCurrency(withdrawnResult.endingBalance, activeSettings),
									")"
								] })]
							})
						]
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
					className: "w-full overflow-x-auto",
					children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "min-w-[540px] h-[235px]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
							viewBox: `0 0 ${chartWidth} ${chartHeight}`,
							className: "w-full h-full",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("defs", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", {
									id: "compGrowthGrad",
									x1: "0",
									y1: "0",
									x2: "0",
									y2: "1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
										offset: "0%",
										stopColor: primaryStrokeColor,
										stopOpacity: "0.16"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
										offset: "100%",
										stopColor: primaryStrokeColor,
										stopOpacity: "0.0"
									})]
								}) }),
								[
									0,
									.25,
									.5,
									.75,
									1
								].map((pct) => {
									const y = padding.top + pct * innerHeight;
									const val = maxBalance - pct * (maxBalance - minBalance);
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
										x1: padding.left,
										y1: y,
										x2: chartWidth - padding.right,
										y2: y,
										className: "stroke-[#E4E4E7] dark:stroke-[#20252D]",
										strokeDasharray: "4 4"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
										x: padding.left - 8,
										y: y + 4,
										fill: "#929BA9",
										fontSize: "10",
										textAnchor: "end",
										fontFamily: "var(--font-sans)",
										className: "tabular-nums",
										children: formatAxisValue$1(val, currency)
									})] }, pct);
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
									d: compAreaPath,
									fill: "url(#compGrowthGrad)"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
									d: fixedBalanceLinePath,
									fill: "none",
									stroke: "#526071",
									strokeWidth: "1.25",
									strokeDasharray: "2 3",
									strokeOpacity: "0.7"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
									d: fixedWealthLinePath,
									fill: "none",
									stroke: "#00A878",
									strokeWidth: "1.75",
									strokeDasharray: "5 4",
									strokeLinecap: "round",
									strokeLinejoin: "round"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
									d: compLinePath,
									fill: "none",
									stroke: primaryStrokeColor,
									strokeWidth: "2.25",
									strokeLinecap: "round",
									strokeLinejoin: "round"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("text", {
									x: padding.left,
									y: 229,
									fill: "#929BA9",
									fontSize: "10",
									fontFamily: "var(--font-sans)",
									className: "tabular-nums",
									children: [
										tr("Awal", "Start"),
										" (",
										intervalUnitLabel,
										" 0)"
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("text", {
									x: padding.left + innerWidth / 2,
									y: 229,
									fill: "#929BA9",
									fontSize: "10",
									textAnchor: "middle",
									fontFamily: "var(--font-sans)",
									className: "tabular-nums",
									children: [
										intervalUnitLabel,
										" ",
										Math.max(1, Math.round(duration / 2))
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("text", {
									x: chartWidth - padding.right,
									y: 229,
									fill: "#929BA9",
									fontSize: "10",
									textAnchor: "end",
									fontFamily: "var(--font-sans)",
									className: "tabular-nums",
									children: [
										intervalUnitLabel,
										" ",
										duration
									]
								})
							]
						})
					})
				})]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pt-5 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-xs font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7]",
								children: tr(`Tabel Rincian Proyeksi per ${intervalUnitLabel}`, `Projection Breakdown per ${intervalUnitLabel}`)
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setShowReadingGuide((prev) => !prev),
								className: "inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-medium bg-white dark:bg-[#101318] text-[#0F172A] dark:text-[#F2F4F7] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleQuestionMark, { className: "w-3 h-3 text-[#526071] dark:text-[#929BA9]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showReadingGuide ? tr("Tutup Panduan Baca", "Hide Reading Guide") : tr("Cara Membaca Tabel", "How to Read Table") })]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "inline-flex items-center p-0.5 rounded-full bg-[#F4F4F5] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] self-start sm:self-auto",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setTableViewMode("comparison"),
									className: `px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${tableViewMode === "comparison" ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
									children: tr("Perbandingan", "Comparison")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setTableViewMode("compounding_only"),
									className: `px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${tableViewMode === "compounding_only" ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
									children: tr("Fokus Compound", "Compounding Only")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setTableViewMode("fixed_only"),
									className: `px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${tableViewMode === "fixed_only" ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
									children: tr("Fokus Saldo Tetap", "Fixed Balance Only")
								})
							]
						})]
					}),
					showReadingGuide && step1Comp && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-4 rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none space-y-3 text-xs",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
							children: tr(`Cara Membaca Perbandingan Simulasi Ini (Modal Awal ${formatCurrency(startingCapital, activeSettings)}, Return ${compoundingResult.clampedGrowthRatePercent}% per ${intervalUnitLabel.toLowerCase()}):`, `How to Read This Simulation Comparison (Initial Capital ${formatCurrency(startingCapital, activeSettings)}, Return ${compoundingResult.clampedGrowthRatePercent}% per ${intervalUnitLabel.toLowerCase()}):`)
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 md:grid-cols-2 gap-4 text-[11px] text-[#526071] dark:text-[#929BA9] leading-relaxed text-editorial-justify",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "border-l-2 border-[#0F172A] dark:border-[#F2F4F7] pl-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-[#0F172A] dark:text-[#F2F4F7] block mb-1 text-left",
										children: tr("1. Kolom Skenario Compounding (Gulung Modal)", "1. Compounding Scenario Columns (Reinvested Profit)")
									}),
									tr(`Pada ${intervalUnitLabel} 1, modal ${formatCurrency(step1Comp.startBalance, activeSettings)} menghasilkan profit ${formatSignedCurrency(step1Comp.growthProfit)} sehingga Saldo Akhir menjadi ${formatCurrency(step1Comp.endBalance, activeSettings)}.`, `In ${intervalUnitLabel} 1, principal ${formatCurrency(step1Comp.startBalance, activeSettings)} generates ${formatSignedCurrency(step1Comp.growthProfit)} profit, bringing Ending Balance to ${formatCurrency(step1Comp.endBalance, activeSettings)}.`),
									step2Comp && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [" ", tr(`Pada ${intervalUnitLabel} 2, profit ${compoundingResult.clampedGrowthRatePercent}% dihitung dari saldo baru ${formatCurrency(step2Comp.startBalance, activeSettings)} (bukan modal awal lagi), menghasilkan ${formatSignedCurrency(step2Comp.growthProfit)} → Saldo naik ke ${formatCurrency(step2Comp.endBalance, activeSettings)}.`, `In ${intervalUnitLabel} 2, the ${compoundingResult.clampedGrowthRatePercent}% return is calculated from the new balance ${formatCurrency(step2Comp.startBalance, activeSettings)} (not the initial principal), generating ${formatSignedCurrency(step2Comp.growthProfit)} → Balance rises to ${formatCurrency(step2Comp.endBalance, activeSettings)}.`)] })
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "border-l-2 border-[#059669] dark:border-[#00A878] pl-3",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "font-semibold text-[#059669] dark:text-[#00A878] block mb-1 text-left",
										children: tr("2. Kolom Skenario Saldo Tetap (Tarik Profit)", "2. Fixed Balance Scenario Columns (Withdrawn Profit)")
									}),
									tr(`Setiap akhir ${intervalUnitLabel.toLowerCase()}, profit sebesar ${formatSignedCurrency(step1Fixed ? step1Fixed.growthProfit : 0)} langsung ditarik ke rekening bank. Akibatnya:`, `At the end of every ${intervalUnitLabel.toLowerCase()}, the ${formatSignedCurrency(step1Fixed ? step1Fixed.growthProfit : 0)} profit is withdrawn to your bank account. As a result:`),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("ul", {
										className: "list-disc list-inside mt-1 space-y-0.5",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: tr(`Saldo di Akun tetap ${formatCurrency(step1Fixed ? step1Fixed.endBalance : startingCapital, activeSettings)}.`, `Account Balance remains fixed at ${formatCurrency(step1Fixed ? step1Fixed.endBalance : startingCapital, activeSettings)}.`) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: tr(`Tarik Kumulatif adalah total uang profit yang sudah Anda kantongi sejak ${intervalUnitLabel} 1.`, `Cumulative Withdrawn is the total profit pocketed since ${intervalUnitLabel} 1.`) }),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("li", { children: tr("Total Hasil = Saldo di Akun + Total Profit yang sudah ditarik.", "Combined Total = Account Balance + Total Withdrawn Profit.") })
										]
									})
								]
							})]
						})]
					}),
					tableViewMode === "comparison" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto rounded-xl border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left text-xs text-[#0F172A] dark:text-[#F2F4F7]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("thead", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "border-b border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0E13] text-[10px] font-bold uppercase tracking-wider",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 px-3 text-[#526071] dark:text-[#929BA9] border-r border-[#E4E4E7] dark:border-[#20252D]",
										children: tr("Periode", "Period")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										colSpan: 3,
										className: "py-2 px-3 text-[#0F172A] dark:text-[#F2F4F7] border-r border-[#E4E4E7] dark:border-[#20252D]",
										children: tr("Skenario 1: Compounding (Profit Digulung)", "Scenario 1: Compounding (Reinvested Profit)")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										colSpan: 3,
										className: "py-2 px-3 text-[#059669] dark:text-[#00A878] border-r border-[#E4E4E7] dark:border-[#20252D]",
										children: tr("Skenario 2: Saldo Tetap (Profit Ditarik)", "Scenario 2: Fixed Balance (Withdrawn Profit)")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2 px-3 text-[#0F172A] dark:text-[#F2F4F7]",
										children: tr("Selisih", "Difference")
									})
								]
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
								className: "border-b border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0E13] text-[11px] uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 border-r border-[#E4E4E7] dark:border-[#20252D]",
										children: intervalUnitLabel
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 font-mono-numbers",
										children: tr("Modal Awal", "Start Balance")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 font-mono-numbers",
										children: tr(`Profit ${intervalUnitLabel} Ini`, `Period Profit`)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 font-mono-numbers border-r border-[#E4E4E7] dark:border-[#20252D]",
										children: tr("Saldo Akhir", "End Balance")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 font-mono-numbers",
										children: tr("Saldo di Akun", "Account Balance")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 font-mono-numbers",
										children: tr("Tarik Kumulatif", "Cum. Withdrawn")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 font-mono-numbers border-r border-[#E4E4E7] dark:border-[#20252D]",
										children: tr("Total Hasil", "Combined Total")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 font-mono-numbers",
										children: tr("Efek Compound", "Compound Advantage")
									})
								]
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D] font-mono-numbers tabular-nums",
								children: paginatedCompSteps.map((cStep, idx) => {
									const globalIdx = startIdx + idx;
									const wStep = withdrawnResult.steps[globalIdx];
									const fixedTotal = wStep ? wStep.combinedWealth : startingCapital;
									const diff = cStep.combinedWealth - fixedTotal;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "hover:bg-[#FAFAFA] dark:hover:bg-[#161A22] transition-colors",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-2.5 px-3 font-sans font-semibold text-[#526071] dark:text-[#929BA9] border-r border-[#E4E4E7] dark:border-[#20252D]",
												children: [
													intervalUnitLabel,
													" ",
													cStep.period
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2.5 px-3 text-[#526071] dark:text-[#929BA9]",
												children: formatCurrency(cStep.startBalance, activeSettings)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: `py-2.5 px-3 ${cStep.growthProfit >= 0 ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
												children: formatSignedCurrency(cStep.growthProfit)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2.5 px-3 font-bold text-[#0F172A] dark:text-[#F2F4F7] border-r border-[#E4E4E7] dark:border-[#20252D]",
												children: formatCurrency(cStep.endBalance, activeSettings)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2.5 px-3 text-[#526071] dark:text-[#929BA9]",
												children: formatCurrency(wStep ? wStep.endBalance : startingCapital, activeSettings)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: `py-2.5 px-3 ${(wStep?.cumulativeWithdrawnProfit ?? 0) >= 0 ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
												children: formatSignedCurrency(wStep ? wStep.cumulativeWithdrawnProfit : 0)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2.5 px-3 font-semibold text-[#0F172A] dark:text-[#F2F4F7] border-r border-[#E4E4E7] dark:border-[#20252D]",
												children: formatCurrency(fixedTotal, activeSettings)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: `py-2.5 px-3 font-semibold ${diff > 0 ? "text-[#059669] dark:text-[#00A878]" : diff < 0 ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#526071] dark:text-[#929BA9]"}`,
												children: formatSignedCurrency(diff)
											})
										]
									}, cStep.period);
								})
							})]
						})
					}),
					tableViewMode === "compounding_only" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto rounded-xl border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left text-xs text-[#0F172A] dark:text-[#F2F4F7]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								className: "border-b border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0E13] text-[11px] uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3",
										children: intervalUnitLabel
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 font-mono-numbers",
										children: tr("Modal Awal Periode", "Period Start Balance")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("th", {
										className: "py-2.5 px-3 font-mono-numbers",
										children: [
											tr("Profit Periode", "Period Profit"),
											" (",
											compoundingResult.clampedGrowthRatePercent,
											"%)"
										]
									}),
									regularDeposit > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 font-mono-numbers",
										children: tr("Deposit Rutin", "Recurring Deposit")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 font-mono-numbers",
										children: tr("Saldo Akhir Compound", "Compounded End Balance")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 font-mono-numbers",
										children: tr("Total Profit Kumulatif", "Cumulative Profit")
									})
								] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D] font-mono-numbers tabular-nums",
								children: paginatedCompSteps.map((cStep) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
									className: "hover:bg-[#FAFAFA] dark:hover:bg-[#161A22] transition-colors",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "py-2.5 px-3 font-sans font-semibold text-[#526071] dark:text-[#929BA9]",
											children: [
												intervalUnitLabel,
												" ",
												cStep.period
											]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2.5 px-3 text-[#526071] dark:text-[#929BA9]",
											children: formatCurrency(cStep.startBalance, activeSettings)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: `py-2.5 px-3 font-medium ${cStep.growthProfit >= 0 ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
											children: formatSignedCurrency(cStep.growthProfit)
										}),
										regularDeposit > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
											className: "py-2.5 px-3 text-[#526071] dark:text-[#929BA9]",
											children: ["+", formatCurrency(cStep.deposit, activeSettings)]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2.5 px-3 font-bold text-[#0F172A] dark:text-[#F2F4F7]",
											children: formatCurrency(cStep.endBalance, activeSettings)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: `py-2.5 px-3 font-semibold ${cStep.cumulativeProfit >= 0 ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
											children: formatSignedCurrency(cStep.cumulativeProfit)
										})
									]
								}, cStep.period))
							})]
						})
					}),
					tableViewMode === "fixed_only" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "overflow-x-auto rounded-xl border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left text-xs text-[#0F172A] dark:text-[#F2F4F7]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								className: "border-b border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0E13] text-[11px] uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3",
										children: intervalUnitLabel
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 font-mono-numbers",
										children: tr("Saldo Tetap di Akun", "Fixed Account Balance")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 font-mono-numbers",
										children: tr(`Profit Ditarik ${intervalUnitLabel} Ini`, `Profit Withdrawn This ${intervalUnitLabel}`)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 font-mono-numbers",
										children: tr("Akumulasi Profit Ditarik (Di Bank)", "Cumulative Withdrawn Profit (Bank)")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 font-mono-numbers",
										children: tr("Total Hasil (Saldo Akun + Profit Ditarik)", "Combined Total (Account + Withdrawn)")
									})
								] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D] font-mono-numbers tabular-nums",
								children: paginatedCompSteps.map((cStep, idx) => {
									const globalIdx = startIdx + idx;
									const wStep = withdrawnResult.steps[globalIdx];
									if (!wStep) return null;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "hover:bg-[#FAFAFA] dark:hover:bg-[#161A22] transition-colors",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-2.5 px-3 font-sans font-semibold text-[#526071] dark:text-[#929BA9]",
												children: [
													intervalUnitLabel,
													" ",
													wStep.period
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2.5 px-3 text-[#526071] dark:text-[#929BA9]",
												children: formatCurrency(wStep.endBalance, activeSettings)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: `py-2.5 px-3 ${wStep.withdrawnProfit >= 0 ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
												children: formatSignedCurrency(wStep.withdrawnProfit)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: `py-2.5 px-3 font-semibold ${wStep.cumulativeWithdrawnProfit >= 0 ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
												children: formatSignedCurrency(wStep.cumulativeWithdrawnProfit)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2.5 px-3 font-bold text-[#0F172A] dark:text-[#F2F4F7]",
												children: formatCurrency(wStep.combinedWealth, activeSettings)
											})
										]
									}, wStep.period);
								})
							})]
						})
					}),
					totalPages > 1 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex items-center justify-between pt-3 border-t border-[#E4E4E7] dark:border-[#20252D] text-xs",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setTablePage((p) => Math.max(1, p - 1)),
								disabled: tablePage <= 1,
								className: "px-4 py-1.5 rounded-full border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none disabled:opacity-40 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
								children: tr("Sebelumnya", "Previous")
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
								className: "font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
								children: [
									tr("Halaman", "Page"),
									" ",
									tablePage,
									" ",
									tr("dari", "of"),
									" ",
									totalPages,
									" (",
									compoundingResult.steps.length,
									" ",
									intervalUnitLabel,
									")"
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => setTablePage((p) => Math.min(totalPages, p + 1)),
								disabled: tablePage >= totalPages,
								className: "px-4 py-1.5 rounded-full border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none disabled:opacity-40 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
								children: tr("Berikutnya", "Next")
							})
						]
					})
				]
			})
		]
	});
};
// src/components/risk/TradeSimulationTab.tsx
var CAPITAL_PRESETS_USD$1 = [
	{
		label: "$100",
		value: 100
	},
	{
		label: "$500",
		value: 500
	},
	{
		label: "$1,000",
		value: 1e3
	},
	{
		label: "$2,500",
		value: 2500
	},
	{
		label: "$5,000",
		value: 5e3
	},
	{
		label: "$10,000",
		value: 1e4
	}
];
var CAPITAL_PRESETS_IDR$1 = [
	{
		label: "Rp 1 Jt",
		value: 1e6
	},
	{
		label: "Rp 5 Jt",
		value: 5e6
	},
	{
		label: "Rp 10 Jt",
		value: 1e7
	},
	{
		label: "Rp 25 Jt",
		value: 25e6
	},
	{
		label: "Rp 50 Jt",
		value: 5e7
	},
	{
		label: "Rp 100 Jt",
		value: 1e8
	}
];
/**
* Formats integer/decimal strings with Indonesian thousand dots when currency is IDR,
* e.g. "10000000" -> "10.000.000" so users can read and type Rupiah amounts effortlessly.
*/
function formatMoneyInputForDisplay$1(rawNumericStr, currency) {
	if (!rawNumericStr) return "";
	if (currency === "IDR") {
		const digitsOnly = rawNumericStr.replace(/[^0-9]/g, "");
		if (!digitsOnly) return "";
		return digitsOnly.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
	}
	return rawNumericStr;
}
/**
* Compact axis formatter so large IDR values (e.g. Rp 17.958.563) never clip on SVG Y-axis.
*/
function formatAxisValue(amount, currency) {
	if (!Number.isFinite(amount)) return "0";
	const abs = Math.abs(amount);
	const sign = amount < 0 ? "-" : "";
	if (currency === "IDR") {
		if (abs >= 0xe8d4a51000) return `${sign}Rp ${(abs / 0xe8d4a51000).toFixed(1).replace(/\.0$/, "")} T`;
		if (abs >= 1e9) return `${sign}Rp ${(abs / 1e9).toFixed(1).replace(/\.0$/, "")} M`;
		if (abs >= 1e6) return `${sign}Rp ${(abs / 1e6).toFixed(1).replace(/\.0$/, "")} Jt`;
		if (abs >= 1e3) return `${sign}Rp ${Math.round(abs / 1e3)} Rb`;
		return `${sign}Rp ${Math.round(abs)}`;
	}
	const sym = currency === "EUR" ? "€" : "$";
	if (abs >= 1e9) return `${sign}${sym}${(abs / 1e9).toFixed(1).replace(/\.0$/, "")}B`;
	if (abs >= 1e6) return `${sign}${sym}${(abs / 1e6).toFixed(1).replace(/\.0$/, "")}M`;
	if (abs >= 1e4) return `${sign}${sym}${(abs / 1e3).toFixed(1).replace(/\.0$/, "")}K`;
	return `${sign}${sym}${abs.toLocaleString("en-US", {
		minimumFractionDigits: 0,
		maximumFractionDigits: 0
	})}`;
}
var TradeSimulationTab = ({ settings, currentEquity }) => {
	const { preferredCurrency, effectiveRate } = useGlobalCurrency();
	const { tr } = useLanguage();
	const initialCurrency = preferredCurrency === "IDR" || settings.currency === "IDR" ? "IDR" : settings.currency || "USD";
	const [currency, setCurrency] = (0, import_react.useState)(initialCurrency);
	const [startingCapitalInput, setStartingCapitalInput] = (0, import_react.useState)(() => {
		if (initialCurrency === "IDR") {
			const baseUsd = currentEquity > 0 ? currentEquity : settings.startingBalance || 1e3;
			const converted = settings.currency === "IDR" ? Math.round(baseUsd) : Math.round(baseUsd * (effectiveRate || 16250));
			return String(converted >= 1e5 ? converted : 1e7);
		}
		return "1000";
	});
	const [winRateInput, setWinRateInput] = (0, import_react.useState)("55");
	const [rrRatioInput, setRrRatioInput] = (0, import_react.useState)("2");
	const [riskType, setRiskType] = (0, import_react.useState)("percent");
	const [riskValueInput, setRiskValueInput] = (0, import_react.useState)("1");
	const [tradesCountInput, setTradesCountInput] = (0, import_react.useState)("50");
	const [riskMethod, setRiskMethod] = (0, import_react.useState)("balance");
	const [sequenceMode, setSequenceMode] = (0, import_react.useState)("expected_spread");
	const [customLossStreakInput, setCustomLossStreakInput] = (0, import_react.useState)("5");
	const [monteCarloIterations, setMonteCarloIterations] = (0, import_react.useState)(1e3);
	const [randomSeedInput, setRandomSeedInput] = (0, import_react.useState)("1");
	const [showTradeTable, setShowTradeTable] = (0, import_react.useState)(false);
	const [showReadingGuide, setShowReadingGuide] = (0, import_react.useState)(true);
	const activeSettings = (0, import_react.useMemo)(() => {
		let symbol = "$";
		if (currency === "IDR") symbol = "Rp";
		if (currency === "EUR") symbol = "€";
		return {
			...settings,
			currency,
			currencySymbol: symbol
		};
	}, [settings, currency]);
	const liveAccountBalanceInSelectedCurrency = (0, import_react.useMemo)(() => {
		const rawLiveBalance = currentEquity > 0 ? currentEquity : settings.startingBalance || 1e3;
		const baseIsIdr = settings.currency === "IDR";
		const rate = effectiveRate > 0 ? effectiveRate : 16250;
		if (currency === "IDR") return baseIsIdr ? Math.round(rawLiveBalance) : Math.round(rawLiveBalance * rate);
		if (currency === "USD") return baseIsIdr ? Number((rawLiveBalance / rate).toFixed(2)) : Number(rawLiveBalance.toFixed(2));
		return baseIsIdr ? Number((rawLiveBalance / rate).toFixed(2)) : Number(rawLiveBalance.toFixed(2));
	}, [
		currentEquity,
		settings.startingBalance,
		settings.currency,
		currency,
		effectiveRate
	]);
	(0, import_react.useEffect)(() => {
		if (preferredCurrency && preferredCurrency !== currency && (currency === "USD" || currency === "IDR")) handleCurrencySwitch(preferredCurrency);
	}, [preferredCurrency]);
	const handleCurrencySwitch = (nextCurrency) => {
		if (nextCurrency === currency) return;
		const rate = effectiveRate > 0 ? effectiveRate : 16250;
		const currentCap = Math.max(0, parseFloat(startingCapitalInput) || 0);
		const currentRiskVal = Math.max(0, parseFloat(riskValueInput) || 0);
		if (currency !== "IDR" && nextCurrency === "IDR") {
			const nextCap = currentCap > 0 ? Math.round(currentCap * rate) : 1e7;
			setStartingCapitalInput(String(nextCap));
			if (riskType === "nominal") {
				const nextRiskNom = currentRiskVal > 0 ? Math.round(currentRiskVal * rate) : 1e5;
				setRiskValueInput(String(nextRiskNom));
			}
		} else if (currency === "IDR" && nextCurrency !== "IDR") {
			const nextCap = currentCap > 0 ? Number((currentCap / rate).toFixed(2)) : 1e3;
			setStartingCapitalInput(String(nextCap));
			if (riskType === "nominal") {
				const nextRiskNom = currentRiskVal > 0 ? Number((currentRiskVal / rate).toFixed(2)) : 10;
				setRiskValueInput(String(nextRiskNom));
			}
		}
		setCurrency(nextCurrency);
	};
	const startingCapital = Math.max(0, currency === "IDR" ? Math.round(parseFloat(startingCapitalInput) || 0) : parseFloat(startingCapitalInput) || 0);
	const handleRiskTypeSwitch = (nextType) => {
		if (nextType === riskType) return;
		const curVal = Math.max(0, parseFloat(riskValueInput) || 0);
		if (riskType === "percent" && nextType === "nominal") {
			const nominalAmt = startingCapital * (curVal > 0 ? curVal : 1) / 100;
			if (currency === "IDR") setRiskValueInput(String(Math.max(1e3, Math.round(nominalAmt))));
			else setRiskValueInput(String(Math.max(.01, Number(nominalAmt.toFixed(2)))));
		} else if (riskType === "nominal" && nextType === "percent") {
			if (startingCapital > 0 && curVal > 0) {
				const pct = Number((curVal / startingCapital * 100).toFixed(2));
				setRiskValueInput(String(Math.min(100, Math.max(.1, pct))));
			} else setRiskValueInput("1");
		}
		setRiskType(nextType);
	};
	const handleMoneyInput = (rawVal, setter) => {
		if (rawVal === "") {
			setter("");
			return;
		}
		if (currency === "IDR") {
			setter(rawVal.replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, ""));
			return;
		}
		let cleaned = rawVal.replace(/,/g, ".").replace(/^0+(?=\d)/, "");
		cleaned = cleaned.replace(/[^0-9.]/g, "");
		const parts = cleaned.split(".");
		if (parts.length > 2) cleaned = `${parts[0]}.${parts.slice(1).join("")}`;
		setter(cleaned);
	};
	const handleWinRateChange = (raw) => {
		if (raw === "") {
			setWinRateInput("");
			return;
		}
		const cleaned = raw.replace(/,/g, ".").replace(/^0+(?=\d)/, "");
		const num = parseFloat(cleaned);
		if (!isNaN(num)) {
			if (num < 0) setWinRateInput("0");
			else if (num > 100) setWinRateInput("100");
			else setWinRateInput(cleaned);
		} else setWinRateInput(cleaned);
	};
	const handleCleanNumberInput = (val, setter, allowDecimal = true) => {
		if (val === "") {
			setter("");
			return;
		}
		let cleaned = val.replace(/,/g, ".").replace(/^0+(?=\d)/, "");
		if (!allowDecimal) cleaned = cleaned.replace(/[^0-9]/g, "");
		else {
			cleaned = cleaned.replace(/[^0-9.]/g, "");
			const parts = cleaned.split(".");
			if (parts.length > 2) cleaned = `${parts[0]}.${parts.slice(1).join("")}`;
		}
		setter(cleaned);
	};
	const winRate = Math.min(100, Math.max(0, parseFloat(winRateInput) || 0));
	const rrRatio = Math.max(.01, parseFloat(rrRatioInput) || 1);
	const riskValue = Math.max(0, riskType === "nominal" && currency === "IDR" ? Math.round(parseFloat(riskValueInput) || 0) : parseFloat(riskValueInput) || 0);
	const tradesCount = Math.max(1, Math.min(500, parseInt(tradesCountInput, 10) || 1));
	const customLossStreak = Math.max(0, parseInt(customLossStreakInput, 10) || 0);
	const randomSeed = Math.max(1, parseInt(randomSeedInput, 10) || 1);
	const simulation = (0, import_react.useMemo)(() => {
		return simulateTrades({
			startingCapital,
			winRate,
			rrRatio,
			riskType,
			riskValue,
			tradesCount,
			riskMethod,
			sequenceMode,
			randomSeed,
			customLossStreak,
			monteCarloIterations
		});
	}, [
		startingCapital,
		winRate,
		rrRatio,
		riskType,
		riskValue,
		tradesCount,
		riskMethod,
		sequenceMode,
		randomSeed,
		customLossStreak,
		monteCarloIterations
	]);
	const handleSyncLiveEquity = () => {
		setStartingCapitalInput(String(liveAccountBalanceInSelectedCurrency));
	};
	const crossCurrencyHint = (0, import_react.useMemo)(() => {
		const rate = effectiveRate > 0 ? effectiveRate : 16250;
		if (currency === "IDR") return `≈ $${(startingCapital / rate).toLocaleString("en-US", {
			minimumFractionDigits: 2,
			maximumFractionDigits: 2
		})} USD (${tr("Kurs", "Rate")} Rp ${Math.round(rate).toLocaleString("id-ID")})`;
		if (currency === "USD") return `≈ Rp ${Math.round(startingCapital * rate).toLocaleString("id-ID")} (${tr("Kurs", "Rate")} Rp ${Math.round(rate).toLocaleString("id-ID")})`;
		return null;
	}, [
		currency,
		startingCapital,
		effectiveRate,
		tr
	]);
	const firstTradeRiskAmount = simulation.firstTradeRiskDollar;
	const firstTradeRewardAmount = firstTradeRiskAmount * rrRatio;
	const chartHeight = 235;
	const chartWidth = 720;
	const padding = {
		top: 22,
		right: 24,
		bottom: 30,
		left: 86
	};
	const innerWidth = chartWidth - padding.left - padding.right;
	const innerHeight = chartHeight - padding.top - padding.bottom;
	const samplePathValues = sequenceMode === "monte_carlo_random" ? simulation.monteCarlo.samplePaths.flatMap((sp) => sp.curve) : [];
	const maxEquity = Math.max(...simulation.curve.map((c) => c.equity), ...samplePathValues, startingCapital, 1);
	const minEquity = Math.min(...simulation.curve.map((c) => c.equity), ...samplePathValues, startingCapital);
	const getY = (val) => {
		if (maxEquity === minEquity) return padding.top + innerHeight / 2;
		const norm = (val - minEquity) / (maxEquity - minEquity);
		return padding.top + innerHeight - norm * innerHeight;
	};
	const getX = (idx, total) => {
		if (total <= 1) return padding.left;
		return padding.left + idx / (total - 1) * innerWidth;
	};
	const points = simulation.curve.map((step, idx) => ({
		x: getX(idx, simulation.curve.length),
		y: getY(step.equity),
		equity: step.equity,
		drawdown: step.drawdownPercent,
		isWin: step.isWin,
		tradeNum: step.tradeNum
	}));
	const linePath = points.map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" ");
	const areaPath = `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${chartHeight - padding.bottom} L ${points[0].x.toFixed(1)} ${chartHeight - padding.bottom} Z`;
	const isProfit = simulation.totalNetProfit >= 0;
	const isRoundingAdjusted = Math.abs(simulation.actualWinRatePercent - winRate) > .005;
	const primaryStrokeColor = isProfit ? "#00A878" : "#E05260";
	const formattedProfitFactor = !Number.isFinite(simulation.profitFactor) ? "∞" : simulation.profitFactor.toFixed(2);
	const capitalPresets = currency === "IDR" ? CAPITAL_PRESETS_IDR$1 : CAPITAL_PRESETS_USD$1;
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6 pt-2",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E4E4E7] dark:border-[#20252D]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7]",
							children: tr("Simulasi Berbasis Trade", "Trade-Based Simulation")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-[#526071] dark:text-[#929BA9] mt-0.5",
							children: tr("Simulasi skenario performa trading, distribusi Win/Loss, dan probabilitas Monte Carlo dalam USD & IDR", "Simulate trading performance scenarios, Win/Loss distribution, and Monte Carlo probabilities in USD & IDR")
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "inline-flex items-center p-0.5 rounded-full bg-[#F4F4F5] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D]",
								children: [
									"USD",
									"IDR",
									"EUR"
								].map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => handleCurrencySwitch(c),
									className: `px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${currency === c ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
									children: c === "IDR" ? "IDR (Rp)" : c === "USD" ? "USD ($)" : "EUR (€)"
								}, c))
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: handleSyncLiveEquity,
								className: "px-3.5 py-1.5 rounded-full border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] hover:border-[#0F172A]/45 dark:hover:border-white/45 text-xs font-medium text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none transition-colors font-mono-numbers tabular-nums cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
								children: [
									tr("Gunakan Saldo Akun", "Use Account Balance"),
									" (",
									formatCurrency(liveAccountBalanceInSelectedCurrency, activeSettings),
									")"
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "sm:col-span-2 lg:col-span-1",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between mb-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
											className: "text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
											children: [
												tr("Modal Awal", "Initial Capital"),
												" (",
												activeSettings.currencySymbol,
												")"
											]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => handleCurrencySwitch(currency === "IDR" ? "USD" : "IDR"),
											className: "inline-flex items-center gap-1 text-[10px] font-semibold text-[#0F172A] dark:text-[#F2F4F7] hover:underline cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
											title: tr("Ubah mata uang dan konversi otomatis", "Switch currency and convert automatically"),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRightLeft, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												tr("Ke", "To"),
												" ",
												currency === "IDR" ? "USD" : "IDR"
											] })]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold font-mono-numbers text-[#526071] dark:text-[#929BA9] pointer-events-none",
											children: activeSettings.currencySymbol
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											inputMode: "decimal",
											value: formatMoneyInputForDisplay$1(startingCapitalInput, currency),
											onChange: (e) => handleMoneyInput(e.target.value, setStartingCapitalInput),
											className: `w-full rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none ${currency === "IDR" ? "pl-9" : "pl-7"} pr-3.5 py-2.5 text-sm font-semibold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus:outline-none transition-colors`,
											placeholder: currency === "IDR" ? "10.000.000" : "1000"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex flex-wrap items-center gap-1 mt-2",
										children: capitalPresets.map((preset) => {
											const isSelected = Math.abs(startingCapital - preset.value) < .01;
											return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
												type: "button",
												onClick: () => setStartingCapitalInput(String(preset.value)),
												className: `px-2.5 py-0.5 rounded-full text-[10px] font-mono-numbers tabular-nums transition-colors border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${isSelected ? "bg-[#0F172A] text-white border-[#0F172A] dark:bg-white dark:text-[#050607] dark:border-white" : "bg-transparent text-[#526071] dark:text-[#929BA9] border-[#E4E4E7] dark:border-[#20252D] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
												children: preset.label
											}, preset.label);
										})
									}),
									crossCurrencyHint && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] mt-1.5",
										children: crossCurrencyHint
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
									children: tr("Tingkat Menang (%)", "Win Rate (%)")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										step: "1",
										min: "0",
										max: "100",
										value: winRateInput,
										onChange: (e) => handleWinRateChange(e.target.value),
										className: "w-full rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none px-3.5 pr-8 py-2.5 text-sm font-semibold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus:outline-none transition-colors",
										placeholder: "55"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono-numbers text-[#526071] dark:text-[#929BA9] pointer-events-none",
										children: "%"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] mt-1.5",
									children: [
										tr("Target", "Target"),
										": ",
										simulation.targetWinCount,
										" ",
										tr("Menang", "Win"),
										" / ",
										simulation.targetLossCount,
										" ",
										tr("Rugi", "Loss")
									]
								})
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between mb-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", {
										className: "text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
										children: [
											tr("Risiko / Trade", "Risk / Trade"),
											" (",
											riskType === "percent" ? "%" : activeSettings.currencySymbol,
											")"
										]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "inline-flex items-center p-0.5 rounded-full bg-[#F4F4F5] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D]",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => handleRiskTypeSwitch("percent"),
											className: `px-2.5 py-0.5 rounded-full text-[10px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${riskType === "percent" ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9]"}`,
											children: "%"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => handleRiskTypeSwitch("nominal"),
											className: `px-2.5 py-0.5 rounded-full text-[10px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${riskType === "nominal" ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9]"}`,
											children: activeSettings.currencySymbol
										})]
									})]
								}),
								riskType === "nominal" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold font-mono-numbers text-[#526071] dark:text-[#929BA9] pointer-events-none",
										children: activeSettings.currencySymbol
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										inputMode: "decimal",
										value: formatMoneyInputForDisplay$1(riskValueInput, currency),
										onChange: (e) => handleMoneyInput(e.target.value, setRiskValueInput),
										className: `w-full rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none ${currency === "IDR" ? "pl-9" : "pl-7"} pr-3.5 py-2.5 text-sm font-semibold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus:outline-none transition-colors`,
										placeholder: currency === "IDR" ? "100.000" : "10"
									})]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "number",
										step: "0.1",
										min: "0.01",
										value: riskValueInput,
										onChange: (e) => handleCleanNumberInput(e.target.value, setRiskValueInput),
										className: "w-full rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none px-3.5 pr-8 py-2.5 text-sm font-semibold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus:outline-none transition-colors",
										placeholder: "1"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-mono-numbers text-[#526071] dark:text-[#929BA9] pointer-events-none",
										children: "%"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] mt-1.5",
									children: ["1x SL (Trade #1): -", formatCurrency(firstTradeRiskAmount, activeSettings)]
								})
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
									children: tr("Rasio Risiko : Imbalan (1 : X)", "Risk : Reward (1 : X)")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: "0.1",
									min: "0.1",
									value: rrRatioInput,
									onChange: (e) => handleCleanNumberInput(e.target.value, setRrRatioInput),
									className: "w-full rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none px-3.5 py-2.5 text-sm font-semibold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus:outline-none transition-colors",
									placeholder: "2"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
									className: "text-[10px] font-mono-numbers tabular-nums text-[#059669] dark:text-[#00A878] mt-1.5",
									children: ["1x TP (Trade #1): +", formatCurrency(firstTradeRewardAmount, activeSettings)]
								})
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
									children: tr("Jumlah Transaksi", "Total Trades")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: "1",
									min: "1",
									max: "500",
									value: tradesCountInput,
									onChange: (e) => handleCleanNumberInput(e.target.value, setTradesCountInput, false),
									className: "w-full rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none px-3.5 py-2.5 text-sm font-semibold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus:outline-none transition-colors",
									placeholder: "50"
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] text-[#526071] dark:text-[#929BA9] mt-1.5",
									children: tr(`Simulasi ${tradesCount} eksekusi berurutan`, `Simulating ${tradesCount} consecutive executions`)
								})
							] })
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pt-4 border-t border-[#E4E4E7] dark:border-[#20252D] grid grid-cols-1 sm:grid-cols-3 gap-4 items-end",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
								children: tr("Metode Perhitungan Risiko", "Risk Calculation Method")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: riskMethod,
								onChange: (e) => setRiskMethod(e.target.value),
								className: "w-full rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none px-3.5 py-2.5 text-xs font-medium text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus:outline-none transition-colors",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "balance",
									className: "bg-white dark:bg-[#101318]",
									children: tr("Saldo Berjalan / Compounding (Risiko Mengikuti Ekuitas)", "Running Balance / Compounding (Dynamic Risk)")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "initial_capital",
									className: "bg-white dark:bg-[#101318]",
									children: tr("Modal Awal Tetap / Risiko Konstan", "Fixed Initial Capital / Constant Risk")
								})]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
								children: tr("Pola Urutan Menang / Rugi", "Win / Loss Sequence Pattern")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: sequenceMode,
								onChange: (e) => setSequenceMode(e.target.value),
								className: "w-full rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none px-3.5 py-2.5 text-xs font-medium text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus:outline-none transition-colors",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "expected_spread",
										className: "bg-white dark:bg-[#101318]",
										children: tr("Distribusi Merata (Proporsional)", "Evenly Distributed (Proportional)")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "loss_streak_first",
										className: "bg-white dark:bg-[#101318]",
										children: tr("Semua Rugi di Awal (Skenario Terburuk)", "All Losses First (Worst-Case Scenario)")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "win_streak_first",
										className: "bg-white dark:bg-[#101318]",
										children: tr("Semua Menang di Awal", "All Wins First")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "custom_loss_streak",
										className: "bg-white dark:bg-[#101318]",
										children: tr("Rugi Beruntun Kustom di Awal (Uji Ketahanan)", "Custom Consecutive Losses First (Stress Test)")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "monte_carlo_random",
										className: "bg-white dark:bg-[#101318]",
										children: tr("Urutan Acak Realistis (Monte Carlo)", "Realistic Random Sequence (Monte Carlo)")
									})
								]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: () => {
									if (sequenceMode === "monte_carlo_random") setRandomSeedInput(String(randomSeed + 1));
								},
								className: "w-full rounded-full bg-[#0F172A] hover:bg-[#1E293B] dark:bg-white dark:hover:bg-[#E2E8F0] text-white dark:text-[#050607] text-xs font-semibold py-2.5 px-4 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
								children: sequenceMode === "monte_carlo_random" ? tr(`Acak Ulang Urutan (Seed #${randomSeed})`, `Randomize Sequence (Seed #${randomSeed})`) : tr("Jalankan Simulasi", "Run Simulation")
							}) })
						]
					}),
					sequenceMode === "custom_loss_streak" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-3.5 rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none flex flex-col sm:flex-row sm:items-center justify-between gap-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-medium text-[#0F172A] dark:text-[#F2F4F7]",
									children: tr("Jumlah Rugi Beruntun di Awal:", "Initial Consecutive Losses:")
								}),
								CONSECUTIVE_LOSS_PRESETS.map((preset) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setCustomLossStreakInput(String(preset)),
									className: `px-3 py-1 rounded-full border text-xs font-mono-numbers tabular-nums transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${customLossStreak === preset ? "bg-[#0F172A] text-white border-[#0F172A] dark:bg-white dark:text-[#050607] dark:border-white font-semibold" : "bg-transparent text-[#526071] dark:text-[#929BA9] border-[#E4E4E7] dark:border-[#20252D]"}`,
									children: [preset, "x"]
								}, preset)),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: "1",
									min: "0",
									max: "500",
									value: customLossStreakInput,
									onChange: (e) => handleCleanNumberInput(e.target.value, setCustomLossStreakInput, false),
									className: "w-20 rounded-full bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] px-3 py-1 text-xs font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus:outline-none"
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
							className: "text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
							children: [
								tr("Rugi Beruntun Diterapkan:", "Applied Loss Streak:"),
								" ",
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", { children: [simulation.actualInitialLossStreak, " trade"] })
							]
						})]
					}),
					simulation.isLossStreakExceedingTotalLosses && simulation.lossStreakWarningMessage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-3 rounded-xl bg-[#D97706]/10 dark:bg-[#F59E0B]/10 border border-[#D97706]/25 dark:border-[#F59E0B]/25 text-[#D97706] dark:text-[#F59E0B] text-xs flex items-start gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: simulation.lossStreakWarningMessage })]
					}),
					simulation.isRiskCappedByEquity && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-3 rounded-xl bg-[#E11D48]/10 dark:bg-[#E05260]/10 border border-[#E11D48]/25 dark:border-[#E05260]/25 text-[#E11D48] dark:text-[#E05260] text-xs flex items-start gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr(`Saldo akun menyentuh batas ekuitas minimum pada satu atau lebih transaksi; risiko otomatis dibatasi sebesar sisa saldo agar ekuitas tidak pernah turun di bawah ${formatCurrency(0, activeSettings)}.`, `Account balance reached minimum equity on one or more trades; risk was automatically capped to remaining equity so balance never drops below ${formatCurrency(0, activeSettings)}.`) })]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pt-5 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2.5",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
								className: "text-xs font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7]",
								children: tr(`Ringkasan Hasil Simulasi (${tradesCount} Transaksi)`, `Simulation Summary (${tradesCount} Trades)`)
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setShowReadingGuide((prev) => !prev),
								className: "inline-flex items-center gap-1 px-3 py-1 rounded-full text-[11px] font-medium bg-white dark:bg-[#101318] text-[#0F172A] dark:text-[#F2F4F7] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(CircleQuestionMark, { className: "w-3 h-3 text-[#526071] dark:text-[#929BA9]" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: showReadingGuide ? tr("Tutup Panduan", "Hide Guide") : tr("Cara Membaca", "Reading Guide") })]
							})]
						}), isRoundingAdjusted && sequenceMode !== "monte_carlo_random" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] text-[#526071] dark:text-[#929BA9] font-mono-numbers tabular-nums",
							children: tr(`Pembulatan transaksi utuh: ${winRate}% dari ${tradesCount} trade = ${simulation.winCount}M / ${simulation.lossCount}R (${simulation.actualWinRatePercent.toFixed(1)}% aktual)`, `Whole-trade rounding: ${winRate}% of ${tradesCount} trades = ${simulation.winCount}W / ${simulation.lossCount}L (${simulation.actualWinRatePercent.toFixed(1)}% actual)`)
						})]
					}),
					showReadingGuide && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-3.5 rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none text-[11px] text-[#526071] dark:text-[#929BA9] grid grid-cols-1 md:grid-cols-2 gap-3 leading-relaxed text-editorial-justify",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
							className: "text-[#0F172A] dark:text-[#F2F4F7] block mb-0.5 text-left",
							children: tr("• Perbedaan Metode Saldo Berjalan vs Modal Awal Tetap:", "• Running Balance vs Fixed Initial Capital Method:")
						}), tr(`Pada Saldo Berjalan (Compounding), nilai risiko (${riskType === "percent" ? `${riskValue}%` : formatCurrency(riskValue, activeSettings)}) dihitung ulang dari saldo terbaru sebelum setiap trade. Pada Modal Awal Tetap (Risiko Konstan), risiko setiap trade selalu tetap sebesar ${formatCurrency(firstTradeRiskAmount, activeSettings)}.`, `In Running Balance (Compounding), the risk (${riskType === "percent" ? `${riskValue}%` : formatCurrency(riskValue, activeSettings)}) is recalculated from your latest balance before each trade. In Fixed Initial Capital, every trade risks a constant ${formatCurrency(firstTradeRiskAmount, activeSettings)}.`)] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("strong", {
							className: "text-[#0F172A] dark:text-[#F2F4F7] block mb-0.5 text-left",
							children: [
								"• Expectancy (",
								simulation.expectancyR >= 0 ? "+" : "",
								simulation.expectancyR.toFixed(2),
								"R / ",
								simulation.expectancyDollar >= 0 ? "+" : "-",
								formatCurrency(Math.abs(simulation.expectancyDollar), activeSettings),
								" per trade):"
							]
						}), tr("Jika bernilai positif (+), strategi Anda secara matematis menguntungkan dalam jangka panjang. Jika negatif (-), strategi akan menggerus modal meskipun sesekali profit.", "If positive (+), your strategy has a mathematical edge over the long run. If negative (-), the strategy will erode capital over time despite occasional wins.")] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3.5 rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] text-[#526071] dark:text-[#929BA9] block mb-1",
										children: tr("Transaksi Profit (Menang)", "Winning Trades")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-lg font-bold font-mono-numbers tabular-nums text-[#059669] dark:text-[#00A878]",
										children: [simulation.winCount, " Trade"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] block mt-0.5",
										children: [
											simulation.actualWinRatePercent.toFixed(1),
											"% ",
											tr("dari", "of"),
											" ",
											tradesCount,
											" trade"
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3.5 rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] text-[#526071] dark:text-[#929BA9] block mb-1",
										children: tr("Transaksi Rugi (Kalah)", "Losing Trades")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "text-lg font-bold font-mono-numbers tabular-nums text-[#E11D48] dark:text-[#E05260]",
										children: [simulation.lossCount, " Trade"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] block mt-0.5",
										children: [
											simulation.actualLossRatePercent.toFixed(1),
											"% (",
											tr("Maks Rugi Beruntun", "Max Loss Streak"),
											": ",
											simulation.actualMaxLossStreak,
											"x)"
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3.5 rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] text-[#526071] dark:text-[#929BA9] block mb-1",
										children: tr("Profit / Rugi Bersih", "Net Profit / Loss")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `text-base sm:text-lg font-bold font-mono-numbers tabular-nums ${isProfit ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
										children: [isProfit ? "+" : "-", formatCurrency(Math.abs(simulation.totalNetProfit), activeSettings)]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] block mt-0.5",
										children: [
											"Expectancy: ",
											simulation.expectancyR >= 0 ? "+" : "",
											simulation.expectancyR.toFixed(2),
											"R"
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3.5 rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] text-[#526071] dark:text-[#929BA9] block mb-1",
										children: tr("Saldo Akhir", "Final Balance")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-base sm:text-lg font-bold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
										children: formatCurrency(simulation.finalBalance, activeSettings)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] block mt-0.5",
										children: [
											tr("Awal", "Initial"),
											": ",
											formatCurrency(simulation.startingCapital, activeSettings)
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3.5 rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] text-[#526071] dark:text-[#929BA9] block mb-1",
										children: tr("Pertumbuhan Modal", "Capital Growth")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `text-lg font-bold font-mono-numbers tabular-nums ${simulation.totalGainPercent >= 0 ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
										children: [
											simulation.totalGainPercent > 0 ? "+" : "",
											simulation.totalGainPercent.toFixed(2),
											"%"
										]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[10px] font-mono-numbers tabular-nums text-[#E11D48] dark:text-[#E05260] block mt-0.5",
										children: [
											"Max DD: -",
											simulation.maxDrawdownPercent.toFixed(2),
											"%"
										]
									})
								]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3.5 rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] text-[#526071] dark:text-[#929BA9] block mb-1",
										children: tr("Faktor Profit", "Profit Factor")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-lg font-bold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
										children: formattedProfitFactor
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] block mt-0.5",
										children: [
											tr("Rasio", "Ratio"),
											" 1 : ",
											rrRatio,
											" R/R"
										]
									})
								]
							})
						]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pt-5 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-4",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center justify-between gap-2",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", {
							className: "text-xs font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7]",
							children: tr(`Grafik Proyeksi Ekuitas (${tradesCount} Transaksi)`, `Projected Equity Curve (${tradesCount} Trades)`)
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
							className: "text-xs text-[#526071] dark:text-[#929BA9] mt-0.5 font-mono-numbers tabular-nums",
							children: [
								tr("Penurunan Maksimum (Max Drawdown)", "Maximum Drawdown"),
								": -",
								simulation.maxDrawdownPercent.toFixed(2),
								"% (-",
								formatCurrency(simulation.maxDrawdownDollar, activeSettings),
								")"
							]
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setShowTradeTable((prev) => !prev),
							className: "px-3.5 py-1.5 rounded-full border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none hover:border-[#0F172A]/45 dark:hover:border-white/45 self-start sm:self-auto transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
							children: showTradeTable ? tr("Sembunyikan Tabel Rincian Trade", "Hide Trade Breakdown Table") : tr("Lihat Tabel Rincian per Trade", "View Trade-by-Trade Breakdown")
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "w-full overflow-x-auto",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "min-w-[540px] h-[235px]",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", {
								viewBox: `0 0 ${chartWidth} ${chartHeight}`,
								className: "w-full h-full",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("defs", { children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("linearGradient", {
										id: "tradeSimGrad",
										x1: "0",
										y1: "0",
										x2: "0",
										y2: "1",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
											offset: "0%",
											stopColor: primaryStrokeColor,
											stopOpacity: "0.16"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("stop", {
											offset: "100%",
											stopColor: primaryStrokeColor,
											stopOpacity: "0.0"
										})]
									}) }),
									[
										0,
										.25,
										.5,
										.75,
										1
									].map((pct) => {
										const y = padding.top + pct * innerHeight;
										const val = maxEquity - pct * (maxEquity - minEquity);
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("g", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
											x1: padding.left,
											y1: y,
											x2: chartWidth - padding.right,
											y2: y,
											className: "stroke-[#E4E4E7] dark:stroke-[#20252D]",
											strokeDasharray: "4 4"
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
											x: padding.left - 8,
											y: y + 4,
											fill: "#929BA9",
											fontSize: "10",
											textAnchor: "end",
											fontFamily: "var(--font-sans)",
											className: "tabular-nums",
											children: formatAxisValue(val, currency)
										})] }, pct);
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("line", {
										x1: padding.left,
										y1: getY(startingCapital),
										x2: chartWidth - padding.right,
										y2: getY(startingCapital),
										stroke: "#929BA9",
										strokeOpacity: "0.45",
										strokeDasharray: "3 3"
									}),
									sequenceMode === "monte_carlo_random" && simulation.monteCarlo.samplePaths.map((sp) => {
										const spPath = sp.curve.map((eqVal, idx) => {
											const x = getX(idx, sp.curve.length);
											const y = getY(eqVal);
											return `${idx === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
										}).join(" ");
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
											d: spPath,
											fill: "none",
											stroke: "#929BA9",
											strokeWidth: "1",
											strokeOpacity: "0.3"
										}, sp.runIndex);
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										d: areaPath,
										fill: "url(#tradeSimGrad)"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", {
										d: linePath,
										fill: "none",
										stroke: primaryStrokeColor,
										strokeWidth: "2.25",
										strokeLinecap: "round",
										strokeLinejoin: "round"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("text", {
										x: padding.left,
										y: 229,
										fill: "#929BA9",
										fontSize: "10",
										fontFamily: "var(--font-sans)",
										className: "tabular-nums",
										children: tr("Trade #0 (Awal)", "Trade #0 (Start)")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("text", {
										x: padding.left + innerWidth / 2,
										y: 229,
										fill: "#929BA9",
										fontSize: "10",
										textAnchor: "middle",
										fontFamily: "var(--font-sans)",
										className: "tabular-nums",
										children: ["Trade #", Math.max(1, Math.round(tradesCount / 2))]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("text", {
										x: chartWidth - padding.right,
										y: 229,
										fill: "#929BA9",
										fontSize: "10",
										textAnchor: "end",
										fontFamily: "var(--font-sans)",
										className: "tabular-nums",
										children: ["Trade #", tradesCount]
									})
								]
							})
						})
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pt-4 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-col sm:flex-row sm:items-center justify-between gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-xs font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7] block",
								children: tr(`Simulasi Probabilitas Monte Carlo (${simulation.monteCarlo.iterationsRun.toLocaleString("id-ID")} Skenario Acak · Seed #${simulation.monteCarlo.seedUsed})`, `Monte Carlo Probability Simulation (${simulation.monteCarlo.iterationsRun.toLocaleString("en-US")} Random Runs · Seed #${simulation.monteCarlo.seedUsed})`)
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] text-[#526071] dark:text-[#929BA9]",
								children: tr(`Menguji ${simulation.monteCarlo.iterationsRun.toLocaleString("id-ID")} kemungkinan urutan Menang/Rugi acak untuk melihat batas terburuk, rata-rata, dan terbaik`, `Testing ${simulation.monteCarlo.iterationsRun.toLocaleString("en-US")} randomized Win/Loss sequences to estimate worst, median, and best outcomes`)
							})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-wrap items-center gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "inline-flex items-center p-0.5 rounded-full bg-[#F4F4F5] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D]",
									children: MONTE_CARLO_ITERATION_OPTIONS.map((iter) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => setMonteCarloIterations(iter),
										className: `px-3 py-1 rounded-full text-[11px] font-mono-numbers tabular-nums transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${monteCarloIterations === iter ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607] font-semibold" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
										children: [iter.toLocaleString("id-ID"), "x"]
									}, iter))
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									onClick: () => setRandomSeedInput(String(randomSeed + 1)),
									className: "px-3.5 py-1.5 rounded-full border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] hover:border-[#0F172A]/45 dark:hover:border-white/45 text-xs font-medium text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none inline-flex items-center gap-1.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(RefreshCw, { className: "h-3 w-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: ["Seed #", randomSeed] })]
								})]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3 pt-1 text-xs",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] text-[#526071] dark:text-[#929BA9] block mb-0.5",
										children: tr("Kemungkinan Terburuk (P5)", "Worst Case (P5)")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-sm font-bold font-mono-numbers tabular-nums text-[#E11D48] dark:text-[#E05260]",
										children: formatCurrency(simulation.monteCarlo.p5WorstCase, activeSettings)
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] text-[#526071] dark:text-[#929BA9] block mb-0.5",
										children: tr("Hasil Tengah / Median (P50)", "Median Outcome (P50)")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-sm font-bold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
										children: formatCurrency(simulation.monteCarlo.medianFinalBalance, activeSettings)
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] text-[#526071] dark:text-[#929BA9] block mb-0.5",
										children: tr("Kemungkinan Terbaik (P95)", "Best Case (P95)")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-sm font-bold font-mono-numbers tabular-nums text-[#059669] dark:text-[#00A878]",
										children: formatCurrency(simulation.monteCarlo.p95BestCase, activeSettings)
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "p-3 rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] text-[#526071] dark:text-[#929BA9] block mb-0.5",
										children: tr("Peluang Profit Akhir", "Probability of Profit")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-sm font-bold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
										children: [simulation.monteCarlo.probabilityOfProfit.toFixed(1), "%"]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "col-span-2 sm:col-span-2 xl:col-span-1 p-3 rounded-xl bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] text-[#526071] dark:text-[#929BA9] block mb-0.5",
										children: tr("Rata-rata Max Drawdown", "Average Max Drawdown")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-sm font-bold font-mono-numbers tabular-nums text-[#E11D48] dark:text-[#E05260]",
										children: [
											"-",
											simulation.monteCarlo.averageMaxDrawdown.toFixed(2),
											"%"
										]
									})]
								})
							]
						})]
					}),
					showTradeTable && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "pt-4 border-t border-[#E4E4E7] dark:border-[#20252D] overflow-x-auto max-h-80 rounded-xl bg-white dark:bg-[#101318]",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
							className: "w-full text-left text-xs text-[#0F172A] dark:text-[#F2F4F7]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
								className: "border-b border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0E13] text-[11px] uppercase tracking-wider text-[#526071] dark:text-[#929BA9] sticky top-0",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3",
										children: "Trade"
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3",
										children: tr("Hasil", "Result")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 font-mono-numbers",
										children: tr("Saldo Awal", "Start Balance")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 font-mono-numbers",
										children: tr("Risiko (1R)", "Risk (1R)")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 font-mono-numbers",
										children: tr("Profit / Rugi", "Profit / Loss")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 font-mono-numbers",
										children: tr("Saldo Akhir", "End Balance")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
										className: "py-2.5 px-3 font-mono-numbers",
										children: "Drawdown"
									})
								] })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
								className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D] font-mono-numbers tabular-nums",
								children: simulation.curve.slice(1).map((step, idx) => {
									const prevEquity = simulation.curve[idx]?.equity ?? startingCapital;
									return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "hover:bg-[#FAFAFA] dark:hover:bg-[#161A22] transition-colors",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-2 px-3 text-[#526071] dark:text-[#929BA9]",
												children: ["#", step.tradeNum]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: `py-2 px-3 font-sans font-semibold ${step.isWin ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
												children: step.isWin ? tr("MENANG", "WIN") : tr("RUGI", "LOSS")
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2 px-3 text-[#526071] dark:text-[#929BA9]",
												children: formatCurrency(prevEquity, activeSettings)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2 px-3 text-[#526071] dark:text-[#929BA9]",
												children: formatCurrency(step.riskAmount, activeSettings)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: `py-2 px-3 font-medium ${step.pnl >= 0 ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
												children: [step.pnl >= 0 ? "+" : "-", formatCurrency(Math.abs(step.pnl), activeSettings)]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2 px-3 font-bold text-[#0F172A] dark:text-[#F2F4F7]",
												children: formatCurrency(step.equity, activeSettings)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2 px-3 text-[#E11D48] dark:text-[#E05260]",
												children: step.drawdownPercent > 0 ? `-${step.drawdownPercent.toFixed(2)}%` : "0.00%"
											})
										]
									}, step.tradeNum);
								})
							})]
						})
					})
				]
			})
		]
	});
};
// src/components/risk/RiskCalculatorView.tsx
var MANUAL_LOT_QUICK_OPTIONS = [
	"0.01",
	"0.02",
	"0.05",
	"0.10"
];
var CAPITAL_PRESETS_USD = [
	{
		label: "$500",
		value: 500
	},
	{
		label: "$1,000",
		value: 1e3
	},
	{
		label: "$2,500",
		value: 2500
	},
	{
		label: "$5,000",
		value: 5e3
	},
	{
		label: "$10,000",
		value: 1e4
	}
];
var CAPITAL_PRESETS_IDR = [
	{
		label: "Rp 5 Jt",
		value: 5e6
	},
	{
		label: "Rp 10 Jt",
		value: 1e7
	},
	{
		label: "Rp 25 Jt",
		value: 25e6
	},
	{
		label: "Rp 50 Jt",
		value: 5e7
	},
	{
		label: "Rp 100 Jt",
		value: 1e8
	}
];
var INSTRUMENT_DEFAULTS = {
	XAUUSD: {
		entry: "4000.00",
		slBuy: "3995.00",
		tpBuy: "4010.00",
		slSell: "4005.00",
		tpSell: "3990.00"
	},
	EURUSD: {
		entry: "1.0850",
		slBuy: "1.0800",
		tpBuy: "1.0950",
		slSell: "1.0900",
		tpSell: "1.0750"
	},
	GBPUSD: {
		entry: "1.2700",
		slBuy: "1.2650",
		tpBuy: "1.2800",
		slSell: "1.2750",
		tpSell: "1.2600"
	},
	USDJPY: {
		entry: "150.00",
		slBuy: "149.50",
		tpBuy: "151.00",
		slSell: "150.50",
		tpSell: "149.00"
	},
	BTCUSD: {
		entry: "65000.00",
		slBuy: "64500.00",
		tpBuy: "66000.00",
		slSell: "65500.00",
		tpSell: "64000.00"
	},
	AUDUSD: {
		entry: "0.6550",
		slBuy: "0.6500",
		tpBuy: "0.6650",
		slSell: "0.6600",
		tpSell: "0.6450"
	},
	NZDUSD: {
		entry: "0.6050",
		slBuy: "0.6000",
		tpBuy: "0.6150",
		slSell: "0.6100",
		tpSell: "0.5950"
	},
	USDCAD: {
		entry: "1.3600",
		slBuy: "1.3550",
		tpBuy: "1.3700",
		slSell: "1.3650",
		tpSell: "1.3500"
	},
	USDCHF: {
		entry: "0.8850",
		slBuy: "0.8800",
		tpBuy: "0.8950",
		slSell: "0.8900",
		tpSell: "0.8750"
	},
	US30: {
		entry: "39000.00",
		slBuy: "38900.00",
		tpBuy: "39200.00",
		slSell: "39100.00",
		tpSell: "38800.00"
	},
	NAS100: {
		entry: "18000.00",
		slBuy: "17900.00",
		tpBuy: "18200.00",
		slSell: "18100.00",
		tpSell: "17800.00"
	}
};
function getInstrumentPreset(symbol, xauusdPipSize) {
	if (symbol === "XAUUSD") {
		if (xauusdPipSize === 1) return {
			entry: "4000.00",
			slBuy: "3950.00",
			tpBuy: "4100.00",
			slSell: "4050.00",
			tpSell: "3900.00"
		};
		return {
			entry: "4000.00",
			slBuy: "3995.00",
			tpBuy: "4010.00",
			slSell: "4005.00",
			tpSell: "3990.00"
		};
	}
	return INSTRUMENT_DEFAULTS[symbol];
}
function formatMoneyInputForDisplay(rawNumericStr, currency) {
	if (!rawNumericStr) return "";
	if (currency === "IDR") {
		const digitsOnly = rawNumericStr.replace(/[^0-9]/g, "");
		if (!digitsOnly) return "";
		return digitsOnly.replace(/\B(?=(\d{3})+(?!\d))/g, ".");
	}
	return rawNumericStr;
}
function handleCleanMoneyInput(rawVal, setter, currency) {
	if (rawVal === "") {
		setter("");
		return;
	}
	if (currency === "IDR") {
		setter(rawVal.replace(/[^0-9]/g, "").replace(/^0+(?=\d)/, ""));
		return;
	}
	let cleaned = rawVal.replace(/,/g, ".").replace(/^0+(?=\d)/, "");
	cleaned = cleaned.replace(/[^0-9.]/g, "");
	const parts = cleaned.split(".");
	if (parts.length > 2) cleaned = `${parts[0]}.${parts.slice(1).join("")}`;
	setter(cleaned);
}
var RISK_TOOLS_META = [
	{
		id: "lot-calc",
		titleId: "Kalkulator Lot",
		titleEn: "Lot Calculator",
		subtitleId: "Kalkulator Lot & Ukuran Posisi",
		subtitleEn: "Lot Calculator & Position Sizing"
	},
	{
		id: "protection-rules",
		titleId: "Proteksi & Aturan Risiko",
		titleEn: "Risk Protection & Rules",
		subtitleId: "Batas harian & pengaturan risiko",
		subtitleEn: "Daily limits & risk settings"
	},
	{
		id: "consecutive-loss",
		titleId: "Simulasi Loss Beruntun",
		titleEn: "Consecutive Loss Simulation",
		subtitleId: "Simulasi kerugian beruntun",
		subtitleEn: "Consecutive loss simulation"
	},
	{
		id: "discipline-eval",
		titleId: "Evaluasi Disiplin",
		titleEn: "Discipline Evaluation",
		subtitleId: "Kepatuhan aturan trading",
		subtitleEn: "Trading rule compliance"
	},
	{
		id: "compounding-calc",
		titleId: "Simulator Compounding",
		titleEn: "Compounding Simulator",
		subtitleId: "Proyeksi pertumbuhan modal",
		subtitleEn: "Capital growth projection"
	},
	{
		id: "trade-sim",
		titleId: "Simulasi Berbasis Trade",
		titleEn: "Trade-Based Simulation",
		subtitleId: "Skenario performa trading",
		subtitleEn: "Trading performance scenarios"
	}
];
var RiskCalculatorView = ({ currentEquity, settings, onUpdateSettings, dailyLossToday, trades }) => {
	const { tr } = useLanguage();
	const { preferredCurrency, setPreferredCurrency, effectiveRate, formatTradeFinancial } = useGlobalCurrency();
	const rate = effectiveRate > 0 ? effectiveRate : 16250;
	const baseIsIdr = settings.currency === "IDR";
	const initialRiskCurrency = preferredCurrency === "IDR" || settings.currency === "IDR" ? "IDR" : "USD";
	const [riskCurrency, setRiskCurrency] = (0, import_react.useState)(initialRiskCurrency);
	const riskCurrencySymbol = riskCurrency === "IDR" ? "Rp" : "$";
	const toUsdFromBase = (rawAppAmt) => baseIsIdr ? rawAppAmt / rate : rawAppAmt;
	const usdToDisplay = (valUsd, cur = riskCurrency) => cur === "IDR" ? Math.round(valUsd * rate) : Number(valUsd.toFixed(2));
	const displayToUsd = (valInCur, cur = riskCurrency) => cur === "IDR" ? valInCur / rate : valInCur;
	const usdToSettingsBase = (valUsd) => baseIsIdr ? Math.round(valUsd * rate) : Number(valUsd.toFixed(2));
	const fmtMoney = (valUsd) => riskCurrency === "IDR" ? formatExactCurrency(Math.round(valUsd * rate), "IDR") : formatExactCurrency(valUsd, "USD");
	const fmtBaseMoney = (rawAppAmt) => {
		if (riskCurrency === "IDR" && baseIsIdr) return formatExactCurrency(Math.round(rawAppAmt), "IDR");
		if (riskCurrency === "USD" && !baseIsIdr) return formatExactCurrency(rawAppAmt, "USD");
		return fmtMoney(toUsdFromBase(rawAppAmt));
	};
	const buildCrossCurrencyHint = (amountInRiskCur) => {
		if (riskCurrency === "IDR") return `≈ $${(amountInRiskCur / rate).toLocaleString("en-US", {
			minimumFractionDigits: 2,
			maximumFractionDigits: 2
		})} USD (${tr("Kurs", "Rate")} Rp ${Math.round(rate).toLocaleString("id-ID")})`;
		return `≈ Rp ${Math.round(amountInRiskCur * rate).toLocaleString("id-ID")} (${tr("Kurs", "Rate")} Rp ${Math.round(rate).toLocaleString("id-ID")})`;
	};
	const [activeTool, setActiveTool] = (0, import_react.useState)("lot-calc");
	const handleToggleTool = (toolId) => {
		setActiveTool((prev) => prev === toolId ? null : toolId);
	};
	const activeBalance = currentEquity > 0 ? currentEquity : settings.startingBalance || 2500;
	const activeBalanceUsd = toUsdFromBase(activeBalance);
	const activeBalanceInRiskCurrency = riskCurrency === "IDR" && baseIsIdr ? Math.round(activeBalance) : riskCurrency === "USD" && !baseIsIdr ? Number(activeBalance.toFixed(2)) : usdToDisplay(activeBalanceUsd, riskCurrency);
	const actualDailyLossAmount = Math.max(0, Number(dailyLossToday) || 0);
	const dailyLossPercentOfBalance = activeBalance > 0 ? actualDailyLossAmount / activeBalance * 100 : 0;
	const configuredDailyLimitAmount = Math.max(0, Number(settings.maxDailyLossAmount) || 0);
	const configuredDailyLimitPercent = Number(settings.maxDailyLossPercent) > 0 ? Number(settings.maxDailyLossPercent) : activeBalance > 0 ? configuredDailyLimitAmount / activeBalance * 100 : 0;
	const riskUsagePercent = configuredDailyLimitAmount > 0 ? actualDailyLossAmount / configuredDailyLimitAmount * 100 : 0;
	const riskUsageBarWidth = Math.min(100, Math.max(0, riskUsagePercent));
	const remainingDailyRiskAmount = Math.max(0, configuredDailyLimitAmount - actualDailyLossAmount);
	const excessDailyLossAmount = Math.max(0, actualDailyLossAmount - configuredDailyLimitAmount);
	const isDailyLimitExceeded = configuredDailyLimitAmount > 0 && actualDailyLossAmount >= configuredDailyLimitAmount;
	const isDailyLimitWarning = configuredDailyLimitAmount > 0 && !isDailyLimitExceeded && riskUsagePercent >= 75;
	const dailyLossAlertEnabled = settings.dailyLossAlertEnabled !== false;
	const stopTradingAlertEnabled = settings.stopTradingAlertEnabled !== false;
	const initialXauPreset = getInstrumentPreset("XAUUSD", settings.xauusdPipSize);
	const [lotSubMode, setLotSubMode] = (0, import_react.useState)("LOT_CALCULATOR");
	const [instrument, setInstrument] = (0, import_react.useState)("XAUUSD");
	const [manualBalanceSource, setManualBalanceSource] = (0, import_react.useState)("APP_BALANCE");
	const [manualCustomBalanceInput, setManualCustomBalanceInput] = (0, import_react.useState)(String(activeBalanceInRiskCurrency));
	const [manualDirection, setManualDirection] = (0, import_react.useState)("BUY");
	const [manualLotSizeInput, setManualLotSizeInput] = (0, import_react.useState)("0.01");
	const [manualEntryPriceInput, setManualEntryPriceInput] = (0, import_react.useState)(initialXauPreset.entry);
	const [manualStopLossInput, setManualStopLossInput] = (0, import_react.useState)(initialXauPreset.slBuy);
	const [manualTakeProfitInput, setManualTakeProfitInput] = (0, import_react.useState)(initialXauPreset.tpBuy);
	const [sizingCapitalSource, setSizingCapitalSource] = (0, import_react.useState)("APP_EQUITY");
	const [sizingCustomBalanceInput, setSizingCustomBalanceInput] = (0, import_react.useState)(String(activeBalanceInRiskCurrency));
	const [sizingRiskPercentInput, setSizingRiskPercentInput] = (0, import_react.useState)(String(settings.defaultRiskPercent || 1));
	const [sizingDirection, setSizingDirection] = (0, import_react.useState)("BUY");
	const [sizingEntryPriceInput, setSizingEntryPriceInput] = (0, import_react.useState)(initialXauPreset.entry);
	const [sizingStopLossInput, setSizingStopLossInput] = (0, import_react.useState)(initialXauPreset.slBuy);
	(0, import_react.useEffect)(() => {
		if (instrument !== "XAUUSD") return;
		const preset = getInstrumentPreset("XAUUSD", settings.xauusdPipSize);
		if (!preset) return;
		const isPresetSl = (val) => [
			"3950.00",
			"3950",
			"3995.00",
			"3995",
			"4050.00",
			"4050",
			"4005.00",
			"4005"
		].includes(val.trim());
		const isPresetTp = (val) => [
			"4100.00",
			"4100",
			"4010.00",
			"4010",
			"3900.00",
			"3900",
			"3990.00",
			"3990"
		].includes(val.trim());
		if (isPresetSl(manualStopLossInput)) setManualStopLossInput(manualDirection === "BUY" ? preset.slBuy : preset.slSell);
		if (isPresetTp(manualTakeProfitInput)) setManualTakeProfitInput(manualDirection === "BUY" ? preset.tpBuy : preset.tpSell);
		if (isPresetSl(sizingStopLossInput)) setSizingStopLossInput(sizingDirection === "BUY" ? preset.slBuy : preset.slSell);
	}, [settings.xauusdPipSize]);
	const instrumentSpec = (0, import_react.useMemo)(() => getInstrumentPipSpec(instrument, settings), [instrument, settings]);
	const handleInstrumentChange = (newSymbol) => {
		setInstrument(newSymbol);
		const preset = getInstrumentPreset(newSymbol, settings.xauusdPipSize);
		if (preset) {
			setManualEntryPriceInput(preset.entry);
			setManualStopLossInput(manualDirection === "BUY" ? preset.slBuy : preset.slSell);
			setManualTakeProfitInput(manualDirection === "BUY" ? preset.tpBuy : preset.tpSell);
			setSizingEntryPriceInput(preset.entry);
			setSizingStopLossInput(sizingDirection === "BUY" ? preset.slBuy : preset.slSell);
		}
	};
	const handleManualDirectionChange = (newDir) => {
		if (newDir === manualDirection) return;
		setManualDirection(newDir);
		const entryVal = parseFloat(manualEntryPriceInput);
		const slVal = parseFloat(manualStopLossInput);
		const tpVal = parseFloat(manualTakeProfitInput);
		if (Number.isFinite(entryVal) && entryVal > 0) {
			if (Number.isFinite(slVal) && slVal > 0) {
				const slDist = Math.abs(entryVal - slVal);
				const nextSl = newDir === "BUY" ? entryVal - slDist : entryVal + slDist;
				if (nextSl > 0) setManualStopLossInput(nextSl.toFixed(instrumentSpec.digits));
			}
			if (Number.isFinite(tpVal) && tpVal > 0) {
				const tpDist = Math.abs(tpVal - entryVal);
				const nextTp = newDir === "BUY" ? entryVal + tpDist : entryVal - tpDist;
				if (nextTp > 0) setManualTakeProfitInput(nextTp.toFixed(instrumentSpec.digits));
			}
		}
	};
	const handleSizingDirectionChange = (newDir) => {
		if (newDir === sizingDirection) return;
		setSizingDirection(newDir);
		const entryVal = parseFloat(sizingEntryPriceInput);
		const slVal = parseFloat(sizingStopLossInput);
		if (Number.isFinite(entryVal) && entryVal > 0 && Number.isFinite(slVal) && slVal > 0) {
			const slDist = Math.abs(entryVal - slVal);
			const nextSl = newDir === "BUY" ? entryVal - slDist : entryVal + slDist;
			if (nextSl > 0) setSizingStopLossInput(nextSl.toFixed(instrumentSpec.digits));
		}
	};
	const effectiveManualBalanceUsd = manualBalanceSource === "APP_BALANCE" ? activeBalanceUsd : Math.max(0, displayToUsd(parseFloat(manualCustomBalanceInput) || 0));
	const manualPositionPlanResult = (0, import_react.useMemo)(() => {
		const slTrim = manualStopLossInput.trim();
		const tpTrim = manualTakeProfitInput.trim();
		return calculateManualPositionPlan({
			balanceSource: manualBalanceSource,
			accountBalance: effectiveManualBalanceUsd,
			symbol: instrument,
			direction: manualDirection,
			lotSize: parseFloat(manualLotSizeInput) || 0,
			entryPrice: parseFloat(manualEntryPriceInput) || 0,
			stopLossPrice: slTrim !== "" ? parseFloat(slTrim) : null,
			takeProfitPrice: tpTrim !== "" ? parseFloat(tpTrim) : null
		}, settings);
	}, [
		manualBalanceSource,
		effectiveManualBalanceUsd,
		instrument,
		manualDirection,
		manualLotSizeInput,
		manualEntryPriceInput,
		manualStopLossInput,
		manualTakeProfitInput,
		settings
	]);
	const effectiveSizingBalanceUsd = sizingCapitalSource === "CUSTOM_BALANCE" ? Math.max(0, displayToUsd(parseFloat(sizingCustomBalanceInput) || 0)) : activeBalanceUsd;
	const effectiveSizingBasisType = sizingCapitalSource === "APP_EQUITY" ? "EQUITY" : "BALANCE";
	const automaticSizingResult = (0, import_react.useMemo)(() => {
		return calculateAutomaticLotSizing({
			symbol: instrument,
			accountBasisType: effectiveSizingBasisType,
			accountBasisAmount: effectiveSizingBalanceUsd,
			riskPercent: parseFloat(sizingRiskPercentInput) || 0,
			direction: sizingDirection,
			entryPrice: parseFloat(sizingEntryPriceInput) || 0,
			stopLossPrice: parseFloat(sizingStopLossInput) || 0
		}, settings);
	}, [
		instrument,
		effectiveSizingBasisType,
		effectiveSizingBalanceUsd,
		sizingRiskPercentInput,
		sizingDirection,
		sizingEntryPriceInput,
		sizingStopLossInput,
		settings
	]);
	const [ruleDailyLossPct, setRuleDailyLossPct] = (0, import_react.useState)(String(settings.maxDailyLossPercent || 3));
	const [ruleDailyLossAmt, setRuleDailyLossAmt] = (0, import_react.useState)(() => {
		const initUsd = toUsdFromBase(settings.maxDailyLossAmount || 75);
		return String(usdToDisplay(initUsd, initialRiskCurrency));
	});
	const [ruleConsecutiveLosses, setRuleConsecutiveLosses] = (0, import_react.useState)(String(settings.maxConsecutiveLossLimit || 3));
	const [ruleMaxDrawdownPct, setRuleMaxDrawdownPct] = (0, import_react.useState)(String(settings.maxDrawdownLimitPercent || 10));
	const [ruleMaxTradeRiskPct, setRuleMaxTradeRiskPct] = (0, import_react.useState)(String(settings.maxTradeRiskPercent || 2));
	const [ruleResetTimezone, setRuleResetTimezone] = (0, import_react.useState)(settings.resetTimezone || "WIB (UTC+7)");
	const [ruleDailyAlertOn, setRuleDailyAlertOn] = (0, import_react.useState)(settings.dailyLossAlertEnabled !== false);
	const [ruleStopAlertOn, setRuleStopAlertOn] = (0, import_react.useState)(settings.stopTradingAlertEnabled !== false);
	const [rulesSavedFeedback, setRulesSavedFeedback] = (0, import_react.useState)(false);
	(0, import_react.useEffect)(() => {
		setRuleDailyLossPct(String(settings.maxDailyLossPercent || 3));
		const initUsd = toUsdFromBase(settings.maxDailyLossAmount || 75);
		setRuleDailyLossAmt(String(riskCurrency === "IDR" && baseIsIdr ? Math.round(settings.maxDailyLossAmount || 75) : usdToDisplay(initUsd, riskCurrency)));
		setRuleConsecutiveLosses(String(settings.maxConsecutiveLossLimit || 3));
		setRuleMaxDrawdownPct(String(settings.maxDrawdownLimitPercent || 10));
		setRuleMaxTradeRiskPct(String(settings.maxTradeRiskPercent || 2));
		setRuleResetTimezone(settings.resetTimezone || "WIB (UTC+7)");
		setRuleDailyAlertOn(settings.dailyLossAlertEnabled !== false);
		setRuleStopAlertOn(settings.stopTradingAlertEnabled !== false);
	}, [settings]);
	const ruleBaseCapInRiskCur = (0, import_react.useMemo)(() => {
		const rawBaseCap = settings.startingBalance > 0 ? settings.startingBalance : activeBalance;
		if (riskCurrency === "IDR" && baseIsIdr) return Math.round(rawBaseCap);
		if (riskCurrency === "USD" && !baseIsIdr) return Number(rawBaseCap.toFixed(2));
		return usdToDisplay(toUsdFromBase(rawBaseCap), riskCurrency);
	}, [
		settings.startingBalance,
		activeBalance,
		riskCurrency,
		baseIsIdr,
		rate
	]);
	const handleRuleDailyLossPctChange = (val) => {
		setRuleDailyLossPct(val);
		const pct = parseFloat(val);
		if (Number.isFinite(pct) && pct >= 0) {
			const nextAmt = ruleBaseCapInRiskCur * pct / 100;
			setRuleDailyLossAmt(String(riskCurrency === "IDR" ? Math.round(nextAmt) : Number(nextAmt.toFixed(2))));
		}
	};
	const handleRuleDailyLossAmtChange = (val) => {
		handleCleanMoneyInput(val, (cleaned) => {
			setRuleDailyLossAmt(cleaned);
			const amt = parseFloat(cleaned);
			if (Number.isFinite(amt) && amt >= 0 && ruleBaseCapInRiskCur > 0) setRuleDailyLossPct(String(Number((amt / ruleBaseCapInRiskCur * 100).toFixed(2))));
		}, riskCurrency);
	};
	const handleSaveProtectionRules = () => {
		const baseCap = settings.startingBalance > 0 ? settings.startingBalance : activeBalance;
		const maxDailyPct = Math.max(.1, parseFloat(ruleDailyLossPct) || 3);
		const parsedAmtInRiskCur = parseFloat(ruleDailyLossAmt);
		const maxDailyAmt = Number.isFinite(parsedAmtInRiskCur) && parsedAmtInRiskCur > 0 ? usdToSettingsBase(displayToUsd(parsedAmtInRiskCur)) : Number((baseCap * maxDailyPct / 100).toFixed(baseIsIdr ? 0 : 2));
		const maxConsec = Math.max(1, Math.floor(parseFloat(ruleConsecutiveLosses) || 3));
		const maxDdPct = Math.max(1, parseFloat(ruleMaxDrawdownPct) || 10);
		const maxTradePct = Math.max(.1, parseFloat(ruleMaxTradeRiskPct) || 2);
		const maxTradeAmt = Number((baseCap * maxTradePct / 100).toFixed(baseIsIdr ? 0 : 2));
		onUpdateSettings({
			...settings,
			maxDailyLossPercent: maxDailyPct,
			maxDailyLossAmount: Math.max(1, maxDailyAmt),
			maxConsecutiveLossLimit: maxConsec,
			maxDrawdownLimitPercent: maxDdPct,
			maxTradeRiskPercent: maxTradePct,
			maxTradeRiskAmount: maxTradeAmt,
			resetTimezone: ruleResetTimezone,
			dailyLossAlertEnabled: ruleDailyAlertOn,
			stopTradingAlertEnabled: ruleStopAlertOn
		});
		setRulesSavedFeedback(true);
		setTimeout(() => setRulesSavedFeedback(false), 2500);
	};
	const [consecBalanceInput, setConsecBalanceInput] = (0, import_react.useState)(String(initialRiskCurrency === "IDR" ? Math.round(activeBalanceInRiskCurrency) : Number(activeBalanceInRiskCurrency.toFixed(2))));
	const [consecRiskInput, setConsecRiskInput] = (0, import_react.useState)(String(settings.defaultRiskPercent || 1));
	const [consecMethod, setConsecMethod] = (0, import_react.useState)("PERCENT_RUNNING_EQUITY");
	const [consecCountInput, setConsecCountInput] = (0, import_react.useState)("5");
	const handleRiskCurrencySwitch = (nextCurrency, propagateGlobal = true) => {
		if (nextCurrency === riskCurrency) return;
		const convertField = (rawStr, fallbackUsd) => {
			const parsed = Math.max(0, parseFloat(rawStr) || 0);
			if (riskCurrency === "USD" && nextCurrency === "IDR") {
				const nextVal = parsed > 0 ? Math.round(parsed * rate) : Math.round(fallbackUsd * rate);
				return String(nextVal);
			}
			if (riskCurrency === "IDR" && nextCurrency === "USD") {
				const nextVal = parsed > 0 ? Number((parsed / rate).toFixed(2)) : fallbackUsd;
				return String(nextVal);
			}
			return rawStr;
		};
		setManualCustomBalanceInput((prev) => convertField(prev, 2500));
		setSizingCustomBalanceInput((prev) => convertField(prev, 2500));
		setRuleDailyLossAmt((prev) => convertField(prev, 75));
		setConsecBalanceInput((prev) => convertField(prev, 1e3));
		setRiskCurrency(nextCurrency);
		if (propagateGlobal && nextCurrency !== preferredCurrency) setPreferredCurrency(nextCurrency);
	};
	(0, import_react.useEffect)(() => {
		if (preferredCurrency && preferredCurrency !== riskCurrency) handleRiskCurrencySwitch(preferredCurrency, false);
	}, [preferredCurrency]);
	const consecInitialBalance = Math.max(0, riskCurrency === "IDR" ? Math.round(parseFloat(consecBalanceInput) || 0) : parseFloat(consecBalanceInput) || 0);
	const consecRiskVal = Math.max(0, parseFloat(consecRiskInput) || 0);
	const consecLossesCount = Math.max(1, Math.min(50, parseInt(consecCountInput, 10) || 1));
	const effectiveConsecRiskParam = consecMethod === "PERCENT_RUNNING_EQUITY" ? consecRiskVal : consecInitialBalance * consecRiskVal / 100;
	const consecSteps = (0, import_react.useMemo)(() => {
		if (consecInitialBalance <= 0) return [];
		return simulateConsecutiveLosses(consecInitialBalance, effectiveConsecRiskParam, consecLossesCount, consecMethod);
	}, [
		consecInitialBalance,
		effectiveConsecRiskParam,
		consecLossesCount,
		consecMethod
	]);
	const finalConsecStep = consecSteps.length > 0 ? consecSteps[consecSteps.length - 1] : void 0;
	const consecRemainingBalance = finalConsecStep ? finalConsecStep.remainingEquity : consecInitialBalance;
	const consecTotalLoss = Math.max(0, consecInitialBalance - consecRemainingBalance);
	const consecDrawdownPct = finalConsecStep ? finalConsecStep.cumulativeDrawdownPercent : 0;
	const [disciplinePeriod, setDisciplinePeriod] = (0, import_react.useState)("LAST_20");
	const [showDisciplineDetails, setShowDisciplineDetails] = (0, import_react.useState)(false);
	const executedTradesSorted = (0, import_react.useMemo)(() => {
		return [...(trades || []).filter(isClosedLifecycleTrade)].sort((a, b) => {
			const tA = new Date(a.dateTime || 0).getTime();
			return new Date(b.dateTime || 0).getTime() - tA;
		});
	}, [trades]);
	const filteredDisciplineTrades = (0, import_react.useMemo)(() => {
		let subset = executedTradesSorted;
		if (disciplinePeriod === "LAST_20") subset = executedTradesSorted.slice(0, 20);
		else if (disciplinePeriod === "LAST_50") subset = executedTradesSorted.slice(0, 50);
		return [...subset].reverse();
	}, [executedTradesSorted, disciplinePeriod]);
	const disciplineEval = (0, import_react.useMemo)(() => evaluateTradingDiscipline(filteredDisciplineTrades, settings), [filteredDisciplineTrades, settings]);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
		className: "space-y-6 pb-8",
		children: [
			/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "space-y-5",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E4E4E7] dark:border-[#20252D]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h1", {
							className: "text-base sm:text-lg font-bold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7]",
							children: tr("Manajemen Risiko", "Risk Management")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-[#526071] dark:text-[#929BA9] mt-0.5",
							children: tr("Kelola risiko trading Anda secara terukur", "Manage your trading risk")
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-3",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "inline-flex items-center p-0.5 rounded-full bg-[#F4F4F5] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D]",
								children: ["USD", "IDR"].map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => handleRiskCurrencySwitch(c, true),
									className: `px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${riskCurrency === c ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
									children: c === "IDR" ? "IDR (Rp)" : "USD ($)"
								}, c))
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
								children: [
									tr("Saldo Aktif:", "Active Balance:"),
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-[#0F172A] dark:text-[#F2F4F7]",
										children: fmtBaseMoney(activeBalance)
									})
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-2 gap-6 pb-5 border-b border-[#E4E4E7] dark:border-[#20252D]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4 pr-3 sm:pr-6 border-r border-[#E4E4E7] dark:border-[#20252D]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] block mb-1",
									children: tr("Saldo", "Balance")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-xl sm:text-2xl font-bold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
									children: fmtBaseMoney(activeBalance)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] block mt-0.5",
									children: buildCrossCurrencyHint(activeBalanceInRiskCurrency)
								})
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pt-3 border-t border-[#E4E4E7] dark:border-[#20252D]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] block mb-1",
										children: tr("Batas Rugi Harian", "Loss Limit")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "text-lg sm:text-xl font-bold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
										children: fmtBaseMoney(configuredDailyLimitAmount)
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] block mt-0.5",
										children: [
											configuredDailyLimitPercent.toFixed(2),
											"% ",
											tr("dari saldo", "of balance")
										]
									})
								]
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4 pl-1 sm:pl-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] block mb-1",
									children: tr("Rugi Hari Ini", "Daily Loss")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: `text-xl sm:text-2xl font-bold font-mono-numbers tabular-nums ${actualDailyLossAmount > 0 ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#0F172A] dark:text-[#F2F4F7]"}`,
									children: actualDailyLossAmount > 0 ? `-${fmtBaseMoney(actualDailyLossAmount)}` : fmtBaseMoney(0)
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] block mt-0.5",
									children: [
										dailyLossPercentOfBalance.toFixed(2),
										"% ",
										tr("dari saldo", "of balance")
									]
								})
							] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "pt-3 border-t border-[#E4E4E7] dark:border-[#20252D]",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] block mb-1",
										children: tr("Pemakaian Batas Rugi", "Loss Usage")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: `text-lg sm:text-xl font-bold font-mono-numbers tabular-nums ${isDailyLimitExceeded ? "text-[#E11D48] dark:text-[#E05260]" : isDailyLimitWarning ? "text-[#D97706] dark:text-[#F59E0B]" : "text-[#0F172A] dark:text-[#F2F4F7]"}`,
										children: [riskUsagePercent.toFixed(1), "%"]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] block mt-0.5",
										children: [
											fmtBaseMoney(actualDailyLossAmount),
											" / ",
											fmtBaseMoney(configuredDailyLimitAmount)
										]
									})
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-2.5 pb-5 border-b border-[#E4E4E7] dark:border-[#20252D]",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
										children: tr("Pemakaian Batas Rugi", "Loss Usage")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-xs font-semibold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
										children: [
											fmtBaseMoney(actualDailyLossAmount),
											" / ",
											fmtBaseMoney(configuredDailyLimitAmount)
										]
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
									className: `text-xs font-bold font-mono-numbers tabular-nums ${isDailyLimitExceeded ? "text-[#E11D48] dark:text-[#E05260]" : isDailyLimitWarning ? "text-[#D97706] dark:text-[#F59E0B]" : "text-[#0F172A] dark:text-[#F2F4F7]"}`,
									children: [
										riskUsagePercent.toFixed(1),
										"% ",
										tr("TERPAKAI", "USED")
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "w-full h-2 rounded-full bg-[#F4F4F5] dark:bg-[#20252D] overflow-hidden",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: `h-full rounded-full transition-all duration-300 ease-out motion-reduce:transition-none ${isDailyLimitExceeded ? "bg-[#E11D48] dark:bg-[#E05260]" : isDailyLimitWarning ? "bg-[#D97706] dark:bg-[#F59E0B]" : "bg-[#0F172A] dark:bg-[#F2F4F7]"}`,
									style: { width: `${riskUsageBarWidth}%` }
								})
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex items-center justify-between text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
								children: [isDailyLimitExceeded ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-[#E11D48] dark:text-[#E05260] font-semibold",
									children: excessDailyLossAmount > 0 ? tr(`Batas Rugi Terlampaui (+${fmtBaseMoney(excessDailyLossAmount)})`, `Loss Limit Exceeded (+${fmtBaseMoney(excessDailyLossAmount)})`) : tr("Batas Rugi Tercapai (100% terpakai)", "Loss Limit Reached (100% used)")
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-[#0F172A] dark:text-[#F2F4F7]",
										children: fmtBaseMoney(remainingDailyRiskAmount)
									}),
									" ",
									tr("tersisa", "remaining")
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
									tr("Terpakai:", "Used:"),
									" ",
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("strong", {
										className: "text-[#0F172A] dark:text-[#F2F4F7]",
										children: fmtBaseMoney(actualDailyLossAmount)
									})
								] })]
							})
						]
					}),
					isDailyLimitExceeded && stopTradingAlertEnabled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-3.5 rounded-xl bg-[#E11D48]/10 dark:bg-[#E05260]/10 border border-[#E11D48]/30 dark:border-[#E05260]/30 text-[#E11D48] dark:text-[#E05260] text-xs flex items-start gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold block",
							children: tr("Peringatan Berhenti Trading: Batas Rugi Harian Tercapai", "Stop Trading Alert: Daily Loss Limit Reached")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] opacity-90",
							children: tr(`Kerugian terealisasi hari ini (${fmtBaseMoney(actualDailyLossAmount)}) telah mencapai batas harian Anda (${fmtBaseMoney(configuredDailyLimitAmount)}). Hentikan trading hingga reset harian (${settings.resetTimezone || "00:00 WIB"}).`, `Today's realized loss (${fmtBaseMoney(actualDailyLossAmount)}) has reached your daily limit (${fmtBaseMoney(configuredDailyLimitAmount)}). Pause trading until daily reset (${settings.resetTimezone || "00:00 WIB"}).`)
						})] })]
					}),
					isDailyLimitWarning && dailyLossAlertEnabled && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "p-3.5 rounded-xl bg-[#D97706]/10 dark:bg-[#F59E0B]/10 border border-[#D97706]/30 dark:border-[#F59E0B]/30 text-[#B45309] dark:text-[#F59E0B] text-xs flex items-start gap-2.5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "font-semibold block",
							children: tr(`Peringatan Rugi Harian: ${riskUsagePercent.toFixed(1)}% dari Batas Terpakai`, `Daily Loss Alert: ${riskUsagePercent.toFixed(1)}% of Limit Used`)
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-[11px] opacity-90",
							children: tr(`Sisa kuota risiko harian adalah ${fmtBaseMoney(remainingDailyRiskAmount)}. Kurangi ukuran posisi atau hentikan trading jika kualitas setup rendah.`, `Remaining daily risk allowance is ${fmtBaseMoney(remainingDailyRiskAmount)}. Reduce position size or stop trading if setup quality is low.`)
						})] })]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "space-y-3 pt-1",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center justify-between",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
								children: tr("Pilih Fitur", "Select Feature")
							}), activeTool && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
								className: "text-[11px] text-[#526071] dark:text-[#929BA9]",
								children: tr("Klik fitur aktif untuk menutup", "Click active feature to collapse")
							})]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-3 gap-2.5",
							children: RISK_TOOLS_META.map((tool) => {
								const isSelected = activeTool === tool.id;
								return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
									type: "button",
									"aria-expanded": isSelected,
									onClick: () => handleToggleTool(tool.id),
									className: `group px-4 py-3 rounded-2xl border text-left transition-all duration-200 flex items-center justify-between gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${isSelected ? "bg-[#0F172A] text-white border-[#0F172A] dark:bg-white dark:text-[#050607] dark:border-white" : "bg-white dark:bg-[#101318] border-[#E4E4E7] dark:border-[#20252D] text-[#0F172A] dark:text-[#F2F4F7] hover:border-[#526071] dark:hover:border-[#2A313C] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none"}`,
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "min-w-0",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs font-semibold block truncate",
											children: tr(tool.titleId, tool.titleEn)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `text-[10px] block truncate mt-0.5 ${isSelected ? "text-white/75 dark:text-[#050607]/70" : "text-[#526071] dark:text-[#929BA9]"}`,
											children: tr(tool.subtitleId, tool.subtitleEn)
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)(ChevronDown, { className: `h-4 w-4 shrink-0 transition-transform duration-200 motion-reduce:transition-none ${isSelected ? "rotate-180 text-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9]"}` })]
								}, tool.id);
							})
						})]
					})
				]
			}),
			activeTool === "lot-calc" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pt-5 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-6 animate-in fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E4E4E7] dark:border-[#20252D]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-sm font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7]",
						children: lotSubMode === "LOT_CALCULATOR" ? tr("Simulasi Lot Manual", "Manual Lot Simulator") : tr("Hitung Lot Otomatis (% Risiko)", "Auto Lot Sizing (% Risk)")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-[#526071] dark:text-[#929BA9] mt-0.5",
						children: lotSubMode === "LOT_CALCULATOR" ? tr("Masukkan ukuran Lot pilihan Anda → cek nominal potensi Rugi ($) & Profit ($) sebelum entry", "Enter your chosen Lot size → check exact $ Risk & $ Profit before entering a trade") : tr("Masukkan batas % risiko akun → dapatkan ukuran Lot ideal secara otomatis sesuai jarak Stop Loss", "Enter your account % risk limit → automatically get the ideal Lot size for your Stop Loss distance")
					})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "inline-grid grid-cols-2 p-1 rounded-full bg-[#F4F4F5] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setLotSubMode("LOT_CALCULATOR"),
							className: `px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${lotSubMode === "LOT_CALCULATOR" ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
							children: tr("Simulasi Lot", "Lot Simulator")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
							type: "button",
							onClick: () => setLotSubMode("LOT_SIZING"),
							className: `px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${lotSubMode === "LOT_SIZING" ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
							children: tr("Cari Lot (% Risiko)", "Auto Lot (% Risk)")
						})]
					})]
				}), lotSubMode === "LOT_CALCULATOR" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 lg:grid-cols-12 gap-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "lg:col-span-6 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
										children: tr(`Saldo Akun (${riskCurrencySymbol})`, `Account Balance (${riskCurrencySymbol})`)
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => handleRiskCurrencySwitch(riskCurrency === "IDR" ? "USD" : "IDR", true),
											className: "inline-flex items-center gap-1 text-[10px] font-semibold text-[#0F172A] dark:text-[#F2F4F7] hover:underline cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
											title: tr("Ubah mata uang dan konversi otomatis", "Switch currency and convert automatically"),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRightLeft, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												tr("Ke", "To"),
												" ",
												riskCurrency === "IDR" ? "USD" : "IDR"
											] })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: manualBalanceSource,
											onChange: (e) => setManualBalanceSource(e.target.value),
											className: "rounded-full bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] px-3 py-1 text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "APP_BALANCE",
												children: tr("Saldo Aplikasi", "App Balance")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
												value: "CUSTOM_BALANCE",
												children: tr("Saldo Kustom", "Custom Balance")
											})]
										})]
									})]
								}), manualBalanceSource === "APP_BALANCE" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] px-3.5 py-2.5 flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-base font-bold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] block",
										children: fmtBaseMoney(activeBalance)
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
										children: buildCrossCurrencyHint(activeBalanceInRiskCurrency)
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] text-[#526071] dark:text-[#929BA9] shrink-0",
										children: tr("Saldo Aplikasi", "App Balance")
									})]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "relative",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold font-mono-numbers text-[#526071] dark:text-[#929BA9] pointer-events-none",
												children: riskCurrencySymbol
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												inputMode: "decimal",
												value: formatMoneyInputForDisplay(manualCustomBalanceInput, riskCurrency),
												onChange: (e) => handleCleanMoneyInput(e.target.value, setManualCustomBalanceInput, riskCurrency),
												className: `w-full rounded-xl bg-white dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none ${riskCurrency === "IDR" ? "pl-9" : "pl-7"} pr-3.5 py-2.5 text-sm font-semibold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40`,
												placeholder: riskCurrency === "IDR" ? "25.000.000" : "2500"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex flex-wrap items-center gap-1",
											children: (riskCurrency === "IDR" ? CAPITAL_PRESETS_IDR : CAPITAL_PRESETS_USD).map((preset) => {
												const isSelected = Math.abs((parseFloat(manualCustomBalanceInput) || 0) - preset.value) < .01;
												return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setManualCustomBalanceInput(String(preset.value)),
													className: `px-2.5 py-0.5 rounded-full text-[10px] font-mono-numbers tabular-nums transition-colors border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${isSelected ? "bg-[#0F172A] text-white border-[#0F172A] dark:bg-white dark:text-[#050607] dark:border-white" : "bg-transparent text-[#526071] dark:text-[#929BA9] border-[#E4E4E7] dark:border-[#20252D] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
													children: preset.label
												}, preset.label);
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
											children: buildCrossCurrencyHint(parseFloat(manualCustomBalanceInput) || 0)
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
									children: tr("Instrumen", "Instrument")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: instrument,
									onChange: (e) => handleInstrumentChange(e.target.value),
									className: "w-full rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] px-3.5 py-2.5 text-sm font-semibold text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
									children: Object.keys(MT5_SYMBOL_REGISTRY).map((sym) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: sym,
										children: sym
									}, sym))
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
									children: tr("Arah Posisi", "Direction")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "grid grid-cols-2 gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => handleManualDirectionChange("BUY"),
										className: `py-2.5 px-3 rounded-full border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${manualDirection === "BUY" ? "bg-[#059669]/12 dark:bg-[#00A878]/15 text-[#059669] dark:text-[#00A878] border-[#059669]/45 dark:border-[#00A878]/50" : "bg-white dark:bg-[#101318] text-[#526071] dark:text-[#929BA9] border-[#E4E4E7] dark:border-[#20252D] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
										children: "BUY"
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => handleManualDirectionChange("SELL"),
										className: `py-2.5 px-3 rounded-full border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${manualDirection === "SELL" ? "bg-[#E11D48]/12 dark:bg-[#E05260]/15 text-[#E11D48] dark:text-[#E05260] border-[#E11D48]/45 dark:border-[#E05260]/50" : "bg-white dark:bg-[#101318] text-[#526071] dark:text-[#929BA9] border-[#E4E4E7] dark:border-[#20252D] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
										children: "SELL"
									})]
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between mb-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
										children: tr("Ukuran Lot", "Lot Size")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex items-center gap-1",
										children: MANUAL_LOT_QUICK_OPTIONS.map((opt) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setManualLotSizeInput(opt),
											className: `px-2.5 py-0.5 rounded-full text-[10px] font-mono-numbers tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${parseFloat(manualLotSizeInput) === parseFloat(opt) ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607] font-semibold" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
											children: opt
										}, opt))
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: manualPositionPlanResult.contractSpec.lotStep,
									min: manualPositionPlanResult.contractSpec.minLot,
									max: manualPositionPlanResult.contractSpec.maxLot,
									value: manualLotSizeInput,
									onChange: (e) => setManualLotSizeInput(e.target.value),
									className: "w-full rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] px-3.5 py-2.5 text-sm font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
									placeholder: "0.01"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
									children: tr("Harga Entry", "Entry Price")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: "any",
									value: manualEntryPriceInput,
									onChange: (e) => setManualEntryPriceInput(e.target.value),
									className: "w-full rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] px-3.5 py-2.5 text-sm font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40"
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
									children: "Stop Loss"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: "any",
									value: manualStopLossInput,
									onChange: (e) => setManualStopLossInput(e.target.value),
									className: "w-full rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] px-3.5 py-2.5 text-sm font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
									children: "Take Profit"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: "any",
									value: manualTakeProfitInput,
									onChange: (e) => setManualTakeProfitInput(e.target.value),
									className: "w-full rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] px-3.5 py-2.5 text-sm font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40"
								})] })]
							}),
							(manualPositionPlanResult.lotError || manualPositionPlanResult.slError || manualPositionPlanResult.tpError || manualPositionPlanResult.errorMessage) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3 rounded-xl bg-[#E11D48]/10 dark:bg-[#E05260]/10 border border-[#E11D48]/30 dark:border-[#E05260]/30 text-[#E11D48] dark:text-[#E05260] text-xs flex items-start gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: manualPositionPlanResult.lotError || manualPositionPlanResult.slError || manualPositionPlanResult.tpError || manualPositionPlanResult.errorMessage })]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "lg:col-span-6 lg:pl-6 lg:border-l lg:border-[#E4E4E7] lg:dark:border-[#20252D] flex flex-col justify-between space-y-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between pb-3 border-b border-[#E4E4E7] dark:border-[#20252D]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7]",
										children: tr("Analisis Posisi", "Position Analysis")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
										children: [
											instrument,
											" · ",
											manualDirection,
											" · ",
											manualPositionPlanResult.lotSize || 0,
											" Lot"
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2 pb-4 border-b border-[#E4E4E7] dark:border-[#20252D]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs text-[#526071] dark:text-[#929BA9]",
												children: tr("Jarak Stop Loss", "Stop Loss Distance")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs font-mono-numbers tabular-nums font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
												children: manualPositionPlanResult.isLotValid && manualPositionPlanResult.isStopLossValid ? `${manualPositionPlanResult.slDistancePips} pips` : "--"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs text-[#526071] dark:text-[#929BA9]",
												children: tr("Potensi Rugi", "Potential Loss")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-base font-bold font-mono-numbers tabular-nums text-[#E11D48] dark:text-[#E05260]",
												children: manualPositionPlanResult.isLotValid && manualPositionPlanResult.isStopLossValid ? `-${fmtMoney(manualPositionPlanResult.potentialLossUsd)}` : "--"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs text-[#526071] dark:text-[#929BA9]",
												children: tr("Risiko (% dari Saldo)", "Risk (% of Balance)")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs font-semibold font-mono-numbers tabular-nums text-[#E11D48] dark:text-[#E05260]",
												children: manualPositionPlanResult.isLotValid && manualPositionPlanResult.isStopLossValid ? `${manualPositionPlanResult.riskPercentOfBalance.toFixed(2)}%` : "--"
											})]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2 pb-4 border-b border-[#E4E4E7] dark:border-[#20252D]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs text-[#526071] dark:text-[#929BA9]",
											children: tr("Jarak Take Profit", "Take Profit Distance")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs font-mono-numbers tabular-nums font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
											children: manualPositionPlanResult.isLotValid && manualPositionPlanResult.isTakeProfitValid ? `${manualPositionPlanResult.tpDistancePips} pips` : "--"
										})]
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs text-[#526071] dark:text-[#929BA9]",
											children: tr("Potensi Profit", "Potential Profit")
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-base font-bold font-mono-numbers tabular-nums text-[#059669] dark:text-[#00A878]",
											children: manualPositionPlanResult.isLotValid && manualPositionPlanResult.isTakeProfitValid ? `+${fmtMoney(manualPositionPlanResult.potentialProfitUsd)}` : "--"
										})]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between py-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
										children: tr("Risiko / Imbalan (R:R)", "Risk / Reward")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-base font-bold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
										children: manualPositionPlanResult.isLotValid && manualPositionPlanResult.hasRiskReward ? manualPositionPlanResult.riskRewardFormatted : "--"
									})]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-3 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-1 text-[11px] text-[#526071] dark:text-[#929BA9]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: tr("Hasil merupakan estimasi sebelum biaya komisi dan swap.", "Results are estimates before broker commission and swap fees.") }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-mono-numbers tabular-nums",
								children: [
									tr("Kontrak:", "Contract:"),
									" ",
									manualPositionPlanResult.contractSpec.contractSize.toLocaleString(),
									" · 1 pip =",
									" ",
									manualPositionPlanResult.contractSpec.pipSize,
									instrument === "XAUUSD" && (manualPositionPlanResult.contractSpec.pipSize === 1 ? " (4000 → 3950 = 50 pips)" : " (4000 → 3995 = 50 pips)"),
									" ",
									"· ",
									tr("Lot Min:", "Min Lot:"),
									" ",
									manualPositionPlanResult.contractSpec.minLot,
									" (Step",
									" ",
									manualPositionPlanResult.contractSpec.lotStep,
									")"
								]
							})]
						})]
					})]
				}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 lg:grid-cols-12 gap-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "lg:col-span-6 space-y-4",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
										children: tr(`Basis Modal Akun (${riskCurrencySymbol})`, `Account Balance (${riskCurrencySymbol})`)
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => handleRiskCurrencySwitch(riskCurrency === "IDR" ? "USD" : "IDR", true),
											className: "inline-flex items-center gap-1 text-[10px] font-semibold text-[#0F172A] dark:text-[#F2F4F7] hover:underline cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
											title: tr("Ubah mata uang dan konversi otomatis", "Switch currency and convert automatically"),
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRightLeft, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												tr("Ke", "To"),
												" ",
												riskCurrency === "IDR" ? "USD" : "IDR"
											] })]
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
											value: sizingCapitalSource,
											onChange: (e) => setSizingCapitalSource(e.target.value),
											className: "rounded-full bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none px-3 py-1 text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "APP_EQUITY",
													children: tr("Ekuitas Aplikasi", "App Equity")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "APP_BALANCE",
													children: tr("Saldo Aplikasi", "App Balance")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
													value: "CUSTOM_BALANCE",
													children: tr("Saldo Kustom", "Custom Balance")
												})
											]
										})]
									})]
								}), sizingCapitalSource !== "CUSTOM_BALANCE" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] px-3.5 py-2.5 flex items-center justify-between gap-2",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-base font-bold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] block",
										children: fmtBaseMoney(activeBalance)
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
										children: buildCrossCurrencyHint(activeBalanceInRiskCurrency)
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] text-[#526071] dark:text-[#929BA9] shrink-0",
										children: sizingCapitalSource === "APP_EQUITY" ? tr("Ekuitas Aplikasi", "App Equity") : tr("Saldo Aplikasi", "App Balance")
									})]
								}) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "relative",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold font-mono-numbers text-[#526071] dark:text-[#929BA9] pointer-events-none",
												children: riskCurrencySymbol
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
												type: "text",
												inputMode: "decimal",
												value: formatMoneyInputForDisplay(sizingCustomBalanceInput, riskCurrency),
												onChange: (e) => handleCleanMoneyInput(e.target.value, setSizingCustomBalanceInput, riskCurrency),
												className: `w-full rounded-xl bg-white dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none ${riskCurrency === "IDR" ? "pl-9" : "pl-7"} pr-3.5 py-2.5 text-sm font-semibold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40`,
												placeholder: riskCurrency === "IDR" ? "25.000.000" : "2500"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: "flex flex-wrap items-center gap-1",
											children: (riskCurrency === "IDR" ? CAPITAL_PRESETS_IDR : CAPITAL_PRESETS_USD).map((preset) => {
												const isSelected = Math.abs((parseFloat(sizingCustomBalanceInput) || 0) - preset.value) < .01;
												return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
													type: "button",
													onClick: () => setSizingCustomBalanceInput(String(preset.value)),
													className: `px-2.5 py-0.5 rounded-full text-[10px] font-mono-numbers tabular-nums transition-colors border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${isSelected ? "bg-[#0F172A] text-white border-[#0F172A] dark:bg-white dark:text-[#050607] dark:border-white" : "bg-transparent text-[#526071] dark:text-[#929BA9] border-[#E4E4E7] dark:border-[#20252D] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
													children: preset.label
												}, preset.label);
											})
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
											className: "text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
											children: buildCrossCurrencyHint(parseFloat(sizingCustomBalanceInput) || 0)
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
									children: tr("Instrumen", "Instrument")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("select", {
									value: instrument,
									onChange: (e) => handleInstrumentChange(e.target.value),
									className: "w-full rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] px-3.5 py-2.5 text-sm font-semibold text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
									children: Object.keys(MT5_SYMBOL_REGISTRY).map((sym) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: sym,
										children: sym
									}, sym))
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between mb-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
										children: tr("Risiko per Trade (%)", "Risk per Trade (%)")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
										className: "flex items-center gap-1",
										children: POSITION_SIZING_RISK_PRESETS.map((pct) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => setSizingRiskPercentInput(String(pct)),
											className: `px-2.5 py-0.5 rounded-full text-[10px] font-mono-numbers tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${parseFloat(sizingRiskPercentInput) === pct ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607] font-semibold" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
											children: [pct, "%"]
										}, pct))
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: "0.1",
									min: "0.01",
									max: "100",
									value: sizingRiskPercentInput,
									onChange: (e) => setSizingRiskPercentInput(e.target.value),
									className: "w-full rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] px-3.5 py-2.5 text-sm font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
									placeholder: "1.00"
								})] })]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
								children: tr("Arah Posisi", "Direction")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-2 gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => handleSizingDirectionChange("BUY"),
									className: `py-2.5 px-3 rounded-full border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${sizingDirection === "BUY" ? "bg-[#059669]/12 dark:bg-[#00A878]/15 text-[#059669] dark:text-[#00A878] border-[#059669]/45 dark:border-[#00A878]/50" : "bg-white dark:bg-[#101318] text-[#526071] dark:text-[#929BA9] border-[#E4E4E7] dark:border-[#20252D] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
									children: "BUY"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => handleSizingDirectionChange("SELL"),
									className: `py-2.5 px-3 rounded-full border text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${sizingDirection === "SELL" ? "bg-[#E11D48]/12 dark:bg-[#E05260]/15 text-[#E11D48] dark:text-[#E05260] border-[#E11D48]/45 dark:border-[#E05260]/50" : "bg-white dark:bg-[#101318] text-[#526071] dark:text-[#929BA9] border-[#E4E4E7] dark:border-[#20252D] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
									children: "SELL"
								})]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
									children: tr("Harga Entry", "Entry Price")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: "any",
									value: sizingEntryPriceInput,
									onChange: (e) => setSizingEntryPriceInput(e.target.value),
									className: "w-full rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] px-3.5 py-2.5 text-sm font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40"
								})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
									children: "Stop Loss"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: "any",
									value: sizingStopLossInput,
									onChange: (e) => setSizingStopLossInput(e.target.value),
									className: "w-full rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] px-3.5 py-2.5 text-sm font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40"
								})] })]
							}),
							!automaticSizingResult.isValid && automaticSizingResult.errorMessage && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3 rounded-xl bg-[#E11D48]/10 dark:bg-[#E05260]/10 border border-[#E11D48]/30 dark:border-[#E05260]/30 text-[#E11D48] dark:text-[#E05260] text-xs flex items-start gap-2",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: automaticSizingResult.errorMessage })]
							}),
							automaticSizingResult.isValid && automaticSizingResult.executionNotice && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3.5 rounded-xl bg-[#D97706]/10 dark:bg-[#F59E0B]/10 border border-[#D97706]/30 dark:border-[#F59E0B]/30 text-[#B45309] dark:text-[#F59E0B] text-xs flex items-start gap-2.5",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(TriangleAlert, { className: "h-4 w-4 shrink-0 mt-0.5" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: automaticSizingResult.executionNotice })]
							})
						]
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "lg:col-span-6 lg:pl-6 lg:border-l lg:border-[#E4E4E7] lg:dark:border-[#20252D] flex flex-col justify-between space-y-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between pb-3 border-b border-[#E4E4E7] dark:border-[#20252D]",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7]",
										children: tr("Hasil Perhitungan", "Result")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "text-xs font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
										children: [
											instrument,
											" · ",
											sizingDirection
										]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pb-4 border-b border-[#E4E4E7] dark:border-[#20252D]",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs text-[#526071] dark:text-[#929BA9] block mb-1",
											children: tr("Rekomendasi Lot", "Recommended Lot")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
											className: `text-2xl sm:text-3xl font-bold font-mono-numbers tabular-nums ${automaticSizingResult.isValid && automaticSizingResult.isExecutable ? "text-[#0F172A] dark:text-[#F2F4F7]" : "text-[#D97706] dark:text-[#F59E0B]"}`,
											children: automaticSizingResult.isValid ? automaticSizingResult.isExecutable ? `${automaticSizingResult.recommendedLot.toFixed(2)} Lot` : tr("0.00 (Tidak dapat dieksekusi < Lot Min)", "0.00 (Not executable < Min Lot)") : "0.00"
										}),
										automaticSizingResult.isValid && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
											className: "text-[11px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] block mt-1",
											children: [
												tr("Lot Mentah:", "Raw Lot:"),
												" ",
												automaticSizingResult.rawLot.toFixed(4),
												" · Step:",
												" ",
												automaticSizingResult.contractSpec.lotStep,
												" (Floored)"
											]
										})
									]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2.5 text-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between py-1.5 border-b border-[#E4E4E7] dark:border-[#20252D]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[#526071] dark:text-[#929BA9]",
												children: tr("Nominal Risiko", "Risk Amount")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono-numbers tabular-nums font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
												children: fmtMoney(automaticSizingResult.riskAmountUsd)
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between py-1.5 border-b border-[#E4E4E7] dark:border-[#20252D]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[#526071] dark:text-[#929BA9]",
												children: tr("Risiko Aktual", "Actual Risk")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono-numbers tabular-nums font-semibold text-[#E11D48] dark:text-[#E05260]",
												children: automaticSizingResult.isValid ? `${automaticSizingResult.actualRiskPercent.toFixed(2)}% (${fmtMoney(automaticSizingResult.actualLossUsd)})` : "--"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between py-1.5 border-b border-[#E4E4E7] dark:border-[#20252D]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[#526071] dark:text-[#929BA9]",
												children: tr("Jarak Stop Loss", "Stop Loss Distance")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "font-mono-numbers tabular-nums font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
												children: automaticSizingResult.isValid ? `${automaticSizingResult.slDistancePips} pips` : "--"
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between py-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[#526071] dark:text-[#929BA9]",
												children: tr("Batas Risiko Maksimum", "Maximum Allowed Risk")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono-numbers tabular-nums font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
												children: [
													automaticSizingResult.maximumAllowedRiskPercent.toFixed(2),
													"% (",
													fmtMoney(automaticSizingResult.riskAmountUsd),
													")"
												]
											})]
										})
									]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "pt-3 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-1 text-[11px] text-[#526071] dark:text-[#929BA9]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { children: tr(`Rekomendasi Lot selalu dibulatkan ke bawah (floor) sesuai Lot Step (${automaticSizingResult.contractSpec.lotStep}) agar Risiko Aktual tidak pernah melampaui batas risiko yang dipilih.`, `Recommended Lot is always rounded down (floored) to the Lot Step (${automaticSizingResult.contractSpec.lotStep}) so Actual Risk never exceeds your selected risk limit.`) }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", {
								className: "font-mono-numbers tabular-nums",
								children: [
									tr("Kontrak:", "Contract:"),
									" ",
									automaticSizingResult.contractSpec.contractSize.toLocaleString(),
									" · 1 pip =",
									" ",
									automaticSizingResult.contractSpec.pipSize,
									instrument === "XAUUSD" && (automaticSizingResult.contractSpec.pipSize === 1 ? " (4000 → 3950 = 50 pips)" : " (4000 → 3995 = 50 pips)"),
									" ",
									"· ",
									tr("Lot Min:", "Min Lot:"),
									" ",
									automaticSizingResult.contractSpec.minLot,
									" (Step",
									" ",
									automaticSizingResult.contractSpec.lotStep,
									")"
								]
							})]
						})]
					})]
				})]
			}),
			activeTool === "protection-rules" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pt-5 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-6 animate-in fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none",
				children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "pb-4 border-b border-[#E4E4E7] dark:border-[#20252D]",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
						className: "text-sm font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7]",
						children: tr("Proteksi & Aturan Risiko", "Risk Protection & Rules")
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
						className: "text-xs text-[#526071] dark:text-[#929BA9] mt-0.5",
						children: tr("Batas kerugian harian dan pengaturan risiko akun", "Daily limits and risk settings")
					})]
				}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
					className: "grid grid-cols-1 md:grid-cols-2 gap-6",
					children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
						className: "space-y-4",
						children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-1 sm:grid-cols-2 gap-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
									children: tr("Batas Rugi Harian (%)", "Daily Loss Limit (%)")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: "0.1",
									min: "0.1",
									max: "100",
									value: ruleDailyLossPct,
									onChange: (e) => handleRuleDailyLossPctChange(e.target.value),
									className: "w-full rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] px-3.5 py-2.5 text-sm font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-center justify-between mb-1.5",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
											className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
											children: tr(`Maksimum Rugi Harian (${riskCurrencySymbol})`, `Maximum Daily Loss (${riskCurrencySymbol})`)
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
											type: "button",
											onClick: () => handleRiskCurrencySwitch(riskCurrency === "IDR" ? "USD" : "IDR", true),
											className: "inline-flex items-center gap-1 text-[10px] font-semibold text-[#0F172A] dark:text-[#F2F4F7] hover:underline cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRightLeft, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
												tr("Ke", "To"),
												" ",
												riskCurrency === "IDR" ? "USD" : "IDR"
											] })]
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "relative",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold font-mono-numbers text-[#526071] dark:text-[#929BA9] pointer-events-none",
											children: riskCurrencySymbol
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
											type: "text",
											inputMode: "decimal",
											value: formatMoneyInputForDisplay(ruleDailyLossAmt, riskCurrency),
											onChange: (e) => handleRuleDailyLossAmtChange(e.target.value),
											className: `w-full rounded-xl bg-white dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none ${riskCurrency === "IDR" ? "pl-9" : "pl-7"} pr-3.5 py-2.5 text-sm font-semibold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40`
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
										className: "text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] mt-1",
										children: buildCrossCurrencyHint(parseFloat(ruleDailyLossAmt) || 0)
									})
								] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
									children: tr("Batas Loss Beruntun (Trade)", "Consecutive Loss Limit (Trades)")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: "1",
									min: "1",
									max: "20",
									value: ruleConsecutiveLosses,
									onChange: (e) => setRuleConsecutiveLosses(e.target.value),
									className: "w-full rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] px-3.5 py-2.5 text-sm font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
									children: tr("Maksimum Drawdown (%)", "Maximum Drawdown (%)")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: "0.5",
									min: "1",
									max: "100",
									value: ruleMaxDrawdownPct,
									onChange: (e) => setRuleMaxDrawdownPct(e.target.value),
									className: "w-full rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] px-3.5 py-2.5 text-sm font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
									children: tr("Maks Risiko per Trade (%)", "Max Risk per Trade (%)")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
									type: "number",
									step: "0.1",
									min: "0.1",
									max: "100",
									value: ruleMaxTradeRiskPct,
									onChange: (e) => setRuleMaxTradeRiskPct(e.target.value),
									className: "w-full rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] px-3.5 py-2.5 text-sm font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40"
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
									className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
									children: tr("Waktu Reset Harian", "Daily Reset")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
									value: ruleResetTimezone,
									onChange: (e) => setRuleResetTimezone(e.target.value),
									className: "w-full rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] px-3.5 py-2.5 text-sm text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "WIB (UTC+7)",
											children: "00:00 WIB (UTC+7)"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "WITA (UTC+8)",
											children: "00:00 WITA (UTC+8)"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "WIT (UTC+9)",
											children: "00:00 WIT (UTC+9)"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
											value: "UTC (Server)",
											children: "00:00 UTC (Server)"
										})
									]
								})] })
							]
						})
					}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "md:pl-6 md:border-l md:border-[#E4E4E7] md:dark:border-[#20252D] flex flex-col justify-between space-y-5",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-4",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7] block pb-2.5 border-b border-[#E4E4E7] dark:border-[#20252D]",
									children: tr("Pengaturan Peringatan", "Alert Settings")
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between py-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-medium text-[#0F172A] dark:text-[#F2F4F7] block",
										children: tr("Peringatan Rugi Harian", "Daily Loss Alert")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] text-[#526071] dark:text-[#929BA9]",
										children: tr("Banner peringatan saat kerugian harian mencapai 75% dari batas harian", "Warning banner when daily loss reaches 75% of daily limit")
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setRuleDailyAlertOn((v) => !v),
										className: `px-3.5 py-1 rounded-full text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${ruleDailyAlertOn ? "bg-[#0F172A] text-white border-[#0F172A] dark:bg-white dark:text-[#050607] dark:border-white" : "bg-transparent text-[#526071] dark:text-[#929BA9] border-[#E4E4E7] dark:border-[#20252D]"}`,
										children: ruleDailyAlertOn ? tr("AKTIF", "ON") : tr("NONAKTIF", "OFF")
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between py-1",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-medium text-[#0F172A] dark:text-[#F2F4F7] block",
										children: tr("Peringatan Berhenti Trading", "Stop Trading Alert")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[11px] text-[#526071] dark:text-[#929BA9]",
										children: tr("Banner peringatan saat kerugian harian mencapai 100% dari batas harian", "Alert banner when daily loss reaches 100% of daily limit")
									})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
										type: "button",
										onClick: () => setRuleStopAlertOn((v) => !v),
										className: `px-3.5 py-1 rounded-full text-xs font-semibold border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${ruleStopAlertOn ? "bg-[#0F172A] text-white border-[#0F172A] dark:bg-white dark:text-[#050607] dark:border-white" : "bg-transparent text-[#526071] dark:text-[#929BA9] border-[#E4E4E7] dark:border-[#20252D]"}`,
										children: ruleStopAlertOn ? tr("AKTIF", "ON") : tr("NONAKTIF", "OFF")
									})]
								})
							]
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "space-y-3 pt-3 border-t border-[#E4E4E7] dark:border-[#20252D]",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
								type: "button",
								onClick: handleSaveProtectionRules,
								className: "w-full rounded-full bg-[#0F172A] hover:bg-[#1E293B] dark:bg-white dark:hover:bg-[#E2E8F0] text-white dark:text-[#050607] text-xs font-semibold py-2.5 px-4 transition-colors inline-flex items-center justify-center gap-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
								children: rulesSavedFeedback ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(Check, { className: "h-4 w-4" }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Pengaturan Tersimpan", "Settings Saved") })] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Simpan Pengaturan", "Save Settings") })
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
								className: "text-[11px] text-[#526071] dark:text-[#929BA9]",
								children: tr("Catatan: Peringatan proteksi risiko berfungsi sebagai pengingat di dalam aplikasi dan tolok ukur evaluasi disiplin di VLO. Fitur ini tidak memblokir order secara otomatis di terminal broker Anda.", "Note: Risk protection alerts operate as in-app warnings and discipline evaluation benchmarks inside VLO. They do not automatically block orders at your broker terminal.")
							})]
						})]
					})]
				})]
			}),
			activeTool === "consecutive-loss" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pt-5 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-6 animate-in fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E4E4E7] dark:border-[#20252D]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7]",
							children: tr("Simulasi Loss Beruntun", "Consecutive Loss Simulation")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-[#526071] dark:text-[#929BA9] mt-0.5",
							children: tr("Simulasi ketahanan modal terhadap kerugian beruntun dalam USD & IDR", "Consecutive loss simulation in USD & IDR")
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex flex-wrap items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "inline-flex items-center p-0.5 rounded-full bg-[#F4F4F5] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D]",
								children: ["USD", "IDR"].map((c) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => handleRiskCurrencySwitch(c, true),
									className: `px-3 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${riskCurrency === c ? "bg-[#0F172A] text-white dark:bg-white dark:text-[#050607]" : "text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
									children: c === "IDR" ? "IDR (Rp)" : "USD ($)"
								}, c))
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
								type: "button",
								onClick: () => setConsecBalanceInput(String(activeBalanceInRiskCurrency)),
								className: "px-3.5 py-1.5 rounded-full border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] hover:border-[#0F172A]/45 dark:hover:border-white/45 text-xs font-medium text-[#0F172A] dark:text-[#F2F4F7] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none transition-colors font-mono-numbers tabular-nums cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
								children: [
									tr("Gunakan Saldo Akun", "Use Account Balance"),
									" (",
									formatExactCurrency(activeBalanceInRiskCurrency, riskCurrency),
									")"
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4 items-start",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between mb-1.5",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
										className: "text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
										children: tr(`Saldo Awal (${riskCurrencySymbol})`, `Initial Balance (${riskCurrencySymbol})`)
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", {
										type: "button",
										onClick: () => handleRiskCurrencySwitch(riskCurrency === "IDR" ? "USD" : "IDR", true),
										className: "inline-flex items-center gap-1 text-[10px] font-semibold text-[#0F172A] dark:text-[#F2F4F7] hover:underline cursor-pointer rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)(ArrowRightLeft, { className: "w-3 h-3" }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
											tr("Ke", "To"),
											" ",
											riskCurrency === "IDR" ? "USD" : "IDR"
										] })]
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "relative",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold font-mono-numbers text-[#526071] dark:text-[#929BA9] pointer-events-none",
										children: riskCurrencySymbol
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
										type: "text",
										inputMode: "decimal",
										value: formatMoneyInputForDisplay(consecBalanceInput, riskCurrency),
										onChange: (e) => handleCleanMoneyInput(e.target.value, setConsecBalanceInput, riskCurrency),
										className: `w-full rounded-xl bg-white dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none ${riskCurrency === "IDR" ? "pl-9" : "pl-7"} pr-3.5 py-2.5 text-sm font-semibold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40`,
										placeholder: riskCurrency === "IDR" ? "10.000.000" : "1000"
									})]
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "flex flex-wrap items-center gap-1 mt-1.5",
									children: (riskCurrency === "IDR" ? CAPITAL_PRESETS_IDR : CAPITAL_PRESETS_USD).map((preset) => {
										const isSelected = Math.abs(consecInitialBalance - preset.value) < .01;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
											type: "button",
											onClick: () => setConsecBalanceInput(String(preset.value)),
											className: `px-2 py-0.5 rounded-full text-[10px] font-mono-numbers tabular-nums transition-colors border cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40 ${isSelected ? "bg-[#0F172A] text-white border-[#0F172A] dark:bg-white dark:text-[#050607] dark:border-white" : "bg-transparent text-[#526071] dark:text-[#929BA9] border-[#E4E4E7] dark:border-[#20252D] hover:text-[#0F172A] dark:hover:text-[#F2F4F7]"}`,
											children: preset.label
										}, preset.label);
									})
								}),
								/* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-[10px] font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9] mt-1",
									children: buildCrossCurrencyHint(consecInitialBalance)
								})
							] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
								children: tr("Risiko per Trade (%)", "Risk per Trade (%)")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								step: "0.1",
								min: "0.01",
								max: "100",
								value: consecRiskInput,
								onChange: (e) => setConsecRiskInput(e.target.value),
								className: "w-full rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] px-3.5 py-2.5 text-sm font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
								placeholder: "1"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
								children: tr("Metode Risiko", "Risk Method")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: consecMethod,
								onChange: (e) => setConsecMethod(e.target.value),
								className: "w-full rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] px-3.5 py-2.5 text-xs text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "PERCENT_RUNNING_EQUITY",
									children: tr("Persentase dari Sisa Saldo", "Percentage of Remaining Balance")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
									value: "FIXED_NOMINAL",
									children: tr("Nominal Risiko Tetap", "Fixed Risk Amount")
								})]
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "block text-[11px] font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] mb-1.5",
								children: tr("Jumlah Loss Beruntun", "Number of Losses")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", {
								type: "number",
								step: "1",
								min: "1",
								max: "50",
								value: consecCountInput,
								onChange: (e) => setConsecCountInput(e.target.value),
								className: "w-full rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] px-3.5 py-2.5 text-sm font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
								placeholder: "5"
							})] }),
							/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
								className: "xl:pt-[22px]",
								children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setConsecCountInput(String(consecLossesCount)),
									className: "w-full rounded-full bg-[#0F172A] hover:bg-[#1E293B] dark:bg-white dark:hover:bg-[#E2E8F0] text-white dark:text-[#050607] text-xs font-semibold py-2.5 px-4 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
									children: tr("Simulasikan", "Simulate")
								})
							})
						]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pt-4 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7] block",
							children: tr("Hasil Simulasi", "Result")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "grid grid-cols-2 sm:grid-cols-4 gap-4 py-1",
							children: [
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs text-[#526071] dark:text-[#929BA9] block mb-1",
									children: tr("Saldo Awal", "Initial Balance")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-lg font-bold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
									children: formatExactCurrency(consecInitialBalance, riskCurrency)
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs text-[#526071] dark:text-[#929BA9] block mb-1",
									children: tr("Sisa Saldo", "Remaining Balance")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
									className: "text-lg font-bold font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
									children: formatExactCurrency(consecRemainingBalance, riskCurrency)
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs text-[#526071] dark:text-[#929BA9] block mb-1",
									children: tr("Total Kerugian", "Total Loss")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-lg font-bold font-mono-numbers tabular-nums text-[#E11D48] dark:text-[#E05260]",
									children: ["-", formatExactCurrency(consecTotalLoss, riskCurrency)]
								})] }),
								/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs text-[#526071] dark:text-[#929BA9] block mb-1",
									children: "Drawdown"
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "text-lg font-bold font-mono-numbers tabular-nums text-[#E11D48] dark:text-[#E05260]",
									children: [
										"-",
										consecDrawdownPct.toFixed(2),
										"%"
									]
								})] })
							]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pt-4 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-3",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
							className: "text-xs font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7] block",
							children: tr("Proyeksi Saldo", "Balance Projection")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "w-full text-left text-xs text-[#0F172A] dark:text-[#F2F4F7]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
									className: "border-b border-[#E4E4E7] dark:border-[#20252D] text-[11px] uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2.5 px-3",
											children: tr("Tahap", "Step")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2.5 px-3 font-mono-numbers",
											children: tr("Rugi per Trade", "Loss per Trade")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2.5 px-3 font-mono-numbers",
											children: tr("Sisa Saldo", "Remaining Balance")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2.5 px-3 font-mono-numbers",
											children: tr("Drawdown Kumulatif", "Cumulative Drawdown")
										})
									] })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tbody", {
									className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D] font-mono-numbers tabular-nums",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2.5 px-3 font-sans font-medium text-[#526071] dark:text-[#929BA9]",
											children: tr("Awal", "Initial")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2.5 px-3 text-[#526071] dark:text-[#929BA9]",
											children: "--"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2.5 px-3 font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
											children: formatExactCurrency(consecInitialBalance, riskCurrency)
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
											className: "py-2.5 px-3 text-[#526071] dark:text-[#929BA9]",
											children: "0.00%"
										})
									] }), consecSteps.map((step) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
										className: "hover:bg-[#FAFAFA] dark:hover:bg-[#161A22] transition-colors",
										children: [
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-2.5 px-3 font-sans font-medium text-[#0F172A] dark:text-[#F2F4F7]",
												children: [
													tr("Rugi", "Loss"),
													" ",
													step.lossNumber
												]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-2.5 px-3 text-[#E11D48] dark:text-[#E05260]",
												children: ["-", formatExactCurrency(step.dollarLost, riskCurrency)]
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
												className: "py-2.5 px-3 font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
												children: formatExactCurrency(step.remainingEquity, riskCurrency)
											}),
											/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
												className: "py-2.5 px-3 text-[#E11D48] dark:text-[#E05260]",
												children: [
													"-",
													step.cumulativeDrawdownPercent.toFixed(2),
													"%"
												]
											})
										]
									}, step.lossNumber))]
								})]
							})
						})]
					})
				]
			}),
			activeTool === "discipline-eval" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
				className: "pt-5 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-6 animate-in fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none",
				children: [
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E4E4E7] dark:border-[#20252D]",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", {
							className: "text-sm font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7]",
							children: tr("Evaluasi Disiplin", "Discipline Evaluation")
						}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
							className: "text-xs text-[#526071] dark:text-[#929BA9] mt-0.5",
							children: tr("Audit kepatuhan aturan manajemen risiko", "Trading rule compliance")
						})] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
							className: "flex items-center gap-2",
							children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", {
								className: "text-xs font-medium text-[#526071] dark:text-[#929BA9]",
								children: tr("Periode Evaluasi", "Evaluation Period")
							}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", {
								value: disciplinePeriod,
								onChange: (e) => setDisciplinePeriod(e.target.value),
								className: "rounded-full bg-white dark:bg-[#101318] border border-[#E4E4E7] dark:border-[#20252D] shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none px-3.5 py-1.5 text-xs font-medium text-[#0F172A] dark:text-[#F2F4F7] focus:border-[#0F172A] dark:focus:border-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
								children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "LAST_20",
										children: tr("20 Trade Terakhir", "Last 20 Trades")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "LAST_50",
										children: tr("50 Trade Terakhir", "Last 50 Trades")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", {
										value: "ALL",
										children: tr("Semua Trade", "All Trades")
									})
								]
							})]
						})]
					}),
					/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "grid grid-cols-1 md:grid-cols-3 gap-6",
						children: [
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "md:pr-6 md:border-r md:border-[#E4E4E7] md:dark:border-[#20252D] flex flex-col justify-between space-y-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs font-semibold uppercase tracking-wider text-[#526071] dark:text-[#929BA9] block mb-2",
										children: tr("Skor Disiplin", "Discipline Score")
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
										className: "flex items-baseline gap-2",
										children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: `text-3xl sm:text-4xl font-bold font-mono-numbers tabular-nums ${disciplineEval.disciplineScore >= 80 ? "text-[#059669] dark:text-[#00A878]" : disciplineEval.disciplineScore >= 60 ? "text-[#D97706] dark:text-[#F59E0B]" : "text-[#E11D48] dark:text-[#E05260]"}`,
											children: disciplineEval.disciplineScore
										}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-base font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
											children: "/ 100"
										})]
									}),
									/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-xs text-[#526071] dark:text-[#929BA9] block mt-1",
										children: tr(`Dievaluasi dari ${disciplineEval.totalTradesEvaluated} transaksi di Jurnal Trade (Nilai ${disciplineEval.disciplineGrade})`, `Evaluated from ${disciplineEval.totalTradesEvaluated} trades in Trade Log (Grade ${disciplineEval.disciplineGrade})`)
									})
								] }), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "pt-3 border-t border-[#E4E4E7] dark:border-[#20252D] flex items-center justify-between text-xs",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[#526071] dark:text-[#929BA9]",
										children: tr("Runtutan Rugi Maks", "Max Loss Streak")
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
										className: "font-mono-numbers tabular-nums font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
										children: [
											disciplineEval.maxConsecutiveLossesEncountered,
											" ",
											tr("trade", "trades"),
											" (",
											tr("Batas:", "Limit:"),
											" ",
											settings.maxConsecutiveLossLimit || 3,
											")"
										]
									})]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "md:pr-6 md:border-r md:border-[#E4E4E7] md:dark:border-[#20252D] space-y-3",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
									className: "text-xs font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7] block pb-2 border-b border-[#E4E4E7] dark:border-[#20252D]",
									children: tr("Kepatuhan Aturan", "Rule Compliance")
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-2.5 text-xs",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between py-1.5 border-b border-[#E4E4E7] dark:border-[#20252D]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[#526071] dark:text-[#929BA9]",
												children: tr("Risiko per Trade", "Risk per Trade")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono-numbers tabular-nums font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
												children: [
													disciplineEval.riskPerTradeCompliantCount ?? 0,
													" / ",
													disciplineEval.totalTradesEvaluated
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between py-1.5 border-b border-[#E4E4E7] dark:border-[#20252D]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[#526071] dark:text-[#929BA9]",
												children: tr("Kepatuhan Stop Loss", "Stop Loss Compliance")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono-numbers tabular-nums font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
												children: [
													disciplineEval.stopLossCompliantCount ?? 0,
													" / ",
													disciplineEval.totalTradesEvaluated
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between py-1.5 border-b border-[#E4E4E7] dark:border-[#20252D]",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[#526071] dark:text-[#929BA9]",
												children: tr("Rencana Trading", "Trading Plan")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono-numbers tabular-nums font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
												children: [
													disciplineEval.tradingPlanCompliantCount ?? 0,
													" / ",
													disciplineEval.totalTradesEvaluated
												]
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between py-1.5",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-[#526071] dark:text-[#929BA9]",
												children: tr("Kepatuhan Batas Harian", "Daily Limit Compliance")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", {
												className: "font-mono-numbers tabular-nums font-semibold text-[#0F172A] dark:text-[#F2F4F7]",
												children: [
													disciplineEval.dailyLimitCompliantCount ?? 0,
													" / ",
													disciplineEval.totalTradesEvaluated
												]
											})]
										})
									]
								})]
							}),
							/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "flex flex-col justify-between space-y-4",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "space-y-3",
									children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
											className: "text-xs font-semibold uppercase tracking-wider text-[#0F172A] dark:text-[#F2F4F7] block pb-2 border-b border-[#E4E4E7] dark:border-[#20252D]",
											children: tr("Pelanggaran Aturan", "Rule Violations")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "flex items-center justify-between",
											children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: "text-xs text-[#526071] dark:text-[#929BA9]",
												children: tr("Total Pelanggaran", "Total Violations")
											}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
												className: `text-xl font-bold font-mono-numbers tabular-nums ${(disciplineEval.totalViolationsCount ?? 0) > 0 ? "text-[#E11D48] dark:text-[#E05260]" : "text-[#059669] dark:text-[#00A878]"}`,
												children: disciplineEval.totalViolationsCount ?? 0
											})]
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
											className: "space-y-1.5 text-xs text-[#526071] dark:text-[#929BA9]",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex justify-between",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Melebihi Risiko saat Loss", "Over-Risk on Losses") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
														children: disciplineEval.overRiskTradesCount
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex justify-between",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Risiko Rencana Berlebih", "Excessive Planned Risk") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
														children: disciplineEval.excessiveRiskTradesCount
													})]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
													className: "flex justify-between",
													children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: tr("Pelanggaran Batas Harian", "Daily Limit Breaches") }), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
														className: "font-mono-numbers tabular-nums text-[#0F172A] dark:text-[#F2F4F7]",
														children: disciplineEval.dailyLossViolationsCount
													})]
												})
											]
										})
									]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", {
									type: "button",
									onClick: () => setShowDisciplineDetails((v) => !v),
									className: "w-full rounded-full border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#101318] hover:border-[#0F172A] dark:hover:border-white text-xs font-semibold text-[#0F172A] dark:text-[#F2F4F7] py-2 px-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] dark:shadow-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F172A]/40 dark:focus-visible:ring-white/40",
									children: showDisciplineDetails ? tr("Sembunyikan Detail", "Hide Details") : tr("Lihat Detail", "View Details")
								})]
							})
						]
					}),
					showDisciplineDetails && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
						className: "pt-4 border-t border-[#E4E4E7] dark:border-[#20252D] space-y-4",
						children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "grid grid-cols-1 md:grid-cols-2 gap-4",
							children: disciplineEval.auditFindings.map((finding, idx) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
								className: "p-3.5 rounded-xl bg-[#FAFAFA] dark:bg-[#0B0E13] border border-[#E4E4E7] dark:border-[#20252D] space-y-1",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", {
									className: "flex items-center justify-between",
									children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: `text-xs font-semibold ${finding.type === "VIOLATION" ? "text-[#E11D48] dark:text-[#E05260]" : finding.type === "WARNING" ? "text-[#D97706] dark:text-[#F59E0B]" : "text-[#059669] dark:text-[#00A878]"}`,
										children: finding.title
									}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", {
										className: "text-[10px] uppercase font-mono-numbers tabular-nums text-[#526071] dark:text-[#929BA9]",
										children: finding.type
									})]
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", {
									className: "text-xs text-[#526071] dark:text-[#929BA9] leading-relaxed text-editorial-justify",
									children: finding.description
								})]
							}, idx))
						}), filteredDisciplineTrades.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
							className: "overflow-x-auto",
							children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("table", {
								className: "w-full text-left text-xs text-[#0F172A] dark:text-[#F2F4F7]",
								children: [/* @__PURE__ */ (0, import_jsx_runtime.jsx)("thead", {
									className: "border-b border-[#E4E4E7] dark:border-[#20252D] text-[11px] uppercase tracking-wider text-[#526071] dark:text-[#929BA9]",
									children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", { children: [
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2.5 px-3",
											children: tr("Tanggal", "Date")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2.5 px-3",
											children: tr("Instrumen", "Pair")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2.5 px-3 font-mono-numbers",
											children: "Stop Loss"
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2.5 px-3 font-mono-numbers",
											children: tr("Rencana Risiko", "Planned Risk")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2.5 px-3 font-mono-numbers",
											children: tr("L/R Terealisasi", "Realized P/L")
										}),
										/* @__PURE__ */ (0, import_jsx_runtime.jsx)("th", {
											className: "py-2.5 px-3",
											children: "Status"
										})
									] })
								}), /* @__PURE__ */ (0, import_jsx_runtime.jsx)("tbody", {
									className: "divide-y divide-[#E4E4E7] dark:divide-[#20252D] font-mono-numbers tabular-nums",
									children: [...filteredDisciplineTrades].reverse().slice(0, 20).map((t) => {
										const net = computeTradeNetProfit(t);
										const hasSL = t.stopLoss !== void 0 && t.stopLoss > 0;
										const hasRisk = t.riskAmount !== void 0 && t.riskAmount > 0;
										const isOverRisk = net < 0 && hasRisk && Math.abs(net) > t.riskAmount * 1.05;
										const isCompliant = hasSL && !isOverRisk;
										return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("tr", {
											className: "hover:bg-[#FAFAFA] dark:hover:bg-[#161A22] transition-colors",
											children: [
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2 px-3 text-[#526071] dark:text-[#929BA9]",
													children: (t.dateTime || "").slice(0, 10)
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsxs)("td", {
													className: "py-2 px-3 font-sans font-medium",
													children: [
														t.instrument,
														" · ",
														t.position
													]
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2 px-3",
													children: hasSL ? t.stopLoss : tr("Tanpa SL", "Missing")
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: "py-2 px-3",
													children: hasRisk ? fmtBaseMoney(t.riskAmount) : "--"
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: `py-2 px-3 font-semibold ${net >= 0 ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
													children: riskCurrency === "IDR" ? formatTradeFinancial(t, "netProfit", false, true) : `${net >= 0 ? "+" : "-"}${formatExactCurrency(Math.abs(toUsdFromBase(net)), "USD")}`
												}),
												/* @__PURE__ */ (0, import_jsx_runtime.jsx)("td", {
													className: `py-2 px-3 font-sans font-semibold ${isCompliant ? "text-[#059669] dark:text-[#00A878]" : "text-[#E11D48] dark:text-[#E05260]"}`,
													children: isCompliant ? tr("Patuh", "Compliant") : isOverRisk ? tr("Melebihi Risiko", "Over-Risk") : tr("Tanpa SL", "No SL")
												})
											]
										}, t.id);
									})
								})]
							})
						})]
					})
				]
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: activeTool === "compounding-calc" ? "pt-5 border-t border-[#E4E4E7] dark:border-[#20252D] animate-in fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none" : "hidden",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(CompoundingCalculatorTab, {
					settings,
					currentEquity
				})
			}),
			/* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", {
				className: activeTool === "trade-sim" ? "pt-5 border-t border-[#E4E4E7] dark:border-[#20252D] animate-in fade-in slide-in-from-top-1 duration-200 motion-reduce:animate-none" : "hidden",
				children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)(TradeSimulationTab, {
					settings,
					currentEquity
				})
			})
		]
	});
};
export { RiskCalculatorView };
