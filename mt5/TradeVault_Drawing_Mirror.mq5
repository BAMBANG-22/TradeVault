//+------------------------------------------------------------------+
//|                                     TradeVault_Drawing_Mirror.mq5|
//|        Pure Drawing Mirror: Vela App -> Server -> MT5 Chart      |
//|  - BUKAN EA strategi: TIDAK membuka/menutup order apa pun.       |
//|  - Hanya menyalin gambar dari Vela (hline, vline, trendline,     |
//|    ray, extendedline, box, OB/FVG/LIQ, fibo, & Long/Short box).  |
//|  - Aman dipasang di akun yang sama dengan EA trading lain.       |
//+------------------------------------------------------------------+
#property copyright "TradeVault"
#property version   "1.00"
#property description "TradeVault Drawing Mirror (Sync Vela chart drawings to MT5 - read-only, zero orders)"

//--- Inputs
input group "=== 1. KONEKSI SERVER BRIDGE ==="
input string InpServerUrl       = "";        // URL Server TradeVault (tanpa slash akhir)
input string InpBridgeToken     = "";        // Token Bridge (sama dengan di App Vela)
input string InpSignalSymbol    = "";        // Simbol App (kosong = otomatis dari chart)
input int    InpPollSeconds     = 2;         // Interval cek drawing (detik, min 1)

input group "=== 2. TAMPILAN OBJEK ==="
input int    InpTimeOffsetHours = 0;         // Offset Jam Server-UTC (0 = Otomatis)
input bool   InpShowStatusLabel = true;      // Tampilkan status ringkas di sudut chart
input string InpPrefix          = "TVDRW_";  // Prefix objek milik mirror (tidak hapus gambar lain)

//--- Globals
long   g_lastRevision = -1;
int    g_lastCount    = 0;
string g_lastStatus   = "Menunggu koneksi...";

//+------------------------------------------------------------------+
//| Clean URL without trailing slash                                 |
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
//| Resolve App symbol from current MT5 symbol                       |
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

//+------------------------------------------------------------------+
//| Convert "#RRGGBB" hex string to MQL5 color (0x00BBGGRR)          |
//+------------------------------------------------------------------+
int HexDigit(const ushort ch)
  {
   if(ch >= '0' && ch <= '9') return (int)(ch - '0');
   if(ch >= 'A' && ch <= 'F') return (int)(ch - 'A' + 10);
   if(ch >= 'a' && ch <= 'f') return (int)(ch - 'a' + 10);
   return 0;
  }

color ParseHexColor(const string hex, const color fallback)
  {
   string s = hex;
   StringTrimLeft(s);
   StringTrimRight(s);
   if(StringLen(s) == 7 && StringGetCharacter(s, 0) == '#')
      s = StringSubstr(s, 1);
   if(StringLen(s) != 6) return fallback;

   int r = HexDigit(StringGetCharacter(s, 0)) * 16 + HexDigit(StringGetCharacter(s, 1));
   int g = HexDigit(StringGetCharacter(s, 2)) * 16 + HexDigit(StringGetCharacter(s, 3));
   int b = HexDigit(StringGetCharacter(s, 4)) * 16 + HexDigit(StringGetCharacter(s, 5));
   return (color)((b << 16) | (g << 8) | r);
  }

ENUM_LINE_STYLE ParseLineStyle(const string styleStr)
  {
   if(styleStr == "dashed") return STYLE_DASH;
   if(styleStr == "dotted") return STYLE_DOT;
   return STYLE_SOLID;
  }

//+------------------------------------------------------------------+
//| Convert UTC epoch seconds -> MT5 broker server time              |
//+------------------------------------------------------------------+
datetime UtcToServerTime(const long utcSec)
  {
   if(utcSec <= 0) return TimeCurrent();
   long offsetSec = 0;
   if(InpTimeOffsetHours != 0)
      offsetSec = (long)InpTimeOffsetHours * 3600;
   else
     {
      long diff = (long)(TimeCurrent() - TimeGMT());
      // Round broker offset to nearest 30 minutes to eliminate tick-lag jitter
      offsetSec = (long)(MathRound((double)diff / 1800.0) * 1800.0);
     }
   return (datetime)(utcSec + offsetSec);
  }

void MarkMirrorObject(const string name)
  {
   ObjectSetInteger(0, name, OBJPROP_SELECTABLE, false);
   ObjectSetInteger(0, name, OBJPROP_SELECTED, false);
   ObjectSetInteger(0, name, OBJPROP_HIDDEN, true);
  }

