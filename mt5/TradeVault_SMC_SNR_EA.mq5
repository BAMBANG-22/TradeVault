//+------------------------------------------------------------------+
//|                                       TradeVault_SMC_SNR_EA.mq5  |
//|                        TradeVault Vela SMC + SNR/SND Engine EA   |
//|  Porting algoritma SMC (M15 HTF + M5 OB/FVG/MSS) & SNR/SND       |
//|  (Bounce / Flip / SFP + Regime Classifier) + Auto BE + Risk Lot  |
//+------------------------------------------------------------------+
#property copyright "TradeVault"
#property version   "1.00"
#property description "TradeVault SMC & SNR/SND Strategy Engine for MT5 Strategy Tester & Live"

#include <Trade\Trade.mqh>

//--- Enums matching TradeVault App Settings
enum ENUM_TV_ENGINE_MODE
  {
   TV_MODE_BOTH        = 0, // SMC + SNR Bersamaan (Mode Total)
   TV_MODE_SMC_ONLY    = 1, // SMC Saja (M15 Structure + M5 OB/FVG)
   TV_MODE_SNR_ONLY    = 2, // SNR/SND Saja (Bounce / Flip / SFP)
   TV_MODE_AUTO_REGIME = 3  // Auto Regime (ADX/ER: Trend->SMC, Sideways->SNR)
  };

enum ENUM_TV_TARGET_MODE
  {
   TV_TP1    = 0, // TP1 (1:1 R:R)
   TV_TP2    = 1, // TP2 (1:2 R:R)
   TV_TP_MAX = 2  // TP Maksimal (1:3 R:R)
  };

enum ENUM_TV_LOT_MODE
  {
   TV_LOT_FIXED     = 0, // Lot Tetap (Custom Fixed Lot)
   TV_LOT_AUTO_RISK = 1  // Lot Sesuai Modal (Risk % per Trade)
  };

enum ENUM_TV_SNR_SESSION
  {
   TV_SESS_OFF       = 0, // Nonaktif (Semua Jam)
   TV_SESS_ROLLOVER  = 1, // Skip Rollover Only (21-00 UTC)
   TV_SESS_SKIP_ASIA = 2  // Skip Rollover + Sesi Asia (21-06 UTC)
  };

enum ENUM_TV_SNR_REGIME
  {
   TV_REGIME_ALL      = 0, // Semua Regime (Trending + Sideways)
   TV_REGIME_SIDEWAYS = 1  // Sideways / Ranging Saja
  };

//--- Input Group 1: Engine & Target
input group "=== 1. ENGINE & TARGET SETTINGS ==="
input ENUM_TV_ENGINE_MODE InpEngineMode        = TV_MODE_BOTH; // Mode Strategi Utama
input ENUM_TV_TARGET_MODE InpSmcTargetMode     = TV_TP2;       // Target TP SMC (TP1 / TP2 / TP Max)
input ENUM_TV_TARGET_MODE InpSnrTargetMode     = TV_TP1;       // Target TP SNR (TP1 / TP2 / TP Max)
input bool                InpSinglePosPerEngine = true;        // 1 Posisi Aktif per Engine (Anti-Spam)

//--- Input Group 2: Modal & Lot Sizing ("Lot Sesuai Modal")
input group "=== 2. MODAL & LOT SIZING ==="
input ENUM_TV_LOT_MODE    InpLotMode           = TV_LOT_AUTO_RISK; // Mode Ukuran Lot
input double              InpFixedLot          = 0.10;             // Lot Tetap (jika Mode Fixed)
input double              InpRiskPercent       = 1.0;              // Risiko per Trade % (jika Sesuai Modal)
input int                 InpMaxSpreadPoints   = 0;                // Max Spread Points (0 = Tanpa Batas)

//--- Input Group 3: SMC Engine Settings
input group "=== 3. SMC ENGINE SETTINGS (M15 -> M5) ==="
input bool                InpShowTierAPlus     = true;  // Aktifkan Setup Tier A+ (OB+FVG M15 + MSS)
input bool                InpShowTierB         = true;  // Aktifkan Setup Tier B (OB/FVG M15)
input bool                InpShowTierHighRisk  = true;  // Aktifkan Setup Tier High Risk (Internal M5)
input bool                InpAPlusUseLimit     = true;  // Tier A+ Pakai Pending Limit (Midpoint)
input int                 InpSmcLimitExpiryBars = 8;    // Kadaluarsa Limit A+ (Bar M5)
input double              InpSmcMaxSlSlider    = 70.0;  // Max SL Envelope Slider (40..90 pips baseline)
input bool                InpSmcAutoBE         = true;  // Auto Breakeven di +1.5R (saat Target > TP1)
input bool                InpSmcFilterDeadSess = true;  // Filter Sesi Rollover & Asia (Non-Crypto)

//--- Input Group 4: SNR / SND Engine Settings
input group "=== 4. SNR / SND ENGINE SETTINGS ==="
input bool                InpSnrShowBounce     = true;            // Aktifkan Setup BOUNCE
input bool                InpSnrShowFlip       = true;            // Aktifkan Setup FLIP (RBS / SBR)
input bool                InpSnrShowSfp        = true;            // Aktifkan Setup SFP (Liquidity Sweep)
input int                 InpSnrMinTouches     = 4;               // Minimal Sentuhan Zona (2..5)
input double              InpSnrMaxSlSlider    = 70.0;            // Max SL Envelope Slider (40..90 pips baseline)
input bool                InpSnrAutoBE         = true;            // Auto Breakeven di +1.5R (saat Target > TP1)
input bool                InpSnrOppositeZoneTp = true;            // Pangkas TP2 ke Zona Lawan terdekat (>= 1.5R)
input ENUM_TV_SNR_REGIME  InpSnrRegimeFilter   = TV_REGIME_ALL;   // Filter Regime Market SNR
input ENUM_TV_SNR_SESSION InpSnrSessionFilter  = TV_SESS_ROLLOVER;// Filter Sesi Trading SNR

//--- Input Group 5: Broker Time, Magic & Visual
input group "=== 5. BROKER TIME, MAGIC & VISUAL ==="
input int                 InpBrokerGmtOffsetHr = 2;      // Offset Jam Server Broker ke UTC (mis. GMT+2 = 2, GMT+3 = 3)
input ulong               InpMagicSMC          = 202601; // Magic Number Engine SMC
input ulong               InpMagicSNR          = 202602; // Magic Number Engine SNR
input bool                InpDrawVisualZones   = true;   // Gambar Zona SNR/SMC di Chart Visual

//--- Internal Constants & Structs
struct TVPairProfile
  {
   bool   is24x7;
   double pipUnit;
   double minSlPips;
   double baseCanonicalMaxSlPips;
   double defaultMaxSlPips;
   double minHealthyAtr;
   double bufferMinPips;
   double bufferMaxPips;
   double obEdgePadPips;
  };

struct TVObZone
  {
   bool     valid;
   bool     isBull;
   double   obLow;
   double   obHigh;
   bool     hasFvgAfter;
   bool     isHealthy;
   double   rank;
   datetime candleTime;
  };

struct TVFvgZone
  {
   bool   valid;
   bool   isBull;
   double fvgLow;
   double fvgHigh;
  };

struct TVM15Context
  {
   int      bias;            // 1 = BULLISH, -1 = BEARISH, 0 = FLAT
   bool     isRanging;
   bool     isChochUnconfirmed;
   double   adx14;
   double   efficiencyRatio;
   double   atr;
   double   ema20;
   double   ema50;
   TVObZone primaryObBuy;
   TVObZone primaryObSell;
   TVObZone multiObBuy[4];
   int      multiObBuyCount;
   TVObZone multiObSell[4];
   int      multiObSellCount;
   TVFvgZone fvgBuy[3];
   int      fvgBuyCount;
   TVFvgZone fvgSell[3];
   int      fvgSellCount;
  };

struct TVSnrZone
  {
   int    id;
   bool   alive;
   bool   isSupport;
   bool   isFlipped;
   double low;
   double high;
   double center;
   int    touchCount;
   int    rejectionCount;
   int    createdIdx;
   int    lastTouchIdx;
   int    lastSignalIdx;
   int    breakCloseCount;
  };

struct TVPendingMeta
  {
   ulong    ticket;
   datetime createdBarTime;
   double   slPrice;
   double   tp2Price;
   bool     isBuy;
  };

//--- Globals
CTrade        g_trade;
datetime      g_lastM5ClosedBarTime = 0;
datetime      g_smcCooldownBuyUntil  = 0;
datetime      g_smcCooldownSellUntil = 0;
datetime      g_snrCooldownBuyUntil  = 0;
datetime      g_snrCooldownSellUntil = 0;
datetime      g_lastLossCheckTime    = 0;
TVPendingMeta g_pendingMeta[];

//+------------------------------------------------------------------+
//| Helper: Check uppercase substring in symbol name                 |
//+------------------------------------------------------------------+
bool SymbolHas(const string needle)
  {
   string sym = _Symbol;
   StringToUpper(sym);
   return (StringFind(sym, needle) >= 0);
  }

