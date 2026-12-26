//+------------------------------------------------------------------+
//|                                     TradeVault_MicroStep_Reverse_EA.mq5 |
//|   TradeVault Micro-Step REVERSE Experiment — Standalone MT5 EA   |
//|  Inverts BUY<->SELL and swaps SL<->TP distances (experimental!)  |
//|  - Strictly 1-position-at-a-time sequential (NO hedge/grid/marti)|
//|  - Completely independent V2 Aman & V1 Awal standalone inputs    |
//|  - Realistic execution: MARKET fills at bar[0] Open (Ask/Bid),   |
//|    RETEST_LIMIT waits up to 2 bars at EMA8 midpoint & auto-      |
//|    cancels if TP is reached before fill or expiry hits           |
//|  - Auto broker-to-UTC DST, live spread guard, daily loss cap,    |
//|    post-SL cooldown, consecutive-loss guard, auto-BE +65% TP     |
//+------------------------------------------------------------------+
#property copyright "TradeVault"
#property version   "2.00"
#property description "TradeVault Micro-Step REVERSE Experiment EA (BUY<->SELL, SL<->TP swapped, V2/V1 standalone)"

#include <Trade\Trade.mqh>

//--- Enums
enum ENUM_MS_PROFILE
  {
   MS_PROFILE_V2 = 0, // V2 Aman (Uses V2 Standalone Settings)
   MS_PROFILE_V1 = 1  // V1 Awal (Uses V1 Standalone Settings)
  };

enum ENUM_MS_ENTRY_MODE
  {
   MS_ENTRY_RETEST_LIMIT = 0, // RETEST_LIMIT -> Reversed STOP Order at EMA8 Midpoint
   MS_ENTRY_MARKET       = 1  // MARKET -> Reversed MARKET on next bar Open
  };

enum ENUM_MSR_LIMIT_MODE
  {
   MSR_MIRROR_STOP   = 0, // Exact Inverse: BUY_LIMIT->SELL_STOP, SELL_LIMIT->BUY_STOP
   MSR_FADE_MARKET   = 1  // Fade Immediately via MARKET on bar[0] Open
  };

enum ENUM_MS_SESSION
  {
   MS_SESS_OFF           = 0, // OFF (All hours)
   MS_SESS_ROLLOVER_ONLY = 1, // ROLLOVER_ONLY (Skip 21-22 UTC)
   MS_SESS_SKIP_ASIA     = 2  // SKIP_ASIA (Skip 21-22 & 00-06 UTC)
  };

enum ENUM_MS_DST_MODE
  {
   MS_DST_AUTO_US_NYCLOSE = 0, // Auto DST US NY-Close (GMT+2 Winter / GMT+3 Summer)
   MS_DST_AUTO_EU         = 1, // Auto DST EU (GMT+2 Winter / GMT+3 Summer)
   MS_DST_MANUAL_FIXED    = 2  // Manual Fixed Offset (InpBrokerGmtOffsetHr)
  };

//--- Group 0: Active Engine Version
input group "=== 0. ACTIVE ENGINE VERSION ==="
input ENUM_MS_PROFILE    InpProfile             = MS_PROFILE_V2;        // Active Version (V2 Aman / V1 Awal)
input ENUM_MSR_LIMIT_MODE InpRevLimitMode       = MSR_MIRROR_STOP;      // How to Reverse RETEST_LIMIT Setups

//--- Group 1: V2 Aman — Completely Standalone Settings
input group "=== 1. V2 AMAN — STANDALONE SETTINGS ==="
input ENUM_MS_ENTRY_MODE InpV2_EntryMode        = MS_ENTRY_RETEST_LIMIT;// V2 Entry Mode
input int                InpV2_SlPips           = 30;                   // V2 Stop Loss (Pips, XAU baseline 20..50)
input int                InpV2_TpPips           = 30;                   // V2 Take Profit (Pips, XAU baseline 20..50)
input bool               InpV2_ChopFilter       = true;                 // V2 Chop Guard (|EMA8-21| >= 0.20*ATR)
input bool               InpV2_MacroEma50       = true;                 // V2 EMA 50 Macro Alignment
input double             InpV2_StepUpAtr        = 1.1;                  // V2 Step-Up Max Extension (x ATR)
input bool               InpV2_EnablePullback   = true;                 // V2 Enable EMA8 Pullback
input bool               InpV2_EnableStepUp     = true;                 // V2 Enable Step-Up Breakout
input bool               InpV2_EnableReclaim    = true;                 // V2 Enable Reclaim
input ENUM_MS_SESSION    InpV2_SessionFilter    = MS_SESS_ROLLOVER_ONLY;// V2 Session Filter (UTC)
input int                InpV2_CooldownSlBars   = 2;                    // V2 Post-SL Cooldown (bars, 0..3)
input int                InpV2_MaxDailyLossR    = 4;                    // V2 Daily Loss Cap (R, 0=Off)
input bool               InpV2_AutoBe65         = false;                // V2 Auto-BE at +65% TP
input double             InpV2_LotSize          = 0.10;                 // V2 Fixed Lot Size

//--- Group 2: V1 Awal — Completely Standalone Settings
input group "=== 2. V1 AWAL — STANDALONE SETTINGS ==="
input ENUM_MS_ENTRY_MODE InpV1_EntryMode        = MS_ENTRY_MARKET;      // V1 Entry Mode
input int                InpV1_SlPips           = 40;                   // V1 Stop Loss (Pips, XAU baseline 20..50)
input int                InpV1_TpPips           = 40;                   // V1 Take Profit (Pips, XAU baseline 20..50)
input bool               InpV1_ChopFilter       = false;                // V1 Chop Guard (|EMA8-21| >= 0.20*ATR)
input bool               InpV1_MacroEma50       = false;                // V1 EMA 50 Macro Alignment
input double             InpV1_StepUpAtr        = 1.6;                  // V1 Step-Up Max Extension (x ATR)
input bool               InpV1_EnablePullback   = true;                 // V1 Enable EMA8 Pullback
input bool               InpV1_EnableStepUp     = true;                 // V1 Enable Step-Up Breakout
input bool               InpV1_EnableReclaim    = true;                 // V1 Enable Reclaim
input ENUM_MS_SESSION    InpV1_SessionFilter    = MS_SESS_ROLLOVER_ONLY;// V1 Session Filter (UTC)
input int                InpV1_CooldownSlBars   = 2;                    // V1 Post-SL Cooldown (bars, 0..3)
input int                InpV1_MaxDailyLossR    = 4;                    // V1 Daily Loss Cap (R, 0=Off)
input bool               InpV1_AutoBe65         = false;                // V1 Auto-BE at +65% TP
input double             InpV1_LotSize          = 0.10;                 // V1 Fixed Lot Size

//--- Group 3: Broker Execution, Safety & HUD
input group "=== 3. BROKER EXECUTION & SAFETY ==="
input ulong              InpMagicNumber         = 202631;               // Magic Number (Unique Reverse EA)
input double             InpMaxSpreadPips       = 0.0;                  // Max Live Spread Pips (0 = Off)
input int                InpSlippagePoints      = 20;                   // Max Deviation / Slippage (points)
input int                InpLimitExpiryBars     = 2;                    // Pending Limit Expiry (bars; app=2)
input ENUM_MS_DST_MODE   InpDstMode             = MS_DST_AUTO_US_NYCLOSE;// Broker->UTC DST Conversion
input int                InpBrokerGmtOffsetHr   = 2;                    // Manual Broker GMT Offset (if MANUAL)
input double             InpPipSizeOverride     = 0.0;                  // Pip Size Override (0 = Auto)
input bool               InpShowHud             = true;                 // Show On-Chart HUD Panel

