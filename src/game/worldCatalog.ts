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
      greeting: 'Ah, Tobi! Calling from your handheld comm? Good signal from the Village Square!',
      topicPrompt: 'What report do you have for the Council today?',
      asleepLine: 'Elder Adebayo is resting inside the Council Hall right now (10 PM – 6 AM). Try calling at sunrise!',
      busyLine: 'Elder Adebayo is speaking with market representatives; leave word and call back shortly.',
      replies: [
        { label: 'Share water pressure status', response: 'Wonderful news, Tobi! Keep those lines balanced and everyone will toast with cool spring water.', rewardPoints: 15 },
        { label: 'Ask for Aqualand weather advice', response: 'Look toward the Highland Ridge clouds—if mist gathers above the bell tower, evening rains will fill our cisterns!', rewardPoints: 10 },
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
      greeting: 'Tobi! Mama Ngozi here—holding the receiver between stacking fresh plantains!',
      topicPrompt: 'Need supplies or a pulse check on Oja Market?',
      asleepLine: 'Mama Ngozi has locked up her stall for the night. She opens right at 6 AM!',
      busyLine: 'Hold on—three customers at the counter! Call me right back in two minutes!',
      replies: [
        { label: 'Check spare gaskets stock', response: 'I kept two extra brass O-rings tucked behind the palm oil jars just in case you need them!', rewardPoints: 15 },
        { label: 'Ask about market safety', response: 'Tell Police patrol we appreciate them watching the bank corner—everyone feels safer when you dash past!', rewardPoints: 10 },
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
      greeting: 'Hello? Tobi! Awesome! Wait till the science club hears I actually have your number!',
      topicPrompt: 'Are we logging water liters or testing Sonic Speed Dome laps?',
      asleepLine: 'Kemi’s phone is on silent while she sleeps for morning classes (9 PM – 6 AM).',
      busyLine: 'Kemi is presenting her rainfall chart in Headmaster Bello’s class right now!',
      replies: [
        { label: 'Give her clean sample data', response: 'Whoa—98% clarity readings! Putting that straight at the top of my science poster!', rewardPoints: 15 },
        { label: 'Invite her to watch a Speed Dome race', response: 'No way! I am bringing binoculars to the front bleachers!', rewardPoints: 10 },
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
      greeting: 'Tobi! Calling from the fields—had to wipe red earth off my thumb to tap answer!',
      topicPrompt: 'How is the river level looking from town?',
      asleepLine: 'Farmer Musa turns in early after sunset chores (9 PM – 5 AM).',
      busyLine: 'Farmer Musa is hauling irrigation hoses down the furrow right now.',
      replies: [
        { label: 'Report repaired feeder pressure', response: 'Water is already glistening in the irrigation ditch! God bless your engineering hands!', rewardPoints: 15 },
        { label: 'Ask about Greenfields canal', response: 'Dr. Zainab east of here says her solar greenhouses are begging for extra pressure too!', rewardPoints: 10 },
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
      greeting: 'Treatment Station Control—Chioma speaking. Go ahead, Tobi!',
      topicPrompt: 'Need remote PSI telemetry or pump diagnostics?',
      asleepLine: 'Chioma is off-shift sleeping at the station bunk until 6 AM.',
      busyLine: 'Chioma is flushing Sediment Stage 2 right now—ping her again in a minute!',
      replies: [
        { label: 'Request pressure log check', response: 'All downstream mains reading steady green—no cavitation detected!', rewardPoints: 15 },
        { label: 'Coordinate emergency sprinkler surge', response: 'Redirecting 15% reserve head toward Savanna & Market hydrants right now.', rewardPoints: 15 },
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
      greeting: 'Chidi here from the canopy trail! Reception is surprisingly crisp up under the neem trees.',
      topicPrompt: 'Spotted anything moving along the north forest?',
      asleepLine: 'Chidi is camping quietly until morning light (10 PM – 6 AM).',
      busyLine: 'Chidi is clearing fallen branches off the bypass culvert!',
      replies: [
        { label: 'Ask about Tiger sightings', response: 'Spotted stripes near the far north boulders—keep clear or use Time Stop if it gets startled!', rewardPoints: 15 },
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
      greeting: 'Ah, my telephone rings! Welcome to Pa Bayo’s Pavilion line, Tobi.',
      topicPrompt: 'Are you chasing fresh history or old Aqualand melodies?',
      asleepLine: 'Pa Bayo rests warmly indoors from 9 PM until 7 AM.',
      busyLine: 'Pa Bayo is reciting founding verses to market children.',
      replies: [
        { label: 'Ask for an inspiring proverb', response: '"A river does not rush past the thirsty pebble; it carries life to the furthest root."', rewardPoints: 15 },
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
      greeting: 'CLANG! Hold on—putting down my tongs! Master Emeka speaking, Tobi!',
      topicPrompt: 'Need custom flanges or a status word from Oja Market?',
      asleepLine: 'The forge embers are banked for the night (10 PM – 6 AM).',
      busyLine: 'Hammering glowing pipe collars—shout louder or call back in a second!',
      replies: [
        { label: 'Order backup brass sleeves', response: 'Consider them forged and cooling in oil right now!', rewardPoints: 15 },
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
      greeting: 'West Bank Health Post, Nurse Funke speaking. Everything alright out there, Tobi?',
      topicPrompt: 'Are there any injuries or emergency dispatches we should prep for?',
      asleepLine: 'Nurse Funke is resting between night shifts inside the Health Post.',
      busyLine: 'Nurse Funke is checking pediatric hydration charts right now.',
      replies: [
        { label: 'Confirm clear clinic water safety', response: 'Zero waterborne alerts this week—you saved this whole wing, Tobi!', rewardPoints: 15 },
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
      greeting: 'Aqualand Primary School office—Headmaster Bello speaking.',
      topicPrompt: 'Calling to encourage our Young Water Stewards?',
      asleepLine: 'School gates are locked for the evening until 6 AM.',
      busyLine: 'Headmaster Bello is leading morning assembly!',
      replies: [
        { label: 'Share engineering tip for students', response: 'Writing "Every drop counts twice when metered cleanly" right on the front chalkboard!', rewardPoints: 15 },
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
      greeting: 'Hello Tobi! Calling from beneath the west orchard canopy!',
      topicPrompt: 'Checking on the groves or Kunle’s old workshop?',
      asleepLine: 'Amina is asleep for the night—her orchard wakes with the birds at 6 AM.',
      busyLine: 'Amina is pruning high mango branches!',
      replies: [
        { label: 'Promise drip-line irrigation check', response: 'May the harvest double this season, Tobi!', rewardPoints: 15 },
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
      greeting: 'Peace to you, Tobi. Even out here in the Hidden Grove, your voice reaches clearly.',
      topicPrompt: 'Does the village heart need calming herbs or spring clarity?',
      asleepLine: 'Iya Tunde meditates silently past 11 PM.',
      busyLine: 'Iya Tunde is steeping neem leaves by the limestone spring.',
      replies: [
        { label: 'Ask about forest spring clarity', response: 'Cool, mineral-bright, and humming beneath the roots.', rewardPoints: 15 },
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
      greeting: 'Savanna Command—Ranger Binta on the radio. Status check, Tobi!',
      topicPrompt: 'Tracking bushfire embers or displaced big cats?',
      asleepLine: 'Ranger Binta catches four hours of shut-eye between 1 AM and 5 AM patrols.',
      busyLine: 'Wait one—herding zebras and antelopes away from a dry brush line!',
      replies: [
        { label: 'Dispatch water sprinkler pressure', response: 'Spray pressure locked in! Thanks for backing up the eastern reserve!', rewardPoints: 20 },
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
      greeting: 'Ahoy! Jamil here on the Delta Pier—can you hear the river gulls behind me?',
      topicPrompt: 'Sluice checks or southern harbor updates?',
      asleepLine: 'Jamil’s boat lantern is out for the night until 5 AM tide.',
      busyLine: 'Pulling in tidal traps right now—call me in two minutes!',
      replies: [
        { label: 'Check delta turbidity', response: 'Clear enough to count pebbles four feet down!', rewardPoints: 15 },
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
      greeting: 'Windmill Ridge Station—Zaynab here! Loud breeze up here today!',
      topicPrompt: 'How is our gravity head holding down in the square?',
      asleepLine: 'Zaynab clocks out at 10 PM when mountain winds settle.',
      busyLine: 'Adjusting turbine blade pitch—one moment!',
      replies: [
        { label: 'Sync turbine reserve feed', response: 'Engaging secondary rotor—Aqualand pressure boosted!', rewardPoints: 15 },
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
      greeting: 'Harbor Pier Radio—Captain Tunde speaking! Fair winds to you, Tobi!',
      topicPrompt: 'Tracking our disappearing catch or pier pipeline?',
      asleepLine: 'Captain Tunde is asleep in the Boathouse until dawn tide (5 AM).',
      busyLine: 'Mooring the supply skiff against harbor chop!',
      replies: [
        { label: 'Report coastal filter clearance', response: 'Harbor brine diverted! Already spotting silver perch swimming back under the docks!', rewardPoints: 20 },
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
      greeting: 'Greenfields Agritech Lab—Dr. Zainab speaking. How goes the district line, Tobi?',
      topicPrompt: 'Need soil moisture metrics or canal gate telemetry?',
      asleepLine: 'Dr. Zainab rests from 10 PM to 6 AM while greenhouse timers run overnight.',
      busyLine: 'Calibrating hydroponic nutrient sensors!',
      replies: [
        { label: 'Confirm drip canal balance', response: 'Greenhouse yields projected up 40% this season!', rewardPoints: 20 },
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
      greeting: 'Highland Ridge Observatory—Elder Kofi speaking above the mist.',
      topicPrompt: 'Checking barometric rain clouds or the ancient Brass Bell?',
      asleepLine: 'Elder Kofi rests quietly inside the stone observatory from 9 PM to 6 AM.',
      busyLine: 'Inspecting the bell’s bronze clapper chain right now.',
      replies: [
        { label: 'Ring signal for clear weather', response: 'Sounding one clear highland chime across the valley—safe travels, Speedster!', rewardPoints: 20 },
      ],
    },
  },
};
