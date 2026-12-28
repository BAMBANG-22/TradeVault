//+------------------------------------------------------------------+
//|                                    TradeVault_SMC_SNR_EA_v3.mq5  |
//|          TradeVault Vela SMC + SNR/SND Engine EA (v3 Clean)      |
//|  Ringkas & sinkron default dengan app (Σ Total, Fixed Lot 0.10,  |
//|  SMC A+/B/HR TP Max 75p, SNR Semua Regime 4x+ TP Max 70p).       |
//|  Fixes dari v2:                                                  |
//|  - Hapus deadlock permanen g_ddHalted -> pause berjangka waktu   |
//|  - Fixed Lot tidak pernah dipotong diam-diam saat DD             |
//|  - SMC & SNR berjalan independen bersamaan (mode Σ Total)        |
//|  - Proteksi tambahan default OFF (0) agar murni setara App       |
//|  - Input disederhanakan mengikuti panel pengaturan App           |
//+------------------------------------------------------------------+
#property copyright "TradeVault"
#property version   "3.00"
#property description "TradeVault SMC & SNR/SND Engine v3 (App-Parity Defaults + Simple Inputs + No Deadlock)"

#include <Trade\Trade.mqh>

//--- Enums matching TradeVault App Settings
enum ENUM_TV_ENGINE_MODE
  {
   TV_MODE_BOTH        = 0, // SMC + SNR Bersamaan (Mode Total)
   TV_MODE_SMC_ONLY    = 1, // SMC Saja (M15 Structure + M5 OB/FVG)
   TV_MODE_SNR_ONLY    = 2, // SNR/SND Saja (Bounce / Flip / SFP)
   TV_MODE_AUTO_REGIME = 3  // Auto Regime (ADX/ER/Overlap: Trend->SMC, Sideways->SNR)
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
   TV_SESS_ROLLOVER  = 1, // Skip Rollover Only (21-22 UTC, parity app)
   TV_SESS_SKIP_ASIA = 2  // Skip Rollover + Sesi Asia (21-22 & 00-06 UTC, parity app)
  };

enum ENUM_TV_SNR_REGIME
  {
   TV_REGIME_ALL      = 0, // Semua Regime (Trending + Sideways, default App)
   TV_REGIME_SIDEWAYS = 1  // Sideways / Transition Saja
  };

enum ENUM_TV_DST_MODE
  {
   TV_DST_AUTO_US_NYCLOSE = 0, // Auto DST NY-Close (GMT+2 Winter / GMT+3 Summer, US)
   TV_DST_AUTO_EU         = 1, // Auto DST Eropa (GMT+2 Winter / GMT+3 Summer, EU)
   TV_DST_MANUAL_FIXED    = 2  // Manual Fixed Offset (InpBrokerGmtOffsetHr)
  };

enum ENUM_TV_STRUCT_EVENT
  {
   TV_EV_NONE       = 0,
   TV_EV_BOS_BULL   = 1,
   TV_EV_BOS_BEAR   = 2,
   TV_EV_MSS_BULL   = 3,
   TV_EV_MSS_BEAR   = 4,
   TV_EV_CHOCH_BULL = 5,
   TV_EV_CHOCH_BEAR = 6
  };

//--- Input Group 1: Mode & Lot (Mirip Bar Atas App)
input group "=== 1. MODE & LOT ==="
input ENUM_TV_ENGINE_MODE InpEngineMode            = TV_MODE_BOTH;  // Mode (Total / SMC / SNR / Auto)
input bool                InpAllowSmcSnrTogether   = true;          // Izinkan SMC & SNR Aktif Bersamaan (Σ Total)
input ENUM_TV_LOT_MODE    InpLotMode               = TV_LOT_FIXED;  // Mode Lot (Tetap / Risiko %)
input double              InpFixedLot              = 0.10;          // Lot Tetap (sesuai App Lot Custom)
input double              InpRiskPercent           = 1.0;           // Risiko % per Trade (jika mode Risiko %)

//--- Input Group 2: SMC (M15 -> M5)
input group "=== 2. SMC (M15 -> M5) ==="
input bool                InpShowTierAPlus         = true;          // Setup A+ (OB M15 + MSS)
input bool                InpShowTierB             = true;          // Setup B (OB/FVG M15)
input bool                InpShowTierHighRisk      = true;          // Setup High Risk (M5 Internal)
input ENUM_TV_TARGET_MODE InpSmcTargetMode         = TV_TP_MAX;     // Target TP SMC (TP1 / TP2 / TP Max)
input double              InpSmcMaxSlSlider        = 75.0;          // Maks SL SMC (pips, 40..90)
input bool                InpSmcAutoBE             = true;          // Auto-BE SMC (+1.5R -> Entry)
input bool                InpSmcFilterDeadSess     = true;          // Filter Rollover & Asia Choppy
input bool                InpAPlusUseLimit         = true;          // Tier A+ Pakai Pending Limit Midpoint
input bool                InpAPlusStrictLimit      = true;          // Skip A+ jika Harga Lewat Limit

//--- Input Group 3: SNR / SND
input group "=== 3. SNR / SND ==="
input ENUM_TV_TARGET_MODE InpSnrTargetMode         = TV_TP_MAX;     // Target TP SNR (TP1 / TP2 / TP Max)
input int                 InpSnrMinTouches         = 4;             // Minimal Sentuhan Zona (2..5)
input ENUM_TV_SNR_REGIME  InpSnrRegimeFilter       = TV_REGIME_ALL; // Filter Regime Market SNR
input ENUM_TV_SNR_SESSION InpSnrSessionFilter      = TV_SESS_ROLLOVER; // Filter Sesi SNR
input double              InpSnrMaxSlSlider        = 70.0;          // Maks SL SNR (pips, 40..90)
input bool                InpSnrAutoBE             = true;          // Auto-BE SNR (+1.5R -> Entry)
input bool                InpSnrOppositeZoneTp     = false;         // Pangkas TP2 ke Zona Lawan (>= 1.5R)
input bool                InpSnrShowBounce         = true;          // Aktifkan Setup BOUNCE
input bool                InpSnrShowFlip           = true;          // Aktifkan Setup FLIP (RBS/SBR)
input bool                InpSnrShowSfp            = true;          // Aktifkan Setup SFP (Liquidity Sweep)

//--- Input Group 3B: BE Plus, Spread-Aware TP & Profit Lock
input group "=== 3B. BE PLUS, SPREAD TP & PROFIT LOCK ==="
input double              InpBeOffsetPips          = 4.0;           // BE Plus Offset (pips, 0 = tepat Entry)
input bool                InpBeAutoSpreadBuffer    = true;          // Auto Buffer BE >= Spread Live + 1.5p
input bool                InpSellTpSpreadBuffer    = true;          // Geser TP SELL Lebih Dekat (Cover Spread Ask)
input double              InpSellTpBufferPips      = 0.0;           // Buffer TP SELL (pips, 0 = Auto Spread Live)
input bool                InpEnableProfitLock2     = true;          // Profit Lock Tahap 2 (Kunci Profit Saat Jauh)
input double              InpLock2TriggerR         = 2.2;           // Trigger Profit Lock 2 (R)
input double              InpLock2SlR              = 1.5;           // Posisi SL Profit Lock 2 (+R)

//--- Input Group 4: Proteksi Opsional (Default 0 / Off = Murni App)
input group "=== 4. PROTEKSI OPSIONAL (0 = OFF) ==="
input int                 InpMaxSpreadPoints       = 0;             // Max Spread Points (0 = Off)
input double              InpMaxDailyLossPct       = 0.0;           // Stop Harian jika Loss >= % (0 = Off)
input double              InpDdReduceRiskAtPct     = 0.0;           // Potong Lot Risk% 50% jika DD >= % (0 = Off)
input double              InpMaxEquityDdPausePct   = 0.0;           // Pause jika Equity DD >= % (0 = Off)
input int                 InpMaxEquityDdPauseHours = 24;            // Durasi Pause DD (Jam, tidak mati permanen)
input int                 InpMaxConsecLossesPause  = 0;             // Pause setelah N Loss Beruntun (0 = Off)
input int                 InpConsecPauseHours      = 12;            // Durasi Pause Loss Beruntun (Jam)
input int                 InpBlockFridayAfterUtc   = 24;            // Blokir Jumat >= Jam UTC (24 = Off)

//--- Input Group 5: Broker & Visual
input group "=== 5. BROKER & VISUAL ==="
input ENUM_TV_DST_MODE    InpDstMode               = TV_DST_AUTO_US_NYCLOSE; // Konversi Waktu Broker->UTC (Auto DST)
input int                 InpBrokerGmtOffsetHr     = 2;             // Offset Manual (hanya jika DST = MANUAL)
input ulong               InpMagicSMC              = 202621;        // Magic Number SMC v3
input ulong               InpMagicSNR              = 202622;        // Magic Number SNR v3
input bool                InpDrawVisualZones       = false;         // Gambar Zona Visual (Chart Tester)

//--- Fixed App-Parity Constants (disembunyikan dari dialog Input agar rapi)
const bool   InpIncludeSpreadInRisk  = true;
const int    InpSmcLimitExpiryBars   = 8;
const double InpSmcBeTriggerR        = 1.5;
const double InpSnrBeTriggerR        = 1.5;
const int    InpM15SwingLen          = 5;
const double InpM15DispMult          = 1.5;
const int    InpSnrZoneCooldownBars  = 8;
const bool   InpEnablePartialClose   = false;
const double InpPartialCloseAtR      = 1.0;
const double InpPartialCloseRatio    = 0.5;
const int    InpMaxVisualZones       = 40;
const bool   InpVerboseLogs          = false;

//--- Internal Structs
struct TVPairProfile
  {
   bool   is24x7;
   double pipUnit;
   double minSlPips;
   double baseCanonicalMaxSlPips;
   double defaultMaxSlPips;
   double minHealthyAtr;
   double minObHeight;
   double minEnergyHeight;
   double minSafeAtr;
   double bufferMinPips;
   double bufferMaxPips;
   double obEdgePadPips;
   int    decimals;
  };

struct TVObZone
  {
   bool     valid;
   bool     isBull;
   double   obLow;
   double   obHigh;
   bool     hasFvgAfter;
   bool     notSweptByImpulsive;
   bool     isUnmitigated;
   bool     isHealthy;
   double   rank;
   datetime candleTime;
  };

struct TVFvgZone
  {
   bool     valid;
   bool     isBull;
   double   fvgLow;
   double   fvgHigh;
   double   rank;
   datetime candleTime;
  };

