/**
 * Modular Puzzle Framework for SAVE THE LAST DROP
 * Includes all 5 puzzle types:
 * A: Pipe Connection
 * B: Valve Configuration
 * C: Pump Calibration
 * D: Water Filtration
 * E: Reservoir Distribution
 */

export interface PipeSegment {
  type: 'straight' | 'elbow' | 'tee';
  rotation: number; // 0, 90, 180, 270
  targetRotations: number[]; // valid orientations
}

export interface PipePuzzleState {
  segments: PipeSegment[];
  isSolved: boolean;
  hint: string;
}

export interface ValvePuzzleState {
  valves: number[]; // 0..3 quarter-turns
  linkedPairs: [number, number][]; // turning i also nudges partner for mechanical challenge
  isSolved: boolean;
  hint: string;
}

export interface PumpPuzzleState {
  pressure: number; // 0-100, safe range 70-80
  flow: number; // 0-100, safe range 75-85
  voltageTrim: number; // -10..+10 offset
  isSolved: boolean;
  hint: string;
}

export interface FilterStage {
  id: 'sediment' | 'sand' | 'carbon' | 'uv';
  label: string;
  symbol: string;
  desc: string;
}

export interface FilterPuzzleState {
  stages: FilterStage[];
  correctOrder: FilterStage['id'][];
  isSolved: boolean;
  hint: string;
}

export interface ReservoirPuzzleState {
  inflowLitersPerSec: number; // 120 L/s fixed source
  gates: [number, number, number]; // percentage opening 0..100 for Tank A, B, C
  tankLevels: [number, number, number]; // calculated % fill (target 55..85 each, sum of gates == 100)
  isSolved: boolean;
  hint: string;
}

export function createPipePuzzle(variant: 'tap' | 'river' = 'river'): PipePuzzleState {
  const segments: PipeSegment[] =
    variant === 'tap'
      ? [
          { type: 'straight', rotation: 90, targetRotations: [0, 180] },
          { type: 'elbow', rotation: 180, targetRotations: [0] },
          { type: 'tee', rotation: 270, targetRotations: [0] },
          { type: 'straight', rotation: 90, targetRotations: [0, 180] },
        ]
      : [
          { type: 'straight', rotation: 90, targetRotations: [0, 180] },
          { type: 'elbow', rotation: 90, targetRotations: [0] },
          { type: 'straight', rotation: 90, targetRotations: [0, 180] },
          { type: 'elbow', rotation: 270, targetRotations: [0] },
          { type: 'tee', rotation: 180, targetRotations: [0] },
        ];

  return {
    segments,
    isSolved: false,
    hint: 'Rotate each segment until its flow arrows align green (0° for elbows/tees, horizontal 0° or 180° for straight pipes).',
  };
}

export function rotatePipeSegment(state: PipePuzzleState, idx: number): PipePuzzleState {
  const next = state.segments.map((seg, i) =>
    i === idx ? { ...seg, rotation: (seg.rotation + 90) % 360 } : seg,
  );
  const isSolved = next.every((seg) => seg.targetRotations.includes(seg.rotation));
  return { ...state, segments: next, isSolved };
}

export function createValvePuzzle(): ValvePuzzleState {
  return {
    valves: [2, 1, 3, 2],
    linkedPairs: [
      [0, 1],
      [1, 2],
    ],
    isSolved: false,
    hint: 'Turn valves until all four read Position 0 (OPEN). Note: Turning Valve 1 nudges Valve 2, and Valve 2 nudges Valve 3—balance 1 and 2 before fine-tuning 3 and 4.',
  };
}

export function turnValve(state: ValvePuzzleState, idx: number): ValvePuzzleState {
  const next = [...state.valves];
  next[idx] = (next[idx] + 1) % 4;
  // Deterministic coupling for mechanical realism
  if (idx === 0) next[1] = (next[1] + 1) % 4;
  if (idx === 1) next[2] = (next[2] + 1) % 4;

  const isSolved = next.every((v) => v === 0);
  return { ...state, valves: next, isSolved };
}