//+------------------------------------------------------------------+
//| Helper: Pair Scalping Profile (exact parity with TradeVault)     |
//+------------------------------------------------------------------+
TVPairProfile BuildPairProfile(const double samplePrice)
  {
   TVPairProfile p;
   int digits = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);
   double ref = (samplePrice > 0.0) ? samplePrice : SymbolInfoDouble(_Symbol, SYMBOL_BID);

   if(SymbolHas("XAU") || SymbolHas("GOLD"))
     {
      p.is24x7 = false;
      p.pipUnit = 0.10;
      p.minSlPips = 38.0;
      p.baseCanonicalMaxSlPips = 58.0;
      p.defaultMaxSlPips = 70.0;
      p.minHealthyAtr = 0.90;
      p.bufferMinPips = 5.0;
      p.bufferMaxPips = 12.0;
      p.obEdgePadPips = 5.0;
      return p;
     }
   if(SymbolHas("XAG") || SymbolHas("SILVER"))
     {
      p.is24x7 = false;
      p.pipUnit = 0.01;
      p.minSlPips = 12.0;
      p.baseCanonicalMaxSlPips = 26.0;
      p.defaultMaxSlPips = 32.0;
      p.minHealthyAtr = MathMax(0.018, ref * 0.00045);
      p.bufferMinPips = 2.0;
      p.bufferMaxPips = 5.0;
      p.obEdgePadPips = 2.0;
      return p;
     }
   if(SymbolHas("JPY"))
     {
      bool volCross = SymbolHas("GBP") || SymbolHas("EUR");
      p.is24x7 = false;
      p.pipUnit = 0.01;
      p.minSlPips = volCross ? 9.0 : 8.0;
      p.baseCanonicalMaxSlPips = volCross ? 25.0 : 22.0;
      p.defaultMaxSlPips = volCross ? 32.0 : 28.0;
      p.minHealthyAtr = MathMax(0.015, ref * 0.00015);
      p.bufferMinPips = 1.5;
      p.bufferMaxPips = 4.0;
      p.obEdgePadPips = 1.5;
      return p;
     }
   if(SymbolHas("BTC"))
     {
      p.is24x7 = true;
      p.pipUnit = 1.0;
      p.minSlPips = 110.0;
      p.baseCanonicalMaxSlPips = 360.0;
      p.defaultMaxSlPips = 460.0;
      p.minHealthyAtr = MathMax(14.0, ref * 0.00028);
      p.bufferMinPips = 15.0;
      p.bufferMaxPips = 45.0;
      p.obEdgePadPips = 15.0;
      return p;
     }
   if(SymbolHas("ETH"))
     {
      p.is24x7 = true;
      p.pipUnit = 0.1;
      p.minSlPips = 55.0;
      p.baseCanonicalMaxSlPips = 190.0;
      p.defaultMaxSlPips = 240.0;
      p.minHealthyAtr = MathMax(1.0, ref * 0.00032);
      p.bufferMinPips = 8.0;
      p.bufferMaxPips = 25.0;
      p.obEdgePadPips = 8.0;
      return p;
     }
   if(SymbolHas("SOL"))
     {
      p.is24x7 = true;
      p.pipUnit = 0.01;
      p.minSlPips = 45.0;
      p.baseCanonicalMaxSlPips = 150.0;
      p.defaultMaxSlPips = 200.0;
      p.minHealthyAtr = MathMax(0.06, ref * 0.00035);
      p.bufferMinPips = 6.0;
      p.bufferMaxPips = 20.0;
      p.obEdgePadPips = 6.0;
      return p;
     }
   if(SymbolHas("EUR") || SymbolHas("GBP") || SymbolHas("AUD") ||
      SymbolHas("NZD") || SymbolHas("CAD") || SymbolHas("CHF"))
     {
      bool isCable = SymbolHas("GBPUSD");
      p.is24x7 = false;
      p.pipUnit = (digits == 3 || digits == 5) ? _Point * 10.0 : 0.0001;
      p.minSlPips = isCable ? 7.0 : 6.0;
      p.baseCanonicalMaxSlPips = isCable ? 22.0 : 19.0;
      p.defaultMaxSlPips = isCable ? 28.0 : 24.0;
      p.minHealthyAtr = MathMax(0.00014, ref * 0.00014);
      p.bufferMinPips = 1.0;
      p.bufferMaxPips = 3.0;
      p.obEdgePadPips = 1.0;
      return p;
     }

   p.is24x7 = false;
   p.pipUnit = (digits == 3 || digits == 5) ? _Point * 10.0 : _Point * 10.0;
   double estDefault = MathMax(20.0, MathRound((ref * 0.002) / p.pipUnit));
   double estMin = MathMax(5.0, MathRound(estDefault * 0.3));
   p.minSlPips = estMin;
   p.baseCanonicalMaxSlPips = MathMax(estMin + 6.0, MathRound(estDefault * 0.8));
   p.defaultMaxSlPips = estDefault;
   p.minHealthyAtr = ref * 0.00025;
   p.bufferMinPips = MathMax(1.0, MathRound(estMin * 0.15));
   p.bufferMaxPips = MathMax(3.0, MathRound(estMin * 0.45));
   p.obEdgePadPips = MathMax(1.0, MathRound(estMin * 0.15));
   return p;
  }

void ResolveSlLimits(const TVPairProfile &prof, double sliderVal,
                     double &outMinSlPips, double &outCanonMaxPips, double &outReqMaxPips)
  {
   double clamped = MathMax(40.0, MathMin(90.0, sliderVal));
   double ratio = clamped / 70.0;
   outMinSlPips = prof.minSlPips;

   if(SymbolHas("XAU") || SymbolHas("GOLD"))
     {
      outReqMaxPips = MathMax(outMinSlPips + 2.0, clamped);
      outCanonMaxPips = (outReqMaxPips > 70.0) ? outReqMaxPips : prof.baseCanonicalMaxSlPips;
     }
   else
     {
      outReqMaxPips = MathMax(outMinSlPips + 2.0, MathRound(prof.defaultMaxSlPips * ratio));
      outCanonMaxPips = (ratio > 1.0)
                        ? MathMax(prof.baseCanonicalMaxSlPips, outReqMaxPips)
                        : prof.baseCanonicalMaxSlPips;
     }
  }

//+------------------------------------------------------------------+
//| Helper: UTC Hour & Dead Session Filter                           |
//+------------------------------------------------------------------+
int GetUtcHour(const datetime serverBarTime)
  {
   datetime utcTime = serverBarTime - (InpBrokerGmtOffsetHr * 3600);
   MqlDateTime dt;
   TimeToStruct(utcTime, dt);
   return dt.hour;
  }

bool IsBlockedBySmcSession(const datetime barTime, const TVPairProfile &prof)
  {
   if(prof.is24x7 || !InpSmcFilterDeadSess) return false;
   int h = GetUtcHour(barTime);
   if(h >= 21 || h == 0) return true; // Rollover spread spike
   if(h >= 0 && h <= 6) return true;  // Low-liquidity Asia hours
   return false;
  }

bool IsBlockedBySnrSession(const datetime barTime, const TVPairProfile &prof)
  {
   if(prof.is24x7 || InpSnrSessionFilter == TV_SESS_OFF) return false;
   int h = GetUtcHour(barTime);
   if(h >= 21 || h == 0) return true; // Rollover spread spike
   if(InpSnrSessionFilter == TV_SESS_SKIP_ASIA && h >= 1 && h <= 6) return true;
   return false;
  }

//+------------------------------------------------------------------+
//| Helper: Price & Lot Normalization ("Lot Sesuai Modal")           |
//+------------------------------------------------------------------+
double NormPrice(const double price)
  {
   return NormalizeDouble(price, (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS));
  }

double CalculateTradeLot(const double slDistancePrice)
  {
   double minVol  = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MIN);
   double maxVol  = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MAX);
   double stepVol = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_STEP);
   if(stepVol <= 0.0) stepVol = 0.01;
   if(minVol <= 0.0) minVol = 0.01;

   double rawLot = InpFixedLot;

   if(InpLotMode == TV_LOT_AUTO_RISK)
     {
      double balance  = AccountInfoDouble(ACCOUNT_BALANCE);
      double riskPct  = MathMax(0.1, MathMin(25.0, InpRiskPercent));
      double riskUsd  = balance * (riskPct / 100.0);
      double tickSize = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_SIZE);
      double tickVal  = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_VALUE);

      if(tickSize > 0.0 && tickVal > 0.0 && slDistancePrice > 0.0)
        {
         double riskPerStdLot = (slDistancePrice / tickSize) * tickVal;
         if(riskPerStdLot > 0.0)
            rawLot = riskUsd / riskPerStdLot;
        }
     }

   // Floor ke kelipatan volume step agar risiko konservatif sesuai target %
   double stepped = MathFloor((rawLot + 1e-9) / stepVol) * stepVol;
   if(stepped < minVol) stepped = minVol;
   if(maxVol > 0.0 && stepped > maxVol) stepped = maxVol;
   int volDigits = (stepVol < 0.01) ? 3 : ((stepVol < 0.1) ? 2 : ((stepVol < 1.0) ? 1 : 0));
   return NormalizeDouble(stepped, volDigits);
  }

//+------------------------------------------------------------------+
//| Indicator Math on Chronological MqlRates (Zero Lookahead)        |
//+------------------------------------------------------------------+
void ComputeEmaArray(const MqlRates &bars[], const int n, const int period, double &out[])
  {
   ArrayResize(out, n);
   if(n <= 0) return;
   double k = 2.0 / (period + 1.0);
   out[0] = bars[0].close;
   for(int i = 1; i < n; i++)
      out[i] = bars[i].close * k + out[i - 1] * (1.0 - k);
  }

void ComputeAtrArray(const MqlRates &bars[], const int n, const int period, double &out[])
  {
   ArrayResize(out, n);
   if(n <= 0) return;
   double sum = 0.0;
   for(int i = 0; i < n; i++)
     {
      double prevClose = (i > 0) ? bars[i - 1].close : bars[i].open;
      double tr = MathMax(bars[i].high - bars[i].low,
                          MathMax(MathAbs(bars[i].high - prevClose), MathAbs(bars[i].low - prevClose)));
      if(i < period)
        {
         sum += tr;
         out[i] = sum / (double)(i + 1);
        }
      else
        {
         out[i] = ((out[i - 1] * (period - 1)) + tr) / (double)period;
        }
     }
  }

double ComputeWilderAdx14Slice(const MqlRates &bars[], const int startIdx, const int endIdx)
  {
   int len = endIdx - startIdx + 1;
   if(len < 20) return 20.0;

   double trArr[], pdmArr[], mdmArr[];
   ArrayResize(trArr, len);
   ArrayResize(pdmArr, len);
   ArrayResize(mdmArr, len);
   trArr[0] = 0.0;
   pdmArr[0] = 0.0;
   mdmArr[0] = 0.0;

   for(int j = 1; j < len; j++)
     {
      int i = startIdx + j;
      double upMove   = bars[i].high - bars[i - 1].high;
      double downMove = bars[i - 1].low - bars[i].low;
      pdmArr[j] = (upMove > downMove && upMove > 0.0) ? upMove : 0.0;
      mdmArr[j] = (downMove > upMove && downMove > 0.0) ? downMove : 0.0;
      double tr = MathMax(bars[i].high - bars[i].low,
                          MathMax(MathAbs(bars[i].high - bars[i - 1].close),
                                  MathAbs(bars[i].low - bars[i - 1].close)));
      trArr[j] = tr;
     }

   int period = 14;
   double smTr = 0.0, smPdm = 0.0, smMdm = 0.0;
   for(int j = 1; j <= period; j++)
     {
      smTr  += trArr[j];
      smPdm += pdmArr[j];
      smMdm += mdmArr[j];
     }

   double dxSum = 0.0;
   int dxCount = 0;
   double adx = 20.0;

   for(int j = period; j < len; j++)
     {
      if(j > period)
        {
         smTr  = smTr - (smTr / period) + trArr[j];
         smPdm = smPdm - (smPdm / period) + pdmArr[j];
         smMdm = smMdm - (smMdm / period) + mdmArr[j];
        }
      double pdi = (smTr > 0.0) ? (100.0 * smPdm / smTr) : 0.0;
      double mdi = (smTr > 0.0) ? (100.0 * smMdm / smTr) : 0.0;
      double diSum = pdi + mdi;
      double dx = (diSum > 0.0) ? (100.0 * MathAbs(pdi - mdi) / diSum) : 0.0;
      if(dxCount < period)
        {
         dxSum += dx;
         dxCount++;
         if(dxCount == period) adx = dxSum / period;
        }
      else
        {
         adx = ((adx * (period - 1)) + dx) / period;
        }
     }
   return adx;
  }

