/**
 * Tobi's Smartphone Modal with 16 Interactive Apps, Live News Feed with Auto Push Notifications,
 * Emergency 911 One-Tap Disaster Navigation, and Nuclear Strike Controller.
 */
import React, { useState } from 'react';
import {
  Phone as PhoneIcon,
  Camera,
  Settings as SettingsIcon,
  Newspaper,
  CloudSun,
  ShoppingBag,
  Tv,
  Video,
  Globe,
  MapPin,
  MessageSquare,
  Music,
  Calculator,
  Radio,
  Flame,
  X,
  AlertTriangle,
  Wifi,
  Battery,
  ArrowLeft,
  Skull,
  Siren,
  Navigation,
  CheckCircle2,
  Bell,
  Zap,
  ShieldAlert,
  Gauge,
} from 'lucide-react';
import { EmergencyDisasterEvent, NewsArticle } from '../types';
import { soundManager } from '../audio/soundManager';

interface SmartphoneModalProps {
  currentArea: string;
  playerPos: [number, number, number];
  waterQuality: number;
  communitySupply: number;
  weather: string;
  articles: NewsArticle[];
  activeEmergencyId: string | null;
  emergencyEvents: EmergencyDisasterEvent[];
  onTriggerNuclearStrike: (target: string) => void;
  onNavigateToDisaster: (pos: [number, number, number], label: string, eventId: string) => void;
  onClearEmergencyNavigation: () => void;
  speedLimitMph?: number;
  onSetSpeedLimit?: (limit: number) => void;
  onMarkArticleRead: (articleId: string) => void;
  onOpenSpeedArena?: () => void;
  onClose: () => void;
}

interface AppItem {
  id: string;
  name: string;
  icon: React.ReactNode;
  color: string;
  badge?: number;
  pulseBadge?: boolean;
}

