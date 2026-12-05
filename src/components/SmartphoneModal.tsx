/**
 * Tobi's Smartphone Modal with Lock Screen PIN, 16 Interactive Apps,
 * Real Numeric Dial Pad + 18-NPC Voice Calls + Call History,
 * Live News Feed, Emergency 911 One-Tap Dispatch, Real Camera Gallery,
 * and Non-Lethal Catastrophic Strike & Rebuild Controller.
 */
import React, { useEffect, useState } from 'react';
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
  Siren,
  Navigation,
  CheckCircle2,
  Bell,
  Zap,
  Gauge,
  Lock,
  Delete,
  PhoneOff,
  Heart,
  Play,
  Volume2,
  Hammer,
  Users,
  Hash,
  Waves,
  CloudRain,
  ShieldAlert,
} from 'lucide-react';
import {
  AreaId,
  CallHistoryRecord,
  CatastrophicStrikeReport,
  EmergenDisasterReport,
  EmergenDisasterType,
  EmergencyDisasterEvent,
  NewsArticle,
  NPCData,
  PhonePhoto,
  PhoneSettings,
  RaceBestRecord,
  RaceTrackId,
  WaterSimulationState,
} from '../types';
import { soundManager } from '../audio/soundManager';
import { voiceManager } from '../audio/voiceManager';

interface SmartphoneModalProps {
  currentArea: AreaId;
  playerPos: [number, number, number];
  timeOfDay: number;
  waterSim: WaterSimulationState;
  weather: string;
  articles: NewsArticle[];
  activeEmergencyId: string | null;
  emergencyEvents: EmergencyDisasterEvent[];
  npcs: NPCData[];
  callHistory: CallHistoryRecord[];
  phoneSettings: PhoneSettings;
  photos: PhonePhoto[];
  unlockedAreas: AreaId[];
  raceRecords?: Partial<Record<RaceTrackId, RaceBestRecord>>;
  damagedDistricts?: AreaId[];
  onTriggerNuclearStrike: (target: string) => CatastrophicStrikeReport | void;
  onTriggerEmergenDisaster?: (
    type: EmergenDisasterType,
    target: string,
  ) => EmergenDisasterReport | void;
  onClearEmergenEffects?: () => void;
  onNavigateToDisaster: (pos: [number, number, number], label: string, eventId: string) => void;
  onClearEmergencyNavigation: () => void;
  speedLimitMph?: number;
  onSetSpeedLimit?: (limit: number) => void;
  onMarkArticleRead: (articleId: string) => void;
  onRecordCall: (record: CallHistoryRecord, rewardPoints?: number) => void;
  onTakePhoto: () => void;
  onUpdatePhoneSettings: (next: PhoneSettings) => void;
  onOpenSpeedArena?: () => void;
  onOpenMap?: () => void;
  onNavigateToRebuild?: (area: AreaId) => void;
  onClose: () => void;
}

interface AppItem {
  id: string;
  name: string;
  icon: React.ReactNode;
  color: string;
  badge?: number;
}

interface ActiveCallState {
  npc: NPCData | null;
  phoneNumber: string;
  contactName: string;
  dialedId?: string;
  lineIndex?: number;
  status: 'answered' | 'asleep' | 'busy' | 'unknown';
  lineText: string;
  replied?: boolean;
}

function getNpcAvailability(npc: NPCData, hour: number): {
  status: 'Available' | 'Working' | 'Sleeping' | 'Patrol';
  isAsleep: boolean;
  isBusy: boolean;
} {
  const slots = npc.schedule;
  if (!slots || slots.length === 0) {
    return { status: 'Available', isAsleep: false, isBusy: false };
  }
  const h = ((hour % 24) + 24) % 24;
  for (const s of slots) {
    const inSlot =
      s.startHour < s.endHour
        ? h >= s.startHour && h < s.endHour
        : h >= s.startHour || h < s.endHour;
    if (inSlot) {
      if (s.activity === 'sleep') return { status: 'Sleeping', isAsleep: true, isBusy: false };
      if (s.activity === 'patrol') return { status: 'Patrol', isAsleep: false, isBusy: false };
      if (s.activity === 'work') return { status: 'Working', isAsleep: false, isBusy: false };
      return { status: 'Available', isAsleep: false, isBusy: false };
    }
  }
  return { status: 'Available', isAsleep: false, isBusy: false };
}

