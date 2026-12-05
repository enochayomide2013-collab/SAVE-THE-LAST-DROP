/**
 * Download Game & Updates Modal + Connectivity Indicators
 * Enables installing the full game natively (PWA standalone app, not ZIP),
 * downloading a single standalone .html game file (not ZIP), caching full game assets offline,
 * and checking/applying live game updates.
 */
import React, { useState } from 'react';
import {
  Download,
  RefreshCw,
  CheckCircle2,
  X,
  Smartphone,
  HardDriveDownload,
  WifiOff,
  ExternalLink,
  FileCode2,
  Sparkles,
} from 'lucide-react';
import { soundManager } from '../audio/soundManager';
import { RemoteVersionInfo } from '../hooks/useGameInstallAndUpdates';

interface DownloadGameModalProps {
  appVersion: string;
  isInstallable: boolean;
  isInstalled: boolean;
  isIOS: boolean;
  isInIframe: boolean;
  isOnline: boolean;
  offlineReady: boolean;
  needRefresh: boolean;
  checkingUpdates: boolean;
  remoteVersion: RemoteVersionInfo | null;
  updateMessage: string;
  lastCheckedTime: string | null;
  isCachingOffline: boolean;
  cacheProgressPct: number;
  fullGameCached: boolean;
  onInstallApp: () => Promise<boolean>;
  onCheckForUpdates: () => Promise<void>;
  onApplyUpdate: () => Promise<void>;
  onCacheFullGameOffline: () => Promise<void>;
  onDownloadStandaloneHtml: () => void;
  onClose: () => void;
}

