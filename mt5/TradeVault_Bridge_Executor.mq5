//+------------------------------------------------------------------+
//|                                  TradeVault_Bridge_Executor.mq5  |
//|      TradeVault Opsi 2: App (Master) -> Server -> MT5 Executor   |
//|  Menarik sinyal live dari server TradeVault via WebRequest       |
//|  dan langsung mengeksekusinya di MT5 sesuai aturan App.          |
//|  - Tidak menghitung ulang SMC/SNR di MT5 (100% ikut App).        |
//|  - Anti-duplikasi ID sinyal, toleransi drift, & Auto-BE lokal.   |
//+------------------------------------------------------------------+
#property copyright "TradeVault"
#property version   "1.00"
#property description "TradeVault Bridge Executor EA (Option 2: Execute App signals on MT5)"

#include <Trade\Trade.mqh>

enum ENUM_BRIDGE_LOT_MODE
  {
   BLOT_APP_SIGNAL = 0, // Ikuti Lot dari App
   BLOT_FIXED      = 1, // Lot Tetap (InpFixedLot)
   BLOT_RISK_PCT   = 2  // Risiko % Equity per Trade
  };

//--- Inputs
input group "=== 1. KONEKSI SERVER BRIDGE ==="
input string               InpServerUrl           = "";           // URL Server TradeVault (tanpa slash akhir)
input string               InpBridgeToken         = "";           // Token Bridge (sama dengan di App)
input string               InpSignalSymbol        = "";           // Simbol App (kosong = otomatis dari chart)
input int                  InpPollSeconds         = 3;            // Interval cek sinyal (detik, min 2)

input group "=== 2. LOT & EKSEKUSI ==="
input ENUM_BRIDGE_LOT_MODE InpLotMode             = BLOT_FIXED;   // Mode Lot
input double               InpFixedLot            = 0.10;         // Lot Tetap (jika BLOT_FIXED)
input double               InpRiskPercent         = 1.0;          // Risiko % (jika BLOT_RISK_PCT)
input bool                 InpOnePosPerEngine     = true;         // Maks 1 posisi aktif per engine (SMC / SNR / STEP)
input bool                 InpAnchorSlTpToFill    = true;         // Jaga jarak SL/TP relatif ke harga fill broker
input double               InpMaxPriceDriftPips   = 15.0;         // Skip MARKET jika selisih harga > N pips (0=Off)
input int                  InpMaxSpreadPoints     = 0;            // Max Spread Points (0=Off)
input int                  InpLimitExpiryMinutes  = 40;           // Expiry Pending Limit SMC/SNR (menit)
input int                  InpStepLimitExpiryMin  = 15;           // Expiry Pending Limit Micro-Step (menit)

input group "=== 3. PROTEKSI & MAGIC ==="
input bool                 InpLocalAutoBe         = true;         // Auto-BE lokal (+1.5R, non-TP1)
input double               InpBeTriggerR          = 1.5;          // Trigger Auto-BE (kelipatan R)
input ulong                InpMagicSMC            = 202631;       // Magic Number SMC Bridge
input ulong                InpMagicSNR            = 202632;       // Magic Number SNR Bridge
input ulong                InpMagicSTEP           = 202633;       // Magic Number Micro-Step Bridge
input int                  InpDeviationPoints     = 30;           // Max Slippage Points
input bool                 InpShowStatusComment   = true;         // Tampilkan status ringkas di chart

//--- Globals
CTrade   g_trade;
string   g_seenIds[];
datetime g_lastPollTime      = 0;
datetime g_lastOkPollTime    = 0;
int      g_statExecuted      = 0;
int      g_statSkipped       = 0;
int      g_statFailed        = 0;
string   g_lastMessage       = "Menunggu koneksi...";

//+------------------------------------------------------------------+
//| Helper: Clean URL without trailing slash                         |
//+------------------------------------------------------------------+
string CleanBaseUrl(string raw)
  {
   StringTrimLeft(raw);
   StringTrimRight(raw);
   while(StringLen(raw) > 0 && StringSubstr(raw, StringLen(raw) - 1, 1) == "/")
      raw = StringSubstr(raw, 0, StringLen(raw) - 1);
   return raw;
  }

