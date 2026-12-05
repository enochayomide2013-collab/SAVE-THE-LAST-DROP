/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AreaId,
  BattleAbilityId,
  CallHistoryRecord,
  CatastrophicStrikeReport,
  ChallengeBestRecord,
  ChallengeId,
  ChapterId,
  DialogueChoice,
  EmergenDisasterReport,
  EmergenDisasterType,
  EmergencyDisasterEvent,
  GameMode,
  GameSaveData,
  GameSettings,
  GameState,
  InteractiveObject,
  InventoryItem,
  MedalRank,
  NewsArticle,
  NPCData,
  NPCLoreTopic,
  PhonePhoto,
  PhoneSettings,
  RaceBestRecord,
  RaceCameraView,
  RaceHudState,
  RaceMode,
  RaceTrackId,
  SpeedsterId,
  StoryDiscovery,
  TimeAbilityState,
  WeatherType,
  WorldEvent,
} from './types';
import {
  DEFAULT_SETTINGS,
  INITIAL_ACHIEVEMENTS,
  INITIAL_INVENTORY,
  INITIAL_MISSIONS,
  NPCS,
} from './game/gameData';
import { AREA_METADATA } from './game/worldCatalog';
import { LiveWorldEventManager } from './game/eventManager';
import {
  ChallengeDef,
  computeChapterForMission,
  evaluateEnding,
  loadChallengeRecords,
  saveChallengeResult,
} from './game/storyManager';
import { GameEngine, InteractTarget } from './game/gameEngine';
import { soundManager } from './audio/soundManager';
import { voiceManager } from './audio/voiceManager';

import { MainMenu } from './components/MainMenu';
import { HUD } from './components/HUD';
import { RaceHUD } from './components/RaceHUD';
import { InventoryModal } from './components/InventoryModal';
import { JournalModal } from './components/JournalModal';
import { MapModal } from './components/MapModal';
import { PuzzleModal } from './components/PuzzleModal';
import { DialogueBox } from './components/DialogueBox';
import { SettingsModal } from './components/SettingsModal';
import { SaveLoadModal } from './components/SaveLoadModal';
import { AchievementsModal } from './components/AchievementsModal';
import { CinematicOverlay } from './components/CinematicOverlay';
import { RacingArenaModal } from './components/RacingArenaModal';
import { SmartphoneModal } from './components/SmartphoneModal';
import { CreditsModal } from './components/CreditsModal';
import { CreatorModal } from './components/CreatorModal';
import { EndingScreen } from './components/EndingScreen';
import { ChallengeModeModal } from './components/ChallengeModeModal';
import { DownloadGameModal, OfflineIndicator } from './components/DownloadGameModal';
import { useGameInstallAndUpdates } from './hooks/useGameInstallAndUpdates';
import {
  Play,
  Home,
  Save,
  FolderOpen,
  Settings as SettingsIcon,
  Award,
  Droplet,
  Download,
  User,
} from 'lucide-react';

const SAVE_VERSION = 3;
const STORY_SAVE_KEY = 'SAVE_THE_LAST_DROP_STORY_V3';
const LEGACY_AUTOSAVE_KEY = 'SAVE_THE_LAST_DROP_AUTOSAVE_V2';
const SLOT_KEYS = [
  'SAVE_THE_LAST_DROP_SLOT_0',
  'SAVE_THE_LAST_DROP_SLOT_1',
  'SAVE_THE_LAST_DROP_SLOT_2',
];
const WEATHER_CYCLE: WeatherType[] = [
  'clear',
  'morning_mist',
  'cloudy',
  'light_rain',
  'heavy_rain',
];

const ALL_AREAS: AreaId[] = [
  'village_centre',
  'market_quarter',
  'riverbank',
  'west_orchard',
  'water_station',
  'forest_trail',
  'hilltop_reservoir',
  'savanna_outpost',
  'river_delta',
  'windmill_valley',
  'fishermans_haven',
  'greenfields',
  'highland_ridge',
];

const DEFAULT_PHONE_SETTINGS: PhoneSettings = {
  pinEnabled: false,
  pinCode: '1234',
  ringtone: 'classic',
  newsNotifications: true,
  emergencyAlerts: true,
  weatherAlerts: true,
};

const INITIAL_TIME_ABILITIES: TimeAbilityState = {
  timeStopActive: false,
  timeStopRemainingSec: 0,
  timeStopCooldownSec: 0,
  reverseTimeActive: false,
  reverseTimeCooldownSec: 0,
  snapshotSecondsAvailable: 0,
};

const INITIAL_RACE_STATE: RaceHudState = {
  active: false,
  phase: 'idle',
  cameraView: 'player',
  countdownValue: 0,
  trackId: 'speed_dome',
  trackName: 'Aqualand Sonic Speed Dome',
  mode: 'championship',
  elapsedTimeSec: 0,
  currentLap: 1,
  totalLaps: 3,
  playerRank: 1,
  totalRacers: 1,
  playerSpeedMph: 0,
  stepUpCooldownSec: 0,
  stepUpRemainingSec: 0,
  stepUpActive: false,
  flightLockedHoursRemaining: 0,
  abilityCooldowns: {
    turbo_burst: 0,
    energy_shield: 0,
    time_stop: 0,
    reverse_time: 0,
    phase_dash: 0,
    energy_pulse: 0,
    rival_draft: 0,
  },
  participants: [],
};

function computeUnlockedAreas(missionId: number, storyCompleted: boolean): AreaId[] {
  if (storyCompleted) return [...ALL_AREAS];
  const unlocked: AreaId[] = ['village_centre', 'market_quarter', 'fishermans_haven', 'greenfields', 'highland_ridge'];
  if (missionId >= 2) {
    unlocked.push('riverbank', 'west_orchard');
  }
  if (missionId >= 3) {
    unlocked.push('water_station', 'forest_trail', 'savanna_outpost');
  }
  if (missionId >= 5) {
    unlocked.push('river_delta', 'windmill_valley');
  }
  if (missionId >= 6) unlocked.push('hilltop_reservoir');
  return unlocked;
}

const INITIAL_NEWS_ARTICLES: NewsArticle[] = [
  {
    id: 'news_init_1',
    time: '10 mins ago',
    timestamp: Date.now() - 600000,
    category: 'BREAKING CRIME',
    title: 'ARMED HEIST ALERT: Syndicate Robbers Spotted Near Market Vaults',
    content:
      'Village constables report armed activity around Oja Market and Central Bank vaults. Citizens advised to remain vigilant or alert Supersonic responders via Emergency 911.',
    urgent: true,
    read: false,
  },
  {
    id: 'news_init_2',
    time: '25 mins ago',
    timestamp: Date.now() - 1500000,
    category: 'EMERGENCY',
    title: 'WILDFIRE WATCH: Dry Winds Stoke Brush Fire in Savanna Outpost',
    content:
      'Acacia ridge fire danger elevated to Red Alert. Emergency sprinklers need immediate pressure calibration to prevent spread into wildlife habitats.',
    urgent: true,
    read: false,
  },
  {
    id: 'news_init_3',
    time: '1 hour ago',
    timestamp: Date.now() - 3600000,
    category: 'VILLAGE INFRASTRUCTURE',
    title: 'Aqualand Water Crisis: Restoration Efforts Underway',
    content:
      'Chief Elder Adebayo urges all villagers to support infrastructure engineers repairing cracked mains, filtration tanks, and hilltop reservoirs.',
    urgent: false,
    read: true,
  },
  {
    id: 'news_init_4',
    time: '3 hours ago',
    timestamp: Date.now() - 10800000,
    category: 'SPEED DOME',
    title: 'Mach 3 Challenge: Speed Dome AI Racers Issue Supersonic Gauntlet',
    content:
      'Legendary speedsters Sonic, Flash, and Reverse Flash have set new arena records reaching 3,000 MPH. Daring racers can challenge them via the Speed Dome App.',
    urgent: false,
    read: true,
  },
];

function createFreshSave(settings: GameSettings, gameMode: GameMode = 'story'): GameSaveData {
  return {
    version: SAVE_VERSION,
    gameMode,
    currentChapter: 1,
    currentMissionId: 1,
    restorationPoints: 0,
    waterSim: {
      communitySupplyPct: 24,
      waterQualityPct: 35,
      reservoirCapacityLiters: 10000,
      reservoirStoredLiters: 2400,
      leakLossPerMin: 185,
      flowRestoredPerMin: 30,
      samplesCollected: 0,
      samplesTestedClean: 0,
    },
    pipesRepairedCount: 0,
    puzzlesSolvedCount: 0,
    collectiblesFoundCount: 0,
    playerPos: [0, 0, 5],
    timeOfDay: 9.5,
    weather: 'clear',
    inventory: INITIAL_INVENTORY.map((i) => ({ ...i })),
    missions: INITIAL_MISSIONS.map((m) => ({
      ...m,
      objectives: m.objectives.map((o) => ({ ...o })),
      optionalObjectives: m.optionalObjectives?.map((o) => ({ ...o })),
    })),
    unlockedAreas: ['village_centre'],
    repairedObjectIds: [],
    collectedIds: [],
    talkedNpcIds: [],
    greetedNpcIds: [],
    playerChoices: [],
    discoveries: [],
    achievements: INITIAL_ACHIEVEMENTS.map((a) => ({ ...a })),
    settings,
    storyCompleted: false,
    timestamp: Date.now(),
    callHistory: [],
    phoneSettings: { ...DEFAULT_PHONE_SETTINGS },
    flightLockedUntilHour: 0,
    raceRecords: {},
  };
}

function validateSaveData(raw: unknown): GameSaveData | null {
  if (!raw || typeof raw !== 'object') return null;
  const d = raw as Partial<GameSaveData>;
  if (
    (d.version !== SAVE_VERSION && d.version !== 2) ||
    typeof d.currentMissionId !== 'number' ||
    !Array.isArray(d.missions) ||
    !Array.isArray(d.inventory) ||
    !d.waterSim
  ) {
    return null;
  }

  const base = createFreshSave(DEFAULT_SETTINGS, d.gameMode || 'story');
  const mergedMissions = base.missions.map((template) => {
    const saved = d.missions?.find((sm) => sm.id === template.id);
    if (!saved) return template;
    return {
      ...template,
      ...saved,
      chapter: saved.chapter || template.chapter,
      objectives: template.objectives.map((to) => {
        const so = saved.objectives?.find((o) => o.id === to.id);
        return so ? { ...to, completed: !!so.completed } : to;
      }),
      optionalObjectives: template.optionalObjectives?.map((to) => {
        const so = saved.optionalObjectives?.find((o) => o.id === to.id);
        return so ? { ...to, completed: !!so.completed } : to;
      }),
    };
  });

  const derivedChapter = d.currentChapter || computeChapterForMission(d.currentMissionId);
  const derivedUnlocked =
    Array.isArray(d.unlockedAreas) && d.unlockedAreas.length > 0
      ? d.unlockedAreas
      : computeUnlockedAreas(d.currentMissionId, !!d.storyCompleted);

  const mergedAchievements = base.achievements.map((template) => {
    const saved = Array.isArray(d.achievements)
      ? d.achievements.find((sa) => sa.id === template.id)
      : undefined;
    return saved ? { ...template, unlocked: !!saved.unlocked } : template;
  });

  return {
    ...base,
    ...d,
    version: SAVE_VERSION,
    gameMode: d.gameMode || 'story',
    currentChapter: derivedChapter,
    unlockedAreas: Array.from(
      new Set([
        'village_centre',
        'market_quarter',
        'fishermans_haven',
        'greenfields',
        'highland_ridge',
        ...derivedUnlocked,
      ]),
    ),
    missions: mergedMissions,
    achievements: mergedAchievements,
    greetedNpcIds: Array.isArray(d.greetedNpcIds) ? d.greetedNpcIds : [],
    callHistory: Array.isArray(d.callHistory) ? d.callHistory : [],
    phoneSettings: { ...DEFAULT_PHONE_SETTINGS, ...(d.phoneSettings || {}) },
    flightLockedUntilHour: typeof d.flightLockedUntilHour === 'number' ? d.flightLockedUntilHour : 0,
    raceRecords: d.raceRecords && typeof d.raceRecords === 'object' ? d.raceRecords : {},
    playerChoices: Array.isArray(d.playerChoices) ? d.playerChoices : [],
    discoveries: Array.isArray(d.discoveries) ? d.discoveries : [],
    settings: {
      ...DEFAULT_SETTINGS,
      ...(d.settings || {}),
      keyBindings: {
        ...DEFAULT_SETTINGS.keyBindings,
        ...((d.settings && d.settings.keyBindings) || {}),
      },
    },
  };
}

