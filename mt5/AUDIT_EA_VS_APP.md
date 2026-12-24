# Audit Teknis: `TradeVault_SMC_SNR_EA.mq5` (v1) vs Engine App TradeVault (TwelveData)

Dokumen ini membandingkan secara langsung kode **EA MT5 v1** (`mt5/TradeVault_SMC_SNR_EA.mq5`) dengan **engine asli aplikasi** (`src/utils/velaSmcSnrIndicator.ts`, `src/utils/velaSnrSndIndicator.ts`, `src/utils/snrRegimeEngine.ts`, dan `src/utils/confluenceEngine.ts`), serta menganalisis hasil backtest `XAUUSD` dari file yang Anda kirim.

> **Penting:** Seluruh file engine di dalam aplikasi (`src/utils/*`) dan EA v1 (`mt5/TradeVault_SMC_SNR_EA.mq5`) **tidak diubah sama sekali**. Semua perbaikan dibuat terpisah di file baru: **`mt5/TradeVault_SMC_SNR_EA_v2.mq5`**.

---

## 1. Kenapa Hasil MT5 Strategy Tester Berbeda dengan Market Chart App (TwelveData)?

Ada **3 kategori penyebab utama**: (A) **bug logika & paritas algoritma di EA v1**, (B) **perbedaan eksekusi real broker MT5 vs simulasi OHLC app**, dan (C) **perbedaan rentang tanggal / regime pasar**.

### A. Temuan Bug & Perbedaan Logika Kritis di EA v1 vs App