//+------------------------------------------------------------------+
//| Helper: Normalize symbol (strip broker suffix if auto-detecting) |
//+------------------------------------------------------------------+
string ResolveSignalSymbol()
  {
   if(StringLen(InpSignalSymbol) > 0)
     {
      string s = InpSignalSymbol;
      StringToUpper(s);
      StringTrimLeft(s);
      StringTrimRight(s);
      return s;
     }
   string sym = _Symbol;
   StringToUpper(sym);
   if(StringFind(sym, "XAUUSD") >= 0 || StringFind(sym, "GOLD") >= 0) return "XAUUSD";
   if(StringFind(sym, "XAGUSD") >= 0 || StringFind(sym, "SILVER") >= 0) return "XAGUSD";
   if(StringFind(sym, "BTCUSD") >= 0) return "BTCUSD";
   if(StringFind(sym, "ETHUSD") >= 0) return "ETHUSD";
   if(StringLen(sym) >= 6) return StringSubstr(sym, 0, 6);
   return sym;
  }

double GetPipUnit()
  {
   string s = _Symbol;
   StringToUpper(s);
   if(StringFind(s, "XAU") >= 0 || StringFind(s, "GOLD") >= 0) return 0.10;
   if(StringFind(s, "XAG") >= 0 || StringFind(s, "SILVER") >= 0) return 0.01;
   if(StringFind(s, "JPY") >= 0) return 0.01;
   if(StringFind(s, "BTC") >= 0) return 1.0;
   return 0.0001;
  }

double NormPrice(double p)
  {
   return NormalizeDouble(p, (int)SymbolInfoInteger(_Symbol, SYMBOL_DIGITS));
  }

double NormLot(double lot)
  {
   double minV = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MIN);
   double maxV = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MAX);
   double step = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_STEP);
   if(step <= 0.0) step = 0.01;
   double clamped = MathMax(minV, MathMin(maxV, lot));
   double stepped = MathFloor((clamped + 1e-9) / step) * step;
   return NormalizeDouble(MathMax(minV, MathMin(maxV, stepped)), 2);
  }

string EscapeJson(string s)
  {
   StringReplace(s, "\\", "\\\\");
   StringReplace(s, "\"", "\\\"");
   StringReplace(s, "\r", " ");
   StringReplace(s, "\n", " ");
   return s;
  }

string ShortIdTag(string id)
  {
   uint h = 2166136261;
   int len = StringLen(id);
   for(int i = 0; i < len; i++)
     {
      h ^= (uint)StringGetCharacter(id, i);
      h *= 16777619;
     }
   return StringFormat("%08X", h);
  }

bool IsSeenId(string id)
  {
   int n = ArraySize(g_seenIds);
   for(int i = 0; i < n; i++)
      if(g_seenIds[i] == id) return true;
   return false;
  }

void MarkSeenId(string id)
  {
   if(IsSeenId(id)) return;
   int n = ArraySize(g_seenIds);
   if(n >= 200)
     {
      for(int i = 0; i < n - 1; i++) g_seenIds[i] = g_seenIds[i + 1];
      g_seenIds[n - 1] = id;
     }
   else
     {
      ArrayResize(g_seenIds, n + 1);
      g_seenIds[n] = id;
     }
  }