//--- Constants
#define MS_HUD_PREFIX "TV_MSR_HUD_"
#define MS_WARMUP_BARS 40

//--- Resolved Active Settings (zero cross-sync between V1 & V2)
ENUM_MS_ENTRY_MODE g_entryMode;
int                g_slPipsBase;
int                g_tpPipsBase;
bool               g_chopFilter;
bool               g_macroEma50;
double             g_stepUpAtr;
bool               g_enPullback;
bool               g_enStepUp;
bool               g_enReclaim;
ENUM_MS_SESSION    g_sessionFilter;
int                g_cooldownSlBars;
int                g_maxDailyLossR;
bool               g_autoBe65;
double             g_lotSize;
string             g_profileTag;

//--- Pair Spec
bool   g_isXau = false;
bool   g_isXag = false;
bool   g_isJpy = false;
bool   g_isBtc = false;
bool   g_isEth = false;
bool   g_isSol = false;
bool   g_is24x7 = false;
double g_pipUnit = 0.0001;
int    g_effSlPips = 30;
int    g_effTpPips = 30;
double g_slDist = 0.0;
double g_tpDist = 0.0;

//--- Indicator Handles
CTrade g_trade;
int    g_hEma8  = INVALID_HANDLE;
int    g_hEma21 = INVALID_HANDLE;
int    g_hEma50 = INVALID_HANDLE;
int    g_hAtr14 = INVALID_HANDLE;

//--- State Tracking
datetime g_lastBarTime          = 0;
datetime g_lastClosedBarTime    = 0;
datetime g_lastEmaCrossBarTime  = 0;
int      g_lastClosedStatus     = 0;   // 0=none, 1=WIN, -1=LOSS, 2=BE
int      g_lastClosedDir        = 0;   // 1=BUY, -1=SELL
double   g_lastClosedPrice      = 0.0;
int      g_consecSameSideLosses = 0;
int      g_lastLossDir          = 0;

//--- Active Pending Limit Tracking (managed strictly by bar count & TP runaway)
ulong    g_pendingTicket        = 0;
int      g_pendingDir           = 0;
double   g_pendingEntry         = 0.0;
double   g_pendingTp            = 0.0;
datetime g_pendingPlacedBarTime = 0;
int      g_pendingBarsWaited    = 0;

//--- Daily UTC Loss Cap & Live Stats
int      g_trackedUtcDay        = -1;
double   g_dailyNetR            = 0.0;
bool     g_dailyCapCounted      = false;
int      g_dailyCapDays         = 0;

int      g_wins                 = 0;
int      g_losses               = 0;
int      g_bes                  = 0;
int      g_expired              = 0;
int      g_skipped              = 0;
double   g_netR                 = 0.0;
double   g_netUsd               = 0.0;
string   g_lastAction           = "Initialized";
double   g_lastPosRiskUsd       = 0.0;
double   g_lastPosSlDist        = 0.0;
int      g_lastPosDir           = 0;
double   g_lastPosOpenPrice     = 0.0;

//+------------------------------------------------------------------+
//| Helper: Resolve Active Profile Inputs                            |
//+------------------------------------------------------------------+
void ResolveProfileSettings()
  {
   if(InpProfile == MS_PROFILE_V1)
     {
      g_profileTag     = "V1 REV";
      g_entryMode      = InpV1_EntryMode;
      g_slPipsBase     = MathMax(20, MathMin(50, InpV1_SlPips));
      g_tpPipsBase     = MathMax(20, MathMin(50, InpV1_TpPips));
      g_chopFilter     = InpV1_ChopFilter;
      g_macroEma50     = InpV1_MacroEma50;
      g_stepUpAtr      = MathMax(0.8, MathMin(2.5, InpV1_StepUpAtr));
      g_enPullback     = InpV1_EnablePullback;
      g_enStepUp       = InpV1_EnableStepUp;
      g_enReclaim      = InpV1_EnableReclaim;
      g_sessionFilter  = InpV1_SessionFilter;
      g_cooldownSlBars = MathMax(0, MathMin(3, InpV1_CooldownSlBars));
      g_maxDailyLossR  = MathMax(0, MathMin(5, InpV1_MaxDailyLossR));
      g_autoBe65       = InpV1_AutoBe65;
      g_lotSize        = InpV1_LotSize;
     }
   else
     {
      g_profileTag     = "V2 REV";
      g_entryMode      = InpV2_EntryMode;
      g_slPipsBase     = MathMax(20, MathMin(50, InpV2_SlPips));
      g_tpPipsBase     = MathMax(20, MathMin(50, InpV2_TpPips));
      g_chopFilter     = InpV2_ChopFilter;
      g_macroEma50     = InpV2_MacroEma50;
      g_stepUpAtr      = MathMax(0.8, MathMin(2.5, InpV2_StepUpAtr));
      g_enPullback     = InpV2_EnablePullback;
      g_enStepUp       = InpV2_EnableStepUp;
      g_enReclaim      = InpV2_EnableReclaim;
      g_sessionFilter  = InpV2_SessionFilter;
      g_cooldownSlBars = MathMax(0, MathMin(3, InpV2_CooldownSlBars));
      g_maxDailyLossR  = MathMax(0, MathMin(5, InpV2_MaxDailyLossR));
      g_autoBe65       = InpV2_AutoBe65;
      g_lotSize        = InpV2_LotSize;
     }
  }

//+------------------------------------------------------------------+
//| Helper: Pair Pip Spec & Scaling (Matches App & Pine 1:1)         |
//+------------------------------------------------------------------+
void ResolvePairSpec(double refPrice)
  {
   string sym = _Symbol;
   StringToUpper(sym);

   g_isXau  = (StringFind(sym, "XAU") >= 0 || StringFind(sym, "GOLD") >= 0 || StringFind(sym, "PAXG") >= 0);
   g_isXag  = (StringFind(sym, "XAG") >= 0 || StringFind(sym, "SILVER") >= 0);
   g_isJpy  = (StringFind(sym, "JPY") >= 0);
   g_isBtc  = (StringFind(sym, "BTC") >= 0);
   g_isEth  = (StringFind(sym, "ETH") >= 0);
   g_isSol  = (StringFind(sym, "SOL") >= 0);
   g_is24x7 = (g_isBtc || g_isEth || g_isSol ||
               StringFind(sym, "BNB") >= 0 || StringFind(sym, "XRP") >= 0 ||
               StringFind(sym, "DOGE") >= 0 || StringFind(sym, "ADA") >= 0 ||
               StringFind(sym, "AVAX") >= 0 || StringFind(sym, "USDT") >= 0);

   double autoPip = g_isXau ? 0.1 :
                    g_isXag ? 0.01 :
                    g_isJpy ? 0.01 :
                    g_isBtc ? 1.0 :
                    g_isEth ? 0.1 :
                    g_isSol ? 0.01 : 0.0001;

   g_pipUnit = (InpPipSizeOverride > 0.0) ? InpPipSizeOverride : autoPip;

   double defaultMaxSlPips = 22.0;
   if(g_isXau)
      defaultMaxSlPips = 70.0;
   else if(g_isXag)
      defaultMaxSlPips = 32.0;
   else if(g_isJpy)
      defaultMaxSlPips = (StringFind(sym, "GBP") >= 0 || StringFind(sym, "EUR") >= 0) ? 32.0 : 28.0;
   else if(g_isBtc)
      defaultMaxSlPips = MathMax(MathMax(90.0, MathRound((refPrice * 0.0018) / g_pipUnit)) + 200.0,
                                 MathRound((refPrice * 0.0075) / g_pipUnit));
   else if(g_isEth)
      defaultMaxSlPips = MathMax(MathMax(35.0, MathRound((refPrice * 0.0020) / g_pipUnit)) + 110.0,
                                 MathRound((refPrice * 0.0080) / g_pipUnit));
   else if(g_is24x7)
      defaultMaxSlPips = MathMax(110.0, MathRound((refPrice * 0.009) / g_pipUnit));
   else
      defaultMaxSlPips = (StringFind(sym, "GBP") >= 0 || StringFind(sym, "EUR") >= 0) ? 24.0 : 22.0;

   double pairRatio = defaultMaxSlPips / 70.0;
   // REVERSE: swap original SL <-> TP distances so original SL becomes reverse TP
   int origSlPips = MathMax(6, (int)MathRound(g_slPipsBase * pairRatio));
   int origTpPips = MathMax(6, (int)MathRound(g_tpPipsBase * pairRatio));
   g_effSlPips = origTpPips;
   g_effTpPips = origSlPips;
   g_slDist    = g_effSlPips * g_pipUnit;
   g_tpDist    = g_effTpPips * g_pipUnit;
  }