export const SmartphoneModal: React.FC<SmartphoneModalProps> = ({
  currentArea,
  playerPos,
  timeOfDay,
  waterSim,
  weather,
  articles,
  activeEmergencyId,
  emergencyEvents,
  npcs,
  callHistory,
  phoneSettings,
  photos,
  unlockedAreas,
  raceRecords = {},
  damagedDistricts = [],
  onTriggerNuclearStrike,
  onTriggerEmergenDisaster,
  onClearEmergenEffects,
  onNavigateToDisaster,
  onClearEmergencyNavigation,
  speedLimitMph = 2000,
  onSetSpeedLimit,
  onMarkArticleRead,
  onRecordCall,
  onTakePhoto,
  onUpdatePhoneSettings,
  onOpenSpeedArena,
  onOpenMap,
  onNavigateToRebuild,
  onClose,
}) => {
  const [isLocked, setIsLocked] = useState<boolean>(phoneSettings.pinEnabled);
  const [pinEntry, setPinEntry] = useState<string>('');
  const [pinError, setPinError] = useState<string>('');
  const [activeApp, setActiveApp] = useState<string | null>(null);
  const [phoneToast, setPhoneToast] = useState<string | null>(null);

  // Strike Control & Emergen Disaster Control
  const [nuclearTarget, setNuclearTarget] = useState<string>('Village Centre Square');
  const [lastStrikeReport, setLastStrikeReport] = useState<CatastrophicStrikeReport | null>(null);
  const [emergenTarget, setEmergenTarget] = useState<string>('Village Centre Square');
  const [lastEmergenReport, setLastEmergenReport] = useState<EmergenDisasterReport | null>(null);
  const [dismissedPushId, setDismissedPushId] = useState<string | null>(null);

  // Real Dial Pad, Contacts & NPC ID Call State
  const [phoneTab, setPhoneTab] = useState<'contacts' | 'dial' | 'recents'>('contacts');
  const [dialDigits, setDialDigits] = useState<string>('');
  const [dirFilter, setDirFilter] = useState<string>('');
  const [activeCall, setActiveCall] = useState<ActiveCallState | null>(null);

  // Media / Utility local state
  const [calcInput, setCalcInput] = useState<string>('76');
  const [selectedTubeIdx, setSelectedTubeIdx] = useState<number>(0);
  const [tokLikes, setTokLikes] = useState<Record<number, boolean>>({});
  const [musicPlaying, setMusicPlaying] = useState<boolean>(true);
  const [repliedMsgs, setRepliedMsgs] = useState<number[]>([]);
  const [wikiTab, setWikiTab] = useState<'history' | 'manual' | 'records'>('history');

  useEffect(() => {
    return () => {
      voiceManager.stop();
    };
  }, []);

  const showPhoneToast = (msg: string) => {
    setPhoneToast(msg);
    window.setTimeout(() => setPhoneToast(null), 3200);
  };

  const formatPhoneClock = (h: number) => {
    const hrs = Math.floor(((h % 24) + 24) % 24);
    const mins = Math.floor((h - Math.floor(h)) * 60);
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
  };

  const unreadUrgentArticle = articles.find(
    (a) => a.urgent && !a.read && a.id !== dismissedPushId,
  );
  const unreadCount = articles.filter((a) => !a.read).length;
  const activeEmergencyCount = emergencyEvents.filter((e) => !e.resolved).length;

  const eventsWithDistance = emergencyEvents.map((e) => ({
    ...e,
    dist: Math.round(Math.hypot(playerPos[0] - e.pos[0], playerPos[2] - e.pos[2])),
  }));
  const unresolvedEvents = eventsWithDistance.filter((e) => !e.resolved);
  const nearestEmergency =
    unresolvedEvents.length > 0
      ? unresolvedEvents.reduce((prev, curr) => (curr.dist < prev.dist ? curr : prev))
      : null;

  const handlePinKey = (digit: string) => {
    soundManager.playDtmfTone(digit);
    const next = pinEntry + digit;
    setPinEntry(next);
    setPinError('');
    if (next.length >= phoneSettings.pinCode.length) {
      if (next === phoneSettings.pinCode) {
        soundManager.playSuccess();
        setIsLocked(false);
        setPinEntry('');
      } else {
        setPinError(`Incorrect PIN (Default: ${phoneSettings.pinCode})`);
        setPinEntry('');
      }
    }
  };

  const handlePlaceCall = (rawInput: string, targetNpc?: NPCData) => {
    const trimmed = rawInput.trim();
    const trimmedLower = trimmed.toLowerCase();
    const cleanDigits = trimmed.replace(/[^0-9]/g, '');

    let matchedNpc = targetNpc;
    if (!matchedNpc && trimmedLower.length > 0) {
      // 1. Exact NPC ID match (e.g. "elder_adebayo")
      matchedNpc = npcs.find((n) => n.id.toLowerCase() === trimmedLower);
    }
    if (!matchedNpc && cleanDigits.length >= 4) {
      // 2. Numeric phone number match (e.g. "080-1001" or "0801001")
      matchedNpc = npcs.find(
        (n) => (n.phoneNumber || '').replace(/[^0-9]/g, '') === cleanDigits,
      );
    }
    if (!matchedNpc && trimmedLower.length >= 3) {
      // 3. Partial NPC ID or name match if unambiguous / first match
      const idMatches = npcs.filter((n) => n.id.toLowerCase().includes(trimmedLower));
      if (idMatches.length === 1) {
        matchedNpc = idMatches[0];
      }
    }

    if (!matchedNpc) {
      soundManager.playClick();
      const rec: CallHistoryRecord = {
        id: `call_${Date.now()}`,
        phoneNumber: trimmed || 'Unknown',
        contactName: 'Unregistered ID / Number',
        status: 'unknown',
        timestamp: Date.now(),
        summary: 'Dialed NPC ID or number not found in Contacts.',
      };
      onRecordCall(rec);
      setActiveCall({
        npc: null,
        phoneNumber: trimmed || 'N/A',
        contactName: 'Aqualand Telecom Operator',
        status: 'unknown',
        lineText: `No contact matches "${trimmed}". Try an NPC ID (like elder_adebayo or student_kemi) or pick directly from the Contacts list.`,
      });
      return;
    }

    const avail = getNpcAvailability(matchedNpc, timeOfDay);
    const script = matchedNpc.phoneCallScript;
    const phoneNum = matchedNpc.phoneNumber || matchedNpc.id;

    if (avail.isAsleep && script) {
      soundManager.playPhoneRing(phoneSettings.ringtone);
      const rec: CallHistoryRecord = {
        id: `call_${Date.now()}`,
        phoneNumber: phoneNum,
        contactName: matchedNpc.name,
        npcId: matchedNpc.id,
        status: 'asleep',
        timestamp: Date.now(),
        summary: script.asleepLine,
      };
      onRecordCall(rec);
      setActiveCall({
        npc: matchedNpc,
        phoneNumber: phoneNum,
        contactName: matchedNpc.name,
        dialedId: matchedNpc.id,
        status: 'asleep',
        lineText: script.asleepLine,
      });
      return;
    }

    // Connected voiced call with unique phone-call-only dialogue line!
    soundManager.playPhoneRing(phoneSettings.ringtone);
    const phoneLines = script?.phoneOnlyLines ?? [];
    const openingLine = script
      ? phoneLines.length > 0
        ? `${script.greeting} ${phoneLines[0]}`
        : `${script.greeting} ${script.topicPrompt}`
      : `Hey Tobi! Good catching you off the clock by phone!`;

    const rec: CallHistoryRecord = {
      id: `call_${Date.now()}`,
      phoneNumber: phoneNum,
      contactName: matchedNpc.name,
      npcId: matchedNpc.id,
      status: 'answered',
      timestamp: Date.now(),
      summary: `Dialed ID ${matchedNpc.id} • Phone-only chat`,
    };
    onRecordCall(rec);

    setActiveCall({
      npc: matchedNpc,
      phoneNumber: phoneNum,
      contactName: matchedNpc.name,
      dialedId: matchedNpc.id,
      lineIndex: 0,
      status: 'answered',
      lineText: openingLine,
    });

    voiceManager.speak({
      npcId: matchedNpc.id,
      npcName: matchedNpc.name,
      text: openingLine,
      profile: matchedNpc.voiceProfile,
      voiceFile: matchedNpc.voiceFiles?.greeting || matchedNpc.voiceFile,
    });
  };

  const handleLaunchStrike = () => {
    soundManager.playSuccess();
    const report = onTriggerNuclearStrike(nuclearTarget);
    if (report) {
      setLastStrikeReport(report);
    }
    showPhoneToast(`Catastrophic Strike deployed at ${nuclearTarget}! Citizens evacuated safely.`);
  };

  const handleSelectApp = (appId: string) => {
    soundManager.playClick();
    if (appId === 'speed_arena') {
      onOpenSpeedArena?.();
      return;
    }
    if (appId === 'contacts') {
      setPhoneTab('contacts');
      setActiveCall(null);
      setActiveApp('phone');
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
    },
    {
      id: 'phone',
      name: 'Phone Calls',
      icon: <PhoneIcon className="w-5 h-5 text-white" />,
      color: 'bg-emerald-600',
    },
    {
      id: 'contacts',
      name: 'Contacts',
      icon: <Users className="w-5 h-5 text-white" />,
      color: 'bg-cyan-600',
      badge: npcs.length,
    },
    {
      id: 'emergen',
      name: 'Emergen',
      icon: <ShieldAlert className="w-5 h-5 text-white" />,
      color: 'bg-orange-600',
    },
    {
      id: 'nuclear',
      name: 'Strike Control',
      icon: <Radio className="w-5 h-5 text-white" />,
      color: 'bg-red-700',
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
      badge: photos.length > 0 ? photos.length : undefined,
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

  const calcPsi = Number(calcInput) || 75;
  const calcFlow = Math.round((calcPsi / 78) * Math.max(40, waterSim.flowRestoredPerMin));
  const calcHealth =
    calcPsi >= 70 && calcPsi <= 82
      ? 'Optimal Safe Operating Range (70–82 PSI)'
      : calcPsi < 70
      ? 'Under-Pressurized: Boost Distribution Pump'
      : 'High Surge Risk: Open Relief Valve';

  const TUBE_VIDEOS = [
    {
      title: 'Top 10 Engineer Hacks to Save the Last Drop',
      channel: 'Aqualand Hydro Guild',
      views: '1.2M views',
      summary: 'Learn how Grandfather Kunle balanced multi-stage sand, charcoal, and UV purification tanks.',
    },
    {
      title: 'Sonic Speed Dome 3,200 MPH Showdown',
      channel: 'Speedster Network',
      views: '840K views',
      summary: 'Watch Tobi activate Step Up Overdrive (+300 MPH) past Sonic & Reverse Flash on the final straight!',
    },
    {
      title: 'Savanna Wildlife Fireline Protection',
      channel: 'Ranger Binta Dispatch',
      views: '410K views',
      summary: 'Protecting savanna lions and antelopes with synchronized emergency hydrant pressure.',
    },
  ];

  const TOK_CLIPS = [
    {
      creator: '@TobiTurbo',
      caption: 'Crossing the Timber Bridge at 2,500 MPH — water droplets freeze mid-air!',
      likes: 18400,
    },
    {
      creator: '@JamilDelta',
      caption: 'Fishermen cheering after clearing the Delta sluice gates! Silver perch are back!',
      likes: 9200,
    },
    {
      creator: '@MasterEmeka',
      caption: 'Forging red-hot brass O-rings while singing founding Aqualand songs.',
      likes: 12750,
    },
  ];

  const filteredNpcs = npcs.filter((n) => {
    const q = dirFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      n.id.toLowerCase().includes(q) ||
      n.name.toLowerCase().includes(q) ||
      n.title.toLowerCase().includes(q) ||
      (n.phoneNumber || '').toLowerCase().includes(q) ||
      n.area.toLowerCase().includes(q)
    );
  });

  return (
    <div className="absolute inset-0 bg-slate-950/85 flex items-center justify-center z-50 p-4 select-none">
      {/* Smartphone Outer Shell */}
      <div className="bg-slate-900 border-4 border-slate-700 w-full max-w-sm rounded-[40px] shadow-2xl flex flex-col overflow-hidden h-[86vh] relative">
        {/* Top Notch & Status Bar */}
        <div className="bg-slate-950 px-6 py-2.5 flex justify-between items-center text-xs text-slate-300 border-b border-slate-800 shrink-0">
          <span className="font-mono font-bold">{formatPhoneClock(timeOfDay)}</span>
          <div className="w-24 h-4 bg-black rounded-full absolute left-1/2 -translate-x-1/2 top-2" />
          <div className="flex items-center space-x-2">
            <Wifi className="w-3.5 h-3.5 text-slate-300" />
            <Battery className="w-4 h-4 text-emerald-400 fill-current" />
          </div>
        </div>

        {/* In-Phone Toast Notification */}
        {phoneToast && (
          <div className="bg-teal-950 border-b border-teal-400/60 px-4 py-2 text-[11px] font-semibold text-teal-100 text-center shrink-0">
            {phoneToast}
          </div>
        )}

        {/* Incoming Push Notification Banner */}
        {!isLocked && unreadUrgentArticle && activeApp !== 'news' && phoneSettings.newsNotifications && (
          <div className="bg-rose-950/95 border-b border-rose-500/70 p-3 flex items-start space-x-2.5 shadow-xl shrink-0 z-20">
            <div className="bg-rose-600 p-1.5 rounded-lg shrink-0 mt-0.5">
              <Bell className="w-4 h-4 text-white" />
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

        {/* Lock Screen View */}
        {isLocked ? (
          <div className="flex-1 bg-gradient-to-b from-slate-900 via-teal-950/40 to-black p-6 flex flex-col items-center justify-between">
            <div className="text-center mt-4">
              <Lock className="w-7 h-7 text-teal-400 mx-auto mb-2" />
              <div className="text-4xl font-black font-mono text-white">
                {formatPhoneClock(timeOfDay)}
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Enter PIN to unlock Tobi&apos;s Phone (PIN: {phoneSettings.pinCode})
              </p>
            </div>

            <div className="w-full max-w-[230px] space-y-4">
              <div className="flex justify-center space-x-3">
                {[0, 1, 2, 3].map((idx) => (
                  <div
                    key={idx}
                    className={`w-3.5 h-3.5 rounded-full border ${
                      idx < pinEntry.length
                        ? 'bg-teal-400 border-teal-300'
                        : 'border-slate-600 bg-slate-800'
                    }`}
                  />
                ))}
              </div>
              {pinError && <p className="text-[11px] text-rose-400 text-center">{pinError}</p>}

              <div className="grid grid-cols-3 gap-2.5">
                {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
                  <button
                    key={d}
                    onClick={() => handlePinKey(d)}
                    className="h-11 rounded-full bg-slate-800 hover:bg-slate-700 text-white font-bold text-base"
                  >
                    {d}
                  </button>
                ))}
                <button
                  onClick={() => setIsLocked(false)}
                  className="h-11 rounded-full bg-slate-900 border border-slate-700 text-[10px] text-teal-300 font-semibold"
                >
                  Bypass
                </button>
                <button
                  onClick={() => handlePinKey('0')}
                  className="h-11 rounded-full bg-slate-800 hover:bg-slate-700 text-white font-bold text-base"
                >
                  0
                </button>
                <button
                  onClick={() => setPinEntry((p) => p.slice(0, -1))}
                  className="h-11 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center"
                >
                  <Delete className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="text-[10px] text-slate-500">Aqualand OS &bull; Security Lock Active</div>
          </div>
        ) : (
          /* Unlocked Home / Active App */
          <div className="flex-1 bg-gradient-to-b from-slate-900 via-slate-950 to-black p-4 overflow-y-auto relative flex flex-col">
            {activeApp ? (
              <div className="flex-1 flex flex-col min-h-0">
                {/* App Header */}
                <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-800 shrink-0">
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      voiceManager.stop();
                      setActiveCall(null);
                      setActiveApp(null);
                    }}
                    className="flex items-center space-x-1 text-xs font-bold text-teal-400 bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    <span>Home</span>
                  </button>
                  <span className="text-sm font-bold text-white capitalize">
                    {APPS.find((a) => a.id === activeApp)?.name || activeApp}
                  </span>
                  <div className="w-12" />
                </div>

                {/* 1. Emergency 911 App */}
                {activeApp === 'emergency' && (
                  <div className="space-y-3 flex-1 overflow-y-auto pr-1">
                    <div className="bg-amber-950/80 border border-amber-500/60 p-3 rounded-xl flex items-center space-x-2">
                      <Siren className="w-6 h-6 text-amber-400 shrink-0" />
                      <div>
                        <h4 className="text-xs font-bold text-amber-200">Aqualand Emergency Dispatch</h4>
                        <p className="text-[10px] text-amber-300">
                          One-tap GPS waypoint lock to fires, heists, wildlife &amp; rebuild zones.
                        </p>
                      </div>
                    </div>

                    {activeEmergencyId && (
                      <div className="p-3 bg-teal-950/80 border border-teal-500/60 rounded-xl flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <Navigation className="w-4 h-4 text-teal-300" />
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

                    {nearestEmergency ? (
                      <div className="p-3.5 bg-gradient-to-r from-red-950/90 to-amber-950/90 border-2 border-red-500/80 rounded-xl shadow-lg space-y-2">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="bg-red-600 text-white font-black px-2 py-0.5 rounded-full flex items-center space-x-1">
                            <Flame className="w-3 h-3 fill-current" />
                            <span>NEAREST ACTIVE DISASTER</span>
                          </span>
                          <span className="text-amber-300 font-bold">{nearestEmergency.dist}m away</span>
                        </div>
                        <h4 className="text-xs font-bold text-white">{nearestEmergency.title}</h4>
                        <p className="text-[11px] text-slate-300 leading-snug">
                          {nearestEmergency.description} &bull;{' '}
                          <span className="text-amber-300">{nearestEmergency.district}</span>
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

                    <div className="space-y-2 pt-1">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                        Crisis Registry ({emergencyEvents.length})
                      </span>
                      {eventsWithDistance.map((event) => (
                        <div
                          key={event.id}
                          className={`p-3 rounded-xl border ${
                            activeEmergencyId === event.id
                              ? 'bg-teal-950/60 border-teal-400'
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
                              {event.resolved ? 'RESOLVED' : 'ACTIVE'}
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
                            className={`w-full text-xs font-bold py-1.5 rounded-lg flex items-center justify-center space-x-1.5 ${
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
                                ? 'Route Locked'
                                : event.resolved
                                ? 'Resolved'
                                : 'Lock Waypoint'}
                            </span>
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 2. Aqualand News App */}
                {activeApp === 'news' && (
                  <div className="space-y-3 flex-1 overflow-y-auto pr-1">
                    <div className="flex items-center justify-between mb-1">
                      <div className="flex items-center space-x-1.5 text-rose-400 text-xs font-bold uppercase tracking-wider">
                        <Radio className="w-4 h-4" />
                        <span>Aqualand Live News</span>
                      </div>
                      <span className="text-[10px] text-slate-400">{articles.length} Reports</span>
                    </div>
                    {articles.map((art) => (
                      <div
                        key={art.id}
                        onClick={() => onMarkArticleRead(art.id)}
                        className={`p-3 rounded-xl border ${
                          art.urgent
                            ? 'bg-rose-950/70 border-rose-500/60 text-rose-100'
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

                {/* 3. Phone Calls & Contacts App (Contacts List + NPC ID Dialer + Call History + Phone-Only Dialogue) */}
                {activeApp === 'phone' && (
                  <div className="flex-1 flex flex-col min-h-0 space-y-2.5">
                    {activeCall ? (
                      <div className="flex-1 bg-slate-900/90 border border-emerald-500/50 rounded-2xl p-4 flex flex-col justify-between overflow-y-auto">
                        <div className="text-center space-y-1">
                          <span className="text-[10px] uppercase tracking-wider font-bold text-emerald-400">
                            {activeCall.status === 'answered'
                              ? 'Connected • Phone-Only Line'
                              : activeCall.status === 'asleep'
                              ? 'Voicemail • Resting'
                              : 'Network Notice'}
                          </span>
                          <h3 className="text-base font-bold text-white">{activeCall.contactName}</h3>
                          <p className="text-[11px] font-mono text-cyan-300">
                            {activeCall.dialedId
                              ? `ID: ${activeCall.dialedId} • ${activeCall.phoneNumber}`
                              : activeCall.phoneNumber}
                          </p>
                        </div>

                        <div className="bg-slate-950/85 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 leading-relaxed my-2.5">
                          <div className="text-[9px] font-bold uppercase tracking-wider text-teal-400 mb-1">
                            Off-Duty Phone Call Dialogue
                          </div>
                          &ldquo;{activeCall.lineText}&rdquo;
                        </div>

                        {activeCall.status === 'answered' &&
                          activeCall.npc?.phoneCallScript?.phoneOnlyLines &&
                          activeCall.npc.phoneCallScript.phoneOnlyLines.length > 0 && (
                            <button
                              onClick={() => {
                                soundManager.playClick();
                                const npcRef = activeCall.npc!;
                                const lines = npcRef.phoneCallScript?.phoneOnlyLines || [];
                                const nextIdx = ((activeCall.lineIndex ?? 0) + 1) % lines.length;
                                const nextLine = lines[nextIdx];
                                setActiveCall({
                                  ...activeCall,
                                  lineIndex: nextIdx,
                                  lineText: nextLine,
                                  replied: false,
                                });
                                voiceManager.speak({
                                  npcId: npcRef.id,
                                  npcName: npcRef.name,
                                  text: nextLine,
                                  profile: npcRef.voiceProfile,
                                  voiceFile:
                                    npcRef.voiceFiles?.lines?.[
                                      nextIdx % (npcRef.voiceFiles.lines?.length || 1)
                                    ] || npcRef.voiceFile,
                                });
                              }}
                              className="w-full mb-2 bg-cyan-950 hover:bg-cyan-900 border border-cyan-500/60 text-cyan-200 text-[11px] font-bold px-3 py-2 rounded-xl flex items-center justify-center space-x-1.5"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>
                                Next Phone-Only Line ({((activeCall.lineIndex ?? 0) % activeCall.npc.phoneCallScript.phoneOnlyLines.length) + 1}/
                                {activeCall.npc.phoneCallScript.phoneOnlyLines.length})
                              </span>
                            </button>
                          )}

                        {activeCall.status === 'answered' &&
                          activeCall.npc?.phoneCallScript &&
                          !activeCall.replied && (
                            <div className="space-y-1.5 mb-2.5">
                              <span className="text-[10px] text-slate-400 font-semibold uppercase">
                                Phone Chat Reply:
                              </span>
                              {activeCall.npc.phoneCallScript.replies.map((rep, idx) => (
                                <button
                                  key={idx}
                                  onClick={() => {
                                    soundManager.playClick();
                                    const npcRef = activeCall.npc!;
                                    setActiveCall({
                                      ...activeCall,
                                      lineText: rep.response,
                                      replied: true,
                                    });
                                    voiceManager.speak({
                                      npcId: npcRef.id,
                                      npcName: npcRef.name,
                                      text: rep.response,
                                      profile: npcRef.voiceProfile,
                                      voiceFile: npcRef.voiceFiles?.choiceReply || npcRef.voiceFile,
                                    });
                                    if (rep.rewardPoints) {
                                      onRecordCall(
                                        {
                                          id: `call_rep_${Date.now()}`,
                                          phoneNumber: activeCall.phoneNumber,
                                          contactName: npcRef.name,
                                          npcId: npcRef.id,
                                          status: 'answered',
                                          timestamp: Date.now(),
                                          summary: rep.label,
                                        },
                                        rep.rewardPoints,
                                      );
                                      showPhoneToast(`+${rep.rewardPoints} RP • Chatted with ${npcRef.name}`);
                                    }
                                  }}
                                  className="w-full text-left bg-slate-800 hover:bg-teal-900/60 border border-slate-700 hover:border-teal-400 text-teal-100 text-[11px] px-3 py-2 rounded-xl"
                                >
                                  &rsaquo; {rep.label}
                                </button>
                              ))}
                            </div>
                          )}

                        <button
                          onClick={() => {
                            voiceManager.stop();
                            setActiveCall(null);
                          }}
                          className="w-full bg-rose-600 hover:bg-rose-500 text-white font-bold py-2.5 rounded-xl flex items-center justify-center space-x-2 text-xs shrink-0"
                        >
                          <PhoneOff className="w-4 h-4" />
                          <span>End Call</span>
                        </button>
                      </div>
                    ) : (
                      <>
                        {/* Sub-tabs */}
                        <div className="grid grid-cols-3 gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 shrink-0">
                          {(['contacts', 'dial', 'recents'] as const).map((t) => (
                            <button
                              key={t}
                              onClick={() => {
                                soundManager.playClick();
                                setPhoneTab(t);
                              }}
                              className={`py-1.5 rounded-lg text-[11px] font-bold capitalize ${
                                phoneTab === t
                                  ? 'bg-emerald-600 text-white'
                                  : 'text-slate-400 hover:text-white'
                              }`}
                            >
                              {t === 'contacts'
                                ? `Contacts (${npcs.length})`
                                : t === 'recents'
                                ? `Recents (${callHistory.length})`
                                : 'Dial ID'}
                            </button>
                          ))}
                        </div>

                        {phoneTab === 'contacts' && (
                          <div className="flex-1 flex flex-col min-h-0 space-y-2">
                            <input
                              type="text"
                              value={dirFilter}
                              onChange={(e) => setDirFilter(e.target.value)}
                              placeholder="Search NPC ID (elder_adebayo), name, or 080-10xx..."
                              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                            />
                            <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                              {filteredNpcs.map((npc) => {
                                const avail = getNpcAvailability(npc, timeOfDay);
                                return (
                                  <button
                                    key={npc.id}
                                    onClick={() => handlePlaceCall(npc.id, npc)}
                                    className="w-full bg-slate-800/80 hover:bg-slate-700 p-2.5 rounded-xl border border-slate-700 text-left flex items-center justify-between gap-2"
                                  >
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-center space-x-1.5">
                                        <span className="text-xs font-bold text-white truncate">{npc.name}</span>
                                        <span
                                          className={`text-[9px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${
                                            avail.isAsleep
                                              ? 'bg-indigo-950 text-indigo-300'
                                              : 'bg-emerald-950 text-emerald-300'
                                          }`}
                                        >
                                          {avail.status}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                        <span className="text-[9px] font-mono bg-slate-950 text-amber-300 border border-amber-500/40 px-1.5 py-0.5 rounded">
                                          ID: {npc.id}
                                        </span>
                                        <span className="text-[10px] font-mono text-cyan-300 truncate">
                                          {npc.phoneNumber} &bull; {npc.title}
                                        </span>
                                      </div>
                                    </div>
                                    <div className="flex items-center space-x-1 bg-emerald-600/20 border border-emerald-500/40 px-2 py-1 rounded-lg shrink-0">
                                      <PhoneIcon className="w-3.5 h-3.5 text-emerald-400" />
                                      <span className="text-[10px] font-bold text-emerald-300">Dial</span>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}

                        {phoneTab === 'dial' && (
                          <div className="flex-1 flex flex-col justify-between min-h-0 space-y-2">
                            <div className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 space-y-1">
                              <div className="flex items-center space-x-1.5">
                                <Hash className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                                <input
                                  type="text"
                                  value={dialDigits}
                                  onChange={(e) => setDialDigits(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter' && dialDigits.trim()) {
                                      handlePlaceCall(dialDigits);
                                    }
                                  }}
                                  placeholder="Type NPC ID (elder_adebayo) or 080-1001"
                                  className="w-full bg-transparent text-xs font-mono font-bold text-white placeholder-slate-500 focus:outline-none"
                                />
                              </div>
                              <div className="text-[10px] text-slate-400">
                                Enter any NPC ID (e.g. <span className="text-amber-300 font-mono">student_kemi</span>) or number <span className="text-cyan-300 font-mono">080-1001..1018</span>
                              </div>
                            </div>

                            {/* Quick NPC ID Chips */}
                            <div className="flex gap-1.5 overflow-x-auto pb-0.5 shrink-0">
                              {['elder_adebayo', 'shopkeeper_ngozi', 'student_kemi', 'technician_chioma', 'ranger_binta'].map(
                                (sampleId) => (
                                  <button
                                    key={sampleId}
                                    onClick={() => {
                                      soundManager.playClick();
                                      setDialDigits(sampleId);
                                    }}
                                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10px] font-mono text-amber-300 whitespace-nowrap shrink-0"
                                  >
                                    {sampleId}
                                  </button>
                                ),
                              )}
                            </div>

                            <div className="grid grid-cols-3 gap-1.5">
                              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'].map(
                                (keyChar) => (
                                  <button
                                    key={keyChar}
                                    onClick={() => {
                                      soundManager.playDtmfTone(keyChar);
                                      setDialDigits((d) => (d.length < 28 ? d + keyChar : d));
                                    }}
                                    className="h-10 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-sm border border-slate-700"
                                  >
                                    {keyChar}
                                  </button>
                                ),
                              )}
                            </div>

                            <div className="flex gap-2">
                              <button
                                onClick={() => setDialDigits((d) => d.slice(0, -1))}
                                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300"
                                title="Backspace"
                              >
                                <Delete className="w-4 h-4" />
                              </button>
                              <button
                                onClick={() => handlePlaceCall(dialDigits || 'elder_adebayo')}
                                className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-2.5 rounded-xl flex items-center justify-center space-x-2 text-xs"
                              >
                                <PhoneIcon className="w-4 h-4" />
                                <span>Dial NPC ID / Number</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {phoneTab === 'recents' && (
                          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
                            {callHistory.length === 0 ? (
                              <p className="text-xs text-slate-400 text-center py-8">
                                No calls logged yet. Open Contacts or dial an NPC ID!
                              </p>
                            ) : (
                              callHistory.map((c) => (
                                <button
                                  key={c.id}
                                  onClick={() => {
                                    if (c.npcId) {
                                      const found = npcs.find((n) => n.id === c.npcId);
                                      handlePlaceCall(c.npcId, found);
                                    } else {
                                      handlePlaceCall(c.phoneNumber);
                                    }
                                  }}
                                  className="w-full text-left bg-slate-800/70 hover:bg-slate-700/80 border border-slate-700 p-2.5 rounded-xl flex items-center justify-between gap-2"
                                >
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-white truncate">{c.contactName}</div>
                                    <div className="text-[10px] font-mono text-cyan-300">
                                      {c.npcId ? `${c.npcId} • ${c.phoneNumber}` : c.phoneNumber}
                                    </div>
                                    <div className="text-[10px] text-slate-400 truncate">{c.summary}</div>
                                  </div>
                                  <span
                                    className={`text-[9px] px-1.5 py-0.5 rounded font-bold uppercase shrink-0 ${
                                      c.status === 'answered'
                                        ? 'bg-emerald-950 text-emerald-300'
                                        : c.status === 'asleep'
                                        ? 'bg-indigo-950 text-indigo-300'
                                        : 'bg-rose-950 text-rose-300'
                                    }`}
                                  >
                                    {c.status}
                                  </span>
                                </button>
                              ))
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {/* 3B. Emergen Disaster Activator (Tsunami, Fire, Acid Rain, Robberies) */}
                {activeApp === 'emergen' && (
                  <div className="space-y-3 flex-1 overflow-y-auto pr-1">
                    <div className="bg-orange-950/85 border border-orange-500/70 p-3 rounded-xl flex items-center space-x-2.5">
                      <ShieldAlert className="w-6 h-6 text-orange-400 shrink-0" />
                      <div>
                        <h4 className="text-xs font-black text-orange-100 uppercase tracking-wide">
                          Emergen Disaster Simulator
                        </h4>
                        <p className="text-[10px] text-orange-200 leading-snug">
                          Activate real-time 3D disasters &amp; robberies with visual destruction across Aqualand.
                        </p>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-400 block mb-1">
                        Target District
                      </label>
                      <select
                        value={emergenTarget}
                        onChange={(e) => setEmergenTarget(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 text-xs text-white p-2.5 rounded-xl"
                      >
                        <option value="Village Centre Square">Village Centre Square</option>
                        <option value="Oja Market Quarter">Oja Market Quarter</option>
                        <option value="Riverbank Crossing">Riverbank Crossing</option>
                        <option value="West Bank Orchard">West Bank Orchard</option>
                        <option value="Water Treatment Station">Water Treatment Station</option>
                        <option value="Savanna Wildlife Outpost">Savanna Wildlife Outpost</option>
                        <option value="River Delta Wetlands">River Delta Wetlands</option>
                        <option value="Windmill Valley Power Station">Windmill Valley Power Station</option>
                        <option value="Hilltop Reservoir">Hilltop Reservoir</option>
                        <option value="Fisherman's Haven Coast">Fisherman&apos;s Haven Coast</option>
                        <option value="Greenfields Belt">Greenfields Belt</option>
                        <option value="Highland Ridge">Highland Ridge</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => {
                          soundManager.playEmergencySiren();
                          const report = onTriggerEmergenDisaster?.('tsunami', emergenTarget);
                          if (report) setLastEmergenReport(report);
                          showPhoneToast(`TSUNAMI unleashed at ${emergenTarget}!`);
                        }}
                        className="p-3 rounded-xl bg-sky-950/90 hover:bg-sky-900 border border-sky-400/70 text-left space-y-1 transition-colors"
                      >
                        <div className="flex items-center space-x-1.5 text-sky-300 font-black text-xs">
                          <Waves className="w-4 h-4" />
                          <span>TSUNAMI</span>
                        </div>
                        <p className="text-[10px] text-sky-100/80 leading-snug">
                          13.5m ocean wall, flood surge &amp; waterlogged buildings
                        </p>
                      </button>

                      <button
                        onClick={() => {
                          soundManager.playEmergencySiren();
                          const report = onTriggerEmergenDisaster?.('fire', emergenTarget);
                          if (report) setLastEmergenReport(report);
                          showPhoneToast(`FIRESTORM ignited at ${emergenTarget}!`);
                        }}
                        className="p-3 rounded-xl bg-rose-950/90 hover:bg-rose-900 border border-rose-500/70 text-left space-y-1 transition-colors"
                      >
                        <div className="flex items-center space-x-1.5 text-rose-300 font-black text-xs">
                          <Flame className="w-4 h-4" />
                          <span>FIRE</span>
                        </div>
                        <p className="text-[10px] text-rose-100/80 leading-snug">
                          Roaring 3D flames, smoke plumes &amp; charred roofs
                        </p>
                      </button>

                      <button
                        onClick={() => {
                          soundManager.playEmergencySiren();
                          const report = onTriggerEmergenDisaster?.('acid_rain', emergenTarget);
                          if (report) setLastEmergenReport(report);
                          showPhoneToast(`ACID RAIN storm hitting ${emergenTarget}!`);
                        }}
                        className="p-3 rounded-xl bg-lime-950/90 hover:bg-lime-900 border border-lime-400/70 text-left space-y-1 transition-colors"
                      >
                        <div className="flex items-center space-x-1.5 text-lime-300 font-black text-xs">
                          <CloudRain className="w-4 h-4" />
                          <span>ACID RAIN</span>
                        </div>
                        <p className="text-[10px] text-lime-100/80 leading-snug">
                          Toxic green sky, glowing acid pools &amp; corrosion
                        </p>
                      </button>

                      <button
                        onClick={() => {
                          soundManager.playEmergencySiren();
                          const report = onTriggerEmergenDisaster?.('robbery', emergenTarget);
                          if (report) setLastEmergenReport(report);
                          showPhoneToast(`ROBBERY GANG spawned at ${emergenTarget}! Punch [Q] / Kick [K]!`);
                        }}
                        className="p-3 rounded-xl bg-amber-950/90 hover:bg-amber-900 border border-amber-400/70 text-left space-y-1 transition-colors"
                      >
                        <div className="flex items-center space-x-1.5 text-amber-300 font-black text-xs">
                          <Siren className="w-4 h-4" />
                          <span>ROBBERIES</span>
                        </div>
                        <p className="text-[10px] text-amber-100/80 leading-snug">
                          Armed robbers &amp; loot — punch [Q] or kick [K] to launch!
                        </p>
                      </button>
                    </div>

                    <div className="p-2.5 bg-slate-900/90 border border-slate-700 rounded-xl text-[10px] text-slate-300 leading-relaxed">
                      <span className="font-bold text-amber-300">Combat Tip:</span> Walk up to spawned robbers and press{' '}
                      <span className="font-mono text-white font-bold">Q</span> (Punch) or{' '}
                      <span className="font-mono text-white font-bold">K</span> /{' '}
                      <span className="font-mono text-white font-bold">C</span> (Kick) — every hit sends them flying dramatically through the air!
                    </div>

                    {lastEmergenReport && (
                      <div className="p-3 bg-slate-900 border border-orange-500/60 rounded-xl space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-black uppercase text-orange-300 text-[11px]">
                            {lastEmergenReport.type.replace('_', ' ')} &bull; {lastEmergenReport.districtLabel}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-200 leading-snug">
                          {lastEmergenReport.summary}
                        </p>
                        <div className="text-[10px] text-slate-400 space-y-0.5">
                          <div>
                            Visual Damage: {lastEmergenReport.damagedStructuresCount} /{' '}
                            {lastEmergenReport.totalStructuresInZone} structures
                          </div>
                          <div>Citizens Evacuated: {lastEmergenReport.evacuatedCount}</div>
                          {typeof lastEmergenReport.spawnedRobbersCount === 'number' &&
                            lastEmergenReport.spawnedRobbersCount > 0 && (
                              <div className="text-amber-300 font-bold">
                                Active Robbers in Zone: {lastEmergenReport.spawnedRobbersCount}
                              </div>
                            )}
                        </div>
                        <div className="flex gap-2">
                          {onNavigateToRebuild && (
                            <button
                              onClick={() => onNavigateToRebuild(lastEmergenReport.district)}
                              className="flex-1 bg-teal-600 hover:bg-teal-500 text-white font-bold py-1.5 rounded-lg flex items-center justify-center space-x-1 text-[11px]"
                            >
                              <Navigation className="w-3.5 h-3.5" />
                              <span>Go to Zone</span>
                            </button>
                          )}
                          {onClearEmergenEffects && (
                            <button
                              onClick={() => {
                                soundManager.playClick();
                                onClearEmergenEffects();
                                showPhoneToast('Cleared active Emergen storm & fire hazards.');
                              }}
                              className="px-3 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-1.5 rounded-lg text-[11px]"
                            >
                              Calm Hazards
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* 4. Catastrophic Strike Control (Non-Lethal Destruction & Recovery) */}
                {activeApp === 'nuclear' && (
                  <div className="space-y-3 flex-1 overflow-y-auto pr-1">
                    <div className="bg-red-950/80 border border-red-500/60 p-3 rounded-xl flex items-center space-x-2">
                      <AlertTriangle className="w-6 h-6 text-red-400 shrink-0" />
                      <div>
                        <h4 className="text-xs font-bold text-red-200">Catastrophic Strike Control</h4>
                        <p className="text-[10px] text-red-300">
                          Physical structural blast test with automated civil evacuation &amp; rebuild sites.
                        </p>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-bold text-slate-400 block mb-1">
                        Select Target District
                      </label>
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
                        <option value="Fisherman's Haven Coast">Fisherman&apos;s Haven Coast</option>
                        <option value="Greenfields Belt">Greenfields Belt</option>
                        <option value="Highland Ridge">Highland Ridge</option>
                      </select>
                    </div>

                    <div className="p-3 bg-black/60 border border-red-900 rounded-xl text-[11px] text-slate-300 space-y-1">
                      <p className="font-bold text-red-400 flex items-center space-x-1">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Structural Impact &amp; Civil Evacuation</span>
                      </p>
                      <p>
                        Triggers a massive shockwave crater and damages ~55% of buildings in {nuclearTarget}, safely evacuates residents to shelter, dispatches Emergency responders, and spawns Rebuild Sites.
                      </p>
                    </div>

                    <button
                      onClick={handleLaunchStrike}
                      className="w-full bg-red-600 hover:bg-red-500 text-white font-black py-3 rounded-xl shadow-lg transition-colors flex items-center justify-center space-x-2 text-xs uppercase tracking-wider"
                    >
                      <Flame className="w-4 h-4 fill-current" />
                      <span>DEPLOY CATASTROPHIC STRIKE</span>
                    </button>

                    {lastStrikeReport && (
                      <div className="p-3 bg-amber-950/80 border border-amber-500/60 rounded-xl space-y-2 text-xs text-amber-100">
                        <div className="font-bold text-amber-300">
                          Impact Report: {lastStrikeReport.districtLabel}
                        </div>
                        <div className="text-[11px] space-y-0.5 text-slate-200">
                          <div>
                            Damaged Structures: {lastStrikeReport.damagedStructuresCount} /{' '}
                            {lastStrikeReport.totalStructuresInZone}
                          </div>
                          <div>Citizens Evacuated Safely: {lastStrikeReport.evacuatedCount}</div>
                          <div>Responders Dispatched: {lastStrikeReport.respondersDispatched.length} units</div>
                        </div>
                        {onNavigateToRebuild && (
                          <button
                            onClick={() => onNavigateToRebuild(lastStrikeReport.district)}
                            className="w-full bg-teal-600 hover:bg-teal-500 text-white font-bold py-1.5 rounded-lg flex items-center justify-center space-x-1.5 text-xs"
                          >
                            <Hammer className="w-3.5 h-3.5" />
                            <span>Navigate to Rebuild Site</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* 5. Weather App */}
                {activeApp === 'weather' && (
                  <div className="space-y-3 flex-1 overflow-y-auto py-2">
                    <div className="bg-sky-950/50 border border-sky-500/40 rounded-2xl p-4 text-center">
                      <CloudSun className="w-12 h-12 text-sky-400 mx-auto mb-1" />
                      <h3 className="text-lg font-bold text-white uppercase">{weather.replace('_', ' ')}</h3>
                      <p className="text-3xl font-black text-white">
                        {weather.includes('rain') ? '24°C' : '29°C'}
                      </p>
                      <p className="text-[11px] text-slate-300 mt-1">
                        Aqualand Met Station &bull; Reservoir Stored: {waterSim.reservoirStoredLiters} L
                      </p>
                    </div>
                    <div className="space-y-1.5 text-xs">
                      <div className="text-[10px] font-bold uppercase text-slate-400">Forecast</div>
                      {[
                        { time: '+3 Hours', cond: 'Highland Breeze', temp: '27°C' },
                        { time: '+6 Hours', cond: 'River Mist Gathering', temp: '24°C' },
                        { time: 'Tonight', cond: 'Cool Rainfall Cistern Recharge', temp: '21°C' },
                      ].map((f, i) => (
                        <div
                          key={i}
                          className="flex justify-between items-center bg-slate-800/70 border border-slate-700 px-3 py-2 rounded-xl"
                        >
                          <span className="font-semibold text-teal-300">{f.time}</span>
                          <span className="text-slate-300">{f.cond}</span>
                          <span className="font-mono text-white font-bold">{f.temp}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* 6. Camera & Photo Gallery */}
                {activeApp === 'camera' && (
                  <div className="space-y-3 flex-1 flex flex-col min-h-0">
                    <div className="bg-slate-900 border border-teal-500/40 rounded-2xl p-3 text-center space-y-2 shrink-0">
                      <Camera className="w-8 h-8 text-teal-400 mx-auto" />
                      <div className="text-xs text-slate-300">
                        Viewfinder Locked: <strong className="text-white capitalize">{currentArea.replace('_', ' ')}</strong>
                      </div>
                      <button
                        onClick={() => {
                          soundManager.playSuccess();
                          onTakePhoto();
                          showPhoneToast('Snapshot saved to Aqualand Gallery!');
                        }}
                        className="w-full bg-teal-600 hover:bg-teal-500 text-white font-bold py-2 rounded-xl text-xs"
                      >
                        Capture Live 3D Photo
                      </button>
                    </div>

                    <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">
                        Saved Gallery ({photos.length})
                      </span>
                      {photos.length === 0 ? (
                        <p className="text-xs text-slate-500 text-center py-4">
                          No snapshots yet. Tap Capture Live 3D Photo above!
                        </p>
                      ) : (
                        photos.map((ph) => (
                          <div
                            key={ph.id}
                            className="bg-slate-800/80 border border-slate-700 rounded-xl p-2 space-y-1.5"
                          >
                            {ph.dataUrl && (
                              <img
                                src={ph.dataUrl}
                                alt={ph.title}
                                className="w-full h-24 object-cover rounded-lg border border-slate-700"
                              />
                            )}
                            <div className="flex justify-between text-[10px] text-slate-300">
                              <span className="font-bold text-white">{ph.districtLabel}</span>
                              <span>{new Date(ph.timestamp).toLocaleTimeString()}</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* 7. Messages App */}
                {activeApp === 'messages' && (
                  <div className="space-y-2 flex-1 overflow-y-auto text-xs pr-1">
                    {[
                      { sender: 'Elder Adebayo', msg: 'Tobi, check the Village Square tap when you have a moment.' },
                      { sender: 'Captain Tunde', msg: 'High-tide brine is affecting Fisherman’s Haven nets—visit the pier dock!' },
                      { sender: 'Dr. Zainab', msg: 'Greenfields greenhouses could use extra irrigation calibration.' },
                      { sender: 'Ranger Binta', msg: 'Lions are roaming near Savanna Outpost—watch the fireline!' },
                    ].map((m, idx) => {
                      const replied = repliedMsgs.includes(idx);
                      return (
                        <div key={idx} className="bg-slate-800/80 p-2.5 rounded-xl border border-slate-700 space-y-1.5">
                          <span className="font-bold text-teal-400 block">{m.sender}</span>
                          <p className="text-slate-200 text-[11px]">{m.msg}</p>
                          <button
                            onClick={() => {
                              soundManager.playClick();
                              setRepliedMsgs((p) => (p.includes(idx) ? p : [...p, idx]));
                              showPhoneToast(`Reply sent to ${m.sender}!`);
                            }}
                            className={`text-[10px] font-bold px-2.5 py-1 rounded-lg ${
                              replied
                                ? 'bg-emerald-950 text-emerald-300'
                                : 'bg-teal-700 hover:bg-teal-600 text-white'
                            }`}
                          >
                            {replied ? 'Replied: "On my way!"' : 'Send "On my way!"'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* 8. GPS & Maps App */}
                {activeApp === 'maps' && (
                  <div className="space-y-3 flex-1 text-center py-3">
                    <MapPin className="w-12 h-12 text-amber-400 mx-auto" />
                    <h4 className="text-sm font-bold text-white">GPS Navigation</h4>
                    <p className="text-xs text-slate-300">
                      Current District:{' '}
                      <span className="text-teal-300 font-bold capitalize">{currentArea.replace('_', ' ')}</span>
                    </p>
                    <p className="text-[11px] font-mono text-slate-400">
                      Coords: X={playerPos[0].toFixed(1)}, Z={playerPos[2].toFixed(1)} &bull;{' '}
                      {unlockedAreas.length}/13 Districts Unlocked
                    </p>
                    {damagedDistricts.length > 0 && (
                      <div className="bg-rose-950/70 border border-rose-500/50 rounded-xl p-2 text-[11px] text-rose-200">
                        {damagedDistricts.length} district(s) awaiting rebuild restoration.
                      </div>
                    )}
                    {onOpenMap && (
                      <button
                        onClick={onOpenMap}
                        className="w-full bg-teal-600 hover:bg-teal-500 text-white font-bold py-2.5 rounded-xl text-xs"
                      >
                        Open Full 13-District Regional Map
                      </button>
                    )}
                  </div>
                )}

                {/* 9. YouTube App */}
                {activeApp === 'youtube' && (
                  <div className="space-y-2.5 flex-1 overflow-y-auto pr-1">
                    <div className="bg-red-950/60 border border-red-500/50 rounded-xl p-3 space-y-1.5">
                      <div className="flex items-center space-x-2 text-red-400 text-xs font-bold">
                        <Play className="w-4 h-4 fill-current" />
                        <span>NOW PLAYING</span>
                      </div>
                      <h4 className="text-xs font-bold text-white">{TUBE_VIDEOS[selectedTubeIdx].title}</h4>
                      <p className="text-[11px] text-slate-300 leading-snug">
                        {TUBE_VIDEOS[selectedTubeIdx].summary}
                      </p>
                    </div>
                    {TUBE_VIDEOS.map((vid, idx) => (
                      <button
                        key={idx}
                        onClick={() => {
                          soundManager.playClick();
                          setSelectedTubeIdx(idx);
                        }}
                        className={`w-full text-left p-2.5 rounded-xl border ${
                          selectedTubeIdx === idx
                            ? 'bg-slate-800 border-red-400 text-white'
                            : 'bg-slate-900 border-slate-800 text-slate-300'
                        }`}
                      >
                        <div className="text-xs font-bold">{vid.title}</div>
                        <div className="text-[10px] text-slate-400">
                          {vid.channel} &bull; {vid.views}
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* 10. TikTok App */}
                {activeApp === 'tiktok' && (
                  <div className="space-y-2.5 flex-1 overflow-y-auto pr-1">
                    {TOK_CLIPS.map((clip, idx) => {
                      const liked = !!tokLikes[idx];
                      return (
                        <div
                          key={idx}
                          className="bg-slate-900 border border-slate-700 rounded-xl p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-cyan-300">{clip.creator}</span>
                            <Video className="w-4 h-4 text-slate-400" />
                          </div>
                          <p className="text-[11px] text-slate-200 leading-relaxed">{clip.caption}</p>
                          <button
                            onClick={() => {
                              soundManager.playClick();
                              setTokLikes((prev) => ({ ...prev, [idx]: !prev[idx] }));
                            }}
                            className={`flex items-center space-x-1.5 text-[11px] font-bold px-3 py-1 rounded-lg ${
                              liked
                                ? 'bg-rose-600 text-white'
                                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                            }`}
                          >
                            <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
                            <span>{(clip.likes + (liked ? 1 : 0)).toLocaleString()} Likes</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* 11. Browser App */}
                {activeApp === 'browser' && (
                  <div className="space-y-2.5 flex-1 overflow-y-auto text-xs text-slate-300 pr-1">
                    <div className="bg-slate-800 p-2 rounded-lg font-mono text-[10px] text-teal-300">
                      https://aqualand.wiki/{wikiTab}
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {(['history', 'manual', 'records'] as const).map((t) => (
                        <button
                          key={t}
                          onClick={() => setWikiTab(t)}
                          className={`py-1 rounded-lg text-[10px] font-bold capitalize ${
                            wikiTab === t ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'
                          }`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                    {wikiTab === 'history' && (
                      <p className="leading-relaxed text-[11px]">
                        Aqualand is a connected region of 13 communities founded around Grandfather Kunle&apos;s Omi-Ayo spring network—stretching from Windmill Valley and Highland Ridge down to Fisherman&apos;s Haven.
                      </p>
                    )}
                    {wikiTab === 'manual' && (
                      <p className="leading-relaxed text-[11px]">
                        Hydro Safety: Maintain 70–82 PSI mains pressure. Activate Time Stop [I] or Reverse Time [O] during hazards, and dispatch emergency cruisers via Emergency 911.
                      </p>
                    )}
                    {wikiTab === 'records' && (
                      <div className="space-y-1.5">
                        {Object.values(raceRecords).length === 0 ? (
                          <p className="text-[11px] text-slate-400">
                            No Speedster circuit times logged yet. Launch a 3D race from the Speed Dome app!
                          </p>
                        ) : (
                          Object.values(raceRecords).map((rec) => (
                            <div
                              key={rec!.trackId}
                              className="bg-slate-800 p-2 rounded-lg flex justify-between text-[11px]"
                            >
                              <span className="font-bold text-white capitalize">
                                {rec!.trackId.replace('_', ' ')}
                              </span>
                              <span className="font-mono text-amber-300">
                                {rec!.bestTimeSec.toFixed(2)}s (#{rec!.bestRank})
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* 12. Music Player App */}
                {activeApp === 'music' && (
                  <div className="space-y-3 flex-1 text-center py-4">
                    <Music className="w-14 h-14 text-purple-400 mx-auto" />
                    <h4 className="text-sm font-bold text-white">Aqualand Groove FM</h4>
                    <p className="text-xs text-slate-400">
                      {musicPlaying ? 'Now Playing: "Rhythm of the Rainmaker"' : 'Audio Paused'}
                    </p>
                    <div className="flex gap-2 justify-center pt-2">
                      <button
                        onClick={() => {
                          if (musicPlaying) {
                            soundManager.stopAmbienceMusic();
                            setMusicPlaying(false);
                          } else {
                            soundManager.startAmbienceMusic('explore');
                            setMusicPlaying(true);
                          }
                        }}
                        className="bg-purple-600 hover:bg-purple-500 text-white font-bold px-4 py-2 rounded-xl text-xs"
                      >
                        {musicPlaying ? 'Pause Music' : 'Play Music'}
                      </button>
                      <button
                        onClick={() => soundManager.playSuccess()}
                        className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold px-4 py-2 rounded-xl text-xs flex items-center space-x-1"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>Test Chime</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* 13. Hydraulics Calculator App */}
                {activeApp === 'calculator' && (
                  <div className="space-y-2.5 flex-1 text-xs">
                    <div className="bg-slate-800 p-3 rounded-xl space-y-1">
                      <div className="flex justify-between text-slate-400 text-[10px]">
                        <span>Live Network Flow</span>
                        <span>{calcFlow} L/min</span>
                      </div>
                      <div className="text-right font-mono text-xl font-bold text-amber-300">
                        {calcInput} PSI
                      </div>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {['60', '70', '75', '80', '90', '100'].map((val) => (
                        <button
                          key={val}
                          onClick={() => {
                            soundManager.playClick();
                            setCalcInput(val);
                          }}
                          className={`py-2 rounded-lg font-bold ${
                            calcInput === val
                              ? 'bg-orange-600 text-white'
                              : 'bg-slate-800 hover:bg-slate-700 text-white'
                          }`}
                        >
                          {val} PSI
                        </button>
                      ))}
                    </div>
                    <p className="text-[11px] text-teal-300 text-center font-medium">{calcHealth}</p>
                  </div>
                )}

                {/* 14. Play Store */}
                {activeApp === 'store' && (
                  <div className="space-y-2.5 flex-1 overflow-y-auto text-xs text-slate-300 pr-1">
                    <div className="text-center py-2">
                      <ShoppingBag className="w-10 h-10 text-emerald-400 mx-auto mb-1" />
                      <h4 className="text-sm font-bold text-white">Aqualand Play Store</h4>
                      <p className="text-[10px] text-slate-400">16 Native Apps Installed &bull; Audio Packs</p>
                    </div>
                    {(['classic', 'chime', 'turbo'] as const).map((ring) => (
                      <div
                        key={ring}
                        className="bg-slate-800/80 border border-slate-700 rounded-xl p-2.5 flex items-center justify-between"
                      >
                        <div>
                          <div className="font-bold text-white capitalize">{ring} Ringtone Pack</div>
                          <div className="text-[10px] text-slate-400">Free Aqualand OS Add-On</div>
                        </div>
                        <button
                          onClick={() => {
                            soundManager.playPhoneRing(ring);
                            onUpdatePhoneSettings({ ...phoneSettings, ringtone: ring });
                            showPhoneToast(`Ringtone switched to ${ring}!`);
                          }}
                          className={`px-3 py-1 rounded-lg text-[10px] font-bold ${
                            phoneSettings.ringtone === ring
                              ? 'bg-emerald-600 text-white'
                              : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                          }`}
                        >
                          {phoneSettings.ringtone === ring ? 'Active' : 'Apply'}
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {/* 15. Settings App (Speed Governor, PIN Lock & Alerts) */}
                {activeApp === 'settings' && (
                  <div className="space-y-3 flex-1 text-xs text-slate-300 py-1 overflow-y-auto pr-1">
                    {/* Speed Governor */}
                    <div className="bg-slate-800/80 border border-amber-500/50 rounded-2xl p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <Gauge className="w-4 h-4 text-amber-400" />
                          <span className="font-bold text-white">Speed Governor</span>
                        </div>
                        <span className="font-mono text-xs font-extrabold text-amber-300 bg-amber-950/90 px-2 py-0.5 rounded">
                          {speedLimitMph} MPH
                        </span>
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {[500, 1000, 2000, 2500].map((preset) => (
                          <button
                            key={preset}
                            onClick={() => {
                              soundManager.playClick();
                              onSetSpeedLimit?.(preset);
                            }}
                            className={`py-1 rounded-lg text-[10px] font-bold ${
                              speedLimitMph === preset
                                ? 'bg-amber-500 text-slate-950'
                                : 'bg-slate-700 text-slate-200'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                      <input
                        type="range"
                        min="200"
                        max="2500"
                        step="50"
                        value={speedLimitMph}
                        onChange={(e) => onSetSpeedLimit?.(Number(e.target.value))}
                        className="w-full accent-amber-400 cursor-pointer h-1.5 bg-slate-700 rounded-lg"
                      />
                    </div>

                    {/* PIN & Alert Toggles */}
                    <div className="bg-slate-800/80 border border-slate-700 rounded-2xl p-3 space-y-2">
                      <div className="font-bold text-white">Security &amp; Alerts</div>
                      <label className="flex items-center justify-between cursor-pointer">
                        <span>PIN Lock Screen ({phoneSettings.pinCode})</span>
                        <input
                          type="checkbox"
                          checked={phoneSettings.pinEnabled}
                          onChange={(e) =>
                            onUpdatePhoneSettings({ ...phoneSettings, pinEnabled: e.target.checked })
                          }
                          className="accent-teal-500"
                        />
                      </label>
                      <label className="flex items-center justify-between cursor-pointer">
                        <span>News Push Alerts</span>
                        <input
                          type="checkbox"
                          checked={phoneSettings.newsNotifications}
                          onChange={(e) =>
                            onUpdatePhoneSettings({
                              ...phoneSettings,
                              newsNotifications: e.target.checked,
                            })
                          }
                          className="accent-teal-500"
                        />
                      </label>
                      <label className="flex items-center justify-between cursor-pointer">
                        <span>Emergency 911 Sirens</span>
                        <input
                          type="checkbox"
                          checked={phoneSettings.emergencyAlerts}
                          onChange={(e) =>
                            onUpdatePhoneSettings({
                              ...phoneSettings,
                              emergencyAlerts: e.target.checked,
                            })
                          }
                          className="accent-teal-500"
                        />
                      </label>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Home App Grid (16 Named Apps) */
              <div className="flex-1 flex flex-col justify-between py-1">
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
                          <span className="absolute -top-1.5 -right-1.5 bg-red-500 text-white text-[9px] font-black px-1.5 py-0.2 rounded-full border border-slate-950 shadow-md">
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

                <div className="flex justify-center pt-2">
                  <div className="w-32 h-1 bg-slate-600 rounded-full" />
                </div>
              </div>
            )}
          </div>
        )}

        {/* Close Phone Button */}
        <div className="bg-slate-950 p-2.5 border-t border-slate-800 flex justify-center shrink-0">
          <button
            onClick={() => {
              soundManager.playClick();
              voiceManager.stop();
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