bool HasOpenTag(string tag)
  {
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      ulong ticket = PositionGetTicket(i);
      if(ticket == 0) continue;
      if(PositionGetString(POSITION_SYMBOL) != _Symbol) continue;
      ulong mg = (ulong)PositionGetInteger(POSITION_MAGIC);
      if(mg != InpMagicSMC && mg != InpMagicSNR && mg != InpMagicSTEP) continue;
      if(StringFind(PositionGetString(POSITION_COMMENT), tag) >= 0) return true;
     }
   for(int i = OrdersTotal() - 1; i >= 0; i--)
     {
      ulong ticket = OrderGetTicket(i);
      if(ticket == 0) continue;
      if(OrderGetString(ORDER_SYMBOL) != _Symbol) continue;
      ulong mg = (ulong)OrderGetInteger(ORDER_MAGIC);
      if(mg != InpMagicSMC && mg != InpMagicSNR && mg != InpMagicSTEP) continue;
      if(StringFind(OrderGetString(ORDER_COMMENT), tag) >= 0) return true;
     }
   return false;
  }

int CountExposureByMagic(ulong magic)
  {
   int cnt = 0;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      ulong t = PositionGetTicket(i);
      if(t == 0) continue;
      if(PositionGetString(POSITION_SYMBOL) == _Symbol &&
         (ulong)PositionGetInteger(POSITION_MAGIC) == magic)
         cnt++;
     }
   for(int i = OrdersTotal() - 1; i >= 0; i--)
     {
      ulong t = OrderGetTicket(i);
      if(t == 0) continue;
      if(OrderGetString(ORDER_SYMBOL) == _Symbol &&
         (ulong)OrderGetInteger(ORDER_MAGIC) == magic)
         cnt++;
     }
   return cnt;
  }

int CountActiveSignalTagsByMagic(ulong magic)
  {
   string tags[];
   int count = 0;
   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      ulong t = PositionGetTicket(i);
      if(t == 0) continue;
      if(PositionGetString(POSITION_SYMBOL) != _Symbol) continue;
      if((ulong)PositionGetInteger(POSITION_MAGIC) != magic) continue;
      string c = PositionGetString(POSITION_COMMENT);
      int p = StringFind(c, "TVB_");
      string key = (p >= 0 && StringLen(c) >= p + 12) ? StringSubstr(c, p, 12) : StringFormat("POS_%I64u", t);
      bool seen = false;
      for(int k = 0; k < count; k++) { if(tags[k] == key) { seen = true; break; } }
      if(!seen) { ArrayResize(tags, count + 1); tags[count] = key; count++; }
     }
   for(int i = OrdersTotal() - 1; i >= 0; i--)
     {
      ulong t = OrderGetTicket(i);
      if(t == 0) continue;
      if(OrderGetString(ORDER_SYMBOL) != _Symbol) continue;
      if((ulong)OrderGetInteger(ORDER_MAGIC) != magic) continue;
      string c = OrderGetString(ORDER_COMMENT);
      int p = StringFind(c, "TVB_");
      string key = (p >= 0 && StringLen(c) >= p + 12) ? StringSubstr(c, p, 12) : StringFormat("ORD_%I64u", t);
      bool seen = false;
      for(int k = 0; k < count; k++) { if(tags[k] == key) { seen = true; break; } }
      if(!seen) { ArrayResize(tags, count + 1); tags[count] = key; count++; }
     }
   return count;
  }

double ComputeLot(double appLot, double riskDist, bool isBuy, double entryPx)
  {
   if(InpLotMode == BLOT_APP_SIGNAL) return NormLot(appLot);
   if(InpLotMode == BLOT_FIXED)      return NormLot(InpFixedLot);

   double equity = AccountInfoDouble(ACCOUNT_EQUITY);
   double riskMoney = equity * (MathMax(0.1, InpRiskPercent) / 100.0);
   double tickVal  = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_VALUE);
   double tickSize = SymbolInfoDouble(_Symbol, SYMBOL_TRADE_TICK_SIZE);
   if(tickVal <= 0.0 || tickSize <= 0.0 || riskDist <= 0.0)
      return NormLot(InpFixedLot);
   double lossPerLot = (riskDist / tickSize) * tickVal;
   if(lossPerLot <= 0.0) return NormLot(InpFixedLot);
   return NormLot(riskMoney / lossPerLot);
  }