//+------------------------------------------------------------------+
//| Helper: Normalize price & lot to broker symbol constraints       |
//+------------------------------------------------------------------+
double NormPrice(double price)
  {
   double tickSize = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_SIZE);
   int digits = (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS);
   if(tickSize > 0.0)
      return NormalizeDouble(MathRound(price / tickSize) * tickSize, digits);
   return NormalizeDouble(price, digits);
  }

double NormLot(double lot)
  {
   double minLot  = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MIN);
   double maxLot  = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MAX);
   double stepLot = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_STEP);
   if(stepLot <= 0.0) stepLot = 0.01;
   double res = MathFloor(lot / stepLot + 1e-9) * stepLot;
   if(res < minLot) res = minLot;
   if(res > maxLot) res = maxLot;
   int volDigits = (stepLot >= 1.0) ? 0 : (stepLot >= 0.1) ? 1 : (stepLot >= 0.01) ? 2 : 3;
   return NormalizeDouble(res, volDigits);
  }

//+------------------------------------------------------------------+
//| Helper: Broker Filling Mode Detection                            |
//+------------------------------------------------------------------+
void ConfigureFillingMode()
  {
   uint mode = (uint)SymbolInfoInteger(_Symbol, SYMBOL_FILLING_MODE);
   if((mode & SYMBOL_FILLING_FOK) == SYMBOL_FILLING_FOK)
      g_trade.SetTypeFilling(ORDER_FILLING_FOK);
   else if((mode & SYMBOL_FILLING_IOC) == SYMBOL_FILLING_IOC)
      g_trade.SetTypeFilling(ORDER_FILLING_IOC);
   else
      g_trade.SetTypeFilling(ORDER_FILLING_RETURN);
  }

//+------------------------------------------------------------------+
//| Helper: Broker Time -> UTC (with Auto US/EU DST)                 |
//+------------------------------------------------------------------+
int NthSundayOfMonth(int year, int month, int nth)
  {
   MqlDateTime dt;
   dt.year = year; dt.mon = month; dt.day = 1;
   dt.hour = 0; dt.min = 0; dt.sec = 0;
   datetime t = StructToTime(dt);
   TimeToStruct(t, dt);
   int daysToSun = (7 - dt.day_of_week) % 7;
   return 1 + daysToSun + (nth - 1) * 7;
  }

int LastSundayOfMonth(int year, int month)
  {
   int daysInMon = 31;
   if(month == 4 || month == 6 || month == 9 || month == 11) daysInMon = 30;
   else if(month == 2)
      daysInMon = ((year % 4 == 0 && year % 100 != 0) || (year % 400 == 0)) ? 29 : 28;
   MqlDateTime dt;
   dt.year = year; dt.mon = month; dt.day = daysInMon;
   dt.hour = 0; dt.min = 0; dt.sec = 0;
   datetime t = StructToTime(dt);
   TimeToStruct(t, dt);
   return daysInMon - dt.day_of_week;
  }

int GetBrokerGmtOffsetHours(datetime brokerTime)
  {
   if(InpDstMode == MS_DST_MANUAL_FIXED)
      return InpBrokerGmtOffsetHr;

   MqlDateTime dt;
   TimeToStruct(brokerTime, dt);
   bool isSummer = false;
   if(InpDstMode == MS_DST_AUTO_US_NYCLOSE)
     {
      int startSun = NthSundayOfMonth(dt.year, 3, 2);
      int endSun   = NthSundayOfMonth(dt.year, 11, 1);
      if(dt.mon > 3 && dt.mon < 11) isSummer = true;
      else if(dt.mon == 3 && dt.day >= startSun) isSummer = true;
      else if(dt.mon == 11 && dt.day < endSun) isSummer = true;
     }
   else // EU DST
     {
      int startSun = LastSundayOfMonth(dt.year, 3);
      int endSun   = LastSundayOfMonth(dt.year, 10);
      if(dt.mon > 3 && dt.mon < 10) isSummer = true;
      else if(dt.mon == 3 && dt.day >= startSun) isSummer = true;
      else if(dt.mon == 10 && dt.day < endSun) isSummer = true;
     }
   return isSummer ? 3 : 2;
  }

datetime BrokerToUtc(datetime brokerTime)
  {
   return brokerTime - GetBrokerGmtOffsetHours(brokerTime) * 3600;
  }

int GetUtcDayKey(datetime utcTime)
  {
   return (int)MathFloor((double)utcTime / 86400.0);
  }

bool IsSessionBlocked(datetime barBrokerTime)
  {
   if(g_is24x7 || g_sessionFilter == MS_SESS_OFF)
      return false;
   MqlDateTime dt;
   TimeToStruct(BrokerToUtc(barBrokerTime), dt);
   bool isRollover = (dt.hour == 21 || dt.hour == 22);
   bool isAsia     = (dt.hour >= 0 && dt.hour <= 6);
   if(isRollover) return true;
   if(g_sessionFilter == MS_SESS_SKIP_ASIA && isAsia) return true;
   return false;
  }

double GetCurrentSpreadPips()
  {
   double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
   double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
   if(g_pipUnit <= 0.0) return 0.0;
   return MathMax(0.0, (ask - bid) / g_pipUnit);
  }

