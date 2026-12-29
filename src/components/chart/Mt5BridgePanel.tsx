import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Copy,
  KeyRound,
  Link2,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  Server,
  Unlink2,
} from 'lucide-react';
import {
  changeMt5BridgeToken,
  clearMt5BridgeServerUrl,
  connectMt5Bridge,
  disconnectMt5Bridge,
  getMt5BridgeServerUrlOverride,
  isEphemeralAiStudioHost,
  resolveMt5BridgeOrigin,
  sanitizeBridgeServerUrl,
  saveMt5BridgeServerUrl,
  setMt5BridgePaused,
  setupMt5BridgeToken,
  triggerMt5BridgeWorkerNow,
  updateMt5BridgeWorkerConfig,
  type Mt5BridgeConfigInfo,
  type Mt5BridgeStatusPayload,
} from '../../utils/mt5BridgeClient';
import type { VelaSmcSnrSettings } from '../../utils/velaSmcSnrIndicator';
import type { VelaSnrSndSettings } from '../../utils/velaSnrSndIndicator';
import type { VelaMicroStepSettings } from '../../utils/velaMicroStepIndicator';

export interface ChartWorkerSettingsSnapshot {
  ticker: string;
  feedPreference: 'twelvedata' | 'binance';
  smcEnabled: boolean;
  snrEnabled: boolean;
  microStepEnabled?: boolean;
  smcSettings: VelaSmcSnrSettings;
  snrSettings: VelaSnrSndSettings;
  microStepSettings?: VelaMicroStepSettings;
  lotSize: number;
  tradingConfluenceMode: 'SCALP' | 'SWING';
  mt5PriceOffset: number;
}

interface Mt5BridgePanelProps {
  tr: (idText: string, enText: string) => string;
  config: Mt5BridgeConfigInfo | null;
  configLoading: boolean;
  onRefreshConfig: () => Promise<void>;
  connected: boolean;
  bridgeToken: string;
  onConnected: (status: Mt5BridgeStatusPayload, token?: string) => void;
  onDisconnected: () => void;
  autoSend: boolean;
  onAutoSendChange: (enabled: boolean) => void;
  status: Mt5BridgeStatusPayload | null;
  onStatusChange: (status: Mt5BridgeStatusPayload | null) => void;
  lastError: string | null;
  onErrorChange: (msg: string | null) => void;
  isReplayActive: boolean;
  onManualSync: () => void;
  drawingSyncEnabled: boolean;
  onDrawingSyncChange: (enabled: boolean) => void;
  onSyncDrawingsNow: () => void;
  chartWorkerSnapshot: ChartWorkerSettingsSnapshot;
}