double ComputeEfficiencyRatioSlice(const MqlRates &bars[], const int endIdx, const int period)
  {
   int start = MathMax(0, endIdx - period);
   if(endIdx - start < 4) return 0.35;
   double netChange = MathAbs(bars[endIdx].close - bars[start].close);
   double pathSum = 0.0;
   for(int i = start + 1; i <= endIdx; i++)
      pathSum += MathAbs(bars[i].close - bars[i - 1].close);
   if(pathSum <= 0.0) return 0.0;
   return MathMax(0.0, MathMin(1.0, netChange / pathSum));
  }

double ComputeCandleOverlapSlice(const MqlRates &bars[], const int endIdx, const int lookback)
  {
   int start = MathMax(1, endIdx - lookback + 1);
   int count = 0;
   double sum = 0.0;
   for(int i = start; i <= endIdx; i++)
     {
      double hi = MathMin(bars[i].high, bars[i - 1].high);
      double lo = MathMax(bars[i].low, bars[i - 1].low);
      double rng = MathMax(bars[i].high - bars[i].low, bars[i - 1].high - bars[i - 1].low);
      if(rng > 0.0)
        {
         sum += MathMax(0.0, (hi - lo) / rng);
         count++;
        }
     }
   return (count > 0) ? (sum / count) : 0.5;
  }

int ClassifyRegimeSlice(const MqlRates &bars[], const int endIdx,
                        double &outAdx, double &outEr)
  {
   // Returns: 1 = TRENDING, -1 = RANGING, 0 = TRANSITION
   int start = MathMax(0, endIdx - 60);
   outAdx = ComputeWilderAdx14Slice(bars, start, endIdx);
   outEr  = ComputeEfficiencyRatioSlice(bars, endIdx, 16);
   double overlap = ComputeCandleOverlapSlice(bars, endIdx, 14);

   // Midline crossings & box compression (last 24 bars)
   int boxStart = MathMax(0, endIdx - 23);
   double boxHi = -DBL_MAX, boxLo = DBL_MAX;
   for(int i = boxStart; i <= endIdx; i++)
     {
      if(bars[i].high > boxHi) boxHi = bars[i].high;
      if(bars[i].low < boxLo) boxLo = bars[i].low;
     }
   double mid = (boxHi + boxLo) * 0.5;
   int crossings = 0;
   for(int i = boxStart + 1; i <= endIdx; i++)
     {
      if((bars[i - 1].close <= mid && bars[i].close > mid) ||
         (bars[i - 1].close >= mid && bars[i].close < mid))
         crossings++;
     }

   int adxPts = (outAdx <= 18.0) ? 35 : (outAdx >= 28.0 ? 0 : (int)MathRound(((28.0 - outAdx) / 10.0) * 35.0));
   int erPts  = (outEr <= 0.18) ? 30 : (outEr >= 0.44 ? 0 : (int)MathRound(((0.44 - outEr) / 0.26) * 30.0));
   int ovPts  = (overlap >= 0.72) ? 20 : (overlap <= 0.40 ? 0 : (int)MathRound(((overlap - 0.40) / 0.32) * 20.0));
   int boxPts = (crossings >= 4) ? 13 : (crossings >= 3 ? 9 : (crossings == 2 ? 5 : 0));

   int rangingScore = adxPts + erPts + ovPts + boxPts;
   if(rangingScore >= 60) return -1; // RANGING
   if(rangingScore <= 44) return 1;  // TRENDING
   return 0;                         // TRANSITION
  }

//+------------------------------------------------------------------+
//| OB & FVG Scanners (Parity with scanValidOrderBlocks/Fvg)         |
//+------------------------------------------------------------------+
int ScanValidOrderBlocks(const MqlRates &bars[], const int endBarIdx, const bool bull,
                         const double atr14, const int lookback, const bool strictM5,
                         TVObZone &outZones[], const int maxKeep)
  {
   ArrayResize(outZones, maxKeep);
   for(int k = 0; k < maxKeep; k++) outZones[k].valid = false;
   if(endBarIdx < 12) return 0;

   int startIdx = MathMax(strictM5 ? 4 : 1, endBarIdx + 1 - lookback);
   int scanEnd  = endBarIdx - 2;
   double safeAtr = MathMax(bars[endBarIdx].close * 0.0002, atr14);
   double minDisp = strictM5 ? 0.85 : 0.45;
   double minRatio = strictM5 ? 0.58 : 0.50;
   double wickMult = strictM5 ? 0.45 : 0.55;
   int maxTouch = strictM5 ? 1 : 4;
   int checkEnd = strictM5 ? endBarIdx : endBarIdx + 1;

   TVObZone found[];
   int foundCount = 0;

   for(int i = startIdx; i <= scanEnd; i++)
     {
      double impRange = MathMax(1e-8, bars[i + 1].high - bars[i + 1].low);
      double impBody  = MathAbs(bars[i + 1].close - bars[i + 1].open);
      double bodyRatio = impBody / impRange;

      if(bull)
        {
         if(!(bars[i + 1].close > bars[i + 1].open && bars[i + 1].close > bars[i].high)) continue;
         if(impBody < safeAtr * minDisp || bodyRatio < minRatio) continue;
         if(strictM5)
           {
            double priorH = MathMax(MathMax(bars[i - 1].high, bars[i - 2].high),
                                    MathMax(bars[i - 3].high, bars[i - 4].high));
            if(bars[i + 1].close <= priorH || bars[i + 2].low <= bars[i].high) continue;
           }
         double obLow  = MathMin(bars[i].low, bars[i + 1].low);
         double obBodyTop = MathMax(bars[i].open, bars[i].close);
         double obHigh = MathMin(bars[i].high, MathMax(obBodyTop, obLow + safeAtr * 0.85));
         if(obHigh - obLow < safeAtr * 0.08 || obHigh - obLow > safeAtr * 2.2) continue;

         bool inv = false;
         int touches = 0;
         for(int k = i + 2; k < checkEnd; k++)
           {
            if(bars[k].close < obLow - safeAtr * 0.05 || bars[k].low < obLow - safeAtr * wickMult)
              { inv = true; break; }
            if(k >= i + 3 && bars[k].low <= obHigh && bars[k].close >= obLow) touches++;
           }
         if(inv || touches > maxTouch) continue;

         bool hasFvg = bars[i + 2].low > bars[i].high;
         bool notSwept = bars[i + 1].low >= bars[i].low;
         bool healthy = hasFvg && notSwept && (touches == 0);
         double rank = (healthy ? 100.0 : 0.0) + (hasFvg ? 30.0 : 0.0) + (notSwept ? 20.0 : 0.0) +
                       ((touches >= 1 && !strictM5) ? 12.0 : 0.0) + (double)(i - startIdx) * 0.1;

         ArrayResize(found, foundCount + 1);
         found[foundCount].valid = true;
         found[foundCount].isBull = true;
         found[foundCount].obLow = obLow;
         found[foundCount].obHigh = obHigh;
         found[foundCount].hasFvgAfter = hasFvg;
         found[foundCount].isHealthy = healthy;
         found[foundCount].rank = rank;
         found[foundCount].candleTime = bars[i].time;
         foundCount++;
        }
      else
        {
         if(!(bars[i + 1].close < bars[i + 1].open && bars[i + 1].close < bars[i].low)) continue;
         if(impBody < safeAtr * minDisp || bodyRatio < minRatio) continue;
         if(strictM5)
           {
            double priorL = MathMin(MathMin(bars[i - 1].low, bars[i - 2].low),
                                    MathMin(bars[i - 3].low, bars[i - 4].low));
            if(bars[i + 1].close >= priorL || bars[i + 2].high >= bars[i].low) continue;
           }
         double obHigh = MathMax(bars[i].high, bars[i + 1].high);
         double obBodyBot = MathMin(bars[i].open, bars[i].close);
         double obLow  = MathMax(bars[i].low, MathMin(obBodyBot, obHigh - safeAtr * 0.85));
         if(obHigh - obLow < safeAtr * 0.08 || obHigh - obLow > safeAtr * 2.2) continue;

         bool inv = false;
         int touches = 0;
         for(int k = i + 2; k < checkEnd; k++)
           {
            if(bars[k].close > obHigh + safeAtr * 0.05 || bars[k].high > obHigh + safeAtr * wickMult)
              { inv = true; break; }
            if(k >= i + 3 && bars[k].high >= obLow && bars[k].close <= obHigh) touches++;
           }
         if(inv || touches > maxTouch) continue;

         bool hasFvg = bars[i + 2].high < bars[i].low;
         bool notSwept = bars[i + 1].high <= bars[i].high;
         bool healthy = hasFvg && notSwept && (touches == 0);
         double rank = (healthy ? 100.0 : 0.0) + (hasFvg ? 30.0 : 0.0) + (notSwept ? 20.0 : 0.0) +
                       ((touches >= 1 && !strictM5) ? 12.0 : 0.0) + (double)(i - startIdx) * 0.1;

         ArrayResize(found, foundCount + 1);
         found[foundCount].valid = true;
         found[foundCount].isBull = false;
         found[foundCount].obLow = obLow;
         found[foundCount].obHigh = obHigh;
         found[foundCount].hasFvgAfter = hasFvg;
         found[foundCount].isHealthy = healthy;
         found[foundCount].rank = rank;
         found[foundCount].candleTime = bars[i].time;
         foundCount++;
        }
     }

   // Sort descending by rank
   for(int a = 0; a < foundCount - 1; a++)
     {
      for(int b = a + 1; b < foundCount; b++)
        {
         if(found[b].rank > found[a].rank)
           {
            TVObZone tmp = found[a];
            found[a] = found[b];
            found[b] = tmp;
           }
        }
     }

   int kept = MathMin(foundCount, maxKeep);
   for(int k = 0; k < kept; k++) outZones[k] = found[k];
   return kept;
  }

int ScanUnmitigatedFvgs(const MqlRates &bars[], const int endBarIdx, const bool bull,
                        const double atr14, const int lookback, const double minGapMult,
                        TVFvgZone &outFvgs[], const int maxKeep)
  {
   ArrayResize(outFvgs, maxKeep);
   for(int k = 0; k < maxKeep; k++) outFvgs[k].valid = false;
   if(endBarIdx < 8) return 0;

   double safeAtr = MathMax(bars[endBarIdx].close * 0.0002, atr14);
   int startIdx = MathMax(2, endBarIdx + 1 - lookback);
   int kept = 0;

   for(int i = endBarIdx; i >= startIdx && kept < maxKeep; i--)
     {
      if(bull)
        {
         double lo = bars[i - 2].high;
         double hi = bars[i].low;
         if(hi - lo < safeAtr * minGapMult) continue;
         bool filled = false;
         for(int k = i + 1; k <= endBarIdx; k++)
           {
            if(bars[k].low <= lo + (hi - lo) * 0.25) { filled = true; break; }
           }
         if(filled) continue;
         outFvgs[kept].valid = true;
         outFvgs[kept].isBull = true;
         outFvgs[kept].fvgLow = lo;
         outFvgs[kept].fvgHigh = hi;
         kept++;
        }
      else
        {
         double lo = bars[i].high;
         double hi = bars[i - 2].low;
         if(hi - lo < safeAtr * minGapMult) continue;
         bool filled = false;
         for(int k = i + 1; k <= endBarIdx; k++)
           {
            if(bars[k].high >= hi - (hi - lo) * 0.25) { filled = true; break; }
           }
         if(filled) continue;
         outFvgs[kept].valid = true;
         outFvgs[kept].isBull = false;
         outFvgs[kept].fvgLow = lo;
         outFvgs[kept].fvgHigh = hi;
         kept++;
        }
     }
   return kept;
  }

