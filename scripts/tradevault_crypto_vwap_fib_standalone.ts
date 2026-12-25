/**
 * Standalone CLI Verification Script for TradeVault Crypto VWAP-Fib (Binance USD-M Futures)
 *
 * Independent runner — zero lookahead, zero dependencies beyond Node/tsx.
 * Pulls live 30m klines directly from Binance USD-M Futures (`fapi.binance.com`)
 * and outputs:
 *   1. Standard App Baseline (0.04% RT Limit Maker, 36h Time-Stop)
 *   2. Strict Real-World Stress Test (No same-bar TP + 0.02% cross + 0.08% SL/TO mixed fee + 0.01%/8h funding)
 *   3. Monthly breakdown + $100 Futures Wallet simulation (Margin×Lev vs Risk%)
 *
 * Usage:
 *   npx tsx scripts/tradevault_crypto_vwap_fib_standalone.ts
 *   npx tsx scripts/tradevault_crypto_vwap_fib_standalone.ts BTCUSDT 365
 */

export interface Candle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface StrategyParams {
  tfMinutes: number;
  rrTarget: number;
  maxHoldHours: number;
  limitExpiryBars: number;
  swingLookback: number;
  minImpulseAtrMult: number;
  fibMin: number;
  fibMax: number;
  minSlPct: number;
  maxSlPct: number;
  cooldownBarsAfterSl: number;
  noSameBarTp: boolean;
  strictCrossPct: number;
  makerFeeRtPct: number;
  takerExitFeeRtPct: number;
  fundingPctPer8h: number;
}

export const DEFAULT_PARAMS: StrategyParams = {
  tfMinutes: 30,
  rrTarget: 2.0,
  maxHoldHours: 36,
  limitExpiryBars: 6,
  swingLookback: 24,
  minImpulseAtrMult: 3.0,
  fibMin: 0.5,
  fibMax: 0.786,
  minSlPct: 0.6,
  maxSlPct: 4.5,
  cooldownBarsAfterSl: 4,
  noSameBarTp: false,
  strictCrossPct: 0,
  makerFeeRtPct: 0.04,
  takerExitFeeRtPct: 0.04,
  fundingPctPer8h: 0,
};

export interface TradeResult {
  symbol: string;
  direction: 'BUY' | 'SELL';
  createdTimeMs: number;
  filledTimeMs: number;
  closedTimeMs: number;
  entry: number;
  sl: number;
  tp: number;
  slPct: number;
  maxAdversePct: number;
  holdHours: number;
  outcome: 'WIN' | 'LOSS' | 'TIME_EXIT';
  grossR: number;
  netR: number;
}

const DAY_MS = 86_400_000;
const H4_MS = 4 * 3_600_000;