struct TVM15Context
  {
   int                  bias;               // 1 = BULLISH, -1 = BEARISH, 0 = FLAT
   int                  pineBias;           // Raw buildSmcMarketStructure trend
   bool                 isRanging;
   ENUM_TV_STRUCT_EVENT structureSignal;
   bool                 isChochUnconfirmed; // True ONLY for CHOCH_BULL/CHOCH_BEAR (NOT MSS!)
   double               adx14;
   double               efficiencyRatio;
   double               swingHigh;
   double               swingLow;
   double               atr;
   double               ema20;
   double               ema50;
   TVObZone             primaryObBuy;
   TVObZone             primaryObSell;
   TVObZone             multiObBuy[4];
   int                  multiObBuyCount;
   TVObZone             multiObSell[4];
   int                  multiObSellCount;
   TVFvgZone            fvgBuy[3];
   int                  fvgBuyCount;
   TVFvgZone            fvgSell[3];
   int                  fvgSellCount;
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
   long   createdSeq;
   long   lastTouchSeq;
   long   lastSignalSeq;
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

struct TVPartialDone
  {
   ulong posId;
  };

struct TVEnergyCand
  {
   int    obIdx;
   int    breakIdx;
   double obLow;
   double obHigh;
  };

//--- Globals
CTrade        g_trade;
datetime      g_lastM5ClosedBarTime = 0;
datetime      g_smcCooldownBuyUntil = 0;
datetime      g_smcCooldownSellUntil= 0;
datetime      g_snrCooldownBuyUntil = 0;
datetime      g_snrCooldownSellUntil= 0;
datetime      g_consecPauseUntil    = 0;
datetime      g_lastDealHistoryTime = 0;
ulong         g_seenDeals[];

// Persistent Causal SNR Zone Pool (fixes v1 450-bar rebuild + missing lastSignalIdx cooldown!)
TVSnrZone     g_snrZones[];
int           g_snrZoneSeq          = 0;
long          g_snrBarSeq           = 0;
datetime      g_snrLastBarTime      = 0;
double        g_snrWilderAtr        = 0.0;
int           g_snrAtrCount         = 0;
double        g_snrAtrInitSum       = 0.0;
MqlRates      g_snrHistBuf[];       // Rolling tail of last 32 closed M5 bars for causal pivot confirmation
int           g_snrHistCount        = 0;

// Risk / Drawdown State
double        g_peakEquity          = 0.0;
int           g_dayKeyUtc           = -1;
double        g_dayStartEquity      = 0.0;
double        g_dayRealizedPnl      = 0.0;
int           g_consecLosses        = 0;
datetime      g_ddPauseUntil        = 0;
long          g_statMaxSpreadSeen   = 0;
double        g_statMaxSpreadUsd    = 0.0;

// Pending & Partial Close Trackers
TVPendingMeta g_pendingMeta[];
TVPartialDone g_partialDone[];
string        g_visualNames[];

// Diagnostic Stats
int           g_statSmcAPlus        = 0;
int           g_statSmcB            = 0;
int           g_statSmcHr           = 0;
int           g_statSmcLimitSkipped = 0;
int           g_statSnrBounce       = 0;
int           g_statSnrFlip         = 0;
int           g_statSnrSfp          = 0;
int           g_statBlockedDd       = 0;
int           g_statBlockedSpread   = 0;
int           g_statBlockedDaily    = 0;
int           g_statBlockedConsec   = 0;
int           g_statOrderErrors     = 0;
int           g_statLastDstOffset   = 2;
double        g_statMaxObservedDdPct= 0.0;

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
//| Helper: UTC Offset with Auto DST (US NY-Close / EU / Manual)     |
//+------------------------------------------------------------------+
int DaysInMonth(const int year, const int month)
  {
   if(month == 2)
     {
      bool leap = ((year % 4 == 0 && year % 100 != 0) || (year % 400 == 0));
      return leap ? 29 : 28;
     }
   if(month == 4 || month == 6 || month == 9 || month == 11) return 30;
   return 31;
  }

int DayOfWeek(const int year, const int month, const int day)
  {
   MqlDateTime dt;
   dt.year = year; dt.mon = month; dt.day = day;
   dt.hour = 12; dt.min = 0; dt.sec = 0;
   datetime t = StructToTime(dt);
   MqlDateTime out;
   TimeToStruct(t, out);
   return out.day_of_week; // 0 = Sunday
  }

int NthSundayOfMonth(const int year, const int month, const int nth)
  {
   int dow1 = DayOfWeek(year, month, 1);
   int firstSun = (dow1 == 0) ? 1 : (8 - dow1);
   return firstSun + (nth - 1) * 7;
  }

int LastSundayOfMonth(const int year, const int month)
  {
   int lastDay = DaysInMonth(year, month);
   int dowLast = DayOfWeek(year, month, lastDay);
   return lastDay - dowLast;
  }

int GetBrokerGmtOffsetHours(const datetime serverTime)
  {
   if(InpDstMode == TV_DST_MANUAL_FIXED)
      return InpBrokerGmtOffsetHr;

   MqlDateTime dt;
   TimeToStruct(serverTime, dt);
   int y = dt.year, m = dt.mon, d = dt.day;

   bool isSummer = false;
   if(InpDstMode == TV_DST_AUTO_US_NYCLOSE)
     {
      // Standard NY-Close FX/Gold broker: GMT+3 from 2nd Sun Mar -> 1st Sun Nov
      int startDay = NthSundayOfMonth(y, 3, 2);
      int endDay   = NthSundayOfMonth(y, 11, 1);
      if(m > 3 && m < 11) isSummer = true;
      else if(m == 3 && (d > startDay || (d == startDay && dt.hour >= 9))) isSummer = true;
      else if(m == 11 && (d < endDay || (d == endDay && dt.hour < 9))) isSummer = true;
     }
   else
     {
      // EU DST: GMT+3 from last Sun Mar -> last Sun Oct
      int startDay = LastSundayOfMonth(y, 3);
      int endDay   = LastSundayOfMonth(y, 10);
      if(m > 3 && m < 10) isSummer = true;
      else if(m == 3 && (d > startDay || (d == startDay && dt.hour >= 3))) isSummer = true;
      else if(m == 10 && (d < endDay || (d == endDay && dt.hour < 4))) isSummer = true;
     }
   int off = isSummer ? 3 : 2;
   g_statLastDstOffset = off;
   return off;
  }

datetime ServerToUtc(const datetime serverTime)
  {
   return serverTime - (GetBrokerGmtOffsetHours(serverTime) * 3600);
  }

int GetUtcDayKey(const datetime serverTime)
  {
   MqlDateTime dt;
   TimeToStruct(ServerToUtc(serverTime), dt);
   return dt.year * 10000 + dt.mon * 100 + dt.day;
  }

bool IsBlockedBySmcSession(const datetime barTime, const TVPairProfile &prof)
  {
   if(prof.is24x7 || !InpSmcFilterDeadSess) return false;
   MqlDateTime dt;
   TimeToStruct(ServerToUtc(barTime), dt);
   int h = dt.hour;
   // Matches velaSmcSnrIndicator.ts:2635 & 3678 (rollover 21-23,00 + Asia 00-06 UTC)
   if(h >= 21 || h == 0) return true;
   if(h >= 0 && h <= 6) return true;
   return false;
  }

bool IsBlockedBySnrSession(const datetime barTime, const TVPairProfile &prof)
  {
   if(prof.is24x7 || InpSnrSessionFilter == TV_SESS_OFF) return false;
   MqlDateTime dt;
   TimeToStruct(ServerToUtc(barTime), dt);
   int h = dt.hour;
   // FIXED to match velaSnrSndIndicator.ts:674-677 (rollover = ONLY 21 & 22 UTC; SKIP_ASIA = 0..6 UTC)
   if(h == 21 || h == 22) return true;
   if(InpSnrSessionFilter == TV_SESS_SKIP_ASIA && h >= 0 && h <= 6) return true;
   return false;
  }

bool IsBlockedFridayLate(const datetime barTime, const TVPairProfile &prof)
  {
   if(prof.is24x7 || InpBlockFridayAfterUtc <= 0 || InpBlockFridayAfterUtc >= 24) return false;
   MqlDateTime dt;
   TimeToStruct(ServerToUtc(barTime), dt);
   return (dt.day_of_week == 5 && dt.hour >= InpBlockFridayAfterUtc);
  }

//+------------------------------------------------------------------+
//| Helper: Pair Scalping Profile (exact parity with TradeVault)     |
//+------------------------------------------------------------------+
TVPairProfile BuildPairProfile(const double samplePrice)
  {
   TVPairProfile p;
   int digits = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);
   double ref = (samplePrice > 0.0) ? samplePrice : SymbolInfoDouble(_Symbol, SYMBOL_BID);
   p.decimals = digits;
   p.minObHeight = MathMax(_Point * 2.0, ref * 0.00008);
   p.minEnergyHeight = MathMax(_Point * 2.0, ref * 0.00005);
   p.minSafeAtr = MathMax(_Point * 5.0, ref * 0.0002);

   if(SymbolHas("XAU") || SymbolHas("GOLD"))
     {
      p.is24x7 = false;
      p.pipUnit = 0.10;
      p.minSlPips = 38.0;
      p.baseCanonicalMaxSlPips = 58.0;
      p.defaultMaxSlPips = 70.0;
      p.minHealthyAtr = 0.90;
      p.minObHeight = 0.10;
      p.minEnergyHeight = 0.05;
      p.minSafeAtr = 0.20;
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
      p.minObHeight = 0.01;
      p.minEnergyHeight = 0.005;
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
      p.minObHeight = 0.005;
      p.minEnergyHeight = 0.003;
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
      p.minObHeight = 5.0;
      p.minEnergyHeight = 2.0;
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
      p.minObHeight = 0.5;
      p.minEnergyHeight = 0.25;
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
      p.minObHeight = 0.05;
      p.minEnergyHeight = 0.02;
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
      p.minObHeight = 0.00005;
      p.minEnergyHeight = 0.00003;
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
//| Helper: Price, Volume & Drawdown-Aware Lot Sizing                |
//+------------------------------------------------------------------+
double NormPrice(const double price)
  {
   return NormalizeDouble(price, (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS));
  }

double NormalizeVolume(const double rawLot)
  {
   double minVol  = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MIN);
   double maxVol  = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MAX);
   double stepVol = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_STEP);
   if(stepVol <= 0.0) stepVol = 0.01;
   if(minVol <= 0.0) minVol = 0.01;
   double stepped = MathFloor((rawLot + 1e-9) / stepVol) * stepVol;
   if(stepped < minVol) stepped = minVol;
   if(maxVol > 0.0 && stepped > maxVol) stepped = maxVol;
   int volDigits = (stepVol < 0.01) ? 3 : ((stepVol < 0.1) ? 2 : ((stepVol < 1.0) ? 1 : 0));
   return NormalizeDouble(stepped, volDigits);
  }

double CalculateTradeLot(const double slDistancePrice, const bool isBuy, const double entryPrice)
  {
   double rawLot = InpFixedLot;

   double eq = AccountInfoDouble(ACCOUNT_EQUITY);
   double ddPct = (g_peakEquity > 0.0) ? ((g_peakEquity - eq) / g_peakEquity * 100.0) : 0.0;
   double riskScale = (InpDdReduceRiskAtPct > 0.0 && ddPct >= InpDdReduceRiskAtPct) ? 0.5 : 1.0;

   if(InpLotMode == TV_LOT_AUTO_RISK)
     {
      double balance  = MathMin(AccountInfoDouble(ACCOUNT_BALANCE), eq);
      double riskPct  = MathMax(0.1, MathMin(25.0, InpRiskPercent)) * riskScale;
      double riskUsd  = balance * (riskPct / 100.0);
      double tickSize = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_SIZE);
      double tickVal  = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_VALUE);

      double effDist = slDistancePrice;
      if(InpIncludeSpreadInRisk)
        {
         double spreadPrice = SymbolInfoDouble(_Symbol, SYMBOL_ASK) - SymbolInfoDouble(_Symbol, SYMBOL_BID);
         if(spreadPrice > 0.0) effDist += spreadPrice;
        }

      if(tickSize > 0.0 && tickVal > 0.0 && effDist > 0.0)
        {
         double riskPerStdLot = (effDist / tickSize) * tickVal;
         if(riskPerStdLot > 0.0) rawLot = riskUsd / riskPerStdLot;
        }
     }
   else
     {
      rawLot = InpFixedLot; // v3 FIX: Fixed Lot never silently reduced during DD
     }

   double lot = NormalizeVolume(rawLot);

   // Free-margin safety check (keep at least 20% free margin buffer)
   double freeMargin = AccountInfoDouble(ACCOUNT_MARGIN_FREE);
   double marginReq = 0.0;
   ENUM_ORDER_TYPE ordType = isBuy ? ORDER_TYPE_BUY : ORDER_TYPE_SELL;
   if(OrderCalcMargin(ordType, _Symbol, lot, entryPrice, marginReq) && freeMargin > 0.0)
     {
      if(marginReq > freeMargin * 0.80 && marginReq > 0.0)
        {
         double ratio = (freeMargin * 0.80) / marginReq;
         lot = NormalizeVolume(lot * ratio);
        }
     }
   return lot;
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

double ComputeRegimeAtr14Slice(const MqlRates &bars[], const int endIdx)
  {
   int start = MathMax(1, endIdx - 28);
   double sum = 0.0;
   int cnt = 0;
   for(int i = start; i <= endIdx; i++)
     {
      double tr = MathMax(bars[i].high - bars[i].low,
                          MathMax(MathAbs(bars[i].high - bars[i - 1].close),
                                  MathAbs(bars[i].low - bars[i - 1].close)));
      sum += tr;
      cnt++;
     }
   double fallback = (endIdx >= 0) ? bars[endIdx].close * 0.0005 : 1.0;
   return (cnt > 0) ? MathMax(fallback * 0.2, sum / cnt) : fallback;
  }

double ComputeWilderAdx14Slice(const MqlRates &bars[], const int startIdx, const int endIdx)
  {
   int len = endIdx - startIdx + 1;
   if(len < 20) return 20.0;

   double minTrFloor = MathMax(1e-8, bars[endIdx].close * 0.00002);
   double trArr[], pdmArr[], mdmArr[];
   ArrayResize(trArr, len);
   ArrayResize(pdmArr, len);
   ArrayResize(mdmArr, len);
   trArr[0] = 0.0; pdmArr[0] = 0.0; mdmArr[0] = 0.0;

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
      double pdi = (smTr > minTrFloor) ? (100.0 * smPdm / smTr) : 0.0;
      double mdi = (smTr > minTrFloor) ? (100.0 * smMdm / smTr) : 0.0;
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
   return MathMax(0.0, MathMin(100.0, adx));
  }

double ComputeEfficiencyRatioSlice(const MqlRates &bars[], const int endIdx, const int period)
  {
   int start = MathMax(0, endIdx - period);
   if(endIdx - start < 4) return 0.35;
   double minPathEps = MathMax(1e-8, bars[endIdx].close * 0.00001);
   double netChange = MathAbs(bars[endIdx].close - bars[start].close);
   double pathSum = 0.0;
   for(int i = start + 1; i <= endIdx; i++)
      pathSum += MathAbs(bars[i].close - bars[i - 1].close);
   if(pathSum <= minPathEps) return 0.0;
   return MathMax(0.0, MathMin(1.0, netChange / pathSum));
  }

// FIXED: Parity with snrRegimeEngine.ts:327-345 (fraction of pairs with overlap/minSpan >= 0.35)
double ComputeCandleOverlapSlice(const MqlRates &bars[], const int endIdx, const int lookback)
  {
   int start = MathMax(1, endIdx - lookback + 1);
   double minTr = MathMax(1e-8, bars[endIdx].close * 0.00005);
   int pairs = 0;
   int overlappingPairs = 0;
   for(int i = start; i <= endIdx; i++)
     {
      double hi = MathMin(bars[i].high, bars[i - 1].high);
      double lo = MathMax(bars[i].low, bars[i - 1].low);
      double overlap = MathMax(0.0, hi - lo);
      double minSpan = MathMax(minTr, MathMin(bars[i - 1].high - bars[i - 1].low,
                                              bars[i].high - bars[i].low));
      if(overlap / minSpan >= 0.35) overlappingPairs++;
      pairs++;
     }
   return (pairs > 0) ? ((double)overlappingPairs / (double)pairs) : 0.5;
  }

// FIXED: Parity with snrRegimeEngine.ts:350-507 (includes rangeToAtr, insideBoxPct & 120-bar ADX)
int ClassifyRegimeSlice(const MqlRates &bars[], const int endIdx,
                        double &outAdx, double &outEr)
  {
   // Returns: 1 = TRENDING, -1 = RANGING, 0 = TRANSITION
   int start = MathMax(0, endIdx - 120);
   outAdx = ComputeWilderAdx14Slice(bars, start, endIdx);
   outEr  = ComputeEfficiencyRatioSlice(bars, endIdx, 16);
   double overlap = ComputeCandleOverlapSlice(bars, endIdx, 14);

   // Midline crossings, rangeToAtr, and insideBoxPct (last 24 bars)
   int boxStart = MathMax(0, endIdx - 23);
   double boxHi = -DBL_MAX, boxLo = DBL_MAX;
   for(int i = boxStart; i <= endIdx; i++)
     {
      if(bars[i].high > boxHi) boxHi = bars[i].high;
      if(bars[i].low < boxLo) boxLo = bars[i].low;
     }
   double minSpan = MathMax(1e-8, bars[endIdx].close * 0.0001);
   double span = MathMax(minSpan, boxHi - boxLo);
   double mid = (boxHi + boxLo) * 0.5;
   double atr = ComputeRegimeAtr14Slice(bars, endIdx);
   double rangeToAtr = span / MathMax(minSpan, atr);

   int crossings = 0;
   int prevSide = (bars[boxStart].close >= mid) ? 1 : -1;
   for(int i = boxStart + 1; i <= endIdx; i++)
     {
      int curSide = (bars[i].close >= mid) ? 1 : -1;
      if(curSide != prevSide) { crossings++; prevSide = curSide; }
     }
   double insideBoxPct = MathMax(0.0, MathMin(100.0, ((bars[endIdx].close - boxLo) / span) * 100.0));

   int adxPts = (outAdx <= 18.0) ? 35 : (outAdx >= 28.0 ? 0 : (int)MathRound(((28.0 - outAdx) / 10.0) * 35.0));
   int erPts  = (outEr <= 0.18) ? 30 : (outEr >= 0.44 ? 0 : (int)MathRound(((0.44 - outEr) / 0.26) * 30.0));
   int ovPts  = (overlap >= 0.72) ? 20 : (overlap <= 0.40 ? 0 : (int)MathRound(((overlap - 0.40) / 0.32) * 20.0));

   int boxPts = 0;
   if(crossings >= 4) boxPts += 9;
   else if(crossings >= 3) boxPts += 6;
   else if(crossings == 2) boxPts += 3;

   if(rangeToAtr <= 6.8) boxPts += 4;
   else if(rangeToAtr <= 8.5) boxPts += 2;

   if(insideBoxPct >= 12.0 && insideBoxPct <= 88.0) boxPts += 2;
   boxPts = MathMin(15, boxPts);

   int rangingScore = MathMax(0, MathMin(100, adxPts + erPts + ovPts + boxPts));
   if(rangingScore >= 60) return -1; // RANGING
   if(rangingScore <= 44) return 1;  // TRENDING
   return 0;                         // TRANSITION
  }