void RenderTextLabel(const string name, const datetime t, const double price,
                     const string txt, const color clr, const ENUM_ANCHOR_POINT anchor)
  {
   if(StringLen(txt) == 0) return;
   if(!ObjectCreate(0, name, OBJ_TEXT, 0, t, price)) return;
   ObjectSetString(0, name, OBJPROP_TEXT, txt);
   ObjectSetString(0, name, OBJPROP_FONT, "Arial");
   ObjectSetInteger(0, name, OBJPROP_FONTSIZE, 8);
   ObjectSetInteger(0, name, OBJPROP_COLOR, clr);
   ObjectSetInteger(0, name, OBJPROP_ANCHOR, anchor);
   MarkMirrorObject(name);
  }

//+------------------------------------------------------------------+
//| Render a single parsed DRW row onto the chart                    |
//+------------------------------------------------------------------+
void RenderDrawingRow(const string &cols[], const int count)
  {
   if(count < 16) return;
   string id       = cols[1];
   string dtype    = cols[3];
   long   t1Utc    = StringToInteger(cols[4]);
   double p1       = StringToDouble(cols[5]);
   long   t2Utc    = StringToInteger(cols[6]);
   double p2       = StringToDouble(cols[7]);
   long   t3Utc    = StringToInteger(cols[8]);
   double p3       = StringToDouble(cols[9]);
   color  clr      = ParseHexColor(cols[10], clrDodgerBlue);
   color  fillClr  = (StringLen(cols[11]) > 0) ? ParseHexColor(cols[11], clr) : clr;
   int    width    = (int)MathMax(1, MathMin(5, StringToInteger(cols[12])));
   ENUM_LINE_STYLE lstyle = ParseLineStyle(cols[13]);
   string dir      = cols[14];
   bool   extRight = (cols[15] == "1");
   string label    = (count >= 17) ? cols[16] : "";

   if(p1 <= 0.0) return;

   string baseName = InpPrefix + id;
   datetime dt1 = UtcToServerTime(t1Utc);
   datetime dt2 = (t2Utc > 0) ? UtcToServerTime(t2Utc) : (dt1 + PeriodSeconds() * 20);
   if(dt2 == dt1 && (dtype == "box" || dtype == "position"))
      dt2 = dt1 + PeriodSeconds() * 20;

   if(dtype == "hline")
     {
      if(ObjectCreate(0, baseName, OBJ_HLINE, 0, 0, p1))
        {
         ObjectSetInteger(0, baseName, OBJPROP_COLOR, clr);
         ObjectSetInteger(0, baseName, OBJPROP_WIDTH, width);
         ObjectSetInteger(0, baseName, OBJPROP_STYLE, lstyle);
         ObjectSetString(0, baseName, OBJPROP_TOOLTIP, label);
         MarkMirrorObject(baseName);
         if(StringLen(label) > 0)
           {
            datetime labelT = iTime(_Symbol, PERIOD_CURRENT, 0);
            if(labelT <= 0) labelT = TimeCurrent();
            RenderTextLabel(baseName + "_lbl", labelT, p1, " " + label, clr, ANCHOR_LEFT_LOWER);
           }
        }
      return;
     }

   if(dtype == "vline")
     {
      if(ObjectCreate(0, baseName, OBJ_VLINE, 0, dt1, 0))
        {
         ObjectSetInteger(0, baseName, OBJPROP_COLOR, clr);
         ObjectSetInteger(0, baseName, OBJPROP_WIDTH, width);
         ObjectSetInteger(0, baseName, OBJPROP_STYLE, lstyle);
         ObjectSetString(0, baseName, OBJPROP_TOOLTIP, label);
         MarkMirrorObject(baseName);
        }
      return;
     }

   if(dtype == "trendline" || dtype == "ray" || dtype == "extendedline")
     {
      if(p2 <= 0.0) return;
      if(ObjectCreate(0, baseName, OBJ_TREND, 0, dt1, p1, dt2, p2))
        {
         ObjectSetInteger(0, baseName, OBJPROP_COLOR, clr);
         ObjectSetInteger(0, baseName, OBJPROP_WIDTH, width);
         ObjectSetInteger(0, baseName, OBJPROP_STYLE, lstyle);
         ObjectSetInteger(0, baseName, OBJPROP_RAY_RIGHT, (extRight || dtype == "ray" || dtype == "extendedline"));
         ObjectSetInteger(0, baseName, OBJPROP_RAY_LEFT, (dtype == "extendedline"));
         ObjectSetString(0, baseName, OBJPROP_TOOLTIP, label);
         MarkMirrorObject(baseName);
         if(StringLen(label) > 0)
            RenderTextLabel(baseName + "_lbl", dt2, p2, " " + label, clr, ANCHOR_LEFT_LOWER);
        }
      return;
     }

   if(dtype == "box")
     {
      if(p2 <= 0.0) return;
      if(ObjectCreate(0, baseName, OBJ_RECTANGLE, 0, dt1, p1, dt2, p2))
        {
         ObjectSetInteger(0, baseName, OBJPROP_COLOR, fillClr);
         ObjectSetInteger(0, baseName, OBJPROP_WIDTH, width);
         ObjectSetInteger(0, baseName, OBJPROP_STYLE, lstyle);
         ObjectSetInteger(0, baseName, OBJPROP_FILL, true);
         ObjectSetInteger(0, baseName, OBJPROP_BACK, true);
         ObjectSetString(0, baseName, OBJPROP_TOOLTIP, label);
         MarkMirrorObject(baseName);
         if(StringLen(label) > 0)
            RenderTextLabel(baseName + "_lbl", dt1, MathMax(p1, p2), " " + label, clr, ANCHOR_LEFT_LOWER);
        }
      return;
     }

   if(dtype == "fibretracement")
     {
      if(p2 <= 0.0) return;
      if(ObjectCreate(0, baseName, OBJ_FIBO, 0, dt1, p1, dt2, p2))
        {
         ObjectSetInteger(0, baseName, OBJPROP_COLOR, clr);
         ObjectSetInteger(0, baseName, OBJPROP_WIDTH, width);
         ObjectSetInteger(0, baseName, OBJPROP_STYLE, lstyle);
         ObjectSetInteger(0, baseName, OBJPROP_LEVELCOLOR, clr);
         ObjectSetInteger(0, baseName, OBJPROP_LEVELS, 7);
         double fibs[7] = {0.0, 0.236, 0.382, 0.5, 0.618, 0.786, 1.0};
         for(int k = 0; k < 7; k++)
           {
            ObjectSetDouble(0, baseName, OBJPROP_LEVELVALUE, k, fibs[k]);
            ObjectSetString(0, baseName, OBJPROP_LEVELTEXT, k, DoubleToString(fibs[k], 3) + " (%$)");
           }
         MarkMirrorObject(baseName);
        }
      return;
     }

   if(dtype == "position")
     {
      if(p2 <= 0.0 || p3 <= 0.0) return;
      datetime dtEnd = (t3Utc > 0) ? UtcToServerTime(t3Utc) : dt2;
      if(dtEnd <= dt1) dtEnd = dt1 + PeriodSeconds() * 20;

      // Profit (TP) Zone rectangle
      string tpBox = baseName + "_tp";
      if(ObjectCreate(0, tpBox, OBJ_RECTANGLE, 0, dt1, p1, dtEnd, p3))
        {
         ObjectSetInteger(0, tpBox, OBJPROP_COLOR, clr);
         ObjectSetInteger(0, tpBox, OBJPROP_FILL, true);
         ObjectSetInteger(0, tpBox, OBJPROP_BACK, true);
         ObjectSetString(0, tpBox, OBJPROP_TOOLTIP, label + " TP " + DoubleToString(p3, _Digits));
         MarkMirrorObject(tpBox);
        }

      // Risk (SL) Zone rectangle
      string slBox = baseName + "_sl";
      if(ObjectCreate(0, slBox, OBJ_RECTANGLE, 0, dt1, p1, dtEnd, p2))
        {
         ObjectSetInteger(0, slBox, OBJPROP_COLOR, fillClr);
         ObjectSetInteger(0, slBox, OBJPROP_FILL, true);
         ObjectSetInteger(0, slBox, OBJPROP_BACK, true);
         ObjectSetString(0, slBox, OBJPROP_TOOLTIP, label + " SL " + DoubleToString(p2, _Digits));
         MarkMirrorObject(slBox);
        }

      // Entry reference line
      color fgClr = (color)ChartGetInteger(0, CHART_COLOR_FOREGROUND);
      string enLine = baseName + "_en";
      if(ObjectCreate(0, enLine, OBJ_TREND, 0, dt1, p1, dtEnd, p1))
        {
         ObjectSetInteger(0, enLine, OBJPROP_COLOR, fgClr);
         ObjectSetInteger(0, enLine, OBJPROP_WIDTH, 1);
         ObjectSetInteger(0, enLine, OBJPROP_STYLE, STYLE_SOLID);
         ObjectSetInteger(0, enLine, OBJPROP_RAY_RIGHT, false);
         MarkMirrorObject(enLine);
        }

      string badge = (StringLen(label) > 0) ? label : (dir + " @ " + DoubleToString(p1, _Digits));
      RenderTextLabel(baseName + "_lbl", dt1, p1, " " + badge, fgClr, ANCHOR_LEFT_LOWER);
      RenderTextLabel(baseName + "_tpl", dtEnd, p3, " TP " + DoubleToString(p3, _Digits), clr, ANCHOR_RIGHT_LOWER);
      RenderTextLabel(baseName + "_sll", dtEnd, p2, " SL " + DoubleToString(p2, _Digits), fillClr, ANCHOR_RIGHT_UPPER);
      return;
     }
  }