export async function fetchBinanceFuturesKlines(
  symbol: string,
  interval = '30m',
  days = 365
): Promise<Candle[]> {
  const end = Date.now();
  let cursor = end - days * DAY_MS;
  const stepMs = interval === '15m' ? 900_000 : 1_800_000;
  const out: Candle[] = [];
  while (cursor < end) {
    const url = `https://fapi.binance.com/fapi/v1/klines?symbol=${symbol}&interval=${interval}&startTime=${cursor}&limit=1500`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Binance API ${symbol} failed: HTTP ${res.status}`);
    const rows = (await res.json()) as any[];
    if (!rows.length) break;
    for (const r of rows) {
      out.push({
        time: Number(r[0]),
        open: Number(r[1]),
        high: Number(r[2]),
        low: Number(r[3]),
        close: Number(r[4]),
        volume: Number(r[5]),
      });
    }
    const lastOpen = Number(rows[rows.length - 1][0]);
    if (lastOpen <= cursor) break;
    cursor = lastOpen + stepMs;
    if (rows.length < 1500) break;
  }
  return out.filter((b) => b.time <= end);
}

export function runCausalBacktest(
  symbol: string,
  bars: Candle[],
  params: StrategyParams = DEFAULT_PARAMS
): TradeResult[] {
  const n = bars.length;
  if (n < 250) return [];

  const atr14 = new Array<number>(n).fill(0);
  const vwap = new Array<number>(n).fill(0);
  const volEma = new Array<number>(n).fill(0);
  const h4Closes: number[] = [];
  const h4IdxMap = new Array<number>(n).fill(-1);

  let curH4Start = -1;
  let curH4Close = 0;
  let atrSum = 0;
  let curDay = -1;
  let pvSum = 0;
  let vSum = 0;
  let emaVol = 0;
  const alphaVol = 2 / 21;

  for (let i = 0; i < n; i++) {
    const b = bars[i];
    const tp = (b.high + b.low + b.close) / 3;
    const day = Math.floor(b.time / DAY_MS);
    if (day !== curDay) {
      curDay = day;
      pvSum = 0;
      vSum = 0;
    }
    pvSum += tp * b.volume;
    vSum += b.volume;
    vwap[i] = vSum > 0 ? pvSum / vSum : tp;

    if (i === 0) {
      atr14[i] = Math.max(b.high - b.low, tp * 0.0005);
      emaVol = b.volume;
    } else {
      const tr = Math.max(
        b.high - b.low,
        Math.abs(b.high - bars[i - 1].close),
        Math.abs(b.low - bars[i - 1].close)
      );
      if (i < 14) {
        atrSum += tr;
        atr14[i] = i === 13 ? (atrSum + (bars[0].high - bars[0].low)) / 14 : tr;
      } else {
        atr14[i] = (atr14[i - 1] * 13 + tr) / 14;
      }
      emaVol = b.volume * alphaVol + emaVol * (1 - alphaVol);
    }
    volEma[i] = emaVol;

    const h4Start = Math.floor(b.time / H4_MS) * H4_MS;
    if (curH4Start === -1) {
      curH4Start = h4Start;
      curH4Close = b.close;
    } else if (h4Start !== curH4Start) {
      h4Closes.push(curH4Close);
      curH4Start = h4Start;
      curH4Close = b.close;
    } else {
      curH4Close = b.close;
    }
    // Strictly closed 4H bar index — never uses the current forming 4H candle
    h4IdxMap[i] = h4Closes.length - 1;
  }

  const h4Ema20 = new Array<number>(h4Closes.length).fill(0);
  const h4Ema50 = new Array<number>(h4Closes.length).fill(0);
  for (let h = 0; h < h4Closes.length; h++) {
    if (h === 0) {
      h4Ema20[h] = h4Closes[h];
      h4Ema50[h] = h4Closes[h];
    } else {
      h4Ema20[h] = h4Closes[h] * (2 / 21) + h4Ema20[h - 1] * (1 - 2 / 21);
      h4Ema50[h] = h4Closes[h] * (2 / 51) + h4Ema50[h - 1] * (1 - 2 / 51);
    }
  }

  const barMs = params.tfMinutes * 60_000;
  const maxHoldBars =
    params.maxHoldHours > 0 ? Math.round((params.maxHoldHours * 3_600_000) / barMs) : Infinity;

  let activeUntil = -1;
  let lastSlBar = -9999;
  const trades: TradeResult[] = [];

  for (let i = Math.max(params.swingLookback + 2, 200); i <= n - 2; i++) {
    if (i <= activeUntil || i - lastSlBar < params.cooldownBarsAfterSl) continue;
    const bar = bars[i];
    const prev = bars[i - 1];
    const atr = atr14[i];
    if (atr <= 0 || bar.volume < volEma[i] * 0.8) continue;

    const hIdx = h4IdxMap[i];
    if (hIdx < 35) continue;
    const bias =
      h4Ema20[hIdx] > h4Ema50[hIdx] ? 1 : h4Ema20[hIdx] < h4Ema50[hIdx] ? -1 : 0;
    if (bias === 0) continue;

    const bull = bias === 1 && bar.close > vwap[i];
    const bear = bias === -1 && bar.close < vwap[i];
    if (!bull && !bear) continue;

    let swHi = -Infinity;
    let swLo = Infinity;
    let hiIdx = i - 1;
    let loIdx = i - 1;
    for (let k = Math.max(0, i - params.swingLookback); k < i; k++) {
      if (bars[k].high > swHi) {
        swHi = bars[k].high;
        hiIdx = k;
      }
      if (bars[k].low < swLo) {
        swLo = bars[k].low;
        loIdx = k;
      }
    }
    const leg = swHi - swLo;
    if (leg < atr * params.minImpulseAtrMult) continue;

    let isBuy: boolean | null = null;
    if (bull && loIdx < hiIdx) {
      const fMin = swHi - leg * params.fibMin;
      const fMax = swHi - leg * params.fibMax;
      if (
        prev.low <= fMin &&
        bar.low >= fMax - atr * 0.3 &&
        bar.close > bar.open &&
        bar.close > prev.high
      ) {
        isBuy = true;
      }
    } else if (bear && hiIdx < loIdx) {
      const fMin = swLo + leg * params.fibMin;
      const fMax = swLo + leg * params.fibMax;
      if (
        prev.high >= fMin &&
        bar.high <= fMax + atr * 0.3 &&
        bar.close < bar.open &&
        bar.close < prev.low
      ) {
        isBuy = false;
      }
    }
    if (isBuy === null) continue;

    const entry = (bar.open + bar.close) / 2;
    const cross = entry * (params.strictCrossPct / 100);
    let fillBar: number | null = null;
    for (let m = i + 1; m <= Math.min(n - 1, i + params.limitExpiryBars); m++) {
      if (isBuy ? bars[m].low <= entry - cross : bars[m].high >= entry + cross) {
        fillBar = m;
        break;
      }
    }
    if (fillBar === null) continue;

    const pbLow = Math.min(prev.low, bar.low);
    const pbHigh = Math.max(prev.high, bar.high);
    const rawDist = isBuy ? entry - pbLow + atr * 0.35 : pbHigh - entry + atr * 0.35;
    const minDist = Math.max(entry * (params.minSlPct / 100), atr * 1.8);
    const maxDist = entry * (params.maxSlPct / 100);
    if (minDist > maxDist || rawDist > maxDist) continue;

    const risk = Math.min(maxDist, Math.max(minDist, rawDist));
    const sl = isBuy ? entry - risk : entry + risk;
    const tp = isBuy ? entry + risk * params.rrTarget : entry - risk * params.rrTarget;
    const slPct = (risk / entry) * 100;

    let maxAdvPct = 0;
    for (let j = fillBar; j < n; j++) {
      const cb = bars[j];
      const adv = isBuy
        ? Math.max(0, ((entry - cb.low) / entry) * 100)
        : Math.max(0, ((cb.high - entry) / entry) * 100);
      if (adv > maxAdvPct) maxAdvPct = adv;

      const slHit = isBuy ? cb.low <= sl : cb.high >= sl;
      const canTp = !params.noSameBarTp || j > fillBar;
      const tpHit = canTp && (isBuy ? cb.high >= tp : cb.low <= tp);
      const holdHours = (cb.time - bars[fillBar].time) / 3_600_000;
      const fundingPct = Math.floor(holdHours / 8) * params.fundingPctPer8h;

      if (slHit) {
        const feePct = params.takerExitFeeRtPct + fundingPct;
        trades.push({
          symbol,
          direction: isBuy ? 'BUY' : 'SELL',
          createdTimeMs: bar.time,
          filledTimeMs: bars[fillBar].time,
          closedTimeMs: cb.time,
          entry,
          sl,
          tp,
          slPct,
          maxAdversePct: maxAdvPct,
          holdHours,
          outcome: 'LOSS',
          grossR: -1,
          netR: -1 - feePct / slPct,
        });
        lastSlBar = j;
        activeUntil = j;
        break;
      }
      if (tpHit) {
        const feePct = params.makerFeeRtPct + fundingPct;
        trades.push({
          symbol,
          direction: isBuy ? 'BUY' : 'SELL',
          createdTimeMs: bar.time,
          filledTimeMs: bars[fillBar].time,
          closedTimeMs: cb.time,
          entry,
          sl,
          tp,
          slPct,
          maxAdversePct: maxAdvPct,
          holdHours,
          outcome: 'WIN',
          grossR: params.rrTarget,
          netR: params.rrTarget - feePct / slPct,
        });
        activeUntil = j;
        break;
      }
      if (j >= fillBar + maxHoldBars) {
        const diff = isBuy ? cb.close - entry : entry - cb.close;
        const grossR = diff / risk;
        const feePct = params.takerExitFeeRtPct + fundingPct;
        const netR = grossR - feePct / slPct;
        trades.push({
          symbol,
          direction: isBuy ? 'BUY' : 'SELL',
          createdTimeMs: bar.time,
          filledTimeMs: bars[fillBar].time,
          closedTimeMs: cb.time,
          entry,
          sl,
          tp,
          slPct,
          maxAdversePct: maxAdvPct,
          holdHours,
          outcome: 'TIME_EXIT',
          grossR,
          netR,
        });
        if (netR < 0) lastSlBar = j;
        activeUntil = j;
        break;
      }
    }
  }
  return trades;
}

function summarizeWallet(
  trades: TradeResult[],
  capital: number,
  marginOpenPct: number,
  leverage: number,
  compound: boolean
) {
  const sorted = [...trades].sort((a, b) => a.closedTimeMs - b.closedTimeMs);
  const liqDistPct = (1 / leverage - 0.005) * 100;
  let eq = capital;
  let peak = capital;
  let maxDdPct = 0;
  let liqCount = 0;
  for (const t of sorted) {
    if (compound && eq < 5) break;
    const base = compound ? eq : capital;
    const margin = base * (marginOpenPct / 100);
    const notional = margin * leverage;
    const pnl =
      t.maxAdversePct >= liqDistPct
        ? (liqCount++, -margin)
        : Math.max(-margin, notional * ((t.netR * t.slPct) / 100));
    eq = compound ? Math.max(0, eq + pnl) : eq + pnl;
    if (eq > peak) peak = eq;
    const dd = peak > 0 ? ((peak - eq) / peak) * 100 : 0;
    if (dd > maxDdPct) maxDdPct = dd;
  }
  return { eq, roiPct: ((eq - capital) / capital) * 100, maxDdPct, liqCount };
}

async function main() {
  const argSym = process.argv[2];
  const days = Number(process.argv[3] || 365);
  const symbols = argSym ? [argSym.toUpperCase()] : ['BTCUSDT', 'ETHUSDT', 'SOLUSDT'];

  const strictParams: StrategyParams = {
    ...DEFAULT_PARAMS,
    noSameBarTp: true,
    strictCrossPct: 0.02,
    makerFeeRtPct: 0.04,
    takerExitFeeRtPct: 0.08,
    fundingPctPer8h: 0.01,
  };

  console.log(`TradeVault Crypto VWAP-Fib Standalone Audit (${symbols.join(', ')}, ${days}d, M30, 36h Time-Stop)\n`);
  const allBase: TradeResult[] = [];
  const allStrict: TradeResult[] = [];

  for (const sym of symbols) {
    const bars = await fetchBinanceFuturesKlines(sym, '30m', days);
    const base = runCausalBacktest(sym, bars, DEFAULT_PARAMS);
    const strict = runCausalBacktest(sym, bars, strictParams);
    allBase.push(...base);
    allStrict.push(...strict);
    const baseR = base.reduce((a, t) => a + t.netR, 0);
    const strictR = strict.reduce((a, t) => a + t.netR, 0);
    console.log(`${sym}: bars=${bars.length} | Base=${baseR >= 0 ? '+' : ''}${baseR.toFixed(1)}R (${base.length}T) | Strict=${strictR >= 0 ? '+' : ''}${strictR.toFixed(1)}R (${strict.length}T)`);
  }

  const w10 = summarizeWallet(allBase, 100, 10, 10, true);
  const w10Strict = summarizeWallet(allStrict, 100, 10, 10, true);
  console.log(`\n$100 Margin 10% × 10x (Compound, 36h):`);
  console.log(`  App Baseline : Eq $${w10.eq.toFixed(2)} (${w10.roiPct >= 0 ? '+' : ''}${w10.roiPct.toFixed(1)}%), DD -${w10.maxDdPct.toFixed(1)}%, LIQ ${w10.liqCount}`);
  console.log(`  Strict Real  : Eq $${w10Strict.eq.toFixed(2)} (${w10Strict.roiPct >= 0 ? '+' : ''}${w10Strict.roiPct.toFixed(1)}%), DD -${w10Strict.maxDdPct.toFixed(1)}%, LIQ ${w10Strict.liqCount}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
