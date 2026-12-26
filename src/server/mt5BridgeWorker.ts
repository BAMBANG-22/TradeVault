import fs from 'fs';
import path from 'path';
import type { OHLCV } from '@luxalgo/vela';
import {
  loadStoredTradingConfluenceMode,
  type TradingConfluenceMode,
} from '../utils/confluenceEngine';
import {
  DEFAULT_VELA_SMC_SNR_SETTINGS,
  evaluateVelaSmcSnrWalkForward,
  normalizeVelaSmcSnrSettings,
  normalizeVelaTickerKey,
  type VelaSmcSnrSettings,
  type VelaWalkForwardCache,
} from '../utils/velaSmcSnrIndicator';
import {
  DEFAULT_VELA_SNR_SND_SETTINGS,
  evaluateVelaSnrSndWalkForward,
  normalizeVelaSnrSndSettings,
  type VelaSnrSndSettings,
  type VelaSnrWalkForwardCache,
} from '../utils/velaSnrSndIndicator';
import {
  DEFAULT_VELA_MICRO_STEP_SETTINGS,
  evaluateVelaMicroStepWalkForward,
  normalizeVelaMicroStepSettings,
  type VelaMicroStepSettings,
  type VelaMicroStepWalkForwardCache,
} from '../utils/velaMicroStepIndicator';
import {
  collectFreshBridgeSignals,
  type Mt5BridgeOutboundSignal,
} from '../utils/mt5BridgeClient';

export type Mt5WorkerFeedPreference = 'twelvedata' | 'binance';

export interface Mt5BridgeWorkerConfig {
  enabled: boolean;
  symbols: string[];
  feedPreference: Mt5WorkerFeedPreference;
  smcEnabled: boolean;
  snrEnabled: boolean;
  microStepEnabled: boolean;
  cryptoEnabled: boolean;
  lotSize: number;
  pollIntervalSec: number;
  tradingConfluenceMode: TradingConfluenceMode;
  mt5PriceOffset: number;
  smcSettings: VelaSmcSnrSettings;
  snrSettings: VelaSnrSndSettings;
  microStepSettings: VelaMicroStepSettings;
  cryptoSettings?: Record<string, unknown>;
}

export interface Mt5BridgeWorkerStatus {
  enabled: boolean;
  running: boolean;
  inFlight: boolean;
  symbols: string[];
  feedPreference: Mt5WorkerFeedPreference;
  smcEnabled: boolean;
  snrEnabled: boolean;
  microStepEnabled: boolean;
  cryptoEnabled: boolean;
  lotSize: number;
  pollIntervalSec: number;
  twelveDataKeyConfigured: boolean;
  lastRunAtMs: number | null;
  lastSuccessAtMs: number | null;
  lastError: string | null;
  lastSourceUsed: string | null;
  barCountsBySymbol: Record<string, number>;
  lastBarTimeBySymbol: Record<string, number | null>;
  detectedLiveSignals: number;
  enqueuedTotal: number;
}

interface WorkerSymbolMeta {
  ticker: string;
  binanceSymbol: string | null;
  twelveDataSymbol: string | null;
  decimals: number;
  is24x7: boolean;
}