//+------------------------------------------------------------------+
//| OB & FVG Scanners (100% Parity with TradeVault App)              |
//+------------------------------------------------------------------+
bool ZonesOverlap40(const double lo1, const double hi1, const double lo2, const double hi2)
  {
   double minH = MathMin(hi1 - lo1, hi2 - lo2);
   if(minH <= 0.0) return false;
   return (MathMin(hi1, hi2) - MathMax(lo1, lo2)) > (minH * 0.4);
  }

// ADDED: Parity with confluenceEngine.ts:770-983 (`scanDirectionalHealthyOrderBlock`)
void ScanDirectionalHealthyOrderBlock(const MqlRates &bars[], const int endBarIdx, const bool bull,
                                      const double rangeLow, const double rangeHigh, const double atr14,
                                      const TVPairProfile &prof, TVObZone &outOb)
  {
   outOb.valid = false;
   outOb.isBull = bull;
   outOb.isHealthy = false;
   outOb.rank = -1.0;

   int len = endBarIdx + 1;
   if(len < 6) return;

   double safeAtr = MathMax(prof.minSafeAtr, atr14);
   double span = MathMax(prof.minSafeAtr, rangeHigh - rangeLow);
   int startIdx = MathMax(1, len - 150);
   int scanEnd  = len - 3; // Need C[i], C[i+1], C[i+2]

   for(int i = startIdx; i <= scanEnd; i++)
     {
      double impRange  = MathMax(1e-8, bars[i + 1].high - bars[i + 1].low);
      double impBody   = MathAbs(bars[i + 1].close - bars[i + 1].open);
      double bodyRatio = impBody / impRange;

      if(bull)
        {
         if(!(bars[i + 1].close > bars[i + 1].open && bars[i + 1].close > bars[i].high)) continue;
         bool notSwept = (bars[i + 1].low >= bars[i].low);
         bool hasFvg   = (bars[i + 2].low > bars[i].high);
         bool isDisp   = (impBody >= safeAtr * 0.40 || bodyRatio >= 0.55);

         bool isUnmitigated = true;
         for(int k = i + 3; k < endBarIdx; k++)
           {
            if(bars[k].low < bars[i].low) { isUnmitigated = false; break; }
           }

         double obLow  = bars[i].low;
         double obHigh = MathMax(MathMax(bars[i].open, bars[i].close),
                                 bars[i].low + MathMin(bars[i].high - bars[i].low, safeAtr * 0.85));
         bool inDisc   = (obLow <= rangeLow + span * 0.62);
         bool healthy  = (hasFvg && notSwept && isDisp && isUnmitigated);

         double rank = (healthy ? 100.0 : 0.0) + (hasFvg ? 35.0 : 0.0) +
                       (notSwept ? 30.0 : 0.0) + (isUnmitigated ? 20.0 : 0.0) +
                       (isDisp ? 10.0 : 0.0) + (inDisc ? 16.0 : 0.0) +
                       (double)(i - startIdx) * 0.05;

         if(!outOb.valid || rank >= outOb.rank)
           {
            outOb.valid = true;
            outOb.isBull = true;
            outOb.obLow = obLow;
            outOb.obHigh = obHigh;
            outOb.hasFvgAfter = hasFvg;
            outOb.notSweptByImpulsive = notSwept;
            outOb.isUnmitigated = isUnmitigated;
            outOb.isHealthy = healthy;
            outOb.rank = rank;
            outOb.candleTime = bars[i].time;
           }
        }
      else
        {
         if(!(bars[i + 1].close < bars[i + 1].open && bars[i + 1].close < bars[i].low)) continue;
         bool notSwept = (bars[i + 1].high <= bars[i].high);
         bool hasFvg   = (bars[i + 2].high < bars[i].low);
         bool isDisp   = (impBody >= safeAtr * 0.40 || bodyRatio >= 0.55);

         bool isUnmitigated = true;
         for(int k = i + 3; k < endBarIdx; k++)
           {
            if(bars[k].high > bars[i].high) { isUnmitigated = false; break; }
           }

         double obHigh = bars[i].high;
         double obLow  = MathMin(MathMin(bars[i].open, bars[i].close),
                                 bars[i].high - MathMin(bars[i].high - bars[i].low, safeAtr * 0.85));
         bool inPrem   = (obHigh >= rangeLow + span * 0.38);
         bool healthy  = (hasFvg && notSwept && isDisp && isUnmitigated);

         double rank = (healthy ? 100.0 : 0.0) + (hasFvg ? 35.0 : 0.0) +
                       (notSwept ? 30.0 : 0.0) + (isUnmitigated ? 20.0 : 0.0) +
                       (isDisp ? 10.0 : 0.0) + (inPrem ? 16.0 : 0.0) +
                       (double)(i - startIdx) * 0.05;

         if(!outOb.valid || rank >= outOb.rank)
           {
            outOb.valid = true;
            outOb.isBull = false;
            outOb.obLow = obLow;
            outOb.obHigh = obHigh;
            outOb.hasFvgAfter = hasFvg;
            outOb.notSweptByImpulsive = notSwept;
            outOb.isUnmitigated = isUnmitigated;
            outOb.isHealthy = healthy;
            outOb.rank = rank;
            outOb.candleTime = bars[i].time;
           }
        }
     }
  }

// Parity + overlap dedup with velaSmcSnrIndicator.ts (`scanValidOrderBlocks`)
int ScanValidOrderBlocks(const MqlRates &bars[], const int endBarIdx, const bool bull,
                         const double atr14, const int lookback, const bool strictM5,
                         const TVPairProfile &prof, TVObZone &outZones[], const int maxKeep)
  {
   ArrayResize(outZones, maxKeep);
   for(int k = 0; k < maxKeep; k++) outZones[k].valid = false;
   if(endBarIdx < 12) return 0;

   int len = endBarIdx + 1;
   int startIdx = MathMax(strictM5 ? 4 : 1, len - lookback);
   int scanEnd  = len - 3;
   double safeAtr = MathMax(prof.minSafeAtr, atr14);
   double minDisp = strictM5 ? 0.85 : 0.45;
   double minRatio = strictM5 ? 0.58 : 0.50;
   double wickMult = strictM5 ? 0.45 : 0.55;
   int maxTouch = strictM5 ? 1 : 4;
   int checkEnd = strictM5 ? (len - 1) : len;

   TVObZone found[];
   int foundCount = 0;

   for(int i = startIdx; i <= scanEnd; i++)
     {
      double impRange  = MathMax(1e-8, bars[i + 1].high - bars[i + 1].low);
      double impBody   = MathAbs(bars[i + 1].close - bars[i + 1].open);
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
         double obLow     = MathMin(bars[i].low, bars[i + 1].low);
         double obBodyTop = MathMax(bars[i].open, bars[i].close);
         double obHigh    = MathMin(bars[i].high, MathMax(obBodyTop, obLow + safeAtr * 0.85));
         if(obHigh - obLow < prof.minObHeight || obHigh - obLow > safeAtr * 2.2) continue;

         bool inv = false;
         int touches = 0;
         for(int k = i + 2; k < checkEnd; k++)
           {
            if(bars[k].close < obLow - safeAtr * 0.05 || bars[k].low < obLow - safeAtr * wickMult)
              { inv = true; break; }
            if(k >= i + 3 && bars[k].low <= obHigh && bars[k].close >= obLow) touches++;
           }
         if(inv || touches > maxTouch) continue;

         bool hasFvg   = (bars[i + 2].low > bars[i].high);
         bool notSwept = (bars[i + 1].low >= bars[i].low);
         bool unmit    = (touches == 0);
         bool healthy  = (hasFvg && notSwept && unmit);
         double rank   = (healthy ? 100.0 : 0.0) + (hasFvg ? 30.0 : 0.0) + (notSwept ? 20.0 : 0.0) +
                         ((touches >= 1 && !strictM5) ? 12.0 : 0.0) + (double)(i - startIdx) * 0.1;

         ArrayResize(found, foundCount + 1);
         found[foundCount].valid = true;
         found[foundCount].isBull = true;
         found[foundCount].obLow = obLow;
         found[foundCount].obHigh = obHigh;
         found[foundCount].hasFvgAfter = hasFvg;
         found[foundCount].notSweptByImpulsive = notSwept;
         found[foundCount].isUnmitigated = unmit;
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
         double obHigh    = MathMax(bars[i].high, bars[i + 1].high);
         double obBodyBot = MathMin(bars[i].open, bars[i].close);
         double obLow     = MathMax(bars[i].low, MathMin(obBodyBot, obHigh - safeAtr * 0.85));
         if(obHigh - obLow < prof.minObHeight || obHigh - obLow > safeAtr * 2.2) continue;

         bool inv = false;
         int touches = 0;
         for(int k = i + 2; k < checkEnd; k++)
           {
            if(bars[k].close > obHigh + safeAtr * 0.05 || bars[k].high > obHigh + safeAtr * wickMult)
              { inv = true; break; }
            if(k >= i + 3 && bars[k].high >= obLow && bars[k].close <= obHigh) touches++;
           }
         if(inv || touches > maxTouch) continue;

         bool hasFvg   = (bars[i + 2].high < bars[i].low);
         bool notSwept = (bars[i + 1].high <= bars[i].high);
         bool unmit    = (touches == 0);
         bool healthy  = (hasFvg && notSwept && unmit);
         double rank   = (healthy ? 100.0 : 0.0) + (hasFvg ? 30.0 : 0.0) + (notSwept ? 20.0 : 0.0) +
                         ((touches >= 1 && !strictM5) ? 12.0 : 0.0) + (double)(i - startIdx) * 0.1;

         ArrayResize(found, foundCount + 1);
         found[foundCount].valid = true;
         found[foundCount].isBull = false;
         found[foundCount].obLow = obLow;
         found[foundCount].obHigh = obHigh;
         found[foundCount].hasFvgAfter = hasFvg;
         found[foundCount].notSweptByImpulsive = notSwept;
         found[foundCount].isUnmitigated = unmit;
         found[foundCount].isHealthy = healthy;
         found[foundCount].rank = rank;
         found[foundCount].candleTime = bars[i].time;
         foundCount++;
        }
     }

   for(int a = 0; a < foundCount - 1; a++)
      for(int b = a + 1; b < foundCount; b++)
         if(found[b].rank > found[a].rank)
           { TVObZone tmp = found[a]; found[a] = found[b]; found[b] = tmp; }

   // Overlap deduplication (parity with velaSmcSnrIndicator.ts:1396-1404)
   int kept = 0;
   for(int i = 0; i < foundCount && kept < maxKeep; i++)
     {
      bool overlaps = false;
      for(int k = 0; k < kept; k++)
         if(ZonesOverlap40(outZones[k].obLow, outZones[k].obHigh, found[i].obLow, found[i].obHigh))
           { overlaps = true; break; }
      if(!overlaps) { outZones[kept] = found[i]; kept++; }
     }
   return kept;
  }

// ADDED: Parity with velaSmcSnrIndicator.ts:1414-1629 (`scanGeneclashEnergyObs`)
int ScanGeneclashEnergyObs(const MqlRates &bars[], const int endBarIdx, const bool bull,
                           const double atr14, const int lookback, const TVPairProfile &prof,
                           TVObZone &outZones[], const int maxKeep)
  {
   ArrayResize(outZones, maxKeep);
   for(int k = 0; k < maxKeep; k++) outZones[k].valid = false;
   int len = endBarIdx + 1;
   if(len < 12) return 0;

   double safeAtr = MathMax(prof.minSafeAtr, atr14);
   int n = 2;
   int checkEnd = endBarIdx; // strictly closed candles before active bar
   int minScanStart = MathMax(0, len - lookback - 12);
   int startCutoff  = MathMax(0, len - lookback);

   bool hasUpHigh = false, hasDnLow = false;
   double upHigh = 0.0, downLow = 0.0;
   int lastRedIdx = -1, lastGreenIdx = -1;

   TVEnergyCand raw[];
   int rawCount = 0;

   for(int cur = minScanStart; cur < checkEnd; cur++)
     {
      if(bars[cur].close < bars[cur].open) lastRedIdx = cur;
      else if(bars[cur].close > bars[cur].open) lastGreenIdx = cur;

      int p = cur - n;
      if(p >= 6)
        {
         double pH = bars[p].high;
         double pL = bars[p].low;

         if(bars[p + 1].high < pH && bars[p + 2].high < pH)
           {
            bool u0 = (bars[p - 1].high < pH && bars[p - 2].high < pH);
            bool u1 = (bars[p - 1].high <= pH && bars[p - 2].high < pH && bars[p - 3].high < pH);
            bool u2 = (bars[p - 1].high <= pH && bars[p - 2].high <= pH && bars[p - 3].high < pH && bars[p - 4].high < pH);
            bool u3 = (bars[p - 1].high <= pH && bars[p - 2].high <= pH && bars[p - 3].high <= pH && bars[p - 4].high < pH && bars[p - 5].high < pH);
            bool u4 = (bars[p - 1].high <= pH && bars[p - 2].high <= pH && bars[p - 3].high <= pH && bars[p - 4].high <= pH && bars[p - 5].high < pH && bars[p - 6].high < pH);
            if(u0 || u1 || u2 || u3 || u4) { upHigh = pH; hasUpHigh = true; }
           }
         if(bars[p + 1].low > pL && bars[p + 2].low > pL)
           {
            bool d0 = (bars[p - 1].low > pL && bars[p - 2].low > pL);
            bool d1 = (bars[p - 1].low >= pL && bars[p - 2].low > pL && bars[p - 3].low > pL);
            bool d2 = (bars[p - 1].low >= pL && bars[p - 2].low >= pL && bars[p - 3].low > pL && bars[p - 4].low > pL);
            bool d3 = (bars[p - 1].low >= pL && bars[p - 2].low >= pL && bars[p - 3].low >= pL && bars[p - 4].low > pL && bars[p - 5].low > pL);
            bool d4 = (bars[p - 1].low >= pL && bars[p - 2].low >= pL && bars[p - 3].low >= pL && bars[p - 4].low >= pL && bars[p - 5].low > pL && bars[p - 6].low > pL);
            if(d0 || d1 || d2 || d3 || d4) { downLow = pL; hasDnLow = true; }
           }
        }

      if(cur >= 1)
        {
         if(bull && hasUpHigh && bars[cur].high > upHigh && bars[cur - 1].high <= upHigh && lastRedIdx >= 0)
           {
            ArrayResize(raw, rawCount + 1);
            raw[rawCount].obIdx = lastRedIdx; raw[rawCount].breakIdx = cur;
            raw[rawCount].obLow = bars[lastRedIdx].low; raw[rawCount].obHigh = bars[lastRedIdx].high;
            rawCount++;
           }
         else if(!bull && hasDnLow && bars[cur].low < downLow && bars[cur - 1].low >= downLow && lastGreenIdx >= 0)
           {
            ArrayResize(raw, rawCount + 1);
            raw[rawCount].obIdx = lastGreenIdx; raw[rawCount].breakIdx = cur;
            raw[rawCount].obLow = bars[lastGreenIdx].low; raw[rawCount].obHigh = bars[lastGreenIdx].high;
            rawCount++;
           }
        }
     }

   TVObZone found[];
   int foundCount = 0;

   for(int r = 0; r < rawCount; r++)
     {
      if(raw[r].breakIdx < startCutoff) continue;
      double height = raw[r].obHigh - raw[r].obLow;
      if(height < MathMax(prof.minEnergyHeight, safeAtr * 0.2) || height > safeAtr * 2.2) continue;

      bool inv = false;
      int touches = 0;
      for(int k = raw[r].breakIdx + 1; k < checkEnd; k++)
        {
         if(bull)
           {
            if(bars[k].close < raw[r].obLow - safeAtr * 0.05 || bars[k].low < raw[r].obLow - safeAtr * 0.55)
              { inv = true; break; }
            if(bars[k].low <= raw[r].obHigh && bars[k].close >= raw[r].obLow) touches++;
           }
         else
           {
            if(bars[k].close > raw[r].obHigh + safeAtr * 0.05 || bars[k].high > raw[r].obHigh + safeAtr * 0.55)
              { inv = true; break; }
            if(bars[k].high >= raw[r].obLow && bars[k].close <= raw[r].obHigh) touches++;
           }
        }
      if(inv || touches > 4) continue;

      bool hasFvg = false;
      int fEnd = MathMin(checkEnd - 3, raw[r].breakIdx + 1);
      for(int f = raw[r].obIdx; f <= fEnd; f++)
        {
         if(f < 0 || f + 2 >= checkEnd) continue;
         if(bull && bars[f + 2].low > bars[f].high) { hasFvg = true; break; }
         if(!bull && bars[f + 2].high < bars[f].low) { hasFvg = true; break; }
        }

      bool unmit   = (touches == 0);
      bool healthy = (hasFvg && unmit);
      double rank  = (healthy ? 95.0 : 0.0) + (hasFvg ? 28.0 : 0.0) + (touches >= 1 ? 10.0 : 0.0) +
                     (double)(raw[r].breakIdx - startCutoff) * 0.12;

      ArrayResize(found, foundCount + 1);
      found[foundCount].valid = true;
      found[foundCount].isBull = bull;
      found[foundCount].obLow = raw[r].obLow;
      found[foundCount].obHigh = raw[r].obHigh;
      found[foundCount].hasFvgAfter = hasFvg;
      found[foundCount].notSweptByImpulsive = true;
      found[foundCount].isUnmitigated = unmit;
      found[foundCount].isHealthy = healthy;
      found[foundCount].rank = rank;
      found[foundCount].candleTime = bars[raw[r].obIdx].time;
      foundCount++;
     }

   for(int a = 0; a < foundCount - 1; a++)
      for(int b = a + 1; b < foundCount; b++)
         if(found[b].rank > found[a].rank)
           { TVObZone tmp = found[a]; found[a] = found[b]; found[b] = tmp; }

   int kept = 0;
   for(int i = 0; i < foundCount && kept < maxKeep; i++)
     {
      bool overlaps = false;
      for(int k = 0; k < kept; k++)
         if(ZonesOverlap40(outZones[k].obLow, outZones[k].obHigh, found[i].obLow, found[i].obHigh))
           { overlaps = true; break; }
      if(!overlaps) { outZones[kept] = found[i]; kept++; }
     }
   return kept;
  }

