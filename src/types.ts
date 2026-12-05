export type GameMode = 'story' | 'free_exploration' | 'challenge';

export type ChapterId = 1 | 2 | 3;

export type EndingId = 'A' | 'B' | 'C';

export type MedalRank = 'none' | 'bronze' | 'silver' | 'gold';

export type ChallengeId =
  | 'timed_pipe'
  | 'pressure_cal'
  | 'filtration_rush'
  | 'reservoir_balance'
  | 'conservation_blitz';

export type GameState =
  | 'menu'
  | 'cinematic_intro'
  | 'cinematic_chapter'
  | 'playing'
  | 'puzzle'
  | 'dialogue'
  | 'inventory'
  | 'journal'
  | 'map'
  | 'settings'
  | 'saveload'
  | 'paused'
  | 'achievements'
  | 'credits'
  | 'creator'
  | 'challenge_hub'
  | 'challenge_play'
  | 'cinematic_ending'
  | 'ending'
  | 'exit_screen'
  | 'speed_arena'
  | 'racing'
  | 'phone';

export type AreaId =
  | 'village_centre'
  | 'market_quarter'
  | 'riverbank'
  | 'west_orchard'
  | 'water_station'
  | 'forest_trail'
  | 'hilltop_reservoir'
  | 'savanna_outpost'
  | 'river_delta'
  | 'windmill_valley'
  | 'fishermans_haven'
  | 'greenfields'
  | 'highland_ridge';

export type WeatherType = 'clear' | 'cloudy' | 'light_rain' | 'heavy_rain' | 'morning_mist' | 'acid_rain';

export type TimePhase = 'Sunrise' | 'Morning' | 'Afternoon' | 'Sunset' | 'Night';

export type SurfaceType = 'grass' | 'dirt' | 'wood' | 'concrete' | 'metal' | 'water';

export interface KeyBindings {
  forward: string;
  backward: string;
  left: string;
  right: string;
  sprint: string;
  runToggle: string;
  turboToggle: string;
  flightToggle: string;
  missionTrailToggle: string;
  jump: string;
  crouch: string;
  interact: string;
  flashlight: string;
  inventory: string;
  map: string;
  journal: string;
  timeStop?: string;
  reverseTime?: string;
  stepUpBoost?: string;
  phone?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  category: 'tool' | 'part' | 'sample' | 'note' | 'key';
  description: string;
  count: number;
  icon: string;
  usable?: boolean;
  fullText?: string;
}

export interface QuestObjective {
  id: string;
  text: string;
  completed: boolean;
}

export interface Mission {
  id: number;
  chapter: ChapterId;
  title: string;
  description: string;
  area: AreaId;
  objectives: QuestObjective[];
  optionalObjectives?: QuestObjective[];
  completed: boolean;
  rewardPoints: number;
  isSideQuest?: boolean;
}

export interface PlayerChoiceRecord {
  choiceId: string;
  chapter: ChapterId;
  title: string;
  selectedOption: string;
  impactSummary: string;
  scoreDelta: number;
  supplyDelta: number;
  qualityDelta: number;
}

export interface StoryDiscovery {
  id: string;
  chapter: ChapterId;
  title: string;
  detail: string;
  category?: 'engineering' | 'village_story' | 'town_gossip';
  speaker?: string;
}

export interface NewsArticle {
  id: string;
  time: string;
  timestamp: number;
  category: string;
  title: string;
  content: string;
  urgent?: boolean;
  read?: boolean;
  eventId?: string;
}

export interface EmergencyDisasterEvent {
  id: string;
  title: string;
  district: string;
  type: 'robbery' | 'fire' | 'sluice' | 'turbine' | 'pipe' | 'wildlife' | 'rebuild' | 'medical' | 'tsunami' | 'acid_rain';
  pos: [number, number, number];
  description: string;
  resolved: boolean;
  category?: WorldEventCategory;
  severity?: 'low' | 'medium' | 'high' | 'critical';
}

export type WorldEventCategory =
  | 'emergency'
  | 'security'
  | 'wildlife'
  | 'weather'
  | 'community'
  | 'infrastructure'
  | 'superhero';

export type WorldEventStatus =
  | 'scheduled'
  | 'active'
  | 'reported'
  | 'dispatched'
  | 'in_progress'
  | 'resolved';

export interface WorldEvent {
  id: string;
  title: string;
  description: string;
  category: WorldEventCategory;
  status: WorldEventStatus;
  district: AreaId;
  districtLabel: string;
  position: [number, number, number];
  severity: 'low' | 'medium' | 'high' | 'critical';
  createdAt: number;
  responderUnits: string[];
  rewardPoints: number;
  linkedInteractiveId?: string;
}

export interface NPCVoiceProfile {
  pitch: number;
  rate: number;
  timbre:
    | 'elder_sage'
    | 'warm_alto'
    | 'bright_youth'
    | 'earthy_tenor'
    | 'crisp_tech'
    | 'steady_volunteer'
    | 'deep_historian'
    | 'heavy_forge'
    | 'calm_healer'
    | 'refined_scholar'
    | 'orchard_alto'
    | 'mystic_elder'
    | 'command_warden'
    | 'coastal_baritone'
    | 'windmill_tenor'
    | 'harbor_bass'
    | 'agronomist_alto'
    | 'highland_bell';
}