//+------------------------------------------------------------------+
//| Helper: Check Own Active Position & Pending Order                |
//+------------------------------------------------------------------+
bool HasOwnOpenPosition(ulong &ticketOut, int &dirOut, double &openOut, double &slOut, double &tpOut)
  {
   ticketOut = 0; dirOut = 0; openOut = 0.0; slOut = 0.0; tpOut = 0.0;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      ulong tk = PositionGetTicket(i);
      if(tk == 0) continue;
      if(PositionGetString(POSITION_SYMBOL) != _Symbol) continue;
      if((ulong)PositionGetInteger(POSITION_MAGIC) != InpMagicNumber) continue;
      ticketOut = tk;
      long ptype = PositionGetInteger(POSITION_TYPE);
      dirOut  = (ptype == POSITION_TYPE_BUY) ? 1 : -1;
      openOut = PositionGetDouble(POSITION_PRICE_OPEN);
      slOut   = PositionGetDouble(POSITION_SL);
      tpOut   = PositionGetDouble(POSITION_TP);
      return true;
     }
   return false;
  }

bool HasOwnPendingOrder(ulong &ticketOut, int &dirOut, double &entryOut, double &tpOut)
  {
   ticketOut = 0; dirOut = 0; entryOut = 0.0; tpOut = 0.0;
   for(int i = OrdersTotal() - 1; i >= 0; i--)
     {
      ulong tk = OrderGetTicket(i);
      if(tk == 0) continue;
      if(OrderGetString(ORDER_SYMBOL) != _Symbol) continue;
      if((ulong)OrderGetInteger(ORDER_MAGIC) != InpMagicNumber) continue;
      ticketOut = tk;
      long otype = OrderGetInteger(ORDER_TYPE);
      dirOut   = (otype == ORDER_TYPE_BUY_LIMIT || otype == ORDER_TYPE_BUY_STOP) ? 1 : -1;
      entryOut = OrderGetDouble(ORDER_PRICE_OPEN);
      tpOut    = OrderGetDouble(ORDER_TP);
      return true;
     }
   return false;
  }

int BarsElapsedSince(datetime pastBarTime)
  {
   if(pastBarTime <= 0) return 999999;
   int shift = iBarShift(_Symbol, _Period, pastBarTime, false);
   if(shift < 0) return 999999;
   return shift;
  }

//+------------------------------------------------------------------+
//| Helper: Sync Today's UTC Daily Net R from MT5 History            |
//+------------------------------------------------------------------+
void SyncTodayDailyNetRFromHistory()
  {
   datetime utcNow = BrokerToUtc(TimeCurrent());
   int curDay = GetUtcDayKey(utcNow);
   g_trackedUtcDay   = curDay;
   g_dailyNetR       = 0.0;
   g_dailyCapCounted = false;

   datetime fromTime = TimeCurrent() - 48 * 3600;
   if(!HistorySelect(fromTime, TimeCurrent() + 60)) return;
   int total = HistoryDealsTotal();
   for(int i = 0; i < total; i++)
     {
      ulong dticket = HistoryDealGetTicket(i);
      if(dticket == 0) continue;
      if(HistoryDealGetString(dticket, DEAL_SYMBOL) != _Symbol) continue;
      if((ulong)HistoryDealGetInteger(dticket, DEAL_MAGIC) != InpMagicNumber) continue;
      long entry = HistoryDealGetInteger(dticket, DEAL_ENTRY);
      if(entry != DEAL_ENTRY_OUT && entry != DEAL_ENTRY_INOUT) continue;

      datetime dealTime = (datetime)HistoryDealGetInteger(dticket, DEAL_TIME);
      if(GetUtcDayKey(BrokerToUtc(dealTime)) != curDay) continue;

      double profit = HistoryDealGetDouble(dticket, DEAL_PROFIT)
                    + HistoryDealGetDouble(dticket, DEAL_SWAP)
                    + HistoryDealGetDouble(dticket, DEAL_COMMISSION);
      double vol = HistoryDealGetDouble(dticket, DEAL_VOLUME);
      double tickVal  = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_VALUE);
      double tickSize = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_SIZE);
      double estRiskUsd = (tickSize > 0.0 && tickVal > 0.0 && g_slDist > 0.0 && vol > 0.0)
                          ? (g_slDist / tickSize) * tickVal * vol
                          : 0.0;
      if(estRiskUsd > 0.0)
         g_dailyNetR += profit / estRiskUsd;
     }
   if(g_maxDailyLossR > 0 && g_dailyNetR <= -(double)g_maxDailyLossR)
     {
      g_dailyCapCounted = true;
      g_dailyCapDays++;
     }
  }

//+------------------------------------------------------------------+
//| Helper: Auto-BE at +65% TP                                       |
//+------------------------------------------------------------------+
void ManageAutoBreakeven()
  {
   if(!g_autoBe65) return;
   ulong tk = 0; int dir = 0; double openPx = 0.0, sl = 0.0, tp = 0.0;
   if(!HasOwnOpenPosition(tk, dir, openPx, sl, tp)) return;
   if(tp <= 0.0) return;

   bool isBuy = (dir == 1);
   double tpMove = MathAbs(tp - openPx);
   if(tpMove <= 0.0) return;

   double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
   double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
   double curPx = isBuy ? bid : ask;
   double beTrigger = isBuy ? (openPx + tpMove * 0.65) : (openPx - tpMove * 0.65);

   bool reached = isBuy ? (curPx >= beTrigger) : (curPx <= beTrigger);
   if(!reached) return;

   double beLevel = NormPrice(openPx);
   bool alreadyBe = isBuy ? (sl >= beLevel - _Point * 0.5) : (sl > 0.0 && sl <= beLevel + _Point * 0.5);
   if(alreadyBe) return;

   double stopLvl = (double)SymbolInfoInteger(_Symbol, SYMBOL_TRADE_STOPS_LEVEL) * _Point;
   double freezeLvl = (double)SymbolInfoInteger(_Symbol, SYMBOL_TRADE_FREEZE_LEVEL) * _Point;
   double minGap = MathMax(stopLvl, freezeLvl);

   bool safe = isBuy ? (bid - beLevel > minGap) : (beLevel - ask > minGap);
   if(!safe) return;

   if(g_trade.PositionModify(tk, beLevel, tp))
      g_lastAction = "Auto-BE moved SL to entry";
  }

//+------------------------------------------------------------------+
//| Helper: Manage Pending LIMIT Expiry (2 bars or TP runaway)       |
//+------------------------------------------------------------------+
void ManagePendingLimitOnNewBar()
  {
   ulong tk = 0; int dir = 0; double entryPx = 0.0, tpPx = 0.0;
   if(!HasOwnPendingOrder(tk, dir, entryPx, tpPx))
     {
      g_pendingTicket = 0;
      g_pendingBarsWaited = 0;
      return;
     }

   if(tk != g_pendingTicket)
     {
      g_pendingTicket = tk;
      g_pendingDir    = dir;
      g_pendingEntry  = entryPx;
      g_pendingTp     = tpPx;
      g_pendingPlacedBarTime = iTime(_Symbol, _Period, 1);
      g_pendingBarsWaited = 0;
     }

   g_pendingBarsWaited++;
   double h1 = iHigh(_Symbol, _Period, 1);
   double l1 = iLow(_Symbol, _Period, 1);
   double spreadPx = MathMax(0.0, SymbolInfoDouble(_Symbol, SYMBOL_ASK) - SymbolInfoDouble(_Symbol, SYMBOL_BID));

   bool isBuy = (dir == 1);
   bool ranAway = isBuy ? (tpPx > 0.0 && h1 >= tpPx) : (tpPx > 0.0 && (l1 + spreadPx) <= tpPx);
   bool expired = (g_pendingBarsWaited >= MathMax(1, InpLimitExpiryBars));

   if(ranAway || expired)
     {
      if(g_trade.OrderDelete(tk))
        {
         g_expired++;
         g_lastAction = ranAway ? "R-Stop cancelled (TP ran away)" : "R-Stop expired (" + IntegerToString(InpLimitExpiryBars) + " bars)";
         g_pendingTicket = 0;
         g_pendingBarsWaited = 0;
        }
     }
  }