| # | Komponen | Di App (Asli) | Di EA v1 (Bug / Beda) | Dampak ke Hasil Backtest | Status di v2 |
|---|----------|---------------|-----------------------|--------------------------|--------------|
| 1 | **SNR Zone Cap (`48` zona)** | `velaSnrSndIndicator.ts:1282-1292` menghapus zona dengan `lastTouchBarIndex` tertua saat `> 48` (alive `> 36`). | `TradeVault_SMC_SNR_EA.mq5:1490,1532` memakai `else if(zCount < 48)` — **tidak pernah menghapus zona lama**. | **FATAL.** Begitu 48 zona terisi di window 450 bar (termasuk zona mati), **zona Support/Resistance baru tidak pernah dibuat lagi**. Ini menjelaskan kenapa SNR Sep–Nov minus semua & Bounce/Flip jebol. | **FIXED** (pool persisten + eviction zona tertua) |
| 2 | **SNR Zone Cooldown (`8` bar)** | `velaSnrSndIndicator.ts:1492,1671` memblokir sinyal ulang di zona yang sama selama `ZONE_COOLDOWN_BARS = 8` bar (40 mnt). | `TradeVault_SMC_SNR_EA.mq5:1431-1697` membangun ulang array setiap bar, **tidak pernah mengecek maupun mengisi `lastSignalIdx`**. | **FATAL.** Zona basi yang sama terus menembak sinyal berulang-ulang sehingga memperparah drawdown. | **FIXED** (`g_snrZones[]` persisten + cooldown `8` bar) |
| 3 | **SNR Window History** | Mempertahankan zona secara persisten hingga 5.000 bar (batas kedaluwarsa 420 bar sejak sentuhan terakhir). | Rebuild dari nol hanya 450 bar terakhir. | Kehilangan zona aktif yang valid dari sebelum awal window 450 bar. | **FIXED** (seed 1.100 bar + update inkremental) |
| 4 | **M15 Structure `swingLen` & `gotPH/gotPL`** | `velaSmcSnrIndicator.ts:1780-1926`: **`swingLen = 5`** (pivot 11 bar), `strict <` kanan, guard `!gotPH`/`!gotPL`, dan `prevBar.close <= lastHigh`. | EA v1 line 794–826: **`swingLen = 2`** (pivot 5 bar penuh noise!), tanpa guard `gotPH`/`gotPL`, tanpa cek `prevBar.close`. | **SANGAT BESAR.** Struktur M15 EA v1 terlalu sensitif (sering fake flip BOS/CHoCH di pasar sideways seperti Jan–Apr). | **FIXED** (`swingLen = 5`, logika identik app) |
| 5 | **MSS vs CHoCH (M15)** | App membedakan `MSS` (`body > 1.5 * ATR`) dan `CHoCH`. App **hanya skip `CHoCH`** (`velaSmcSnrIndicator.ts:3702`), **bukan `MSS`**. | EA v1 line 814–826 melabeli **semua** pembalikan arah sebagai `lastEventChoch = true` lalu memblokir semuanya. | Melewatkan setup reversal A+ yang kuat (displacement `MSS`). | **FIXED** (enum `BOS`/`MSS`/`CHoCH`, skip hanya `CHoCH`) |
| 6 | **`pineM15Confluence` Bias** | `velaSmcSnrIndicator.ts:3732-3734` memakai `m15.pineBias`. | EA v1 line 1179 memakai `m15Ctx.bias`. | Perbedaan filter macro EMA200 pada V-reversal. | **FIXED** (`m15Ctx.pineBias`) |
| 7 | **Primary OB M15 & Geneclash Energy OB** | `primaryOb` memakai `scanDirectionalHealthyOrderBlock` (`confluenceEngine.ts:770-983`, 150 bar, strict `isUnmitigated`, bonus discount/premium `+16`). `multiOb` menggabungkan `scanValidOrderBlocks` + `scanGeneclashEnergyObs` (`n=2` fractal) + deduplikasi overlap 40%. | EA v1 menyamakan `primaryOb = multiOb[0]`, **menghapus `scanGeneclashEnergyObs`**, dan tanpa deduplikasi overlap. | Pemilihan zona Tier A+ dan Tier B berbeda cukup jauh dari chart app. | **FIXED** (keduanya di-porting penuh + dedup 40%) |
| 8 | **FVG Scanner M15 & M5** | `velaSmcSnrIndicator.ts:1635-1718`: wajib `c2Body >= 0.65 * ATR`, gap `<= 2.4 * ATR`, invalidasi `close < lo - 0.05*ATR \|\| low < lo - 0.30*ATR`, dedup overlap 40%. | EA v1 tidak mengecek `c2Body`, tidak membatasi gap maks `2.4 * ATR`, dan memakai mitigasi `0.25 * gap`. | Banyak FVG lemah/terlalu lebar ikut lolos sebagai sinyal di MT5. | **FIXED** |
| 9 | **Regime Classifier (`overlap` & `boxPts`)** | `snrRegimeEngine.ts:327-479`: overlap = **fraksi pasangan candle** dengan `overlap / minSpan >= 0.35`; `boxPts` = `crossings` (9) + `rangeToAtr` (4) + `insideBoxPct` (2); ADX 120 bar. | EA v1 menghitung **rata-rata `overlap / maxSpan`**, ADX 60 bar, serta mengabaikan `rangeToAtr` dan `insideBoxPct`. | Nilai overlap EA v1 selalu jauh lebih rendah → pasar sideways sering salah dikira trending! | **FIXED** |
| 10 | **SNR Rollover Filter UTC** | `velaSnrSndIndicator.ts:674-677`: `ROLLOVER_ONLY` memblokir **jam 21 & 22 UTC saja** (`SKIP_ASIA` = 21, 22, 0–6 UTC). | EA v1 line 357 memblokir **jam 21, 22, 23, dan 00 UTC** (salah geser 2 jam). | Sinyal sesi Asia awal & rollover berbeda dari app. | **FIXED** |
| 11 | **Timezone DST Statis** | Chart app memakai timestamp UTC asli (`new Date(ms).getUTCHours()`). | EA v1 memakai `InpBrokerGmtOffsetHr = 2` statis. Broker XAUUSD beralih **GMT+2 (musim dingin) ↔ GMT+3 (musim panas)** di Maret & Oktober/November. | Backtest Jan–Apr dan Sep–Dec mengalami **pergeseran jam filter sesi 1 jam** di setengah periode! | **FIXED** (Auto-DST US NY-Close / EU) |
| 12 | **Tier A+ Limit → Market Fallback** | App memasang pending Limit di midpoint dan membatalkan (`EXPIRED`/`INVALIDATED`) jika harga lari. | EA v1 line 1388–1394 **langsung masuk Market** saat harga sudah melewati midpoint! | Masuk telat di ujung candle impulsif dengan R:R buruk & SL lebih rawan kena. | **FIXED** (`InpAPlusStrictLimit = true`) |
| 13 | **Kedalaman Data & Cooldown Deal** | App memuat hingga 5.000 bar M5 (~1.666 M15). | EA v1 hanya `CopyRates` 520 M5 & 200 M15. Selain itu `SyncCooldownsFromClosedDeals` memakai `dealTime <= g_lastLossCheckTime` sehingga 2 close di detik sama bisa terlewat. | EMA200/struktur M15 kurang matang & potensi cooldown terlewat. | **FIXED** (`1200` M5, `600` M15, dedup by ticket) |