export function createPumpPuzzle(): PumpPuzzleState {
  return {
    pressure: 35,
    flow: 25,
    voltageTrim: 0,
    isSolved: false,
    hint: 'Set Pressure between 70–80 PSI and Flow Rate between 75–85 L/min, with Voltage Trim balanced at 0.',
  };
}

export function updatePumpPuzzle(
  state: PumpPuzzleState,
  pressure: number,
  flow: number,
  voltageTrim: number,
): PumpPuzzleState {
  const effectivePressure = pressure + voltageTrim;
  const isSolved =
    effectivePressure >= 70 &&
    effectivePressure <= 80 &&
    flow >= 75 &&
    flow <= 85 &&
    Math.abs(voltageTrim) <= 2;
  return { ...state, pressure, flow, voltageTrim, isSolved };
}

export function createFilterPuzzle(): FilterPuzzleState {
  const stages: FilterStage[] = [
    { id: 'uv', label: 'UV Sterilizer', symbol: '☀', desc: 'Neutralizes bacteria & pathogens' },
    { id: 'sand', label: 'Fine Sand Bed', symbol: '▒', desc: 'Captures suspended silt particles' },
    { id: 'sediment', label: 'Coarse Sediment', symbol: '▓', desc: 'Traps leaves, gravel & heavy debris' },
    { id: 'carbon', label: 'Activated Carbon', symbol: '◆', desc: 'Removes odors, chemicals & toxins' },
  ];
  return {
    stages,
    correctOrder: ['sediment', 'sand', 'carbon', 'uv'],
    isSolved: false,
    hint: 'Filter from largest debris to microscopic purification: Coarse Sediment → Fine Sand → Activated Carbon → UV Sterilizer.',
  };
}

export function moveFilterStage(
  state: FilterPuzzleState,
  fromIdx: number,
  toIdx: number,
): FilterPuzzleState {
  const next = [...state.stages];
  const [moved] = next.splice(fromIdx, 1);
  next.splice(toIdx, 0, moved);
  const isSolved = next.every((st, i) => st.id === state.correctOrder[i]);
  return { ...state, stages: next, isSolved };
}

export function createReservoirPuzzle(): ReservoirPuzzleState {
  const gates: [number, number, number] = [60, 20, 20];
  return computeReservoirState(gates);
}

function computeReservoirState(gates: [number, number, number]): ReservoirPuzzleState {
  // Tank A capacity: small (1.2x sensitivity), Tank B: standard (1.0x), Tank C: large (0.85x)
  const totalGate = Math.max(1, gates[0] + gates[1] + gates[2]);
  const shareA = (gates[0] / totalGate) * 100;
  const shareB = (gates[1] / totalGate) * 100;
  const shareC = (gates[2] / totalGate) * 100;

  // Map shares onto tank fill % (if totalGate != 100, overflow/underflow pressure shifts)
  const pressureScale = totalGate / 100;
  const levelA = Math.round(shareA * 2.1 * pressureScale);
  const levelB = Math.round(shareB * 2.0 * pressureScale);
  const levelC = Math.round(shareC * 1.9 * pressureScale);
  const tankLevels: [number, number, number] = [levelA, levelB, levelC];

  const isSolved =
    totalGate >= 95 &&
    totalGate <= 105 &&
    tankLevels.every((lvl) => lvl >= 55 && lvl <= 85);

  return {
    inflowLitersPerSec: 120,
    gates,
    tankLevels,
    isSolved,
    hint: 'Keep Total Gate Opening near 100% (95%–105%) and distribute roughly 30–36% to each tank so all three sit safely in the 55%–85% green zone.',
  };
}

export function updateReservoirGate(
  state: ReservoirPuzzleState,
  tankIdx: 0 | 1 | 2,
  value: number,
): ReservoirPuzzleState {
  const gates: [number, number, number] = [...state.gates] as [number, number, number];
  gates[tankIdx] = value;
  return computeReservoirState(gates);
}