//+------------------------------------------------------------------+
//| Helper: Draw Minimal Monochrome On-Chart HUD                     |
//+------------------------------------------------------------------+
void HudRect(string name, int x, int y, int w, int h, color bg, color brd)
  {
   string id = MS_HUD_PREFIX + name;
   if(ObjectFind(0, id) < 0)
      ObjectCreate(0, id, OBJ_RECTANGLE_LABEL, 0, 0, 0);
   ObjectSetInteger(0, id, OBJPROP_CORNER, CORNER_LEFT_UPPER);
   ObjectSetInteger(0, id, OBJPROP_XDISTANCE, x);
   ObjectSetInteger(0, id, OBJPROP_YDISTANCE, y);
   ObjectSetInteger(0, id, OBJPROP_XSIZE, w);
   ObjectSetInteger(0, id, OBJPROP_YSIZE, h);
   ObjectSetInteger(0, id, OBJPROP_BGCOLOR, bg);
   ObjectSetInteger(0, id, OBJPROP_COLOR, brd);
   ObjectSetInteger(0, id, OBJPROP_BORDER_TYPE, BORDER_FLAT);
   ObjectSetInteger(0, id, OBJPROP_SELECTABLE, false);
   ObjectSetInteger(0, id, OBJPROP_HIDDEN, true);
  }

void HudLabel(string name, int x, int y, string text, color clr, int fontSize = 8, bool rightAlign = false)
  {
   string id = MS_HUD_PREFIX + name;
   if(ObjectFind(0, id) < 0)
      ObjectCreate(0, id, OBJ_LABEL, 0, 0, 0);
   ObjectSetInteger(0, id, OBJPROP_CORNER, CORNER_LEFT_UPPER);
   ObjectSetInteger(0, id, OBJPROP_ANCHOR, rightAlign ? ANCHOR_RIGHT_UPPER : ANCHOR_LEFT_UPPER);
   ObjectSetInteger(0, id, OBJPROP_XDISTANCE, x);
   ObjectSetInteger(0, id, OBJPROP_YDISTANCE, y);
   ObjectSetString(0, id, OBJPROP_TEXT, text);
   ObjectSetString(0, id, OBJPROP_FONT, "Consolas");
   ObjectSetInteger(0, id, OBJPROP_FONTSIZE, fontSize);
   ObjectSetInteger(0, id, OBJPROP_COLOR, clr);
   ObjectSetInteger(0, id, OBJPROP_SELECTABLE, false);
   ObjectSetInteger(0, id, OBJPROP_HIDDEN, true);
  }

void DeleteHud()
  {
   ObjectsDeleteAll(0, MS_HUD_PREFIX);
  }

void UpdateHud()
  {
   if(!InpShowHud)
     {
      DeleteHud();
      return;
     }
   int x = 14, y = 26, w = 278, h = 152;
   color bg     = C'12,15,20';
   color hdrBg  = C'22,26,34';
   color brd    = C'38,44,54';
   color accent = C'225,29,72';
   color muted  = C'148,163,184';
   color white  = C'241,245,249';
   color green  = C'5,150,105';
   color red    = C'225,29,72';

   ulong pTk = 0, oTk = 0; int pDir = 0, oDir = 0; double pOp = 0, pSl = 0, pTp = 0, oEn = 0, oTp = 0;
   bool hasPos = HasOwnOpenPosition(pTk, pDir, pOp, pSl, pTp);
   bool hasOrd = HasOwnPendingOrder(oTk, oDir, oEn, oTp);
   double curSpr = GetCurrentSpreadPips();
   bool blockedCap = (g_maxDailyLossR > 0 && g_dailyNetR <= -(double)g_maxDailyLossR);
   bool blockedSess = IsSessionBlocked(TimeCurrent());
   bool blockedSpr = (InpMaxSpreadPips > 0.0 && curSpr > InpMaxSpreadPips);

   string statusTxt = "SCANNING";
   color statusClr  = muted;
   if(hasPos)      { statusTxt = (pDir == 1) ? "RUNNING BUY" : "RUNNING SELL"; statusClr = accent; }
   else if(hasOrd) { statusTxt = (oDir == 1) ? "STOP BUY" : "STOP SELL";       statusClr = accent; }
   else if(blockedCap)  { statusTxt = "DAILY CAP";    statusClr = red; }
   else if(blockedSess) { statusTxt = "SESSION WAIT"; statusClr = muted; }
   else if(blockedSpr)  { statusTxt = "SPREAD CAP";   statusClr = red; }

   int dec = g_wins + g_losses;
   string wrTxt = (dec > 0) ? DoubleToString(((double)g_wins / (double)dec) * 100.0, 1) + "%" : "—";
   color pnlClr = (g_netUsd > 0.0) ? green : (g_netUsd < 0.0) ? red : muted;
   string signUsd = (g_netUsd >= 0.0) ? "+" : "-";
   string signR   = (g_netR >= 0.0) ? "+" : "";
   string signDR  = (g_dailyNetR >= 0.0) ? "+" : "";
   string modeTag = (g_entryMode == MS_ENTRY_RETEST_LIMIT && InpRevLimitMode == MSR_MIRROR_STOP) ? "R-STOP" : "R-MKT";

   HudRect("BG", x, y, w, h, bg, brd);
   HudRect("HDR", x, y, w, 24, hdrBg, brd);
   HudLabel("T0", x + 8, y + 6, "TV REV · " + g_profileTag, white, 8, false);
   HudLabel("T1", x + w - 8, y + 6, _Symbol + " " + IntegerToString(g_effSlPips) + "/" + IntegerToString(g_effTpPips) + "p " + modeTag, accent, 8, true);

   int ry = y + 32;
   HudLabel("L1", x + 8, ry, "Status / Spread", muted, 8, false);
   HudLabel("V1", x + w - 8, ry, statusTxt + " (" + DoubleToString(curSpr, 1) + "p)", statusClr, 8, true); ry += 18;

   HudLabel("L2", x + 8, ry, "Win Rate", muted, 8, false);
   HudLabel("V2", x + w - 8, ry, wrTxt + " (" + IntegerToString(g_wins) + "W/" + IntegerToString(g_losses) + "L/" + IntegerToString(g_bes) + "BE)", white, 8, true); ry += 18;

   HudLabel("L3", x + 8, ry, "Net Profit (" + DoubleToString(NormLot(g_lotSize), 2) + "L)", muted, 8, false);
   HudLabel("V3", x + w - 8, ry, signUsd + "$" + DoubleToString(MathAbs(g_netUsd), 2) + " (" + signR + DoubleToString(g_netR, 2) + "R)", pnlClr, 8, true); ry += 18;

   HudLabel("L4", x + 8, ry, "Daily Net R / Cap", muted, 8, false);
   string capStr = (g_maxDailyLossR > 0) ? ("-" + IntegerToString(g_maxDailyLossR) + "R") : "OFF";
   HudLabel("V4", x + w - 8, ry, signDR + DoubleToString(g_dailyNetR, 2) + "R / " + capStr, (g_dailyNetR < 0 ? red : muted), 8, true); ry += 18;

   HudLabel("L5", x + 8, ry, "Expired / Skipped", muted, 8, false);
   HudLabel("V5", x + w - 8, ry, IntegerToString(g_expired) + " / " + IntegerToString(g_skipped), muted, 8, true); ry += 18;

   HudLabel("L6", x + 8, ry, "Last:", muted, 8, false);
   string shortAct = (StringLen(g_lastAction) > 30) ? StringSubstr(g_lastAction, 0, 30) : g_lastAction;
   HudLabel("V6", x + w - 8, ry, shortAct, white, 7, true);
  }

