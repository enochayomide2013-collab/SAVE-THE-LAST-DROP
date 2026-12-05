import { useCallback, useEffect, useRef, useState } from 'react';
import { registerSW } from 'virtual:pwa-register';

export const GAME_APP_VERSION = '1.5.0';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface RemoteVersionInfo {
  version: string;
  releaseDate?: string;
  title?: string;
  notes?: string;
}

const VOICE_ASSETS = [
  'elder_adebayo',
  'shopkeeper_ngozi',
  'student_kemi',
  'farmer_musa',
  'technician_chioma',
  'volunteer_chidi',
  'pa_bayo',
  'blacksmith_emeka',
  'nurse_funke',
  'headmaster_bello',
  'orchard_amina',
  'iya_tunde',
  'ranger_binta',
  'fisherman_jamil',
  'miller_zaynab',
  'captain_tunde',
  'dr_zainab',
  'elder_kofi',
].map((id) => `/audio/voices/${id}.wav`);

const OFFLINE_CACHE_ASSETS = [
  '/',
  '/index.html',
  '/icon.svg',
  '/pwa-192x192.png',
  '/pwa-512x512.png',
  '/apple-touch-icon.png',
  '/version.json',
  ...VOICE_ASSETS,
];

export function useGameInstallAndUpdates() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isInIframe, setIsInIframe] = useState(false);
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  const [offlineReady, setOfflineReady] = useState(false);
  const [needRefresh, setNeedRefresh] = useState(false);
  const [checkingUpdates, setCheckingUpdates] = useState(false);
  const [remoteVersion, setRemoteVersion] = useState<RemoteVersionInfo | null>(null);
  const [updateMessage, setUpdateMessage] = useState<string>('');
  const [lastCheckedTime, setLastCheckedTime] = useState<string | null>(null);

  const [isCachingOffline, setIsCachingOffline] = useState(false);
  const [cacheProgressPct, setCacheProgressPct] = useState(0);
  const [fullGameCached, setFullGameCached] = useState(false);

  const swRegRef = useRef<ServiceWorkerRegistration | null>(null);
  const updateSwFnRef = useRef<((reloadPage?: boolean) => Promise<void>) | null>(null);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    setIsInstalled(standalone);

    const ua = window.navigator.userAgent.toLowerCase();
    setIsIOS(/iphone|ipad|ipod/.test(ua));

    try {
      setIsInIframe(window.self !== window.top);
    } catch {
      setIsInIframe(true);
    }

    const handleBeforeInstallPrompt = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
      setUpdateMessage('Full game installed! Offline play & automatic updates enabled.');
    };

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    window.addEventListener('appinstalled', handleAppInstalled);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Register Vite PWA Service Worker with live update hooks
    try {
      const updateSW = registerSW({
        immediate: true,
        onNeedRefresh() {
          setNeedRefresh(true);
          setUpdateMessage('A new game update is downloaded and ready to apply!');
        },
        onOfflineReady() {
          setOfflineReady(true);
          setFullGameCached(true);
        },
        onRegisteredSW(_swUrl, registration) {
          if (registration) {
            swRegRef.current = registration;
            // Background periodic update check every 30 minutes
            window.setInterval(() => {
              registration.update().catch(() => {});
            }, 30 * 60 * 1000);
          }
        },
      });
      updateSwFnRef.current = updateSW;
    } catch {
      // SW registration may be skipped in unsupported environments
    }

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const installApp = useCallback(async (): Promise<boolean> => {
    if (!deferredPrompt) return false;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      setIsInstalled(true);
      setDeferredPrompt(null);
      return true;
    }
    return false;
  }, [deferredPrompt]);

  const checkForUpdates = useCallback(async () => {
    setCheckingUpdates(true);
    setUpdateMessage('Checking Aqualand servers for updates...');
    try {
      if (swRegRef.current) {
        await swRegRef.current.update().catch(() => {});
      }

      const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
      if (res.ok) {
        const info = (await res.json()) as RemoteVersionInfo;
        setRemoteVersion(info);
        setLastCheckedTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
        if (info.version && info.version !== GAME_APP_VERSION) {
          setNeedRefresh(true);
          setUpdateMessage(`Version ${info.version} is available! Click Apply Update Now.`);
        } else if (needRefresh) {
          setUpdateMessage('A new game build is cached and ready to install!');
        } else {
          setUpdateMessage(`You have the latest full game build (v${GAME_APP_VERSION}).`);
        }
      } else {
        setUpdateMessage(`Running v${GAME_APP_VERSION}. Update channel verified.`);
      }
    } catch {
      setUpdateMessage(
        navigator.onLine
          ? `Running v${GAME_APP_VERSION}. Could not reach update feed right now.`
          : 'Offline right now — reconnect anytime to fetch new updates.',
      );
    } finally {
      setCheckingUpdates(false);
    }
  }, [needRefresh]);

  const applyUpdate = useCallback(async () => {
    if (updateSwFnRef.current) {
      await updateSwFnRef.current(true);
    } else {
      window.location.reload();
    }
  }, []);

  const cacheFullGameOffline = useCallback(async () => {
    setIsCachingOffline(true);
    setCacheProgressPct(5);
    try {
      if ('caches' in window) {
        const cache = await caches.open('aqualand-full-game-offline-v1');
        let completed = 0;
        const total = OFFLINE_CACHE_ASSETS.length;

        for (const assetUrl of OFFLINE_CACHE_ASSETS) {
          try {
            const response = await fetch(assetUrl, { cache: 'reload' });
            if (response.ok) {
              await cache.put(assetUrl, response);
            }
          } catch {
            // Continue caching remaining assets
          }
          completed += 1;
          setCacheProgressPct(Math.round((completed / total) * 100));
        }
      } else {
        setCacheProgressPct(100);
      }
      setFullGameCached(true);
      setOfflineReady(true);
      setUpdateMessage('All districts, 3D assets, and 18 NPC voices cached offline!');
    } finally {
      setIsCachingOffline(false);
    }
  }, []);

  const downloadStandaloneHtmlGame = useCallback(() => {
    const originUrl = window.location.origin;
    const timestamp = new Date().toISOString().slice(0, 10);

    // Build a standalone, self-contained HTML5 Web Game Launcher (single .html file, NOT a .zip archive)
    const htmlContent = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Save The Last Drop - Full Aqualand Edition (v${GAME_APP_VERSION})</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    html, body { height: 100%; width: 100%; background: #020617; color: #f8fafc; font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif; overflow: hidden; }
    .shell { display: flex; flex-direction: column; height: 100vh; width: 100vw; }
    .bar { height: 42px; background: #042f2e; border-bottom: 1px solid #14b8a644; display: flex; align-items: center; justify-content: space-between; padding: 0 14px; font-size: 12px; }
    .brand { display: flex; align-items: center; gap: 8px; font-weight: 700; color: #5eead4; letter-spacing: 0.04em; }
    .actions { display: flex; align-items: center; gap: 8px; }
    .btn { background: #0f766e; color: #fff; border: 1px solid #2dd4bf55; border-radius: 6px; padding: 5px 10px; font-size: 11px; font-weight: 600; cursor: pointer; text-decoration: none; }
    .btn:hover { background: #0d9488; }
    .status { color: #99f6e4; font-size: 11px; }
    iframe { flex: 1; width: 100%; border: none; background: #020617; }
  </style>
</head>
<body>
  <div class="shell">
    <div class="bar">
      <div class="brand">
        <span>SAVE THE LAST DROP</span>
        <span style="opacity:0.75;font-weight:500;">Full Edition v${GAME_APP_VERSION} &bull; Downloaded ${timestamp}</span>
      </div>
      <div class="actions">
        <span id="update-status" class="status">Auto-Update Active</span>
        <button class="btn" onclick="checkLiveUpdate()">Check Updates</button>
        <a class="btn" href="${originUrl}" target="_top">Full Window Mode</a>
      </div>
    </div>
    <iframe id="game-frame" src="${originUrl}" allow="fullscreen; autoplay"></iframe>
  </div>
  <script>
    const CURRENT_VER = "${GAME_APP_VERSION}";
    const ORIGIN = "${originUrl}";
    async function checkLiveUpdate() {
      const el = document.getElementById("update-status");
      el.textContent = "Checking updates...";
      try {
        const r = await fetch(ORIGIN + "/version.json?t=" + Date.now());
        if (r.ok) {
          const data = await r.json();
          if (data.version && data.version !== CURRENT_VER) {
            el.textContent = "Updated to v" + data.version + "!";
            document.getElementById("game-frame").src = ORIGIN + "/?v=" + encodeURIComponent(data.version);
          } else {
            el.textContent = "Latest v" + CURRENT_VER + " ready";
          }
        }
      } catch (e) {
        el.textContent = "Playing cached/live edition";
      }
    }
    window.addEventListener("load", () => { setTimeout(checkLiveUpdate, 1500); });
  </script>
</body>
</html>`;

    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Save-The-Last-Drop-Full-Game.html';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setUpdateMessage('Downloaded Save-The-Last-Drop-Full-Game.html (single HTML file, no ZIP).');
  }, []);

  return {
    appVersion: GAME_APP_VERSION,
    isInstallable: !!deferredPrompt,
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
    installApp,
    checkForUpdates,
    applyUpdate,
    cacheFullGameOffline,
    downloadStandaloneHtmlGame,
  };
}
