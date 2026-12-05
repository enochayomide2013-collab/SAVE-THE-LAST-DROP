import {
  AreaId,
  BuildingInteriorDef,
  NPCScheduleSlot,
  NPCVoiceFileMap,
  NPCVoiceProfile,
  NPCPhoneCallScript,
  RaceTrackId,
  SpeedsterId,
  SpeedsterRacerProfile,
  TownGossipEntry,
} from '../types';

export interface AreaMetadata {
  id: AreaId;
  name: string;
  shortDesc: string;
  center: [number, number, number];
  radius: number;
  color: string;
}

export const AREA_METADATA: Record<AreaId, AreaMetadata> = {
  village_centre: {
    id: 'village_centre',
    name: 'Aqualand Village Centre',
    shortDesc: 'Central square, Elder Adebayo’s courtyard, Bank & Sonic Speed Dome.',
    center: [0, 0, -4],
    radius: 22,
    color: '#0ea5e9',
  },
  market_quarter: {
    id: 'market_quarter',
    name: 'Oja Market Quarter',
    shortDesc: 'Bustling stalls, Master Emeka’s forge, Pa Bayo’s pavilion & Borehole.',
    center: [30, 0, 12],
    radius: 22,
    color: '#f59e0b',
  },
  riverbank: {
    id: 'riverbank',
    name: 'Riverbank Crossing',
    shortDesc: 'Timber bridge, Farmer Musa’s vegetable plots & burst river feeder line.',
    center: [-22, 0, 5],
    radius: 18,
    color: '#10b981',
  },
  west_orchard: {
    id: 'west_orchard',
    name: 'West Bank Clinic & School',
    shortDesc: 'Health Post, Primary School, Amina’s mango grove & Kunle’s Workshop.',
    center: [-52, 0, 6],
    radius: 24,
    color: '#22c55e',
  },
  water_station: {
    id: 'water_station',
    name: 'Water Treatment Station',
    shortDesc: 'Main distribution pump, multi-stage filtration tanks & supply depot.',
    center: [20, 0, -22],
    radius: 18,
    color: '#2563eb',
  },
  forest_trail: {
    id: 'forest_trail',
    name: 'Northern Forest Trail',
    shortDesc: 'Shaded canopy trail, Underground Valve Junction & Elder’s Hidden Grove.',
    center: [2, 0, 32],
    radius: 22,
    color: '#15803d',
  },
  hilltop_reservoir: {
    id: 'hilltop_reservoir',
    name: 'Hilltop Reservoir',
    shortDesc: 'High-elevation stone catchment terraces & gravity distribution tanks.',
    center: [0, 6, -64],
    radius: 22,
    color: '#0284c7',
  },
  savanna_outpost: {
    id: 'savanna_outpost',
    name: 'Savanna Wildlife Outpost',
    shortDesc: 'Acacia plains, Ranger Binta’s station, bushfire lines & big cats.',
    center: [72, 0, 10],
    radius: 26,
    color: '#ea580c',
  },
  river_delta: {
    id: 'river_delta',
    name: 'River Delta Wetlands',
    shortDesc: 'Tidal marshes, Fisherman Jamil’s pier & stone fish-ladder weirs.',
    center: [-38, 0, 88],
    radius: 26,
    color: '#0891b2',
  },
  windmill_valley: {
    id: 'windmill_valley',
    name: 'Windmill Valley',
    shortDesc: 'Breezy limestone plateau with renewable wind-powered aquifer pumps.',
    center: [-62, 4, -58],
    radius: 24,
    color: '#8b5cf6',
  },
  fishermans_haven: {
    id: 'fishermans_haven',
    name: "Fisherman's Haven",
    shortDesc: 'Southern harbour docks, boat slips & Captain Tunde’s disappearing catch mystery.',
    center: [-24, 0, 114],
    radius: 22,
    color: '#06b6d4',
  },
  greenfields: {
    id: 'greenfields',
    name: 'Greenfields Agricultural Belt',
    shortDesc: 'Solar irrigation greenhouses & Dr. Zainab’s Forgotten Harvest canals.',
    center: [54, 0, -48],
    radius: 22,
    color: '#84cc16',
  },
  highland_ridge: {
    id: 'highland_ridge',
    name: 'Highland Ridge Overlook',
    shortDesc: 'Misty eastern ridge, ancient Brass Bell tower & Elder Kofi’s mountain spring.',
    center: [66, 5, -74],
    radius: 22,
    color: '#6366f1',
  },
};

export const BUILDING_INTERIORS: BuildingInteriorDef[] = [
  {
    id: 'interior_village_hall',
    name: 'Aqualand Council & Clinic Room',
    area: 'village_centre',
    doorPos: [-7.5, 0, -10.2],
    exitSpawnPos: [-7.5, 0, -7.8],
    roomSize: [11, 4.2, 9],
    wallColor: 0xfef3c7,
    floorColor: 0xb45309,
    description: 'Clean council chamber housing Aqualand water ledgers, radio console, and emergency first-aid beds.',
    residentNpcId: 'elder_adebayo',
    props: [
      { kind: 'desk', offset: [0, 0, -2.5], color: 0x78350f },
      { kind: 'radio', offset: [-3.5, 0, -2.8], color: 0x1e293b },
      { kind: 'shelf', offset: [3.6, 0, -2.9], color: 0x92400e },
      { kind: 'water_jar', offset: [-3.6, 0, 1.8], color: 0x0ea5e9 },
    ],
  },
  {
    id: 'interior_kunle_workshop',
    name: "Grandfather Kunle's Workshop",
    area: 'west_orchard',
    doorPos: [-60, 0, -12.6],
    exitSpawnPos: [-60, 0, -10.2],
    roomSize: [10, 4.0, 9],
    wallColor: 0xe2e8f0,
    floorColor: 0x64748b,
    description: 'Stone engineering studio filled with pipe blueprints, brass gauges, and Grandfather Kunle’s workbench.',
    props: [
      { kind: 'workbench', offset: [0, 0, -2.6], color: 0x78350f },
      { kind: 'shelf', offset: [-3.4, 0, -2.8], color: 0x475569 },
      { kind: 'table', offset: [2.8, 0, 1.0], color: 0x92400e },
      { kind: 'bed', offset: [3.2, 0, -2.2], color: 0x1d4ed8 },
    ],
  },
  {
    id: 'interior_water_control',
    name: 'Treatment Station Control Room',
    area: 'water_station',
    doorPos: [14.5, 0, -23.4],
    exitSpawnPos: [14.5, 0, -20.8],
    roomSize: [10, 4.2, 8.5],
    wallColor: 0xdbeafe,
    floorColor: 0x334155,
    description: 'Hydro-telemetry room monitoring Aqualand flow sensors, emergency sirens, and dispatch relays.',
    residentNpcId: 'technician_chioma',
    props: [
      { kind: 'desk', offset: [-1.5, 0, -2.4], color: 0x1e293b },
      { kind: 'radio', offset: [2.5, 0, -2.4], color: 0x0f172a },
      { kind: 'water_jar', offset: [3.2, 0, 1.5], color: 0x38bdf8 },
    ],
  },
  {
    id: 'interior_health_post',
    name: 'West Bank Health Post Interior',
    area: 'west_orchard',
    doorPos: [-48, 0, -8.2],
    exitSpawnPos: [-48, 0, -5.8],
    roomSize: [10, 4.0, 8.5],
    wallColor: 0xf8fafc,
    floorColor: 0x0d9488,
    description: 'Bright sterile village clinic where Nurse Funke stores purified drinking water and medical kits.',
    residentNpcId: 'nurse_funke',
    props: [
      { kind: 'medical_bed', offset: [-3.0, 0, -2.0], color: 0xffffff },
      { kind: 'medical_bed', offset: [3.0, 0, -2.0], color: 0xffffff },
      { kind: 'desk', offset: [0, 0, -2.5], color: 0x0f766e },
      { kind: 'water_jar', offset: [-3.2, 0, 2.0], color: 0x06b6d4 },
    ],
  },
  {
    id: 'interior_harbor_house',
    name: "Captain Tunde's Boathouse",
    area: 'fishermans_haven',
    doorPos: [-25, 0, 111.5],
    exitSpawnPos: [-25, 0, 108.5],
    roomSize: [10, 3.8, 8.5],
    wallColor: 0xe0f2fe,
    floorColor: 0x78350f,
    description: 'Timber waterfront cabin holding harbor tide charts, fishing nets, and salinity testing logs.',
    residentNpcId: 'captain_tunde',
    props: [
      { kind: 'table', offset: [0, 0, -1.8], color: 0x92400e },
      { kind: 'bed', offset: [-3.2, 0, -2.2], color: 0x0284c7 },
      { kind: 'radio', offset: [3.0, 0, -2.4], color: 0x1e293b },
    ],
  },
  {
    id: 'interior_highland_tower',
    name: 'Highland Bell Observatory',
    area: 'highland_ridge',
    doorPos: [65, 5, -77.5],
    exitSpawnPos: [65, 5, -74.8],
    roomSize: [9.5, 4.2, 8.5],
    wallColor: 0xede9fe,
    floorColor: 0x475569,
    description: 'Stone overlook housing mountain barometer scrolls and the bronze resonance weights of the Highland Bell.',
    residentNpcId: 'elder_kofi',
    props: [
      { kind: 'desk', offset: [0, 0, -2.2], color: 0x5b21b6 },
      { kind: 'shelf', offset: [-3.0, 0, -2.5], color: 0x78350f },
      { kind: 'water_jar', offset: [2.8, 0, 1.4], color: 0x6366f1 },
    ],
  },
];