//+------------------------------------------------------------------+
//| Trade Execution Helper (Strict 1-Position Broker-Safe)           |
//+------------------------------------------------------------------+
void ExecuteSetup(int dir, string setupLabel, double ema8_1)
  {
   bool isBuy = (dir == 1);
   double lot = NormLot(g_lotSize);
   double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
   double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
   double stopLvl = (double)SymbolInfoInteger(_Symbol, SYMBOL_TRADE_STOPS_LEVEL) * _Point;

   double curSpr = GetCurrentSpreadPips();
   if(InpMaxSpreadPips > 0.0 && curSpr > InpMaxSpreadPips)
     {
      g_skipped++;
      g_lastAction = "Skip spread " + DoubleToString(curSpr, 1) + "p";
      return;
     }

   string cmt = "TV_REV_" + ((InpProfile == MS_PROFILE_V1) ? "V1_" : "V2_") + setupLabel;
   ConfigureFillingMode();

   bool useMarket = (g_entryMode == MS_ENTRY_MARKET || InpRevLimitMode == MSR_FADE_MARKET);
   if(useMarket)
     {
      // Realistic MARKET fill at bar[0] Open / live quote (Ask for BUY, Bid for SELL)
      double fillRef = isBuy ? ask : bid;
      double slPx = NormPrice(isBuy ? (fillRef - g_slDist) : (fillRef + g_slDist));
      double tpPx = NormPrice(isBuy ? (fillRef + g_tpDist) : (fillRef - g_tpDist));

      if(isBuy && (bid - slPx <= stopLvl || tpPx - ask <= stopLvl))
        {
         g_skipped++;
         g_lastAction = "Skip SL/TP < broker stops";
         return;
        }
      if(!isBuy && (slPx - ask <= stopLvl || bid - tpPx <= stopLvl))
        {
         g_skipped++;
         g_lastAction = "Skip SL/TP < broker stops";
         return;
        }

      bool ok = isBuy
                ? g_trade.Buy(lot, _Symbol, 0.0, slPx, tpPx, cmt)
                : g_trade.Sell(lot, _Symbol, 0.0, slPx, tpPx, cmt);
      if(ok)
        {
         g_lastPosDir       = dir;
         g_lastPosOpenPrice = g_trade.ResultPrice();
         g_lastPosSlDist    = g_slDist;
         double tickVal  = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_VALUE);
         double tickSize = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_SIZE);
         g_lastPosRiskUsd   = (tickSize > 0.0 && tickVal > 0.0) ? (g_slDist / tickSize) * tickVal * lot : 0.0;
         g_lastAction = (isBuy ? "REV BUY M " : "REV SEL M ") + setupLabel;
        }
      else
        {
         g_skipped++;
         g_lastAction = "MKT err " + IntegerToString(g_trade.ResultRetcode());
        }
     }
   else
     {
      // EXACT REVERSE of original RETEST_LIMIT:
      // Original BUY LIMIT sat below close[1] -> Reversed SELL STOP sits at exact same level below Bid!
      // Original SELL LIMIT sat above close[1] -> Reversed BUY STOP sits at exact same level above Ask!
      double c1 = iClose(_Symbol, _Period, 1);
      double rawMidDisc = (c1 + ema8_1) * 0.5;
      double rawEntry = isBuy
                        ? MathMax(c1 + g_pipUnit * 0.5, rawMidDisc)
                        : MathMin(c1 - g_pipUnit * 0.5, rawMidDisc);
      double entryPx = NormPrice(rawEntry);
      double slPx    = NormPrice(isBuy ? (entryPx - g_slDist) : (entryPx + g_slDist));
      double tpPx    = NormPrice(isBuy ? (entryPx + g_tpDist) : (entryPx - g_tpDist));

      bool canStop = isBuy ? (entryPx >= ask + stopLvl + _Point)
                           : (entryPx <= bid - stopLvl - _Point);
      if(!canStop)
        {
         g_skipped++;
         g_lastAction = "Skip R-STOP (price passed)";
         return;
        }

      // Use ORDER_TIME_GTC + EA-managed exact bar expiry (works on 100% of brokers)
      bool ok = isBuy
                ? g_trade.BuyStop(lot, entryPx, _Symbol, slPx, tpPx, ORDER_TIME_GTC, 0, cmt)
                : g_trade.SellStop(lot, entryPx, _Symbol, slPx, tpPx, ORDER_TIME_GTC, 0, cmt);
      if(ok)
        {
         g_pendingTicket        = g_trade.ResultOrder();
         g_pendingDir           = dir;
         g_pendingEntry         = entryPx;
         g_pendingTp            = tpPx;
         g_pendingPlacedBarTime = iTime(_Symbol, _Period, 1);
         g_pendingBarsWaited    = 0;
         g_lastPosDir           = dir;
         g_lastPosOpenPrice     = entryPx;
         g_lastPosSlDist        = g_slDist;
         double tickVal  = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_VALUE);
         double tickSize = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_SIZE);
         g_lastPosRiskUsd       = (tickSize > 0.0 && tickVal > 0.0) ? (g_slDist / tickSize) * tickVal * lot : 0.0;
         g_lastAction = (isBuy ? "REV BUY S " : "REV SEL S ") + setupLabel;
        }
      else
        {
         g_skipped++;
         g_lastAction = "STP err " + IntegerToString(g_trade.ResultRetcode());
        }
     }
  }