//+------------------------------------------------------------------+
//| M15 Structure Evaluation (Strictly Closed M15 Bars)              |
//+------------------------------------------------------------------+
void EvaluateM15Structure(const MqlRates &m15Bars[], const int m15ClosedIdx, TVM15Context &ctx)
  {
   ctx.bias = 0;
   ctx.isRanging = false;
   ctx.isChochUnconfirmed = false;
   ctx.adx14 = 20.0;
   ctx.efficiencyRatio = 0.35;
   ctx.atr = 1.0;
   ctx.ema20 = 0.0;
   ctx.ema50 = 0.0;
   ctx.primaryObBuy.valid = false;
   ctx.primaryObSell.valid = false;
   ctx.multiObBuyCount = 0;
   ctx.multiObSellCount = 0;
   ctx.fvgBuyCount = 0;
   ctx.fvgSellCount = 0;

   if(m15ClosedIdx < 24) return;

   double ema20[], ema50[], atrArr[];
   ComputeEmaArray(m15Bars, m15ClosedIdx + 1, 20, ema20);
   ComputeEmaArray(m15Bars, m15ClosedIdx + 1, 50, ema50);
   ComputeAtrArray(m15Bars, m15ClosedIdx + 1, 14, atrArr);

   ctx.ema20 = ema20[m15ClosedIdx];
   ctx.ema50 = ema50[m15ClosedIdx];
   double ema50Prev = ema50[MathMax(0, m15ClosedIdx - 4)];
   ctx.atr = MathMax(atrArr[m15ClosedIdx], m15Bars[m15ClosedIdx].close * 0.0005);

   int reg = ClassifyRegimeSlice(m15Bars, m15ClosedIdx, ctx.adx14, ctx.efficiencyRatio);
   bool emaFlat = MathAbs(ctx.ema20 - ctx.ema50) <= ctx.atr * 0.55;
   ctx.isRanging = (reg == -1 && ctx.adx14 < 22.0 && ctx.efficiencyRatio < 0.32 && emaFlat);

   // M15 Pivot Swing BOS/CHoCH state (swing lag = 2)
   int lastTrend = 0; // 1 bull, -1 bear
   double lastSwingHi = -DBL_MAX, lastSwingLo = DBL_MAX;
   bool lastEventChoch = false;
   int startSw = MathMax(2, m15ClosedIdx - 100);

   for(int k = startSw; k <= m15ClosedIdx; k++)
     {
      int p = k - 2;
      if(p >= 2 && p + 2 <= m15ClosedIdx)
        {
         bool isSwH = (m15Bars[p].high >= m15Bars[p - 1].high && m15Bars[p].high >= m15Bars[p - 2].high &&
                       m15Bars[p].high >= m15Bars[p + 1].high && m15Bars[p].high >= m15Bars[p + 2].high);
         bool isSwL = (m15Bars[p].low <= m15Bars[p - 1].low && m15Bars[p].low <= m15Bars[p - 2].low &&
                       m15Bars[p].low <= m15Bars[p + 1].low && m15Bars[p].low <= m15Bars[p + 2].low);
         if(isSwH) lastSwingHi = m15Bars[p].high;
         if(isSwL) lastSwingLo = m15Bars[p].low;
        }
      if(lastSwingHi > -DBL_MAX / 2 && m15Bars[k].close > lastSwingHi)
        {
         lastEventChoch = (lastTrend == -1);
         lastTrend = 1;
         lastSwingHi = DBL_MAX;
        }
      else if(lastSwingLo < DBL_MAX / 2 && m15Bars[k].close < lastSwingLo)
        {
         lastEventChoch = (lastTrend == 1);
         lastTrend = -1;
         lastSwingLo = -DBL_MAX;
        }
     }

   ctx.isChochUnconfirmed = lastEventChoch;

   if(!ctx.isRanging)
     {
      bool bullValid = (lastTrend == 1 || (lastTrend == 0 && ctx.adx14 >= 22.0)) &&
                       lastTrend != -1 && ctx.ema20 > ctx.ema50 &&
                       ctx.ema50 >= ema50Prev - ctx.atr * 0.05;
      bool bearValid = (lastTrend == -1 || (lastTrend == 0 && ctx.adx14 >= 22.0)) &&
                       lastTrend != 1 && ctx.ema20 < ctx.ema50 &&
                       ctx.ema50 <= ema50Prev + ctx.atr * 0.05;
      if(bullValid) ctx.bias = 1;
      else if(bearValid) ctx.bias = -1;
     }

   TVObZone tmpOb[];
   ctx.multiObBuyCount = ScanValidOrderBlocks(m15Bars, m15ClosedIdx, true, ctx.atr, 96, false, tmpOb, 4);
   for(int i = 0; i < 4; i++) ctx.multiObBuy[i] = tmpOb[i];
   if(ctx.multiObBuyCount > 0) ctx.primaryObBuy = ctx.multiObBuy[0];

   ctx.multiObSellCount = ScanValidOrderBlocks(m15Bars, m15ClosedIdx, false, ctx.atr, 96, false, tmpOb, 4);
   for(int i = 0; i < 4; i++) ctx.multiObSell[i] = tmpOb[i];
   if(ctx.multiObSellCount > 0) ctx.primaryObSell = ctx.multiObSell[0];

   TVFvgZone tmpFvg[];
   ctx.fvgBuyCount = ScanUnmitigatedFvgs(m15Bars, m15ClosedIdx, true, ctx.atr, 64, 0.25, tmpFvg, 3);
   for(int i = 0; i < 3; i++) ctx.fvgBuy[i] = tmpFvg[i];

   ctx.fvgSellCount = ScanUnmitigatedFvgs(m15Bars, m15ClosedIdx, false, ctx.atr, 64, 0.25, tmpFvg, 3);
   for(int i = 0; i < 3; i++) ctx.fvgSell[i] = tmpFvg[i];
  }

//+------------------------------------------------------------------+
//| M5 Liquidity Sweep + Internal MSS Detection                      |
//+------------------------------------------------------------------+
void DetectM5SweepAndMss(const MqlRates &bars[], const int idx, const bool isBuy,
                         bool &outSwept, bool &outHasMss)
  {
   outSwept = false;
   outHasMss = false;
   if(idx < 12) return;

   double rng = MathMax(1e-8, bars[idx].high - bars[idx].low);
   double body = MathAbs(bars[idx].close - bars[idx].open);
   double closePos = (bars[idx].close - bars[idx].low) / rng;
   int recentStart = MathMax(0, idx - 2);
   int priorStart  = MathMax(0, idx - 10);
   int priorEnd    = MathMax(priorStart, idx - 3);

   if(isBuy)
     {
      double recentLow = bars[idx].low;
      for(int k = recentStart; k <= idx; k++)
         if(bars[k].low < recentLow) recentLow = bars[k].low;

      double priorSwingLow = DBL_MAX;
      for(int k = priorStart; k <= priorEnd; k++)
         if(bars[k].low < priorSwingLow) priorSwingLow = bars[k].low;

      bool immSweep = (priorSwingLow < DBL_MAX / 2 && recentLow < priorSwingLow && bars[idx].close > priorSwingLow);
      bool thomasSweep = false;
      for(int j = MathMax(2, idx - 12); j <= idx && !thomasSweep; j++)
        {
         double prevSw = DBL_MAX;
         for(int w = MathMax(0, j - 10); w < j; w++)
            if(bars[w].low < prevSw) prevSw = bars[w].low;
         if(prevSw < DBL_MAX / 2 && bars[j].low < prevSw && bars[j].close > prevSw)
            thomasSweep = true;
        }
      outSwept = (immSweep || thomasSweep);

      double pbHigh = MathMax(bars[idx - 1].high, bars[idx - 2].high);
      outHasMss = (bars[idx].close > bars[idx].open &&
                   bars[idx].close > pbHigh &&
                   body >= rng * 0.38 &&
                   closePos >= 0.66);
     }
   else
     {
      double recentHigh = bars[idx].high;
      for(int k = recentStart; k <= idx; k++)
         if(bars[k].high > recentHigh) recentHigh = bars[k].high;

      double priorSwingHigh = -DBL_MAX;
      for(int k = priorStart; k <= priorEnd; k++)
         if(bars[k].high > priorSwingHigh) priorSwingHigh = bars[k].high;

      bool immSweep = (priorSwingHigh > -DBL_MAX / 2 && recentHigh > priorSwingHigh && bars[idx].close < priorSwingHigh);
      bool thomasSweep = false;
      for(int j = MathMax(2, idx - 12); j <= idx && !thomasSweep; j++)
        {
         double prevSw = -DBL_MAX;
         for(int w = MathMax(0, j - 10); w < j; w++)
            if(bars[w].high > prevSw) prevSw = bars[w].high;
         if(prevSw > -DBL_MAX / 2 && bars[j].high > prevSw && bars[j].close < prevSw)
            thomasSweep = true;
        }
      outSwept = (immSweep || thomasSweep);

      double pbLow = MathMin(bars[idx - 1].low, bars[idx - 2].low);
      outHasMss = (bars[idx].close < bars[idx].open &&
                   bars[idx].close < pbLow &&
                   body >= rng * 0.38 &&
                   closePos <= 0.34);
     }
  }

//+------------------------------------------------------------------+
//| Position / Order State Inspection & Anti-Spam Helpers            |
//+------------------------------------------------------------------+
int CountOpenByMagic(const ulong magic, const bool includePending)
  {
   int total = 0;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      ulong ticket = PositionGetTicket(i);
      if(ticket == 0) continue;
      if(PositionGetString(POSITION_SYMBOL) != _Symbol) continue;
      if((ulong)PositionGetInteger(POSITION_MAGIC) == magic) total++;
     }
   if(includePending)
     {
      for(int i = OrdersTotal() - 1; i >= 0; i--)
        {
         ulong ticket = OrderGetTicket(i);
         if(ticket == 0) continue;
         if(OrderGetString(ORDER_SYMBOL) != _Symbol) continue;
         if((ulong)OrderGetInteger(ORDER_MAGIC) == magic) total++;
        }
     }
   return total;
  }