const KNOWN_SYMBOL_META: Record<string, WorkerSymbolMeta> = {
  XAUUSD: {
    ticker: 'XAUUSD',
    binanceSymbol: 'PAXGUSDT',
    twelveDataSymbol: 'XAU/USD',
    decimals: 2,
    is24x7: false,
  },
  XAGUSD: {
    ticker: 'XAGUSD',
    binanceSymbol: null,
    twelveDataSymbol: 'XAG/USD',
    decimals: 3,
    is24x7: false,
  },
  EURUSD: {
    ticker: 'EURUSD',
    binanceSymbol: 'EURUSDT',
    twelveDataSymbol: 'EUR/USD',
    decimals: 5,
    is24x7: false,
  },
  GBPUSD: {
    ticker: 'GBPUSD',
    binanceSymbol: 'GBPUSDT',
    twelveDataSymbol: 'GBP/USD',
    decimals: 5,
    is24x7: false,
  },
  USDJPY: {
    ticker: 'USDJPY',
    binanceSymbol: null,
    twelveDataSymbol: 'USD/JPY',
    decimals: 3,
    is24x7: false,
  },
  GBPJPY: {
    ticker: 'GBPJPY',
    binanceSymbol: null,
    twelveDataSymbol: 'GBP/JPY',
    decimals: 3,
    is24x7: false,
  },
  EURJPY: {
    ticker: 'EURJPY',
    binanceSymbol: null,
    twelveDataSymbol: 'EUR/JPY',
    decimals: 3,
    is24x7: false,
  },
  AUDUSD: {
    ticker: 'AUDUSD',
    binanceSymbol: 'AUDUSDT',
    twelveDataSymbol: 'AUD/USD',
    decimals: 5,
    is24x7: false,
  },
  USDCAD: {
    ticker: 'USDCAD',
    binanceSymbol: null,
    twelveDataSymbol: 'USD/CAD',
    decimals: 5,
    is24x7: false,
  },
  USDCHF: {
    ticker: 'USDCHF',
    binanceSymbol: null,
    twelveDataSymbol: 'USD/CHF',
    decimals: 5,
    is24x7: false,
  },
  EURGBP: {
    ticker: 'EURGBP',
    binanceSymbol: null,
    twelveDataSymbol: 'EUR/GBP',
    decimals: 5,
    is24x7: false,
  },
  BTCUSD: {
    ticker: 'BTCUSD',
    binanceSymbol: 'BTCUSDT',
    twelveDataSymbol: 'BTC/USD',
    decimals: 2,
    is24x7: true,
  },
  ETHUSD: {
    ticker: 'ETHUSD',
    binanceSymbol: 'ETHUSDT',
    twelveDataSymbol: 'ETH/USD',
    decimals: 2,
    is24x7: true,
  },
  SOLUSD: {
    ticker: 'SOLUSD',
    binanceSymbol: 'SOLUSDT',
    twelveDataSymbol: 'SOL/USD',
    decimals: 2,
    is24x7: true,
  },
};

const M5_BAR_MS = 5 * 60_000;
const MAX_CACHED_BARS = 5000;
const SYMBOL_REGEX = /^[A-Z0-9._-]{3,16}$/;

function resolveWorkerSymbolMeta(rawTicker: string): WorkerSymbolMeta {
  const clean = normalizeVelaTickerKey(rawTicker);
  if (KNOWN_SYMBOL_META[clean]) return KNOWN_SYMBOL_META[clean];

  const isCrypto =
    clean.includes('BTC') ||
    clean.includes('ETH') ||
    clean.includes('SOL') ||
    clean.includes('XRP') ||
    clean.includes('BNB') ||
    clean.endsWith('USDT');
  const baseTicker = clean.endsWith('USDT')
    ? clean.slice(0, -4)
    : clean.endsWith('USD') && clean.length > 3
      ? clean.slice(0, -3)
      : '';
  const twelveDataSymbol =
    clean.length === 6
      ? `${clean.slice(0, 3)}/${clean.slice(3)}`
      : isCrypto && baseTicker
        ? `${baseTicker}/USD`
        : clean;
  const decimals = clean.includes('IDR')
    ? 0
    : clean.includes('JPY') || clean.includes('XAG')
      ? 3
      : isCrypto || clean.includes('XAU') || clean.includes('US30') || clean.includes('NAS100')
        ? 2
        : 5;
  return {
    ticker: clean || 'XAUUSD',
    binanceSymbol: isCrypto && baseTicker ? `${baseTicker}USDT` : null,
    twelveDataSymbol,
    decimals,
    is24x7: isCrypto,
  };
}

function isWeekendBar(timeMs: number, is24x7: boolean): boolean {
  if (is24x7) return false;
  const d = new Date(timeMs);
  const day = d.getUTCDay();
  const hour = d.getUTCHours();
  if (day === 6 || day === 0) return true;
  if (day === 5 && hour >= 22) return true;
  return false;
}