//+------------------------------------------------------------------+
//| Closed-Bar Setup Scanner (Exact Parity with TS & Pine v5)        |
//+------------------------------------------------------------------+
void ScanClosedBarForSetup()
  {
   // Need sufficient history
   if(iBars(_Symbol, _Period) < MS_WARMUP_BARS + 10) return;

   double ema8[6], ema21[6], ema50[6], atr[6];
   ArraySetAsSeries(ema8, true);
   ArraySetAsSeries(ema21, true);
   ArraySetAsSeries(ema50, true);
   ArraySetAsSeries(atr, true);

   if(CopyBuffer(g_hEma8,  0, 0, 6, ema8)  < 6) return;
   if(CopyBuffer(g_hEma21, 0, 0, 6, ema21) < 6) return;
   if(CopyBuffer(g_hEma50, 0, 0, 6, ema50) < 6) return;
   if(CopyBuffer(g_hAtr14, 0, 0, 6, atr)   < 6) return;

   // Track EMA8/EMA21 crossover on closed bar [1]
   bool crossUp   = (ema8[1] > ema21[1] && ema8[2] <= ema21[2]);
   bool crossDown = (ema8[1] < ema21[1] && ema8[2] >= ema21[2]);
   datetime bar1Time = iTime(_Symbol, _Period, 1);
   if(crossUp || crossDown)
      g_lastEmaCrossBarTime = bar1Time;

   // Strictly 1 active position/pending order at a time
   ulong pTk = 0, oTk = 0; int pDir = 0, oDir = 0; double pOp = 0, pSl = 0, pTp = 0, oEn = 0, oTp = 0;
   if(HasOwnOpenPosition(pTk, pDir, pOp, pSl, pTp) || HasOwnPendingOrder(oTk, oDir, oEn, oTp))
      return;

   // Do not scan the exact bar where the previous trade closed (matches i > activeTradeEndIdx)
   if(g_lastClosedBarTime > 0 && bar1Time <= g_lastClosedBarTime)
      return;

   // UTC Day Rollover Check
   int curDay = GetUtcDayKey(BrokerToUtc(bar1Time));
   if(curDay != g_trackedUtcDay)
     {
      g_trackedUtcDay   = curDay;
      g_dailyNetR       = 0.0;
      g_dailyCapCounted = false;
     }

   if(g_maxDailyLossR > 0 && g_dailyNetR <= -(double)g_maxDailyLossR)
      return;

   if(IsSessionBlocked(bar1Time))
      return;

   double o1 = iOpen(_Symbol, _Period, 1);
   double h1 = iHigh(_Symbol, _Period, 1);
   double l1 = iLow(_Symbol, _Period, 1);
   double c1 = iClose(_Symbol, _Period, 1);
   double h2 = iHigh(_Symbol, _Period, 2);
   double l2 = iLow(_Symbol, _Period, 2);
   double h3 = iHigh(_Symbol, _Period, 3);
   double l3 = iLow(_Symbol, _Period, 3);
   double h4 = iHigh(_Symbol, _Period, 4);
   double l4 = iLow(_Symbol, _Period, 4);

   double atr1 = atr[1];
   double e8_1 = ema8[1], e8_2 = ema8[2], e8_3 = ema8[3], e8_4 = ema8[4];
   double e21_1 = ema21[1], e21_2 = ema21[2], e21_3 = ema21[3], e21_4 = ema21[4];
   double e50_1 = ema50[1];

   double emaGap = MathAbs(e8_1 - e21_1);
   if(g_chopFilter && emaGap < atr1 * 0.20)
      return;

   double span = h1 - l1;
   double minSpan = MathMax(g_pipUnit * 4.0, atr1 * 0.35);
   double maxSpan = MathMax(atr1 * 2.4, g_tpDist * 1.6);
   if(span < minSpan || span > maxSpan || span <= 0.0)
      return;

   bool bullMacro = !g_macroEma50 || (c1 > e50_1 && e21_1 > e50_1);
   bool bearMacro = !g_macroEma50 || (c1 < e50_1 && e21_1 < e50_1);
   bool bullTrend = (e8_1 > e21_1 && e8_1 > e8_3 && c1 > e21_1 && bullMacro);
   bool bearTrend = (e8_1 < e21_1 && e8_1 < e8_3 && c1 < e21_1 && bearMacro);

   double body             = MathAbs(c1 - o1);
   double closePosFromLow  = (c1 - l1) / span;
   double closePosFromHigh = (h1 - c1) / span;
   double lowerWickPct     = (MathMin(o1, c1) - l1) / span;
   double upperWickPct     = (h1 - MathMax(o1, c1)) / span;

   int    detectedType = 0; // 1=PULLBACK, 2=STEP_UP, 3=RECLAIM
   int    detectedDir  = 0; // 1=BUY, -1=SELL
   string setupLabel   = "";

   // Priority 1: Reclaim (fresh EMA8/21 cross or 3-bar sweep snapback)
   if(g_enReclaim)
     {
      bool freshBullCross = (e8_1 > e21_1 && e8_1 > e8_2 && c1 > e8_1 && c1 > o1 && closePosFromLow >= 0.45 &&
                             (!g_macroEma50 || c1 > e50_1) &&
                             (e8_2 <= e21_2 || e8_3 <= e21_3 || e8_4 <= e21_4));
      double minPrev3Low = MathMin(l2, MathMin(l3, l4));
      bool bullSweepSnap = (bullTrend && l1 < minPrev3Low && lowerWickPct >= 0.30 && closePosFromLow >= 0.60 && c1 > e8_1);

      bool freshBearCross = (e8_1 < e21_1 && e8_1 < e8_2 && c1 < e8_1 && c1 < o1 && closePosFromHigh >= 0.45 &&
                             (!g_macroEma50 || c1 < e50_1) &&
                             (e8_2 >= e21_2 || e8_3 >= e21_3 || e8_4 >= e21_4));
      double maxPrev3High = MathMax(h2, MathMax(h3, h4));
      bool bearSweepSnap = (bearTrend && h1 > maxPrev3High && upperWickPct >= 0.30 && closePosFromHigh >= 0.60 && c1 < e8_1);

      if(freshBullCross || bullSweepSnap)       { detectedType = 3; detectedDir = 1;  setupLabel = "Reclaim"; }
      else if(freshBearCross || bearSweepSnap)  { detectedType = 3; detectedDir = -1; setupLabel = "Reclaim"; }
     }

   // Priority 2: EMA8 Micro-Pullback
   if(detectedType == 0 && g_enPullback)
     {
      bool bullPull = (bullTrend && l1 <= e8_1 + atr1 * 0.15 && c1 > e8_1 && c1 > o1 && closePosFromLow >= 0.45);
      bool bearPull = (bearTrend && h1 >= e8_1 - atr1 * 0.15 && c1 < e8_1 && c1 < o1 && closePosFromHigh >= 0.45);
      if(bullPull)      { detectedType = 1; detectedDir = 1;  setupLabel = "Pullback"; }
      else if(bearPull) { detectedType = 1; detectedDir = -1; setupLabel = "Pullback"; }
     }

   // Priority 3: Step-Up Continuation Breakout
   if(detectedType == 0 && g_enStepUp)
     {
      bool bullStep = (bullTrend && c1 > h2 && body >= span * 0.45 && closePosFromLow >= 0.70 && (c1 - e8_1) <= atr1 * g_stepUpAtr);
      bool bearStep = (bearTrend && c1 < l2 && body >= span * 0.45 && closePosFromHigh >= 0.70 && (e8_1 - c1) <= atr1 * g_stepUpAtr);
      if(bullStep)      { detectedType = 2; detectedDir = 1;  setupLabel = "StepUp"; }
      else if(bearStep) { detectedType = 2; detectedDir = -1; setupLabel = "StepUp"; }
     }

   if(detectedType == 0 || detectedDir == 0)
      return;

   // Cooldown & consecutive-loss anti-chop checks (exact parity with i - activeTradeEndIdx)
   int barsSinceClose = (g_lastClosedBarTime > 0) ? (BarsElapsedSince(g_lastClosedBarTime) - 1) : 9999;

   if(g_lastClosedStatus == 1 && barsSinceClose == 1)
     {
      bool steppedEnough = (g_lastClosedPrice > 0.0 && MathAbs(c1 - g_lastClosedPrice) >= g_tpDist * 0.25);
      if(detectedType == 2 && !steppedEnough)
         return;
     }

   if(g_lastClosedStatus == -1)
     {
      if(barsSinceClose <= g_cooldownSlBars)
         return;
      if(g_consecSameSideLosses >= 2 && g_lastLossDir == -detectedDir)
        {
         bool hadCrossAfterLoss = (g_lastEmaCrossBarTime > g_lastClosedBarTime);
         if(!hadCrossAfterLoss && barsSinceClose <= MathMax(g_cooldownSlBars, 4))
            return;
        }
     }

   // REVERSE SIGNAL DIRECTION: BUY <-> SELL (SL <-> TP already swapped in ResolvePairSpec)
   int revDir = -detectedDir;
   ExecuteSetup(revDir, setupLabel, e8_1);
  }