void SyncCooldownsFromClosedDeals(const datetime closedBarTime)
  {
   datetime fromTime = (g_lastLossCheckTime > 0) ? g_lastLossCheckTime : (closedBarTime - 86400);
   if(!HistorySelect(fromTime, TimeCurrent())) return;

   int total = HistoryDealsTotal();
   for(int i = 0; i < total; i++)
     {
      ulong dealTicket = HistoryDealGetTicket(i);
      if(dealTicket == 0) continue;
      if(HistoryDealGetString(dealTicket, DEAL_SYMBOL) != _Symbol) continue;
      if((ENUM_DEAL_ENTRY)HistoryDealGetInteger(dealTicket, DEAL_ENTRY) != DEAL_ENTRY_OUT) continue;

      datetime dealTime = (datetime)HistoryDealGetInteger(dealTicket, DEAL_TIME);
      if(dealTime <= g_lastLossCheckTime) continue;

      ulong magic = (ulong)HistoryDealGetInteger(dealTicket, DEAL_MAGIC);
      double profit = HistoryDealGetDouble(dealTicket, DEAL_PROFIT);
      ENUM_DEAL_TYPE dealType = (ENUM_DEAL_TYPE)HistoryDealGetInteger(dealTicket, DEAL_TYPE);
      // Closing BUY position executes a SELL deal; closing SELL executes a BUY deal
      bool wasBuyPos = (dealType == DEAL_TYPE_SELL);

      if(magic == InpMagicSMC)
        {
         int cdBars = (profit < 0.0) ? 4 : 1;
         datetime cdUntil = dealTime + cdBars * 300;
         if(wasBuyPos && cdUntil > g_smcCooldownBuyUntil) g_smcCooldownBuyUntil = cdUntil;
         if(!wasBuyPos && cdUntil > g_smcCooldownSellUntil) g_smcCooldownSellUntil = cdUntil;
        }
      else if(magic == InpMagicSNR && profit < 0.0)
        {
         datetime cdUntil = dealTime + 6 * 300;
         if(wasBuyPos && cdUntil > g_snrCooldownBuyUntil) g_snrCooldownBuyUntil = cdUntil;
         if(!wasBuyPos && cdUntil > g_snrCooldownSellUntil) g_snrCooldownSellUntil = cdUntil;
        }
      if(dealTime > g_lastLossCheckTime) g_lastLossCheckTime = dealTime;
     }
  }

//+------------------------------------------------------------------+
//| Tick-Level Management: Auto-BE (+1.5R) & Pending Order Guard     |
//+------------------------------------------------------------------+
void ManageOpenPositionsAndPending(const datetime currentM5Time)
  {
   double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
   double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
   double stopLvlPts = (double)SymbolInfoInteger(_Symbol, SYMBOL_TRADE_STOPS_LEVEL);
   double minStopDist = stopLvlPts * _Point;

   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      ulong ticket = PositionGetTicket(i);
      if(ticket == 0) continue;
      if(PositionGetString(POSITION_SYMBOL) != _Symbol) continue;

      ulong magic = (ulong)PositionGetInteger(POSITION_MAGIC);
      bool isSmc = (magic == InpMagicSMC);
      bool isSnr = (magic == InpMagicSNR);
      if(!isSmc && !isSnr) continue;

      bool useAutoBe = isSmc ? InpSmcAutoBE : InpSnrAutoBE;
      ENUM_TV_TARGET_MODE tgtMode = isSmc ? InpSmcTargetMode : InpSnrTargetMode;
      if(!useAutoBe || tgtMode == TV_TP1) continue;

      ENUM_POSITION_TYPE posType = (ENUM_POSITION_TYPE)PositionGetInteger(POSITION_TYPE);
      double openPrice = PositionGetDouble(POSITION_PRICE_OPEN);
      double sl = PositionGetDouble(POSITION_SL);
      double tp = PositionGetDouble(POSITION_TP);
      if(sl <= 0.0 || tp <= 0.0) continue;

      bool isBuy = (posType == POSITION_TYPE_BUY);
      double risk = isBuy ? (openPrice - sl) : (sl - openPrice);
      if(risk <= _Point) continue;

      // Already moved to BE or better?
      if(isBuy && sl >= openPrice - _Point) continue;
      if(!isBuy && sl <= openPrice + _Point) continue;

      double beTrigger = isBuy ? (openPrice + risk * 1.5) : (openPrice - risk * 1.5);
      bool hitTrigger = isBuy ? (bid >= beTrigger) : (ask <= beTrigger);

      if(hitTrigger)
        {
         double newSl = NormPrice(openPrice);
         bool safeDist = isBuy ? (bid - newSl >= minStopDist) : (newSl - ask >= minStopDist);
         if(safeDist)
           {
            g_trade.PositionModify(ticket, newSl, tp);
           }
        }
     }

   // Manage pending A+ Limit orders: expire after InpSmcLimitExpiryBars or invalidate if TP2/SL hit before fill
   for(int m = ArraySize(g_pendingMeta) - 1; m >= 0; m--)
     {
      ulong ordTicket = g_pendingMeta[m].ticket;
      if(!OrderSelect(ordTicket))
        {
         // Order already filled or canceled -> remove metadata
         int last = ArraySize(g_pendingMeta) - 1;
         if(m < last) g_pendingMeta[m] = g_pendingMeta[last];
         ArrayResize(g_pendingMeta, last);
         continue;
        }

      int barsElapsed = (int)((currentM5Time - g_pendingMeta[m].createdBarTime) / 300);
      bool expired = (barsElapsed > InpSmcLimitExpiryBars);
      bool hitSlBeforeFill = g_pendingMeta[m].isBuy
                             ? (bid <= g_pendingMeta[m].slPrice)
                             : (ask >= g_pendingMeta[m].slPrice);
      bool ranAwayToTp2 = g_pendingMeta[m].isBuy
                          ? (bid >= g_pendingMeta[m].tp2Price)
                          : (ask <= g_pendingMeta[m].tp2Price);

      if(expired || hitSlBeforeFill || ranAwayToTp2)
        {
         if(g_trade.OrderDelete(ordTicket))
           {
            int last = ArraySize(g_pendingMeta) - 1;
            if(m < last) g_pendingMeta[m] = g_pendingMeta[last];
            ArrayResize(g_pendingMeta, last);
           }
        }
     }
  }

//+------------------------------------------------------------------+
//| Draw Visual Zone Boxes in MT5 Chart / Strategy Tester            |
//+------------------------------------------------------------------+
void DrawVisualZone(const string prefix, const datetime tStart, const double lo,
                    const double hi, const color clr)
  {
   if(!InpDrawVisualZones) return;
   string name = prefix + "_" + IntegerToString((long)tStart);
   datetime tEnd = tStart + 300 * 30;
   if(ObjectFind(0, name) < 0)
     {
      ObjectCreate(0, name, OBJ_RECTANGLE, 0, tStart, lo, tEnd, hi);
      ObjectSetInteger(0, name, OBJPROP_COLOR, clr);
      ObjectSetInteger(0, name, OBJPROP_STYLE, STYLE_DOT);
      ObjectSetInteger(0, name, OBJPROP_BACK, true);
      ObjectSetInteger(0, name, OBJPROP_FILL, true);
     }
   else
     {
      ObjectMove(0, name, 1, tEnd, hi);
     }
  }

//+------------------------------------------------------------------+
//| Pick Target Price from Target Mode                               |
//+------------------------------------------------------------------+
double PickTargetPrice(const double tp1, const double tp2, const double tpMax,
                       const ENUM_TV_TARGET_MODE mode)
  {
   if(mode == TV_TP1) return NormPrice(tp1);
   if(mode == TV_TP_MAX) return NormPrice(tpMax);
   return NormPrice(tp2);
  }

