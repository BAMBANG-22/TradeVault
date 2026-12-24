import React, { useEffect, useState } from 'react';
import { Check, Copy, Link2, Loader2, Pause, Play, RefreshCw, Unlink2 } from 'lucide-react';
import {
  fetchMt5BridgeConfig,
  fetchMt5BridgeStatus,
  getMt5BridgeServerOrigin,
  setMt5BridgePaused,
  setupMt5BridgeToken,
  type Mt5BridgeConfigInfo,
  type Mt5BridgeStatusPayload,
} from '../../utils/mt5BridgeClient';

interface Mt5BridgePanelProps {
  tr: (idText: string, enText: string) => string;
  bridgeToken: string;
  onTokenChange: (token: string) => void;
  autoSend: boolean;
  onAutoSendChange: (enabled: boolean) => void;
  status: Mt5BridgeStatusPayload | null;
  onStatusChange: (status: Mt5BridgeStatusPayload | null) => void;
  lastError: string | null;
  onErrorChange: (msg: string | null) => void;
  isReplayActive: boolean;
  onManualSync: () => void;
}

export const Mt5BridgePanel: React.FC<Mt5BridgePanelProps> = ({
  tr,
  bridgeToken,
  onTokenChange,
  autoSend,
  onAutoSendChange,
  status,
  onStatusChange,
  lastError,
  onErrorChange,
  isReplayActive,
  onManualSync,
}) => {
  const [config, setConfig] = useState<Mt5BridgeConfigInfo | null>(null);
  const [draftToken, setDraftToken] = useState<string>(bridgeToken);
  const [busy, setBusy] = useState<boolean>(false);
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);
  const [notice, setNotice] = useState<string | null>(null);

  const serverOrigin = getMt5BridgeServerOrigin();
  const isConnected = Boolean(bridgeToken && status);

  useEffect(() => {
    let active = true;
    fetchMt5BridgeConfig()
      .then((info) => {
        if (active) setConfig(info);
      })
      .catch(() => {
        if (active) setConfig({ configured: false, envManaged: false });
      });
    return () => {
      active = false;
    };
  }, []);

  const handleConnect = async () => {
    const clean = draftToken.trim();
    if (!clean) return;
    setBusy(true);
    setNotice(null);
    onErrorChange(null);
    try {
      const nextStatus = await fetchMt5BridgeStatus(clean);
      onTokenChange(clean);
      onStatusChange(nextStatus);
      setNotice(tr('Terhubung ke bridge MT5.', 'Connected to MT5 bridge.'));
    } catch (err) {
      onErrorChange(err instanceof Error ? err.message : tr('Token tidak valid.', 'Invalid token.'));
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
      if (!res.success) {
        onErrorChange(res.error || tr('Gagal menyimpan token.', 'Failed to save token.'));
        return;
      }
      setConfig({ configured: true, envManaged: false });
      const nextStatus = await fetchMt5BridgeStatus(clean);
      onTokenChange(clean);
      onStatusChange(nextStatus);
      setNotice(
        tr(
          'Token disimpan di server. Masukkan token sama di EA MT5.',
          'Token saved on server. Enter the same token in MT5 EA.'
        )
      );
    } catch (err) {
      onErrorChange(err instanceof Error ? err.message : tr('Gagal terhubung.', 'Connection failed.'));
    } finally {
      setBusy(false);
    }
  };

  const handleDisconnect = () => {
    onAutoSendChange(false);
    onTokenChange('');
    onStatusChange(null);
    onErrorChange(null);
    setDraftToken('');
    setNotice(null);
  };

  const handleTogglePause = async () => {
    if (!bridgeToken || !status) return;
    setBusy(true);
    onErrorChange(null);
    try {
      const res = await setMt5BridgePaused(bridgeToken, !status.paused);
      if (res.success) {
        const refreshed = await fetchMt5BridgeStatus(bridgeToken);
        onStatusChange(refreshed);
      } else {
        onErrorChange(res.error || tr('Gagal mengubah status jeda.', 'Failed to toggle pause.'));
      }
    } catch (err) {
      onErrorChange(err instanceof Error ? err.message : 'Error');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(serverOrigin);
      setCopiedUrl(true);
      window.setTimeout(() => setCopiedUrl(false), 1800);
    } catch {
      // Ignore clipboard failures inside restricted webviews
    }
  };

  return (
    <div className="pt-2 border-t border-[#E4E4E7]/70 dark:border-[#20252D]/80 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10.5px] font-medium text-[#0F172A] dark:text-[#F2F4F7]">
          {tr('MT5 Signal Bridge (App → MT5)', 'MT5 Signal Bridge (App → MT5)')}
        </span>
        <span
          className={`text-[10px] font-medium ${
            isConnected
              ? status?.paused
                ? 'text-[#D97706] dark:text-[#F59E0B]'
                : status?.mt5Online
                  ? 'text-[#059669] dark:text-[#34D399]'
                  : 'text-[#1769E8] dark:text-[#60A5FA]'
              : 'text-[#526071] dark:text-[#929BA9]'
          }`}
        >
          {isConnected
            ? status?.paused
              ? tr('Jeda', 'Paused')
              : status?.mt5Online
                ? tr('MT5 Online', 'MT5 Online')
                : tr('Siap', 'Ready')
            : tr('Terputus', 'Disconnected')}
        </span>
      </div>

      {!isConnected ? (
        <div className="space-y-1.5">
          <input
            type="password"
            value={draftToken}
            onChange={(e) => setDraftToken(e.target.value)}
            placeholder={
              config?.configured
                ? tr('Tempel token bridge…', 'Paste bridge token…')
                : tr('Buat token baru (min 16 karakter)…', 'Create new token (min 16 chars)…')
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
                ? tr('Hubungkan Bridge', 'Connect Bridge')
                : tr('Simpan & Hubungkan Token', 'Save & Connect Token')}
            </span>
          </button>
          <p className="text-[9.5px] leading-snug text-[#526071] dark:text-[#929BA9]">
            {tr(
              'Token hanya disimpan sementara di memori tab (tidak di localStorage).',
              'Token is kept in tab memory only (never stored in localStorage).'
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[10px] text-[#526071] dark:text-[#929BA9]">
            <span>{tr('Auto-kirim sinyal Live', 'Auto-send Live signals')}</span>
            <button
              type="button"
              disabled={isReplayActive}
              onClick={() => onAutoSendChange(!autoSend)}
              className={`h-6 px-2 rounded-lg border text-[10px] font-medium transition-colors cursor-pointer disabled:opacity-40 ${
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

          <div className="grid grid-cols-3 gap-1 text-center font-mono text-[10px] rounded-lg border border-[#E4E4E7]/80 dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] py-1">
            <div>
              <div className="text-[9px] text-[#526071] dark:text-[#929BA9]">Pend</div>
              <div className="text-[#0F172A] dark:text-[#F2F4F7] font-medium">
                {status?.counts.pending ?? 0}
              </div>
            </div>
            <div>
              <div className="text-[9px] text-[#526071] dark:text-[#929BA9]">Exec</div>
              <div className="text-[#059669] dark:text-[#34D399] font-medium">
                {status?.counts.executed ?? 0}
              </div>
            </div>
            <div>
              <div className="text-[9px] text-[#526071] dark:text-[#929BA9]">Skip</div>
              <div className="text-[#526071] dark:text-[#929BA9] font-medium">
                {(status?.counts.skipped ?? 0) + (status?.counts.failed ?? 0)}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1">
            <input
              type="text"
              readOnly
              value={serverOrigin}
              className="flex-1 min-w-0 h-6 px-2 rounded-md border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] font-mono text-[9.5px] text-[#526071] dark:text-[#929BA9]"
            />
            <button
              type="button"
              onClick={() => void handleCopyUrl()}
              title={tr('Salin URL Server', 'Copy Server URL')}
              className="inline-flex items-center justify-center h-6 w-6 rounded-md border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] text-[#0F172A] dark:text-[#F2F4F7] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C] cursor-pointer"
            >
              {copiedUrl ? <Check className="h-3 w-3 text-[#059669]" /> : <Copy className="h-3 w-3" />}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-1">
            <button
              type="button"
              disabled={busy}
              onClick={onManualSync}
              className="inline-flex items-center justify-center gap-1 h-6 px-1.5 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C] text-[10px] text-[#0F172A] dark:text-[#F2F4F7] cursor-pointer"
            >
              <RefreshCw className="h-2.5 w-2.5" />
              <span>Sync</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleTogglePause()}
              className="inline-flex items-center justify-center gap-1 h-6 px-1.5 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C] text-[10px] text-[#0F172A] dark:text-[#F2F4F7] cursor-pointer"
            >
              {status?.paused ? <Play className="h-2.5 w-2.5" /> : <Pause className="h-2.5 w-2.5" />}
              <span>{status?.paused ? tr('Lanjut', 'Resume') : tr('Jeda', 'Pause')}</span>
            </button>
            <button
              type="button"
              onClick={handleDisconnect}
              className="inline-flex items-center justify-center gap-1 h-6 px-1.5 rounded-lg border border-[#E4E4E7] dark:border-[#20252D] bg-[#FAFAFA] dark:bg-[#161A22] hover:bg-[#F4F4F5] dark:hover:bg-[#1D222C] text-[10px] text-[#E11D48] cursor-pointer"
            >
              <Unlink2 className="h-2.5 w-2.5" />
              <span>{tr('Putus', 'Off')}</span>
            </button>
          </div>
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