export const SPEEDSTER_PROFILES: SpeedsterRacerProfile[] = [
  {
    id: 'tobi',
    name: 'Tobi (Player)',
    title: 'Hydro-Speedster of Aqualand',
    primaryColor: 0x0ea5e9,
    accentColor: 0xfacc15,
    trailHex: '#38bdf8',
    baseMaxMph: 2900,
    acceleration: 1.0,
    cornering: 1.04,
    styleTag: 'Step Up +300 MPH & Battle Spectrum',
  },
  {
    id: 'sonic',
    name: 'Sonic',
    title: 'Blue Blur Hedgehog',
    primaryColor: 0x1d4ed8,
    accentColor: 0xfef08a,
    trailHex: '#3b82f6',
    baseMaxMph: 2980,
    acceleration: 1.05,
    cornering: 1.08,
    styleTag: 'Spin-Dash Cornering',
  },
  {
    id: 'flash',
    name: 'The Flash',
    title: 'Scarlet Speedster',
    primaryColor: 0xdc2626,
    accentColor: 0xfacc15,
    trailHex: '#ef4444',
    baseMaxMph: 3000,
    acceleration: 1.04,
    cornering: 1.02,
    styleTag: 'Speed Force Lightning',
  },
  {
    id: 'reverse_flash',
    name: 'Reverse Flash',
    title: 'Negative Speedster',
    primaryColor: 0xeab308,
    accentColor: 0xdc2626,
    trailHex: '#facc15',
    baseMaxMph: 3010,
    acceleration: 1.06,
    cornering: 0.99,
    styleTag: 'Aggressive Slipstream',
  },
  {
    id: 'superman',
    name: 'Superman',
    title: 'Man of Steel',
    primaryColor: 0x1e40af,
    accentColor: 0xef4444,
    trailHex: '#60a5fa',
    baseMaxMph: 2990,
    acceleration: 0.98,
    cornering: 0.97,
    styleTag: 'Heavy Straightaway Thrust',
  },
  {
    id: 'quicksilver',
    name: 'Quicksilver',
    title: 'Silver Velocity',
    primaryColor: 0x94a3b8,
    accentColor: 0x38bdf8,
    trailHex: '#cbd5e1',
    baseMaxMph: 2960,
    acceleration: 1.03,
    cornering: 1.05,
    styleTag: 'Rapid Burst Acceleration',
  },
  {
    id: 'dash',
    name: 'Dash',
    title: 'Hyper Kid Sprinter',
    primaryColor: 0xef4444,
    accentColor: 0x111827,
    trailHex: '#fb923c',
    baseMaxMph: 2940,
    acceleration: 1.07,
    cornering: 1.06,
    styleTag: 'Nimble Zigzag Agility',
  },
  {
    id: 'makkari',
    name: 'Makkari',
    title: 'Cosmic Mach Runner',
    primaryColor: 0x991b1b,
    accentColor: 0xfde047,
    trailHex: '#f43f5e',
    baseMaxMph: 2995,
    acceleration: 1.04,
    cornering: 1.04,
    styleTag: 'Sonic Boom Shockwave',
  },
];

export interface RaceTrackDef {
  id: RaceTrackId;
  name: string;
  subtitle: string;
  defaultLaps: number;
  trackWidth: number;
  surfaceColor: number;
  accentColor: number;
  waypoints: [number, number, number][];
}