// FIXED: Parity with velaSmcSnrIndicator.ts:1635-1718 (`scanUnmitigatedFvgs`)
int ScanUnmitigatedFvgs(const MqlRates &bars[], const int endBarIdx, const bool bull,
                        const double atr14, const int lookback, const double minGapMult,
                        const TVPairProfile &prof, TVFvgZone &outFvgs[], const int maxKeep)
  {
   ArrayResize(outFvgs, maxKeep);
   for(int k = 0; k < maxKeep; k++) outFvgs[k].valid = false;
   int len = endBarIdx + 1;
   if(len < 6) return 0;

   double safeAtr = MathMax(prof.minSafeAtr, atr14);
   int startIdx = MathMax(0, len - lookback);
   int scanEnd  = len - 4; // matches app: endIdx = candles.length - 4

   TVFvgZone found[];
   int foundCount = 0;

   for(int i = startIdx; i <= scanEnd; i++)
     {
      double c2Body = MathAbs(bars[i + 1].close - bars[i + 1].open);
      if(bull)
        {
         if(!(bars[i + 1].close > bars[i + 1].open &&
              c2Body >= safeAtr * 0.65 &&
              bars[i + 2].low > bars[i].high)) continue;
         double fvgLow  = bars[i].high;
         double fvgHigh = bars[i + 2].low;
         double gap = fvgHigh - fvgLow;
         if(gap < safeAtr * minGapMult || gap > safeAtr * 2.4) continue;

         bool broken = false;
         for(int k = i + 3; k < endBarIdx; k++)
           {
            if(bars[k].close < fvgLow - safeAtr * 0.05 || bars[k].low < fvgLow - safeAtr * 0.30)
              { broken = true; break; }
           }
         if(broken) continue;

         ArrayResize(found, foundCount + 1);
         found[foundCount].valid = true;
         found[foundCount].isBull = true;
         found[foundCount].fvgLow = fvgLow;
         found[foundCount].fvgHigh = fvgHigh;
         found[foundCount].candleTime = bars[i + 1].time;
         found[foundCount].rank = (double)(i - startIdx) * 0.2 + (gap / safeAtr) * 5.0;
         foundCount++;
        }
      else
        {
         if(!(bars[i + 1].close < bars[i + 1].open &&
              c2Body >= safeAtr * 0.65 &&
              bars[i + 2].high < bars[i].low)) continue;
         double fvgLow  = bars[i + 2].high;
         double fvgHigh = bars[i].low;
         double gap = fvgHigh - fvgLow;
         if(gap < safeAtr * minGapMult || gap > safeAtr * 2.4) continue;

         bool broken = false;
         for(int k = i + 3; k < endBarIdx; k++)
           {
            if(bars[k].close > fvgHigh + safeAtr * 0.05 || bars[k].high > fvgHigh + safeAtr * 0.30)
              { broken = true; break; }
           }
         if(broken) continue;

         ArrayResize(found, foundCount + 1);
         found[foundCount].valid = true;
         found[foundCount].isBull = false;
         found[foundCount].fvgLow = fvgLow;
         found[foundCount].fvgHigh = fvgHigh;
         found[foundCount].candleTime = bars[i + 1].time;
         found[foundCount].rank = (double)(i - startIdx) * 0.2 + (gap / safeAtr) * 5.0;
         foundCount++;
        }
     }

   for(int a = 0; a < foundCount - 1; a++)
      for(int b = a + 1; b < foundCount; b++)
         if(found[b].rank > found[a].rank)
           { TVFvgZone tmp = found[a]; found[a] = found[b]; found[b] = tmp; }

   int kept = 0;
   for(int i = 0; i < foundCount && kept < maxKeep; i++)
     {
      bool overlaps = false;
      for(int k = 0; k < kept; k++)
         if(ZonesOverlap40(outFvgs[k].fvgLow, outFvgs[k].fvgHigh, found[i].fvgLow, found[i].fvgHigh))
           { overlaps = true; break; }
      if(!overlaps) { outFvgs[kept] = found[i]; kept++; }
     }
   return kept;
  }

//+------------------------------------------------------------------+
//| M15 Structure Evaluation (Exact Parity: swingLen=5, MSS vs CHoCH)|
//+------------------------------------------------------------------+
void EvaluateM15Structure(const MqlRates &m15Bars[], const int m15ClosedIdx,
                          const TVPairProfile &prof, TVM15Context &ctx)
  {
   ctx.bias = 0;
   ctx.pineBias = 0;
   ctx.isRanging = false;
   ctx.structureSignal = TV_EV_NONE;
   ctx.isChochUnconfirmed = false;
   ctx.adx14 = 20.0;
   ctx.efficiencyRatio = 0.35;
   ctx.swingHigh = 0.0;
   ctx.swingLow = 0.0;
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

   int len = m15ClosedIdx + 1;
   double ema20[], ema50[], atrArr[];
   ComputeEmaArray(m15Bars, len, 20, ema20);
   ComputeEmaArray(m15Bars, len, 50, ema50);
   ComputeAtrArray(m15Bars, len, 14, atrArr);

   ctx.ema20 = ema20[m15ClosedIdx];
   ctx.ema50 = ema50[m15ClosedIdx];
   double ema50Prev = ema50[MathMax(0, m15ClosedIdx - 4)];
   ctx.atr = MathMax(atrArr[m15ClosedIdx], m15Bars[m15ClosedIdx].close * 0.0005);

   int reg = ClassifyRegimeSlice(m15Bars, m15ClosedIdx, ctx.adx14, ctx.efficiencyRatio);
   bool emaFlat = MathAbs(ctx.ema20 - ctx.ema50) <= ctx.atr * 0.55;
   ctx.isRanging = (reg == -1 && ctx.adx14 < 22.0 && ctx.efficiencyRatio < 0.32 && emaFlat);

   // Recent swing range for Discount/Premium OB scoring
   int swStart = MathMax(0, m15ClosedIdx - 48);
   double rngHi = -DBL_MAX, rngLo = DBL_MAX;
   for(int i = swStart; i <= m15ClosedIdx; i++)
     {
      if(m15Bars[i].high > rngHi) rngHi = m15Bars[i].high;
      if(m15Bars[i].low < rngLo) rngLo = m15Bars[i].low;
     }
   ctx.swingHigh = rngHi;
   ctx.swingLow = rngLo;

   // FIXED: Exact parity with buildSmcMarketStructure (velaSmcSnrIndicator.ts:1780-1926)
   int swingLen = MathMax(1, InpM15SwingLen); // default 5 (11-bar pivot)
   double dispMult = InpM15DispMult;          // default 1.5
   bool hasHigh = false, hasLow = false;
   double lastHigh = 0.0, lastLow = 0.0;
   bool highBroken = false, lowBroken = false;
   int trend = 0; // 1 bull, -1 bear
   ENUM_TV_STRUCT_EVENT lastEv = TV_EV_NONE;

   for(int i = 0; i <= m15ClosedIdx; i++)
     {
      bool gotPH = false, gotPL = false;
      if(i >= swingLen * 2)
        {
         int p = i - swingLen;
         double candH = m15Bars[p].high;
         double candL = m15Bars[p].low;
         bool isPH = true, isPL = true;
         for(int k = p - swingLen; k <= i; k++)
           {
            if(k == p) continue;
            if(k < p)
              {
               if(m15Bars[k].high > candH) isPH = false;
               if(m15Bars[k].low < candL) isPL = false;
              }
            else
              {
               if(m15Bars[k].high >= candH) isPH = false;
               if(m15Bars[k].low <= candL) isPL = false;
              }
            if(!isPH && !isPL) break;
           }
         if(isPH) { lastHigh = candH; hasHigh = true; highBroken = false; gotPH = true; }
         if(isPL) { lastLow  = candL; hasLow  = true; lowBroken  = false; gotPL = true; }
        }

      double prevClose = (i > 0) ? m15Bars[i - 1].close : m15Bars[i].close;
      double atrV = atrArr[i];
      double body = MathAbs(m15Bars[i].close - m15Bars[i].open);
      bool bullDisp = (m15Bars[i].close > m15Bars[i].open && body > atrV * dispMult);
      bool bearDisp = (m15Bars[i].close < m15Bars[i].open && body > atrV * dispMult);

      bool breakUp   = (hasHigh && m15Bars[i].close > lastHigh && prevClose <= lastHigh);
      bool breakDown = (hasLow  && m15Bars[i].close < lastLow  && prevClose >= lastLow);

      if(breakUp && !highBroken && !gotPH)
        {
         if(trend == -1) lastEv = bullDisp ? TV_EV_MSS_BULL : TV_EV_CHOCH_BULL;
         else            lastEv = TV_EV_BOS_BULL;
         highBroken = true;
         trend = 1;
        }
      if(breakDown && !lowBroken && !gotPL)
        {
         if(trend == 1)  lastEv = bearDisp ? TV_EV_MSS_BEAR : TV_EV_CHOCH_BEAR;
         else            lastEv = TV_EV_BOS_BEAR;
         lowBroken = true;
         trend = -1;
        }
     }

   ctx.pineBias = trend;
   ctx.structureSignal = lastEv;
   // FIXED: Skip ONLY unconfirmed CHoCH, NOT strong displacement MSS!
   ctx.isChochUnconfirmed = (lastEv == TV_EV_CHOCH_BULL || lastEv == TV_EV_CHOCH_BEAR);

   if(!ctx.isRanging)
     {
      bool hasPineStruct = (lastEv != TV_EV_NONE);
      bool bullStructOk = hasPineStruct
                          ? (trend == 1 || (trend == 0 && ctx.adx14 >= 22.0))
                          : (ctx.adx14 >= 22.0 || ctx.ema20 > ctx.ema50);
      bool bearStructOk = hasPineStruct
                          ? (trend == -1 || (trend == 0 && ctx.adx14 >= 22.0))
                          : (ctx.adx14 >= 22.0 || ctx.ema20 < ctx.ema50);

      bool bullValid = bullStructOk && trend != -1 &&
                       ctx.ema20 > ctx.ema50 && ctx.ema50 >= ema50Prev - ctx.atr * 0.05;
      bool bearValid = bearStructOk && trend != 1 &&
                       ctx.ema20 < ctx.ema50 && ctx.ema50 <= ema50Prev + ctx.atr * 0.05;

      if(bullValid) ctx.bias = 1;
      else if(bearValid) ctx.bias = -1;
     }

   // ADDED: Primary healthy OB via confluenceEngine.ts anatomy + discount/premium ranking
   ScanDirectionalHealthyOrderBlock(m15Bars, m15ClosedIdx, true,  rngLo, rngHi, ctx.atr, prof, ctx.primaryObBuy);
   ScanDirectionalHealthyOrderBlock(m15Bars, m15ClosedIdx, false, rngLo, rngHi, ctx.atr, prof, ctx.primaryObSell);

   // Multi-OB = merge(scanValidOrderBlocks, scanGeneclashEnergyObs) capped at 4 non-overlapping zones
   TVObZone baseBuy[], geneBuy[];
   int nBaseBuy = ScanValidOrderBlocks(m15Bars, m15ClosedIdx, true, ctx.atr, 96, false, prof, baseBuy, 3);
   int nGeneBuy = ScanGeneclashEnergyObs(m15Bars, m15ClosedIdx, true, ctx.atr, 96, prof, geneBuy, 3);
   ctx.multiObBuyCount = 0;
   for(int i = 0; i < nBaseBuy && ctx.multiObBuyCount < 4; i++)
      ctx.multiObBuy[ctx.multiObBuyCount++] = baseBuy[i];
   for(int i = 0; i < nGeneBuy && ctx.multiObBuyCount < 4; i++)
     {
      bool ov = false;
      for(int k = 0; k < ctx.multiObBuyCount; k++)
         if(ZonesOverlap40(ctx.multiObBuy[k].obLow, ctx.multiObBuy[k].obHigh, geneBuy[i].obLow, geneBuy[i].obHigh))
           { ov = true; break; }
      if(!ov) ctx.multiObBuy[ctx.multiObBuyCount++] = geneBuy[i];
     }

   TVObZone baseSell[], geneSell[];
   int nBaseSell = ScanValidOrderBlocks(m15Bars, m15ClosedIdx, false, ctx.atr, 96, false, prof, baseSell, 3);
   int nGeneSell = ScanGeneclashEnergyObs(m15Bars, m15ClosedIdx, false, ctx.atr, 96, prof, geneSell, 3);
   ctx.multiObSellCount = 0;
   for(int i = 0; i < nBaseSell && ctx.multiObSellCount < 4; i++)
      ctx.multiObSell[ctx.multiObSellCount++] = baseSell[i];
   for(int i = 0; i < nGeneSell && ctx.multiObSellCount < 4; i++)
     {
      bool ov = false;
      for(int k = 0; k < ctx.multiObSellCount; k++)
         if(ZonesOverlap40(ctx.multiObSell[k].obLow, ctx.multiObSell[k].obHigh, geneSell[i].obLow, geneSell[i].obHigh))
           { ov = true; break; }
      if(!ov) ctx.multiObSell[ctx.multiObSellCount++] = geneSell[i];
     }

   TVFvgZone tmpFvg[];
   ctx.fvgBuyCount = ScanUnmitigatedFvgs(m15Bars, m15ClosedIdx, true, ctx.atr, 64, 0.25, prof, tmpFvg, 3);
   for(int i = 0; i < ctx.fvgBuyCount; i++) ctx.fvgBuy[i] = tmpFvg[i];

   ctx.fvgSellCount = ScanUnmitigatedFvgs(m15Bars, m15ClosedIdx, false, ctx.atr, 64, 0.25, prof, tmpFvg, 3);
   for(int i = 0; i < ctx.fvgSellCount; i++) ctx.fvgSell[i] = tmpFvg[i];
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
      for(int k = recentStart; k <= idx; k++) if(bars[k].low < recentLow) recentLow = bars[k].low;
      double priorSwingLow = DBL_MAX;
      for(int k = priorStart; k <= priorEnd; k++) if(bars[k].low < priorSwingLow) priorSwingLow = bars[k].low;

      bool immSweep = (priorSwingLow < DBL_MAX / 2 && recentLow < priorSwingLow && bars[idx].close > priorSwingLow);
      bool thomasSweep = false;
      for(int j = MathMax(2, idx - 12); j <= idx && !thomasSweep; j++)
        {
         double prevSw = DBL_MAX;
         for(int w = MathMax(0, j - 10); w < j; w++) if(bars[w].low < prevSw) prevSw = bars[w].low;
         if(prevSw < DBL_MAX / 2 && bars[j].low < prevSw && bars[j].close > prevSw) thomasSweep = true;
        }
      outSwept = (immSweep || thomasSweep);

      double pbHigh = MathMax(bars[idx - 1].high, bars[idx - 2].high);
      outHasMss = (bars[idx].close > bars[idx].open && bars[idx].close > pbHigh &&
                   body >= rng * 0.38 && closePos >= 0.66);
     }
   else
     {
      double recentHigh = bars[idx].high;
      for(int k = recentStart; k <= idx; k++) if(bars[k].high > recentHigh) recentHigh = bars[k].high;
      double priorSwingHigh = -DBL_MAX;
      for(int k = priorStart; k <= priorEnd; k++) if(bars[k].high > priorSwingHigh) priorSwingHigh = bars[k].high;

      bool immSweep = (priorSwingHigh > -DBL_MAX / 2 && recentHigh > priorSwingHigh && bars[idx].close < priorSwingHigh);
      bool thomasSweep = false;
      for(int j = MathMax(2, idx - 12); j <= idx && !thomasSweep; j++)
        {
         double prevSw = -DBL_MAX;
         for(int w = MathMax(0, j - 10); w < j; w++) if(bars[w].high > prevSw) prevSw = bars[w].high;
         if(prevSw > -DBL_MAX / 2 && bars[j].high > prevSw && bars[j].close < prevSw) thomasSweep = true;
        }
      outSwept = (immSweep || thomasSweep);

      double pbLow = MathMin(bars[idx - 1].low, bars[idx - 2].low);
      outHasMss = (bars[idx].close < bars[idx].open && bars[idx].close < pbLow &&
                   body >= rng * 0.38 && closePos <= 0.34);
     }
  }