function sanitizeM5Bars(bars: readonly OHLCV[], is24x7: boolean, limit = MAX_CACHED_BARS): OHLCV[] {
  const filtered: OHLCV[] = [];
  for (const bar of bars) {
    if (
      !bar ||
      !Number.isFinite(bar.time) ||
      !Number.isFinite(bar.open) ||
      !Number.isFinite(bar.high) ||
      !Number.isFinite(bar.low) ||
      !Number.isFinite(bar.close)
    ) {
      continue;
    }
    if (bar.open === bar.high && bar.high === bar.low && bar.low === bar.close) {
      continue;
    }
    if (isWeekendBar(bar.time, is24x7)) continue;
    filtered.push(bar);
  }
  filtered.sort((a, b) => a.time - b.time);
  const deduped: OHLCV[] = [];
  let lastTime = -1;
  for (const bar of filtered) {
    if (bar.time !== lastTime) {
      deduped.push(bar);
      lastTime = bar.time;
    } else if (deduped.length > 0) {
      deduped[deduped.length - 1] = bar;
    }
  }
  return deduped.length > limit ? deduped.slice(-limit) : deduped;
}

function sanitizeErrorText(raw: unknown): string {
  return String(raw ?? 'Unknown error')
    .replace(/apikey=[^&\s]+/gi, 'apikey=[REDACTED]')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
}

export function createDefaultWorkerConfig(): Mt5BridgeWorkerConfig {
  return {
    enabled: false,
    symbols: ['XAUUSD'],
    feedPreference: 'twelvedata',
    smcEnabled: true,
    snrEnabled: true,
    microStepEnabled: false,
    cryptoEnabled: false,
    lotSize: 0.1,
    pollIntervalSec: 120,
    tradingConfluenceMode: loadStoredTradingConfluenceMode(),
    mt5PriceOffset: 0,
    smcSettings: { ...DEFAULT_VELA_SMC_SNR_SETTINGS },
    snrSettings: { ...DEFAULT_VELA_SNR_SND_SETTINGS },
    microStepSettings: { ...DEFAULT_VELA_MICRO_STEP_SETTINGS },
  };
}

export function normalizeWorkerConfig(
  raw?: Partial<Mt5BridgeWorkerConfig> | Record<string, unknown> | null,
  fallback?: Mt5BridgeWorkerConfig
): Mt5BridgeWorkerConfig {
  const base = fallback ?? createDefaultWorkerConfig();
  const src = (raw ?? {}) as Record<string, unknown>;

  const rawSymbols = Array.isArray(src.symbols) ? src.symbols : base.symbols;
  const cleanSymbols: string[] = [];
  for (const s of rawSymbols) {
    const clean = normalizeVelaTickerKey(String(s ?? ''));
    if (clean && SYMBOL_REGEX.test(clean) && !cleanSymbols.includes(clean)) {
      cleanSymbols.push(clean);
    }
    if (cleanSymbols.length >= 3) break;
  }
  if (cleanSymbols.length === 0) cleanSymbols.push('XAUUSD');

  const feedPreference: Mt5WorkerFeedPreference =
    src.feedPreference === 'binance' || src.feedPreference === 'twelvedata'
      ? src.feedPreference
      : base.feedPreference;

  const rawLot = Number(src.lotSize);
  const lotSize =
    Number.isFinite(rawLot) && rawLot >= 0.01 && rawLot <= 100
      ? Number(rawLot.toFixed(2))
      : base.lotSize;

  const rawPoll = Number(src.pollIntervalSec);
  const pollIntervalSec = Number.isFinite(rawPoll)
    ? Math.max(30, Math.min(300, Math.round(rawPoll)))
    : base.pollIntervalSec;

  const modeRaw = src.tradingConfluenceMode;
  const tradingConfluenceMode: TradingConfluenceMode =
    modeRaw === 'SCALP' || modeRaw === 'SWING' ? modeRaw : base.tradingConfluenceMode;

  const rawOffset = Number(src.mt5PriceOffset);
  const mt5PriceOffset =
    Number.isFinite(rawOffset) && Math.abs(rawOffset) <= 250
      ? Number(rawOffset.toFixed(2))
      : base.mt5PriceOffset;

  return {
    enabled: typeof src.enabled === 'boolean' ? src.enabled : base.enabled,
    symbols: cleanSymbols,
    feedPreference,
    smcEnabled: typeof src.smcEnabled === 'boolean' ? src.smcEnabled : base.smcEnabled,
    snrEnabled: typeof src.snrEnabled === 'boolean' ? src.snrEnabled : base.snrEnabled,
    microStepEnabled:
      typeof src.microStepEnabled === 'boolean' ? src.microStepEnabled : base.microStepEnabled,
    // Crypto runs on Binance USDⓈ-M Futures (USDT/Qty), never through MT5 lot bridge
    cryptoEnabled: false,
    lotSize,
    pollIntervalSec,
    tradingConfluenceMode,
    mt5PriceOffset,
    smcSettings: normalizeVelaSmcSnrSettings(
      (src.smcSettings as Partial<VelaSmcSnrSettings>) ?? base.smcSettings
    ),
    snrSettings: normalizeVelaSnrSndSettings(
      (src.snrSettings as Partial<VelaSnrSndSettings>) ?? base.snrSettings
    ),
    microStepSettings: normalizeVelaMicroStepSettings(
      (src.microStepSettings as Partial<VelaMicroStepSettings>) ?? base.microStepSettings
    ),
  };
}