//+------------------------------------------------------------------+
//| Execute SMC Signal Engine on Closed M5 Bar (`idx = count - 2`)   |
//+------------------------------------------------------------------+
void RunSmcEngineStep(const MqlRates &m5[], const int m5Count,
                      const MqlRates &m15[], const int m15Count,
                      const TVPairProfile &prof)
  {
   int idx = m5Count - 2; // Strictly closed M5 candle
   if(idx < 210 || m15Count < 30) return;

   if(InpSinglePosPerEngine && CountOpenByMagic(InpMagicSMC, true) > 0) return;

   datetime barTime = m5[idx].time;
   if(IsBlockedBySmcSession(barTime, prof)) return;

   double ema20[], ema50[], ema200[], atrArr[];
   ComputeEmaArray(m5, idx + 1, 20, ema20);
   ComputeEmaArray(m5, idx + 1, 50, ema50);
   ComputeEmaArray(m5, idx + 1, 200, ema200);
   ComputeAtrArray(m5, idx + 1, 14, atrArr);

   double minSlPips, canonMaxSlPips, reqMaxSlPips;
   ResolveSlLimits(prof, InpSmcMaxSlSlider, minSlPips, canonMaxSlPips, reqMaxSlPips);
   double minSlPrice = minSlPips * prof.pipUnit;
   double canonMaxSlPrice = canonMaxSlPips * prof.pipUnit;
   double maxStormAtr = MathMax(prof.defaultMaxSlPips, canonMaxSlPips) * prof.pipUnit * 1.15;

   double atr = atrArr[idx];
   if(atr < prof.minHealthyAtr || atr > maxStormAtr) return;

   double barRange = MathMax(1e-8, m5[idx].high - m5[idx].low);
   if(barRange > canonMaxSlPrice * 1.1 || barRange > atr * 2.2) return;

   // Locate strictly closed M15 candle covering barTime
   int closedM15Idx = -1;
   for(int k = m15Count - 2; k >= 0; k--)
     {
      if(m15[k].time + 900 <= barTime + 300)
        {
         closedM15Idx = k;
         break;
        }
     }
   if(closedM15Idx < 24) return;

   TVM15Context m15Ctx;
   EvaluateM15Structure(m15, closedM15Idx, m15Ctx);
   if(m15Ctx.isChochUnconfirmed) return;

   bool m15Trending = (m15Ctx.bias != 0 && m15Ctx.adx14 >= 18.0);
   int candDir = 0;
   if(m15Trending) candDir = m15Ctx.bias;
   else if(ema20[idx] > ema50[idx]) candDir = 1;
   else if(ema20[idx] < ema50[idx]) candDir = -1;
   if(candDir == 0) return;

   bool isBuy = (candDir == 1);
   if(isBuy && barTime < g_smcCooldownBuyUntil) return;
   if(!isBuy && barTime < g_smcCooldownSellUntil) return;

   // M5 macro alignment
   bool pineAligned = (m15Ctx.bias == candDir) &&
                      (isBuy ? (ema20[idx] > ema50[idx] && m5[idx].close > ema20[idx])
                             : (ema20[idx] < ema50[idx] && m5[idx].close < ema20[idx]));
   bool macroAligned = pineAligned ||
                       (isBuy ? (ema50[idx] >= ema200[idx] - atr * 0.3)
                              : (ema50[idx] <= ema200[idx] + atr * 0.3));
   if(!macroAligned) return;

   double upperWick = m5[idx].high - MathMax(m5[idx].open, m5[idx].close);
   double lowerWick = MathMin(m5[idx].open, m5[idx].close) - m5[idx].low;
   double closePos  = (m5[idx].close - m5[idx].low) / barRange;
   bool cleanRej = isBuy
                   ? (m5[idx].close > m5[idx].open && closePos >= 0.65 &&
                      (lowerWick >= barRange * 0.28 || m5[idx].close > m5[idx - 1].high))
                   : (m5[idx].close < m5[idx].open && closePos <= 0.35 &&
                      (upperWick >= barRange * 0.28 || m5[idx].close < m5[idx - 1].low));

   bool sweptLiq = false, hasMss = false;
   DetectM5SweepAndMss(m5, idx, isBuy, sweptLiq, hasMss);
   if(!hasMss && !cleanRej) return;

   double minLow3  = MathMin(m5[idx].low, MathMin(m5[idx - 1].low, m5[idx - 2].low));
   double maxHigh3 = MathMax(m5[idx].high, MathMax(m5[idx - 1].high, m5[idx - 2].high));

   // 1. Primary M15 OB
   TVObZone primOb = isBuy ? m15Ctx.primaryObBuy : m15Ctx.primaryObSell;
   bool tappedPrimOb = false;
   if(primOb.valid)
     {
      tappedPrimOb = isBuy
                     ? (minLow3 <= primOb.obHigh + atr * 0.35 && m5[idx].close >= primOb.obLow - atr * 0.20)
                     : (maxHigh3 >= primOb.obLow - atr * 0.35 && m5[idx].close <= primOb.obHigh + atr * 0.20);
     }

   // 2. Multi-OB M15
   TVObZone matchedMulti;
   matchedMulti.valid = false;
   if(!tappedPrimOb)
     {
      int cnt = isBuy ? m15Ctx.multiObBuyCount : m15Ctx.multiObSellCount;
      for(int z = 0; z < cnt; z++)
        {
         TVObZone cand = isBuy ? m15Ctx.multiObBuy[z] : m15Ctx.multiObSell[z];
         bool tap = isBuy
                    ? (minLow3 <= cand.obHigh + atr * 0.25 && m5[idx].close >= cand.obLow - atr * 0.15)
                    : (maxHigh3 >= cand.obLow - atr * 0.25 && m5[idx].close <= cand.obHigh + atr * 0.15);
         if(tap) { matchedMulti = cand; break; }
        }
     }

   // 3. M15 FVG
   TVFvgZone matchedM15Fvg;
   matchedM15Fvg.valid = false;
   if(!tappedPrimOb && !matchedMulti.valid)
     {
      int cnt = isBuy ? m15Ctx.fvgBuyCount : m15Ctx.fvgSellCount;
      for(int f = 0; f < cnt; f++)
        {
         TVFvgZone cand = isBuy ? m15Ctx.fvgBuy[f] : m15Ctx.fvgSell[f];
         bool tap = isBuy
                    ? (minLow3 <= cand.fvgHigh + atr * 0.18 && m5[idx].close >= cand.fvgLow - atr * 0.15)
                    : (maxHigh3 >= cand.fvgLow - atr * 0.18 && m5[idx].close <= cand.fvgHigh + atr * 0.15);
         if(tap) { matchedM15Fvg = cand; break; }
        }
     }

   // 4. Strict M5 OB / FVG fallback
   TVObZone matchedM5Ob; matchedM5Ob.valid = false;
   TVFvgZone matchedM5Fvg; matchedM5Fvg.valid = false;
   if(!tappedPrimOb && !matchedMulti.valid && !matchedM15Fvg.valid)
     {
      TVObZone m5Obs[];
      int cOb = ScanValidOrderBlocks(m5, idx, isBuy, atr, 48, true, m5Obs, 3);
      for(int z = 0; z < cOb; z++)
        {
         bool tap = isBuy
                    ? (minLow3 <= m5Obs[z].obHigh + atr * 0.15 && m5[idx].close >= m5Obs[z].obLow - atr * 0.15)
                    : (maxHigh3 >= m5Obs[z].obLow - atr * 0.15 && m5[idx].close <= m5Obs[z].obHigh + atr * 0.15);
         if(tap) { matchedM5Ob = m5Obs[z]; break; }
        }
      if(!matchedM5Ob.valid)
        {
         TVFvgZone m5Fvgs[];
         int cFvg = ScanUnmitigatedFvgs(m5, idx, isBuy, atr, 40, 0.35, m5Fvgs, 3);
         for(int f = 0; f < cFvg; f++)
           {
            bool tap = isBuy
                       ? (minLow3 <= m5Fvgs[f].fvgHigh + atr * 0.12 && m5[idx].close >= m5Fvgs[f].fvgLow - atr * 0.12)
                       : (maxHigh3 >= m5Fvgs[f].fvgLow - atr * 0.12 && m5[idx].close <= m5Fvgs[f].fvgHigh + atr * 0.12);
            if(tap) { matchedM5Fvg = m5Fvgs[f]; break; }
           }
        }
     }

   // Tier Classification
   int tier = 0; // 1 = A+, 2 = B_STANDARD, 3 = HIGH_RISK
   double zLo = m5[idx].low, zHi = m5[idx].high;
   bool m5TrendAlign = isBuy ? (ema20[idx] > ema50[idx]) : (ema20[idx] < ema50[idx]);

   if(m15Trending)
     {
      if(tappedPrimOb && hasMss)           { tier = 1; zLo = primOb.obLow; zHi = primOb.obHigh; }
      else if(tappedPrimOb && cleanRej)    { tier = 2; zLo = primOb.obLow; zHi = primOb.obHigh; }
      else if(matchedMulti.valid && hasMss){ tier = 2; zLo = matchedMulti.obLow; zHi = matchedMulti.obHigh; }
      else if(matchedM15Fvg.valid && hasMss && sweptLiq) { tier = 2; zLo = matchedM15Fvg.fvgLow; zHi = matchedM15Fvg.fvgHigh; }
      else if(matchedM5Ob.valid && hasMss && m5TrendAlign) { tier = 3; zLo = matchedM5Ob.obLow; zHi = matchedM5Ob.obHigh; }
      else if(matchedM5Fvg.valid && hasMss && m5TrendAlign){ tier = 3; zLo = matchedM5Fvg.fvgLow; zHi = matchedM5Fvg.fvgHigh; }
     }
   else
     {
      if((tappedPrimOb || matchedMulti.valid || matchedM15Fvg.valid) && hasMss)
        {
         tier = 3;
         if(tappedPrimOb) { zLo = primOb.obLow; zHi = primOb.obHigh; }
         else if(matchedMulti.valid) { zLo = matchedMulti.obLow; zHi = matchedMulti.obHigh; }
         else { zLo = matchedM15Fvg.fvgLow; zHi = matchedM15Fvg.fvgHigh; }
        }
      else if(matchedM5Ob.valid && hasMss)  { tier = 3; zLo = matchedM5Ob.obLow; zHi = matchedM5Ob.obHigh; }
      else if(matchedM5Fvg.valid && hasMss) { tier = 3; zLo = matchedM5Fvg.fvgLow; zHi = matchedM5Fvg.fvgHigh; }
     }

   if(tier == 0) return;
   if(tier == 1 && !InpShowTierAPlus) return;
   if(tier == 2 && !InpShowTierB) return;
   if(tier == 3 && !InpShowTierHighRisk) return;

   // Entry, Mid-OB SL Protection, TP1 / TP2 / TP Max
   double plannedEntry = (tier == 1) ? (m5[idx].open + m5[idx].close) * 0.5 : m5[idx].close;
   double stopAnchor   = isBuy ? minLow3 : maxHigh3;
   double buf = MathMax(prof.pipUnit * prof.bufferMinPips,
                        MathMin(atr * 0.25, prof.pipUnit * prof.bufferMaxPips));
   double rawRisk = MathAbs(plannedEntry - (isBuy ? (stopAnchor - buf) : (stopAnchor + buf)));
   if(rawRisk > canonMaxSlPrice) return;

   double initRisk = MathMin(canonMaxSlPrice, MathMax(minSlPrice, rawRisk));
   double sl = isBuy ? (plannedEntry - initRisk) : (plannedEntry + initRisk);

   // Protect mid-OB SL
   double obPad = prof.pipUnit * prof.obEdgePadPips;
   int obCount = isBuy ? m15Ctx.multiObBuyCount : m15Ctx.multiObSellCount;
   for(int k = 0; k < obCount; k++)
     {
      TVObZone ob = isBuy ? m15Ctx.multiObBuy[k] : m15Ctx.multiObSell[k];
      if(!ob.valid) continue;
      if(isBuy && sl > ob.obLow - obPad * 0.25 && sl <= ob.obHigh)
        {
         double candSl = ob.obLow - obPad;
         if(plannedEntry - candSl <= canonMaxSlPrice && candSl < sl) sl = candSl;
        }
      else if(!isBuy && sl < ob.obHigh + obPad * 0.25 && sl >= ob.obLow)
        {
         double candSl = ob.obHigh + obPad;
         if(candSl - plannedEntry <= canonMaxSlPrice && candSl > sl) sl = candSl;
        }
     }

   double finalRisk = MathMin(canonMaxSlPrice, MathMax(minSlPrice, MathAbs(plannedEntry - sl)));
   double slPipsActual = finalRisk / prof.pipUnit;
   if(slPipsActual > reqMaxSlPips) return;

   double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
   double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
   double livePx = isBuy ? ask : bid;

   bool usePendingLimit = (tier == 1 && InpAPlusUseLimit);
   double execEntry = usePendingLimit ? NormPrice(plannedEntry) : NormPrice(livePx);
   double finalSl   = NormPrice(isBuy ? (execEntry - finalRisk) : (execEntry + finalRisk));
   double tp1       = isBuy ? (execEntry + finalRisk * 1.0) : (execEntry - finalRisk * 1.0);
   double tp2       = isBuy ? (execEntry + finalRisk * 2.0) : (execEntry - finalRisk * 2.0);
   double tpMax     = isBuy ? (execEntry + finalRisk * 3.0) : (execEntry - finalRisk * 3.0);
   double finalTp   = PickTargetPrice(tp1, tp2, tpMax, InpSmcTargetMode);

   double lot = CalculateTradeLot(finalRisk);
   string tierName = (tier == 1) ? "A+" : (tier == 2 ? "B" : "HR");
   string comment  = "TV_SMC_" + tierName;

   g_trade.SetExpertMagicNumber(InpMagicSMC);
   g_trade.SetTypeFillingBySymbol(_Symbol);

   DrawVisualZone("TV_SMC_Z", barTime, zLo, zHi, isBuy ? clrDodgerBlue : clrSlateGray);

   double stopDist = (double)SymbolInfoInteger(_Symbol, SYMBOL_TRADE_STOPS_LEVEL) * _Point;
   if(usePendingLimit)
     {
      bool canLimit = isBuy ? (execEntry <= ask - stopDist - _Point)
                            : (execEntry >= bid + stopDist + _Point);
      bool stopsValid = (MathAbs(execEntry - finalSl) > stopDist &&
                         MathAbs(finalTp - execEntry) > stopDist);
      if(canLimit && stopsValid)
        {
         bool ok = isBuy
                   ? g_trade.BuyLimit(lot, execEntry, _Symbol, finalSl, finalTp, ORDER_TIME_GTC, 0, comment)
                   : g_trade.SellLimit(lot, execEntry, _Symbol, finalSl, finalTp, ORDER_TIME_GTC, 0, comment);
         if(ok)
           {
            ulong ordTicket = g_trade.ResultOrder();
            if(ordTicket > 0)
              {
               int nMeta = ArraySize(g_pendingMeta);
               ArrayResize(g_pendingMeta, nMeta + 1);
               g_pendingMeta[nMeta].ticket = ordTicket;
               g_pendingMeta[nMeta].createdBarTime = m5[m5Count - 1].time;
               g_pendingMeta[nMeta].slPrice = finalSl;
               g_pendingMeta[nMeta].tp2Price = NormPrice(tp2);
               g_pendingMeta[nMeta].isBuy = isBuy;
              }
           }
         return;
        }
      // If price already past limit midpoint, fall through to market if valid
      execEntry = NormPrice(livePx);
      finalSl   = NormPrice(isBuy ? (execEntry - finalRisk) : (execEntry + finalRisk));
      tp1       = isBuy ? (execEntry + finalRisk * 1.0) : (execEntry - finalRisk * 1.0);
      tp2       = isBuy ? (execEntry + finalRisk * 2.0) : (execEntry - finalRisk * 2.0);
      tpMax     = isBuy ? (execEntry + finalRisk * 3.0) : (execEntry - finalRisk * 3.0);
      finalTp   = PickTargetPrice(tp1, tp2, tpMax, InpSmcTargetMode);
     }

   if(isBuy) g_trade.Buy(lot, _Symbol, ask, finalSl, finalTp, comment);
   else      g_trade.Sell(lot, _Symbol, bid, finalSl, finalTp, comment);
  }