//+------------------------------------------------------------------+
//| Risk / Cooldown / Dedup Deal History Sync                        |
//+------------------------------------------------------------------+
bool IsDealAlreadySeen(const ulong dealTicket)
  {
   int n = ArraySize(g_seenDeals);
   for(int i = n - 1; i >= 0; i--)
      if(g_seenDeals[i] == dealTicket) return true;
   return false;
  }

void MarkDealSeen(const ulong dealTicket)
  {
   int n = ArraySize(g_seenDeals);
   if(n >= 200)
     {
      for(int i = 0; i < n - 1; i++) g_seenDeals[i] = g_seenDeals[i + 1];
      g_seenDeals[n - 1] = dealTicket;
     }
   else
     {
      ArrayResize(g_seenDeals, n + 1);
      g_seenDeals[n] = dealTicket;
     }
  }

bool IsPartialDone(const ulong posId)
  {
   for(int i = ArraySize(g_partialDone) - 1; i >= 0; i--)
      if(g_partialDone[i].posId == posId) return true;
   return false;
  }

void MarkPartialDone(const ulong posId)
  {
   int n = ArraySize(g_partialDone);
   if(n >= 100)
     {
      for(int i = 0; i < n - 1; i++) g_partialDone[i] = g_partialDone[i + 1];
      g_partialDone[n - 1].posId = posId;
     }
   else
     {
      ArrayResize(g_partialDone, n + 1);
      g_partialDone[n].posId = posId;
     }
  }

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

int CountTotalOwnExposure()
  {
   return CountOpenByMagic(InpMagicSMC, true) + CountOpenByMagic(InpMagicSNR, true);
  }

void UpdateDailyAndPeakRiskState(const datetime serverNow)
  {
   double eq = AccountInfoDouble(ACCOUNT_EQUITY);
   if(eq > g_peakEquity) g_peakEquity = eq;

   double ddPct = (g_peakEquity > 0.0) ? ((g_peakEquity - eq) / g_peakEquity * 100.0) : 0.0;
   if(ddPct > g_statMaxObservedDdPct) g_statMaxObservedDdPct = ddPct;

   int todayKey = GetUtcDayKey(serverNow);
   if(todayKey != g_dayKeyUtc)
     {
      g_dayKeyUtc = todayKey;
      g_dayStartEquity = eq;
      g_dayRealizedPnl = 0.0;
     }

   // v3 FIX: Timed recoverable DD pause (no permanent deadlock!)
   if(g_ddPauseUntil > 0 && serverNow >= g_ddPauseUntil)
     {
      g_ddPauseUntil = 0;
      g_peakEquity = eq; // Reset peak on resume so EA can recover cleanly
     }
   else if(InpMaxEquityDdPausePct > 0.0 && g_ddPauseUntil == 0 && ddPct >= InpMaxEquityDdPausePct)
     {
      int pauseHrs = MathMax(1, InpMaxEquityDdPauseHours);
      g_ddPauseUntil = serverNow + pauseHrs * 3600;
     }
  }

bool IsDailyLossHit()
  {
   if(InpMaxDailyLossPct <= 0.0 || g_dayStartEquity <= 0.0) return false;
   double eq = AccountInfoDouble(ACCOUNT_EQUITY);
   double dayPct = ((eq - g_dayStartEquity) / g_dayStartEquity) * 100.0;
   return (dayPct <= -InpMaxDailyLossPct);
  }

// FIXED: Deduplicates by deal ticket so same-second closes NEVER skip cooldowns or loss streaks
void SyncCooldownsFromClosedDeals(const datetime closedBarTime)
  {
   datetime fromTime = (g_lastDealHistoryTime > 0) ? (g_lastDealHistoryTime - 60) : (closedBarTime - 86400);
   if(!HistorySelect(fromTime, TimeCurrent() + 60)) return;

   int total = HistoryDealsTotal();
   for(int i = 0; i < total; i++)
     {
      ulong dealTicket = HistoryDealGetTicket(i);
      if(dealTicket == 0 || IsDealAlreadySeen(dealTicket)) continue;
      if(HistoryDealGetString(dealTicket, DEAL_SYMBOL) != _Symbol) continue;
      ENUM_DEAL_ENTRY entryType = (ENUM_DEAL_ENTRY)HistoryDealGetInteger(dealTicket, DEAL_ENTRY);
      if(entryType != DEAL_ENTRY_OUT && entryType != DEAL_ENTRY_INOUT) continue;

      ulong magic = (ulong)HistoryDealGetInteger(dealTicket, DEAL_MAGIC);
      if(magic != InpMagicSMC && magic != InpMagicSNR) continue;

      MarkDealSeen(dealTicket);
      datetime dealTime = (datetime)HistoryDealGetInteger(dealTicket, DEAL_TIME);
      if(dealTime > g_lastDealHistoryTime) g_lastDealHistoryTime = dealTime;

      double netPnl = HistoryDealGetDouble(dealTicket, DEAL_PROFIT) +
                      HistoryDealGetDouble(dealTicket, DEAL_SWAP) +
                      HistoryDealGetDouble(dealTicket, DEAL_COMMISSION);
      ENUM_DEAL_TYPE dealType = (ENUM_DEAL_TYPE)HistoryDealGetInteger(dealTicket, DEAL_TYPE);
      bool wasBuyPos = (dealType == DEAL_TYPE_SELL);

      if(GetUtcDayKey(dealTime) == g_dayKeyUtc)
         g_dayRealizedPnl += netPnl;

      // Ignore tiny BE scratches when counting consecutive losses
      if(netPnl < -0.50)
        {
         g_consecLosses++;
         if(InpMaxConsecLossesPause > 0 && g_consecLosses >= InpMaxConsecLossesPause)
           {
            g_consecPauseUntil = dealTime + InpConsecPauseHours * 3600;
            g_consecLosses = 0;
            if(InpVerboseLogs)
               Print("[TV v3] Consecutive loss pause until ", TimeToString(g_consecPauseUntil));
           }
        }
      else if(netPnl > 0.50)
        {
         g_consecLosses = 0;
        }

      if(magic == InpMagicSMC)
        {
         int cdBars = (netPnl < 0.0) ? 4 : 1;
         datetime cdUntil = dealTime + cdBars * 300;
         if(wasBuyPos && cdUntil > g_smcCooldownBuyUntil) g_smcCooldownBuyUntil = cdUntil;
         if(!wasBuyPos && cdUntil > g_smcCooldownSellUntil) g_smcCooldownSellUntil = cdUntil;
        }
      else if(magic == InpMagicSNR && netPnl < 0.0)
        {
         datetime cdUntil = dealTime + 6 * 300;
         if(wasBuyPos && cdUntil > g_snrCooldownBuyUntil) g_snrCooldownBuyUntil = cdUntil;
         if(!wasBuyPos && cdUntil > g_snrCooldownSellUntil) g_snrCooldownSellUntil = cdUntil;
        }
     }
  }

//+------------------------------------------------------------------+
//| Helper: BE Plus & Spread-Aware SELL TP                           |
//+------------------------------------------------------------------+
double ComputeBePlusSl(const bool isBuy, const double openPrice)
  {
   TVPairProfile prof = BuildPairProfile(openPrice);
   double pipUnit = (prof.pipUnit > 0.0) ? prof.pipUnit : (_Point * 10.0);
   double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
   double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
   double liveSpreadPips = (ask > bid) ? ((ask - bid) / pipUnit) : 0.0;

   double offsetPips = MathMax(0.0, InpBeOffsetPips);
   if(InpBeAutoSpreadBuffer)
      offsetPips = MathMax(offsetPips, liveSpreadPips + 1.5);

   double offsetPx = offsetPips * pipUnit;
   return NormPrice(isBuy ? (openPrice + offsetPx) : (openPrice - offsetPx));
  }

double ApplySellTpSpreadBuffer(const bool isBuy, const double rawTp, const double entryPx)
  {
   double cleanTp = NormPrice(rawTp);
   if(isBuy || !InpSellTpSpreadBuffer) return cleanTp;

   TVPairProfile prof = BuildPairProfile(entryPx);
   double pipUnit = (prof.pipUnit > 0.0) ? prof.pipUnit : (_Point * 10.0);
   double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
   double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
   double bufPx = (InpSellTpBufferPips > 0.0)
                  ? (InpSellTpBufferPips * pipUnit)
                  : MathMax(0.0, ask - bid);

   double adjTp = cleanTp + bufPx;
   double maxTp = entryPx - pipUnit;
   if(adjTp > maxTp) adjTp = MathMax(cleanTp, maxTp);
   return NormPrice(adjTp);
  }

