/**
 * Independent Story Progression, Chapter Management & Ending Evaluator
 */
import {
  ChapterId,
  EndingId,
  GameSaveData,
  ChallengeBestRecord,
  ChallengeId,
  MedalRank,
} from '../types';

export interface ChapterMetadata {
  id: ChapterId;
  title: string;
  subtitle: string;
  introHeading: string;
  introCaption: string;
  missionIds: number[];
}

export const CHAPTERS: Record<ChapterId, ChapterMetadata> = {
  1: {
    id: 1,
    title: 'Chapter 1: The Last Drop',
    subtitle: 'Arrival & First Repairs',
    introHeading: 'CHAPTER 1: THE LAST DROP',
    introCaption:
      'Tobi arrives in Aqualand to meet Elder Adebayo, inspect the broken public tap, and uncover the major riverbank leak.',
    missionIds: [1, 2],
  },
  2: {
    id: 2,
    title: 'Chapter 2: Beneath the Surface',
    subtitle: 'Treatment & Forgotten Network',
    introHeading: 'CHAPTER 2: BENEATH THE SURFACE',
    introCaption:
      "Armed with clues about Aqualand's hidden water pipes, Tobi heads to the Water Treatment Station and Forest Trail to restore pumps, filtration, and underground valves.",
    missionIds: [3, 4, 5],
  },
  3: {
    id: 3,
    title: 'Chapter 3: A New Beginning',
    subtitle: 'Hilltop Reservoir & Community Revival',
    introHeading: 'CHAPTER 3: A NEW BEGINNING',
    introCaption:
      'Every repaired line leads upward to the Hilltop Reservoir. Balance the final distribution network and bring clean water back to Aqualand.',
    missionIds: [6, 7],
  },
};

export interface EndingMetadata {
  id: EndingId;
  title: string;
  subtitle: string;
  summary: string;
  cinematicSlides: { heading: string; caption: string }[];
}

export const ENDINGS: Record<EndingId, EndingMetadata> = {
  A: {
    id: 'A',
    title: 'ENDING A — AQUALAND RESTORED',
    subtitle: 'Model Sustainable Water Community',
    summary:
      'Through thorough repairs, careful water conservation decisions, and full filtration restoration, Aqualand thrives with clean, reliable water and a resilient community plan.',
    cinematicSlides: [
      {
        heading: 'Aqualand Thrives Again',
        caption:
          'Crystal-clear water surges from the Hilltop Reservoir through every sealed pipe, filling the public tap and Farmer Musa’s irrigation channels.',
      },
      {
        heading: 'Sustainable Stewardship',
        caption:
          'Elder Adebayo, Chioma, and Mama Ngozi celebrate the community-led maintenance plan inspired by your grandfather’s notes.',
      },
      {
        heading: 'A Lasting Legacy',
        caption:
          '"You restored more than our pipes, Tobi—you taught us how to protect every drop for generations to come."',
      },
    ],
  },
  B: {
    id: 'B',
    title: 'ENDING B — A FRESH START',
    subtitle: 'Main Water Network Operational',
    summary:
      'Aqualand’s main water supply is flowing once more! While a few optional community upgrades and hidden notes remain for later, hope and clean water have returned to the square.',
    cinematicSlides: [
      {
        heading: 'The Square Tap Flows',
        caption:
          'Clean water splashes into the Village Square basin as neighbors gather with buckets and smiles.',
      },
      {
        heading: 'A Fresh Start',
        caption:
          'Technician Chioma notes that a few side lines and upgrades can still be strengthened, and the village pledges to build on your progress.',
      },
    ],
  },
  C: {
    id: 'C',
    title: 'ENDING C — THE WORK CONTINUES',
    subtitle: 'First Steps Toward Recovery',
    summary:
      'The core distribution line is back online, giving Aqualand crucial relief. However, water quality or conservation gaps mean the community still has important restoration work ahead.',
    cinematicSlides: [
      {
        heading: 'Water Returns, Carefully',
        caption:
          'Water begins trickling back into the village tap, bringing immediate relief after months of drought.',
      },
      {
        heading: 'The Work Continues',
        caption:
          'Elder Adebayo encourages everyone to keep testing, conserving, and repairing remaining sections so every drop is truly safe.',
      },
    ],
  },
};

export function evaluateEnding(saveData: GameSaveData): EndingId {
  const { waterSim, missions, restorationPoints, collectiblesFoundCount } = saveData;
  const sideQuestsDone = missions.filter((m) => m.isSideQuest && m.completed).length;
  const supply = waterSim.communitySupplyPct;
  const quality = waterSim.waterQualityPct;

  if (
    supply >= 85 &&
    quality >= 85 &&
    (restorationPoints >= 1450 || sideQuestsDone >= 1 || collectiblesFoundCount >= 2)
  ) {
    return 'A';
  }
  if (supply >= 70 && quality >= 65) {
    return 'B';
  }
  return 'C';
}