export class Mt5BridgeBackgroundWorker {
  private readonly dataDir: string;
  private readonly onEnqueueSignals: (signals: Mt5BridgeOutboundSignal[]) => {
    acceptedIds: string[];
    skippedIds: string[];
  };
  private config: Mt5BridgeWorkerConfig;
  private timer: NodeJS.Timeout | null = null;
  private inFlight = false;
  private twelveDataCooldownUntilMs = 0;

  private readonly barsBySymbol = new Map<string, OHLCV[]>();
  private readonly smcCacheBySymbol = new Map<string, VelaWalkForwardCache | null>();
  private readonly snrCacheBySymbol = new Map<string, VelaSnrWalkForwardCache | null>();
  private readonly microStepCacheBySymbol = new Map<
    string,
    VelaMicroStepWalkForwardCache | null
  >();

  private lastRunAtMs: number | null = null;
  private lastSuccessAtMs: number | null = null;
  private lastError: string | null = null;
  private lastSourceUsed: string | null = null;
  private detectedLiveSignals = 0;
  private enqueuedTotal = 0;

  constructor(params: {
    dataDir: string;
    initialConfig: Mt5BridgeWorkerConfig;
    onEnqueueSignals: (signals: Mt5BridgeOutboundSignal[]) => {
      acceptedIds: string[];
      skippedIds: string[];
    };
  }) {
    this.dataDir = path.resolve(params.dataDir);
    this.config = normalizeWorkerConfig(params.initialConfig);
    this.onEnqueueSignals = params.onEnqueueSignals;
  }

  private getServerTwelveDataKey(): string {
    return (
      process.env.TWELVE_DATA_API_KEY ||
      process.env.VITE_TWELVE_DATA_API_KEY ||
      ''
    ).trim();
  }

  private resolveCandleCacheFile(symbol: string): string | null {
    const clean = normalizeVelaTickerKey(symbol);
    if (!SYMBOL_REGEX.test(clean)) return null;
    const resolved = path.resolve(this.dataDir, `mt5_bridge_candles_${clean}_M5.json`);
    if (!resolved.startsWith(this.dataDir + path.sep)) return null;
    return resolved;
  }

  private loadCachedBars(symbol: string, is24x7: boolean): OHLCV[] {
    const mem = this.barsBySymbol.get(symbol);
    if (mem && mem.length > 0) return mem;
    const filePath = this.resolveCandleCacheFile(symbol);
    if (!filePath || !fs.existsSync(filePath)) return [];
    try {
      const raw = fs.readFileSync(filePath, 'utf8');
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      const clean = sanitizeM5Bars(parsed as OHLCV[], is24x7, MAX_CACHED_BARS);
      this.barsBySymbol.set(symbol, clean);
      return clean;
    } catch {
      return [];
    }
  }