export const DownloadGameModal: React.FC<DownloadGameModalProps> = ({
  appVersion,
  isInstallable,
  isInstalled,
  isIOS,
  isInIframe,
  isOnline,
  offlineReady,
  needRefresh,
  checkingUpdates,
  remoteVersion,
  updateMessage,
  lastCheckedTime,
  isCachingOffline,
  cacheProgressPct,
  fullGameCached,
  onInstallApp,
  onCheckForUpdates,
  onApplyUpdate,
  onCacheFullGameOffline,
  onDownloadStandaloneHtml,
  onClose,
}) => {
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const handleInstallClick = async () => {
    soundManager.playClick();
    if (isInstallable) {
      await onInstallApp();
    } else if (isIOS) {
      setShowIOSGuide(true);
    } else {
      await onCacheFullGameOffline();
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/90 flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-slate-900 border-2 border-teal-500/50 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-slate-950/80 border-b border-slate-800">
          <div className="flex items-center space-x-2.5">
            <div className="bg-teal-900/70 border border-teal-500/40 p-2 rounded-xl">
              <Download className="w-5 h-5 text-teal-300" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Download Full Game &amp; Updates</h2>
              <p className="text-[11px] text-teal-300 font-medium">
                Direct App Install &amp; Single-File Launcher (No ZIP Required)
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg border border-slate-700"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto text-sm">
          {/* Status Strip */}
          <div className="grid grid-cols-3 gap-2 text-center text-xs">
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5">
              <div className="text-slate-400 text-[10px] uppercase font-bold">Game Version</div>
              <div className="text-white font-mono font-bold mt-0.5">v{appVersion}</div>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5">
              <div className="text-slate-400 text-[10px] uppercase font-bold">Connection</div>
              <div className={`font-semibold mt-0.5 ${isOnline ? 'text-emerald-300' : 'text-amber-300'}`}>
                {isOnline ? 'Online Ready' : 'Offline Mode'}
              </div>
            </div>
            <div className="bg-slate-950 border border-slate-800 rounded-xl p-2.5">
              <div className="text-slate-400 text-[10px] uppercase font-bold">Offline Copy</div>
              <div
                className={`font-semibold mt-0.5 ${
                  fullGameCached || offlineReady ? 'text-teal-300' : 'text-slate-300'
                }`}
              >
                {fullGameCached || offlineReady ? 'Full Ready' : 'Streamed'}
              </div>
            </div>
          </div>

          {/* Update Alert Banner */}
          {needRefresh && (
            <div className="bg-emerald-950/70 border border-emerald-400/60 rounded-xl p-3.5 flex items-center justify-between gap-3">
              <div className="flex items-center space-x-2.5 text-emerald-100 text-xs">
                <Sparkles className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>
                  <strong>Update Ready!</strong> Install the newest build of Save The Last Drop.
                </span>
              </div>
              <button
                onClick={() => {
                  soundManager.playSuccess();
                  onApplyUpdate();
                }}
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs px-3 py-2 rounded-lg shrink-0 shadow"
              >
                Apply Update
              </button>
            </div>
          )}

          {/* Option 1: Install Full Game App (PWA Standalone - Not ZIP) */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Smartphone className="w-4 h-4 text-teal-400" />
                <h3 className="font-bold text-white text-sm">1. Install Full Game App (Desktop &amp; Mobile)</h3>
              </div>
              {isInstalled && (
                <span className="flex items-center space-x-1 text-[11px] bg-emerald-950 border border-emerald-500/40 text-emerald-300 px-2 py-0.5 rounded font-semibold">
                  <CheckCircle2 className="w-3 h-3" />
                  <span>Installed</span>
                </span>
              )}
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              Installs Save The Last Drop directly onto your device as a standalone full-screen app with
              offline caching for all 13 districts, 3D speedster races, and all 18 NPC voices. Never
              downloads as a .zip file.
            </p>

            {isInstalled ? (
              <div className="bg-emerald-950/40 border border-emerald-500/30 text-emerald-200 text-xs px-3 py-2 rounded-lg flex items-center space-x-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Running as an installed standalone game app with automatic updates.</span>
              </div>
            ) : isInstallable ? (
              <button
                onClick={handleInstallClick}
                className="w-full flex items-center justify-center space-x-2 bg-teal-600 hover:bg-teal-500 text-white font-bold py-3 px-4 rounded-xl shadow-lg transition-colors text-sm"
              >
                <Download className="w-4 h-4" />
                <span>Install Full Game App Now</span>
              </button>
            ) : (
              <div className="space-y-2">
                <button
                  onClick={handleInstallClick}
                  disabled={isCachingOffline}
                  className="w-full flex items-center justify-center space-x-2 bg-teal-600 hover:bg-teal-500 disabled:opacity-60 text-white font-bold py-2.5 px-4 rounded-xl shadow transition-colors text-xs sm:text-sm"
                >
                  <HardDriveDownload className="w-4 h-4" />
                  <span>
                    {isCachingOffline
                      ? `Downloading Full Game Offline (${cacheProgressPct}%)...`
                      : fullGameCached
                      ? 'Full Game Cached Offline (Re-Sync)'
                      : isIOS
                      ? 'How to Install on iPhone / iPad'
                      : 'Download Full Game for Offline Play'}
                  </span>
                </button>

                {isInIframe && typeof window !== 'undefined' && (
                  <a
                    href={window.location.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => soundManager.playClick()}
                    className="w-full flex items-center justify-center space-x-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-200 font-semibold py-2 px-3 rounded-xl text-xs transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Standalone Tab to Add App Shortcut</span>
                  </a>
                )}
              </div>
            )}

            {isCachingOffline && (
              <div className="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                <div
                  className="bg-teal-400 h-full transition-all duration-200"
                  style={{ width: `${cacheProgressPct}%` }}
                />
              </div>
            )}

            {showIOSGuide && (
              <div className="bg-slate-900 border border-teal-500/40 rounded-lg p-3 text-xs text-slate-200 space-y-1">
                <div className="font-bold text-teal-300">Install on iPhone / iPad:</div>
                <p>1. Open this game in Safari and tap the Share button.</p>
                <p>2. Scroll down and tap &ldquo;Add to Home Screen&rdquo;.</p>
              </div>
            )}
          </div>

          {/* Option 2: Direct Single-File Download (.html, Never ZIP) */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center space-x-2">
              <FileCode2 className="w-4 h-4 text-cyan-400" />
              <h3 className="font-bold text-white text-sm">2. Direct File Download (.HTML — Not ZIP)</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Save a single self-contained HTML5 game launcher straight to your Downloads folder. Double-click
              it anytime to launch the full game and auto-sync new updates—zero .zip files!
            </p>
            <button
              onClick={() => {
                soundManager.playSuccess();
                onDownloadStandaloneHtml();
              }}
              className="w-full flex items-center justify-center space-x-2 bg-cyan-700 hover:bg-cyan-600 text-white font-semibold py-2.5 px-4 rounded-xl shadow transition-colors text-xs sm:text-sm"
            >
              <Download className="w-4 h-4" />
              <span>Download Full Game (.html)</span>
            </button>
          </div>

          {/* Option 3: Check & Apply Updates */}
          <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <RefreshCw className={`w-4 h-4 text-amber-400 ${checkingUpdates ? 'animate-spin' : ''}`} />
                <h3 className="font-bold text-white text-sm">3. Game Updates</h3>
              </div>
              {lastCheckedTime && (
                <span className="text-[10px] text-slate-400 font-mono">Checked {lastCheckedTime}</span>
              )}
            </div>

            {remoteVersion?.notes && (
              <p className="text-[11px] text-slate-300 bg-slate-900 border border-slate-800 rounded-lg p-2.5">
                <strong>Latest Notes (v{remoteVersion.version}):</strong> {remoteVersion.notes}
              </p>
            )}

            {updateMessage && (
              <p className="text-xs text-teal-200 font-medium">{updateMessage}</p>
            )}

            <div className="flex gap-2">
              <button
                onClick={() => {
                  soundManager.playClick();
                  onCheckForUpdates();
                }}
                disabled={checkingUpdates}
                className="flex-1 flex items-center justify-center space-x-2 bg-slate-800 hover:bg-slate-700 disabled:opacity-60 border border-slate-700 text-slate-100 font-semibold py-2.5 px-3 rounded-xl text-xs transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${checkingUpdates ? 'animate-spin' : ''}`} />
                <span>{checkingUpdates ? 'Checking...' : 'Check for Updates'}</span>
              </button>

              {needRefresh && (
                <button
                  onClick={() => {
                    soundManager.playSuccess();
                    onApplyUpdate();
                  }}
                  className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 px-3 rounded-xl text-xs transition-colors shadow"
                >
                  Install Update Now
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const OfflineIndicator: React.FC<{ isOnline: boolean }> = ({ isOnline }) => {
  if (isOnline) return null;
  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center space-x-2 rounded-xl bg-amber-900/95 border border-amber-400/50 px-3 py-1.5 text-xs font-semibold text-amber-100 shadow-lg pointer-events-none">
      <WifiOff className="w-3.5 h-3.5 text-amber-300" />
      <span>Offline Mode — Cached Game Ready</span>
    </div>
  );
};