export interface NPCScheduleSlot {
  startHour: number;
  endHour: number;
  activity: 'sleep' | 'work' | 'lunch' | 'socialize' | 'patrol';
  indoorBuildingId?: string;
}

export interface TownGossipEntry {
  id: string;
  title: string;
  detail: string;
  rewardPoints: number;
}

export interface NPCPhoneCallScript {
  greeting: string;
  topicPrompt: string;
  asleepLine: string;
  busyLine: string;
  phoneOnlyLines?: string[];
  replies: {
    label: string;
    response: string;
    rewardPoints?: number;
  }[];
}

export interface DialogueChoice {
  id?: string;
  label: string;
  reply: string;
  grantItemId?: string;
  completeObjectiveId?: string;
  recordChoice?: Omit<PlayerChoiceRecord, 'chapter'>;
}

export interface NPCLoreTopic {
  id: string;
  title: string;
  tale: string;
  completeObjectiveId?: string;
  storyDiscovery?: Omit<StoryDiscovery, 'chapter'>;
}

export type NPCDialogueGesture = 'idle' | 'wave' | 'shrug' | 'talk' | 'nod' | 'point';

export interface NPCVoiceFileMap {
  intro: string;
  greeting?: string;
  lines?: string[];
  lore?: string;
  choiceReply?: string;
}

export interface NPCData {
  id: string;
  name: string;
  title: string;
  area: AreaId;
  position: [number, number, number];
  shirtColor: number;
  hatColor?: number;
  skinColor: number;
  dialogueSequence: string[];
  choices?: DialogueChoice[];
  loreTopics?: NPCLoreTopic[];
  questIdToCheck?: number;
  objectiveOnTalk?: string;
  storyUnlock?: Omit<StoryDiscovery, 'chapter'>;
  phoneNumber?: string;
  personality?: string;
  voiceProfile?: NPCVoiceProfile;
  voiceFile?: string;
  voiceFiles?: NPCVoiceFileMap;
  greetingLine?: string;
  townGossip?: TownGossipEntry;
  schedule?: NPCScheduleSlot[];
  phoneCallScript?: NPCPhoneCallScript;
}

export type InteractiveType =
  | 'tap'
  | 'pipe'
  | 'pump'
  | 'tank'
  | 'valve'
  | 'reservoir'
  | 'well'
  | 'grove_shrine'
  | 'lore_plaque'
  | 'notebook'
  | 'sample_point'
  | 'noticeboard'
  | 'bench'
  | 'crate'
  | 'speed_arena'
  | 'door'
  | 'rebuild_site'
  | 'wildlife_shelter';

export interface InteractiveObject {
  id: string;
  name: string;
  type: InteractiveType;
  area: AreaId;
  position: [number, number, number];
  status: 'damaged' | 'working' | 'repaired' | 'collected';
  prompt: string;
  puzzleType?: 'pipe_connect' | 'valve_config' | 'pump_calibrate' | 'water_filter' | 'reservoir_dist';
  requiredMissionId?: number;
  noteContent?: { id: string; title: string; text: string };
  buildingInteriorId?: string;
}

export interface BuildingInteriorDef {
  id: string;
  name: string;
  area: AreaId;
  doorPos: [number, number, number];
  exitSpawnPos: [number, number, number];
  roomSize: [number, number, number];
  wallColor: number;
  floorColor: number;
  description: string;
  residentNpcId?: string;
  props: Array<{
    kind: 'desk' | 'bed' | 'shelf' | 'medical_bed' | 'workbench' | 'table' | 'radio' | 'water_jar';
    offset: [number, number, number];
    color?: number;
  }>;
}

export interface TimeAbilityState {
  timeStopActive: boolean;
  timeStopRemainingSec: number;
  timeStopCooldownSec: number;
  reverseTimeActive: boolean;
  reverseTimeCooldownSec: number;
  snapshotSecondsAvailable: number;
}

export type RaceMode =
  | 'championship'
  | 'city_sprint'
  | 'circuit'
  | 'time_trial'
  | 'elimination'
  | 'duel'
  | 'team_relay'
  | 'battle_spectrum'
  | 'speed_survival';

export type RaceTrackId =
  | 'speed_dome'
  | 'aqualand_city'
  | 'riverbank_sprint'
  | 'forest_speedway'
  | 'mountain_rush'
  | 'neon_velocity';

export type SpeedsterId =
  | 'tobi'
  | 'sonic'
  | 'flash'
  | 'reverse_flash'
  | 'superman'
  | 'quicksilver'
  | 'dash'
  | 'makkari';

export type BattleAbilityId =
  | 'turbo_burst'
  | 'energy_shield'
  | 'time_stop'
  | 'reverse_time'
  | 'phase_dash'
  | 'energy_pulse'
  | 'rival_draft';