  private saveCachedBars(symbol: string, bars: OHLCV[]): void {
    this.barsBySymbol.set(symbol, bars);
    const filePath = this.resolveCandleCacheFile(symbol);
    if (!filePath) return;
    try {
      fs.mkdirSync(this.dataDir, { recursive: true });
      const tmpPath = `${filePath}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(bars), 'utf8');
      fs.renameSync(tmpPath, filePath);
    } catch {
      // Non-fatal disk cache failure
    }
  }

  private async fetchJsonWithTimeout<T>(url: string, timeoutMs = 12_000): Promise<T | null> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const res = await fetch(url, {
        method: 'GET',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
        signal: controller.signal,
      });
      if (!res.ok) return null;
      return (await res.json()) as T;
    } catch {
      return null;
    } finally {
      clearTimeout(timer);
    }
  }

  private async fetchTwelveDataM5(
    meta: WorkerSymbolMeta,
    outputSize: number,
    endMs?: number
  ): Promise<{ bars: OHLCV[]; errorNote?: string }> {
    const apiKey = this.getServerTwelveDataKey();
    if (!meta.twelveDataSymbol) return { bars: [], errorNote: 'Symbol tidak didukung TwelveData' };
    if (apiKey.length <= 5) {
      return {
        bars: [],
        errorNote: 'TWELVE_DATA_API_KEY belum disetel di environment server.',
      };
    }
    if (Date.now() < this.twelveDataCooldownUntilMs) {
      return { bars: [], errorNote: 'TwelveData cooldown aktif (rate limit).' };
    }

    const qs = new URLSearchParams({
      symbol: meta.twelveDataSymbol,
      interval: '5min',
      outputsize: String(Math.min(Math.max(outputSize, 20), 5000)),
      timezone: 'UTC',
      apikey: apiKey,
    });
    if (endMs !== undefined && Number.isFinite(endMs)) {
      qs.set('end_date', new Date(endMs).toISOString().replace('T', ' ').slice(0, 19));
    }

    const data = await this.fetchJsonWithTimeout<any>(
      `https://api.twelvedata.com/time_series?${qs.toString()}`,
      outputSize >= 1500 ? 15_000 : 10_000
    );
    if (!data) return { bars: [], errorNote: 'TwelveData timeout / tidak merespons.' };
    if (data.status === 'error') {
      const msg = sanitizeErrorText(data.message || 'TwelveData error');
      if (data.code === 429 || /credit|limit|minute/i.test(msg)) {
        this.twelveDataCooldownUntilMs = Date.now() + 65_000;
      }
      return { bars: [], errorNote: msg };
    }
    if (!Array.isArray(data.values) || data.values.length === 0) {
      return { bars: [], errorNote: 'TwelveData mengembalikan data kosong.' };
    }

    const rawMapped: OHLCV[] = data.values
      .slice()
      .reverse()
      .map((row: any) => {
        const rawDt = String(row.datetime || '');
        const iso = rawDt.includes(' ') ? `${rawDt.replace(' ', 'T')}Z` : rawDt;
        const timeMs = new Date(iso).getTime();
        const vol = row.volume !== undefined ? parseFloat(row.volume) : NaN;
        return {
          time: timeMs,
          open: Number(parseFloat(row.open).toFixed(meta.decimals)),
          high: Number(parseFloat(row.high).toFixed(meta.decimals)),
          low: Number(parseFloat(row.low).toFixed(meta.decimals)),
          close: Number(parseFloat(row.close).toFixed(meta.decimals)),
          volume: Number.isFinite(vol) ? vol : undefined,
        };
      });

    let clean = sanitizeM5Bars(rawMapped, meta.is24x7, MAX_CACHED_BARS);

    // Fetch 1 backward compensation page on initial deep load so non-24x7 assets get full history
    if (
      outputSize >= 3000 &&
      !meta.is24x7 &&
      rawMapped.length >= 4500 &&
      clean.length < 4300 &&
      Date.now() >= this.twelveDataCooldownUntilMs
    ) {
      const earliestRawMs = rawMapped[0]?.time;
      if (Number.isFinite(earliestRawMs)) {
        const qs2 = new URLSearchParams({
          symbol: meta.twelveDataSymbol,
          interval: '5min',
          outputsize: String(Math.min(4000, Math.ceil((MAX_CACHED_BARS - clean.length) * 1.65))),
          timezone: 'UTC',
          end_date: new Date(earliestRawMs - M5_BAR_MS)
            .toISOString()
            .replace('T', ' ')
            .slice(0, 19),
          apikey: apiKey,
        });
        const data2 = await this.fetchJsonWithTimeout<any>(
          `https://api.twelvedata.com/time_series?${qs2.toString()}`,
          15_000
        );
        if (data2?.status === 'ok' && Array.isArray(data2.values) && data2.values.length > 0) {
          const mapped2: OHLCV[] = data2.values
            .slice()
            .reverse()
            .map((row: any) => {
              const rawDt = String(row.datetime || '');
              const iso = rawDt.includes(' ') ? `${rawDt.replace(' ', 'T')}Z` : rawDt;
              return {
                time: new Date(iso).getTime(),
                open: Number(parseFloat(row.open).toFixed(meta.decimals)),
                high: Number(parseFloat(row.high).toFixed(meta.decimals)),
                low: Number(parseFloat(row.low).toFixed(meta.decimals)),
                close: Number(parseFloat(row.close).toFixed(meta.decimals)),
              };
            });
          clean = sanitizeM5Bars([...mapped2, ...rawMapped], meta.is24x7, MAX_CACHED_BARS);
        }
      }
    }

    return { bars: clean };
  }