export const RACE_TRACKS: RaceTrackDef[] = [
  {
    id: 'speed_dome',
    name: 'Aqualand Sonic Speed Dome',
    subtitle: 'Pro banked championship oval right beside Village Centre.',
    defaultLaps: 3,
    trackWidth: 16,
    surfaceColor: 0x0f172a,
    accentColor: 0x38bdf8,
    waypoints: [
      [0, 0, -24],
      [34, 0, -22],
      [48, 0, -6],
      [34, 0, 12],
      [0, 0, 14],
      [-34, 0, 12],
      [-48, 0, -6],
      [-34, 0, -22],
    ],
  },
  {
    id: 'aqualand_city',
    name: 'Aqualand City Circuit',
    subtitle: 'High-speed street loop linking Village Square, Oja Market & Water Station.',
    defaultLaps: 2,
    trackWidth: 15,
    surfaceColor: 0x1e293b,
    accentColor: 0xf59e0b,
    waypoints: [
      [0, 0, -10],
      [26, 0, -16],
      [42, 0, 4],
      [32, 0, 24],
      [4, 0, 26],
      [-16, 0, 12],
      [-14, 0, -10],
    ],
  },
  {
    id: 'riverbank_sprint',
    name: 'Riverbank Bridge Sprint',
    subtitle: 'Fast straightaways & river bends through West Orchard and Delta flats.',
    defaultLaps: 2,
    trackWidth: 15,
    surfaceColor: 0x064e3b,
    accentColor: 0x10b981,
    waypoints: [
      [-18, 0, -8],
      [-48, 0, -10],
      [-58, 0, 14],
      [-36, 0, 34],
      [-14, 0, 24],
    ],
  },
  {
    id: 'forest_speedway',
    name: 'Forest Trail Speedway',
    subtitle: 'Technical slalom through sunlit northern canopy & limestone curves.',
    defaultLaps: 2,
    trackWidth: 14,
    surfaceColor: 0x14532d,
    accentColor: 0x4ade80,
    waypoints: [
      [0, 0, 16],
      [18, 0, 28],
      [14, 0, 50],
      [-8, 0, 56],
      [-16, 0, 34],
    ],
  },
  {
    id: 'mountain_rush',
    name: 'Mountain Reservoir Rush',
    subtitle: 'High-elevation circuit sweeping Hilltop Reservoir, Greenfields & Highland Ridge.',
    defaultLaps: 2,
    trackWidth: 15,
    surfaceColor: 0x312e81,
    accentColor: 0x818cf8,
    waypoints: [
      [0, 5, -58],
      [38, 3, -58],
      [62, 5, -74],
      [36, 4, -88],
      [-28, 3, -72],
    ],
  },
  {
    id: 'neon_velocity',
    name: 'Neon Velocity Super-Loop',
    subtitle: 'Grand Aqualand stadium megatrack built for 3,200+ MPH Step Up duels.',
    defaultLaps: 3,
    trackWidth: 18,
    surfaceColor: 0x090d16,
    accentColor: 0xf43f5e,
    waypoints: [
      [0, 0, -32],
      [56, 0, -28],
      [78, 0, 6],
      [48, 0, 42],
      [0, 0, 48],
      [-48, 0, 38],
      [-74, 0, 2],
      [-52, 0, -28],
    ],
  },
];

export interface WildlifeSpec {
  id: string;
  species: 'lion' | 'tiger' | 'antelope' | 'snake';
  name: string;
  area: AreaId;
  homePos: [number, number, number];
  patrolRadius: number;
  primaryColor: number;
  accentColor: number;
}

export const WILDLIFE_SPECS: WildlifeSpec[] = [
  { id: 'wild_lion_1', species: 'lion', name: 'Savanna Lion', area: 'savanna_outpost', homePos: [68, 0, 18], patrolRadius: 9, primaryColor: 0xd97706, accentColor: 0x78350f },
  { id: 'wild_lion_2', species: 'lion', name: 'Lioness', area: 'savanna_outpost', homePos: [80, 0, 4], patrolRadius: 10, primaryColor: 0xf59e0b, accentColor: 0x92400e },
  { id: 'wild_antelope_1', species: 'antelope', name: 'Gazelle Antelope', area: 'savanna_outpost', homePos: [62, 0, -4], patrolRadius: 11, primaryColor: 0xb45309, accentColor: 0xfef3c7 },
  { id: 'wild_antelope_2', species: 'antelope', name: 'Greenfields Antelope', area: 'greenfields', homePos: [48, 0, -38], patrolRadius: 9, primaryColor: 0xc2410c, accentColor: 0xfde68a },
  { id: 'wild_tiger_1', species: 'tiger', name: 'Highland Forest Tiger', area: 'forest_trail', homePos: [16, 0, 42], patrolRadius: 8, primaryColor: 0xea580c, accentColor: 0x18181b },
  { id: 'wild_snake_1', species: 'snake', name: 'Delta Emerald Python', area: 'river_delta', homePos: [-32, 0, 82], patrolRadius: 7, primaryColor: 0x15803d, accentColor: 0xa3e635 },
];

export interface NPCEnrichment {
  phoneNumber: string;
  personality: string;
  voiceProfile: NPCVoiceProfile;
  voiceFile: string;
  voiceFiles: NPCVoiceFileMap;
  greetingLine: string;
  townGossip: TownGossipEntry;
  schedule: NPCScheduleSlot[];
  phoneCallScript: NPCPhoneCallScript;
}