### B. Perbedaan Real Market MT5 vs Simulasi TwelveData App
1. **Spread & slippage nyata:** App mengevaluasi OHLC tanpa spread dinamis; MT5 Strategy Tester mengenakan spread asli (terutama melebar di rollover/news), stop level, dan komisi/swap. Di EA v1, `InpMaxSpreadPoints = 0` (tanpa batas spread!).
2. **Urutan tick intrabar:** Jika dalam satu candle M5 menyentuh area TP sekaligus SL, MT5 memakai tick historis berurutan; app memakai aturan konservatif bar OHLC.
3. **Beda feed candle broker vs TwelveData:** Level high/low wick XAUUSD bisa selisih 0.2–0.8 USD antar liquidity provider — cukup untuk memicu/tidak memicu sweep `2 pip` (`0.20 USD`) atau invalidasi FVG.

### C. Kenapa Terjadi Drawdown Besar di Tengah Backtest?
1. EA v1 **tidak memiliki proteksi drawdown** (`MaxDailyLoss`, `MaxEquityDDPause`, `ConsecLossPause`, dan `Risk Throttle` saat equity turun).
2. Ketika `InpEngineMode = TV_MODE_BOTH` aktif, EA v1 mengizinkan **1 SMC + 1 SNR terbuka bersamaan** (eksposur ganda hingga **2× risiko** = 3% saat keduanya searah kena news spike XAUUSD).
3. `Lot 0.1` tetap pada modal `$1,000` di XAUUSD dengan SL 50–70 pips berarti risiko `$50–$70` (**5%–7% per trade!**). Jika Anda memakai `0.10 lot` bukan `1.5% risk`, hanya 5–6 loss beruntun sudah memakan 30–40% modal!
4. Menjalankan `Tier High Risk`, `Bounce`, dan `Flip` di kondisi market choppy (Jan–Apr & Okt–Nov 2026) menghasilkan losing streak panjang.

---

## 2. Bedah Hasil Backtest Anda (`Hasil_backtest_XAUUSD_chart_mt5_ced315e9.txt`)

Catatan koreksi kecil pada angka persentase di catatan Anda (modal awal `$1,000`):
- Baris 30: `Tier A 1:3 (1.207)` = **`+20,7%`**, bukan `200,7%`.
- Baris 32: `Tier B 1:3 (1.186)` = **`+18,6%`**, bukan `10,86%`.

### Pola Penting dari Data Anda (XAUUSD 2026)
| Periode | Karakter Market | SMC | SNR (4 sentuhan, OppZoneTP=false) |
|---------|-----------------|-----|-----------------------------------|
| **Jan 2026** | Choppy awal tahun | Tier A 1:2 `+2.6%` (6 sinyal); Tier B 1:3 **`+12.1%`**, 1:2 `+4.4%`, 1:1 minus; HR **semua minus** | — |
| **Jan – Mar 2026** | Sideways/Reversal berat | **Tier A, B, HR semuanya minus** | — |
| **Jan – Apr 2026** | Mulai membaik Apr | Tier A 1:1 `+2.5%`, 1:2 **`+15.3%`**, Max minus; B & HR **minus semua** | — |
| **Sep – Okt 2026** | Trending kuat | Tier A `+7.3% / +7.7% / +20.7%`; Tier B 1:3 **`+18.6%`**; HR `+2.2%..+7.7%` | 1:1 minus, 1:2 **`+40.3%`**, 1:3 **`+126.5%`** |
| **Sep – Nov 2026** | Reversal/Pullback kuat | Tier A `+20.5% / +22.4% / +19.8%`; Tier B 1:3 **`+102.0%`**; HR 1:1 **`+112.5%`** | **Semua minus** (drawdown besar antara Okt–Nov) |
| **Sep – 24 Des 2026** | Trending + Volatil | Tier A `+7.5%..+12.0%`; Tier B **`+87.5% / +140.3% / +254.6%`** (`$3,546`); HR hanya 1:1 profit | **SFP profit di semua RR (`+115%..+128%`)**! **Bounce & Flip minus semua**! |