  private async fetchBinanceM5(
    meta: WorkerSymbolMeta,
    limit: number
  ): Promise<{ bars: OHLCV[]; errorNote?: string }> {
    if (!meta.binanceSymbol) {
      return { bars: [], errorNote: `${meta.ticker} tidak tersedia di Binance.` };
    }
    const targetClean = Math.min(Math.max(limit, 30), MAX_CACHED_BARS);
    const maxPages = Math.min(9, Math.max(1, Math.ceil((targetClean * (meta.is24x7 ? 1.05 : 1.7)) / 1000)));
    const collected: OHLCV[] = [];
    let cursorTo: number | undefined;

    for (let page = 0; page < maxPages; page++) {
      const qs = new URLSearchParams({
        symbol: meta.binanceSymbol,
        interval: '5m',
        limit: String(page === 0 && maxPages === 1 ? Math.min(1000, targetClean) : 1000),
      });
      if (cursorTo !== undefined) qs.set('endTime', String(cursorTo));

      const urls = meta.is24x7
        ? [
            `https://fapi.binance.com/fapi/v1/klines?${qs.toString()}`,
            `https://data-api.binance.vision/api/v3/klines?${qs.toString()}`,
            `https://api.binance.com/api/v3/klines?${qs.toString()}`,
          ]
        : [
            `https://data-api.binance.vision/api/v3/klines?${qs.toString()}`,
            `https://api.binance.com/api/v3/klines?${qs.toString()}`,
          ];
      let raw: any[] | null = null;
      for (const u of urls) {
        const res = await this.fetchJsonWithTimeout<any[]>(u, 9000);
        if (Array.isArray(res) && res.length > 0) {
          raw = res;
          break;
        }
      }
      if (!raw || raw.length === 0) break;

      const earliestRawMs = Math.floor(Number(raw[0]?.[0]));
      const mapped: OHLCV[] = raw.map((row: any[]) => ({
        time: Math.floor(Number(row[0])),
        open: Number(parseFloat(row[1]).toFixed(meta.decimals)),
        high: Number(parseFloat(row[2]).toFixed(meta.decimals)),
        low: Number(parseFloat(row[3]).toFixed(meta.decimals)),
        close: Number(parseFloat(row[4]).toFixed(meta.decimals)),
        volume: Number.isFinite(parseFloat(row[5])) ? parseFloat(row[5]) : undefined,
      }));
      collected.push(...sanitizeM5Bars(mapped, meta.is24x7, MAX_CACHED_BARS));
      if (sanitizeM5Bars(collected, meta.is24x7, MAX_CACHED_BARS).length >= targetClean) break;
      if (raw.length < 1000 || !Number.isFinite(earliestRawMs)) break;
      if (cursorTo !== undefined && earliestRawMs - 1 >= cursorTo) break;
      cursorTo = earliestRawMs - 1;
    }

    const clean = sanitizeM5Bars(collected, meta.is24x7, targetClean);
    return {
      bars: clean,
      errorNote: clean.length === 0 ? 'Binance mengembalikan data kosong.' : undefined,
    };
  }