//+------------------------------------------------------------------+
//| Execute SNR / SND Engine on Closed M5 Bar (`idx = count - 2`)    |
//+------------------------------------------------------------------+
void RunSnrEngineStep(const MqlRates &m5[], const int m5Count,
                      const MqlRates &m15[], const int m15Count,
                      const TVPairProfile &prof)
  {
   int evalEnd = m5Count - 2; // Strictly closed M5 bar
   if(evalEnd < 60) return;

   if(InpSinglePosPerEngine && CountOpenByMagic(InpMagicSNR, false) > 0) return;

   datetime barTime = m5[evalEnd].time;
   if(IsBlockedBySnrSession(barTime, prof)) return;

   // Regime check on M15
   int closedM15Idx = -1;
   for(int k = m15Count - 2; k >= 0; k--)
     {
      if(m15[k].time + 900 <= barTime + 300) { closedM15Idx = k; break; }
     }
   if(closedM15Idx >= 18)
     {
      double regAdx = 20.0, regEr = 0.35;
      int reg = ClassifyRegimeSlice(m15, closedM15Idx, regAdx, regEr);
      bool isSideways = (reg == -1 || reg == 0);
      if(InpSnrRegimeFilter == TV_REGIME_SIDEWAYS && !isSideways) return;
     }

   // Build causal SNR/SND zones over last ~450 M5 bars
   int winStart = MathMax(0, evalEnd - 450);
   int winLen = evalEnd - winStart + 1;
   if(winLen < 30) return;

   MqlRates winBars[];
   ArrayResize(winBars, winLen);
   for(int i = 0; i < winLen; i++) winBars[i] = m5[winStart + i];

   double atrSeries[];
   ComputeAtrArray(winBars, winLen, 14, atrSeries);

   TVSnrZone zones[];
   int zCount = 0;
   int zSeq = 0;
   int n = winLen;

   for(int i = 15; i < n; i++)
     {
      double atr = atrSeries[i];
      int p = i - 2;
      if(p >= 2 && p + 2 < n)
        {
         double pSpan = MathMax(1e-6, winBars[p].high - winBars[p].low);
         double pBodyHi = MathMax(winBars[p].open, winBars[p].close);
         double pBodyLo = MathMin(winBars[p].open, winBars[p].close);
         bool isSwH = (winBars[p].high >= winBars[p - 1].high && winBars[p].high >= winBars[p - 2].high &&
                       winBars[p].high >= winBars[p + 1].high && winBars[p].high >= winBars[p + 2].high);
         bool isSwL = (winBars[p].low <= winBars[p - 1].low && winBars[p].low <= winBars[p - 2].low &&
                       winBars[p].low <= winBars[p + 1].low && winBars[p].low <= winBars[p + 2].low);

         double clusterTol = MathMax(prof.pipUnit * 10.0, MathMin(atr * 0.65, prof.pipUnit * 40.0));
         double halfPad    = MathMax(prof.pipUnit * 4.0, MathMin(atr * 0.24, prof.pipUnit * 18.0));

         if(isSwH)
           {
            bool hasW = ((winBars[p].high - pBodyHi) / pSpan) >= 0.30;
            int bestIdx = -1; double bestDist = DBL_MAX;
            for(int z = 0; z < zCount; z++)
              {
               if(!zones[z].alive || zones[z].isSupport) continue;
               double d = MathAbs(winBars[p].high - zones[z].center);
               if(d <= clusterTol && d < bestDist) { bestDist = d; bestIdx = z; }
              }
            if(bestIdx >= 0)
              {
               if(p - zones[bestIdx].lastTouchIdx >= 4)
                 {
                  zones[bestIdx].touchCount++;
                  zones[bestIdx].lastTouchIdx = p;
                  if(hasW) zones[bestIdx].rejectionCount++;
                 }
               double nLo = MathMin(zones[bestIdx].low, winBars[p].high - halfPad * 0.6);
               double nHi = MathMax(zones[bestIdx].high, winBars[p].high + halfPad * 0.6);
               if(nHi - nLo <= MathMax(prof.pipUnit * 14.0, atr * 1.15))
                 {
                  zones[bestIdx].low = nLo; zones[bestIdx].high = nHi;
                  zones[bestIdx].center = (nLo + nHi) * 0.5;
                 }
              }
            else if(zCount < 48)
              {
               zSeq++;
               ArrayResize(zones, zCount + 1);
               zones[zCount].id = zSeq; zones[zCount].alive = true;
               zones[zCount].isSupport = false; zones[zCount].isFlipped = false;
               zones[zCount].low = winBars[p].high - halfPad;
               zones[zCount].high = winBars[p].high + halfPad;
               zones[zCount].center = winBars[p].high;
               zones[zCount].touchCount = 1;
               zones[zCount].rejectionCount = hasW ? 1 : 0;
               zones[zCount].createdIdx = p; zones[zCount].lastTouchIdx = p;
               zones[zCount].lastSignalIdx = -999; zones[zCount].breakCloseCount = 0;
               zCount++;
              }
           }
         if(isSwL)
           {
            bool hasW = ((pBodyLo - winBars[p].low) / pSpan) >= 0.30;
            int bestIdx = -1; double bestDist = DBL_MAX;
            for(int z = 0; z < zCount; z++)
              {
               if(!zones[z].alive || !zones[z].isSupport) continue;
               double d = MathAbs(winBars[p].low - zones[z].center);
               if(d <= clusterTol && d < bestDist) { bestDist = d; bestIdx = z; }
              }
            if(bestIdx >= 0)
              {
               if(p - zones[bestIdx].lastTouchIdx >= 4)
                 {
                  zones[bestIdx].touchCount++;
                  zones[bestIdx].lastTouchIdx = p;
                  if(hasW) zones[bestIdx].rejectionCount++;
                 }
               double nLo = MathMin(zones[bestIdx].low, winBars[p].low - halfPad * 0.6);
               double nHi = MathMax(zones[bestIdx].high, winBars[p].low + halfPad * 0.6);
               if(nHi - nLo <= MathMax(prof.pipUnit * 14.0, atr * 1.15))
                 {
                  zones[bestIdx].low = nLo; zones[bestIdx].high = nHi;
                  zones[bestIdx].center = (nLo + nHi) * 0.5;
                 }
              }
            else if(zCount < 48)
              {
               zSeq++;
               ArrayResize(zones, zCount + 1);
               zones[zCount].id = zSeq; zones[zCount].alive = true;
               zones[zCount].isSupport = true; zones[zCount].isFlipped = false;
               zones[zCount].low = winBars[p].low - halfPad;
               zones[zCount].high = winBars[p].low + halfPad;
               zones[zCount].center = winBars[p].low;
               zones[zCount].touchCount = 1;
               zones[zCount].rejectionCount = hasW ? 1 : 0;
               zones[zCount].createdIdx = p; zones[zCount].lastTouchIdx = p;
               zones[zCount].lastSignalIdx = -999; zones[zCount].breakCloseCount = 0;
               zCount++;
              }
           }
        }

      double breakBuf = atr * 0.42;
      double touchMargin = atr * 0.22;
      for(int z = 0; z < zCount; z++)
        {
         if(!zones[z].alive) continue;
         if(i - zones[z].lastTouchIdx > 420) { zones[z].alive = false; continue; }

         if(zones[z].isSupport)
           {
            if(winBars[i].close < zones[z].low - breakBuf)
              {
               zones[z].breakCloseCount++;
               if(zones[z].breakCloseCount >= 2)
                 {
                  if(!zones[z].isFlipped && zones[z].touchCount >= 2)
                    {
                     zones[z].isSupport = false; zones[z].isFlipped = true;
                     zones[z].breakCloseCount = 0; zones[z].lastTouchIdx = i;
                     zones[z].lastSignalIdx = -999;
                    }
                  else zones[z].alive = false;
                 }
              }
            else
              {
               zones[z].breakCloseCount = 0;
               if(winBars[i].low <= zones[z].high + touchMargin &&
                  winBars[i].low >= zones[z].low - touchMargin * 1.6 &&
                  winBars[i].close >= zones[z].low - atr * 0.15 &&
                  i - zones[z].lastTouchIdx >= 4)
                 {
                  zones[z].touchCount++;
                  zones[z].lastTouchIdx = i;
                  double sp = MathMax(1e-6, winBars[i].high - winBars[i].low);
                  if((MathMin(winBars[i].open, winBars[i].close) - winBars[i].low) / sp >= 0.30)
                     zones[z].rejectionCount++;
                 }
              }
           }
         else
           {
            if(winBars[i].close > zones[z].high + breakBuf)
              {
               zones[z].breakCloseCount++;
               if(zones[z].breakCloseCount >= 2)
                 {
                  if(!zones[z].isFlipped && zones[z].touchCount >= 2)
                    {
                     zones[z].isSupport = true; zones[z].isFlipped = true;
                     zones[z].breakCloseCount = 0; zones[z].lastTouchIdx = i;
                     zones[z].lastSignalIdx = -999;
                    }
                  else zones[z].alive = false;
                 }
              }
            else
              {
               zones[z].breakCloseCount = 0;
               if(winBars[i].high >= zones[z].low - touchMargin &&
                  winBars[i].high <= zones[z].high + touchMargin * 1.6 &&
                  winBars[i].close <= zones[z].high + atr * 0.15 &&
                  i - zones[z].lastTouchIdx >= 4)
                 {
                  zones[z].touchCount++;
                  zones[z].lastTouchIdx = i;
                  double sp = MathMax(1e-6, winBars[i].high - winBars[i].low);
                  if((winBars[i].high - MathMax(winBars[i].open, winBars[i].close)) / sp >= 0.30)
                     zones[z].rejectionCount++;
                 }
              }
           }
        }
     }

   // Evaluate setups on final closed bar `cur = n - 1`
   int cur = n - 1;
   double atr = atrSeries[cur];
   double touchMargin = atr * 0.22;
   double span = MathMax(1e-6, winBars[cur].high - winBars[cur].low);
   if(span < atr * 0.45) return;

   double bodyHi = MathMax(winBars[cur].open, winBars[cur].close);
   double bodyLo = MathMin(winBars[cur].open, winBars[cur].close);
   double lowerWickRatio = (bodyLo - winBars[cur].low) / span;
   double upperWickRatio = (winBars[cur].high - bodyHi) / span;
   bool isBullBar = (winBars[cur].close > winBars[cur].open);
   bool isBearBar = (winBars[cur].close < winBars[cur].open);
   bool isBullEngulf = (isBullBar && winBars[cur - 1].close < winBars[cur - 1].open &&
                        winBars[cur].close >= winBars[cur - 1].open);
   bool isBearEngulf = (isBearBar && winBars[cur - 1].close > winBars[cur - 1].open &&
                        winBars[cur].close <= winBars[cur - 1].open);

   int minTouches = MathMax(2, MathMin(5, InpSnrMinTouches));
   int bestZoneIdx = -1;
   int bestSetupType = 0; // 1 = BOUNCE, 2 = FLIP, 3 = SFP
   int bestScore = -1;

   for(int z = 0; z < zCount; z++)
     {
      if(!zones[z].alive) continue;
      if(zones[z].touchCount < minTouches) continue;
      if(cur - zones[z].createdIdx < 6) continue;

      if(zones[z].isSupport)
        {
         if(barTime < g_snrCooldownBuyUntil) continue;
         bool sweptBelow = (winBars[cur].low < zones[z].low - prof.pipUnit * 2.0 &&
                            winBars[cur].close > zones[z].high - atr * 0.10);
         bool touchedZ   = (winBars[cur].low <= zones[z].high + touchMargin &&
                            winBars[cur].low >= zones[z].low - atr * 0.35 &&
                            winBars[cur].close > zones[z].center);
         int st = 0;
         if(sweptBelow && lowerWickRatio >= 0.38 && isBullBar && InpSnrShowSfp) st = 3;
         else if(zones[z].isFlipped && touchedZ && (lowerWickRatio >= 0.32 || isBullEngulf) &&
                 winBars[cur].close >= zones[z].high && InpSnrShowFlip) st = 2;
         else if(!zones[z].isFlipped && touchedZ &&
                 ((lowerWickRatio >= 0.36 && isBullBar) || (isBullEngulf && winBars[cur].close > zones[z].high)) &&
                 InpSnrShowBounce) st = 1;

         if(st > 0)
           {
            int sc = zones[z].touchCount * 10 + zones[z].rejectionCount * 4 + (st == 3 ? 12 : (st == 2 ? 8 : 5));
            if(sc > bestScore) { bestScore = sc; bestZoneIdx = z; bestSetupType = st; }
           }
        }
      else
        {
         if(barTime < g_snrCooldownSellUntil) continue;
         bool sweptAbove = (winBars[cur].high > zones[z].high + prof.pipUnit * 2.0 &&
                            winBars[cur].close < zones[z].low + atr * 0.10);
         bool touchedZ   = (winBars[cur].high >= zones[z].low - touchMargin &&
                            winBars[cur].high <= zones[z].high + atr * 0.35 &&
                            winBars[cur].close < zones[z].center);
         int st = 0;
         if(sweptAbove && upperWickRatio >= 0.38 && isBearBar && InpSnrShowSfp) st = 3;
         else if(zones[z].isFlipped && touchedZ && (upperWickRatio >= 0.32 || isBearEngulf) &&
                 winBars[cur].close <= zones[z].low && InpSnrShowFlip) st = 2;
         else if(!zones[z].isFlipped && touchedZ &&
                 ((upperWickRatio >= 0.36 && isBearBar) || (isBearEngulf && winBars[cur].close < zones[z].low)) &&
                 InpSnrShowBounce) st = 1;

         if(st > 0)
           {
            int sc = zones[z].touchCount * 10 + zones[z].rejectionCount * 4 + (st == 3 ? 12 : (st == 2 ? 8 : 5));
            if(sc > bestScore) { bestScore = sc; bestZoneIdx = z; bestSetupType = st; }
           }
        }
     }

   if(bestZoneIdx < 0) return;

   TVSnrZone bz = zones[bestZoneIdx];
   bool isBuy = bz.isSupport;
   double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
   double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
   double entry = NormPrice(isBuy ? ask : bid);

   double slBuf = MathMax(prof.pipUnit * 5.0, atr * 0.28);
   double rawSl = isBuy
                  ? MathMin(bz.low, winBars[cur].low) - slBuf
                  : MathMax(bz.high, winBars[cur].high) + slBuf;
   double rawRisk = MathAbs(entry - rawSl);
   double rawSlPips = rawRisk / prof.pipUnit;

   double minSlPipsBase, canonMax, reqMaxSlPips;
   ResolveSlLimits(prof, InpSnrMaxSlSlider, minSlPipsBase, canonMax, reqMaxSlPips);
   double snrMinSlPips = MathMax(12.0, MathMin(minSlPipsBase, reqMaxSlPips * 0.45));

   if(rawSlPips > reqMaxSlPips) return;
   double clampedRisk = (rawSlPips < snrMinSlPips) ? (snrMinSlPips * prof.pipUnit) : rawRisk;

   double finalSl = NormPrice(isBuy ? (entry - clampedRisk) : (entry + clampedRisk));
   double tp1     = isBuy ? (entry + clampedRisk * 1.0) : (entry - clampedRisk * 1.0);
   double tp2Dist = clampedRisk * 2.0;

   if(InpSnrOppositeZoneTp)
     {
      double nearestOpp = DBL_MAX;
      for(int z = 0; z < zCount; z++)
        {
         if(!zones[z].alive || zones[z].isSupport == bz.isSupport || zones[z].touchCount < 2) continue;
         double d = isBuy ? (zones[z].low - entry) : (entry - zones[z].high);
         if(d >= clampedRisk * 1.5 && d < nearestOpp) nearestOpp = d;
        }
      if(nearestOpp < tp2Dist) tp2Dist = nearestOpp;
     }

   double tp2     = isBuy ? (entry + tp2Dist) : (entry - tp2Dist);
   double tpMax   = isBuy ? (entry + clampedRisk * 3.0) : (entry - clampedRisk * 3.0);
   double finalTp = PickTargetPrice(tp1, tp2, tpMax, InpSnrTargetMode);

   double lot = CalculateTradeLot(clampedRisk);
   string setupLabel = (bestSetupType == 3) ? "SFP" : (bestSetupType == 2 ? "FLIP" : "BOUNCE");
   string comment = "TV_SNR_" + setupLabel;

   g_trade.SetExpertMagicNumber(InpMagicSNR);
   g_trade.SetTypeFillingBySymbol(_Symbol);

   DrawVisualZone("TV_SNR_Z", barTime, bz.low, bz.high, isBuy ? clrMediumSeaGreen : clrSilver);

   if(isBuy) g_trade.Buy(lot, _Symbol, ask, finalSl, finalTp, comment);
   else      g_trade.Sell(lot, _Symbol, bid, finalSl, finalTp, comment);
  }