export function computeChapterForMission(missionId: number): ChapterId {
  if (missionId <= 2) return 1;
  if (missionId <= 5) return 2;
  return 3;
}

// Challenge Mode Definitions & Persistence
export interface ChallengeDef {
  id: ChallengeId;
  title: string;
  description: string;
  puzzleType: 'pipe_connect' | 'pump_calibrate' | 'water_filter' | 'reservoir_dist' | 'valve_config';
  goldTimeSec: number;
  silverTimeSec: number;
  bronzeTimeSec: number;
}

export const CHALLENGES: ChallengeDef[] = [
  {
    id: 'timed_pipe',
    title: 'Rapid Pipe Sealing',
    description: 'Align and seal the burst riverbank feeder pipeline before pressure collapses.',
    puzzleType: 'pipe_connect',
    goldTimeSec: 12,
    silverTimeSec: 22,
    bronzeTimeSec: 40,
  },
  {
    id: 'pressure_cal',
    title: 'Pump Pressure Calibration',
    description: 'Balance PSI, flow rate, and voltage trim under station emergency conditions.',
    puzzleType: 'pump_calibrate',
    goldTimeSec: 14,
    silverTimeSec: 25,
    bronzeTimeSec: 45,
  },
  {
    id: 'filtration_rush',
    title: 'Clean Water Filtration Rush',
    description: 'Order all four purification stages rapidly to prevent contaminated outflow.',
    puzzleType: 'water_filter',
    goldTimeSec: 10,
    silverTimeSec: 18,
    bronzeTimeSec: 35,
  },
  {
    id: 'reservoir_balance',
    title: 'Reservoir Overflow Prevention',
    description: 'Balance all three Hilltop Reservoir distribution gates without spilling a drop.',
    puzzleType: 'reservoir_dist',
    goldTimeSec: 16,
    silverTimeSec: 28,
    bronzeTimeSec: 50,
  },
  {
    id: 'conservation_blitz',
    title: 'Underground Valve Conservation',
    description: 'Configure coupled forest bypass valves to zero leakage as fast as possible.',
    puzzleType: 'valve_config',
    goldTimeSec: 15,
    silverTimeSec: 28,
    bronzeTimeSec: 50,
  },
];

const CHALLENGE_STORAGE_KEY = 'SAVE_THE_LAST_DROP_CHALLENGES_V1';

export function loadChallengeRecords(): Record<ChallengeId, ChallengeBestRecord> {
  const empty: Record<ChallengeId, ChallengeBestRecord> = {
    timed_pipe: { challengeId: 'timed_pipe', bestTimeSec: 0, bestScore: 0, medal: 'none' },
    pressure_cal: { challengeId: 'pressure_cal', bestTimeSec: 0, bestScore: 0, medal: 'none' },
    filtration_rush: { challengeId: 'filtration_rush', bestTimeSec: 0, bestScore: 0, medal: 'none' },
    reservoir_balance: { challengeId: 'reservoir_balance', bestTimeSec: 0, bestScore: 0, medal: 'none' },
    conservation_blitz: { challengeId: 'conservation_blitz', bestTimeSec: 0, bestScore: 0, medal: 'none' },
  };
  try {
    const raw = localStorage.getItem(CHALLENGE_STORAGE_KEY);
    if (!raw) return empty;
    return { ...empty, ...JSON.parse(raw) };
  } catch {
    return empty;
  }
}

export function evaluateChallengeMedal(def: ChallengeDef, elapsedSec: number): MedalRank {
  if (elapsedSec <= def.goldTimeSec) return 'gold';
  if (elapsedSec <= def.silverTimeSec) return 'silver';
  if (elapsedSec <= def.bronzeTimeSec) return 'bronze';
  return 'bronze';
}

export function saveChallengeResult(
  def: ChallengeDef,
  elapsedSec: number,
): { medal: MedalRank; score: number; records: Record<ChallengeId, ChallengeBestRecord> } {
  const medal = evaluateChallengeMedal(def, elapsedSec);
  const medalBonus = medal === 'gold' ? 500 : medal === 'silver' ? 300 : 150;
  const score = Math.max(100, Math.round(medalBonus + Math.max(0, 60 - elapsedSec) * 10));
  const records = loadChallengeRecords();
  const prev = records[def.id];
  const medalOrder: Record<MedalRank, number> = { none: 0, bronze: 1, silver: 2, gold: 3 };

  records[def.id] = {
    challengeId: def.id,
    bestTimeSec:
      prev.bestTimeSec === 0 ? elapsedSec : Math.min(prev.bestTimeSec, elapsedSec),
    bestScore: Math.max(prev.bestScore, score),
    medal: medalOrder[medal] >= medalOrder[prev.medal] ? medal : prev.medal,
  };

  try {
    localStorage.setItem(CHALLENGE_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // ignore storage errors
  }

  return { medal, score, records };
}