  private async refreshBarsForSymbol(meta: WorkerSymbolMeta): Promise<{
    bars: OHLCV[];
    sourceUsed: string;
    errorNote?: string;
  }> {
    const existing = this.loadCachedBars(meta.ticker, meta.is24x7);
    const nowMs = Date.now();

    if (!meta.is24x7 && isWeekendBar(nowMs, false) && existing.length >= 2000) {
      return { bars: existing, sourceUsed: 'cache (market libur)' };
    }

    const hasDeepHistory = existing.length >= 2000;
    const newestMs = hasDeepHistory ? existing[existing.length - 1].time : 0;
    const missingBars = hasDeepHistory
      ? Math.ceil(Math.max(0, nowMs - newestMs) / M5_BAR_MS)
      : MAX_CACHED_BARS;
    const canDelta = hasDeepHistory && missingBars <= 1400;
    const fetchSize = canDelta ? Math.min(1500, Math.max(30, missingBars + 15)) : MAX_CACHED_BARS;

    let fetched: { bars: OHLCV[]; errorNote?: string } = { bars: [] };
    let sourceUsed: string = this.config.feedPreference;

    if (this.config.feedPreference === 'twelvedata') {
      fetched = await this.fetchTwelveDataM5(meta, fetchSize);
      if (fetched.bars.length === 0 && meta.binanceSymbol) {
        const fallback = await this.fetchBinanceM5(meta, fetchSize);
        if (fallback.bars.length > 0) {
          fetched = fallback;
          sourceUsed = 'binance (fallback)';
        }
      }
    } else {
      fetched = await this.fetchBinanceM5(meta, fetchSize);
      if (fetched.bars.length === 0 && meta.twelveDataSymbol) {
        const fallback = await this.fetchTwelveDataM5(meta, fetchSize);
        if (fallback.bars.length > 0) {
          fetched = fallback;
          sourceUsed = 'twelvedata (fallback)';
        }
      }
    }

    if (fetched.bars.length === 0) {
      if (existing.length > 0) {
        return {
          bars: existing,
          sourceUsed: 'cache',
          errorNote: fetched.errorNote,
        };
      }
      return { bars: [], sourceUsed: 'none', errorNote: fetched.errorNote };
    }

    const merged = sanitizeM5Bars([...existing, ...fetched.bars], meta.is24x7, MAX_CACHED_BARS);
    this.saveCachedBars(meta.ticker, merged);
    return { bars: merged, sourceUsed };
  }

  async runOnce(): Promise<void> {
    if (this.inFlight) return;
    this.inFlight = true;
    this.lastRunAtMs = Date.now();
    const errors: string[] = [];
    let allFreshSignals: Mt5BridgeOutboundSignal[] = [];

    try {
      for (const sym of this.config.symbols) {
        const meta = resolveWorkerSymbolMeta(sym);
        const { bars, sourceUsed, errorNote } = await this.refreshBarsForSymbol(meta);
        if (errorNote) {
          errors.push(`${meta.ticker}: ${sanitizeErrorText(errorNote)}`);
        }
        if (sourceUsed !== 'none') {
          this.lastSourceUsed = sourceUsed;
        }
        if (bars.length < 45) continue;

        let smcSnapshot = null;
        if (this.config.smcEnabled) {
          const prevCache = this.smcCacheBySymbol.get(meta.ticker) ?? null;
          const res = evaluateVelaSmcSnrWalkForward({
            bars,
            ticker: `tradevault:${meta.ticker}`,
            timeframe: '5',
            isReplay: false,
            replayAnchorTimeMs: null,
            settings: this.config.smcSettings,
            dismissedIds: new Set<string>(),
            appStrategyModeOverride: 'SMC',
            appTradingModeOverride: this.config.tradingConfluenceMode,
            appMt5OffsetOverride: this.config.mt5PriceOffset,
            cache: prevCache,
          });
          this.smcCacheBySymbol.set(meta.ticker, res.nextCache ?? null);
          smcSnapshot = res.snapshot;
        }

        let snrSnapshot = null;
        if (this.config.snrEnabled) {
          const prevCache = this.snrCacheBySymbol.get(meta.ticker) ?? null;
          const res = evaluateVelaSnrSndWalkForward({
            bars,
            ticker: `tradevault:${meta.ticker}`,
            timeframe: '5',
            isReplay: false,
            replayAnchorTimeMs: null,
            settings: this.config.snrSettings,
            dismissedIds: new Set<string>(),
            cache: prevCache,
          });
          this.snrCacheBySymbol.set(meta.ticker, res.nextCache ?? null);
          snrSnapshot = res.snapshot;
        }

        let microStepSnapshot = null;
        if (this.config.microStepEnabled) {
          const prevCache = this.microStepCacheBySymbol.get(meta.ticker) ?? null;
          const res = evaluateVelaMicroStepWalkForward({
            bars,
            ticker: `tradevault:${meta.ticker}`,
            timeframe: '5',
            isReplay: false,
            replayAnchorTimeMs: null,
            settings: this.config.microStepSettings,
            dismissedIds: new Set<string>(),
            cache: prevCache,
          });
          this.microStepCacheBySymbol.set(meta.ticker, res.nextCache ?? null);
          microStepSnapshot = res.snapshot;
        }

        const fresh = collectFreshBridgeSignals({
          smcSnapshot,
          smcSettings: this.config.smcSettings,
          smcEnabled: this.config.smcEnabled,
          snrSnapshot,
          snrSettings: this.config.snrSettings,
          snrEnabled: this.config.snrEnabled,
          microStepSnapshot,
          microStepSettings: this.config.microStepSettings,
          microStepEnabled: this.config.microStepEnabled,
          lotSizeOverride: this.config.lotSize,
          nowMs: Date.now(),
        });
        if (fresh.length > 0) {
          allFreshSignals = allFreshSignals.concat(fresh);
        }
      }

      this.detectedLiveSignals = allFreshSignals.length;
      if (allFreshSignals.length > 0) {
        const result = this.onEnqueueSignals(allFreshSignals);
        this.enqueuedTotal += result.acceptedIds.length;
      }

      this.lastSuccessAtMs = Date.now();
      this.lastError = errors.length > 0 ? errors[0] : null;
    } catch (err) {
      this.lastError = sanitizeErrorText(err instanceof Error ? err.message : err);
    } finally {
      this.inFlight = false;
    }
  }

