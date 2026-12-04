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
  | 'challenge_hub'
  | 'challenge_play'
  | 'cinematic_ending'
  | 'ending'
  | 'exit_screen'
  | 'speed_arena'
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
  | 'windmill_valley';

export type WeatherType = 'clear' | 'cloudy' | 'light_rain' | 'heavy_rain' | 'morning_mist';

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
  category?: 'engineering' | 'village_story';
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
}

export interface EmergencyDisasterEvent {
  id: string;
  title: string;
  district: string;
  type: 'robbery' | 'fire' | 'sluice' | 'turbine' | 'pipe';
  pos: [number, number, number];
  description: string;
  resolved: boolean;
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
  | 'door';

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
  playerChoices: PlayerChoiceRecord[];
  discoveries: StoryDiscovery[];
  achievements: Achievement[];
  settings: GameSettings;
  storyCompleted: boolean;
  endingId?: EndingId;
  timestamp: number;
}
