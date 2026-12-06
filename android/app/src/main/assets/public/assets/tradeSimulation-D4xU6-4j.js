// src/utils/compoundingCalculator.ts
var MIN_GROWTH_RATE_PERCENT = -99.99;
var MAX_GROWTH_RATE_PERCENT = 1e3;
function roundCurrency2(value) {
	if (!Number.isFinite(value)) return 0;
	return Math.round((value + Number.EPSILON) * 100) / 100;
}
/**
* Calculates compounding growth or fixed/withdrawn profit for TradeVault.
*
* Mathematical Rules:
* 1. Mode Compounding (`mode === 'compounding'`):
*    - Deposit di awal periode (`start_of_period`):
*      activeCapital = startBalance + deposit
*      growthProfit = round2(activeCapital * rate)
*      endBalance = round2(activeCapital + growthProfit)
*    - Deposit di akhir periode (`end_of_period`):
*      growthProfit = round2(startBalance * rate)
*      endBalance = round2(startBalance + growthProfit + deposit)
*
* 2. Mode Profit Tetap / Profit Ditarik (`mode === 'fixed_withdrawn'`):
*    - Profit setiap periode dihitung berdasarkan modal pokok awal (`startingCapital`):
*      growthProfit = round2(startingCapital * rate)
*    - Jika `growthProfit >= 0`, profit tersebut dipisahkan/ditarik (`withdrawnProfit = growthProfit`)
*      dan TIDAK dimasukkan kembali ke dalam saldo akun (`endBalance = round2(startBalance + deposit)`).
*    - Jika `growthProfit < 0` (simulasi penurunan modal), tidak ada profit yang ditarik (`withdrawnProfit = 0`)
*      dan kerugian mengurangi saldo akun (`endBalance = Math.max(0, round2(startBalance + growthProfit + deposit))`).
*    - `endingBalance` merepresentasikan saldo yang masih berada di dalam akun (`startingCapital + totalDeposits`),
*      sedangkan `totalWithdrawnProfit` mencatat akumulasi profit yang ditarik, dan `combinedTotalWealth`
*      mencatat total kekayaan gabungan (`endingBalance + totalWithdrawnProfit`).
*/
function calculateCompoundingGrowth(input) {
	const startingCapital = roundCurrency2(Math.max(0, Number(input.startingCapital) || 0));
	const rawGrowthRatePct = Number.isFinite(Number(input.growthRatePercent)) ? Number(input.growthRatePercent) : 0;
	const clampedGrowthRatePercent = Math.min(MAX_GROWTH_RATE_PERCENT, Math.max(MIN_GROWTH_RATE_PERCENT, rawGrowthRatePct));
	const isGrowthRateClamped = clampedGrowthRatePercent !== rawGrowthRatePct;
	const growthRate = clampedGrowthRatePercent / 100;
	const duration = Math.max(1, Math.min(1e3, Math.floor(Number(input.duration) || 1)));
	const regularDeposit = roundCurrency2(Math.max(0, Number(input.regularDeposit) || 0));
	const depositTiming = input.depositTiming || "end_of_period";
	const mode = input.mode || "compounding";
	const steps = [];
	let currentStart = startingCapital;
	let runningProfit = 0;
	let runningWithdrawn = 0;
	let runningDeposits = 0;
	for (let p = 1; p <= duration; p++) {
		let growthProfit = 0;
		let withdrawnProfit = 0;
		let endBalance = currentStart;
		if (mode === "compounding") {
			if (depositTiming === "start_of_period") {
				const principalWithDeposit = roundCurrency2(currentStart + regularDeposit);
				growthProfit = roundCurrency2(principalWithDeposit * growthRate);
				endBalance = Math.max(0, roundCurrency2(principalWithDeposit + growthProfit));
			} else {
				growthProfit = roundCurrency2(currentStart * growthRate);
				endBalance = Math.max(0, roundCurrency2(currentStart + growthProfit + regularDeposit));
			}
		} else {
			growthProfit = roundCurrency2(startingCapital * growthRate);
			if (growthProfit >= 0) {
				withdrawnProfit = growthProfit;
				endBalance = roundCurrency2(currentStart + regularDeposit);
			} else {
				withdrawnProfit = 0;
				endBalance = Math.max(0, roundCurrency2(currentStart + growthProfit + regularDeposit));
			}
		}
		runningProfit = roundCurrency2(runningProfit + growthProfit);
		runningWithdrawn = roundCurrency2(runningWithdrawn + withdrawnProfit);
		runningDeposits = roundCurrency2(runningDeposits + regularDeposit);
		const combinedWealth = roundCurrency2(endBalance + runningWithdrawn);
		steps.push({
			period: p,
			startBalance: currentStart,
			growthProfit,
			withdrawnProfit,
			deposit: regularDeposit,
			endBalance,
			cumulativeProfit: runningProfit,
			cumulativeWithdrawnProfit: runningWithdrawn,
			cumulativeDeposits: runningDeposits,
			combinedWealth
		});
		currentStart = endBalance;
	}
	const finalStep = steps[steps.length - 1];
	const endingBalance = finalStep ? finalStep.endBalance : startingCapital;
	const totalProfit = runningProfit;
	const totalWithdrawnProfit = runningWithdrawn;
	const totalDeposits = runningDeposits;
	const totalContributedCapital = roundCurrency2(startingCapital + totalDeposits);
	const combinedTotalWealth = roundCurrency2(endingBalance + totalWithdrawnProfit);
	const pureGrowthProfit = totalProfit;
	const profitToTotalContributedPercent = totalContributedCapital > 0 ? roundCurrency2(pureGrowthProfit / totalContributedCapital * 100) : 0;
	const profitToInitialCapitalPercent = startingCapital > 0 ? roundCurrency2(pureGrowthProfit / startingCapital * 100) : 0;
	return {
		startingCapital,
		endingBalance,
		totalProfit,
		totalWithdrawnProfit,
		combinedTotalWealth,
		totalDeposits,
		totalContributedCapital,
		pureGrowthProfit,
		totalGrowthPercent: mode === "fixed_withdrawn" ? profitToInitialCapitalPercent : profitToTotalContributedPercent,
		profitToTotalContributedPercent,
		profitToInitialCapitalPercent,
		clampedGrowthRatePercent,
		isGrowthRateClamped,
		steps
	};
}
// src/utils/tradeSimulation.ts
var MONTE_CARLO_ITERATION_OPTIONS = [
	1e3,
	5e3,
	1e4
];
var CONSECUTIVE_LOSS_PRESETS = [
	1,
	3,
	5,
	8,
	10,
	15
];
function round2(val) {
	if (!Number.isFinite(val)) return 0;
	return Math.round((val + Number.EPSILON) * 100) / 100;
}
/**
* Deterministic 32-bit seed mixer (MurmurHash3 finalizer) to derive independent,
* reproducible sub-seeds from a master seed and an iteration index.
*/
function deriveMonteCarloRunSeed(masterSeed, runIndex) {
	let h = (Number.isFinite(masterSeed) ? Math.floor(masterSeed) | 0 : 1) ^ Math.imul(runIndex + 1 | 0, 2654435769);
	h = Math.imul(h ^ h >>> 16, 2246822507);
	h = Math.imul(h ^ h >>> 13, 3266489909);
	return (h ^ h >>> 16) >>> 0;
}
/**
* Mulberry32 deterministic seeded PRNG returning uniform floats in [0, 1).
* Never uses Math.random().
*/
function createSeededPrng(seed) {
	let state = (Math.floor(seed) | 0) ^ 1831565813;
	return () => {
		state = state + 1831565813 | 0;
		let t = Math.imul(state ^ state >>> 15, 1 | state);
		t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
		return ((t ^ t >>> 14) >>> 0) / 4294967296;
	};
}
/**
* Computes the p-th percentile (0 <= p <= 1) of a sorted ascending numeric array
* using standard R-7 linear interpolation (equivalent to Excel PERCENTILE.INC / NumPy linear).
* Guarantees P5 <= P50 (Median) <= P95 for any non-empty sorted array.
*/
function computePercentileLinear(sortedAsc, p) {
	const n = sortedAsc.length;
	if (n === 0) return 0;
	if (n === 1) return sortedAsc[0];
	const pos = Math.min(1, Math.max(0, p)) * (n - 1);
	const lowerIdx = Math.floor(pos);
	const upperIdx = Math.min(n - 1, lowerIdx + 1);
	const weight = pos - lowerIdx;
	return sortedAsc[lowerIdx] + weight * (sortedAsc[upperIdx] - sortedAsc[lowerIdx]);
}
function distributeWinsEvenly(totalSlots, winsCount) {
	const seq = [];
	if (totalSlots <= 0) return seq;
	if (winsCount >= totalSlots) return Array(totalSlots).fill(true);
	if (winsCount <= 0) return Array(totalSlots).fill(false);
	let accumulated = 0;
	for (let i = 0; i < totalSlots; i++) {
		accumulated += winsCount;
		if (accumulated >= totalSlots) {
			seq.push(true);
			accumulated -= totalSlots;
		} else seq.push(false);
	}
	return seq;
}
/**
* Builds the sequence of wins and losses based on mode, win rate, custom loss streak, and deterministic seed.
*/
function generateTradeSequence(tradesCount, winRate, mode, customLossStreak = 5, randomSeed = 1) {
	if (tradesCount <= 0) return [];
	const winFraction = Math.min(100, Math.max(0, winRate)) / 100;
	const exactWins = Math.round(tradesCount * winFraction);
	const exactLosses = tradesCount - exactWins;
	if (mode === "win_streak_first") return [...Array(exactWins).fill(true), ...Array(exactLosses).fill(false)];
	if (mode === "loss_streak_first") return [...Array(exactLosses).fill(false), ...Array(exactWins).fill(true)];
	if (mode === "custom_loss_streak") {
		const requestedLosses = Math.max(0, Math.floor(Number(customLossStreak) || 0));
		const placedInitialLosses = Math.min(requestedLosses, exactLosses);
		const remainingLosses = exactLosses - placedInitialLosses;
		const remainingSlots = tradesCount - placedInitialLosses;
		const initialStreakPart = Array(placedInitialLosses).fill(false);
		if (remainingSlots <= 0) return initialStreakPart;
		if (exactWins <= 0) return Array(tradesCount).fill(false);
		if (remainingLosses <= 0) return [...initialStreakPart, ...Array(remainingSlots).fill(true)];
		if (placedInitialLosses > 0) {
			const restPart = distributeWinsEvenly(remainingSlots - 1, exactWins - 1);
			return [
				...initialStreakPart,
				true,
				...restPart
			];
		}
		return distributeWinsEvenly(tradesCount, exactWins);
	}
	if (mode === "monte_carlo_random") {
		const prng = createSeededPrng(deriveMonteCarloRunSeed(randomSeed, 0));
		const seq = [];
		for (let i = 0; i < tradesCount; i++) seq.push(prng() < winFraction);
		return seq;
	}
	return distributeWinsEvenly(tradesCount, exactWins);
}
/**
* Simulates a single sequence of trades, tracking running equity, peak equity, and drawdown from peak.
*/
function runSingleSequence(sequence, startingCapital, rrRatio, riskType, riskValue, riskMethod) {
	const steps = [{
		tradeNum: 0,
		isWin: false,
		riskAmount: 0,
		pnl: 0,
		equity: round2(startingCapital),
		peakEquity: round2(startingCapital),
		drawdownPercent: 0,
		drawdownDollar: 0,
		isRiskCapped: false
	}];
	let currentEq = startingCapital;
	let peak = startingCapital;
	let anyRiskCapped = false;
	for (let i = 0; i < sequence.length; i++) {
		const isWin = sequence[i];
		let requestedRiskDollar = 0;
		if (riskMethod === "initial_capital") requestedRiskDollar = riskType === "percent" ? startingCapital * Math.max(0, riskValue) / 100 : Math.max(0, riskValue);
		else requestedRiskDollar = riskType === "percent" ? currentEq * Math.max(0, riskValue) / 100 : Math.max(0, riskValue);
		let riskDollar = requestedRiskDollar;
		let isRiskCapped = false;
		if (currentEq <= 0) {
			riskDollar = 0;
			if (requestedRiskDollar > 0) {
				isRiskCapped = true;
				anyRiskCapped = true;
			}
		} else if (riskDollar > currentEq) {
			riskDollar = currentEq;
			isRiskCapped = true;
			anyRiskCapped = true;
		}
		const pnl = isWin ? riskDollar * rrRatio : -riskDollar;
		currentEq = Math.max(0, currentEq + pnl);
		if (currentEq > peak) peak = currentEq;
		const drawdownDollar = peak > currentEq ? peak - currentEq : 0;
		const drawdownPercent = peak > 0 ? drawdownDollar / peak * 100 : 0;
		steps.push({
			tradeNum: i + 1,
			isWin,
			riskAmount: round2(riskDollar),
			pnl: round2(pnl),
			equity: round2(currentEq),
			peakEquity: round2(peak),
			drawdownPercent: round2(drawdownPercent),
			drawdownDollar: round2(drawdownDollar),
			isRiskCapped
		});
	}
	return {
		steps,
		anyRiskCapped
	};
}
/**
* Fast allocation-free Monte Carlo single run evaluator for high iteration counts (1,000 - 10,000)
* that computes final equity and max drawdown % without allocating step objects when sample curve is not needed.
*/
function runFastMonteCarloIteration(tradesCount, winFraction, startingCapital, rrRatio, riskType, riskValue, riskMethod, prng, recordCurve) {
	let currentEq = startingCapital;
	let peak = startingCapital;
	let maxDdPct = 0;
	const curve = recordCurve ? [round2(startingCapital)] : void 0;
	for (let i = 0; i < tradesCount; i++) {
		const isWin = prng() < winFraction;
		let riskDollar = riskMethod === "initial_capital" ? riskType === "percent" ? startingCapital * riskValue / 100 : riskValue : riskType === "percent" ? currentEq * riskValue / 100 : riskValue;
		if (currentEq <= 0) riskDollar = 0;
		else if (riskDollar > currentEq) riskDollar = currentEq;
		const pnl = isWin ? riskDollar * rrRatio : -riskDollar;
		currentEq = Math.max(0, currentEq + pnl);
		if (currentEq > peak) peak = currentEq;
		const ddDollar = peak > currentEq ? peak - currentEq : 0;
		const roundedDdPct = round2(peak > 0 ? ddDollar / peak * 100 : 0);
		if (roundedDdPct > maxDdPct) maxDdPct = roundedDdPct;
		if (curve) curve.push(round2(currentEq));
	}
	return {
		endEquity: round2(currentEq),
		maxDrawdownPercent: maxDdPct,
		curve
	};
}
function computeStreakStats(sequence) {
	let initialLossStreak = 0;
	for (let i = 0; i < sequence.length; i++) if (!sequence[i]) initialLossStreak++;
	else break;
	let maxLossStreak = 0;
	let maxWinStreak = 0;
	let curLoss = 0;
	let curWin = 0;
	for (let i = 0; i < sequence.length; i++) if (sequence[i]) {
		curWin++;
		curLoss = 0;
		if (curWin > maxWinStreak) maxWinStreak = curWin;
	} else {
		curLoss++;
		curWin = 0;
		if (curLoss > maxLossStreak) maxLossStreak = curLoss;
	}
	return {
		initialLossStreak,
		maxLossStreak,
		maxWinStreak
	};
}
/**
* Runs full trade simulation with expectancy, drawdown analysis, custom consecutive loss stress test,
* and deterministic seeded Monte Carlo multi-path simulation.
*/
function simulateTrades(input) {
	const startingCapital = Math.max(0, Number(input.startingCapital) || 0);
	const winRate = Math.min(100, Math.max(0, Number(input.winRate) || 0));
	const rrRatio = Math.max(.01, Number(input.rrRatio) || 1);
	const riskType = input.riskType || "percent";
	const riskValue = Math.max(0, Number(input.riskValue) || 0);
	const tradesCount = Math.max(1, Math.min(500, Math.floor(Number(input.tradesCount) || 1)));
	const riskMethod = input.riskMethod || "balance";
	const sequenceMode = input.sequenceMode || "expected_spread";
	const requestedLossStreak = input.customLossStreak !== void 0 && input.customLossStreak !== null ? Math.max(0, Math.floor(Number(input.customLossStreak) || 0)) : 5;
	const seedUsed = input.randomSeed !== void 0 && input.randomSeed !== null && Number.isFinite(Number(input.randomSeed)) ? Math.floor(Number(input.randomSeed)) : 1;
	const requestedRuns = input.monteCarloIterations ?? input.monteCarloRuns;
	const rawMonteCarloRuns = requestedRuns !== void 0 && requestedRuns !== null && Number(requestedRuns) > 0 ? Math.floor(Number(requestedRuns)) : 1e3;
	const monteCarloRuns = Math.max(1, Math.min(1e4, rawMonteCarloRuns));
	const winFraction = winRate / 100;
	const targetWinCount = Math.round(tradesCount * winFraction);
	const targetLossCount = tradesCount - targetWinCount;
	const sequence = generateTradeSequence(tradesCount, winRate, sequenceMode, requestedLossStreak, seedUsed);
	const { steps: curve, anyRiskCapped } = runSingleSequence(sequence, startingCapital, rrRatio, riskType, riskValue, riskMethod);
	const finalStep = curve[curve.length - 1];
	const finalBalance = finalStep ? finalStep.equity : round2(startingCapital);
	const totalNetProfit = round2(finalBalance - startingCapital);
	const totalGainPercent = startingCapital > 0 ? round2(totalNetProfit / startingCapital * 100) : 0;
	const winCount = sequence.filter(Boolean).length;
	const lossCount = sequence.length - winCount;
	const actualWinRatePercent = tradesCount > 0 ? round2(winCount / tradesCount * 100) : 0;
	const actualLossRatePercent = tradesCount > 0 ? round2(lossCount / tradesCount * 100) : 0;
	const { initialLossStreak, maxLossStreak, maxWinStreak } = computeStreakStats(sequence);
	const isLossStreakExceedingTotalLosses = sequenceMode === "custom_loss_streak" && requestedLossStreak > targetLossCount;
	const lossStreakWarningMessage = isLossStreakExceedingTotalLosses ? `Jumlah loss beruntun yang diminta (${requestedLossStreak} loss) melebihi total loss yang tersedia pada Win Rate ${winRate}% (${targetLossCount} loss dari ${tradesCount} transaksi). Simulasi menempatkan maksimal ${targetLossCount} loss yang tersedia di awal tanpa mengubah total Win/Loss.` : void 0;
	const winProb = winRate / 100;
	const lossProb = 1 - winProb;
	const expectancyR = winProb * rrRatio - lossProb * 1;
	const rawFirstTradeRisk = riskType === "percent" ? startingCapital * riskValue / 100 : riskValue;
	const firstTradeRiskDollar = Math.min(startingCapital, Math.max(0, rawFirstTradeRisk));
	const expectancyDollar = expectancyR * firstTradeRiskDollar;
	let maxDrawdownPercent = 0;
	let maxDrawdownDollar = 0;
	let maxDrawdownPercentTradeNum = 0;
	let maxDrawdownDollarTradeNum = 0;
	let rawGrossProfit = 0;
	let rawGrossLoss = 0;
	for (const s of curve) {
		if (s.tradeNum > 0) {
			if (s.pnl > 0) rawGrossProfit += s.pnl;
			else if (s.pnl < 0) rawGrossLoss += Math.abs(s.pnl);
		}
		if (s.drawdownPercent > maxDrawdownPercent) {
			maxDrawdownPercent = s.drawdownPercent;
			maxDrawdownPercentTradeNum = s.tradeNum;
		}
		if (s.drawdownDollar > maxDrawdownDollar) {
			maxDrawdownDollar = s.drawdownDollar;
			maxDrawdownDollarTradeNum = s.tradeNum;
		}
	}
	const grossProfit = round2(rawGrossProfit);
	const grossLoss = round2(rawGrossLoss);
	const profitFactor = grossLoss > 0 ? round2(rawGrossProfit / rawGrossLoss) : grossProfit > 0 ? Infinity : 0;
	const endBalances = new Float64Array(monteCarloRuns);
	let sumMaxDd = 0;
	let profitableRuns = 0;
	const samplePathsData = [];
	for (let r = 0; r < monteCarloRuns; r++) {
		const prng = createSeededPrng(deriveMonteCarloRunSeed(seedUsed, r + 1));
		const shouldRecordSample = r < 4;
		const mcOut = runFastMonteCarloIteration(tradesCount, winFraction, startingCapital, rrRatio, riskType, riskValue, riskMethod, prng, shouldRecordSample);
		endBalances[r] = mcOut.endEquity;
		sumMaxDd += mcOut.maxDrawdownPercent;
		if (mcOut.endEquity > startingCapital) profitableRuns++;
		if (shouldRecordSample && mcOut.curve) samplePathsData.push({
			runIndex: r + 1,
			label: `Simulasi Acak #${r + 1}`,
			curve: mcOut.curve
		});
	}
	endBalances.sort();
	const p5WorstCase = round2(computePercentileLinear(endBalances, .05));
	const medianFinalBalance = round2(computePercentileLinear(endBalances, .5));
	const p95BestCase = round2(computePercentileLinear(endBalances, .95));
	const probabilityOfProfit = round2(profitableRuns / monteCarloRuns * 100);
	const avgMaxDd = round2(sumMaxDd / monteCarloRuns);
	const assumptions = [
		`Parameter: Win Rate input ${winRate}% (Aktual skenario: ${winCount}W / ${lossCount}L atau ${actualWinRatePercent}% Win), R:R 1:${rrRatio}, Risiko ${riskValue}${riskType === "percent" ? "%" : "$"} per trade.`,
		riskMethod === "balance" ? "Metode Risiko: Saldo Berjalan (Compounding) — risiko persen dihitung dari ekuitas terkini sebelum setiap transaksi; Expectancy uang dihitung dari risiko transaksi pertama." : "Metode Risiko: Modal Awal Tetap (Flat Risk) — risiko selalu dihitung konstan dari modal pokok awal.",
		`Monte Carlo menjalankan ${monteCarloRuns.toLocaleString("id-ID")} iterasi percobaan Bernoulli independen menggunakan PRNG deterministik (Seed #${seedUsed}) dengan metode persentil interpolasi linier (P5, P50/Median, P95).`,
		"Slippage, komisi broker, dan biaya swap tidak diperhitungkan dalam simulasi statistik ini."
	];
	return {
		startingCapital: round2(startingCapital),
		finalBalance,
		totalNetProfit,
		totalGainPercent,
		grossProfit,
		grossLoss,
		profitFactor,
		winCount,
		lossCount,
		targetWinCount,
		targetLossCount,
		actualWinRatePercent,
		actualLossRatePercent,
		requestedLossStreak,
		actualInitialLossStreak: initialLossStreak,
		actualMaxLossStreak: maxLossStreak,
		actualMaxWinStreak: maxWinStreak,
		isLossStreakExceedingTotalLosses,
		lossStreakWarningMessage,
		isRiskCappedByEquity: anyRiskCapped,
		expectancyR: round2(expectancyR),
		expectancyDollar: round2(expectancyDollar),
		firstTradeRiskDollar: round2(firstTradeRiskDollar),
		maxDrawdownPercent: round2(maxDrawdownPercent),
		maxDrawdownDollar: round2(maxDrawdownDollar),
		maxDrawdownPercentTradeNum,
		maxDrawdownDollarTradeNum,
		curve,
		monteCarlo: {
			runsCount: monteCarloRuns,
			iterationsRun: monteCarloRuns,
			seedUsed,
			percentileMethod: "LINEAR_INTERPOLATION_R7",
			medianFinalBalance,
			p95BestCase,
			p5WorstCase,
			probabilityOfProfit,
			averageMaxDrawdown: avgMaxDd,
			samplePaths: samplePathsData
		},
		assumptions
	};
}
export { MAX_GROWTH_RATE_PERCENT as a, simulateTrades as i, MONTE_CARLO_ITERATION_OPTIONS as n, MIN_GROWTH_RATE_PERCENT as o, computePercentileLinear as r, calculateCompoundingGrowth as s, CONSECUTIVE_LOSS_PRESETS as t };