export const NPC_ENRICHMENT_MAP: Record<string, NPCEnrichment> = {
  elder_adebayo: {
    phoneNumber: '080-1001',
    personality: 'Warm, wise, patient elder who guards Aqualand’s oral history.',
    voiceProfile: { pitch: 0.78, rate: 0.88, timbre: 'elder_sage' },
    voiceFile: '/audio/voices/elder_adebayo.wav',
    voiceFiles: {
      intro: '/audio/voices/elder_adebayo.wav',
      greeting: '/audio/voices/elder_adebayo.wav',
    },
    greetingLine: 'Peace and cool breezes to you, Tobi! Always a joy to see a young engineer walking our square.',
    townGossip: {
      id: 'gossip_adebayo_1',
      title: 'Elder Adebayo’s Morning Tea Secret',
      detail: 'They say Pa Bayo still sneaks ginger-hibiscus tea onto the Noticeboard bench before dawn so early workers find a warm surprise!',
      rewardPoints: 25,
    },
    schedule: [
      { startHour: 22, endHour: 6, activity: 'sleep', indoorBuildingId: 'interior_village_hall' },
      { startHour: 6, endHour: 13, activity: 'work' },
      { startHour: 13, endHour: 14, activity: 'lunch' },
      { startHour: 14, endHour: 22, activity: 'socialize' },
    ],
    phoneCallScript: {
      greeting: 'Ah, Tobi! You caught me spinning an old 1974 highlife vinyl record in my study!',
      topicPrompt: 'Never mind council ledgers on the phone—how is your afternoon treating you?',
      asleepLine: 'Elder Adebayo has turned off his turntable and is resting inside the Council Hall (10 PM – 6 AM).',
      busyLine: 'Elder Adebayo is flipping a dusty record sleeve; call back in a minute!',
      phoneOnlyLines: [
        'I just found my old 1974 vinyl LP of West Coast brass highlife—the horn solo in track three still gives me goosebumps!',
        'My secret for weekend plantain porridge? A pinch of roasted nutmeg right before you take the pot off the embers.',
        'Sometimes at dusk I sit on the upper balcony with binoculars just watching swifts weave circles above the rooftops.',
      ],
      replies: [
        { label: 'Ask about his vinyl collection', response: 'Over sixty LPs wrapped in brown linen sleeves! Drop by Sunday evening and I will play my favorite brass track for you.', rewardPoints: 15 },
        { label: 'Swap favorite evening snacks', response: 'Roasted groundnuts and cold hibiscus soda beat fancy pastries any day of the week!', rewardPoints: 10 },
      ],
    },
  },
  shopkeeper_ngozi: {
    phoneNumber: '080-1002',
    personality: 'Energetic, generous market leader who knows every rumor in town.',
    voiceProfile: { pitch: 1.18, rate: 1.03, timbre: 'warm_alto' },
    voiceFile: '/audio/voices/shopkeeper_ngozi.wav',
    voiceFiles: {
      intro: '/audio/voices/shopkeeper_ngozi.wav',
      greeting: '/audio/voices/shopkeeper_ngozi.wav',
    },
    greetingLine: 'Tobi my dear! You are moving fast today—come catch your breath and tell me how the pipes are treating you!',
    townGossip: {
      id: 'gossip_ngozi_1',
      title: 'Oja Market Chili Contest',
      detail: 'Word around the spice stalls is that Master Emeka challenged Farmer Musa to a roasted-yam and pepper stew cook-off this Friday!',
      rewardPoints: 25,
    },
    schedule: [
      { startHour: 23, endHour: 6, activity: 'sleep' },
      { startHour: 6, endHour: 18, activity: 'work' },
      { startHour: 18, endHour: 23, activity: 'socialize' },
    ],
    phoneCallScript: {
      greeting: 'Hey Tobi! Wait, let me lower the kitchen radio—I am testing a brand-new honey-cinnamon puff-puff glaze!',
      topicPrompt: 'No shop talk on this call—I am strictly off the clock right now!',
      asleepLine: 'Mama Ngozi is tucked in for the night after baking pastries. She wakes at 6 AM!',
      busyLine: 'Hold on—my kitchen timer is buzzing! Ring me right back!',
      phoneOnlyLines: [
        'My green parrot Koko learned how to mimic the bicycle bell outside—half the street turns around when he whistles!',
        'I spent two hours sorting my indigo and gold Ankara cloth bolts by sunset colors just for the joy of it.',
        'If you ever need a study break, I keep a secret tin of cardamom butter cookies hidden behind my recipe books.',
      ],
      replies: [
        { label: 'Ask what Koko the parrot learned', response: 'Yesterday Koko tried singing a ringtone melody—he nailed the first three notes and squawked on the fourth!', rewardPoints: 15 },
        { label: 'Request her puff-puff secret', response: 'Warm yeast dough, a tiny grate of fresh nutmeg, and never rush the rising bowl!', rewardPoints: 10 },
      ],
    },
  },
  student_kemi: {
    phoneNumber: '080-1003',
    personality: 'Curious, bright student carrying waterproof notebooks everywhere.',
    voiceProfile: { pitch: 1.38, rate: 1.08, timbre: 'bright_youth' },
    voiceFile: '/audio/voices/student_kemi.wav',
    voiceFiles: {
      intro: '/audio/voices/student_kemi.wav',
      greeting: '/audio/voices/student_kemi.wav',
    },
    greetingLine: 'Hi Tobi!! I clocked your supersonic wake on my stopwatch—you are faster than lightning!',
    townGossip: {
      id: 'gossip_kemi_1',
      title: 'Mystery Speedster Footprints',
      detail: 'Two classmates swore they saw golden lightning bolts near the Speed Dome before dawn—turns out Reverse Flash was scoping the banked corners!',
      rewardPoints: 25,
    },
    schedule: [
      { startHour: 21, endHour: 6, activity: 'sleep' },
      { startHour: 6, endHour: 15, activity: 'work' },
      { startHour: 15, endHour: 21, activity: 'socialize' },
    ],
    phoneCallScript: {
      greeting: 'Oh awesome, Tobi! You called right as I finished folding my seventy-fourth paper origami crane!',
      topicPrompt: 'Guess what constellation our astronomy club spotted last night?',
      asleepLine: 'Kemi’s phone is on bedtime mode while she sleeps (9 PM – 6 AM).',
      busyLine: 'Kemi is tuning her acoustic guitar at club rehearsal right now!',
      phoneOnlyLines: [
        'I borrowed a brass camping telescope for Friday—Jupiter’s four moons looked like tiny silver beads lined up in a row!',
        'I have been teaching myself bar chords on a borrowed acoustic guitar, though my left thumb still complains after ten minutes.',
        'My little cousin bet me I could not fold 100 origami cranes before Friday—I am on crane number seventy-four already!',
      ],
      replies: [
        { label: 'Ask about stargazing Friday', response: 'Bring warm cocoa if you visit the roof! Saturn’s rings tilt super clearly right around nine o’clock!', rewardPoints: 15 },
        { label: 'Cheer on her guitar practice', response: 'Thanks! Once I master transitions between G and F major I will play a whole campfire set!', rewardPoints: 10 },
      ],
    },
  },
  farmer_musa: {
    phoneNumber: '080-1004',
    personality: 'Grounded, cheerful farmer tuned into the soil and river.',
    voiceProfile: { pitch: 0.86, rate: 0.94, timbre: 'earthy_tenor' },
    voiceFile: '/audio/voices/farmer_musa.wav',
    voiceFiles: {
      intro: '/audio/voices/farmer_musa.wav',
      greeting: '/audio/voices/farmer_musa.wav',
    },
    greetingLine: 'Good day, Tobi! Even the cassava leaves perk up when they feel fresh river breeze coming!',
    townGossip: {
      id: 'gossip_musa_1',
      title: 'The Singing Bullfrog of Riverbank',
      detail: 'Every evening at sunset, a giant green bullfrog under the timber bridge croaks in perfect rhythm with Windmill Valley’s blades!',
      rewardPoints: 25,
    },
    schedule: [
      { startHour: 21, endHour: 5, activity: 'sleep' },
      { startHour: 5, endHour: 17, activity: 'work' },
      { startHour: 17, endHour: 21, activity: 'socialize' },
    ],
    phoneCallScript: {
      greeting: 'Haha, Tobi! Hold on while I blow wood shavings off my pocketknife—carving a chess knight!',
      topicPrompt: 'Got five minutes for a quick phone chat away from chores?',
      asleepLine: 'Farmer Musa turns in early after evening storytelling (9 PM – 5 AM).',
      busyLine: 'Musa is flipping sweet corn over glowing charcoal right now.',
      phoneOnlyLines: [
        'I found a seasoned branch of dark iroko wood last week and have been carving an entire hand-whittled chess set piece by piece.',
        'Nothing beats late-afternoon radio comedy dramas—I laugh so hard my hound starts barking along with the punchlines!',
        'Wait till you taste my roasted sweet corn brushed with salted lime butter—way better than anything from a fancy city cafe.',
      ],
      replies: [
        { label: 'Challenge him to a chess game', response: 'Anytime! Once I finish carving the black queen’s crown I will set up the board on my porch!', rewardPoints: 15 },
        { label: 'Ask about his radio drama', response: 'Episode twelve ends on a cliffhanger about a missing bicycle horn—tune in tonight at seven!', rewardPoints: 10 },
      ],
    },
  },
  technician_chioma: {
    phoneNumber: '080-1005',
    personality: 'Sharp, organized water-systems engineer who loves clean telemetry.',
    voiceProfile: { pitch: 1.12, rate: 1.05, timbre: 'crisp_tech' },
    voiceFile: '/audio/voices/technician_chioma.wav',
    voiceFiles: {
      intro: '/audio/voices/technician_chioma.wav',
      greeting: '/audio/voices/technician_chioma.wav',
    },
    greetingLine: 'Hey Tobi! Telemetry gauges are looking steadier every time you roll through here.',
    townGossip: {
      id: 'gossip_chioma_1',
      title: 'Late-Night Valve Hum',
      detail: 'On quiet nights when pressure hits 76 PSI, the east manifold whistles an exact C-major chord—your grandfather tuned it like a flute!',
      rewardPoints: 25,
    },
    schedule: [
      { startHour: 23, endHour: 6, activity: 'sleep', indoorBuildingId: 'interior_water_control' },
      { startHour: 6, endHour: 20, activity: 'work' },
      { startHour: 20, endHour: 23, activity: 'socialize' },
    ],
    phoneCallScript: {
      greeting: 'Hey Tobi! Perfect timing—I finally got my 1984 analog synthesizer keyboard humming cleanly!',
      topicPrompt: 'Off-duty call only! Want to hear about my vintage keyboard restoration?',
      asleepLine: 'Chioma has headphones on and is sleeping off-shift until 6 AM.',
      busyLine: 'Chioma is soldering a capacitor onto an old wristwatch—ring again in a bit!',
      phoneOnlyLines: [
        'I rescued an old 1984 analog synth from an attic box—replaced two cracked keys and now its bassline sounds like thunder!',
        'My weekend hobby is fixing broken mechanical wristwatches with jewelers’ tweezers; tiny brass gears calm my brain right down.',
        'Every Sunday night I brew spiced ginger coffee and try beating my own record on giant 15x15 logic grid puzzles.',
      ],
      replies: [
        { label: 'Ask to hear her synth track', response: 'Sending a crisp bassline arpeggio down the phone mic—listen to that warm analog wobble!', rewardPoints: 15 },
        { label: 'Talk vintage watch restoration', response: 'Wait until you see the 1968 diver watch I polished—glowing green hands and zero battery needed!', rewardPoints: 15 },
      ],
    },
  },
  volunteer_chidi: {
    phoneNumber: '080-1006',
    personality: 'Upbeat outdoorsman clearing trails and planting watershed trees.',
    voiceProfile: { pitch: 0.98, rate: 1.04, timbre: 'steady_volunteer' },
    voiceFile: '/audio/voices/volunteer_chidi.wav',
    voiceFiles: {
      intro: '/audio/voices/volunteer_chidi.wav',
      greeting: '/audio/voices/volunteer_chidi.wav',
    },
    greetingLine: 'Yo Tobi! Fresh shade, bird calls, and clear trails—what a morning in the northern woods!',
    townGossip: {
      id: 'gossip_chidi_1',
      title: 'Trail Runner’s Shortcut',
      detail: 'Word is Quicksilver tried jogging the Forest Trail yesterday and still paused to admire the mango trees near Iya Tunde’s grove!',
      rewardPoints: 25,
    },
    schedule: [
      { startHour: 22, endHour: 6, activity: 'sleep' },
      { startHour: 6, endHour: 18, activity: 'patrol' },
      { startHour: 18, endHour: 22, activity: 'socialize' },
    ],
    phoneCallScript: {
      greeting: 'Yo Tobi! Caught me sketching hornbills with vine charcoal on my backpack pad!',
      topicPrompt: 'Phone break! What are you up to right now?',
      asleepLine: 'Chidi is zipped into his hammock snoozing until sunrise (10 PM – 6 AM).',
      busyLine: 'Chidi is roasting spiced cashews over his pocket camp stove!',
      phoneOnlyLines: [
        'Two yellow-billed hornbills perched ten feet away while I sketched them in charcoal—didn’t even flinch when I turned the page!',
        'My signature camp snack is pan-toasted cashews tossed in sea salt, dried chili flakes, and a drop of wild honey.',
        'Every Saturday dusk a few of us gather by the crossroads with djembe drums and improvise syncopated rhythms.',
      ],
      replies: [
        { label: 'Ask for his toasted cashew recipe', response: 'Low flame only! Keep shaking the pan so the honey caramelizes instead of smoking!', rewardPoints: 15 },
      ],
    },
  },
  pa_bayo: {
    phoneNumber: '080-1007',
    personality: 'Poetic historian with a warm chuckle and deep storyteller cadence.',
    voiceProfile: { pitch: 0.74, rate: 0.86, timbre: 'deep_historian' },
    voiceFile: '/audio/voices/pa_bayo.wav',
    voiceFiles: {
      intro: '/audio/voices/pa_bayo.wav',
      greeting: '/audio/voices/pa_bayo.wav',
    },
    greetingLine: 'Blessings, young Tobi! Come stand a moment—every hurried step still needs a listening heart.',
    townGossip: {
      id: 'gossip_bayo_1',
      title: 'The Hidden Timepiece Carving',
      detail: 'Elder Adebayo won’t admit it, but he and your grandfather hid a brass sundial stone behind the Palaver Pavilion back in 1986.',
      rewardPoints: 25,
    },
    schedule: [
      { startHour: 21, endHour: 7, activity: 'sleep' },
      { startHour: 7, endHour: 21, activity: 'socialize' },
    ],
    phoneCallScript: {
      greeting: 'Ah, my friend! You rang right as I dipped my bamboo pen into walnut calligraphy ink!',
      topicPrompt: 'Would you care for a light-hearted poem or an odd trivia note?',
      asleepLine: 'Pa Bayo rests warmly indoors from 9 PM until 7 AM.',
      busyLine: 'Pa Bayo is polishing his antique brass compass collection.',
      phoneOnlyLines: [
        'I keep seven antique pocket compasses in a velvet cigar box—three of them still point north faster than modern glass.',
        'Here is a silly limerick I scribbled this morning: "A swift-footed tailor named Fred, stitched lightning right onto his thread!"',
        'Back in my youth I played palm-wine acoustic guitar at courtyard weddings until my fingertips glowed warm.',
      ],
      replies: [
        { label: 'Ask for another rhyme', response: '"Though wind may outrace the bright kite, a steady warm laugh wins the night!"', rewardPoints: 15 },
      ],
    },
  },
  blacksmith_emeka: {
    phoneNumber: '080-1008',
    personality: 'Booming, proud craftsman who speaks straight from the forge.',
    voiceProfile: { pitch: 0.68, rate: 0.96, timbre: 'heavy_forge' },
    voiceFile: '/audio/voices/blacksmith_emeka.wav',
    voiceFiles: {
      intro: '/audio/voices/blacksmith_emeka.wav',
      greeting: '/audio/voices/blacksmith_emeka.wav',
    },
    greetingLine: 'Haha! Look at Aqualand’s fastest wrench-turner! Good iron and strong water flow together, my friend!',
    townGossip: {
      id: 'gossip_emeka_1',
      title: 'Spark-Forged Trophy',
      detail: 'Master Emeka is secretly hammering a gleaming brass Speedster Crown for whoever wins the Aqualand Championship at the Speed Dome!',
      rewardPoints: 30,
    },
    schedule: [
      { startHour: 22, endHour: 6, activity: 'sleep' },
      { startHour: 6, endHour: 19, activity: 'work' },
      { startHour: 19, endHour: 22, activity: 'socialize' },
    ],
    phoneCallScript: {
      greeting: 'HAHA! Tobi! Hold on—dusting flour off my knuckles! Today I am baking bread, not bending iron!',
      topicPrompt: 'Believe it or not, blacksmiths make the crustiest weekend bakers!',
      asleepLine: 'Emeka is snoring louder than bellows until 6 AM!',
      busyLine: 'Pulling a bubbling sourdough loaf out of the stone oven—hang on!',
      phoneOnlyLines: [
        'People see my anvil and never guess my Sunday passion is baking crispy garlic-rosemary sourdough loaves!',
        'I am teaching my nephew how to whittle spinning wooden tops that balance on a ceramic plate for three minutes straight.',
        'Twenty years ago I won the district arm-wrestling belt twice—still keep it hanging beside my spice rack!',
      ],
      replies: [
        { label: 'Reserve a warm sourdough loaf', response: 'Saved a crusty corner loaf wrapped in linen towel with your name on it!', rewardPoints: 15 },
      ],
    },
  },
  nurse_funke: {
    phoneNumber: '080-1009',
    personality: 'Compassionate, calm nurse dedicated to village family health.',
    voiceProfile: { pitch: 1.2, rate: 0.95, timbre: 'calm_healer' },
    voiceFile: '/audio/voices/nurse_funke.wav',
    voiceFiles: {
      intro: '/audio/voices/nurse_funke.wav',
      greeting: '/audio/voices/nurse_funke.wav',
    },
    greetingLine: 'Hello Tobi! Seeing clean water reach the clinic courtyard lifted every mother’s smile today.',
    townGossip: {
      id: 'gossip_funke_1',
      title: 'Midnight Ambulance Shortcut',
      detail: 'Our clinic driver says Kemi mapped out the flattest gravel lane behind the mango grove so emergency carts never hit potholes.',
      rewardPoints: 25,
    },
    schedule: [
      { startHour: 23, endHour: 6, activity: 'sleep', indoorBuildingId: 'interior_health_post' },
      { startHour: 6, endHour: 20, activity: 'work' },
      { startHour: 20, endHour: 23, activity: 'socialize' },
    ],
    phoneCallScript: {
      greeting: 'Oh hello Tobi! I am sitting on my porch with a cup of mint tea listening to a mystery audiobook.',
      topicPrompt: 'Taking a quiet breather—how is your day unwinding?',
      asleepLine: 'Nurse Funke is resting off-shift inside her apartment until 6 AM.',
      busyLine: 'Nurse Funke is trimming tiny bonsai herb pots on her kitchen sill.',
      phoneOnlyLines: [
        'I started growing miniature bonsai basil and lemongrass in teacups—my whole windowsill smells like summer rain!',
        'I knit bright teal-and-ochre striped scarves every winter; half the neighborhood wears one without realizing I made them.',
        'My favorite evening ritual is curling up with a rainy-day detective mystery audiobook and warm ginger biscuits.',
      ],
      replies: [
        { label: 'Guess who the audiobook culprit is', response: 'I swear it is the quiet clockmaker in chapter four—nobody notices the missing key!', rewardPoints: 15 },
      ],
    },
  },
  headmaster_bello: {
    phoneNumber: '080-1010',
    personality: 'Thoughtful educator proud of his students and Aqualand’s heritage.',
    voiceProfile: { pitch: 0.88, rate: 0.92, timbre: 'refined_scholar' },
    voiceFile: '/audio/voices/headmaster_bello.wav',
    voiceFiles: {
      intro: '/audio/voices/headmaster_bello.wav',
      greeting: '/audio/voices/headmaster_bello.wav',
    },
    greetingLine: 'Top marks for punctuality, Tobi! Aqualand’s classrooms watch your engineering journey every afternoon.',
    townGossip: {
      id: 'gossip_bello_1',
      title: 'Chalkboard Speed Equations',
      detail: 'Yesterday three fifth-graders spent recess calculating how many seconds it takes you to sprint from the School gate to Highland Ridge at 2,500 MPH!',
      rewardPoints: 25,
    },
    schedule: [
      { startHour: 22, endHour: 6, activity: 'sleep' },
      { startHour: 6, endHour: 16, activity: 'work' },
      { startHour: 16, endHour: 22, activity: 'socialize' },
    ],
    phoneCallScript: {
      greeting: 'Good evening, Tobi! You caught me stuck on 14-Across in the Sunday crossword puzzle!',
      topicPrompt: 'Quick riddle break—what is a seven-letter word for a joyful echo?',
      asleepLine: 'Headmaster Bello turns in with a paperback novel from 10 PM to 6 AM.',
      busyLine: 'Headmaster Bello is cleaning fountain pen nibs with warm water!',
      phoneOnlyLines: [
        'I collect vintage fountain pens with turquoise ink—writing letters by hand slows thoughts down to a pleasant stroll.',
        'Last month I entered a regional crossword tournament and lost only because I misspelled "onomatopoeia" by one vowel!',
        'Cardamom-infused black tea in a clay mug is the single finest companion for rainy afternoon reading.',
      ],
      replies: [
        { label: 'Suggest a crossword word', response: '"CHORUS!" Wait—that fits the corner vowel perfectly! You just saved my puzzle streak!', rewardPoints: 15 },
      ],
    },
  },
  orchard_amina: {
    phoneNumber: '080-1011',
    personality: 'Gentle botanist with sweet humor and green-thumb wisdom.',
    voiceProfile: { pitch: 1.24, rate: 1.01, timbre: 'orchard_alto' },
    voiceFile: '/audio/voices/orchard_amina.wav',
    voiceFiles: {
      intro: '/audio/voices/orchard_amina.wav',
      greeting: '/audio/voices/orchard_amina.wav',
    },
    greetingLine: 'Salaam, Tobi! Have a fresh sunrise mango smell for your troubles today!',
    townGossip: {
      id: 'gossip_amina_1',
      title: 'The Golden Mango Graft',
      detail: 'Amina says the oldest mango tree behind Kunle’s workshop only blooms twice when clean groundwater reaches its roots at sunrise!',
      rewardPoints: 25,
    },
    schedule: [
      { startHour: 21, endHour: 6, activity: 'sleep' },
      { startHour: 6, endHour: 18, activity: 'work' },
      { startHour: 18, endHour: 21, activity: 'socialize' },
    ],
    phoneCallScript: {
      greeting: 'Salaam, Tobi! Look—well, listen—I am mixing watercolor paint with rainwater to sketch wildflowers!',
      topicPrompt: 'No work chatter on this call! Just petals, bees, and sunny afternoon stories.',
      asleepLine: 'Amina is fast asleep under her quilt until 6 AM bird-song.',
      busyLine: 'Amina is bottling golden blossom honey right now!',
      phoneOnlyLines: [
        'I keep an illustrated notebook pressing dried hibiscus and marigold petals between cotton sheets like tiny stained glass.',
        'Watching honeybees do their figure-eight waggle dance outside the hive beats any television show hands down.',
        'Last week I painted three watercolor postcards of dragonflies resting on lily pads—remind me to mail you one!',
      ],
      replies: [
        { label: 'Ask for a dragonfly postcard', response: 'Tucking the sapphire-blue dragonfly card into an envelope for you tonight!', rewardPoints: 15 },
      ],
    },
  },
  iya_tunde: {
    phoneNumber: '080-1012',
    personality: 'Serene, poetic grove guardian whose voice carries calm authority.',
    voiceProfile: { pitch: 0.96, rate: 0.84, timbre: 'mystic_elder' },
    voiceFile: '/audio/voices/iya_tunde.wav',
    voiceFiles: {
      intro: '/audio/voices/iya_tunde.wav',
      greeting: '/audio/voices/iya_tunde.wav',
    },
    greetingLine: 'Walk gently, Tobi. Even your supersonic wind parts politely around these ancient neem roots.',
    townGossip: {
      id: 'gossip_tunde_1',
      title: 'Whispering Fireflies',
      detail: 'When Time Stop freezes the rain at midnight, villagers say golden fireflies drift around the Hidden Grove Shrine as if thanking its guardian.',
      rewardPoints: 30,
    },
    schedule: [
      { startHour: 23, endHour: 5, activity: 'sleep' },
      { startHour: 5, endHour: 23, activity: 'work' },
    ],
    phoneCallScript: {
      greeting: 'Peace to your ear, Tobi. I am tying indigo cloth knots for adire tie-dye patterns this afternoon.',
      topicPrompt: 'What song is the wind humming in your corner of town?',
      asleepLine: 'Iya Tunde rests quietly beneath starlight past 11 PM.',
      busyLine: 'Iya Tunde is baking spiced millet shortbread over clay coals.',
      phoneOnlyLines: [
        'True indigo dye turns green in the air before shifting midnight blue—watching fabric transform feels like quiet magic.',
        'At night I can recognize four different owls around my roof simply by the musical interval between their calls.',
        'My grandmother taught me to bake crisp millet shortbread dusted with roasted fennel seeds—melts right on the tongue.',
      ],
      replies: [
        { label: 'Ask about indigo tie-dye patterns', response: 'Spiral twists make spiral galaxies; folded squares paint crisp geometric diamonds!', rewardPoints: 15 },
      ],
    },
  },
  ranger_binta: {
    phoneNumber: '080-1013',
    personality: 'Decisive, fearless wildlife commander quick on emergency comms.',
    voiceProfile: { pitch: 1.05, rate: 1.09, timbre: 'command_warden' },
    voiceFile: '/audio/voices/ranger_binta.wav',
    voiceFiles: {
      intro: '/audio/voices/ranger_binta.wav',
      greeting: '/audio/voices/ranger_binta.wav',
    },
    greetingLine: 'Copy that, Tobi! Eyes sharp out here on the savanna—lions and wind are both moving fast today!',
    townGossip: {
      id: 'gossip_binta_1',
      title: 'Superman Overflight Sighting',
      detail: 'Ranger Binta spotted Superman racing low across the savanna yesterday—stopping mid-air just to guide two stray antelopes away from thorns!',
      rewardPoints: 25,
    },
    schedule: [
      { startHour: 1, endHour: 5, activity: 'sleep' },
      { startHour: 5, endHour: 24, activity: 'patrol' },
    ],
    phoneCallScript: {
      greeting: 'Haha, Tobi! Off-duty line! Wait while I toss a bright orange frisbee for my rescue pup Kora!',
      topicPrompt: 'Strictly non-emergency chat right now—how is life outside the suit?',
      asleepLine: 'Ranger Binta catches four hours of sleep between 1 AM and 5 AM.',
      busyLine: 'Wait one—pulling burnt marshmallows off a camp skewer!',
      phoneOnlyLines: [
        'My rescue pup Kora just learned how to catch a frisbee mid-backflip—she looked way cooler than she meant to!',
        'Out here under zero streetlights, the Milky Way stretches bright enough to cast faint shadows on white canvas tents.',
        'Whenever we camp out late, I bake skillet ginger snaps on cast iron—crunchy edges, chewy spiced center!',
      ],
      replies: [
        { label: 'Give Kora a virtual ear scratch', response: 'She heard your voice on speakerphone and wagged so hard she knocked over my thermos!', rewardPoints: 20 },
      ],
    },
  },
  fisherman_jamil: {
    phoneNumber: '080-1014',
    personality: 'Jovial, salt-sprayed delta skipper with hearty laughter.',
    voiceProfile: { pitch: 0.8, rate: 0.97, timbre: 'coastal_baritone' },
    voiceFile: '/audio/voices/fisherman_jamil.wav',
    voiceFiles: {
      intro: '/audio/voices/fisherman_jamil.wav',
      greeting: '/audio/voices/fisherman_jamil.wav',
    },
    greetingLine: 'Ahoy Tobi! Look at those silver mullet jumping—clean river water makes the whole delta dance!',
    townGossip: {
      id: 'gossip_jamil_1',
      title: 'Captain Tunde’s Compass Bet',
      detail: 'Jamil swears Captain Tunde south at Fisherman’s Haven once raced a delta canoe against an ostrich—and only lost because his hat blew off!',
      rewardPoints: 25,
    },
    schedule: [
      { startHour: 22, endHour: 5, activity: 'sleep' },
      { startHour: 5, endHour: 19, activity: 'work' },
      { startHour: 19, endHour: 22, activity: 'socialize' },
    ],
    phoneCallScript: {
      greeting: 'Ahoy Tobi! Putting down my pocket woodplane—I am building tiny toy sailboats for village kids!',
      topicPrompt: 'Got a spare moment to swap tall cloud stories?',
      asleepLine: 'Jamil’s porch lantern is dark until 5 AM morning coffee.',
      busyLine: 'Sanding a miniature cedar hull on the porch—call me in a moment!',
      phoneOnlyLines: [
        'I carve palm-sized cedar sailboats with white cotton sails so little kids can race them across courtyard rain puddles.',
        'Every dusk I strum an old three-string gourd lute on my porch steps while dragonflies hover over the reeds.',
        'Once I watched an anvil cloud roll past shaped exactly like a giant turtle wearing a sailor cap—cross my heart!',
      ],
      replies: [
        { label: 'Reserve a mini sailboat', response: 'Carving a bright blue hull with yellow lightning stripes just for your desk!', rewardPoints: 15 },
      ],
    },
  },
  miller_zaynab: {
    phoneNumber: '080-1015',
    personality: 'Inventive high-altitude turbine engineer full of brisk enthusiasm.',
    voiceProfile: { pitch: 1.15, rate: 1.07, timbre: 'windmill_tenor' },
    voiceFile: '/audio/voices/miller_zaynab.wav',
    voiceFiles: {
      intro: '/audio/voices/miller_zaynab.wav',
      greeting: '/audio/voices/miller_zaynab.wav',
    },
    greetingLine: 'Tobi! Feel that mountain tailwind? Free kilowatt-hours driving every clean drop downhill!',
    townGossip: {
      id: 'gossip_zaynab_1',
      title: 'Sonic’s Windmill Dare',
      detail: 'Zaynab laughed watching Dash and Sonic argue whether Windmill Valley’s blades spin faster than a tornado spin-dash!',
      rewardPoints: 25,
    },
    schedule: [
      { startHour: 22, endHour: 6, activity: 'sleep' },
      { startHour: 6, endHour: 22, activity: 'work' },
    ],
    phoneCallScript: {
      greeting: 'Hey Tobi! Caught me mid-flight—literally launching miniature balsa-wood gliders off the cliff breeze!',
      topicPrompt: 'Guess how far my record paper-thin glider flew today?',
      asleepLine: 'Zaynab clocks out at 10 PM to catch up on sci-fi paperbacks.',
      busyLine: 'Setting up double-six domino tiles on my kitchen table!',
      phoneOnlyLines: [
        'My latest balsa-wood glider caught a warm updraft and circled cleanly for forty-two seconds before landing on my boot!',
        'I keep an entire shoebox of glassy white quartz pebbles polished smooth by mountain hailstorms.',
        'Do not challenge me to double-six dominoes unless you like losing—I have gone nineteen evenings undefeated!',
      ],
      replies: [
        { label: 'Ask for glider wing tips', response: 'Dihedral angle! Tilt both wingtips up three degrees and the glider steers itself level!', rewardPoints: 15 },
      ],
    },
  },
  captain_tunde: {
    phoneNumber: '080-1016',
    personality: 'Weathered, kind-hearted harbor captain who reads tides like poetry.',
    voiceProfile: { pitch: 0.72, rate: 0.91, timbre: 'harbor_bass' },
    voiceFile: '/audio/voices/captain_tunde.wav',
    voiceFiles: {
      intro: '/audio/voices/captain_tunde.wav',
      greeting: '/audio/voices/captain_tunde.wav',
    },
    greetingLine: 'Welcome down to Fisherman’s Haven, Tobi! Hear the harbor bell? Even the gulls waited to greet you!',
    townGossip: {
      id: 'gossip_captain_tunde',
      title: 'The Moonlight Harbor Lantern',
      detail: 'Old sailors say when harbor salinity stays clean, silver schools illuminate the pier pilings under full moonlight like liquid stars.',
      rewardPoints: 30,
    },
    schedule: [
      { startHour: 22, endHour: 5, activity: 'sleep', indoorBuildingId: 'interior_harbor_house' },
      { startHour: 5, endHour: 19, activity: 'work' },
      { startHour: 19, endHour: 22, activity: 'socialize' },
    ],
    phoneCallScript: {
      greeting: 'Ahoy, Tobi lad! Just pulling a toasted coconut-vanilla loaf out of my tiny cabin oven!',
      topicPrompt: 'No ship business today—just harmonica tunes and sailor knots!',
      asleepLine: 'Captain Tunde is fast asleep in his hammock until 5 AM.',
      busyLine: 'Braiding an ornamental monkey-fist knot onto a brass keychain!',
      phoneOnlyLines: [
        'Whenever calm evenings roll in, I play brass harmonica sea shanties on my porch while pelicans bob along outside.',
        'I tie intricate braided sailor knots into colorful keychains—zero glue, just forty years of rope muscle memory.',
        'My secret galley dessert is warm coconut-vanilla pound cake toasted crisp with salted butter on both sides.',
      ],
      replies: [
        { label: 'Ask for a knotted keychain', response: 'Already braiding one in bright ocean teal and sunshine yellow for you!', rewardPoints: 20 },
      ],
    },
  },
  dr_zainab: {
    phoneNumber: '080-1017',
    personality: 'Precision agronomist blending solar greenhouses with heritage seeds.',
    voiceProfile: { pitch: 1.22, rate: 1.02, timbre: 'agronomist_alto' },
    voiceFile: '/audio/voices/dr_zainab.wav',
    voiceFiles: {
      intro: '/audio/voices/dr_zainab.wav',
      greeting: '/audio/voices/dr_zainab.wav',
    },
    greetingLine: 'Greetings, Tobi! Our solar greenhouse misting nozzles are finally singing a steady rhythm!',
    townGossip: {
      id: 'gossip_dr_zainab',
      title: 'The Forgotten Heirloom Seeds',
      detail: 'Grandfather Kunle sealed heirloom millet seeds inside a dry ceramic jar under Greenfields Pump #2 so Aqualand would never lose its harvest!',
      rewardPoints: 30,
    },
    schedule: [
      { startHour: 22, endHour: 6, activity: 'sleep' },
      { startHour: 6, endHour: 19, activity: 'work' },
      { startHour: 19, endHour: 22, activity: 'socialize' },
    ],
    phoneCallScript: {
      greeting: 'Hello Tobi! You rang right as I nailed a medium-roast Arabica pour-over at my desk!',
      topicPrompt: 'Break time! Care to talk espresso blends, cacti, or morning sudoku?',
      asleepLine: 'Dr. Zainab rests from 10 PM to 6 AM with zero screen lights.',
      busyLine: 'Watering a tiny prickly pear cactus terrarium on her bookshelf!',
      phoneOnlyLines: [
        'I roast green coffee beans in tiny skillet batches—twenty seconds too long ruins the cherry sweetness, just right sings!',
        'On my living-room shelf sits a glass terrarium of miniature desert cacti that somehow bloom bright pink every March.',
        'Before touching a single email at dawn, I insist on finishing one nine-by-nine sudoku grid in ink without erasing.',
      ],
      replies: [
        { label: 'Ask about her coffee roast trick', response: 'Listen closely for the "first crack" pop, count twelve heartbeats, and dump onto a cold steel tray!', rewardPoints: 20 },
      ],
    },
  },
  elder_kofi: {
    phoneNumber: '080-1018',
    personality: 'Serene, resonant keeper of the mountain Brass Bell at Highland Ridge.',
    voiceProfile: { pitch: 0.76, rate: 0.85, timbre: 'highland_bell' },
    voiceFile: '/audio/voices/elder_kofi.wav',
    voiceFiles: {
      intro: '/audio/voices/elder_kofi.wav',
      greeting: '/audio/voices/elder_kofi.wav',
    },
    greetingLine: 'High winds carry noble hearts upward, Tobi! Stand beside the Highland Bell and look across all thirteen communities.',
    townGossip: {
      id: 'gossip_elder_kofi',
      title: 'Chime of the Mountain Aquifer',
      detail: 'Legend holds that whenever the Highland Brass Bell rings above clear spring water, every farmer from Greenfields to Fisherman’s Haven hears hope in the echo.',
      rewardPoints: 30,
    },
    schedule: [
      { startHour: 21, endHour: 6, activity: 'sleep', indoorBuildingId: 'interior_highland_tower' },
      { startHour: 6, endHour: 21, activity: 'work' },
    ],
    phoneCallScript: {
      greeting: 'Warm greetings, Tobi! I am tuning bamboo-and-brass porch wind chimes up here in the breeze.',
      topicPrompt: 'Would you hear a quiet mountain haiku or my spiced peanut recipe?',
      asleepLine: 'Elder Kofi rests peacefully indoors from 9 PM to 6 AM.',
      busyLine: 'Roasting shelled peanuts with sea salt and clove in a cast-iron skillet.',
      phoneOnlyLines: [
        'I file each copper tube on my porch wind chime until a gust plays an exact pentatonic chord—calmer than any lullaby.',
        'At sunset I write short three-line haiku poems in a pocket leather pad while eagles circle below the clouds.',
        'Toss raw peanuts in a cast-iron skillet with pinch of ground clove and smoked salt—best fireside treat on earth.',
      ],
      replies: [
        { label: 'Hear his newest sunset haiku', response: '"Copper cloud drifts west / Warm peanut scent fills the porch / Distant laughter rings."', rewardPoints: 20 },
      ],
    },
  },
};