//+------------------------------------------------------------------+
//| Tick-Level Management: Auto-BE+, Profit Lock 2, Partial, Pending |
//+------------------------------------------------------------------+
void ManageOpenPositionsAndPending(const datetime currentM5Time)
  {
   double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
   double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
   double stopLvlPts = (double)SymbolInfoInteger(_Symbol, SYMBOL_TRADE_STOPS_LEVEL);
   double minStopDist = stopLvlPts * _Point;
   double minVol = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MIN);

   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      ulong ticket = PositionGetTicket(i);
      if(ticket == 0) continue;
      if(PositionGetString(POSITION_SYMBOL) != _Symbol) continue;

      ulong magic = (ulong)PositionGetInteger(POSITION_MAGIC);
      bool isSmc = (magic == InpMagicSMC);
      bool isSnr = (magic == InpMagicSNR);
      if(!isSmc && !isSnr) continue;

      ENUM_POSITION_TYPE posType = (ENUM_POSITION_TYPE)PositionGetInteger(POSITION_TYPE);
      double openPrice = PositionGetDouble(POSITION_PRICE_OPEN);
      double sl = PositionGetDouble(POSITION_SL);
      double tp = PositionGetDouble(POSITION_TP);
      double vol = PositionGetDouble(POSITION_VOLUME);
      ulong posId = (ulong)PositionGetInteger(POSITION_IDENTIFIER);
      if(sl <= 0.0 || tp <= 0.0) continue;

      bool isBuy = (posType == POSITION_TYPE_BUY);
      ENUM_TV_TARGET_MODE tgtMode = isSmc ? InpSmcTargetMode : InpSnrTargetMode;
      bool slPreBe = isBuy ? (sl < openPrice - _Point) : (sl > openPrice + _Point);

      // Recover original 1R risk even after SL has moved to BE or BE Plus
      double origRisk = isBuy ? (openPrice - sl) : (sl - openPrice);
      if(origRisk <= _Point)
        {
         double targetR = (tgtMode == TV_TP1) ? 1.0 : (tgtMode == TV_TP2 ? 2.0 : 3.0);
         origRisk = MathAbs(tp - openPrice) / targetR;
        }
      if(origRisk <= _Point) continue;

      // Optional partial close at +InpPartialCloseAtR (only before SL is moved to BE)
      if(InpEnablePartialClose && slPreBe && !IsPartialDone(posId))
        {
         double partTrigger = isBuy ? (openPrice + origRisk * InpPartialCloseAtR)
                                    : (openPrice - origRisk * InpPartialCloseAtR);
         bool hitPart = isBuy ? (bid >= partTrigger) : (ask <= partTrigger);
         if(hitPart)
           {
            double closeRatio = MathMax(0.1, MathMin(0.9, InpPartialCloseRatio));
            double closeVol = NormalizeVolume(vol * closeRatio);
            if(closeVol >= minVol && (vol - closeVol) >= minVol)
              {
               g_trade.SetExpertMagicNumber(magic);
               if(g_trade.PositionClosePartial(ticket, closeVol))
                 {
                  MarkPartialDone(posId);
                  double newSl = ComputeBePlusSl(isBuy, openPrice);
                  bool improves = isBuy ? (newSl > sl + _Point * 0.5) : (newSl < sl - _Point * 0.5);
                  bool safeDist = isBuy ? (bid - newSl >= minStopDist) : (newSl - ask >= minStopDist);
                  bool validVsTp = isBuy ? (newSl < tp - _Point) : (newSl > tp + _Point);
                  if(improves && safeDist && validVsTp)
                     g_trade.PositionModify(ticket, newSl, tp);
                  continue;
                 }
              }
            else
              {
               MarkPartialDone(posId);
              }
           }
        }

      if(tgtMode == TV_TP1) continue;

      // Auto Breakeven Plus (covers spread/slippage and upgrades existing flat BE)
      bool useAutoBe = isSmc ? InpSmcAutoBE : InpSnrAutoBE;
      if(useAutoBe)
        {
         double beMult = isSmc ? MathMax(0.5, InpSmcBeTriggerR) : MathMax(0.5, InpSnrBeTriggerR);
         double beSl   = ComputeBePlusSl(isBuy, openPrice);
         bool needsBe  = isBuy ? (sl < beSl - _Point * 0.5) : (sl > beSl + _Point * 0.5);
         bool alreadyAtOrPastEntry = !slPreBe;
         double beTrigger = isBuy ? (openPrice + origRisk * beMult) : (openPrice - origRisk * beMult);
         bool hitTrigger = isBuy ? (bid >= beTrigger) : (ask <= beTrigger);

         if(needsBe && (hitTrigger || alreadyAtOrPastEntry))
           {
            bool safeDist  = isBuy ? (bid - beSl >= minStopDist) : (beSl - ask >= minStopDist);
            bool validVsTp = isBuy ? (beSl < tp - _Point) : (beSl > tp + _Point);
            if(safeDist && validVsTp)
              {
               g_trade.SetExpertMagicNumber(magic);
               if(g_trade.PositionModify(ticket, beSl, tp))
                  sl = beSl;
              }
           }
        }

      // Stage-2 Profit Lock (e.g. at +2.2R move SL to +1.5R)
      if(InpEnableProfitLock2 &&
         InpLock2TriggerR > 0.0 && InpLock2SlR > 0.0 && InpLock2SlR < InpLock2TriggerR)
        {
         double lock2Trig = isBuy ? (openPrice + origRisk * InpLock2TriggerR)
                                  : (openPrice - origRisk * InpLock2TriggerR);
         double lock2Sl   = NormPrice(isBuy ? (openPrice + origRisk * InpLock2SlR)
                                            : (openPrice - origRisk * InpLock2SlR));
         bool tpAllowsLock = isBuy ? (tp > lock2Sl + _Point) : (tp < lock2Sl - _Point);
         bool hitLock2     = isBuy ? (bid >= lock2Trig) : (ask <= lock2Trig);
         bool improvesSl   = isBuy ? (lock2Sl > sl + _Point * 0.5) : (lock2Sl < sl - _Point * 0.5);
         bool safeDist     = isBuy ? (bid - lock2Sl >= minStopDist) : (lock2Sl - ask >= minStopDist);

         if(tpAllowsLock && hitLock2 && improvesSl && safeDist)
           {
            g_trade.SetExpertMagicNumber(magic);
            g_trade.PositionModify(ticket, lock2Sl, tp);
           }
        }
     }

   // Pending A+ Limit Order Expiry & Invalidation Guard
   for(int m = ArraySize(g_pendingMeta) - 1; m >= 0; m--)
     {
      ulong ordTicket = g_pendingMeta[m].ticket;
      if(!OrderSelect(ordTicket))
        {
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
//| Bounded Visual Zone Drawer (prevents tester slowdown)            |
//+------------------------------------------------------------------+
void DrawVisualZone(const string prefix, const datetime tStart, const double lo,
                    const double hi, const color clr)
  {
   if(!InpDrawVisualZones || InpMaxVisualZones <= 0) return;
   string name = prefix + "_" + IntegerToString((long)tStart);
   datetime tEnd = tStart + 300 * 30;
   if(ObjectFind(0, name) < 0)
     {
      int n = ArraySize(g_visualNames);
      if(n >= InpMaxVisualZones)
        {
         ObjectDelete(0, g_visualNames[0]);
         for(int i = 0; i < n - 1; i++) g_visualNames[i] = g_visualNames[i + 1];
         g_visualNames[n - 1] = name;
        }
      else
        {
         ArrayResize(g_visualNames, n + 1);
         g_visualNames[n] = name;
        }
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

double PickTargetPrice(const double tp1, const double tp2, const double tpMax,
                       const ENUM_TV_TARGET_MODE mode)
  {
   if(mode == TV_TP1) return NormPrice(tp1);
   if(mode == TV_TP_MAX) return NormPrice(tpMax);
   return NormPrice(tp2);
  }

//+------------------------------------------------------------------+
//| Persistent Causal SNR/SND Zone Updater (fixes v1 cap + cooldown) |
//+------------------------------------------------------------------+
void PushSnrHistBar(const MqlRates &bar)
  {
   if(g_snrHistCount < 32)
     {
      ArrayResize(g_snrHistBuf, g_snrHistCount + 1);
      g_snrHistBuf[g_snrHistCount] = bar;
      g_snrHistCount++;
     }
   else
     {
      for(int i = 0; i < 31; i++) g_snrHistBuf[i] = g_snrHistBuf[i + 1];
      g_snrHistBuf[31] = bar;
     }
  }

void SnrUpsertPivotZone(const bool isSupport, const double pivotPrice, const bool hasRejWick,
                        const long pivotSeq, const double atr, const TVPairProfile &prof)
  {
   double clusterTol = MathMax(prof.pipUnit * 10.0, MathMin(atr * 0.65, prof.pipUnit * 40.0));
   double halfPad    = MathMax(prof.pipUnit * 4.0,  MathMin(atr * 0.24, prof.pipUnit * 18.0));
   double maxWidth   = MathMax(prof.pipUnit * 14.0, atr * 1.15);

   int zCount = ArraySize(g_snrZones);
   int bestIdx = -1;
   double bestDist = DBL_MAX;
   for(int z = 0; z < zCount; z++)
     {
      if(!g_snrZones[z].alive || g_snrZones[z].isSupport != isSupport) continue;
      double d = MathAbs(pivotPrice - g_snrZones[z].center);
      if(d <= clusterTol && d < bestDist) { bestDist = d; bestIdx = z; }
     }

   if(bestIdx >= 0)
     {
      if(pivotSeq - g_snrZones[bestIdx].lastTouchSeq >= 4)
        {
         g_snrZones[bestIdx].touchCount++;
         g_snrZones[bestIdx].lastTouchSeq = pivotSeq;
         if(hasRejWick) g_snrZones[bestIdx].rejectionCount++;
        }
      double nLo = MathMin(g_snrZones[bestIdx].low,  pivotPrice - halfPad * 0.6);
      double nHi = MathMax(g_snrZones[bestIdx].high, pivotPrice + halfPad * 0.6);
      if(nHi - nLo <= maxWidth)
        {
         g_snrZones[bestIdx].low = nLo;
         g_snrZones[bestIdx].high = nHi;
         g_snrZones[bestIdx].center = (nLo + nHi) * 0.5;
        }
      return;
     }

   g_snrZoneSeq++;
   ArrayResize(g_snrZones, zCount + 1);
   g_snrZones[zCount].id = g_snrZoneSeq;
   g_snrZones[zCount].alive = true;
   g_snrZones[zCount].isSupport = isSupport;
   g_snrZones[zCount].isFlipped = false;
   g_snrZones[zCount].low = pivotPrice - halfPad;
   g_snrZones[zCount].high = pivotPrice + halfPad;
   g_snrZones[zCount].center = pivotPrice;
   g_snrZones[zCount].touchCount = 1;
   g_snrZones[zCount].rejectionCount = hasRejWick ? 1 : 0;
   g_snrZones[zCount].createdSeq = pivotSeq;
   g_snrZones[zCount].lastTouchSeq = pivotSeq;
   g_snrZones[zCount].lastSignalSeq = -999;
   g_snrZones[zCount].breakCloseCount = 0;

   // FIXED: Evict oldest lastTouchSeq zone when pool exceeds 48/36 (velaSnrSndIndicator.ts:1282-1292)
   if(ArraySize(g_snrZones) > 48)
     {
      int aliveCount = 0;
      long oldestTouch = 0;
      int oldestIdx = -1;
      for(int z = 0; z < ArraySize(g_snrZones); z++)
        {
         if(!g_snrZones[z].alive) continue;
         aliveCount++;
         if(oldestIdx < 0 || g_snrZones[z].lastTouchSeq < oldestTouch)
           { oldestTouch = g_snrZones[z].lastTouchSeq; oldestIdx = z; }
        }
      if(aliveCount > 36 && oldestIdx >= 0) g_snrZones[oldestIdx].alive = false;

      int writePos = 0;
      for(int z = 0; z < ArraySize(g_snrZones); z++)
        {
         if(g_snrZones[z].alive)
           {
            if(writePos != z) g_snrZones[writePos] = g_snrZones[z];
            writePos++;
           }
        }
      ArrayResize(g_snrZones, writePos);
     }
  }

void AdvanceSnrStateOneBar(const MqlRates &bar, const TVPairProfile &prof)
  {
   double prevClose = (g_snrHistCount > 0) ? g_snrHistBuf[g_snrHistCount - 1].close : bar.open;
   double tr = MathMax(bar.high - bar.low,
                       MathMax(MathAbs(bar.high - prevClose), MathAbs(bar.low - prevClose)));
   if(g_snrAtrCount < 14)
     {
      g_snrAtrInitSum += tr;
      g_snrAtrCount++;
      g_snrWilderAtr = g_snrAtrInitSum / (double)g_snrAtrCount;
     }
   else
     {
      g_snrWilderAtr = ((g_snrWilderAtr * 13.0) + tr) / 14.0;
     }

   PushSnrHistBar(bar);
   g_snrBarSeq++;
   g_snrLastBarTime = bar.time;

   if(g_snrHistCount < 6) return;
   double atr = MathMax(bar.close * 0.0002, g_snrWilderAtr);

   // Causal pivot confirmation on p = lastIdx - 2 (strictly closed bars)
   int hLast = g_snrHistCount - 1;
   int p = hLast - 2;
   if(p >= 2)
     {
      double pSpan   = MathMax(1e-6, g_snrHistBuf[p].high - g_snrHistBuf[p].low);
      double pBodyHi = MathMax(g_snrHistBuf[p].open, g_snrHistBuf[p].close);
      double pBodyLo = MathMin(g_snrHistBuf[p].open, g_snrHistBuf[p].close);
      bool isSwH = (g_snrHistBuf[p].high >= g_snrHistBuf[p - 1].high &&
                    g_snrHistBuf[p].high >= g_snrHistBuf[p - 2].high &&
                    g_snrHistBuf[p].high >= g_snrHistBuf[p + 1].high &&
                    g_snrHistBuf[p].high >= g_snrHistBuf[p + 2].high);
      bool isSwL = (g_snrHistBuf[p].low <= g_snrHistBuf[p - 1].low &&
                    g_snrHistBuf[p].low <= g_snrHistBuf[p - 2].low &&
                    g_snrHistBuf[p].low <= g_snrHistBuf[p + 1].low &&
                    g_snrHistBuf[p].low <= g_snrHistBuf[p + 2].low);
      long pSeq = g_snrBarSeq - 2;
      if(isSwH)
        {
         bool hasW = ((g_snrHistBuf[p].high - pBodyHi) / pSpan) >= 0.30;
         SnrUpsertPivotZone(false, g_snrHistBuf[p].high, hasW, pSeq, atr, prof);
        }
      if(isSwL)
        {
         bool hasW = ((pBodyLo - g_snrHistBuf[p].low) / pSpan) >= 0.30;
         SnrUpsertPivotZone(true, g_snrHistBuf[p].low, hasW, pSeq, atr, prof);
        }
     }

   // Update zone touches, breaks & RBS/SBR flips
   double breakBuf    = atr * 0.42;
   double touchMargin = atr * 0.22;
   int zCount = ArraySize(g_snrZones);
   for(int z = 0; z < zCount; z++)
     {
      if(!g_snrZones[z].alive) continue;
      if(g_snrBarSeq - g_snrZones[z].lastTouchSeq > 420) { g_snrZones[z].alive = false; continue; }

      if(g_snrZones[z].isSupport)
        {
         if(bar.close < g_snrZones[z].low - breakBuf)
           {
            g_snrZones[z].breakCloseCount++;
            if(g_snrZones[z].breakCloseCount >= 2)
              {
               if(!g_snrZones[z].isFlipped && g_snrZones[z].touchCount >= 2)
                 {
                  g_snrZones[z].isSupport = false;
                  g_snrZones[z].isFlipped = true;
                  g_snrZones[z].breakCloseCount = 0;
                  g_snrZones[z].lastTouchSeq = g_snrBarSeq;
                  g_snrZones[z].lastSignalSeq = -999;
                 }
               else g_snrZones[z].alive = false;
              }
           }
         else
           {
            g_snrZones[z].breakCloseCount = 0;
            if(bar.low <= g_snrZones[z].high + touchMargin &&
               bar.low >= g_snrZones[z].low - touchMargin * 1.6 &&
               bar.close >= g_snrZones[z].low - atr * 0.15 &&
               g_snrBarSeq - g_snrZones[z].lastTouchSeq >= 4)
              {
               g_snrZones[z].touchCount++;
               g_snrZones[z].lastTouchSeq = g_snrBarSeq;
               double sp = MathMax(1e-6, bar.high - bar.low);
               if((MathMin(bar.open, bar.close) - bar.low) / sp >= 0.30)
                  g_snrZones[z].rejectionCount++;
              }
           }
        }
      else
        {
         if(bar.close > g_snrZones[z].high + breakBuf)
           {
            g_snrZones[z].breakCloseCount++;
            if(g_snrZones[z].breakCloseCount >= 2)
              {
               if(!g_snrZones[z].isFlipped && g_snrZones[z].touchCount >= 2)
                 {
                  g_snrZones[z].isSupport = true;
                  g_snrZones[z].isFlipped = true;
                  g_snrZones[z].breakCloseCount = 0;
                  g_snrZones[z].lastTouchSeq = g_snrBarSeq;
                  g_snrZones[z].lastSignalSeq = -999;
                 }
               else g_snrZones[z].alive = false;
              }
           }
         else
           {
            g_snrZones[z].breakCloseCount = 0;
            if(bar.high >= g_snrZones[z].low - touchMargin &&
               bar.high <= g_snrZones[z].high + touchMargin * 1.6 &&
               bar.close <= g_snrZones[z].high + atr * 0.15 &&
               g_snrBarSeq - g_snrZones[z].lastTouchSeq >= 4)
              {
               g_snrZones[z].touchCount++;
               g_snrZones[z].lastTouchSeq = g_snrBarSeq;
               double sp = MathMax(1e-6, bar.high - bar.low);
               if((bar.high - MathMax(bar.open, bar.close)) / sp >= 0.30)
                  g_snrZones[z].rejectionCount++;
              }
           }
        }
     }
  }

void SyncSnrPersistentPool(const MqlRates &m5[], const int evalEnd, const TVPairProfile &prof)
  {
   if(g_snrLastBarTime != 0 && m5[evalEnd].time == g_snrLastBarTime)
      return;

   if(g_snrLastBarTime == 0 || m5[evalEnd].time - g_snrLastBarTime > 300 * 80)
     {
      ArrayResize(g_snrZones, 0);
      g_snrZoneSeq = 0;
      g_snrBarSeq = 0;
      g_snrLastBarTime = 0;
      g_snrWilderAtr = 0.0;
      g_snrAtrCount = 0;
      g_snrAtrInitSum = 0.0;
      ArrayResize(g_snrHistBuf, 0);
      g_snrHistCount = 0;

      int start = MathMax(0, evalEnd - 1100);
      for(int i = start; i <= evalEnd; i++)
         AdvanceSnrStateOneBar(m5[i], prof);
      return;
     }

   for(int i = 0; i <= evalEnd; i++)
     {
      if(m5[i].time > g_snrLastBarTime)
         AdvanceSnrStateOneBar(m5[i], prof);
     }
  }

//+------------------------------------------------------------------+
//| Execute SMC Engine v2 on Closed M5 Bar (`idx = m5Count - 2`)     |
//+------------------------------------------------------------------+
void RunSmcEngineStep(const MqlRates &m5[], const int m5Count,
                      const MqlRates &m15[], const int m15Count,
                      const TVPairProfile &prof)
  {
   int idx = m5Count - 2;
   if(idx < 210 || m15Count < 50) return;

   if(CountOpenByMagic(InpMagicSMC, true) > 0) return;
   if(!InpAllowSmcSnrTogether && CountTotalOwnExposure() > 0) return;

   datetime barTime = m5[idx].time;
   if(IsBlockedBySmcSession(barTime, prof) || IsBlockedFridayLate(barTime, prof)) return;

   double ema20[], ema50[], ema200[], atrArr[];
   ComputeEmaArray(m5, idx + 1, 20, ema20);
   ComputeEmaArray(m5, idx + 1, 50, ema50);
   ComputeEmaArray(m5, idx + 1, 200, ema200);
   ComputeAtrArray(m5, idx + 1, 14, atrArr);

   double minSlPips, canonMaxSlPips, reqMaxSlPips;
   ResolveSlLimits(prof, InpSmcMaxSlSlider, minSlPips, canonMaxSlPips, reqMaxSlPips);
   double minSlPrice      = minSlPips * prof.pipUnit;
   double canonMaxSlPrice = canonMaxSlPips * prof.pipUnit;
   double maxStormAtr     = MathMax(prof.defaultMaxSlPips, canonMaxSlPips) * prof.pipUnit * 1.15;

   double atr = atrArr[idx];
   if(atr < prof.minHealthyAtr || atr > maxStormAtr) return;

   double barRange = MathMax(1e-8, m5[idx].high - m5[idx].low);
   if(barRange > canonMaxSlPrice * 1.1 || barRange > atr * 2.2) return;

   int closedM15Idx = -1;
   for(int k = m15Count - 2; k >= 0; k--)
     {
      if(m15[k].time + 900 <= barTime + 300) { closedM15Idx = k; break; }
     }
   if(closedM15Idx < 30) return;

   TVM15Context m15Ctx;
   EvaluateM15Structure(m15, closedM15Idx, prof, m15Ctx);
   // FIXED: Skips ONLY unconfirmed CHoCH, allows MSS displacement reversals!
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

   // FIXED: Exact parity with velaSmcSnrIndicator.ts:3732-3737 (uses pineBias!)
   bool pineAligned = (m15Ctx.pineBias == candDir) &&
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

   TVObZone primOb = isBuy ? m15Ctx.primaryObBuy : m15Ctx.primaryObSell;
   bool tappedPrimOb = false;
   if(primOb.valid)
     {
      tappedPrimOb = isBuy
                     ? (minLow3 <= primOb.obHigh + atr * 0.35 && m5[idx].close >= primOb.obLow - atr * 0.20)
                     : (maxHigh3 >= primOb.obLow - atr * 0.35 && m5[idx].close <= primOb.obHigh + atr * 0.20);
     }

   TVObZone matchedMulti; matchedMulti.valid = false;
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

   TVFvgZone matchedM15Fvg; matchedM15Fvg.valid = false;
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

   TVObZone matchedM5Ob; matchedM5Ob.valid = false;
   TVFvgZone matchedM5Fvg; matchedM5Fvg.valid = false;
   if(!tappedPrimOb && !matchedMulti.valid && !matchedM15Fvg.valid)
     {
      TVObZone m5Obs[];
      int cOb = ScanValidOrderBlocks(m5, idx, isBuy, atr, 48, true, prof, m5Obs, 3);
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
         int cFvg = ScanUnmitigatedFvgs(m5, idx, isBuy, atr, 40, 0.35, prof, m5Fvgs, 3);
         for(int f = 0; f < cFvg; f++)
           {
            bool tap = isBuy
                       ? (minLow3 <= m5Fvgs[f].fvgHigh + atr * 0.12 && m5[idx].close >= m5Fvgs[f].fvgLow - atr * 0.12)
                       : (maxHigh3 >= m5Fvgs[f].fvgLow - atr * 0.12 && m5[idx].close <= m5Fvgs[f].fvgHigh + atr * 0.12);
            if(tap) { matchedM5Fvg = m5Fvgs[f]; break; }
           }
        }
     }

   int tier = 0; // 1 = A+, 2 = B_STANDARD, 3 = HIGH_RISK
   double zLo = m5[idx].low, zHi = m5[idx].high;
   bool m5TrendAlign = isBuy ? (ema20[idx] > ema50[idx]) : (ema20[idx] < ema50[idx]);

   if(m15Trending)
     {
      if(tappedPrimOb && hasMss)                         { tier = 1; zLo = primOb.obLow; zHi = primOb.obHigh; }
      else if(tappedPrimOb && cleanRej)                  { tier = 2; zLo = primOb.obLow; zHi = primOb.obHigh; }
      else if(matchedMulti.valid && hasMss)              { tier = 2; zLo = matchedMulti.obLow; zHi = matchedMulti.obHigh; }
      else if(matchedM15Fvg.valid && hasMss && sweptLiq) { tier = 2; zLo = matchedM15Fvg.fvgLow; zHi = matchedM15Fvg.fvgHigh; }
      else if(matchedM5Ob.valid && hasMss && m5TrendAlign)  { tier = 3; zLo = matchedM5Ob.obLow; zHi = matchedM5Ob.obHigh; }
      else if(matchedM5Fvg.valid && hasMss && m5TrendAlign) { tier = 3; zLo = matchedM5Fvg.fvgLow; zHi = matchedM5Fvg.fvgHigh; }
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

   double plannedEntry = (tier == 1) ? (m5[idx].open + m5[idx].close) * 0.5 : m5[idx].close;
   double stopAnchor   = isBuy ? minLow3 : maxHigh3;
   double buf = MathMax(prof.pipUnit * prof.bufferMinPips,
                        MathMin(atr * 0.25, prof.pipUnit * prof.bufferMaxPips));
   double rawRisk = MathAbs(plannedEntry - (isBuy ? (stopAnchor - buf) : (stopAnchor + buf)));
   if(rawRisk > canonMaxSlPrice) return;

   double initRisk = MathMin(canonMaxSlPrice, MathMax(minSlPrice, rawRisk));
   double sl = isBuy ? (plannedEntry - initRisk) : (plannedEntry + initRisk);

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
   if((finalRisk / prof.pipUnit) > reqMaxSlPips) return;

   double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
   double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
   double livePx = isBuy ? ask : bid;

   bool usePendingLimit = (tier == 1 && InpAPlusUseLimit);
   double execEntry = usePendingLimit ? NormPrice(plannedEntry) : NormPrice(livePx);
   double finalSl   = NormPrice(isBuy ? (execEntry - finalRisk) : (execEntry + finalRisk));
   double tp1       = isBuy ? (execEntry + finalRisk * 1.0) : (execEntry - finalRisk * 1.0);
   double tp2       = isBuy ? (execEntry + finalRisk * 2.0) : (execEntry - finalRisk * 2.0);
   double tpMax     = isBuy ? (execEntry + finalRisk * 3.0) : (execEntry - finalRisk * 3.0);
   double finalTp   = ApplySellTpSpreadBuffer(isBuy, PickTargetPrice(tp1, tp2, tpMax, InpSmcTargetMode), execEntry);

   double lot = CalculateTradeLot(finalRisk, isBuy, execEntry);
   string tierName = (tier == 1) ? "A+" : (tier == 2 ? "B" : "HR");
   string comment  = "TV3_SMC_" + tierName;

   g_trade.SetExpertMagicNumber(InpMagicSMC);
   g_trade.SetTypeFillingBySymbol(_Symbol);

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
            g_statSmcAPlus++;
            DrawVisualZone("TV3_SMC_Z", barTime, zLo, zHi, isBuy ? clrDodgerBlue : clrSlateGray);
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
         else
           {
            g_statOrderErrors++;
            Print("[TV v3] SMC Limit failed: ", g_trade.ResultRetcode(), " - ", g_trade.ResultRetcodeDescription());
           }
         return;
        }
      // FIXED: Strict Limit skips chasing late at Market instead of entering at bad R:R!
      if(InpAPlusStrictLimit)
        {
         g_statSmcLimitSkipped++;
         if(InpVerboseLogs) Print("[TV v3] A+ Limit skipped (price past midpoint / stops level)");
         return;
        }
      execEntry = NormPrice(livePx);
      finalSl   = NormPrice(isBuy ? (execEntry - finalRisk) : (execEntry + finalRisk));
      tp1       = isBuy ? (execEntry + finalRisk * 1.0) : (execEntry - finalRisk * 1.0);
      tp2       = isBuy ? (execEntry + finalRisk * 2.0) : (execEntry - finalRisk * 2.0);
      tpMax     = isBuy ? (execEntry + finalRisk * 3.0) : (execEntry - finalRisk * 3.0);
      finalTp   = ApplySellTpSpreadBuffer(isBuy, PickTargetPrice(tp1, tp2, tpMax, InpSmcTargetMode), execEntry);
     }

   if(MathAbs(livePx - finalSl) <= stopDist || MathAbs(finalTp - livePx) <= stopDist)
     {
      g_statOrderErrors++;
      return;
     }

   bool ok = isBuy ? g_trade.Buy(lot, _Symbol, ask, finalSl, finalTp, comment)
                   : g_trade.Sell(lot, _Symbol, bid, finalSl, finalTp, comment);
   if(ok)
     {
      if(tier == 1) g_statSmcAPlus++;
      else if(tier == 2) g_statSmcB++;
      else g_statSmcHr++;
      DrawVisualZone("TV3_SMC_Z", barTime, zLo, zHi, isBuy ? clrDodgerBlue : clrSlateGray);
     }
   else
     {
      g_statOrderErrors++;
      Print("[TV v3] SMC Market failed: ", g_trade.ResultRetcode(), " - ", g_trade.ResultRetcodeDescription());
     }
  }

//+------------------------------------------------------------------+
//| Execute SNR / SND Engine v2 on Closed M5 Bar                     |
//+------------------------------------------------------------------+
void RunSnrEngineStep(const MqlRates &m5[], const int m5Count,
                      const MqlRates &m15[], const int m15Count,
                      const TVPairProfile &prof)
  {
   int evalEnd = m5Count - 2;
   if(evalEnd < 60) return;

   // Always keep persistent SNR zone state up-to-date even while in position/session filter!
   SyncSnrPersistentPool(m5, evalEnd, prof);

   if(CountOpenByMagic(InpMagicSNR, false) > 0) return;
   if(!InpAllowSmcSnrTogether && CountTotalOwnExposure() > 0) return;

   datetime barTime = m5[evalEnd].time;
   if(IsBlockedBySnrSession(barTime, prof) || IsBlockedFridayLate(barTime, prof)) return;

   // Regime check on M15
   int closedM15Idx = -1;
   for(int k = m15Count - 2; k >= 0; k--)
     {
      if(m15[k].time + 900 <= barTime + 300) { closedM15Idx = k; break; }
     }
   if(closedM15Idx >= 20)
     {
      double regAdx = 20.0, regEr = 0.35;
      int reg = ClassifyRegimeSlice(m15, closedM15Idx, regAdx, regEr);
      bool isSideways = (reg == -1 || reg == 0);
      if(InpSnrRegimeFilter == TV_REGIME_SIDEWAYS && !isSideways) return;
     }

   if(g_snrHistCount < 3) return;
   double atr = MathMax(m5[evalEnd].close * 0.0002, g_snrWilderAtr);
   double touchMargin = atr * 0.22;
   double span = MathMax(1e-6, m5[evalEnd].high - m5[evalEnd].low);
   if(span < atr * 0.45) return;

   double bodyHi = MathMax(m5[evalEnd].open, m5[evalEnd].close);
   double bodyLo = MathMin(m5[evalEnd].open, m5[evalEnd].close);
   double lowerWickRatio = (bodyLo - m5[evalEnd].low) / span;
   double upperWickRatio = (m5[evalEnd].high - bodyHi) / span;
   bool isBullBar = (m5[evalEnd].close > m5[evalEnd].open);
   bool isBearBar = (m5[evalEnd].close < m5[evalEnd].open);
   bool isBullEngulf = (isBullBar && m5[evalEnd - 1].close < m5[evalEnd - 1].open &&
                        m5[evalEnd].close >= m5[evalEnd - 1].open);
   bool isBearEngulf = (isBearBar && m5[evalEnd - 1].close > m5[evalEnd - 1].open &&
                        m5[evalEnd].close <= m5[evalEnd - 1].open);

   int minTouches = MathMax(2, MathMin(5, InpSnrMinTouches));
   int zCount = ArraySize(g_snrZones);
   int bestZoneIdx = -1;
   int bestSetupType = 0; // 1 = BOUNCE, 2 = FLIP, 3 = SFP
   int bestScore = -1;

   for(int z = 0; z < zCount; z++)
     {
      if(!g_snrZones[z].alive) continue;
      if(g_snrZones[z].touchCount < minTouches) continue;
      if(g_snrBarSeq - g_snrZones[z].createdSeq < 6) continue;
      // FIXED: Missing in v1! Enforce per-zone cooldown (default 8 M5 bars = 40 min)
      if(g_snrBarSeq - g_snrZones[z].lastSignalSeq < InpSnrZoneCooldownBars) continue;

      if(g_snrZones[z].isSupport)
        {
         if(barTime < g_snrCooldownBuyUntil) continue;
         bool sweptBelow = (m5[evalEnd].low < g_snrZones[z].low - prof.pipUnit * 2.0 &&
                            m5[evalEnd].close > g_snrZones[z].high - atr * 0.10);
         bool touchedZ   = (m5[evalEnd].low <= g_snrZones[z].high + touchMargin &&
                            m5[evalEnd].low >= g_snrZones[z].low - atr * 0.35 &&
                            m5[evalEnd].close > g_snrZones[z].center);
         int st = 0;
         if(sweptBelow && lowerWickRatio >= 0.38 && isBullBar && InpSnrShowSfp) st = 3;
         else if(g_snrZones[z].isFlipped && touchedZ && (lowerWickRatio >= 0.32 || isBullEngulf) &&
                 m5[evalEnd].close >= g_snrZones[z].high && InpSnrShowFlip) st = 2;
         else if(!g_snrZones[z].isFlipped && touchedZ &&
                 ((lowerWickRatio >= 0.36 && isBullBar) || (isBullEngulf && m5[evalEnd].close > g_snrZones[z].high)) &&
                 InpSnrShowBounce) st = 1;

         if(st > 0)
           {
            int sc = g_snrZones[z].touchCount * 10 + g_snrZones[z].rejectionCount * 4 +
                     (st == 3 ? 12 : (st == 2 ? 8 : 5));
            if(sc > bestScore) { bestScore = sc; bestZoneIdx = z; bestSetupType = st; }
           }
        }
      else
        {
         if(barTime < g_snrCooldownSellUntil) continue;
         bool sweptAbove = (m5[evalEnd].high > g_snrZones[z].high + prof.pipUnit * 2.0 &&
                            m5[evalEnd].close < g_snrZones[z].low + atr * 0.10);
         bool touchedZ   = (m5[evalEnd].high >= g_snrZones[z].low - touchMargin &&
                            m5[evalEnd].high <= g_snrZones[z].high + atr * 0.35 &&
                            m5[evalEnd].close < g_snrZones[z].center);
         int st = 0;
         if(sweptAbove && upperWickRatio >= 0.38 && isBearBar && InpSnrShowSfp) st = 3;
         else if(g_snrZones[z].isFlipped && touchedZ && (upperWickRatio >= 0.32 || isBearEngulf) &&
                 m5[evalEnd].close <= g_snrZones[z].low && InpSnrShowFlip) st = 2;
         else if(!g_snrZones[z].isFlipped && touchedZ &&
                 ((upperWickRatio >= 0.36 && isBearBar) || (isBearEngulf && m5[evalEnd].close < g_snrZones[z].low)) &&
                 InpSnrShowBounce) st = 1;

         if(st > 0)
           {
            int sc = g_snrZones[z].touchCount * 10 + g_snrZones[z].rejectionCount * 4 +
                     (st == 3 ? 12 : (st == 2 ? 8 : 5));
            if(sc > bestScore) { bestScore = sc; bestZoneIdx = z; bestSetupType = st; }
           }
        }
     }

   if(bestZoneIdx < 0) return;

   TVSnrZone bz = g_snrZones[bestZoneIdx];
   bool isBuy = bz.isSupport;
   double barClose = m5[evalEnd].close;

   double slBuf = MathMax(prof.pipUnit * 5.0, atr * 0.28);
   double rawSl = isBuy
                  ? MathMin(bz.low, m5[evalEnd].low) - slBuf
                  : MathMax(bz.high, m5[evalEnd].high) + slBuf;
   // Measure raw SL distance from closed signal bar close (parity with app)
   double rawRisk = MathAbs(barClose - rawSl);
   double rawSlPips = rawRisk / prof.pipUnit;

   double minSlPipsBase, canonMax, reqMaxSlPips;
   ResolveSlLimits(prof, InpSnrMaxSlSlider, minSlPipsBase, canonMax, reqMaxSlPips);
   double snrMinSlPips = MathMax(12.0, MathMin(minSlPipsBase, reqMaxSlPips * 0.45));

   if(rawSlPips > reqMaxSlPips) return;
   double clampedRisk = (rawSlPips < snrMinSlPips) ? (snrMinSlPips * prof.pipUnit) : rawRisk;

   double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
   double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
   double entry = NormPrice(isBuy ? ask : bid);

   double finalSl = NormPrice(isBuy ? (entry - clampedRisk) : (entry + clampedRisk));
   double tp1     = isBuy ? (entry + clampedRisk * 1.0) : (entry - clampedRisk * 1.0);
   double tp2Dist = clampedRisk * 2.0;

   if(InpSnrOppositeZoneTp)
     {
      double nearestOpp = DBL_MAX;
      for(int z = 0; z < zCount; z++)
        {
         if(!g_snrZones[z].alive || g_snrZones[z].isSupport == bz.isSupport || g_snrZones[z].touchCount < 2) continue;
         double d = isBuy ? (g_snrZones[z].low - entry) : (entry - g_snrZones[z].high);
         if(d >= clampedRisk * 1.5 && d < nearestOpp) nearestOpp = d;
        }
      if(nearestOpp < tp2Dist) tp2Dist = nearestOpp;
     }

   double tp2     = isBuy ? (entry + tp2Dist) : (entry - tp2Dist);
   double tpMax   = isBuy ? (entry + clampedRisk * 3.0) : (entry - clampedRisk * 3.0);
   double finalTp = ApplySellTpSpreadBuffer(isBuy, PickTargetPrice(tp1, tp2, tpMax, InpSnrTargetMode), entry);

   double stopDist = (double)SymbolInfoInteger(_Symbol, SYMBOL_TRADE_STOPS_LEVEL) * _Point;
   if(MathAbs(entry - finalSl) <= stopDist || MathAbs(finalTp - entry) <= stopDist)
     {
      g_statOrderErrors++;
      return;
     }

   double lot = CalculateTradeLot(clampedRisk, isBuy, entry);
   string setupLabel = (bestSetupType == 3) ? "SFP" : (bestSetupType == 2 ? "FLIP" : "BOUNCE");
   string comment = "TV3_SNR_" + setupLabel;

   g_trade.SetExpertMagicNumber(InpMagicSNR);
   g_trade.SetTypeFillingBySymbol(_Symbol);

   bool ok = isBuy ? g_trade.Buy(lot, _Symbol, ask, finalSl, finalTp, comment)
                   : g_trade.Sell(lot, _Symbol, bid, finalSl, finalTp, comment);
   if(ok)
     {
      // FIXED: Update persistent zone cooldown so same zone doesn't spam signals!
      g_snrZones[bestZoneIdx].lastSignalSeq = g_snrBarSeq;
      if(bestSetupType == 3) g_statSnrSfp++;
      else if(bestSetupType == 2) g_statSnrFlip++;
      else g_statSnrBounce++;
      DrawVisualZone("TV3_SNR_Z", barTime, bz.low, bz.high, isBuy ? clrMediumSeaGreen : clrSilver);
     }
   else
     {
      g_statOrderErrors++;
      Print("[TV v3] SNR Market failed: ", g_trade.ResultRetcode(), " - ", g_trade.ResultRetcodeDescription());
     }
  }

//+------------------------------------------------------------------+
//| Expert initialization function                                   |
//+------------------------------------------------------------------+
int OnInit()
  {
   g_trade.SetDeviationInPoints(30);
   g_trade.SetTypeFillingBySymbol(_Symbol);
   g_lastM5ClosedBarTime = 0;
   g_smcCooldownBuyUntil = 0;
   g_smcCooldownSellUntil = 0;
   g_snrCooldownBuyUntil = 0;
   g_snrCooldownSellUntil = 0;
   g_consecPauseUntil = 0;
   g_lastDealHistoryTime = 0;
   g_peakEquity = AccountInfoDouble(ACCOUNT_EQUITY);
   g_dayStartEquity = g_peakEquity;
   g_dayKeyUtc = -1;
   g_dayRealizedPnl = 0.0;
   g_consecLosses = 0;
   g_ddPauseUntil = 0;
   g_statMaxSpreadSeen = 0;
   g_statMaxSpreadUsd = 0.0;

   g_snrZoneSeq = 0;
   g_snrBarSeq = 0;
   g_snrLastBarTime = 0;
   g_snrWilderAtr = 0.0;
   g_snrAtrCount = 0;
   g_snrAtrInitSum = 0.0;
   g_snrHistCount = 0;
   ArrayResize(g_snrZones, 0);
   ArrayResize(g_snrHistBuf, 0);
   ArrayResize(g_pendingMeta, 0);
   ArrayResize(g_partialDone, 0);
   ArrayResize(g_seenDeals, 0);
   ArrayResize(g_visualNames, 0);

   Print("TradeVault EA v3 initialized on ", _Symbol,
         " | Digits=", (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS),
         " | Engine=", EnumToString(InpEngineMode),
         " | Together=", (InpAllowSmcSnrTogether ? "true" : "false"),
         " | LotMode=", EnumToString(InpLotMode),
         " | FixedLot=", DoubleToString(InpFixedLot, 2),
         " | SMC=", EnumToString(InpSmcTargetMode), "/", DoubleToString(InpSmcMaxSlSlider, 0), "p",
         " | SNR=", EnumToString(InpSnrTargetMode), "/", EnumToString(InpSnrRegimeFilter),
         " | DST=", EnumToString(InpDstMode));
   return(INIT_SUCCEEDED);
  }

//+------------------------------------------------------------------+
//| Expert deinitialization function                                 |
//+------------------------------------------------------------------+
void OnDeinit(const int reason)
  {
   if(InpDrawVisualZones)
     {
      ObjectsDeleteAll(0, "TV3_SMC_Z_");
      ObjectsDeleteAll(0, "TV3_SNR_Z_");
     }
   Print("=== TradeVault EA v3 Summary [", _Symbol,
         " | Digits=", (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS),
         " | MaxSpread=", g_statMaxSpreadSeen, "pts ($", DoubleToString(g_statMaxSpreadUsd, 3), ")] === ",
         "SMC(A+=", g_statSmcAPlus, ", B=", g_statSmcB, ", HR=", g_statSmcHr,
         ", LimitSkip=", g_statSmcLimitSkipped, ") | ",
         "SNR(SFP=", g_statSnrSfp, ", FLIP=", g_statSnrFlip, ", BOUNCE=", g_statSnrBounce, ") | ",
         "Blocked(Spread=", g_statBlockedSpread, ", Daily=", g_statBlockedDaily,
         ", Consec=", g_statBlockedConsec, ", DD=", g_statBlockedDd,
         ", OrdErr=", g_statOrderErrors, ") | ",
         "MaxObsDD%=", DoubleToString(g_statMaxObservedDdPct, 2),
         " | LastDST=GMT+", g_statLastDstOffset);
  }

//+------------------------------------------------------------------+
//| Strategy Tester Optimization Criterion                           |
//+------------------------------------------------------------------+
double OnTester()
  {
   double pf = TesterStatistics(STAT_PROFIT_FACTOR);
   double dd = TesterStatistics(STAT_EQUITY_DDREL_PERCENT);
   double trades = TesterStatistics(STAT_TRADES);
   if(trades < 5.0 || dd <= 0.0) return 0.0;
   return pf / MathMax(1.0, dd / 10.0);
  }

//+------------------------------------------------------------------+
//| Expert tick function                                             |
//+------------------------------------------------------------------+
void OnTick()
  {
   datetime curM5Time = iTime(_Symbol, PERIOD_M5, 0);
   if(curM5Time == 0) return;

   UpdateDailyAndPeakRiskState(curM5Time);
   ManageOpenPositionsAndPending(curM5Time);

   if(curM5Time == g_lastM5ClosedBarTime) return;
   g_lastM5ClosedBarTime = curM5Time;

   SyncCooldownsFromClosedDeals(curM5Time);

   // Load deeper history so EMA50/200, M15 structure (swingLen=5) & persistent SNR match app
   MqlRates m5Bars[], m15Bars[];
   ArraySetAsSeries(m5Bars, false);
   ArraySetAsSeries(m15Bars, false);

   int m5Count  = CopyRates(_Symbol, PERIOD_M5, 0, 1200, m5Bars);
   int m15Count = CopyRates(_Symbol, PERIOD_M15, 0, 600, m15Bars);
   if(m5Count < 220 || m15Count < 60) return;

   TVPairProfile prof = BuildPairProfile(m5Bars[m5Count - 2].close);

   bool runSmc = (InpEngineMode == TV_MODE_BOTH || InpEngineMode == TV_MODE_SMC_ONLY);
   bool runSnr = (InpEngineMode == TV_MODE_BOTH || InpEngineMode == TV_MODE_SNR_ONLY);

   // Keep SNR zone state synchronized even on bars blocked by spread/daily/DD guards
   if(InpEngineMode == TV_MODE_BOTH || InpEngineMode == TV_MODE_SNR_ONLY || InpEngineMode == TV_MODE_AUTO_REGIME)
      SyncSnrPersistentPool(m5Bars, m5Count - 2, prof);

   if(g_ddPauseUntil > 0 && curM5Time < g_ddPauseUntil) { g_statBlockedDd++; return; }
   if(IsDailyLossHit())       { g_statBlockedDaily++;  return; }
   if(curM5Time < g_consecPauseUntil) { g_statBlockedConsec++; return; }

   long curSpread = SymbolInfoInteger(_Symbol, SYMBOL_SPREAD);
   double curSpreadUsd = SymbolInfoDouble(_Symbol, SYMBOL_ASK) - SymbolInfoDouble(_Symbol, SYMBOL_BID);
   if(curSpread > g_statMaxSpreadSeen) { g_statMaxSpreadSeen = curSpread; g_statMaxSpreadUsd = curSpreadUsd; }
   if(InpMaxSpreadPoints > 0 && curSpread > InpMaxSpreadPoints) { g_statBlockedSpread++; return; }

   if(InpEngineMode == TV_MODE_AUTO_REGIME)
     {
      double regAdx = 20.0, regEr = 0.35;
      int reg = ClassifyRegimeSlice(m15Bars, m15Count - 2, regAdx, regEr);
      if(reg == -1) runSnr = true;
      else          runSmc = true;
     }

   if(runSmc) RunSmcEngineStep(m5Bars, m5Count, m15Bars, m15Count, prof);
   if(runSnr) RunSnrEngineStep(m5Bars, m5Count, m15Bars, m15Count, prof);
  }
//+------------------------------------------------------------------+