//+------------------------------------------------------------------+
//| HTTP Ack back to TradeVault server                               |
//+------------------------------------------------------------------+
void SendAck(string id, string status, ulong ticket, double fillPrice, string message)
  {
   string baseUrl = CleanBaseUrl(InpServerUrl);
   string url = baseUrl + "/api/mt5-bridge/ack";
   string headers = "Content-Type: application/json\r\nAuthorization: Bearer " + InpBridgeToken + "\r\n";
   string body = StringFormat(
      "{\"id\":\"%s\",\"status\":\"%s\",\"ticket\":%I64u,\"fillPrice\":%.5f,\"message\":\"%s\"}",
      EscapeJson(id), EscapeJson(status), ticket, fillPrice, EscapeJson(message)
   );
   char post[];
   char result[];
   string resHeaders;
   StringToCharArray(body, post, 0, StringLen(body));
   int code = WebRequest("POST", url, headers, 5000, post, result, resHeaders);
   if(code < 200 || code >= 300)
      Print("[TV Bridge] Ack failed HTTP=", code, " id=", id);
  }

//+------------------------------------------------------------------+
//| Process one TSV signal line                                      |
//+------------------------------------------------------------------+
void HandleSignalLine(string line)
  {
   string cols[];
   int n = StringSplit(line, '|', cols);
   if(n < 14 || cols[0] != "SIG") return;

   string id        = cols[1];
   string sym       = cols[2];
   string engine    = cols[3];
   string dir       = cols[4];
   string orderKind = cols[5];
   double sigEntry  = StringToDouble(cols[6]);
   double sigSl     = StringToDouble(cols[7]);
   double sigTp     = StringToDouble(cols[8]);
   double appLot    = StringToDouble(cols[9]);
   bool   autoBe    = (cols[10] == "1");
   bool   isTp1     = (cols[11] == "1");
   string label     = cols[13];
   bool   splitTp1  = (n >= 15 && cols[14] == "1" && !isTp1);
   double sigTp1    = (n >= 16) ? StringToDouble(cols[15]) : 0.0;
   int    maxConc   = (n >= 17) ? MathMax(1, MathMin(3, (int)StringToInteger(cols[16]))) : 1;

   if(IsSeenId(id)) return;
   string tag = "TVB_" + ShortIdTag(id);
   if(HasOpenTag(tag))
     {
      MarkSeenId(id);
      return;
     }

   bool isBuy = (dir == "BUY");
   ulong magic = (engine == "SMC") ? InpMagicSMC : ((engine == "STEP") ? InpMagicSTEP : InpMagicSNR);

   if(InpOnePosPerEngine && CountActiveSignalTagsByMagic(magic) >= maxConc)
     {
      MarkSeenId(id);
      g_statSkipped++;
      SendAck(id, "SKIPPED", 0, 0.0, StringFormat("Engine already at max %d active setup(s)", maxConc));
      return;
     }

   long curSpread = SymbolInfoInteger(_Symbol, SYMBOL_SPREAD);
   if(InpMaxSpreadPoints > 0 && curSpread > InpMaxSpreadPoints)
     {
      MarkSeenId(id);
      g_statSkipped++;
      SendAck(id, "SKIPPED", 0, 0.0, StringFormat("Spread %d > max %d", (int)curSpread, InpMaxSpreadPoints));
      return;
     }

   double pipUnit  = GetPipUnit();
   double ask      = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
   double bid      = SymbolInfoDouble(_Symbol, SYMBOL_BID);
   double livePx   = isBuy ? ask : bid;
   double riskDist = MathAbs(sigEntry - sigSl);
   double tpDist   = MathAbs(sigTp - sigEntry);

   if(riskDist <= _Point || tpDist <= _Point)
     {
      MarkSeenId(id);
      g_statFailed++;
      SendAck(id, "FAILED", 0, 0.0, "Invalid SL/TP geometry");
      return;
     }

   double stopLvl = (double)SymbolInfoInteger(_Symbol, SYMBOL_TRADE_STOPS_LEVEL) * _Point;
   bool useLimit  = (orderKind == "LIMIT");
   double execEntry = useLimit ? NormPrice(sigEntry) : NormPrice(livePx);
   double finalSl   = NormPrice(InpAnchorSlTpToFill ? (isBuy ? execEntry - riskDist : execEntry + riskDist) : sigSl);
   double finalTp   = NormPrice(InpAnchorSlTpToFill ? (isBuy ? execEntry + tpDist   : execEntry - tpDist)   : sigTp);

   // Price drift protection on MARKET entries (prevents chasing stale App signal)
   if(!useLimit && InpMaxPriceDriftPips > 0.0)
     {
      double driftPips = MathAbs(livePx - sigEntry) / pipUnit;
      if(driftPips > InpMaxPriceDriftPips)
        {
         MarkSeenId(id);
         g_statSkipped++;
         string msg = StringFormat("Price drift %.1fp > %.1fp", driftPips, InpMaxPriceDriftPips);
         g_lastMessage = "Skip: " + msg;
         SendAck(id, "SKIPPED", 0, 0.0, msg);
         return;
        }
     }

   double lot = ComputeLot(appLot, riskDist, isBuy, execEntry);
   g_trade.SetExpertMagicNumber(magic);
   g_trade.SetDeviationInPoints(InpDeviationPoints);
   g_trade.SetTypeFillingBySymbol(_Symbol);

   double minVol = SymbolInfoDouble(_Symbol, SYMBOL_VOLUME_MIN);
   bool canSplit = (splitTp1 && lot >= minVol * 2.0 - 1e-9);
   double tp1Dist = (sigTp1 > _Point) ? MathAbs(sigTp1 - sigEntry) : riskDist;
   double finalTp1 = NormPrice(InpAnchorSlTpToFill ? (isBuy ? execEntry + tp1Dist : execEntry - tp1Dist) : (sigTp1 > _Point ? sigTp1 : finalTp));
   if(MathAbs(finalTp1 - finalTp) <= _Point) canSplit = false;

   double leg1Lot = canSplit ? NormLot(lot * 0.5) : lot;
   double leg2Lot = canSplit ? NormLot(lot - leg1Lot) : 0.0;
   if(canSplit && (leg1Lot < minVol - 1e-9 || leg2Lot < minVol - 1e-9))
     {
      canSplit = false;
      leg1Lot = lot;
     }

   if(useLimit)
     {
      bool canLimit = isBuy ? (execEntry <= ask - stopLvl - _Point)
                            : (execEntry >= bid + stopLvl + _Point);
      if(!canLimit)
        {
         MarkSeenId(id);
         g_statSkipped++;
         SendAck(id, "SKIPPED", 0, 0.0, "Price already passed limit entry");
         return;
        }
      int expiryMin = (engine == "STEP") ? InpStepLimitExpiryMin : InpLimitExpiryMinutes;
      datetime expiry = TimeCurrent() + MathMax(2, expiryMin) * 60;
      if(canSplit)
        {
         string c1 = tag + "_" + engine + "_1";
         string c2 = tag + "_" + engine + "_2";
         bool ok1 = isBuy
                    ? g_trade.BuyLimit(leg1Lot, execEntry, _Symbol, finalSl, finalTp1, ORDER_TIME_SPECIFIED, expiry, c1)
                    : g_trade.SellLimit(leg1Lot, execEntry, _Symbol, finalSl, finalTp1, ORDER_TIME_SPECIFIED, expiry, c1);
         ulong t1 = ok1 ? g_trade.ResultOrder() : 0;
         bool ok2 = isBuy
                    ? g_trade.BuyLimit(leg2Lot, execEntry, _Symbol, finalSl, finalTp, ORDER_TIME_SPECIFIED, expiry, c2)
                    : g_trade.SellLimit(leg2Lot, execEntry, _Symbol, finalSl, finalTp, ORDER_TIME_SPECIFIED, expiry, c2);
         MarkSeenId(id);
         if(ok1 || ok2)
           {
            ulong resTicket = ok1 ? t1 : g_trade.ResultOrder();
            g_statExecuted++;
            g_lastMessage = StringFormat("%s %s SPLIT %.2f+%.2f LMT @ %.2f (%s)", engine, dir, leg1Lot, leg2Lot, execEntry, label);
            Print("[TV Bridge] Executed SPLIT LIMIT: ", g_lastMessage, " ticket=", resTicket);
            SendAck(id, "EXECUTED", resTicket, execEntry, ok1 && ok2 ? "Split 50/50 limits placed" : "Partial split limit placed");
           }
         else
           {
            g_statFailed++;
            string err = StringFormat("Retcode %d: %s", g_trade.ResultRetcode(), g_trade.ResultRetcodeDescription());
            g_lastMessage = "Fail: " + err;
            SendAck(id, "FAILED", 0, 0.0, err);
           }
         return;
        }
      string comment = tag + "_" + engine;
      bool ok = isBuy
           ? g_trade.BuyLimit(lot, execEntry, _Symbol, finalSl, finalTp, ORDER_TIME_SPECIFIED, expiry, comment)
           : g_trade.SellLimit(lot, execEntry, _Symbol, finalSl, finalTp, ORDER_TIME_SPECIFIED, expiry, comment);
      MarkSeenId(id);
      if(ok)
        {
         ulong resTicket = g_trade.ResultOrder();
         double resPrice = g_trade.ResultPrice() > 0.0 ? g_trade.ResultPrice() : execEntry;
         g_statExecuted++;
         g_lastMessage = StringFormat("%s %s %.2f @ %.2f (%s)", engine, dir, lot, resPrice, label);
         SendAck(id, "EXECUTED", resTicket, resPrice, "Limit placed");
        }
      else
        {
         g_statFailed++;
         string err = StringFormat("Retcode %d: %s", g_trade.ResultRetcode(), g_trade.ResultRetcodeDescription());
         g_lastMessage = "Fail: " + err;
         SendAck(id, "FAILED", 0, 0.0, err);
        }
      return;
     }

   if(MathAbs(livePx - finalSl) <= stopLvl || MathAbs(finalTp - livePx) <= stopLvl || (canSplit && MathAbs(finalTp1 - livePx) <= stopLvl))
     {
      MarkSeenId(id);
      g_statFailed++;
      SendAck(id, "FAILED", 0, 0.0, "SL/TP inside broker stops level");
      return;
     }

   if(canSplit)
     {
      string c1 = tag + "_" + engine + "_1";
      string c2 = tag + "_" + engine + "_2";
      bool ok1 = isBuy
                 ? g_trade.Buy(leg1Lot, _Symbol, ask, finalSl, finalTp1, c1)
                 : g_trade.Sell(leg1Lot, _Symbol, bid, finalSl, finalTp1, c1);
      ulong t1 = ok1 ? g_trade.ResultDeal() : 0;
      double p1 = ok1 && g_trade.ResultPrice() > 0.0 ? g_trade.ResultPrice() : execEntry;
      bool ok2 = isBuy
                 ? g_trade.Buy(leg2Lot, _Symbol, ask, finalSl, finalTp, c2)
                 : g_trade.Sell(leg2Lot, _Symbol, bid, finalSl, finalTp, c2);
      MarkSeenId(id);
      if(ok1 || ok2)
        {
         ulong resTicket = ok1 ? t1 : g_trade.ResultDeal();
         double resPrice = ok1 ? p1 : (g_trade.ResultPrice() > 0.0 ? g_trade.ResultPrice() : execEntry);
         g_statExecuted++;
         g_lastMessage = StringFormat("%s %s SPLIT %.2f+%.2f @ %.2f (%s)", engine, dir, leg1Lot, leg2Lot, resPrice, label);
         Print("[TV Bridge] Executed SPLIT: ", g_lastMessage, " ticket=", resTicket);
         SendAck(id, "EXECUTED", resTicket, resPrice, ok1 && ok2 ? "Split 50/50 market filled" : "Partial split market filled");
        }
      else
        {
         g_statFailed++;
         string err = StringFormat("Retcode %d: %s", g_trade.ResultRetcode(), g_trade.ResultRetcodeDescription());
         g_lastMessage = "Fail: " + err;
         SendAck(id, "FAILED", 0, 0.0, err);
        }
      return;
     }

   string comment = tag + "_" + engine;
   bool ok = isBuy
        ? g_trade.Buy(lot, _Symbol, ask, finalSl, finalTp, comment)
        : g_trade.Sell(lot, _Symbol, bid, finalSl, finalTp, comment);

   MarkSeenId(id);
   if(ok)
     {
      ulong resTicket = g_trade.ResultDeal();
      double resPrice = g_trade.ResultPrice() > 0.0 ? g_trade.ResultPrice() : execEntry;
      g_statExecuted++;
      g_lastMessage = StringFormat("%s %s %.2f @ %.2f (%s)", engine, dir, lot, resPrice, label);
      Print("[TV Bridge] Executed: ", g_lastMessage, " ticket=", resTicket);
      SendAck(id, "EXECUTED", resTicket, resPrice, "Market filled");
     }
   else
     {
      g_statFailed++;
      string err = StringFormat("Retcode %d: %s", g_trade.ResultRetcode(), g_trade.ResultRetcodeDescription());
      g_lastMessage = "Fail: " + err;
      Print("[TV Bridge] Order failed: ", err);
      SendAck(id, "FAILED", 0, 0.0, err);
     }
  }