function readSlot(key: string): GameSaveData | null {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return validateSaveData(JSON.parse(raw));
  } catch {
    return null;
  }
}

function readStorySave(): GameSaveData | null {
  return readSlot(STORY_SAVE_KEY) || readSlot(LEGACY_AUTOSAVE_KEY);
}

export default function App() {
  const containerRef = useRef<HTMLDivElement>(null);
  const engineRef = useRef<GameEngine | null>(null);

  const [gameState, setGameState] = useState<GameState>('menu');
  const [sessionActive, setSessionActive] = useState<boolean>(false);
  const [returnStateAfterSubmenu, setReturnStateAfterSubmenu] = useState<GameState>('menu');
  const [showDownloadModal, setShowDownloadModal] = useState<boolean>(false);
  const pwa = useGameInstallAndUpdates();
  const [saveLoadMode, setSaveLoadMode] = useState<'save' | 'load'>('load');
  const [slots, setSlots] = useState<(GameSaveData | null)[]>(() =>
    SLOT_KEYS.map((k) => readSlot(k)),
  );
  const [storySaveSnapshot, setStorySaveSnapshot] = useState<GameSaveData | null>(() =>
    readStorySave(),
  );

  const [saveData, setSaveData] = useState<GameSaveData>(() => createFreshSave(DEFAULT_SETTINGS));
  const saveDataRef = useRef(saveData);
  saveDataRef.current = saveData;

  const [activeChapterCinematic, setActiveChapterCinematic] = useState<ChapterId>(1);
  const queuedChapterRef = useRef<ChapterId | null>(null);

  const [currentArea, setCurrentArea] = useState<AreaId>('village_centre');
  const [stamina, setStamina] = useState(100);
  const [isRunning, setIsRunning] = useState(false);
  const [runToggled, setRunToggled] = useState(false);
  const [exhausted, setExhausted] = useState(false);
  const [turboActive, setTurboActive] = useState(false);
  const [flightActive, setFlightActive] = useState(false);
  const [speedMph, setSpeedMph] = useState(0);
  const [speedLimitMph, setSpeedLimitMph] = useState<number>(saveData.settings.maxSpeedLimitMph ?? 2000);
  const [missionTrailEnabled, setMissionTrailEnabled] = useState(true);
  const [missionTargetLabel, setMissionTargetLabel] = useState<string | null>(null);
  const [missionTargetDist, setMissionTargetDist] = useState(0);
  const [flashlightOn, setFlashlightOn] = useState(false);
  const [interactionPrompt, setInteractionPrompt] = useState<string | null>(null);
  const [currentTarget, setCurrentTarget] = useState<InteractTarget | null>(null);
  const [activePuzzleObj, setActivePuzzleObj] = useState<InteractiveObject | null>(null);
  const [activeNPC, setActiveNPC] = useState<NPCData | null>(null);
  const [flightLockedHours, setFlightLockedHours] = useState<number>(0);
  const [timeAbilities, setTimeAbilities] = useState<TimeAbilityState>(INITIAL_TIME_ABILITIES);
  const [raceState, setRaceState] = useState<RaceHudState>(INITIAL_RACE_STATE);
  const [activeInteriorName, setActiveInteriorName] = useState<string | null>(null);
  const [lastRaceConfig, setLastRaceConfig] = useState<{
    trackId: RaceTrackId;
    mode: RaceMode;
    rivalIds: SpeedsterId[];
    cameraView: RaceCameraView;
  }>({
    trackId: 'speed_dome',
    mode: 'championship',
    rivalIds: ['sonic', 'flash', 'reverse_flash'],
    cameraView: 'player',
  });
  const [notification, setNotification] = useState<string | null>(null);
  const notifTimerRef = useRef<number>(0);

  // Smartphone News, Live World Events, Gallery & 911 Emergency State
  const eventManagerRef = useRef(new LiveWorldEventManager());
  const [liveWorldEvents, setLiveWorldEvents] = useState<WorldEvent[]>([]);
  const [dynamicEmergencies, setDynamicEmergencies] = useState<EmergencyDisasterEvent[]>([]);
  const [damagedDistricts, setDamagedDistricts] = useState<AreaId[]>([]);
  const [phonePhotos, setPhonePhotos] = useState<PhonePhoto[]>([]);
  const [newsArticles, setNewsArticles] = useState<NewsArticle[]>(INITIAL_NEWS_ARTICLES);
  const [emergencyWaypoint, setEmergencyWaypoint] = useState<{
    pos: [number, number, number];
    label: string;
    eventId: string;
  } | null>(null);

  // Challenge Mode state
  const [challengeRecords, setChallengeRecords] = useState<
    Record<ChallengeId, ChallengeBestRecord>
  >(() => loadChallengeRecords());
  const [activeChallenge, setActiveChallenge] = useState<ChallengeDef | null>(null);
  const [challengeElapsedSec, setChallengeElapsedSec] = useState<number>(0);
  const [lastChallengeResult, setLastChallengeResult] = useState<{
    challenge: ChallengeDef;
    elapsedSec: number;
    medal: MedalRank;
    score: number;
  } | null>(null);

  const showNotice = useCallback((msg: string) => {
    setNotification(msg);
    clearTimeout(notifTimerRef.current);
    notifTimerRef.current = window.setTimeout(() => {
      setNotification(null);
    }, 4500);
  }, []);

  const pushNewsArticle = useCallback(
    (article: Omit<NewsArticle, 'id' | 'timestamp'>) => {
      const newArt: NewsArticle = {
        ...article,
        id: `news_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        timestamp: Date.now(),
        read: false,
      };
      setNewsArticles((prev) => [newArt, ...prev].slice(0, 40));
      if (saveDataRef.current.phoneSettings?.newsNotifications !== false) {
        showNotice(`BREAKING NEWS: ${newArt.title}`);
        soundManager.playScanPulse();
      }
    },
    [showNotice],
  );

  const pushNewsArticleRef = useRef(pushNewsArticle);
  pushNewsArticleRef.current = pushNewsArticle;

  const baseEmergencyEvents: EmergencyDisasterEvent[] = [
    {
      id: 'disaster_robbery',
      title: 'Armed Bank Robbery at Oja Commercial Vault',
      district: 'Market Quarter',
      type: 'robbery',
      pos: [28, 0, 12],
      description:
        'Syndicate robbers attempting heist on village reserves! Intercept and launch them using supersonic combat.',
      resolved:
        Boolean(saveData.missions.find((m) => m.id === 112)?.completed) ||
        saveData.achievements.some((a) => a.id === 'bank_protector' && a.unlocked),
    },
    {
      id: 'disaster_fire',
      title: 'Wildfire Threatening Savanna Wildlife Sanctuary',
      district: 'Savanna Outpost',
      type: 'fire',
      pos: [76, 0, 14],
      description:
        'Blaze spreading along the acacia ridge. Activate high-pressure fireline sprinklers to protect lions and antelopes.',
      resolved: saveData.repairedObjectIds.includes('bushfire_barrier'),
    },
    {
      id: 'disaster_sluice',
      title: 'Delta Tidal Sluice Gate Jam',
      district: 'River Delta',
      type: 'sluice',
      pos: [-42, 0, 92],
      description:
        'Tidal locks blocked by river silt and debris. Clear hydraulic sluice to prevent saltwater backflow and fish kill.',
      resolved: saveData.repairedObjectIds.includes('delta_lock'),
    },
    {
      id: 'disaster_turbine',
      title: 'High-Altitude Wind Turbine Over-Torque',
      district: 'Windmill Valley',
      type: 'turbine',
      pos: [-68, 0, -62],
      description:
        'Gale-force mountain gusts threatening turbine generator. Calibrate pressure pump and pitch angles.',
      resolved: saveData.repairedObjectIds.includes('windmill_generator'),
    },
    {
      id: 'disaster_pipe',
      title: 'Main Riverbank Feeder Pipe Rupture',
      district: 'Riverbank',
      type: 'pipe',
      pos: [-22, 0, 8],
      description:
        'High-volume main pipe fractured beneath the riverbank walkway, gushing 95 L/min of vital village water.',
      resolved: saveData.repairedObjectIds.includes('pipe_river'),
    },
  ];

  const emergencyDisasterEvents: EmergencyDisasterEvent[] = [
    ...dynamicEmergencies,
    ...baseEmergencyEvents,
  ];

  // Auto-clear active emergency waypoint if resolved
  useEffect(() => {
    if (!emergencyWaypoint) return;
    const evt = emergencyDisasterEvents.find((e) => e.id === emergencyWaypoint.eventId);
    if (evt?.resolved) {
      setEmergencyWaypoint(null);
      showNotice(`${evt.title} has been resolved! Route cleared.`);
    }
  }, [emergencyWaypoint, emergencyDisasterEvents, showNotice]);

  // Coordinated Live World Event Dispatcher (News + Emergency 911 + Map)
  useEffect(() => {
    if (!sessionActive || gameState !== 'playing') return;
    const id = window.setInterval(() => {
      const spawned = eventManagerRef.current.advanceTick(1, () => {
        const h = Math.floor(saveDataRef.current.timeOfDay);
        const m = Math.floor((saveDataRef.current.timeOfDay - h) * 60);
        return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
      });
      setLiveWorldEvents([...eventManagerRef.current.getEvents()]);
      if (spawned) {
        setNewsArticles((prev) => [spawned.news, ...prev].slice(0, 40));
        setDynamicEmergencies((prev) => [spawned.emergency, ...prev].slice(0, 8));
        if (
          (spawned.event.severity === 'high' || spawned.event.severity === 'critical') &&
          saveDataRef.current.phoneSettings?.emergencyAlerts !== false
        ) {
          soundManager.playEmergencySiren();
        }
        if (saveDataRef.current.phoneSettings?.newsNotifications !== false) {
          showNotice(`LIVE DISPATCH: ${spawned.event.title} (${spawned.event.districtLabel})`);
        }
      }
    }, 1000);
    return () => clearInterval(id);
  }, [sessionActive, gameState, showNotice]);

  const persistStorySave = useCallback((nextData: GameSaveData) => {
    if (nextData.gameMode !== 'story') return;
    try {
      localStorage.setItem(STORY_SAVE_KEY, JSON.stringify(nextData));
      setStorySaveSnapshot(nextData);
    } catch {
      // ignore storage quota errors
    }
  }, []);

  const updateGameData = useCallback(
    (updater: (prev: GameSaveData) => GameSaveData) => {
      setSaveData((prev) => {
        const next = { ...updater(prev), timestamp: Date.now() };
        persistStorySave(next);
        return next;
      });
    },
    [persistStorySave],
  );

  const handleSetSpeedLimit = useCallback(
    (limit: number) => {
      const clamped = Math.max(200, Math.min(2500, Math.round(limit)));
      setSpeedLimitMph(clamped);
      engineRef.current?.setSpeedLimit(clamped);
      updateGameData((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          maxSpeedLimitMph: clamped,
        },
      }));
      showNotice(`⚡ Flash Turbo Speed Governor set to ${clamped} MPH!`);
    },
    [updateGameData, showNotice],
  );

  // Sync world visual state into 3D engine
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setWorldState(
        saveData.repairedObjectIds,
        saveData.collectedIds,
        saveData.waterSim.waterQualityPct,
        saveData.timeOfDay,
        saveData.weather,
      );
      engineRef.current.applyGraphicsSettings(saveData.settings);
    }
  }, [
    saveData.repairedObjectIds,
    saveData.collectedIds,
    saveData.waterSim.waterQualityPct,
    saveData.weather,
    saveData.settings,
  ]);

  // Sync active mission waypoint or emergency disaster route to 3D guiding mission trail
  useEffect(() => {
    if (!engineRef.current || !sessionActive) return;

    if (emergencyWaypoint) {
      engineRef.current.setMissionWaypoint(emergencyWaypoint.pos, emergencyWaypoint.label);
      return;
    }

    if (saveData.gameMode !== 'story' || saveData.storyCompleted) {
      engineRef.current.setMissionWaypoint(null, null);
      return;
    }

    const OBJECTIVE_WAYPOINTS: Record<
      string,
      { pos: [number, number, number]; label: string }
    > = {
      m1_1: { pos: [0, 0, -4.5], label: 'Village Centre Square' },
      m1_2: { pos: [-3.5, 0, -7], label: 'Elder Adebayo' },
      m1_3: { pos: [0, 0, -4.5], label: 'Public Water Tap' },
      m2_1: { pos: [-20, 0, 4], label: 'Riverbank' },
      m2_2: { pos: [-19, 0, 4], label: 'Farmer Musa' },
      m2_3: { pos: [-22, 0, 8], label: 'Burst Riverbank Pipe' },
      m3_1: { pos: [16, 0, -15], label: 'Water Treatment Station' },
      m3_2: { pos: [15.5, 0, -18], label: 'Technician Chioma' },
      m3_3: { pos: [20, 0, -20], label: 'Main Distribution Pump' },
      m4_1: { pos: [-25.5, 0, -2], label: 'River Sample Point' },
      m4_2: { pos: [24, 0, -26], label: 'Open Inventory (Tab) -> Water Test Kit' },
      m4_3: { pos: [24, 0, -26], label: 'Multi-Stage Filtration Tank' },
      m5_1: { pos: [0, 0, 22], label: 'Forest Trail' },
      m5_2: { pos: [4, 0, 31], label: 'Forest Notebook Cache' },
      m5_3: { pos: [-5, 0, 38], label: 'Underground Valve Junction' },
      m6_1: { pos: [0, 0, -56], label: 'Hilltop Reservoir' },
      m6_2: { pos: [0, 0, -64], label: 'Hilltop Reservoir Control' },
      m7_1: { pos: [0, 0, -4.5], label: 'Village Centre Square' },
      m7_2: { pos: [0, 0, -4.5], label: 'Restored Public Water Tap' },
    };

    const activeMission = saveData.missions.find((m) => m.id === saveData.currentMissionId);
    const nextObj = activeMission?.objectives.find((o) => !o.completed);
    const wp = nextObj ? OBJECTIVE_WAYPOINTS[nextObj.id] : undefined;
    if (wp) {
      engineRef.current.setMissionWaypoint(wp.pos, wp.label);
    } else {
      engineRef.current.setMissionWaypoint(null, null);
    }
  }, [
    sessionActive,
    emergencyWaypoint,
    saveData.gameMode,
    saveData.storyCompleted,
    saveData.currentMissionId,
    saveData.missions,
  ]);

  // Pause/unpause 3D engine based on active UI overlay (keep active during playing & physical 3D racing)
  useEffect(() => {
    if (engineRef.current) {
      engineRef.current.setPaused(gameState !== 'playing' && gameState !== 'racing');
    }
  }, [gameState]);

  // Trigger queued Chapter transition cinematic smoothly when returning to playing
  useEffect(() => {
    if (gameState === 'playing' && queuedChapterRef.current) {
      const nextCh = queuedChapterRef.current;
      queuedChapterRef.current = null;
      setActiveChapterCinematic(nextCh);
      setGameState('cinematic_chapter');
    }
  }, [gameState]);

  // Challenge Mode live stopwatch
  useEffect(() => {
    if (gameState !== 'challenge_play' || !activeChallenge) return;
    const startMs = Date.now();
    setChallengeElapsedSec(0);
    const id = window.setInterval(() => {
      setChallengeElapsedSec((Date.now() - startMs) / 1000);
    }, 100);
    return () => clearInterval(id);
  }, [gameState, activeChallenge]);

  const recordDiscovery = useCallback(
    (discovery: Omit<StoryDiscovery, 'chapter'>, chapterOverride?: ChapterId) => {
      updateGameData((prev) => {
        if (prev.discoveries.some((d) => d.id === discovery.id)) return prev;
        return {
          ...prev,
          discoveries: [
            ...prev.discoveries,
            { ...discovery, chapter: chapterOverride || prev.currentChapter },
          ],
        };
      });
    },
    [updateGameData],
  );

  const completeObjectives = useCallback(
    (objectiveIds: string[], extra?: (prev: GameSaveData) => Partial<GameSaveData>) => {
      updateGameData((prev) => {
        let addedPoints = 0;
        const missions = prev.missions.map((m) => {
          const updatedObjectives = m.objectives.map((o) =>
            objectiveIds.includes(o.id) ? { ...o, completed: true } : o,
          );
          const updatedOptional = m.optionalObjectives?.map((o) => {
            if (objectiveIds.includes(o.id) && !o.completed) {
              addedPoints += 45;
              return { ...o, completed: true };
            }
            return o;
          });
          const nowCompleted = updatedObjectives.every((o) => o.completed);
          if (nowCompleted && !m.completed) {
            addedPoints += m.rewardPoints;
          }
          return {
            ...m,
            objectives: updatedObjectives,
            optionalObjectives: updatedOptional,
            completed: m.completed || nowCompleted,
          };
        });

        let nextMissionId = prev.currentMissionId;
        while (nextMissionId < 7) {
          const cur = missions.find((m) => m.id === nextMissionId);
          if (cur && cur.completed) {
            nextMissionId += 1;
          } else {
            break;
          }
        }

        const nextChapter = computeChapterForMission(nextMissionId);
        if (prev.gameMode === 'story' && nextChapter > prev.currentChapter) {
          queuedChapterRef.current = nextChapter;
        }

        const extraPatch = extra ? extra(prev) : {};
        const isCompleted = extraPatch.storyCompleted ?? prev.storyCompleted;
        const nextUnlocked = Array.from(
          new Set([
            ...prev.unlockedAreas,
            ...computeUnlockedAreas(nextMissionId, isCompleted),
          ]),
        );

        return {
          ...prev,
          missions,
          currentMissionId: nextMissionId,
          currentChapter: nextChapter,
          unlockedAreas: nextUnlocked,
          restorationPoints: prev.restorationPoints + addedPoints,
          ...extraPatch,
        };
      });
    },
    [updateGameData],
  );

  const unlockAchievement = useCallback(
    (achId: string) => {
      updateGameData((prev) => {
        const target = prev.achievements.find((a) => a.id === achId);
        if (!target || target.unlocked) return prev;
        showNotice(`Achievement Unlocked: ${target.icon} ${target.title}`);
        return {
          ...prev,
          achievements: prev.achievements.map((a) =>
            a.id === achId ? { ...a, unlocked: true } : a,
          ),
        };
      });
    },
    [updateGameData, showNotice],
  );

  // Handle NPC / Interactive Object / Interior Exit trigger
  const handleInteraction = useCallback(
    (target: InteractTarget) => {
      soundManager.playClick();
      if (target.kind === 'exit_interior') {
        engineRef.current?.exitInterior();
        return;
      }

      if (target.kind === 'npc') {
        const npc = target.npc;
        setActiveNPC(npc);
        setGameState('dialogue');
        if (npc.storyUnlock) {
          recordDiscovery(npc.storyUnlock);
          if (saveDataRef.current.discoveries.length + 1 >= 6) {
            unlockAchievement('village_chronicler');
          }
        }
        if (npc.objectiveOnTalk) {
          completeObjectives([npc.objectiveOnTalk], (prev) => ({
            talkedNpcIds: Array.from(new Set([...prev.talkedNpcIds, npc.id])),
          }));
        }
        return;
      }

      const obj = target.obj;
      const cur = saveDataRef.current;

      if (obj.type === 'door' && obj.buildingInteriorId) {
        engineRef.current?.enterInterior(obj.buildingInteriorId);
        return;
      }

      if (obj.type === 'rebuild_site') {
        if (cur.repairedObjectIds.includes(obj.id)) {
          showNotice(`${obj.name} is already rebuilt!`);
          return;
        }
        soundManager.playSuccess();
        engineRef.current?.restoreDamagedDistrict(obj.area);
        setDamagedDistricts((prev) => prev.filter((a) => a !== obj.area));
        setDynamicEmergencies((prev) =>
          prev.map((e) => (e.type === 'rebuild' ? { ...e, resolved: true } : e)),
        );
        updateGameData((prev) => ({
          ...prev,
          repairedObjectIds: [...prev.repairedObjectIds, obj.id],
          restorationPoints: prev.restorationPoints + 120,
        }));
        unlockAchievement('disaster_rebuilder');
        pushNewsArticleRef.current({
          time: 'Just now',
          category: 'RECONSTRUCTION',
          title: `REBUILD COMPLETE: ${AREA_METADATA[obj.area]?.name || obj.area} Restored!`,
          content:
            'Emergency construction crews and Tobi restored damaged community structures. Evacuated residents have safely returned home.',
          urgent: false,
        });
        showNotice(`Rebuilt ${AREA_METADATA[obj.area]?.name || obj.area}! (+120 RP)`);
        return;
      }

      if (obj.type === 'speed_arena') {
        setGameState('speed_arena');
        return;
      }

      if (obj.type === 'bench') {
        engineRef.current?.advanceTime(6);
        updateGameData((prev) => ({ ...prev, timeOfDay: (prev.timeOfDay + 6) % 24 }));
        showNotice('Tobi rested at the village bench (+6 hours).');
        return;
      }

      if (obj.type === 'noticeboard' && obj.noteContent) {
        completeObjectives(['sq1_1']);
        showNotice(obj.noteContent.text);
        return;
      }

      if (obj.type === 'lore_plaque' && obj.noteContent) {
        const isMemoryStand = obj.id === 'stand_memories';
        const isHighlandBell = obj.id === 'highland_bell_plaque';
        completeObjectives([isMemoryStand ? 'sq8_3' : isHighlandBell ? 'sq15_2' : 'sq5_1']);
        recordDiscovery(
          {
            id: isMemoryStand
              ? 'story_marketplace_memories'
              : isHighlandBell
              ? 'story_highland_bell_plaque'
              : 'story_founders_plaque',
            title: obj.noteContent.title,
            speaker: isMemoryStand ? 'Oja Market Guild' : isHighlandBell ? 'Elder Kofi' : 'Aqualand Monument',
            category: 'village_story',
            detail: obj.noteContent.text,
          },
          1,
        );
        if (cur.discoveries.length + 1 >= 6) {
          unlockAchievement('village_chronicler');
        }
        showNotice(obj.noteContent.text);
        return;
      }

      if (obj.type === 'sample_point') {
        soundManager.playPickup();
        updateGameData((prev) => {
          const hasSample = prev.inventory.some((i) => i.id === 'river_sample');
          const nextInv = hasSample
            ? prev.inventory.map((i) =>
                i.id === 'river_sample' ? { ...i, count: i.count + 1 } : i,
              )
            : [
                ...prev.inventory,
                {
                  id: 'river_sample',
                  name: 'Riverbank Water Sample',
                  category: 'sample',
                  description:
                    'Collected river water vial. Open Inventory and use the Water Testing Kit to analyze.',
                  count: 1,
                  icon: '💧',
                } as InventoryItem,
              ];
          return {
            ...prev,
            inventory: nextInv,
            waterSim: {
              ...prev.waterSim,
              samplesCollected: prev.waterSim.samplesCollected + 1,
            },
          };
        });
        completeObjectives(['m4_1']);
        showNotice('Collected River Water Sample! Use your Water Testing Kit in Inventory (Tab).');
        return;
      }

      if (obj.type === 'notebook' && obj.noteContent) {
        if (cur.collectedIds.includes(obj.id)) return;
        soundManager.playPickup();
        const noteId = obj.noteContent.id;
        updateGameData((prev) => {
          const nextCollected = [...prev.collectedIds, obj.id];
          const nextInv: InventoryItem[] = [
            ...prev.inventory,
            {
              id: noteId,
              name: obj.noteContent!.title,
              category: 'note',
              description: 'Recovered page from Grandfather’s engineering notebook.',
              count: 1,
              icon: '📖',
              usable: true,
              fullText: obj.noteContent!.text,
            },
          ];
          const foundRiverAndForest =
            nextCollected.includes('note_river') && nextCollected.includes('note_forest');
          const foundWorkshopAndMarket =
            nextCollected.includes('note_workshop') && nextCollected.includes('note_market');
          return {
            ...prev,
            collectedIds: nextCollected,
            collectiblesFoundCount: prev.collectiblesFoundCount + 1,
            restorationPoints: prev.restorationPoints + 60,
            inventory: nextInv,
            missions: prev.missions.map((m) => {
              if (m.id === 101 && foundRiverAndForest) {
                return {
                  ...m,
                  objectives: m.objectives.map((o) =>
                    o.id === 'sq1_2' ? { ...o, completed: true } : o,
                  ),
                };
              }
              if (m.id === 106 && foundWorkshopAndMarket) {
                return {
                  ...m,
                  objectives: m.objectives.map((o) =>
                    o.id === 'sq6_2' ? { ...o, completed: true } : o,
                  ),
                  completed: m.objectives.every((o) => o.id === 'sq6_2' || o.completed),
                };
              }
              return m;
            }),
          };
        });
        if (obj.id === 'note_river') {
          completeObjectives(['opt_2']);
          recordDiscovery({
            id: 'disc_river_notes',
            title: "Grandfather's Pump & Filtration Notes",
            detail:
              'Recovered Page 2 detailing safe treatment pump pressure (70-80 PSI) and the four-stage purification order.',
          }, 1);
        }
        if (obj.id === 'note_forest') {
          completeObjectives(['m5_2']);
          recordDiscovery({
            id: 'disc_forest_notes',
            title: 'Hidden Underground Bypass Notes',
            detail:
              'Found Page 3 along the Forest Trail explaining the forgotten underground valve alignment and Hilltop Reservoir gravity balance.',
          }, 2);
        }
        if (obj.id === 'note_workshop') {
          recordDiscovery({
            id: 'disc_workshop_notes',
            title: 'The Founding Blueprint (Page 4)',
            speaker: 'Grandfather Kunle',
            category: 'village_story',
            detail:
              'Recovered inside Grandfather Kunle’s West Bank workshop—a personal letter reminding Tobi that neighborly trust holds every pipe together.',
          }, 2);
        }
        if (obj.id === 'note_market') {
          recordDiscovery({
            id: 'disc_market_notes',
            title: 'Dry Season Contingency Plan (Page 5)',
            detail:
              'Found at Oja Market Quarter detailing how the deep Market Borehole and School Rainwater Cistern protect Aqualand during Harmattan droughts.',
          }, 1);
        }
        if (
          cur.collectedIds.includes('note_river') ||
          cur.collectedIds.includes('note_forest')
        ) {
          unlockAchievement('explorer');
        }
        if (cur.discoveries.length + 1 >= 6) {
          unlockAchievement('village_chronicler');
        }
        showNotice(`Collected ${obj.noteContent.title}! Read it in Inventory.`);
        return;
      }

      if (obj.type === 'crate') {
        if (cur.collectedIds.includes(obj.id)) {
          showNotice('Maintenance Supply Crate is already empty.');
          return;
        }
        soundManager.playPickup();
        updateGameData((prev) => ({
          ...prev,
          collectedIds: [...prev.collectedIds, obj.id],
          collectiblesFoundCount: prev.collectiblesFoundCount + 1,
          inventory: [
            ...prev.inventory,
            {
              id: 'filter_cartridge',
              name: 'Spare Filter Cartridge',
              category: 'part',
              description: 'High-capacity activated carbon & sand replacement cartridge.',
              count: 2,
              icon: '🧱',
            },
          ],
        }));
        completeObjectives(['sq2_2']);
        showNotice('Found 2x Spare Filter Cartridges in the Supply Crate!');
        return;
      }

      // Special finale activation when returning to Village Tap in Mission 7 (Story Mode)
      if (
        cur.gameMode === 'story' &&
        obj.id === 'tap_village' &&
        cur.repairedObjectIds.includes('tap_village') &&
        cur.repairedObjectIds.includes('reservoir_main') &&
        !cur.storyCompleted
      ) {
        soundManager.playSuccess();
        soundManager.playWaterFlow();

        const projectedSave: GameSaveData = {
          ...cur,
          storyCompleted: true,
          waterSim: {
            ...cur.waterSim,
            communitySupplyPct: Math.max(cur.waterSim.communitySupplyPct, 75),
            waterQualityPct: Math.max(cur.waterSim.waterQualityPct, 65),
            reservoirStoredLiters: 8800,
            leakLossPerMin: 0,
            flowRestoredPerMin: 420,
          },
        };
        const earnedEnding = evaluateEnding(projectedSave);

        completeObjectives(['m7_2'], (prev) => ({
          storyCompleted: true,
          endingId: earnedEnding,
          unlockedAreas: [...ALL_AREAS],
          waterSim: {
            ...prev.waterSim,
            communitySupplyPct:
              earnedEnding === 'A' ? 100 : Math.max(prev.waterSim.communitySupplyPct, 82),
            waterQualityPct:
              earnedEnding === 'A' ? 100 : Math.max(prev.waterSim.waterQualityPct, 76),
            reservoirStoredLiters: 8800,
            leakLossPerMin: 0,
            flowRestoredPerMin: 420,
          },
        }));
        unlockAchievement('village_hero');
        if (earnedEnding === 'A') {
          unlockAchievement('every_drop');
        }
        setGameState('cinematic_ending');
        return;
      }

      if (cur.repairedObjectIds.includes(obj.id)) {
        showNotice(`${obj.name} is operating normally at optimal pressure.`);
        return;
      }

      // Open repair/calibration puzzle
      setActivePuzzleObj(obj);
      setGameState('puzzle');
    },
    [completeObjectives, recordDiscovery, showNotice, unlockAchievement, updateGameData],
  );

  // Mount / Destroy Three.js GameEngine only when entering/exiting active session
  useEffect(() => {
    if (sessionActive && containerRef.current && !engineRef.current) {
      const sd = saveDataRef.current;
      engineRef.current = new GameEngine(containerRef.current, sd.playerPos, sd.settings, {
        onInteract: handleInteraction,
        onNotice: showNotice,
        onAbilityUsed: () => {
          unlockAchievement('time_manipulator');
        },
        onRaceFinished: (finalState) => {
          setRaceState(finalState);
          const myEntry = finalState.participants.find((p) => p.id === 'tobi');
          const myTime = myEntry?.finishTimeSec ?? finalState.elapsedTimeSec;
          const won = finalState.playerRank === 1;
          const reward = won ? 240 : finalState.playerRank <= 3 ? 120 : 60;

          if (finalState.flightLockedHoursRemaining > 0) {
            setFlightLockedHours(finalState.flightLockedHoursRemaining);
          }

          updateGameData((prev) => {
            const existing = prev.raceRecords?.[finalState.trackId];
            const updatedRecord: RaceBestRecord = {
              trackId: finalState.trackId,
              bestTimeSec: existing ? Math.min(existing.bestTimeSec, myTime) : myTime,
              bestRank: existing ? Math.min(existing.bestRank, finalState.playerRank) : finalState.playerRank,
              wins: (existing?.wins ?? 0) + (won ? 1 : 0),
            };
            return {
              ...prev,
              restorationPoints: prev.restorationPoints + reward,
              flightLockedUntilHour: finalState.flightLockedHoursRemaining,
              raceRecords: {
                ...(prev.raceRecords || {}),
                [finalState.trackId]: updatedRecord,
              },
            };
          });

          if (won) {
            unlockAchievement('supersonic_champion');
            pushNewsArticleRef.current({
              time: 'Just now',
              category: 'SPEED DOME',
              title: `SPEED DOME VICTORY: Tobi Wins ${finalState.trackName} (${myTime.toFixed(2)}s)!`,
              content: `Aqualand Speed Dome officials confirm Tobi took 1st place in ${finalState.mode.replace('_', ' ')} at supersonic speeds!`,
              urgent: false,
            });
          }
          showNotice(`Race Finished (#${finalState.playerRank})! +${reward} Restoration Points`);
        },
        onRobberDefeated: () => {
          completeObjectives(['sq12_1', 'sq12_2']);
          unlockAchievement('bank_protector');
          showNotice('Armed robber intercepted and launched away with Supersonic power!');
          pushNewsArticleRef.current({
            time: 'Just now',
            category: 'BREAKING CRIME',
            title: 'HIGH-SPEED POLICE CHASE: Armed Robbers Intercepted & Launched!',
            content:
              'Aqualand Security forces report an armed robbery gang targeting the Central Bank & Oja Market was intercepted by Tobi at supersonic speed. Vault reserves secured!',
            urgent: true,
          });
        },
        onStateTick: (tick) => {
          setCurrentArea(tick.area);
          setStamina(tick.stamina);
          setIsRunning(tick.isRunning);
          setRunToggled(tick.runToggled);
          setExhausted(tick.exhausted);
          setTurboActive(tick.turboActive);
          setFlightActive(tick.flightActive);
          setFlightLockedHours(tick.flightLockedHoursRemaining);
          setSpeedMph(tick.speedMph);
          setSpeedLimitMph(tick.speedLimitMph);
          setMissionTrailEnabled(tick.missionTrailEnabled);
          setMissionTargetLabel(tick.missionTargetLabel);
          setMissionTargetDist(tick.missionTargetDist);
          setInteractionPrompt(tick.prompt);
          setCurrentTarget(tick.target);
          setTimeAbilities(tick.timeAbilities);
          setRaceState(tick.raceState);
          setActiveInteriorName(tick.activeInteriorName);

          const cur = saveDataRef.current;
          if (!cur.unlockedAreas.includes(tick.area)) {
            updateGameData((prev) => ({
              ...prev,
              unlockedAreas: Array.from(new Set([...prev.unlockedAreas, tick.area])),
            }));
          }

          if (cur.gameMode === 'story') {
            const areaObjMap: Partial<Record<AreaId, string[]>> = {
              village_centre: cur.currentMissionId >= 7 ? ['m1_1', 'm7_1'] : ['m1_1'],
              market_quarter: ['sq3_1'],
              riverbank: ['m2_1'],
              water_station: ['m3_1'],
              forest_trail: ['m5_1'],
              hilltop_reservoir: ['m6_1'],
              fishermans_haven: ['sq13_1'],
              greenfields: ['sq14_1'],
              highland_ridge: ['sq15_1'],
            };
            const toMark = (areaObjMap[tick.area] || []).filter((oid) =>
              cur.missions.some((m) => m.objectives.some((o) => o.id === oid && !o.completed)),
            );
            if (toMark.length > 0) {
              completeObjectives(toMark);
            }
            if (tick.area === 'hilltop_reservoir') {
              recordDiscovery(
                {
                  id: 'disc_hilltop_console',
                  title: 'Hilltop Reservoir Control Console',
                  detail:
                    'Located the main elevated reservoir overlooking Aqualand—its three distribution gates hold the key to village-wide water pressure.',
                },
                3,
              );
            }
          }

          saveDataRef.current.playerPos = tick.pos;
          saveDataRef.current.timeOfDay = tick.timeOfDay;
        },
      });
      if ((sd.flightLockedUntilHour ?? 0) > 0) {
        engineRef.current.setFlightLockHours(sd.flightLockedUntilHour!);
      }
      engineRef.current.setWorldState(
        sd.repairedObjectIds,
        sd.collectedIds,
        sd.waterSim.waterQualityPct,
        sd.timeOfDay,
        sd.weather,
      );
      engineRef.current.setPaused(gameState !== 'playing' && gameState !== 'racing');
      if (gameState !== 'dialogue') {
        engineRef.current.setDialogueAnimation(null, 'idle');
      }
    }

    if (!sessionActive && engineRef.current) {
      engineRef.current.destroy();
      engineRef.current = null;
    }
  }, [sessionActive, gameState, handleInteraction, completeObjectives, recordDiscovery, showNotice, unlockAchievement, updateGameData]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      voiceManager.stop();
      engineRef.current?.destroy();
      engineRef.current = null;
      soundManager.stopAmbienceMusic();
    };
  }, []);

  // Global hotkeys (Inventory, Journal, Map, Phone, Pause)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const kb = saveDataRef.current.settings.keyBindings;
      const phoneKey = kb.phone || 'KeyP';
      if (e.code === 'Escape') {
        if (gameState === 'playing') {
          setGameState('paused');
        } else if (
          ['inventory', 'journal', 'map', 'paused', 'settings', 'saveload', 'phone'].includes(gameState)
        ) {
          setGameState(
            gameState === 'settings' || gameState === 'saveload'
              ? returnStateAfterSubmenu
              : 'playing',
          );
        }
        return;
      }
      if (gameState === 'playing') {
        if (e.code === kb.inventory) {
          e.preventDefault();
          setGameState('inventory');
        } else if (e.code === kb.journal) {
          setGameState('journal');
        } else if (e.code === kb.map) {
          setGameState('map');
        } else if (e.code === phoneKey) {
          e.preventDefault();
          setGameState('phone');
        }
      } else if (
        (gameState === 'inventory' && e.code === kb.inventory) ||
        (gameState === 'journal' && e.code === kb.journal) ||
        (gameState === 'map' && e.code === kb.map) ||
        (gameState === 'phone' && e.code === phoneKey)
      ) {
        e.preventDefault();
        setGameState('playing');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [gameState, returnStateAfterSubmenu]);

  const handlePuzzleSuccess = () => {
    if (!activePuzzleObj) return;
    const id = activePuzzleObj.id;

    const objectiveByObject: Record<string, string> = {
      tap_village: 'm1_3',
      pipe_river: 'm2_3',
      pump_station: 'm3_3',
      filter_station: 'm4_3',
      valve_forest: 'm5_3',
      reservoir_main: 'm6_2',
      well_village: 'sq5_3',
      borehole_market: 'sq3_3',
      cistern_clinic: 'sq4_3',
      grove_shrine: 'sq7_3',
      bushfire_barrier: 'sq9_3',
      delta_lock: 'sq10_3',
      windmill_generator: 'sq11_3',
      harbor_brine_separator: 'sq13_3',
      greenfields_manifold: 'sq14_3',
      highland_catchment_pump: 'sq15_3',
    };

    const objToComplete = objectiveByObject[id];
    completeObjectives(objToComplete ? [objToComplete] : [], (prev) => {
      const nextRepaired = Array.from(new Set([...prev.repairedObjectIds, id]));
      const nextPuzzles = prev.puzzlesSolvedCount + 1;
      const isPipe =
        activePuzzleObj.type === 'pipe' ||
        activePuzzleObj.type === 'tap' ||
        activePuzzleObj.type === 'well';
      const supplyGain = id === 'reservoir_main' || id === 'windmill_generator' ? 16 : 9;
      const qualityGain =
        id === 'filter_station' ? 28 : id === 'cistern_clinic' || id === 'grove_shrine' || id === 'bushfire_barrier' ? 10 : 6;
      const leakDrop = id === 'pipe_river' ? 95 : id === 'tap_village' ? 35 : 15;

      return {
        repairedObjectIds: nextRepaired,
        pipesRepairedCount: prev.pipesRepairedCount + (isPipe ? 1 : 0),
        puzzlesSolvedCount: nextPuzzles,
        restorationPoints: prev.restorationPoints + 160,
        waterSim: {
          ...prev.waterSim,
          communitySupplyPct: Math.min(98, prev.waterSim.communitySupplyPct + supplyGain),
          waterQualityPct: Math.min(98, prev.waterSim.waterQualityPct + qualityGain),
          reservoirStoredLiters: Math.min(9500, prev.waterSim.reservoirStoredLiters + 950),
          leakLossPerMin: Math.max(0, prev.waterSim.leakLossPerMin - leakDrop),
          flowRestoredPerMin: prev.waterSim.flowRestoredPerMin + 55,
        },
      };
    });

    if (id === 'tap_village') {
      recordDiscovery(
        {
          id: 'disc_tap',
          title: 'Broken Public Tap Root Cause',
          detail:
            'The Village Square tap seals were intact at the surface, confirming low system pressure stems from upstream riverbank damage.',
        },
        1,
      );
    }
    if (id === 'pipe_river') {
      recordDiscovery(
        {
          id: 'disc_forgotten_network',
          title: 'The Forgotten Water Network',
          detail:
            'Sealing the burst riverbank feeder revealed pressure markings linking back to an old underground network beneath the Treatment Station and Forest Trail.',
        },
        1,
      );
      pushNewsArticle({
        time: 'Just now',
        category: 'INFRASTRUCTURE',
        title: 'RIVERBANK FEEDER SEALED: 95 L/min Water Loss Halted',
        content:
          'Farmer Musa confirms the fractured main pipe along the riverbank has been sealed with high-torque gaskets, restoring system pressure to downstream farms.',
        urgent: false,
      });
    }
    if (id === 'filter_station') {
      recordDiscovery(
        {
          id: 'disc_reservoir_condition',
          title: 'Final Reservoir Condition',
          detail:
            'Clean water telemetry reveals the Hilltop Reservoir tanks are critically imbalanced and require manual gate redistribution.',
        },
        2,
      );
    }
    if (id === 'borehole_market') {
      recordDiscovery(
        {
          id: 'disc_market_borehole',
          title: 'Oja Market Deep Borehole Restored',
          speaker: 'Oja Market Guild',
          category: 'village_story',
          detail:
            'With Emeka’s forged gaskets and calibrated pressure, clean water rushes again at the market wellhead, freeing traders from costly bottled carts.',
        },
        1,
      );
    }
    if (id === 'cistern_clinic') {
      recordDiscovery(
        {
          id: 'disc_clinic_cistern',
          title: 'School & Clinic Cistern Flowing Clean',
          speaker: 'Nurse Funke & Headmaster Bello',
          category: 'village_story',
          detail:
            'Filtered rainwater now fills the West Bank courtyard cistern, letting pupils attend morning classes instead of walking kilometers for buckets.',
        },
        2,
      );
    }
    if (id === 'grove_shrine') {
      recordDiscovery(
        {
          id: 'disc_hidden_grove',
          title: "The Elder's Hidden Grove Reawakened",
          speaker: 'Iya Tunde & Elder Adebayo',
          category: 'village_story',
          detail:
            'Unsealing the limestone spring sanctuary behind the Forest Trail sent crystal mineral water pulsing once more beneath the neem roots.',
        },
        2,
      );
    }
    if (id === 'bushfire_barrier') {
      recordDiscovery(
        {
          id: 'disc_savanna_fire',
          title: 'Savanna Bushfire Suppressed & Wildlife Safe',
          speaker: 'Ranger Binta',
          category: 'village_story',
          detail:
            'Activating the high-pressure fireline sprinklers extinguished the acacia ridge bushfire and secured a safe watering corridor for lions and antelope.',
        },
        2,
      );
      unlockAchievement('wildlife_savior');
      pushNewsArticle({
        time: 'Just now',
        category: 'ENVIRONMENT',
        title: 'SAVANNA FIRE EXTINGUISHED: Lions and Antelope Protected',
        content:
          'Ranger Binta confirms high-pressure fireline sprinklers suppressed the acacia ridge bushfire. Wildlife corridor secured and watering holes protected.',
        urgent: true,
      });
    }
    if (id === 'delta_lock') {
      recordDiscovery(
        {
          id: 'disc_delta_lock',
          title: 'River Delta Sluice Gates Cleared',
          speaker: 'Fisherman Jamil',
          category: 'village_story',
          detail:
            'Clearing the delta sluice locks restored tidal flow and enabled fish to ascend the stone weirs cleanly.',
        },
        2,
      );
      unlockAchievement('delta_master');
      pushNewsArticle({
        time: 'Just now',
        category: 'DELTA CRISIS',
        title: 'RIVER DELTA SLUICE CLEARED: Fish Migration Restored',
        content:
          'Fisherman Jamil reports tidal sluice gates unblocked. Saltwater surge stopped, preserving village irrigation and delta fisheries.',
        urgent: false,
      });
    }
    if (id === 'windmill_generator') {
      recordDiscovery(
        {
          id: 'disc_windmill_gen',
          title: 'Windmill Valley Renewable Power Online',
          speaker: 'Miller Zaynab',
          category: 'village_story',
          detail:
            'Calibrating the high-altitude wind turbine generator pumped pristine mineral mountain water straight down to Aqualand.',
        },
        3,
      );
      unlockAchievement('wind_power');
      pushNewsArticle({
        time: 'Just now',
        category: 'ENERGY & POWER',
        title: 'WINDMILL VALLEY TURBINES ONLINE: Clean Power Surges',
        content:
          'Renewable alpine generators reached synchronized frequency, transmitting high-voltage clean energy straight into Aqualand pump networks.',
        urgent: false,
      });
    }

    if (id === 'harbor_brine_separator') {
      unlockAchievement('harbor_savior');
      pushNewsArticle({
        time: 'Just now',
        category: 'COASTAL HARBOR',
        title: "FISHERMAN'S HAVEN: Harbor Tidal Brine Separator Cleared!",
        content:
          'Captain Tunde reports coastal currents stabilized—the Disappearing Catch mystery ends as silver mullet flood back to harbor docks.',
        urgent: false,
      });
    }
    if (id === 'greenfields_manifold') {
      unlockAchievement('greenfields_guardian');
      pushNewsArticle({
        time: 'Just now',
        category: 'AGRICULTURE',
        title: 'GREENFIELDS HARVEST RESTORED: Solar Irrigation Online!',
        content:
          'Dr. Zainab confirms Greenfields greenhouses are running full balanced water delivery across every terrace plot.',
        urgent: false,
      });
    }
    if (id === 'highland_catchment_pump') {
      unlockAchievement('highland_chime');
      pushNewsArticle({
        time: 'Just now',
        category: 'HIGHLAND RIDGE',
        title: 'HIGHLAND BRASS BELL RINGS: Mountain Spring Pressure Stabilized!',
        content:
          'Elder Kofi sounded the ancient Highland Brass Bell celebrating restored mountain spring head pressure across all 13 districts.',
        urgent: false,
      });
    }

    unlockAchievement('first_repair');
    if (id === 'pipe_river') unlockAchievement('water_guardian');
    if (id === 'filter_station') unlockAchievement('clean_water');
    if (saveDataRef.current.repairedObjectIds.length + 1 >= 6) {
      unlockAchievement('puzzle_master');
    }
    const sideCompletedCount = saveDataRef.current.missions.filter(
      (m) => m.isSideQuest && m.completed,
    ).length;
    if (sideCompletedCount >= 4) {
      unlockAchievement('community_pillar');
    }

    showNotice(`${activePuzzleObj.name} repaired! Aqualand water flow improved.`);
    setActivePuzzleObj(null);
    setGameState('playing');
  };

  const handleUseTool = (toolId: string) => {
    if (toolId === 'flashlight') {
      const next = engineRef.current?.toggleFlashlight() ?? !flashlightOn;
      setFlashlightOn(next);
      return;
    }
    if (toolId === 'inspection_scanner') {
      engineRef.current?.triggerScanPulse();
      const remaining = 6 - saveData.repairedObjectIds.length;
      showNotice(
        remaining > 0
          ? `Acoustic Scan: ${remaining} infrastructure stations still need repair.`
          : 'Acoustic Scan: All infrastructure stations sealed—return to the Village Tap!',
      );
      return;
    }
    if (toolId === 'pressure_gauge') {
      soundManager.playValveTurn();
      showNotice(
        `Pressure Gauge: Supply ${Math.round(saveData.waterSim.communitySupplyPct)}% | Leak Loss ${saveData.waterSim.leakLossPerMin} L/min`,
      );
      return;
    }
    if (toolId === 'water_test_kit') {
      const hasSample = saveData.inventory.some((i) => i.id === 'river_sample');
      if (hasSample) {
        soundManager.playSuccess();
        completeObjectives(['m4_2'], (prev) => ({
          inventory: prev.inventory.filter((i) => i.id !== 'river_sample'),
          waterSim: {
            ...prev.waterSim,
            samplesTestedClean: prev.waterSim.samplesTestedClean + 1,
          },
        }));
        showNotice(
          'Water Test Complete: Sediment & turbidity detected! Restore the Filtration Tank at the Treatment Station.',
        );
      } else {
        showNotice(
          `Water Test Kit: Current network quality ${Math.round(saveData.waterSim.waterQualityPct)}%. Collect a Riverbank sample to test raw inflow.`,
        );
      }
      return;
    }
    if (toolId === 'wrench') {
      showNotice('Adjustable Wrench equipped—approach a damaged pipe or valve and press E.');
    }
  };

  const handleDialogueChoice = (choice: DialogueChoice) => {
    if (choice.completeObjectiveId) {
      completeObjectives([choice.completeObjectiveId]);
    }

    if (choice.recordChoice) {
      const rc = choice.recordChoice;
      updateGameData((prev) => {
        if (prev.playerChoices.some((c) => c.choiceId === rc.choiceId)) return prev;
        return {
          ...prev,
          restorationPoints: prev.restorationPoints + rc.scoreDelta,
          waterSim: {
            ...prev.waterSim,
            communitySupplyPct: Math.min(
              100,
              Math.max(0, prev.waterSim.communitySupplyPct + rc.supplyDelta),
            ),
            waterQualityPct: Math.min(
              100,
              Math.max(0, prev.waterSim.waterQualityPct + rc.qualityDelta),
            ),
          },
          playerChoices: [...prev.playerChoices, { ...rc, chapter: prev.currentChapter }],
        };
      });
      showNotice(`Decision Recorded: ${rc.selectedOption} (${rc.impactSummary})`);
    }

    if (choice.grantItemId === 'pipe_connector') {
      soundManager.playPickup();
      updateGameData((prev) => {
        const exists = prev.inventory.some((i) => i.id === 'pipe_connector');
        return {
          ...prev,
          inventory: exists
            ? prev.inventory.map((i) =>
                i.id === 'pipe_connector' ? { ...i, count: i.count + 2 } : i,
              )
            : [
                ...prev.inventory,
                {
                  id: 'pipe_connector',
                  name: 'Brass Pipe Connector',
                  category: 'part',
                  description: 'Reinforced brass union donated by Mama Ngozi.',
                  count: 2,
                  icon: '🔩',
                },
              ],
        };
      });
    }
  };

  const handleLoreTopicAction = (topic: NPCLoreTopic) => {
    if (topic.storyDiscovery) {
      recordDiscovery(topic.storyDiscovery);
      if (saveDataRef.current.discoveries.length + 1 >= 6) {
        unlockAchievement('village_chronicler');
      }
    }
    const loreKey = `lore:${topic.id}`;
    const alreadyHeard = saveDataRef.current.collectedIds.includes(loreKey);
    if (topic.completeObjectiveId) {
      completeObjectives([topic.completeObjectiveId], (prev) => ({
        collectedIds: alreadyHeard ? prev.collectedIds : [...prev.collectedIds, loreKey],
        restorationPoints: prev.restorationPoints + (alreadyHeard ? 0 : 25),
      }));
      showNotice(`Village Story Recorded: ${topic.title}`);
    } else if (!alreadyHeard) {
      updateGameData((prev) => ({
        ...prev,
        collectedIds: [...prev.collectedIds, loreKey],
        restorationPoints: prev.restorationPoints + 25,
      }));
    }
  };

  const handleContinueStory = () => {
    const loaded = readStorySave();
    if (!loaded) return;
    if (engineRef.current) {
      engineRef.current.destroy();
      engineRef.current = null;
    }
    eventManagerRef.current.reset();
    const nextData: GameSaveData = { ...loaded, gameMode: 'story' };
    setSaveData(nextData);
    soundManager.setVolumes(
      nextData.settings.masterVolume,
      nextData.settings.musicVolume,
      nextData.settings.sfxVolume,
    );
    voiceManager.setVolume(nextData.settings.masterVolume);
    soundManager.startAmbienceMusic('explore');
    setSessionActive(true);
    setGameState('playing');
  };

  const handleNewStory = () => {
    if (engineRef.current) {
      engineRef.current.destroy();
      engineRef.current = null;
    }
    eventManagerRef.current.reset();
    queuedChapterRef.current = null;
    const fresh = createFreshSave(saveData.settings, 'story');
    setSaveData(fresh);
    persistStorySave(fresh);
    soundManager.setVolumes(
      fresh.settings.masterVolume,
      fresh.settings.musicVolume,
      fresh.settings.sfxVolume,
    );
    voiceManager.setVolume(fresh.settings.masterVolume);
    soundManager.startAmbienceMusic('explore');
    setSessionActive(true);
    setGameState('cinematic_intro');
  };

  const handleStartFreeExploration = () => {
    if (engineRef.current) {
      engineRef.current.destroy();
      engineRef.current = null;
    }
    eventManagerRef.current.reset();
    queuedChapterRef.current = null;
    const storyBase = readStorySave();
    const freeBase = storyBase
      ? {
          ...storyBase,
          gameMode: 'free_exploration' as GameMode,
          playerPos: [0, 0, 5] as [number, number, number],
          unlockedAreas: [...ALL_AREAS] as AreaId[],
        }
      : {
          ...createFreshSave(saveData.settings, 'free_exploration'),
          unlockedAreas: [...ALL_AREAS] as AreaId[],
        };

    setSaveData(freeBase);
    soundManager.setVolumes(
      freeBase.settings.masterVolume,
      freeBase.settings.musicVolume,
      freeBase.settings.sfxVolume,
    );
    voiceManager.setVolume(freeBase.settings.masterVolume);
    soundManager.startAmbienceMusic('explore');
    setSessionActive(true);
    setGameState('playing');
    showNotice(
      `Free Exploration: All ${freeBase.unlockedAreas.length}/13 Aqualand districts ready to explore.`,
    );
  };

  const handleSaveSlot = (slotIdx: number) => {
    const snapshot: GameSaveData = {
      ...saveDataRef.current,
      slotId: slotIdx,
      timestamp: Date.now(),
    };
    localStorage.setItem(SLOT_KEYS[slotIdx], JSON.stringify(snapshot));
    setSlots(SLOT_KEYS.map((k) => readSlot(k)));
  };

  const handleLoadSlot = (slotIdx: number) => {
    const loaded = readSlot(SLOT_KEYS[slotIdx]);
    if (!loaded) return;
    if (engineRef.current) {
      engineRef.current.destroy();
      engineRef.current = null;
    }
    eventManagerRef.current.reset();
    setSaveData(loaded);
    if (loaded.gameMode === 'story') {
      persistStorySave(loaded);
    }
    soundManager.setVolumes(
      loaded.settings.masterVolume,
      loaded.settings.musicVolume,
      loaded.settings.sfxVolume,
    );
    voiceManager.setVolume(loaded.settings.masterVolume);
    soundManager.startAmbienceMusic('explore');
    setSessionActive(true);
    setGameState('playing');
    showNotice(`Loaded Save Slot ${slotIdx + 1}.`);
  };

  const handleDeleteSlot = (slotIdx: number) => {
    localStorage.removeItem(SLOT_KEYS[slotIdx]);
    setSlots(SLOT_KEYS.map((k) => readSlot(k)));
  };

  const currentMission = saveData.missions.find((m) => m.id === saveData.currentMissionId);
  const storySummaryText = storySaveSnapshot
    ? storySaveSnapshot.storyCompleted
      ? `Campaign Complete • ${storySaveSnapshot.restorationPoints} pts`
      : `Chapter ${storySaveSnapshot.currentChapter} • Mission ${storySaveSnapshot.currentMissionId}`
    : undefined;
  const freeUnlockedCount = storySaveSnapshot ? storySaveSnapshot.unlockedAreas.length : 1;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-slate-950 font-sans select-none">
      {/* Three.js Canvas Mount */}
      <div ref={containerRef} className="absolute inset-0" />

      {/* Main Menu */}
      {gameState === 'menu' && (
        <MainMenu
          hasStorySave={!!storySaveSnapshot}
          storySummaryText={storySummaryText}
          unlockedAreasCount={freeUnlockedCount}
          onContinueStory={handleContinueStory}
          onNewStory={handleNewStory}
          onStartFreeExploration={handleStartFreeExploration}
          onOpenChallenges={() => {
            setChallengeRecords(loadChallengeRecords());
            setLastChallengeResult(null);
            setGameState('challenge_hub');
          }}
          onOpenLoadGame={() => {
            setSaveLoadMode('load');
            setReturnStateAfterSubmenu('menu');
            setSlots(SLOT_KEYS.map((k) => readSlot(k)));
            setGameState('saveload');
          }}
          onOpenSettings={() => {
            setReturnStateAfterSubmenu('menu');
            setGameState('settings');
          }}
          onOpenAchievements={() => {
            setReturnStateAfterSubmenu('menu');
            setGameState('achievements');
          }}
          onOpenCredits={() => setGameState('credits')}
          onOpenCreator={() => {
            setReturnStateAfterSubmenu('menu');
            setGameState('creator');
          }}
          onOpenDownload={() => setShowDownloadModal(true)}
          updateAvailable={pwa.needRefresh}
          isInstalled={pwa.isInstalled}
          appVersion={pwa.appVersion}
          onExitGame={() => {
            soundManager.stopAmbienceMusic();
            setSessionActive(false);
            setGameState('exit_screen');
          }}
        />
      )}

      {/* Challenge Mode Hub & Result Screen */}
      {gameState === 'challenge_hub' && (
        <ChallengeModeModal
          records={challengeRecords}
          lastResult={lastChallengeResult}
          onStartChallenge={(ch) => {
            setActiveChallenge(ch);
            setLastChallengeResult(null);
            setGameState('challenge_play');
          }}
          onClearResult={() => setLastChallengeResult(null)}
          onClose={() => {
            soundManager.stopAmbienceMusic();
            setGameState('menu');
          }}
        />
      )}

      {/* Challenge Mode Timed Puzzle Runner */}
      {gameState === 'challenge_play' && activeChallenge && (
        <PuzzleModal
          object={{
            id: activeChallenge.id,
            name: activeChallenge.title,
            type: activeChallenge.puzzleType === 'pipe_connect' ? 'pipe' : 'valve',
            area: 'village_centre',
            position: [0, 0, 0],
            status: 'damaged',
            prompt: '',
            puzzleType: activeChallenge.puzzleType,
          }}
          challengeInfo={{
            title: activeChallenge.title,
            elapsedSec: challengeElapsedSec,
            goldTimeSec: activeChallenge.goldTimeSec,
            silverTimeSec: activeChallenge.silverTimeSec,
          }}
          onSuccess={() => {
            const finalSec = Number(challengeElapsedSec.toFixed(1));
            const res = saveChallengeResult(activeChallenge, finalSec);
            setChallengeRecords(res.records);
            setLastChallengeResult({
              challenge: activeChallenge,
              elapsedSec: finalSec,
              medal: res.medal,
              score: res.score,
            });
            setActiveChallenge(null);
            setGameState('challenge_hub');
          }}
          onClose={() => {
            setActiveChallenge(null);
            setGameState('challenge_hub');
          }}
        />
      )}

      {/* Opening, Chapter Transition, & Ending Cinematics */}
      {(gameState === 'cinematic_intro' ||
        gameState === 'cinematic_chapter' ||
        gameState === 'cinematic_ending') && (
        <CinematicOverlay
          mode={
            gameState === 'cinematic_intro'
              ? 'intro'
              : gameState === 'cinematic_chapter'
              ? 'chapter'
              : 'ending'
          }
          chapterId={activeChapterCinematic}
          endingId={saveData.endingId || evaluateEnding(saveData)}
          subtitlesEnabled={saveData.settings.subtitlesEnabled}
          onFinish={() => {
            if (gameState === 'cinematic_ending') {
              setGameState('ending');
            } else {
              setGameState('playing');
            }
          }}
        />
      )}

      {/* Active Gameplay HUD */}
      {gameState === 'playing' && (
        <HUD
          gameMode={saveData.gameMode}
          currentChapter={saveData.currentChapter}
          currentMission={currentMission}
          waterSim={saveData.waterSim}
          currentArea={currentArea}
          timeOfDay={saveData.timeOfDay}
          weather={saveData.weather}
          stamina={stamina}
          isRunning={isRunning}
          runToggled={runToggled}
          exhausted={exhausted}
          turboActive={turboActive}
          flightActive={flightActive}
          flightLockedHoursRemaining={flightLockedHours}
          speedMph={speedMph}
          missionTrailEnabled={missionTrailEnabled}
          missionTargetLabel={missionTargetLabel}
          missionTargetDist={missionTargetDist}
          flashlightOn={flashlightOn}
          notification={notification}
          interactionPrompt={interactionPrompt}
          timeAbilities={timeAbilities}
          activeInteriorName={activeInteriorName}
          onToggleRun={() => {
            const next = engineRef.current?.toggleRunMode() ?? !runToggled;
            setRunToggled(next);
          }}
          onToggleTurbo={() => {
            const next = engineRef.current?.toggleTurboMode() ?? !turboActive;
            setTurboActive(next);
            showNotice(
              next
                ? `Flash Turbo Activated: Supersonic ${speedLimitMph} MPH Mode!`
                : 'Flash Turbo Deactivated.',
            );
          }}
          onToggleFlight={() => {
            if (flightLockedHours > 0.05) {
              showNotice(
                `Flight Mode locked for ${flightLockedHours.toFixed(1)} in-game hours due to Step Up Overdrive tradeoff!`,
              );
              return;
            }
            const next = engineRef.current?.toggleFlightMode() ?? !flightActive;
            setFlightActive(next);
            showNotice(
              next
                ? 'Flight Mode Enabled: Hold Space to Ascend, Ctrl to Descend.'
                : 'Flight Mode Disabled.',
            );
          }}
          onToggleTimeStop={() => {
            engineRef.current?.toggleTimeStop();
          }}
          onTriggerReverseTime={() => {
            engineRef.current?.triggerReverseTime();
          }}
          onPunch={() => {
            engineRef.current?.performCombatAttack('punch');
          }}
          onKick={() => {
            engineRef.current?.performCombatAttack('kick');
          }}
          onExitInterior={() => {
            engineRef.current?.exitInterior();
          }}
          onToggleMissionTrail={() => {
            const next = engineRef.current?.toggleMissionTrail() ?? !missionTrailEnabled;
            setMissionTrailEnabled(next);
            showNotice(
              next
                ? 'Mission Guide Trail Activated: Follow the glowing path to your objective!'
                : 'Mission Guide Trail Hidden.',
            );
          }}
          onToggleFlashlight={() => handleUseTool('flashlight')}
          onUseTool={(tool) => handleUseTool(tool)}
          onCycleWeather={() => {
            const next =
              WEATHER_CYCLE[(WEATHER_CYCLE.indexOf(saveData.weather) + 1) % WEATHER_CYCLE.length];
            updateGameData((prev) => ({ ...prev, weather: next }));
          }}
          onOpenInventory={() => setGameState('inventory')}
          onOpenJournal={() => setGameState('journal')}
          onOpenMap={() => setGameState('map')}
          onOpenPhone={() => setGameState('phone')}
          unreadNewsCount={newsArticles.filter((a) => !a.read).length}
          speedLimitMph={speedLimitMph}
          onSetSpeedLimit={handleSetSpeedLimit}
          onOpenSettings={() => {
            setReturnStateAfterSubmenu('playing');
            setGameState('settings');
          }}
          onOpenPause={() => setGameState('paused')}
          onInteractClick={() => {
            if (currentTarget) handleInteraction(currentTarget);
          }}
        />
      )}

      {/* Live 3D Physical Speedster Racing HUD */}
      {gameState === 'racing' && (
        <RaceHUD
          raceState={raceState}
          onChangeCameraView={(view) => {
            setLastRaceConfig((prev) => ({ ...prev, cameraView: view }));
            engineRef.current?.setRaceCameraView(view);
          }}
          onTriggerStepUp={() => {
            const activated = engineRef.current?.triggerRaceStepUp();
            if (activated) {
              setFlightLockedHours(10);
              showNotice('STEP UP +300 MPH (3,200 MPH)! Flight locked 10 in-game hours.');
            }
          }}
          onTriggerAbility={(id: BattleAbilityId) => {
            engineRef.current?.triggerRaceAbility(id);
          }}
          onRestartRace={() => {
            engineRef.current?.startPhysicalRace(
              lastRaceConfig.trackId,
              lastRaceConfig.mode,
              lastRaceConfig.rivalIds,
              lastRaceConfig.cameraView,
            );
          }}
          onQuitRace={() => {
            engineRef.current?.stopPhysicalRace();
            setGameState('playing');
          }}
        />
      )}

      {/* Inventory Modal */}
      {gameState === 'inventory' && (
        <InventoryModal
          inventory={saveData.inventory}
          onUseItem={(item) => {
            setGameState('playing');
            handleUseTool(item.id);
          }}
          onClose={() => setGameState('playing')}
        />
      )}

      {/* Story & Mission Journal Modal */}
      {gameState === 'journal' && (
        <JournalModal
          gameMode={saveData.gameMode}
          currentChapter={saveData.currentChapter}
          missions={saveData.missions}
          currentMissionId={saveData.currentMissionId}
          discoveries={saveData.discoveries}
          playerChoices={saveData.playerChoices}
          onClose={() => setGameState('playing')}
        />
      )}

      {/* Map Modal (13 Districts + Live World Events) */}
      {gameState === 'map' && (
        <MapModal
          currentArea={currentArea}
          playerPos={saveData.playerPos}
          unlockedAreas={saveData.unlockedAreas}
          gameMode={saveData.gameMode}
          activeEvents={liveWorldEvents}
          damagedDistricts={damagedDistricts}
          onFastTravel={(x, z, areaName) => {
            engineRef.current?.teleportTo(x, z);
            setGameState('playing');
            showNotice(`Traveled to ${areaName}.`);
          }}
          onClose={() => setGameState('playing')}
        />
      )}

      {/* Physical 3D Speedster Racing Setup Modal */}
      {gameState === 'speed_arena' && (
        <RacingArenaModal
          flightLockedHoursRemaining={flightLockedHours}
          raceRecords={saveData.raceRecords}
          onLaunchRace={(trackId, mode, rivalIds, cameraView) => {
            setLastRaceConfig({ trackId, mode, rivalIds, cameraView });
            setGameState('racing');
            engineRef.current?.startPhysicalRace(trackId, mode, rivalIds, cameraView);
          }}
          onClose={() => setGameState('playing')}
        />
      )}

      {/* Tobi's Smartphone Modal */}
      {gameState === 'phone' && (
        <SmartphoneModal
          currentArea={currentArea}
          playerPos={saveData.playerPos}
          timeOfDay={saveData.timeOfDay}
          waterSim={saveData.waterSim}
          weather={saveData.weather}
          articles={newsArticles}
          activeEmergencyId={emergencyWaypoint?.eventId ?? null}
          emergencyEvents={emergencyDisasterEvents}
          npcs={NPCS}
          callHistory={saveData.callHistory || []}
          phoneSettings={saveData.phoneSettings || DEFAULT_PHONE_SETTINGS}
          photos={phonePhotos}
          unlockedAreas={saveData.unlockedAreas}
          raceRecords={saveData.raceRecords}
          damagedDistricts={damagedDistricts}
          speedLimitMph={speedLimitMph}
          onSetSpeedLimit={handleSetSpeedLimit}
          onTriggerNuclearStrike={(target) => {
            const report: CatastrophicStrikeReport | undefined =
              engineRef.current?.triggerNuclearBlast(target);
            if (report) {
              setDamagedDistricts((prev) => Array.from(new Set([...prev, report.district])));
              const meta = AREA_METADATA[report.district];
              setDynamicEmergencies((prev) => [
                {
                  id: `rebuild_${report.id}`,
                  title: `Rebuild ${report.districtLabel} Structures`,
                  district: report.districtLabel,
                  type: 'rebuild',
                  pos: meta ? [meta.center[0] - 4, 0, meta.center[2] + 3] : [0, 0, 0],
                  description: `${report.damagedStructuresCount} structures damaged; ${report.evacuatedCount} residents safely evacuated to shelter.`,
                  resolved: false,
                  severity: 'critical',
                },
                ...prev,
              ]);
            }
            showNotice(`CATASTROPHIC STRIKE: Impact at ${target}! Residents evacuated safely.`);
            pushNewsArticle({
              time: 'Just now',
              category: 'EMERGENCY EVACUATION',
              title: `STRUCTURAL BLAST AT ${target.toUpperCase()}: Residents Evacuated Safely`,
              content: `Civil Defense & Emergency Responders arrived at ${target}. ${
                report ? `${report.damagedStructuresCount} structures require rebuilding; ${report.evacuatedCount} citizens safely sheltered.` : 'Rebuild crews deployed.'
              }`,
              urgent: true,
            });
            return report;
          }}
          onTriggerEmergenDisaster={(type: EmergenDisasterType, target: string) => {
            const report: EmergenDisasterReport | undefined =
              engineRef.current?.triggerEmergenDisaster(type, target);
            if (report) {
              setDamagedDistricts((prev) => Array.from(new Set([...prev, report.district])));
              const meta = AREA_METADATA[report.district];
              const eventPos: [number, number, number] = meta
                ? [meta.center[0] - 4, 0, meta.center[2] + 3]
                : [0, 0, 0];
              setDynamicEmergencies((prev) => [
                {
                  id: report.id,
                  title:
                    type === 'tsunami'
                      ? `Tsunami Surge at ${report.districtLabel}`
                      : type === 'fire'
                      ? `Major Firestorm at ${report.districtLabel}`
                      : type === 'acid_rain'
                      ? `Toxic Acid Rain at ${report.districtLabel}`
                      : `Armed Robberies at ${report.districtLabel}`,
                  district: report.districtLabel,
                  type,
                  pos: eventPos,
                  description: report.summary,
                  resolved: false,
                  severity: 'critical',
                },
                ...prev.slice(0, 7),
              ]);

              if (type === 'robbery') {
                setEmergencyWaypoint({
                  pos: eventPos,
                  label: `Robbers at ${report.districtLabel}`,
                  eventId: report.id,
                });
                engineRef.current?.setMissionWaypoint(eventPos, `Robbers at ${report.districtLabel}`);
              }

              pushNewsArticle({
                time: 'Just now',
                category: type === 'robbery' ? 'BREAKING CRIME' : 'EMERGEN ALERT',
                title: `${type.replace('_', ' ').toUpperCase()} AT ${report.districtLabel.toUpperCase()}!`,
                content: report.summary,
                urgent: true,
              });
              showNotice(
                type === 'robbery'
                  ? `ROBBERIES ACTIVE at ${report.districtLabel}! Punch [Q] or Kick [K] to send robbers flying!`
                  : `EMERGEN ${type.replace('_', ' ').toUpperCase()} active at ${report.districtLabel}!`,
              );
            }
            return report;
          }}
          onClearEmergenEffects={() => {
            engineRef.current?.clearEmergenEffects();
            showNotice('Active Emergen storms, fire clusters, and acid pools cleared.');
          }}
          onNavigateToDisaster={(pos, label, eventId) => {
            setEmergencyWaypoint({ pos, label, eventId });
            engineRef.current?.setMissionWaypoint(pos, label);
            showNotice(`Emergency route locked to ${label}! Follow the 3D trail.`);
          }}
          onClearEmergencyNavigation={() => {
            setEmergencyWaypoint(null);
            showNotice('Emergency navigation cleared. Returning to normal guide.');
          }}
          onMarkArticleRead={(articleId) => {
            setNewsArticles((prev) =>
              prev.map((a) => (a.id === articleId ? { ...a, read: true } : a)),
            );
          }}
          onRecordCall={(record, rewardPoints) => {
            updateGameData((prev) => ({
              ...prev,
              restorationPoints: prev.restorationPoints + (rewardPoints || 0),
              callHistory: [record, ...(prev.callHistory || [])].slice(0, 25),
            }));
          }}
          onTakePhoto={() => {
            const dataUrl = engineRef.current?.capturePhotoDataUrl() || '';
            const photo: PhonePhoto = {
              id: `photo_${Date.now()}`,
              title: `${AREA_METADATA[currentArea]?.name || 'Aqualand'} Snapshot`,
              districtLabel: AREA_METADATA[currentArea]?.name || currentArea,
              timestamp: Date.now(),
              dataUrl,
            };
            setPhonePhotos((prev) => [photo, ...prev].slice(0, 12));
          }}
          onUpdatePhoneSettings={(next) => {
            updateGameData((prev) => ({ ...prev, phoneSettings: next }));
          }}
          onOpenSpeedArena={() => {
            setGameState('speed_arena');
          }}
          onOpenMap={() => {
            setGameState('map');
          }}
          onNavigateToRebuild={(area) => {
            const meta = AREA_METADATA[area];
            if (meta) {
              const targetPos: [number, number, number] = [meta.center[0] - 4, 0, meta.center[2] + 3];
              setEmergencyWaypoint({
                pos: targetPos,
                label: `Rebuild ${meta.name}`,
                eventId: `rebuild_${area}`,
              });
              engineRef.current?.setMissionWaypoint(targetPos, `Rebuild ${meta.name}`);
              setGameState('playing');
              showNotice(`GPS locked to ${meta.name} Rebuild Site!`);
            }
          }}
          onClose={() => setGameState('playing')}
        />
      )}

      {/* Puzzle Modal (Story / Free Exploration) */}
      {gameState === 'puzzle' && activePuzzleObj && (
        <PuzzleModal
          object={activePuzzleObj}
          onSuccess={handlePuzzleSuccess}
          onClose={() => {
            setActivePuzzleObj(null);
            setGameState('playing');
          }}
        />
      )}

      {/* NPC Dialogue with Voice, Greeting & Town Gossip */}
      {gameState === 'dialogue' && activeNPC && (
        <DialogueBox
          npc={activeNPC}
          textSize={saveData.settings.dialogueTextSize}
          alreadyGreeted={(saveData.greetedNpcIds || []).includes(activeNPC.id)}
          masterVolume={saveData.settings.masterVolume}
          subtitlesEnabled={saveData.settings.subtitlesEnabled}
          onChoiceAction={handleDialogueChoice}
          onLoreTopicAction={handleLoreTopicAction}
          onGestureChange={(npcId, gesture, durationSec) => {
            engineRef.current?.setDialogueAnimation(npcId, gesture, durationSec);
          }}
          onGreetAction={(greetedNpc) => {
            const already = (saveDataRef.current.greetedNpcIds || []).includes(greetedNpc.id);
            if (!already && greetedNpc.townGossip) {
              const gossip = greetedNpc.townGossip;
              recordDiscovery({
                id: gossip.id,
                title: gossip.title,
                speaker: greetedNpc.name,
                category: 'town_gossip',
                detail: gossip.detail,
              });
              updateGameData((prev) => {
                const nextGreeted = Array.from(new Set([...(prev.greetedNpcIds || []), greetedNpc.id]));
                return {
                  ...prev,
                  greetedNpcIds: nextGreeted,
                  restorationPoints: prev.restorationPoints + gossip.rewardPoints,
                };
              });
              if ((saveDataRef.current.greetedNpcIds?.length || 0) + 1 >= 4) {
                unlockAchievement('gossip_collector');
              }
              showNotice(`Town Gossip Unlocked: ${gossip.title} (+${gossip.rewardPoints} RP)`);
            }
          }}
          onComplete={() => {
            engineRef.current?.setDialogueAnimation(null, 'idle');
            setActiveNPC(null);
            setGameState('playing');
          }}
        />
      )}

      {/* Pause Menu */}
      {gameState === 'paused' && (
        <div className="absolute inset-0 bg-slate-950/90 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-2xl p-6 shadow-2xl flex flex-col items-center space-y-3">
            <h2 className="text-2xl font-bold text-white mb-1">Game Paused</h2>

            <button
              onClick={() => {
                soundManager.playClick();
                setGameState('playing');
              }}
              className="w-full flex items-center justify-center space-x-2 bg-teal-600 hover:bg-teal-500 text-white font-semibold py-3 rounded-xl"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Resume</span>
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                setSaveLoadMode('save');
                setReturnStateAfterSubmenu('paused');
                setSlots(SLOT_KEYS.map((k) => readSlot(k)));
                setGameState('saveload');
              }}
              className="w-full flex items-center justify-center space-x-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 rounded-xl"
            >
              <Save className="w-4 h-4 text-teal-400" />
              <span>Save Game</span>
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                setSaveLoadMode('load');
                setReturnStateAfterSubmenu('paused');
                setSlots(SLOT_KEYS.map((k) => readSlot(k)));
                setGameState('saveload');
              }}
              className="w-full flex items-center justify-center space-x-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 rounded-xl"
            >
              <FolderOpen className="w-4 h-4 text-cyan-400" />
              <span>Load Game</span>
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                setReturnStateAfterSubmenu('paused');
                setGameState('achievements');
              }}
              className="w-full flex items-center justify-center space-x-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 rounded-xl"
            >
              <Award className="w-4 h-4 text-amber-400" />
              <span>Achievements</span>
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                setReturnStateAfterSubmenu('paused');
                setGameState('settings');
              }}
              className="w-full flex items-center justify-center space-x-2 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold py-2.5 rounded-xl"
            >
              <SettingsIcon className="w-4 h-4 text-teal-400" />
              <span>Settings</span>
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                setReturnStateAfterSubmenu('paused');
                setGameState('creator');
              }}
              className="w-full flex items-center justify-center space-x-2 bg-amber-950/70 hover:bg-amber-900/75 border border-amber-500/40 text-amber-100 font-semibold py-2.5 rounded-xl"
            >
              <User className="w-4 h-4 text-amber-300" />
              <span>Creator: Ayomide Adebayo</span>
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                setShowDownloadModal(true);
              }}
              className="w-full flex items-center justify-center space-x-2 bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-500/40 text-cyan-100 font-semibold py-2.5 rounded-xl"
            >
              <Download className="w-4 h-4 text-cyan-300" />
              <span>
                {pwa.needRefresh ? 'Update Ready — Open Updates' : 'Download Full Game & Updates'}
              </span>
            </button>

            <button
              onClick={() => {
                soundManager.playClick();
                soundManager.stopAmbienceMusic();
                setSessionActive(false);
                setGameState('menu');
              }}
              className="w-full flex items-center justify-center space-x-2 bg-rose-900/40 hover:bg-rose-800/50 text-rose-200 border border-rose-500/40 font-semibold py-2.5 rounded-xl"
            >
              <Home className="w-4 h-4" />
              <span>Main Menu</span>
            </button>
          </div>
        </div>
      )}

      {/* Save/Load Modal */}
      {gameState === 'saveload' && (
        <SaveLoadModal
          mode={saveLoadMode}
          slots={slots}
          onSaveSlot={handleSaveSlot}
          onLoadSlot={handleLoadSlot}
          onDeleteSlot={handleDeleteSlot}
          onClose={() => setGameState(returnStateAfterSubmenu)}
        />
      )}

      {/* Settings Modal */}
      {gameState === 'settings' && (
        <SettingsModal
          settings={saveData.settings}
          onUpdateSettings={(newSets) => {
            updateGameData((prev) => ({ ...prev, settings: newSets }));
            if (newSets.maxSpeedLimitMph !== undefined) {
              setSpeedLimitMph(newSets.maxSpeedLimitMph);
              engineRef.current?.setSpeedLimit(newSets.maxSpeedLimitMph);
            }
          }}
          onClose={() => setGameState(returnStateAfterSubmenu)}
        />
      )}

      {/* Achievements Modal */}
      {gameState === 'achievements' && (
        <AchievementsModal
          achievements={saveData.achievements}
          onClose={() => setGameState(returnStateAfterSubmenu)}
        />
      )}

      {/* Credits Modal */}
      {gameState === 'credits' && (
        <CreditsModal
          onOpenCreator={() => {
            setReturnStateAfterSubmenu('menu');
            setGameState('creator');
          }}
          onClose={() => setGameState('menu')}
        />
      )}

      {/* Creator Page (Ayomide Adebayo) */}
      {gameState === 'creator' && (
        <CreatorModal
          appVersion={pwa.appVersion}
          updateAvailable={pwa.needRefresh}
          onOpenDownload={() => setShowDownloadModal(true)}
          onOpenCredits={() => setGameState('credits')}
          onClose={() => setGameState(returnStateAfterSubmenu)}
        />
      )}

      {/* Ending Statistics Screen */}
      {gameState === 'ending' && (
        <EndingScreen
          saveData={saveData}
          onContinueExplore={() => {
            updateGameData((prev) => ({
              ...prev,
              gameMode: 'free_exploration',
              unlockedAreas: [...ALL_AREAS],
            }));
            setGameState('playing');
            showNotice('Free Exploration unlocked—enjoy restored Aqualand!');
          }}
          onReturnMenu={() => {
            soundManager.stopAmbienceMusic();
            setSessionActive(false);
            setGameState('menu');
          }}
        />
      )}

      {/* Exit Game Screen */}
      {gameState === 'exit_screen' && (
        <div className="absolute inset-0 bg-slate-950 flex flex-col items-center justify-center text-white z-50 p-6 text-center space-y-5 select-none">
          <div className="bg-teal-900/50 p-4 rounded-full border border-teal-500/40">
            <Droplet className="w-10 h-10 text-teal-300" />
          </div>
          <h2 className="text-3xl font-black text-teal-200">Thank You for Playing</h2>
          <p className="text-slate-300 max-w-md text-sm leading-relaxed">
            Your progress is safely saved locally. Remember: every drop matters, and every action
            makes a difference.
          </p>
          <button
            onClick={() => {
              soundManager.playClick();
              setGameState('menu');
            }}
            className="bg-teal-600 hover:bg-teal-500 text-white font-semibold px-6 py-2.5 rounded-xl text-sm"
          >
            Return to Main Menu
          </button>
        </div>
      )}

      {/* Download Full Game & Updates Modal */}
      {showDownloadModal && (
        <DownloadGameModal
          appVersion={pwa.appVersion}
          isInstallable={pwa.isInstallable}
          isInstalled={pwa.isInstalled}
          isIOS={pwa.isIOS}
          isInIframe={pwa.isInIframe}
          isOnline={pwa.isOnline}
          offlineReady={pwa.offlineReady}
          needRefresh={pwa.needRefresh}
          checkingUpdates={pwa.checkingUpdates}
          remoteVersion={pwa.remoteVersion}
          updateMessage={pwa.updateMessage}
          lastCheckedTime={pwa.lastCheckedTime}
          isCachingOffline={pwa.isCachingOffline}
          cacheProgressPct={pwa.cacheProgressPct}
          fullGameCached={pwa.fullGameCached}
          onInstallApp={pwa.installApp}
          onCheckForUpdates={pwa.checkForUpdates}
          onApplyUpdate={pwa.applyUpdate}
          onCacheFullGameOffline={pwa.cacheFullGameOffline}
          onDownloadStandaloneHtml={pwa.downloadStandaloneHtmlGame}
          onClose={() => setShowDownloadModal(false)}
        />
      )}

      {/* Offline Mode Status Banner */}
      <OfflineIndicator isOnline={pwa.isOnline} />
    </div>
  );
}