  start(): void {
    this.stop();
    if (!this.config.enabled) return;
    void this.runOnce();
    this.timer = setInterval(() => {
      if (this.config.enabled) {
        void this.runOnce();
      }
    }, this.config.pollIntervalSec * 1000);
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  updateConfig(nextConfig: Mt5BridgeWorkerConfig): void {
    const prevEnabled = this.config.enabled;
    const prevPoll = this.config.pollIntervalSec;
    this.config = normalizeWorkerConfig(nextConfig, this.config);
    // Reset indicator caches cleanly when settings or feed change
    this.smcCacheBySymbol.clear();
    this.snrCacheBySymbol.clear();
    this.microStepCacheBySymbol.clear();

    if (!this.config.enabled) {
      this.stop();
    } else if (!prevEnabled || prevPoll !== this.config.pollIntervalSec || !this.timer) {
      this.start();
    } else {
      void this.runOnce();
    }
  }

  getConfig(): Mt5BridgeWorkerConfig {
    return this.config;
  }

  getStatus(): Mt5BridgeWorkerStatus {
    const barCountsBySymbol: Record<string, number> = {};
    const lastBarTimeBySymbol: Record<string, number | null> = {};
    for (const sym of this.config.symbols) {
      const clean = normalizeVelaTickerKey(sym);
      const bars = this.barsBySymbol.get(clean) || [];
      barCountsBySymbol[clean] = bars.length;
      lastBarTimeBySymbol[clean] = bars.length > 0 ? bars[bars.length - 1].time : null;
    }

    return {
      enabled: this.config.enabled,
      running: Boolean(this.timer && this.config.enabled),
      inFlight: this.inFlight,
      symbols: this.config.symbols,
      feedPreference: this.config.feedPreference,
      smcEnabled: this.config.smcEnabled,
      snrEnabled: this.config.snrEnabled,
      microStepEnabled: this.config.microStepEnabled,
      cryptoEnabled: this.config.cryptoEnabled,
      lotSize: this.config.lotSize,
      pollIntervalSec: this.config.pollIntervalSec,
      twelveDataKeyConfigured: this.getServerTwelveDataKey().length > 5,
      lastRunAtMs: this.lastRunAtMs,
      lastSuccessAtMs: this.lastSuccessAtMs,
      lastError: this.lastError,
      lastSourceUsed: this.lastSourceUsed,
      barCountsBySymbol,
      lastBarTimeBySymbol,
      detectedLiveSignals: this.detectedLiveSignals,
      enqueuedTotal: this.enqueuedTotal,
    };
  }
}