//+------------------------------------------------------------------+
//| Local Tick-Level Auto-BE (+1.5R for non-TP1 positions)           |
//+------------------------------------------------------------------+
void ManageLocalAutoBe()
  {
   if(!InpLocalAutoBe) return;
   double bid = SymbolInfoDouble(_Symbol, SYMBOL_BID);
   double ask = SymbolInfoDouble(_Symbol, SYMBOL_ASK);
   double minStopDist = (double)SymbolInfoInteger(_Symbol, SYMBOL_TRADE_STOPS_LEVEL) * _Point;

   for(int i = PositionsTotal() - 1; i >= 0; i--)
     {
      ulong ticket = PositionGetTicket(i);
      if(ticket == 0) continue;
      if(PositionGetString(POSITION_SYMBOL) != _Symbol) continue;
      ulong mg = (ulong)PositionGetInteger(POSITION_MAGIC);
      if(mg != InpMagicSMC && mg != InpMagicSNR && mg != InpMagicSTEP) continue;

      double openPx = PositionGetDouble(POSITION_PRICE_OPEN);
      double sl     = PositionGetDouble(POSITION_SL);
      double tp     = PositionGetDouble(POSITION_TP);
      if(sl <= 0.0 || tp <= 0.0) continue;

      bool isBuy = ((ENUM_POSITION_TYPE)PositionGetInteger(POSITION_TYPE) == POSITION_TYPE_BUY);
      double risk = isBuy ? (openPx - sl) : (sl - openPx);
      double reward = MathAbs(tp - openPx);
      if(risk <= _Point) continue;
      // Skip TP1 (1:1) targets — Auto-BE only applies to TP2/TP Max
      if(reward <= risk * 1.15) continue;

      if(isBuy && sl >= openPx - _Point) continue;
      if(!isBuy && sl <= openPx + _Point) continue;

      double trigger = isBuy ? (openPx + risk * InpBeTriggerR) : (openPx - risk * InpBeTriggerR);
      bool hitTrig   = isBuy ? (bid >= trigger) : (ask <= trigger);
      if(!hitTrig) continue;

      double newSl = NormPrice(openPx);
      if(isBuy ? (bid - newSl >= minStopDist) : (newSl - ask >= minStopDist))
        {
         g_trade.SetExpertMagicNumber(mg);
         if(g_trade.PositionModify(ticket, newSl, tp))
            Print("[TV Bridge] Auto-BE armed for ticket=", ticket);
        }
     }
  }