//+------------------------------------------------------------------+
//| Expert initialization function                                   |
//+------------------------------------------------------------------+
int OnInit()
  {
   ResolveProfileSettings();
   double refPx = SymbolInfoDouble(_Symbol, SYMBOL_BID);
   if(refPx <= 0.0) refPx = iClose(_Symbol, _Period, 0);
   ResolvePairSpec(refPx);

   g_trade.SetExpertMagicNumber(InpMagicNumber);
   g_trade.SetDeviationInPoints(InpSlippagePoints);
   ConfigureFillingMode();

   g_hEma8  = iMA(_Symbol, _Period, 8,  0, MODE_EMA, PRICE_CLOSE);
   g_hEma21 = iMA(_Symbol, _Period, 21, 0, MODE_EMA, PRICE_CLOSE);
   g_hEma50 = iMA(_Symbol, _Period, 50, 0, MODE_EMA, PRICE_CLOSE);
   g_hAtr14 = iATR(_Symbol, _Period, 14);

   if(g_hEma8 == INVALID_HANDLE || g_hEma21 == INVALID_HANDLE ||
      g_hEma50 == INVALID_HANDLE || g_hAtr14 == INVALID_HANDLE)
     {
      Print("[TV MicroStep REVERSE] Failed to create EMA/ATR handles.");
      return INIT_FAILED;
     }

   g_lastBarTime = iTime(_Symbol, _Period, 0);
   SyncTodayDailyNetRFromHistory();
   UpdateHud();
   PrintFormat("[TV MicroStep REVERSE] Init %s | %s | REV SL/TP=%d/%dp | Mode=%s | Lot=%.2f",
               g_profileTag, _Symbol, g_effSlPips, g_effTpPips,
               (g_entryMode == MS_ENTRY_RETEST_LIMIT ? "LIMIT" : "MARKET"),
               NormLot(g_lotSize));
   return INIT_SUCCEEDED;
  }

//+------------------------------------------------------------------+
//| Expert deinitialization function                                 |
//+------------------------------------------------------------------+
void OnDeinit(const int reason)
  {
   if(g_hEma8  != INVALID_HANDLE) IndicatorRelease(g_hEma8);
   if(g_hEma21 != INVALID_HANDLE) IndicatorRelease(g_hEma21);
   if(g_hEma50 != INVALID_HANDLE) IndicatorRelease(g_hEma50);
   if(g_hAtr14 != INVALID_HANDLE) IndicatorRelease(g_hAtr14);
   DeleteHud();
  }

//+------------------------------------------------------------------+
//| Trade Transaction Listener (Real Deal Accounting)                |
//+------------------------------------------------------------------+
void OnTradeTransaction(const MqlTradeTransaction &trans,
                        const MqlTradeRequest &request,
                        const MqlTradeResult &result)
  {
   if(trans.type != TRADE_TRANSACTION_DEAL_ADD) return;
   ulong dticket = trans.deal;
   if(dticket == 0 || !HistoryDealSelect(dticket)) return;
   if(HistoryDealGetString(dticket, DEAL_SYMBOL) != _Symbol) return;
   if((ulong)HistoryDealGetInteger(dticket, DEAL_MAGIC) != InpMagicNumber) return;

   long entry = HistoryDealGetInteger(dticket, DEAL_ENTRY);
   if(entry == DEAL_ENTRY_IN)
     {
      // Record real fill price for BE/R tracking
      g_lastPosOpenPrice = HistoryDealGetDouble(dticket, DEAL_PRICE);
      long dtype = HistoryDealGetInteger(dticket, DEAL_TYPE);
      g_lastPosDir = (dtype == DEAL_TYPE_BUY) ? 1 : -1;
      double vol = HistoryDealGetDouble(dticket, DEAL_VOLUME);
      double tickVal  = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_VALUE);
      double tickSize = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_SIZE);
      g_lastPosSlDist  = g_slDist;
      g_lastPosRiskUsd = (tickSize > 0.0 && tickVal > 0.0) ? (g_slDist / tickSize) * tickVal * vol : 0.0;
      g_pendingTicket  = 0;
      g_pendingBarsWaited = 0;
      return;
     }

   if(entry != DEAL_ENTRY_OUT && entry != DEAL_ENTRY_INOUT) return;

   datetime curDealTime = (datetime)HistoryDealGetInteger(dticket, DEAL_TIME);
   int dealUtcDay = GetUtcDayKey(BrokerToUtc(curDealTime));
   if(dealUtcDay != g_trackedUtcDay)
     {
      g_trackedUtcDay   = dealUtcDay;
      g_dailyNetR       = 0.0;
      g_dailyCapCounted = false;
     }

   double closePx = HistoryDealGetDouble(dticket, DEAL_PRICE);
   double profit  = HistoryDealGetDouble(dticket, DEAL_PROFIT)
                  + HistoryDealGetDouble(dticket, DEAL_SWAP)
                  + HistoryDealGetDouble(dticket, DEAL_COMMISSION);
   double tradeR  = (g_lastPosRiskUsd > 0.0) ? (profit / g_lastPosRiskUsd) : 0.0;

   g_netUsd      += profit;
   g_netR        += tradeR;
   g_dailyNetR   += tradeR;
   g_lastClosedBarTime = iTime(_Symbol, _Period, 0);
   g_lastClosedPrice   = closePx;
   g_lastClosedDir     = g_lastPosDir;

   double beTol = MathMax(0.5, g_lastPosRiskUsd * 0.08);
   if(profit > beTol)
     {
      g_wins++;
      g_lastClosedStatus     = 1;
      g_consecSameSideLosses = 0;
      g_lastLossDir          = 0;
      g_lastAction = "WIN +$" + DoubleToString(profit, 2);
     }
   else if(profit < -beTol)
     {
      g_losses++;
      g_lastClosedStatus = -1;
      if(g_lastLossDir == g_lastPosDir) g_consecSameSideLosses++;
      else g_consecSameSideLosses = 1;
      g_lastLossDir = g_lastPosDir;
      g_lastAction = "SL -$" + DoubleToString(MathAbs(profit), 2);
     }
   else
     {
      g_bes++;
      g_lastClosedStatus = 2;
      g_lastAction = "BE $" + DoubleToString(profit, 2);
     }

   if(g_maxDailyLossR > 0 && g_dailyNetR <= -(double)g_maxDailyLossR && !g_dailyCapCounted)
     {
      g_dailyCapCounted = true;
      g_dailyCapDays++;
     }
  }

//+------------------------------------------------------------------+
//| Expert tick function                                             |
//+------------------------------------------------------------------+
void OnTick()
  {
   ManageAutoBreakeven();

   datetime curBarTime = iTime(_Symbol, _Period, 0);
   if(curBarTime != g_lastBarTime)
     {
      g_lastBarTime = curBarTime;
      ManagePendingLimitOnNewBar();
      ScanClosedBarForSetup();
     }

   UpdateHud();
  }
//+------------------------------------------------------------------+