**Kesimpulan dari data Anda:**
1. **Engine app & MT5 tidak "palsu" — market XAUUSD 2026 punya 2 regime kontras:** Jan–Apr (choppy/reversal) vs Sep–Des (trending kuat). Rentang candle TwelveData di layar app biasanya lebih pendek (sekitar 5.000 bar M5 ≈ 17–25 hari trading terakhir) sehingga tampak seperti hasil Sep–Des.
2. **Setup paling tahan banting di data Anda:**
   - **SMC:** `Tier A+` & `Tier B` (target `1:2` atau `1:3`), **matikan `Tier High Risk`** untuk konsistensi DD.
   - **SNR:** **`SFP` (Liquidity Sweep)** menang di semua R:R (`$2,157 / $2,049 / $2,279`), sedangkan `Bounce` dan `Flip` sangat rentan bug EA v1 + regime trending.

---

## 3. Cara Menguji `TradeVault_SMC_SNR_EA_v2.mq5` di MT5 PC

1. Salin `mt5/TradeVault_SMC_SNR_EA_v2.mq5` ke folder `MQL5/Experts/` di MT5 PC.
2. Buka **MetaEditor** → tekan **`F7` (Compile)** (pastikan `0 errors`).
3. Di **Strategy Tester**: pilih **`Every tick based on real ticks`** (atau `1 minute OHLC` untuk uji cepat awal), timeframe **`M5`**, modal `$1,000`, simbol **`XAUUSD`**.
4. Catatan: Untuk menguji **2 periode penuh (Jan–Apr 2026 dan Jan–Des 2026)**, biarkan `InpDstMode = TV_DST_AUTO_US_NYCLOSE` (sesuai broker NY-close umum seperti ICMarkets/Exness/Valetax; bila broker pakai waktu EU, pilih `TV_DST_AUTO_EU`).
5. Setelah test selesai, buka tab **Journal / Logs** Strategy Tester untuk melihat ringkasan otomatis `=== TradeVault EA v2 Summary ===` (jumlah sinyal per tier, jumlah yang diblokir spread/daily/consec/DD, `MaxObsDD%`, dan offset DST terakhir).

### 3 Preset Uji yang Direkomendasikan
1. **Preset A — SMC Konservatif (Rekomendasi Utama untuk Drawdown Rendah):**
   - `InpEngineMode = TV_MODE_SMC_ONLY`
   - `InpShowTierAPlus = true`, `InpShowTierB = true`, `InpShowTierHighRisk = false`
   - `InpSmcTargetMode = TV_TP2` (uji bandingkan dengan `TV_TP_MAX`)
   - `InpSmcAutoBE = true`, `InpSmcBeTriggerR = 1.2` (atau `1.5` untuk paritas app)
   - `InpAPlusStrictLimit = true`
   - `InpRiskPercent = 1.0`, `InpMaxSpreadPoints = 40`, `InpMaxDailyLossPct = 3.0`, `InpDdReduceRiskAtPct = 6.0`, `InpMaxEquityDdPausePct = 12.0`, `InpMaxConsecLossesPause = 3`
2. **Preset B — SNR SFP Only (Sesuai Pemenang Data Sep–Des Anda):**
   - `InpEngineMode = TV_MODE_SNR_ONLY`
   - `InpSnrShowSfp = true`, `InpSnrShowBounce = false`, `InpSnrShowFlip = false`
   - `InpSnrMinTouches = 4`, `InpSnrTargetMode = TV_TP2`, `InpSnrRegimeFilter = TV_REGIME_SIDEWAYS`
   - Proteksi DD sama seperti Preset A.
3. **Preset C — Gabungan Auto Regime:**
   - `InpEngineMode = TV_MODE_AUTO_REGIME`
   - `InpMaxTotalPositions = 1` (penting agar SMC & SNR tidak menumpuk risiko ganda!)
   - `InpShowTierHighRisk = false`, `InpSnrShowSfp = true`, `InpSnrShowBounce = false`, `InpSnrShowFlip = false`

> **Catatan Kejujuran Teknis:** Karena lingkungan kerja ini tidak memiliki compiler MetaEditor Windows/MQL5, file `.mq5` tidak dapat dikompilasi di sini — silakan tekan **`F7` di MetaEditor** pada PC Anda. Jika ada pesan error/warning dari MetaEditor, kirimkan teksnya agar langsung diperbaiki.