//+------------------------------------------------------------------+
//| Poll Server for Pending Signals                                  |
//+------------------------------------------------------------------+
void PollServerOnce()
  {
   string baseUrl = CleanBaseUrl(InpServerUrl);
   if(StringLen(baseUrl) == 0 || StringLen(InpBridgeToken) == 0)
     {
      g_lastMessage = "Isi InpServerUrl & InpBridgeToken di Input EA";
      return;
     }

   string sym = ResolveSignalSymbol();
   string acct = StringFormat("%I64d", AccountInfoInteger(ACCOUNT_LOGIN));
   string url = baseUrl + "/api/mt5-bridge/pending?format=tsv&symbol=" + sym + "&account=" + acct;
   string headers = "Authorization: Bearer " + InpBridgeToken + "\r\n";

   char emptyPost[];
   char result[];
   string resHeaders;
   ResetLastError();
   int code = WebRequest("GET", url, headers, 5000, emptyPost, result, resHeaders);
   if(code == -1)
     {
      int err = GetLastError();
      g_lastMessage = StringFormat("WebRequest Err %d (tambah URL di Options->EA)", err);
      return;
     }
   if(code == 401)
     {
      g_lastMessage = "Token Bridge salah (HTTP 401)";
      return;
     }
   if(code < 200 || code >= 300)
     {
      g_lastMessage = StringFormat("Server HTTP %d", code);
      return;
     }

   g_lastOkPollTime = TimeCurrent();
   string payload = CharArrayToString(result, 0, WHOLE_ARRAY, CP_UTF8);
   StringTrimLeft(payload);
   StringTrimRight(payload);

   if(payload == "PAUSED")
     {
      g_lastMessage = "Bridge dijeda dari App";
      return;
     }
   if(payload == "EMPTY" || StringLen(payload) == 0)
     {
      g_lastMessage = "Terhubung · Menunggu sinyal App";
      return;
     }

   string lines[];
   int count = StringSplit(payload, '\n', lines);
   for(int i = 0; i < count; i++)
     {
      string ln = lines[i];
      StringTrimLeft(ln);
      StringTrimRight(ln);
      if(StringFind(ln, "SIG|") == 0)
         HandleSignalLine(ln);
     }
  }

