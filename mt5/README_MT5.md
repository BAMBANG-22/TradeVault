# TradeVault SMC + SNR/SND Expert Advisor (MT5)

File `TradeVault_SMC_SNR_EA.mq5` memindahkan logika mesin sinyal **TradeVault** ke format **MQL5 Expert Advisor** agar bisa di-compile menjadi `.ex5` dan diuji pada **MT5 Strategy Tester** memakai candle & tick asli broker MT5 Anda.

## Fitur Engine yang Disertakan
- **4 Mode Mesin (`InpEngineMode`)**:
  - `TV_MODE_BOTH`: Menjalankan **SMC** dan **SNR/SND** secara bersamaan dengan Magic Number terpisah (setara HUD **Total** di aplikasi).
  - `TV_MODE_SMC_ONLY`: Fokus struktur M15 (HTF Bias + OB + FVG) + eksekusi M5 (Sweep + MSS/CHoCH + Tier A+ / B / HR).
  - `TV_MODE_SNR_ONLY`: Fokus zona Support/Resistance multi-touch (**Bounce**, **Flip RBS/SBR**, dan **SFP**).
  - `TV_MODE_AUTO_REGIME`: Memilih SMC saat market trending dan SNR saat market sideways/ranging berdasarkan ADX(14) & Efficiency Ratio(16).
- **Target TP Terpisah (`InpSmcTargetMode` & `InpSnrTargetMode`)**:
  - Pilih bebas **TP1 (1:1)**, **TP2 (1:2)**, atau **TP Maksimal (1:3)** per engine.
- **Modal & Lot Sesuai Modal (`InpLotMode`)**:
  - `TV_LOT_AUTO_RISK`: Menghitung ukuran lot otomatis dari `Account Balance × InpRiskPercent% / Risiko SL (dalam tick value broker)` lalu dibulatkan ke bawah sesuai kelipatan `volume step` broker.
  - `TV_LOT_FIXED`: Menggunakan `InpFixedLot`.
- **Auto Breakeven (+1.5R)**, **Filter Sesi Mati / Rollover**, **Max SL Envelope (40–90)**, dan **Limit Expiry A+ (8 bar M5)**.

## Cara Pasang & Backtest di MetaTrader 5
1. Buka **MetaTrader 5** → tekan **`F4`** untuk membuka **MetaEditor**.
2. Di panel *Navigator* sebelah kiri, klik kanan folder **`Experts`** → **Open Folder**.
3. Salin file **`TradeVault_SMC_SNR_EA.mq5`** ke folder `MQL5\Experts\`.
4. Kembali ke MetaEditor → tekan **`F5` (Refresh)** di Navigator, buka file `TradeVault_SMC_SNR_EA.mq5`, lalu tekan **`F7` (Compile)** hingga muncul `0 errors`.
5. Kembali ke MetaTrader 5 → tekan **`Ctrl + R`** (**Strategy Tester**):
   - **Expert**: `TradeVault_SMC_SNR_EA`
   - **Symbol**: `XAUUSD` (atau pair lain seperti `EURUSD`, `USDJPY`, `BTCUSD`)
   - **Timeframe**: **`M5`** (EA otomatis menarik struktur **M15** secara internal)
   - **Modeling**: **`Every tick based on real ticks`**
   - **Inputs**: Atur **Target TP**, **Lot Mode (`Lot Sesuai Modal`)**, dan **Offset Jam Broker (`InpBrokerGmtOffsetHr`)** sesuai waktu server broker Anda (umumnya `2` saat musim dingin atau `3` saat DST).
6. Klik **Start** (aktifkan **Visual mode** jika ingin melihat kotak zona SMC/SNR & eksekusi order langsung di chart MT5).