void UpdateStatusDisplay()
  {
   if(!InpShowStatusLabel) return;
   Comment("TradeVault Drawing Mirror\n",
           "Symbol : ", ResolveSignalSymbol(), "\n",
           "Status : ", g_lastStatus, "\n",
           "Objek  : ", g_lastCount);
  }

//+------------------------------------------------------------------+
//| Poll server for updated Vela drawings                            |
//+------------------------------------------------------------------+
void PollDrawings()
  {
   string baseUrl = CleanBaseUrl(InpServerUrl);
   if(StringLen(baseUrl) == 0 || StringLen(InpBridgeToken) == 0)
     {
      g_lastStatus = "Isi InpServerUrl & InpBridgeToken";
      UpdateStatusDisplay();
      return;
     }

   string sym  = ResolveSignalSymbol();
   string acct = StringFormat("%I64d", AccountInfoInteger(ACCOUNT_LOGIN));
   string url  = baseUrl + "/api/mt5-bridge/drawings?format=tsv&symbol=" + sym + "&account=" + acct;
   string headers = "Authorization: Bearer " + InpBridgeToken + "\r\n";

   char emptyPost[];
   char result[];
   string resHeaders;
   ResetLastError();
   int code = WebRequest("GET", url, headers, 4000, emptyPost, result, resHeaders);
   if(code == -1)
     {
      int err = GetLastError();
      g_lastStatus = StringFormat("WebRequest Err %d (whitelist URL di Options->EA)", err);
      UpdateStatusDisplay();
      return;
     }
   if(code == 401)
     {
      g_lastStatus = "Token Bridge salah (HTTP 401)";
      UpdateStatusDisplay();
      return;
     }
   if(code < 200 || code >= 300)
     {
      g_lastStatus = StringFormat("HTTP %d", code);
      UpdateStatusDisplay();
      return;
     }

   string payload = CharArrayToString(result, 0, WHOLE_ARRAY, CP_UTF8);
   StringTrimLeft(payload);
   StringTrimRight(payload);

   string lines[];
   int nLines = StringSplit(payload, '\n', lines);
   if(nLines <= 0)
     {
      g_lastStatus = "Kosong";
      UpdateStatusDisplay();
      return;
     }

   // Line 0: REV|<timestampMs>
   string header = lines[0];
   StringReplace(header, "\r", "");
   long rev = -1;
   if(StringFind(header, "REV|") == 0)
      rev = StringToInteger(StringSubstr(header, 4));
   else
     {
      g_lastStatus = "Format tidak dikenal";
      UpdateStatusDisplay();
      return;
     }

   // Skip redrawing when revision is unchanged (zero flicker / minimal CPU)
   if(rev == g_lastRevision)
     {
      g_lastStatus = "Sinkron (live)";
      UpdateStatusDisplay();
      return;
     }

   ObjectsDeleteAll(0, InpPrefix);
   int rendered = 0;

   for(int i = 1; i < nLines; i++)
     {
      string ln = lines[i];
      StringReplace(ln, "\r", "");
      if(StringFind(ln, "DRW|") != 0) continue;

      string cols[];
      int nCols = StringSplit(ln, '|', cols);
      if(nCols >= 16)
        {
         RenderDrawingRow(cols, nCols);
         rendered++;
        }
     }

   g_lastRevision = rev;
   g_lastCount    = rendered;
   g_lastStatus   = "Sinkron (updated)";
   ChartRedraw(0);
   UpdateStatusDisplay();
  }

//+------------------------------------------------------------------+
//| Lifecycle                                                        |
//+------------------------------------------------------------------+
int OnInit()
  {
   int interval = MathMax(1, InpPollSeconds);
   EventSetTimer(interval);
   PollDrawings();
   return INIT_SUCCEEDED;
  }

void OnDeinit(const int reason)
  {
   EventKillTimer();
   ObjectsDeleteAll(0, InpPrefix);
   if(InpShowStatusLabel) Comment("");
   ChartRedraw(0);
  }

void OnTimer()
  {
   PollDrawings();
  }
//+------------------------------------------------------------------+