void RenderStatusComment()
  {
   if(!InpShowStatusComment) return;
   string conn = (g_lastOkPollTime > 0 && TimeCurrent() - g_lastOkPollTime <= 20) ? "ONLINE" : "OFFLINE";
   Comment(
      "=== TradeVault Bridge Executor v1.0 ===\n",
      "Status : ", conn, " | Sym: ", ResolveSignalSymbol(), " (", _Symbol, ")\n",
      "SMC Pos: ", CountExposureByMagic(InpMagicSMC), " | SNR Pos: ", CountExposureByMagic(InpMagicSNR), " | STEP Pos: ", CountExposureByMagic(InpMagicSTEP), "\n",
      "Exec   : ", g_statExecuted, " | Skip: ", g_statSkipped, " | Fail: ", g_statFailed, "\n",
      "Log    : ", g_lastMessage
   );
  }

int OnInit()
  {
   g_trade.SetDeviationInPoints(InpDeviationPoints);
   ArrayResize(g_seenIds, 0);
   int interval = MathMax(2, InpPollSeconds);
   EventSetTimer(interval);
   Print("[TV Bridge] Executor initialized | Sym=", _Symbol, " -> App=", ResolveSignalSymbol(), " | Poll=", interval, "s");
   RenderStatusComment();
   return(INIT_SUCCEEDED);
  }

void OnDeinit(const int reason)
  {
   EventKillTimer();
   if(InpShowStatusComment) Comment("");
  }

void OnTimer()
  {
   ManageLocalAutoBe();
   PollServerOnce();
   RenderStatusComment();
  }

void OnTick()
  {
   ManageLocalAutoBe();
  }
//+------------------------------------------------------------------+