export interface SpeedsterRacerProfile {
  id: SpeedsterId;
  name: string;
  title: string;
  primaryColor: number;
  accentColor: number;
  trailHex: string;
  baseMaxMph: number;
  acceleration: number;
  cornering: number;
  styleTag: string;
}

export interface RaceParticipantHud {
  id: SpeedsterId;
  name: string;
  trailHex: string;
  rank: number;
  lap: number;
  totalLaps: number;
  speedMph: number;
  progressPct: number;
  finished: boolean;
  finishTimeSec?: number;
  stepUpActive?: boolean;
  shieldActive?: boolean;
}

export type RaceCameraView = 'first_person' | 'player' | 'side';

export interface RaceHudState {
  active: boolean;
  phase: 'idle' | 'countdown' | 'racing' | 'finished';
  cameraView: RaceCameraView;
  countdownValue: number;
  trackId: RaceTrackId;
  trackName: string;
  mode: RaceMode;
  elapsedTimeSec: number;
  currentLap: number;
  totalLaps: number;
  playerRank: number;
  totalRacers: number;
  playerSpeedMph: number;
  stepUpCooldownSec: number;
  stepUpRemainingSec: number;
  stepUpActive: boolean;
  flightLockedHoursRemaining: number;
  abilityCooldowns: Record<BattleAbilityId, number>;
  participants: RaceParticipantHud[];
  winnerName?: string;
}

export interface RaceBestRecord {
  trackId: RaceTrackId;
  bestTimeSec: number;
  bestRank: number;
  wins: number;
}

export interface CallHistoryRecord {
  id: string;
  phoneNumber: string;
  contactName: string;
  npcId?: string;
  status: 'answered' | 'busy' | 'asleep' | 'unknown';
  timestamp: number;
  summary: string;
}

export interface PhonePhoto {
  id: string;
  title: string;
  districtLabel: string;
  timestamp: number;
  dataUrl: string;
}

export interface PhoneSettings {
  pinEnabled: boolean;
  pinCode: string;
  ringtone: 'classic' | 'chime' | 'turbo';
  newsNotifications: boolean;
  emergencyAlerts: boolean;
  weatherAlerts: boolean;
}

export interface CatastrophicStrikeReport {
  id: string;
  district: AreaId;
  districtLabel: string;
  damagedStructuresCount: number;
  totalStructuresInZone: number;
  evacuatedCount: number;
  respondersDispatched: string[];
  timestamp: number;
}

export type EmergenDisasterType = 'tsunami' | 'fire' | 'acid_rain' | 'robbery';

export interface EmergenDisasterReport {
  id: string;
  type: EmergenDisasterType;
  district: AreaId;
  districtLabel: string;
  damagedStructuresCount: number;
  totalStructuresInZone: number;
  evacuatedCount: number;
  spawnedRobbersCount?: number;
  respondersDispatched: string[];
  summary: string;
  timestamp: number;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
  icon: string;
}

export interface ChallengeBestRecord {
  challengeId: ChallengeId;
  bestTimeSec: number;
  bestScore: number;
  medal: MedalRank;
}

export interface WaterSimulationState {
  communitySupplyPct: number; // 0-100
  waterQualityPct: number; // 0-100
  reservoirCapacityLiters: number; // max 10000
  reservoirStoredLiters: number;
  leakLossPerMin: number;
  flowRestoredPerMin: number;
  samplesCollected: number;
  samplesTestedClean: number;
}

export interface GameSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  mouseSensitivity: number;
  cameraFov: number;
  cameraDistance: number;
  graphicsQuality: 'low' | 'medium' | 'high';
  shadowsEnabled: boolean;
  subtitlesEnabled: boolean;
  dialogueTextSize: 'small' | 'medium' | 'large';
  maxSpeedLimitMph?: number; // 200..2500 MPH (default 2000)
  keyBindings: KeyBindings;
}

export interface GameSaveData {
  version: number;
  slotId?: number;
  gameMode: GameMode;
  currentChapter: ChapterId;
  currentMissionId: number;
  restorationPoints: number;
  waterSim: WaterSimulationState;
  pipesRepairedCount: number;
  puzzlesSolvedCount: number;
  collectiblesFoundCount: number;
  playerPos: [number, number, number];
  timeOfDay: number; // 0..24 hours
  weather: WeatherType;
  inventory: InventoryItem[];
  missions: Mission[];
  unlockedAreas: AreaId[];
  repairedObjectIds: string[];
  collectedIds: string[];
  talkedNpcIds: string[];
  greetedNpcIds?: string[];
  playerChoices: PlayerChoiceRecord[];
  discoveries: StoryDiscovery[];
  achievements: Achievement[];
  settings: GameSettings;
  storyCompleted: boolean;
  endingId?: EndingId;
  timestamp: number;
  callHistory?: CallHistoryRecord[];
  phoneSettings?: PhoneSettings;
  flightLockedUntilHour?: number;
  raceRecords?: Partial<Record<RaceTrackId, RaceBestRecord>>;
}