export const Mt5BridgePanel: React.FC<Mt5BridgePanelProps> = ({
  tr,
  config,
  configLoading,
  onRefreshConfig,
  connected,
  bridgeToken,
  onConnected,
  onDisconnected,
  autoSend,
  onAutoSendChange,
  status,
  onStatusChange,
  lastError,
  onErrorChange,
  isReplayActive,
  onManualSync,
  drawingSyncEnabled,
  onDrawingSyncChange,
  onSyncDrawingsNow,
  chartWorkerSnapshot,
}) => {
  const [draftToken, setDraftToken] = useState<string>(bridgeToken);
  const [draftServerUrl, setDraftServerUrl] = useState<string>(() => getMt5BridgeServerUrlOverride());
  const [showUrlEditor, setShowUrlEditor] = useState<boolean>(false);
  const [showChangeToken, setShowChangeToken] = useState<boolean>(false);
  const [nextTokenDraft, setNextTokenDraft] = useState<string>('');
  const [busy, setBusy] = useState<boolean>(false);
  const [workerBusy, setWorkerBusy] = useState<boolean>(false);
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [workerSymbolsDraft, setWorkerSymbolsDraft] = useState<string>(
    () => status?.workerConfig?.symbols?.join(', ') || chartWorkerSnapshot.ticker || 'XAUUSD'
  );

  const resolvedOrigin = resolveMt5BridgeOrigin();
  const isEphemeralPreview = isEphemeralAiStudioHost();
  const effectiveOrigin = resolvedOrigin.origin;

  useEffect(() => {
    setDraftServerUrl(getMt5BridgeServerUrlOverride());
  }, [config]);

  useEffect(() => {
    if (status?.workerConfig?.symbols?.length) {
      setWorkerSymbolsDraft(status.workerConfig.symbols.join(', '));
    }
  }, [status?.workerConfig?.symbols]);

  const handleSaveServerUrl = async () => {
    const raw = draftServerUrl.trim();
    setNotice(null);
    onErrorChange(null);
    if (!raw) {
      clearMt5BridgeServerUrl();
      setDraftServerUrl('');
      setShowUrlEditor(false);
      await onRefreshConfig();
      return;
    }
    const clean = sanitizeBridgeServerUrl(raw);
    if (!clean) {
      onErrorChange(
        tr(
          'URL server tidak valid. Contoh: https://bridge-anda.com atau http://192.168.1.10:3000',
          'Invalid server URL. Example: https://your-bridge.com or http://192.168.1.10:3000'
        )
      );
      return;
    }
    saveMt5BridgeServerUrl(clean);
    setDraftServerUrl(clean);
    setShowUrlEditor(false);
    setNotice(tr('URL Server Bridge diperbarui.', 'Bridge server URL updated.'));
    await onRefreshConfig();
  };

  const handleConnect = async () => {
    const clean = draftToken.trim();
    if (!clean) return;
    setBusy(true);
    setNotice(null);
    onErrorChange(null);
    try {
      const res = await connectMt5Bridge(clean);
      if (!res.success || !res.status) {
        onErrorChange(res.error || tr('Token bridge tidak cocok.', 'Bridge token mismatch.'));
        return;
      }
      onConnected(res.status, clean);
      setNotice(tr('Perangkat terhubung ke bridge MT5.', 'Device connected to MT5 bridge.'));
    } catch (err) {
      onErrorChange(err instanceof Error ? err.message : tr('Gagal terhubung.', 'Connection failed.'));
    } finally {
      setBusy(false);
    }
  };

  const handleClaimFirstRunToken = async () => {
    const clean = draftToken.trim();
    if (clean.length < 16) {
      onErrorChange(
        tr('Token minimal 16 karakter agar aman.', 'Token must be at least 16 characters.')
      );
      return;
    }
    setBusy(true);
    setNotice(null);
    onErrorChange(null);
    try {
      const res = await setupMt5BridgeToken(clean);
      if (!res.success || !res.status) {
        onErrorChange(res.error || tr('Gagal menyimpan token.', 'Failed to save token.'));
        await onRefreshConfig();
        return;
      }
      onConnected(res.status, clean);
      setNotice(
        tr(
          'Token disimpan & perangkat terhubung. Tempel token sama di EA MT5.',
          'Token saved & connected. Paste the same token into MT5 EA.'
        )
      );
    } catch (err) {
      onErrorChange(err instanceof Error ? err.message : tr('Gagal terhubung.', 'Connection failed.'));
    } finally {
      setBusy(false);
    }
  };

  const handleChangeToken = async () => {
    const clean = nextTokenDraft.trim();
    if (clean.length < 16) {
      onErrorChange(
        tr('Token baru minimal 16 karakter.', 'New token must be at least 16 characters.')
      );
      return;
    }
    setBusy(true);
    setNotice(null);
    onErrorChange(null);
    try {
      const res = await changeMt5BridgeToken(clean, bridgeToken || undefined);
      if (!res.success || !res.status) {
        onErrorChange(res.error || tr('Gagal mengganti token.', 'Failed to update token.'));
        return;
      }
      onConnected(res.status, clean);
      setDraftToken(clean);
      setNextTokenDraft('');
      setShowChangeToken(false);
      setNotice(
        res.message ||
          tr(
            'Token diperbarui. Update InpBridgeToken di EA MT5 Anda.',
            'Token updated. Update InpBridgeToken in your MT5 EA.'
          )
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnect = async () => {
    setBusy(true);
    try {
      await disconnectMt5Bridge();
      onDisconnected();
      setDraftToken('');
      setNextTokenDraft('');
      setShowChangeToken(false);
      setNotice(null);
      await onRefreshConfig();
    } finally {
      setBusy(false);
    }
  };

  const handleTogglePause = async () => {
    if (!connected || !status) return;
    setBusy(true);
    onErrorChange(null);
    try {
      const res = await setMt5BridgePaused(!status.paused, bridgeToken || undefined);
      if (res.success) {
        onStatusChange({ ...status, paused: res.paused });
        onManualSync();
      } else {
        onErrorChange(res.error || tr('Gagal mengubah status jeda.', 'Failed to toggle pause.'));
      }
    } finally {
      setBusy(false);
    }
  };

  const handleCopyUrl = async () => {
    if (!effectiveOrigin) return;
    try {
      await navigator.clipboard.writeText(effectiveOrigin);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // Ignore clipboard failures in restricted webviews
    }
  };

  const parseDraftSymbols = (): string[] => {
    const items = workerSymbolsDraft
      .split(/[\s,;]+/)
      .map((s) => s.trim().toUpperCase().replace(/[^A-Z0-9._-]/g, ''))
      .filter((s) => s.length >= 3);
    const unique = Array.from(new Set(items)).slice(0, 3);
    return unique.length > 0 ? unique : [chartWorkerSnapshot.ticker || 'XAUUSD'];
  };

  const handleSaveWorkerConfig = async (
    overrides?: Partial<{ enabled: boolean; pollIntervalSec: number; feedPreference: 'twelvedata' | 'binance' }>
  ) => {
    if (!connected) return;
    setWorkerBusy(true);
    setNotice(null);
    onErrorChange(null);
    try {
      const nextEnabled = overrides?.enabled ?? Boolean(status?.workerConfig?.enabled);
      const nextPollSec = overrides?.pollIntervalSec ?? status?.workerConfig?.pollIntervalSec ?? 120;
      const nextFeed = overrides?.feedPreference ?? chartWorkerSnapshot.feedPreference;
      const res = await updateMt5BridgeWorkerConfig(
        {
          enabled: nextEnabled,
          symbols: parseDraftSymbols(),
          feedPreference: nextFeed,
          smcEnabled: chartWorkerSnapshot.smcEnabled,
          snrEnabled: chartWorkerSnapshot.snrEnabled,
          microStepEnabled: Boolean(chartWorkerSnapshot.microStepEnabled),
          cryptoEnabled: false,
          lotSize: chartWorkerSnapshot.lotSize,
          pollIntervalSec: nextPollSec,
          tradingConfluenceMode: chartWorkerSnapshot.tradingConfluenceMode,
          mt5PriceOffset: chartWorkerSnapshot.mt5PriceOffset,
          smcSettings: chartWorkerSnapshot.smcSettings,
          snrSettings: chartWorkerSnapshot.snrSettings,
          ...(chartWorkerSnapshot.microStepSettings
            ? { microStepSettings: chartWorkerSnapshot.microStepSettings }
            : {}),
        },
        bridgeToken || undefined
      );
      if (!res.success || !res.status) {
        onErrorChange(res.error || tr('Gagal menyimpan mode 24 jam.', 'Failed to update 24/7 mode.'));
        return;
      }
      onStatusChange(res.status);
      setNotice(
        nextEnabled
          ? tr(
              'Worker Server 24/7 aktif dengan setting App terbaru.',
              '24/7 Server Worker active with current App settings.'
            )
          : tr('Worker Server 24/7 dimatikan.', '24/7 Server Worker stopped.')
      );
    } finally {
      setWorkerBusy(false);
    }
  };

  const handleRunWorkerNow = async () => {
    if (!connected) return;
    setWorkerBusy(true);
    setNotice(null);
    onErrorChange(null);
    try {
      const res = await triggerMt5BridgeWorkerNow(bridgeToken || undefined);
      if (!res.success || !res.status) {
        onErrorChange(res.error || tr('Gagal menjalankan scan server.', 'Failed to trigger scan.'));
        return;
      }
      onStatusChange(res.status);
      setNotice(tr('Scan M5 selesai di server.', 'Server M5 scan completed.'));
    } finally {
      setWorkerBusy(false);
    }
  };

  const pollAgoSec =
    status?.lastMt5PollMs != null
      ? Math.max(0, Math.round((Date.now() - status.lastMt5PollMs) / 1000))
      : null;

  return (
    <div className="space-y-2.5 text-xs">
      {/* Status Header */}
      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#E4E4E7]/80 dark:border-[#20252D]">
        <div className="flex items-center gap-1.5">
          <span
            className={`inline-block w-2 h-2 rounded-[2px] ${
              lastError
                ? 'bg-[#E11D48]'
                : connected
                  ? status?.paused
                    ? 'bg-[#D97706]'
                    : status?.mt5Online
                      ? 'bg-[#059669]'
                      : 'bg-[#1769E8]'
                  : 'bg-[#94A3B8]'
            }`}
          />
          <span className="text-[11px] font-semibold text-[#0F172A] dark:text-[#F2F4F7]">
            {connected
              ? status?.paused
                ? tr('Bridge Dijeda', 'Bridge Paused')
                : status?.mt5Online
                  ? tr('MT5 Terhubung (Live)', 'MT5 Online (Live)')
                  : tr('App Siap · Menunggu MT5', 'App Ready · Waiting MT5')
              : tr('Bridge Terputus', 'Bridge Disconnected')}
          </span>
        </div>
        {connected && status?.mt5Online && (
          <span className="font-mono-numbers text-[10px] text-[#059669] dark:text-[#34D399] truncate max-w-[130px]">
            {status.lastMt5Account ? `#${status.lastMt5Account}` : ''}
            {status.lastMt5Symbol ? ` · ${status.lastMt5Symbol}` : ''}
          </span>
        )}
      </div>

      {/* Server URL Configuration (Critical for APK & External MT5 PC) */}
      {(resolvedOrigin.missingForApk || !connected || showUrlEditor) && (
        <div className="space-y-1.5 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11] p-2">
          <div className="flex items-center justify-between gap-1">
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#526071] dark:text-[#929BA9]">
              <Server className="h-3 w-3" />
              <span>{tr('URL Server Bridge', 'Bridge Server URL')}</span>
            </span>
            {resolvedOrigin.isCustom && (
              <button
                type="button"
                onClick={() => {
                  setDraftServerUrl('');
                  clearMt5BridgeServerUrl();
                  void onRefreshConfig();
                }}
                className="text-[9.5px] text-[#526071] hover:text-[#E11D48] cursor-pointer"
              >
                {tr('Reset', 'Reset')}
              </button>
            )}
          </div>
          <div className="flex items-center gap-1">
            <input
              type="url"
              value={draftServerUrl}
              onChange={(e) => setDraftServerUrl(e.target.value)}
              placeholder="https://server-anda.com atau http://192.168.1.x:3000"
              className="flex-1 min-w-0 h-7 px-2 rounded-md border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#161A22] font-mono text-[10px] text-[#0F172A] dark:text-[#F2F4F7] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1769E8]"
            />
            <button
              type="button"
              onClick={() => void handleSaveServerUrl()}
              className="h-7 px-2 rounded-md border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#161A22] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C] text-[10px] font-medium text-[#0F172A] dark:text-[#F2F4F7] cursor-pointer"
            >
              {tr('Simpan', 'Save')}
            </button>
          </div>
          {resolvedOrigin.missingForApk && (
            <p className="flex items-start gap-1 text-[9.5px] leading-snug text-[#D97706] dark:text-[#F59E0B]">
              <AlertTriangle className="h-3 w-3 shrink-0 mt-0.5" />
              <span>
                {tr(
                  'APK tidak memiliki server lokal. Isi URL server TradeVault (PC LAN / VPS / Tunnel) untuk menghubungkan MT5.',
                  'APK needs your TradeVault Bridge Server URL (PC LAN / VPS / Tunnel) to connect to MT5.'
                )}
              </span>
            </p>
          )}
          {!resolvedOrigin.missingForApk && isEphemeralPreview && !resolvedOrigin.isCustom && (
            <p className="flex items-start gap-1 text-[9.5px] leading-snug text-[#D97706] dark:text-[#F59E0B]">
              <AlertTriangle className="h-3 w-3 shrink-0 mt-0.5" />
              <span>
                {tr(
                  'URL preview AI Studio tidak dapat diakses EA MT5 dari luar. Untuk live MT5 & APK, arahkan ke URL server TradeVault Anda.',
                  'AI Studio preview URLs block external MT5 requests. Point to your self-hosted TradeVault URL for live MT5 & APK.'
                )}
              </span>
            </p>
          )}
        </div>
      )}

      {/* Auth / Token Connection Form */}
      {!connected ? (
        configLoading ? (
          <div className="flex items-center justify-center gap-1.5 py-3 text-[10.5px] text-[#526071] dark:text-[#929BA9]">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            <span>{tr('Memeriksa sesi bridge…', 'Checking bridge session…')}</span>
          </div>
        ) : resolvedOrigin.missingForApk ? null : (
          <div className="space-y-1.5">
            <label className="block text-[10px] font-medium text-[#526071] dark:text-[#929BA9]">
              {config?.envManaged
                ? tr(
                    'Token dikelola secret server (MT5_BRIDGE_TOKEN). Masukkan token tersebut sekali untuk menghubungkan perangkat:',
                    'Token is managed by server secret (MT5_BRIDGE_TOKEN). Enter it once to connect this device:'
                  )
                : config?.configured
                  ? tr(
                      'Token bridge sudah aktif di server ini. Masukkan token yang sama:',
                      'Bridge token is already active on this server. Enter the same token:'
                    )
                  : tr(
                      'Buat token rahasia baru (min 16 karakter) untuk App & EA MT5:',
                      'Create a new secret token (min 16 chars) for App & MT5 EA:'
                    )}
            </label>
            <input
              type="password"
              value={draftToken}
              onChange={(e) => setDraftToken(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && draftToken.trim()) {
                  void (config?.configured ? handleConnect() : handleClaimFirstRunToken());
                }
              }}
              placeholder={
                config?.configured
                  ? tr('Tempel token bridge…', 'Paste bridge token…')
                  : tr('Minimal 16 karakter…', 'At least 16 characters…')
              }
              autoComplete="off"
              className="w-full h-7 px-2 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] text-[10.5px] text-[#0F172A] dark:text-[#F2F4F7] placeholder:text-[#94A3B8] focus:outline-none focus:border-[#1769E8]"
            />
            <button
              type="button"
              disabled={busy || !draftToken.trim()}
              onClick={() =>
                void (config?.configured ? handleConnect() : handleClaimFirstRunToken())
              }
              className="w-full inline-flex items-center justify-center gap-1 h-7 px-2 rounded-lg bg-[#1769E8] hover:bg-[#1557C0] text-white text-[10.5px] font-medium transition-colors cursor-pointer disabled:opacity-50"
            >
              {busy ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Link2 className="h-3 w-3 stroke-[1.75]" />
              )}
              <span>
                {config?.configured
                  ? tr('Hubungkan Perangkat', 'Connect Device')
                  : tr('Simpan & Aktifkan Bridge', 'Save & Activate Bridge')}
              </span>
            </button>
            <p className="text-[9.5px] leading-snug text-[#526071] dark:text-[#929BA9]">
              {tr(
                'Sesi perangkat tersimpan otomatis di cookie aman HttpOnly sehingga tetap terhubung setelah reload.',
                'Session persists via HttpOnly cookie so you stay connected after reload.'
              )}
            </p>
          </div>
        )
      ) : (
        <div className="space-y-2">
          {/* Auto-send toggle (App Tab) */}
          <div className="flex items-center justify-between gap-2 text-[10.5px] text-[#526071] dark:text-[#929BA9]">
            <span>{tr('Auto-kirim saat App terbuka', 'Auto-send while App is open')}</span>
            <button
              type="button"
              disabled={isReplayActive}
              onClick={() => onAutoSendChange(!autoSend)}
              className={`h-6 px-2.5 rounded-lg border text-[10px] font-medium transition-colors cursor-pointer disabled:opacity-40 ${
                autoSend && !isReplayActive
                  ? 'border-[#1769E8] bg-[#1769E8] text-white'
                  : 'border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7]'
              }`}
            >
              {isReplayActive
                ? tr('Replay Off', 'Replay Off')
                : autoSend
                  ? tr('Aktif', 'On')
                  : tr('Mati', 'Off')}
            </button>
          </div>

          {/* Drawing Mirror Sync toggle (Vela -> MT5 Chart Objects) */}
          <div className="flex items-center justify-between gap-2 text-[10.5px] text-[#526071] dark:text-[#929BA9]">
            <span className="truncate">
              {tr('Sinkron Drawing → MT5', 'Sync Drawings → MT5')}
              {typeof status?.drawingsCount === 'number' && status.drawingsCount > 0 && (
                <span className="ml-1 font-mono text-[9.5px] text-[#1769E8]">
                  ({status.drawingsCount})
                </span>
              )}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                data-testid="vela-mt5-drawing-sync-push"
                onClick={onSyncDrawingsNow}
                title={tr('Kirim drawing chart aktif ke MT5 sekarang', 'Push active chart drawings to MT5 now')}
                className="h-6 px-2 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C] text-[10px] font-medium text-[#0F172A] dark:text-[#F2F4F7] cursor-pointer"
              >
                {tr('Kirim', 'Push')}
              </button>
              <button
                type="button"
                data-testid="vela-mt5-drawing-sync-toggle"
                onClick={() => onDrawingSyncChange(!drawingSyncEnabled)}
                className={`h-6 px-2.5 rounded-lg border text-[10px] font-medium transition-colors cursor-pointer ${
                  drawingSyncEnabled
                    ? 'border-[#059669] bg-[#059669] text-white'
                    : 'border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7]'
                }`}
              >
                {drawingSyncEnabled ? tr('Aktif', 'On') : tr('Mati', 'Off')}
              </button>
            </div>
          </div>

          {/* Server 24/7 Autopilot Section */}
          <div className="rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11] p-2 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[10.5px] font-semibold text-[#0F172A] dark:text-[#F2F4F7]">
                  {tr('Autopilot Server 24/7', '24/7 Server Autopilot')}
                </div>
                <div className="text-[9px] text-[#526071] dark:text-[#929BA9]">
                  {tr('Setup tetap dibuat walau App ditutup', 'Generates setups even when App is closed')}
                </div>
              </div>
              <button
                type="button"
                disabled={workerBusy}
                data-testid="vela-mt5-worker-toggle"
                onClick={() =>
                  void handleSaveWorkerConfig({ enabled: !status?.workerConfig?.enabled })
                }
                className={`h-6 px-2.5 rounded-lg border text-[10px] font-medium transition-colors cursor-pointer disabled:opacity-50 shrink-0 ${
                  status?.workerConfig?.enabled
                    ? 'border-[#059669] bg-[#059669] text-white'
                    : 'border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7]'
                }`}
              >
                {workerBusy ? (
                  <Loader2 className="h-3 w-3 animate-spin" />
                ) : status?.workerConfig?.enabled ? (
                  tr('Aktif', 'On')
                ) : (
                  tr('Mati', 'Off')
                )}
              </button>
            </div>

            <div className="flex items-center gap-1">
              <input
                type="text"
                value={workerSymbolsDraft}
                onChange={(e) => setWorkerSymbolsDraft(e.target.value)}
                placeholder="XAUUSD, EURUSD"
                aria-label={tr('Pair dipantau server 24/7', 'Pairs scanned by 24/7 server')}
                className="flex-1 min-w-0 h-6 px-2 rounded-md border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#161A22] font-mono text-[9.5px] text-[#0F172A] dark:text-[#F2F4F7]"
              />
              <button
                type="button"
                disabled={workerBusy}
                onClick={() => void handleSaveWorkerConfig()}
                title={tr('Salin setting SMC/SNR/Step/Lot App ke Worker Server', 'Sync App SMC/SNR/Step/Lot settings to Server Worker')}
                className="h-6 px-2 rounded-md border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#161A22] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C] text-[9.5px] font-medium text-[#0F172A] dark:text-[#F2F4F7] cursor-pointer shrink-0 disabled:opacity-50"
              >
                {tr('Sync Setting', 'Sync Config')}
              </button>
              <button
                type="button"
                disabled={workerBusy}
                onClick={() => void handleRunWorkerNow()}
                title={tr('Scan candle M5 sekarang di server', 'Scan M5 candles now on server')}
                className="h-6 px-2 rounded-md border border-[#E4E4E7] dark:border-[#20252D] bg-white dark:bg-[#161A22] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C] text-[9.5px] font-medium text-[#1769E8] cursor-pointer shrink-0 disabled:opacity-50"
              >
                {tr('Scan', 'Scan')}
              </button>
            </div>

            {status?.workerStatus && (
              <div className="space-y-0.5 text-[9.5px] text-[#526071] dark:text-[#929BA9]">
                <div className="flex items-center justify-between gap-2 font-mono">
                  <span>
                    {status.workerStatus.symbols
                      .map(
                        (s) =>
                          `${s}: ${status.workerStatus?.barCountsBySymbol?.[s] ?? 0} bar`
                      )
                      .join(' · ')}
                  </span>
                  <span>
                    {status.workerStatus.lastSourceUsed || status.workerStatus.feedPreference}
                  </span>
                </div>
                {status.workerStatus.lastRunAtMs && (
                  <div className="flex items-center justify-between gap-2">
                    <span>
                      {tr(
                        `Scan terakhir: ${Math.max(0, Math.round((Date.now() - status.workerStatus.lastRunAtMs) / 1000))} dtk lalu`,
                        `Last scan: ${Math.max(0, Math.round((Date.now() - status.workerStatus.lastRunAtMs) / 1000))}s ago`
                      )}
                    </span>
                    <span>
                      {tr(
                        `Antrean server: ${status.workerStatus.enqueuedTotal}`,
                        `Queued: ${status.workerStatus.enqueuedTotal}`
                      )}
                    </span>
                  </div>
                )}
                {!status.workerStatus.twelveDataKeyConfigured &&
                  status.workerStatus.feedPreference === 'twelvedata' && (
                    <p className="text-[9px] text-[#D97706] dark:text-[#F59E0B]">
                      {tr(
                        'TWELVE_DATA_API_KEY belum ada di server (menggunakan fallback Binance jika tersedia).',
                        'TWELVE_DATA_API_KEY is not set on server (using Binance fallback when available).'
                      )}
                    </p>
                  )}
                {status.workerStatus.lastError && (
                  <p className="text-[9px] text-[#E11D48] dark:text-[#E05260] truncate">
                    {status.workerStatus.lastError}
                  </p>
                )}
              </div>
            )}
          </div>

          {/* Counters */}
          <div className="grid grid-cols-3 gap-1 text-center font-mono text-[10px] rounded-lg border border-[#E4E4E7]/80 dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] py-1.5">
            <div>
              <div className="text-[9px] text-[#526071] dark:text-[#929BA9]">Pend</div>
              <div className="text-[#0F172A] dark:text-[#F2F4F7] font-semibold">
                {status?.counts.pending ?? 0}
              </div>
            </div>
            <div>
              <div className="text-[9px] text-[#526071] dark:text-[#929BA9]">Exec</div>
              <div className="text-[#059669] dark:text-[#34D399] font-semibold">
                {status?.counts.executed ?? 0}
              </div>
            </div>
            <div>
              <div className="text-[9px] text-[#526071] dark:text-[#929BA9]">Skip/Err</div>
              <div className="text-[#526071] dark:text-[#929BA9] font-semibold">
                {(status?.counts.skipped ?? 0) + (status?.counts.failed ?? 0)}
              </div>
            </div>
          </div>

          {/* MT5 Heartbeat */}
          <div className="flex items-center justify-between text-[9.5px] text-[#526071] dark:text-[#929BA9]">
            <span>
              {pollAgoSec !== null
                ? tr(`Ping MT5 terakhir: ${pollAgoSec} dtk lalu`, `Last MT5 poll: ${pollAgoSec}s ago`)
                : tr('EA MT5 belum melakukan poll ke server ini.', 'MT5 EA has not polled this server yet.')}
            </span>
            <button
              type="button"
              onClick={() => setShowUrlEditor((prev) => !prev)}
              className="text-[#1769E8] hover:underline cursor-pointer shrink-0"
            >
              {showUrlEditor ? tr('Tutup URL', 'Hide URL') : tr('Ubah URL', 'Edit URL')}
            </button>
          </div>

          {/* Server Origin copy for MT5 InpServerUrl */}
          {effectiveOrigin && (
            <div className="flex items-center gap-1">
              <input
                type="text"
                readOnly
                value={effectiveOrigin}
                className="flex-1 min-w-0 h-6 px-2 rounded-md border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] font-mono text-[9.5px] text-[#526071] dark:text-[#929BA9]"
              />
              <button
                type="button"
                onClick={() => void handleCopyUrl()}
                title={tr('Salin URL untuk InpServerUrl MT5', 'Copy URL for MT5 InpServerUrl')}
                className="inline-flex items-center justify-center h-6 w-6 rounded-md border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C] cursor-pointer"
              >
                {copiedUrl ? <Check className="h-3 w-3 text-[#059669]" /> : <Copy className="h-3 w-3" />}
              </button>
            </div>
          )}

          {/* Recent signals mini feed */}
          {status?.recentSignals && status.recentSignals.length > 0 && (
            <div className="space-y-1 max-h-24 overflow-y-auto rounded-lg border border-[#E4E4E7]/80 dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#0B0D11] p-1.5">
              {status.recentSignals.slice(0, 3).map((sig) => (
                <div
                  key={sig.id}
                  className="flex items-center justify-between gap-1.5 text-[9.5px] font-mono"
                >
                  <span className="truncate text-[#0F172A] dark:text-[#F2F4F7]">
                    {sig.engine} {sig.direction} {sig.symbol}
                  </span>
                  <span
                    className={`shrink-0 px-1 py-0.5 rounded-[4px] font-semibold ${
                      sig.status === 'EXECUTED'
                        ? 'bg-[#059669]/15 text-[#059669] dark:text-[#34D399]'
                        : sig.status === 'FAILED'
                          ? 'bg-[#E11D48]/15 text-[#E11D48]'
                          : sig.status === 'SKIPPED' || sig.status === 'EXPIRED'
                            ? 'bg-[#64748B]/15 text-[#64748B]'
                            : 'bg-[#1769E8]/15 text-[#1769E8]'
                    }`}
                  >
                    {sig.status}
                  </span>
                </div>
              ))}
            </div>
          )}

          {/* Controls */}
          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              disabled={busy}
              onClick={onManualSync}
              className="inline-flex items-center justify-center gap-1 h-7 px-1.5 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C] text-[10px] text-[#0F172A] dark:text-[#F2F4F7] cursor-pointer"
            >
              <RefreshCw className="h-2.5 w-2.5" />
              <span>Sync</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleTogglePause()}
              className="inline-flex items-center justify-center gap-1 h-7 px-1.5 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C] text-[10px] text-[#0F172A] dark:text-[#F2F4F7] cursor-pointer"
            >
              {status?.paused ? <Play className="h-2.5 w-2.5" /> : <Pause className="h-2.5 w-2.5" />}
              <span>{status?.paused ? tr('Lanjut', 'Resume') : tr('Jeda', 'Pause')}</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleDisconnect()}
              className="inline-flex items-center justify-center gap-1 h-7 px-1.5 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C] text-[10px] text-[#E11D48] cursor-pointer"
            >
              <Unlink2 className="h-2.5 w-2.5" />
              <span>{tr('Putus', 'Off')}</span>
            </button>
          </div>

          {/* Change token option */}
          {!status?.envManaged && (
            <div className="pt-1 border-t border-[#E4E4E7]/70 dark:border-[#20252D]/80">
              {!showChangeToken ? (
                <button
                  type="button"
                  onClick={() => setShowChangeToken(true)}
                  className="inline-flex items-center gap-1 text-[9.5px] text-[#526071] dark:text-[#929BA9] hover:text-[#0F172A] dark:hover:text-[#F2F4F7] cursor-pointer"
                >
                  <KeyRound className="h-2.5 w-2.5" />
                  <span>{tr('Ganti token bridge…', 'Change bridge token…')}</span>
                </button>
              ) : (
                <div className="space-y-1 pt-1">
                  <div className="flex items-center gap-1">
                    <input
                      type="password"
                      value={nextTokenDraft}
                      onChange={(e) => setNextTokenDraft(e.target.value)}
                      placeholder={tr('Token baru (min 16 karakter)…', 'New token (min 16 chars)…')}
                      autoComplete="off"
                      className="flex-1 min-w-0 h-6 px-2 rounded-md border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] text-[10px] text-[#0F172A] dark:text-[#F2F4F7]"
                    />
                    <button
                      type="button"
                      disabled={busy || nextTokenDraft.trim().length < 16}
                      onClick={() => void handleChangeToken()}
                      className="h-6 px-2 rounded-md bg-[#1769E8] text-white text-[9.5px] font-medium disabled:opacity-50 cursor-pointer"
                    >
                      {tr('Ganti', 'Save')}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowChangeToken(false);
                        setNextTokenDraft('');
                      }}
                      className="h-6 px-1.5 rounded-md border border-[#E4E4E7] dark:border-[#20252D] text-[9.5px] text-[#526071] cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {(lastError || notice) && (
        <p
          className={`text-[9.5px] leading-snug ${
            lastError
              ? 'text-[#E11D48] dark:text-[#E05260]'
              : 'text-[#059669] dark:text-[#34D399]'
          }`}
        >
          {lastError || notice}
        </p>
      )}
    </div>
  );
};