export const SmartphoneModal: React.FC<SmartphoneModalProps> = ({
  currentArea,
  playerPos,
  waterQuality,
  communitySupply,
  weather,
  articles,
  activeEmergencyId,
  emergencyEvents,
  onTriggerNuclearStrike,
  onNavigateToDisaster,
  onClearEmergencyNavigation,
  speedLimitMph = 2000,
  onSetSpeedLimit,
  onMarkArticleRead,
  onOpenSpeedArena,
  onClose,
}) => {
  const [activeApp, setActiveApp] = useState<string | null>(null);
  const [nuclearTarget, setNuclearTarget] = useState<string>('Village Centre Square');
  const [strikeLaunched, setStrikeLaunched] = useState<boolean>(false);
  const [dismissedPushId, setDismissedPushId] = useState<string | null>(null);

  // Phone Call & Calc local state
  const [callContact, setCallContact] = useState<string | null>(null);
  const [calcInput, setCalcInput] = useState<string>('75');
  const [calcResult, setCalcResult] = useState<string>('Safe Operating Pressure (PSI)');

  // Identify latest urgent unread article for push notification banner
  const unreadUrgentArticle = articles.find(
    (a) => a.urgent && !a.read && a.id !== dismissedPushId,
  );
  const unreadCount = articles.filter((a) => !a.read).length;
  const activeEmergencyCount = emergencyEvents.filter((e) => !e.resolved).length;

  // Compute distances for emergency events
  const eventsWithDistance = emergencyEvents.map((e) => {
    const dist = Math.round(
      Math.hypot(playerPos[0] - e.pos[0], playerPos[2] - e.pos[2]),
    );
    return { ...e, dist };
  });

  // Nearest unresolved active disaster
  const unresolvedEvents = eventsWithDistance.filter((e) => !e.resolved);
  const nearestEmergency =
    unresolvedEvents.length > 0
      ? unresolvedEvents.reduce((prev, curr) => (curr.dist < prev.dist ? curr : prev))
      : null;

  const handleLaunchStrike = () => {
    soundManager.playSuccess();
    setStrikeLaunched(true);
    onTriggerNuclearStrike(nuclearTarget);
  };

  const handleSelectApp = (appId: string) => {
    soundManager.playClick();
    if (appId === 'speed_arena') {
      onOpenSpeedArena?.();
      return;
    }
    if (appId === 'news' && unreadUrgentArticle) {
      onMarkArticleRead(unreadUrgentArticle.id);
    }
    setActiveApp(appId);
  };

  const APPS: AppItem[] = [
    {
      id: 'news',
      name: 'Aqualand News',
      icon: <Newspaper className="w-5 h-5 text-white" />,
      color: 'bg-rose-600',
      badge: unreadCount > 0 ? unreadCount : undefined,
    },
    {
      id: 'emergency',
      name: 'Emergency 911',
      icon: <Siren className="w-5 h-5 text-white" />,
      color: 'bg-amber-600',
      badge: activeEmergencyCount > 0 ? activeEmergencyCount : undefined,
      pulseBadge: true,
    },
    {
      id: 'phone',
      name: 'Phone Calls',
      icon: <PhoneIcon className="w-5 h-5 text-white" />,
      color: 'bg-emerald-600',
    },
    {
      id: 'nuclear',
      name: 'Strike Control',
      icon: <Radio className="w-5 h-5 text-white" />,
      color: 'bg-red-700 animate-pulse',
    },
    {
      id: 'weather',
      name: 'Weather App',
      icon: <CloudSun className="w-5 h-5 text-white" />,
      color: 'bg-sky-500',
    },
    {
      id: 'camera',
      name: 'Camera',
      icon: <Camera className="w-5 h-5 text-white" />,
      color: 'bg-slate-700',
    },
    {
      id: 'messages',
      name: 'Messages',
      icon: <MessageSquare className="w-5 h-5 text-white" />,
      color: 'bg-teal-600',
    },
    {
      id: 'maps',
      name: 'GPS & Map',
      icon: <MapPin className="w-5 h-5 text-white" />,
      color: 'bg-amber-600',
    },
    {
      id: 'youtube',
      name: 'YouTube',
      icon: <Tv className="w-5 h-5 text-white" />,
      color: 'bg-red-600',
    },
    {
      id: 'tiktok',
      name: 'TikTok',
      icon: <Video className="w-5 h-5 text-white" />,
      color: 'bg-zinc-900',
    },
    {
      id: 'browser',
      name: 'Browser',
      icon: <Globe className="w-5 h-5 text-white" />,
      color: 'bg-blue-600',
    },
    {
      id: 'music',
      name: 'Music Player',
      icon: <Music className="w-5 h-5 text-white" />,
      color: 'bg-purple-600',
    },
    {
      id: 'calculator',
      name: 'Hydraulics Calc',
      icon: <Calculator className="w-5 h-5 text-white" />,
      color: 'bg-orange-600',
    },
    {
      id: 'speed_arena',
      name: 'Speed Dome',
      icon: <Zap className="w-5 h-5 text-white" />,
      color: 'bg-yellow-500',
    },
    {
      id: 'store',
      name: 'Play Store',
      icon: <ShoppingBag className="w-5 h-5 text-white" />,
      color: 'bg-emerald-700',
    },
    {
      id: 'settings',
      name: 'Settings',
      icon: <SettingsIcon className="w-5 h-5 text-white" />,
      color: 'bg-slate-600',
    },
  ];

  return (
    <div className="absolute inset-0 bg-slate-950/85 flex items-center justify-center z-50 p-4 select-none">
      {/* Smartphone Outer Shell */}
      <div className="bg-slate-900 border-4 border-slate-700 w-full max-w-sm rounded-[40px] shadow-2xl flex flex-col overflow-hidden h-[84vh] relative">
        {/* Phone Top Notch & Status Bar */}
        <div className="bg-slate-950 px-6 py-2.5 flex justify-between items-center text-xs text-slate-300 border-b border-slate-800 shrink-0">
          <span className="font-mono font-bold">12:42</span>
          <div className="w-24 h-4 bg-black rounded-full absolute left-1/2 -translate-x-1/2 top-2" />
          <div className="flex items-center space-x-2">
            <Wifi className="w-3.5 h-3.5 text-slate-300" />
            <Battery className="w-4 h-4 text-emerald-400 fill-current" />
          </div>
        </div>

        {/* Incoming Push Notification Banner */}
        {unreadUrgentArticle && activeApp !== 'news' && (
          <div className="bg-rose-950/95 border-b border-rose-500/70 p-3 flex items-start space-x-2.5 shadow-xl animate-bounce shrink-0 z-20">
            <div className="bg-rose-600 p-1.5 rounded-lg shrink-0 mt-0.5">
              <Bell className="w-4 h-4 text-white animate-pulse" />
            </div>
            <div
              className="flex-1 cursor-pointer"
              onClick={() => {
                onMarkArticleRead(unreadUrgentArticle.id);
                setActiveApp('news');
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-black uppercase text-rose-300 tracking-wider">
                  {unreadUrgentArticle.category} &bull; PUSH ALERT
                </span>
                <span className="text-[9px] text-slate-400">{unreadUrgentArticle.time}</span>
              </div>
              <h5 className="text-xs font-bold text-white line-clamp-1">{unreadUrgentArticle.title}</h5>
              <p className="text-[10px] text-rose-200 line-clamp-1">{unreadUrgentArticle.content}</p>
            </div>
            <button
              onClick={() => setDismissedPushId(unreadUrgentArticle.id)}
              className="text-slate-400 hover:text-white p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Screen Content */}
        <div className="flex-1 bg-gradient-to-b from-slate-900 via-slate-950 to-black p-4 overflow-y-auto relative flex flex-col">
          {activeApp ? (
            <div className="flex-1 flex flex-col min-h-0">
              {/* App Header */}
              <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800 shrink-0">
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setActiveApp(null);
                  }}
                  className="flex items-center space-x-1 text-xs font-bold text-teal-400 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Home</span>
                </button>
                <span className="text-sm font-bold text-white capitalize">
                  {activeApp === 'emergency' ? 'Emergency 911' : activeApp}
                </span>
                <div className="w-12" />
              </div>

              {/* Emergency 911 App View */}
              {activeApp === 'emergency' && (
                <div className="space-y-3 flex-1 overflow-y-auto pr-1">
                  <div className="bg-amber-950/80 border border-amber-500/60 p-3 rounded-xl flex items-center space-x-2">
                    <Siren className="w-6 h-6 text-amber-400 animate-pulse shrink-0" />
                    <div>
                      <h4 className="text-xs font-bold text-amber-200">Aqualand Emergency Dispatch</h4>
                      <p className="text-[10px] text-amber-300">
                        One-tap GPS waypoint lock to active fires, heists &amp; disaster sites.
                      </p>
                    </div>
                  </div>

                  {/* Active Locked Waypoint Status */}
                  {activeEmergencyId && (
                    <div className="p-3 bg-teal-950/80 border border-teal-500/60 rounded-xl flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <Navigation className="w-4 h-4 text-teal-300 animate-spin" />
                        <div>
                          <span className="text-[10px] text-teal-300 font-bold uppercase">Route Locked</span>
                          <p className="text-xs font-bold text-white">Follow 3D Light Trail</p>
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          soundManager.playClick();
                          onClearEmergencyNavigation();
                        }}
                        className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold px-2.5 py-1 rounded-lg"
                      >
                        Clear Route
                      </button>
                    </div>
                  )}

                  {/* Nearest Active Disaster Fast Dispatch */}
                  {nearestEmergency ? (
                    <div className="p-3.5 bg-gradient-to-r from-red-950/90 to-amber-950/90 border-2 border-red-500/80 rounded-xl shadow-lg space-y-2">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="bg-red-600 text-white font-black px-2 py-0.5 rounded-full flex items-center space-x-1 animate-pulse">
                          <Flame className="w-3 h-3 fill-current" />
                          <span>NEAREST ACTIVE DISASTER</span>
                        </span>
                        <span className="text-amber-300 font-bold">{nearestEmergency.dist}m away</span>
                      </div>
                      <h4 className="text-xs font-bold text-white">{nearestEmergency.title}</h4>
                      <p className="text-[11px] text-slate-300 leading-snug">
                        {nearestEmergency.description} &bull; <span className="text-amber-300">{nearestEmergency.district}</span>
                      </p>
                      <button
                        onClick={() => {
                          soundManager.playScanPulse();
                          onNavigateToDisaster(
                            nearestEmergency.pos,
                            nearestEmergency.title,
                            nearestEmergency.id,
                          );
                        }}
                        className="w-full bg-red-600 hover:bg-red-500 text-white font-black py-2.5 rounded-xl shadow-md transition-colors flex items-center justify-center space-x-2 text-xs uppercase tracking-wider"
                      >
                        <Navigation className="w-4 h-4 fill-current" />
                        <span>ONE-TAP DISPATCH &amp; NAVIGATE</span>
                      </button>
                    </div>
                  ) : (
                    <div className="p-3 bg-emerald-950/60 border border-emerald-500/50 rounded-xl text-center text-xs text-emerald-200 flex items-center justify-center space-x-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>All major disaster events currently secured &amp; safe!</span>
                    </div>
                  )}

                  {/* Full Disaster Events Registry */}
                  <div className="space-y-2 pt-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Disaster &amp; Crisis Registry ({emergencyEvents.length})
                    </span>
                    {eventsWithDistance.map((event) => (
                      <div
                        key={event.id}
                        className={`p-3 rounded-xl border transition-all ${
                          activeEmergencyId === event.id
                            ? 'bg-teal-950/60 border-teal-400 shadow-md'
                            : event.resolved
                            ? 'bg-slate-900/60 border-slate-800 opacity-70'
                            : 'bg-slate-800/80 border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] mb-1">
                          <span
                            className={`font-bold px-1.5 py-0.5 rounded ${
                              event.resolved
                                ? 'bg-emerald-950 text-emerald-300'
                                : 'bg-red-950 text-red-300'
                            }`}
                          >
                            {event.resolved ? 'RESOLVED' : 'ACTIVE EMERGENCY'}
                          </span>
                          <span className="text-slate-400">{event.dist}m away</span>
                        </div>
                        <h5 className="text-xs font-bold text-white mb-0.5">{event.title}</h5>
                        <p className="text-[10px] text-slate-300 mb-2 leading-relaxed">
                          {event.description} &bull; <span className="text-teal-300">{event.district}</span>
                        </p>
                        <button
                          disabled={event.resolved}
                          onClick={() => {
                            soundManager.playScanPulse();
                            onNavigateToDisaster(event.pos, event.title, event.id);
                          }}
                          className={`w-full text-xs font-bold py-1.5 rounded-lg flex items-center justify-center space-x-1.5 transition-colors ${
                            event.resolved
                              ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                              : activeEmergencyId === event.id
                              ? 'bg-teal-600 text-white'
                              : 'bg-amber-600 hover:bg-amber-500 text-white'
                          }`}
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>
                            {activeEmergencyId === event.id
                              ? 'Route Locked (Tracking)'
                              : event.resolved
                              ? 'Threat Neutralized'
                              : 'Lock Waypoint & Navigate'}
                          </span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* News App View */}
              {activeApp === 'news' && (
                <div className="space-y-3 flex-1 overflow-y-auto pr-1">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center space-x-1.5 text-rose-400 text-xs font-bold uppercase tracking-wider">
                      <Radio className="w-4 h-4 animate-pulse" />
                      <span>Aqualand Breaking News Feed</span>
                    </div>
                    <span className="text-[10px] text-slate-400">{articles.length} Reports</span>
                  </div>
                  {articles.map((art) => (
                    <div
                      key={art.id}
                      onClick={() => onMarkArticleRead(art.id)}
                      className={`p-3 rounded-xl border transition-all ${
                        art.urgent
                          ? 'bg-rose-950/70 border-rose-500/60 text-rose-100 shadow-md'
                          : !art.read
                          ? 'bg-slate-800/90 border-teal-500/50 text-slate-100'
                          : 'bg-slate-800/60 border-slate-700/60 text-slate-300'
                      }`}
                    >
                      <div className="flex justify-between items-center text-[10px] text-slate-400 mb-1">
                        <span
                          className={`font-bold px-1.5 py-0.5 rounded ${
                            art.urgent ? 'bg-rose-900 text-rose-200' : 'bg-slate-700 text-amber-300'
                          }`}
                        >
                          {art.category}
                        </span>
                        <span>{art.time}</span>
                      </div>
                      <h4 className="text-xs font-bold text-white mb-1">{art.title}</h4>
                      <p className="text-[11px] leading-relaxed text-slate-300">{art.content}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Phone Calls App */}
              {activeApp === 'phone' && (
                <div className="space-y-2 flex-1 overflow-y-auto pr-1">
                  <span className="text-xs text-slate-400 font-semibold mb-2 block">Quick Dial Contacts</span>
                  {[
                    { name: 'Elder Adebayo', title: 'Village Elder', num: '080-AQUALAND-1' },
                    { name: 'Ranger Binta', title: 'Savanna Warden', num: '080-SAVANNA-2' },
                    { name: 'Fisherman Jamil', title: 'Delta Fisheries', num: '080-DELTA-3' },
                    { name: 'Miller Zaynab', title: 'Windmill Valley', num: '080-WIND-4' },
                    { name: 'Emergency Dispatch', title: 'Heist & Fire Control', num: '911-AQUA' },
                  ].map((c, i) => (
                    <button
                      key={i}
                      onClick={() => {
                        soundManager.playClick();
                        setCallContact(c.name);
                      }}
                      className="w-full bg-slate-800/80 hover:bg-slate-700 p-3 rounded-xl border border-slate-700 text-left flex items-center justify-between"
                    >
                      <div>
                        <h4 className="text-xs font-bold text-white">{c.name}</h4>
                        <span className="text-[10px] text-teal-400">{c.title}</span>
                      </div>
                      <PhoneIcon className="w-4 h-4 text-emerald-400" />
                    </button>
                  ))}
                  {callContact && (
                    <div className="mt-4 p-3 bg-emerald-950/80 border border-emerald-500/50 rounded-xl text-center">
                      <p className="text-xs text-emerald-200 font-bold mb-1">Calling {callContact}...</p>
                      <p className="text-[10px] text-slate-300">
                        &ldquo;Hello Tobi! Glad your phone is ringing. Keep up the great engineering work across Aqualand!&rdquo;
                      </p>
                      <button
                        onClick={() => setCallContact(null)}
                        className="mt-2 bg-rose-600 text-white text-[10px] font-bold px-4 py-1.5 rounded-lg"
                      >
                        End Call
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Nuclear Strike Controller */}
              {activeApp === 'nuclear' && (
                <div className="space-y-3 flex-1 overflow-y-auto pr-1">
                  <div className="bg-red-950/80 border border-red-500/60 p-3 rounded-xl flex items-center space-x-2">
                    <Skull className="w-6 h-6 text-red-400 animate-bounce shrink-0" />
                    <div>
                      <h4 className="text-xs font-bold text-red-200">Nuclear Strike Controller</h4>
                      <p className="text-[10px] text-red-300">Authorized Atomic Warhead Launch System</p>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-400 block mb-1">Select Target District</label>
                    <select
                      value={nuclearTarget}
                      onChange={(e) => setNuclearTarget(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 text-xs text-white p-2.5 rounded-xl"
                    >
                      <option value="Village Centre Square">Village Centre Square</option>
                      <option value="Oja Market Quarter">Oja Market Quarter</option>
                      <option value="Savanna Wildlife Outpost">Savanna Wildlife Outpost</option>
                      <option value="River Delta Wetlands">River Delta Wetlands</option>
                      <option value="Windmill Valley Power Station">Windmill Valley Power Station</option>
                      <option value="Hilltop Reservoir">Hilltop Reservoir</option>
                    </select>
                  </div>

                  <div className="p-3 bg-black/60 border border-red-900 rounded-xl text-[11px] text-slate-300 space-y-1">
                    <p className="font-bold text-red-400 flex items-center space-x-1">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>WARNING: Catastrophic Impact</span>
                    </p>
                    <p>
                      Triggering this warhead causes an immediate atomic explosion at {nuclearTarget}. News agencies will instantly report the disaster.
                    </p>
                  </div>

                  <button
                    onClick={handleLaunchStrike}
                    className="w-full bg-red-600 hover:bg-red-500 text-white font-black py-3 rounded-xl shadow-lg transition-colors flex items-center justify-center space-x-2 text-xs uppercase tracking-wider"
                  >
                    <Flame className="w-4 h-4 fill-current" />
                    <span>LAUNCH ATOMIC BOMB</span>
                  </button>

                  {strikeLaunched && (
                    <div className="p-3 bg-amber-950/80 border border-amber-500/50 rounded-xl text-center text-xs text-amber-200 font-bold">
                      Atomic Bomb Detonated Successfully! Breaking news report pushed to News App.
                    </div>
                  )}
                </div>
              )}

              {/* Weather App */}
              {activeApp === 'weather' && (
                <div className="space-y-3 flex-1 text-center py-4">
                  <CloudSun className="w-16 h-16 text-sky-400 mx-auto" />
                  <h3 className="text-xl font-bold text-white uppercase">{weather}</h3>
                  <p className="text-3xl font-black text-white">28°C</p>
                  <p className="text-xs text-slate-400">
                    Aqualand Meteorological Station • Humidity 64% • Wind 12 km/h
                  </p>
                </div>
              )}

              {/* Camera App */}
              {activeApp === 'camera' && (
                <div className="space-y-3 flex-1 flex flex-col items-center justify-center text-center">
                  <Camera className="w-14 h-14 text-teal-400 animate-pulse" />
                  <h4 className="text-sm font-bold text-white">Aqualand Snapshot Mode</h4>
                  <p className="text-xs text-slate-400">Press button below to snap high-resolution photo of current view.</p>
                  <button
                    onClick={() => {
                      soundManager.playSuccess();
                      alert('Photo captured and saved to device gallery!');
                    }}
                    className="bg-teal-600 text-white font-bold px-6 py-2.5 rounded-xl text-xs"
                  >
                    Take Photo 📸
                  </button>
                </div>
              )}

              {/* Messages App */}
              {activeApp === 'messages' && (
                <div className="space-y-2 flex-1 overflow-y-auto text-xs pr-1">
                  {[
                    { sender: 'Elder Adebayo', msg: 'Tobi, please check the Village Square tap when you have a moment.' },
                    { sender: 'Ranger Binta', msg: 'Bushfire contained at the savanna outposts. Thanks for your help!' },
                    { sender: 'System Dispatch', msg: 'Emergency 911 dispatch active with one-tap disaster navigation.' },
                  ].map((m, idx) => (
                    <div key={idx} className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700">
                      <span className="font-bold text-teal-400 block mb-0.5">{m.sender}</span>
                      <p className="text-slate-200 text-[11px]">{m.msg}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* GPS Maps App */}
              {activeApp === 'maps' && (
                <div className="space-y-2 flex-1 text-center py-4">
                  <MapPin className="w-12 h-12 text-amber-400 mx-auto" />
                  <h4 className="text-sm font-bold text-white">GPS Navigation</h4>
                  <p className="text-xs text-slate-300">
                    Current District: <span className="text-teal-300 font-bold capitalize">{currentArea}</span>
                  </p>
                  <p className="text-[11px] text-slate-400">Satellite lock active across all 10 Aqualand districts.</p>
                </div>
              )}

              {/* YouTube App */}
              {activeApp === 'youtube' && (
                <div className="space-y-2 flex-1 text-center py-4">
                  <Tv className="w-12 h-12 text-red-500 mx-auto" />
                  <h4 className="text-sm font-bold text-white">Aqualand Tube</h4>
                  <p className="text-xs text-slate-300">&ldquo;Top 10 Engineer Hacks to Save the Last Drop&rdquo; (1.2M views)</p>
                </div>
              )}

              {/* TikTok App */}
              {activeApp === 'tiktok' && (
                <div className="space-y-2 flex-1 text-center py-4">
                  <Video className="w-12 h-12 text-cyan-400 mx-auto" />
                  <h4 className="text-sm font-bold text-white">Aqualand Tok</h4>
                  <p className="text-xs text-slate-300">Viral challenge: Reaching 2,000 MPH Flash Turbo in 3 seconds!</p>
                </div>
              )}

              {/* Browser App */}
              {activeApp === 'browser' && (
                <div className="space-y-2 flex-1 text-xs text-slate-300">
                  <div className="bg-slate-800 p-2 rounded-lg font-mono text-[10px] text-teal-300">
                    https://aqualand.wiki/encyclopedia
                  </div>
                  <p className="leading-relaxed">
                    Aqualand is a rural Nigerian community founded in 1984 around the Omi-Ayo water network. Famous for its renewable windmills, delta fisheries, and supersonic engineers.
                  </p>
                </div>
              )}

              {/* Music Player App */}
              {activeApp === 'music' && (
                <div className="space-y-3 flex-1 text-center py-6">
                  <Music className="w-14 h-14 text-purple-400 mx-auto animate-bounce" />
                  <h4 className="text-sm font-bold text-white">Aqualand Groove FM</h4>
                  <p className="text-xs text-slate-400">Now Playing: &ldquo;Rhythm of the Rainmaker&rdquo;</p>
                </div>
              )}

              {/* Calculator App */}
              {activeApp === 'calculator' && (
                <div className="space-y-3 flex-1 text-xs">
                  <div className="bg-slate-800 p-2 text-right font-mono text-lg text-amber-300 rounded-xl">
                    {calcInput} PSI
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {['75', '80', '85', '90', '95', '100'].map((val) => (
                      <button
                        key={val}
                        onClick={() => setCalcInput(val)}
                        className="bg-slate-800 hover:bg-slate-700 py-2 rounded-lg text-white font-bold"
                      >
                        {val}
                      </button>
                    ))}
                  </div>
                  <p className="text-[11px] text-teal-300 text-center font-medium mt-2">{calcResult}</p>
                </div>
              )}

              {/* Play Store */}
              {activeApp === 'store' && (
                <div className="space-y-2 flex-1 text-xs text-slate-300 text-center py-4">
                  <ShoppingBag className="w-12 h-12 text-emerald-400 mx-auto" />
                  <h4 className="text-sm font-bold text-white">Aqualand Play Store</h4>
                  <p className="text-[11px] text-slate-400">All 16 native apps are installed and fully updated to v4.3.</p>
                </div>
              )}

              {/* Settings App with Live Speed Governor */}
              {activeApp === 'settings' && (
                <div className="space-y-3 flex-1 text-xs text-slate-300 py-2 overflow-y-auto">
                  <div className="text-center pb-2 border-b border-slate-800">
                    <SettingsIcon className="w-9 h-9 text-slate-400 mx-auto mb-1" />
                    <h4 className="text-sm font-bold text-white">Aqualand OS Settings</h4>
                    <p className="text-[10px] text-slate-400">Device: TOBI-PHONE-8841 • Firmware v3.4</p>
                  </div>

                  {/* Flash Turbo Speed Governor Card */}
                  <div className="bg-slate-800/80 border border-amber-500/50 rounded-2xl p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="p-1.5 bg-amber-950/80 rounded-lg border border-amber-500/50 text-amber-400">
                          <Gauge className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-white flex items-center space-x-1">
                            <span>Speed Governor</span>
                            <Flame className="w-3 h-3 text-amber-400" />
                          </div>
                          <div className="text-[10px] text-slate-400">Turbo Velocity Limit</div>
                        </div>
                      </div>
                      <span className="font-mono text-xs font-extrabold text-amber-300 bg-amber-950/90 px-2 py-0.5 rounded border border-amber-500/50">
                        {speedLimitMph} MPH
                      </span>
                    </div>

                    {/* Presets */}
                    <div>
                      <div className="text-[10px] font-semibold text-slate-400 mb-1">Select Preset:</div>
                      <div className="grid grid-cols-4 gap-1">
                        {[500, 1000, 2000, 2500].map((preset) => {
                          const active = speedLimitMph === preset;
                          return (
                            <button
                              key={preset}
                              onClick={() => {
                                soundManager.playClick();
                                onSetSpeedLimit?.(preset);
                              }}
                              className={`py-1.5 px-0.5 rounded-lg text-[10px] font-bold transition-all text-center ${
                                active
                                  ? 'bg-amber-500 text-slate-950 shadow-md ring-1 ring-amber-300'
                                  : 'bg-slate-700 text-slate-200 hover:bg-slate-600'
                              }`}
                            >
                              {preset}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Slider */}
                    <div>
                      <div className="flex justify-between text-[10px] text-slate-400 mb-0.5 font-medium">
                        <span>200 MPH</span>
                        <span>2,500 MPH</span>
                      </div>
                      <input
                        type="range"
                        min="200"
                        max="2500"
                        step="50"
                        value={speedLimitMph}
                        onChange={(e) => onSetSpeedLimit?.(Number(e.target.value))}
                        className="w-full accent-amber-400 cursor-pointer h-1.5 bg-slate-700 rounded-lg appearance-none"
                      />
                    </div>
                  </div>

                  <div className="bg-slate-800/50 rounded-xl p-2.5 text-[11px] space-y-1 text-slate-400">
                    <div className="flex justify-between">
                      <span>Network:</span>
                      <span className="text-emerald-400 font-mono font-semibold">Aqualand LTE-Safe</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Battery Health:</span>
                      <span className="text-emerald-400 font-mono font-semibold">100% (Solar)</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex-1 flex flex-col justify-between py-1">
              {/* App Grid (16 Apps in 4x4 layout) */}
              <div className="grid grid-cols-4 gap-3">
                {APPS.map((app) => (
                  <button
                    key={app.id}
                    onClick={() => handleSelectApp(app.id)}
                    className="flex flex-col items-center space-y-1 group focus:outline-none relative"
                  >
                    <div
                      className={`w-12 h-12 rounded-2xl ${app.color} flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform relative`}
                    >
                      {app.icon}
                      {app.badge !== undefined && (
                        <span
                          className={`absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[9px] font-black px-1.5 py-0.2 rounded-full border border-slate-950 shadow-md ${
                            app.pulseBadge ? 'animate-pulse' : ''
                          }`}
                        >
                          {app.badge}
                        </span>
                      )}
                    </div>
                    <span className="text-[9px] font-medium text-slate-300 text-center truncate w-full">
                      {app.name}
                    </span>
                  </button>
                ))}
              </div>

              {/* Bottom Home Indicator Bar */}
              <div className="flex justify-center pt-2">
                <div className="w-32 h-1 bg-slate-600 rounded-full" />
              </div>
            </div>
          )}
        </div>

        {/* Close Phone Button */}
        <div className="bg-slate-950 p-2.5 border-t border-slate-800 flex justify-center shrink-0">
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold px-6 py-1.5 rounded-xl transition-colors"
          >
            Close Phone
          </button>
        </div>
      </div>
    </div>
  );
};