//+------------------------------------------------------------------+
//| Expert initialization function                                   |
//+------------------------------------------------------------------+
int OnInit()
  {
   g_trade.SetDeviationInPoints(30);
   g_trade.SetTypeFillingBySymbol(_Symbol);
   g_lastM5ClosedBarTime = 0;
   ArrayResize(g_pendingMeta, 0);
   Print("TradeVault SMC + SNR EA initialized on ", _Symbol,
         " | Engine=", EnumToString(InpEngineMode),
         " | SMC TP=", EnumToString(InpSmcTargetMode),
         " | SNR TP=", EnumToString(InpSnrTargetMode),
         " | LotMode=", EnumToString(InpLotMode));
   return(INIT_SUCCEEDED);
  }

//+------------------------------------------------------------------+
//| Expert deinitialization function                                 |
//+------------------------------------------------------------------+
void OnDeinit(const int reason)
  {
   if(InpDrawVisualZones)
     {
      ObjectsDeleteAll(0, "TV_SMC_Z_");
      ObjectsDeleteAll(0, "TV_SNR_Z_");
     }
  }

//+------------------------------------------------------------------+
//| Expert tick function                                             |
//+------------------------------------------------------------------+
void OnTick()
  {
   datetime curM5Time = iTime(_Symbol, PERIOD_M5, 0);
   if(curM5Time == 0) return;

   // Every tick: Auto-BE (+1.5R) & A+ Limit invalidation/expiry guard
   ManageOpenPositionsAndPending(curM5Time);

   // Evaluate entry signals strictly once per newly closed M5 candle (zero repaint)
   if(curM5Time == g_lastM5ClosedBarTime) return;
   g_lastM5ClosedBarTime = curM5Time;

   // Optional Max Spread Gate
   if(InpMaxSpreadPoints > 0)
     {
      long curSpread = SymbolInfoInteger(_Symbol, SYMBOL_SPREAD);
      if(curSpread > InpMaxSpreadPoints) return;
     }

   SyncCooldownsFromClosedDeals(curM5Time);

   MqlRates m5Bars[], m15Bars[];
   ArraySetAsSeries(m5Bars, false);
   ArraySetAsSeries(m15Bars, false);

   int m5Count  = CopyRates(_Symbol, PERIOD_M5, 0, 520, m5Bars);
   int m15Count = CopyRates(_Symbol, PERIOD_M15, 0, 200, m15Bars);
   if(m5Count < 220 || m15Count < 40) return;

   TVPairProfile prof = BuildPairProfile(m5Bars[m5Count - 2].close);

   bool runSmc = (InpEngineMode == TV_MODE_BOTH || InpEngineMode == TV_MODE_SMC_ONLY);
   bool runSnr = (InpEngineMode == TV_MODE_BOTH || InpEngineMode == TV_MODE_SNR_ONLY);

   if(InpEngineMode == TV_MODE_AUTO_REGIME)
     {
      double regAdx = 20.0, regEr = 0.35;
      int reg = ClassifyRegimeSlice(m15Bars, m15Count - 2, regAdx, regEr);
      if(reg == -1) runSnr = true; // Ranging -> SNR
      else          runSmc = true; // Trending / Transition -> SMC
     }

   if(runSmc) RunSmcEngineStep(m5Bars, m5Count, m15Bars, m15Count, prof);
   if(runSnr) RunSnrEngineStep(m5Bars, m5Count, m15Bars, m15Count, prof);
  }
//+------------------------------------------------------------------+
