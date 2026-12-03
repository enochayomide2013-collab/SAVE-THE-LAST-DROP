/**
 * Modular Puzzle Modal Component — Supports all 5 Engineering Puzzles + Optional Hints
 */
import React, { useEffect, useState } from 'react';
import { X, Wrench, CheckCircle, RotateCw, HelpCircle } from 'lucide-react';
import { InteractiveObject } from '../types';
import {
  createPipePuzzle,
  rotatePipeSegment,
  createValvePuzzle,
  turnValve,
  createPumpPuzzle,
  updatePumpPuzzle,
  createFilterPuzzle,
  moveFilterStage,
  createReservoirPuzzle,
  updateReservoirGate,
  PipePuzzleState,
  ValvePuzzleState,
  PumpPuzzleState,
  FilterPuzzleState,
  ReservoirPuzzleState,
} from '../game/puzzlesLogic';
import { soundManager } from '../audio/soundManager';

interface PuzzleModalProps {
  object: InteractiveObject;
  challengeInfo?: {
    title: string;
    elapsedSec: number;
    goldTimeSec: number;
    silverTimeSec: number;
  };
  onSuccess: () => void;
  onClose: () => void;
}

export const PuzzleModal: React.FC<PuzzleModalProps> = ({
  object,
  challengeInfo,
  onSuccess,
  onClose,
}) => {
  const puzzleType = object.puzzleType || 'pipe_connect';

  const [pipeState, setPipeState] = useState<PipePuzzleState>(() =>
    createPipePuzzle(object.type === 'tap' ? 'tap' : 'river'),
  );
  const [valveState, setValveState] = useState<ValvePuzzleState>(() => createValvePuzzle());
  const [pumpState, setPumpState] = useState<PumpPuzzleState>(() => createPumpPuzzle());
  const [filterState, setFilterState] = useState<FilterPuzzleState>(() => createFilterPuzzle());
  const [reservoirState, setReservoirState] = useState<ReservoirPuzzleState>(() =>
    createReservoirPuzzle(),
  );
  const [showHint, setShowHint] = useState(false);

  useEffect(() => {
    soundManager.startAmbienceMusic('puzzle');
    return () => {
      if (!challengeInfo) {
        soundManager.startAmbienceMusic('explore');
      } else {
        soundManager.stopAmbienceMusic();
      }
    };
  }, [challengeInfo]);

  const currentHint =
    puzzleType === 'pipe_connect'
      ? pipeState.hint
      : puzzleType === 'valve_config'
      ? valveState.hint
      : puzzleType === 'pump_calibrate'
      ? pumpState.hint
      : puzzleType === 'water_filter'
      ? filterState.hint
      : reservoirState.hint;

  const handleComplete = () => {
    soundManager.playSuccess();
    soundManager.playWaterFlow();
    onSuccess();
  };

  return (
    <div className="absolute inset-0 bg-slate-950/90 flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-slate-900 border border-teal-500/50 w-full max-w-2xl rounded-2xl p-6 shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="bg-teal-900/60 p-2.5 rounded-xl border border-teal-500/40">
              <Wrench className="w-5 h-5 text-teal-300" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                {challengeInfo
                  ? `Challenge: ${challengeInfo.title}`
                  : `Engineering Repair: ${object.name}`}
              </h2>
              <p className="text-xs text-slate-400">
                {challengeInfo
                  ? `Gold <= ${challengeInfo.goldTimeSec}s • Silver <= ${challengeInfo.silverTimeSec}s`
                  : 'Complete the mechanical challenge to restore water infrastructure'}
              </p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {challengeInfo && (
              <div className="bg-slate-950 border border-amber-500/50 text-amber-300 px-3 py-1.5 rounded-xl font-mono text-sm font-bold">
                {challengeInfo.elapsedSec.toFixed(1)}s
              </div>
            )}
            <button
              onClick={() => {
                soundManager.playClick();
                setShowHint(!showHint);
              }}
              className="flex items-center space-x-1.5 px-3 py-1.5 bg-amber-950/60 hover:bg-amber-900/60 border border-amber-500/40 text-amber-200 rounded-xl text-xs font-medium"
            >
              <HelpCircle className="w-4 h-4" />
              <span>Hint</span>
            </button>
            <button
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {showHint && (
          <div className="mt-4 bg-amber-950/50 border border-amber-500/40 text-amber-100 text-xs p-3 rounded-xl">
            <strong className="text-amber-300">Grandfather’s Tip:</strong> {currentHint}
          </div>
        )}

        {/* Puzzle A: Pipe Connection */}
        {puzzleType === 'pipe_connect' && (
          <div className="py-6 flex flex-col items-center space-y-5">
            <p className="text-sm text-slate-300 text-center">
              Rotate each pipe fitting until the route locks cleanly from Inlet to Outlet.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <span className="text-xs font-mono text-cyan-300 px-2 py-1 bg-slate-800 rounded">
                INLET &rarr;
              </span>
              {pipeState.segments.map((seg, idx) => {
                const aligned = seg.targetRotations.includes(seg.rotation);
                return (
                  <button
                    key={idx}
                    onClick={() => {
                      soundManager.playValveTurn();
                      setPipeState(rotatePipeSegment(pipeState, idx));
                    }}
                    className={`w-20 h-20 rounded-xl border-2 flex flex-col items-center justify-center transition-colors ${
                      aligned
                        ? 'bg-emerald-950/70 border-emerald-400 text-emerald-200'
                        : 'bg-slate-800 border-slate-600 text-slate-200 hover:border-teal-400'
                    }`}
                  >
                    <RotateCw
                      className="w-6 h-6 mb-1"
                      style={{ transform: `rotate(${seg.rotation}deg)` }}
                    />
                    <span className="text-[10px] uppercase font-semibold">{seg.type}</span>
                    <span className="text-[10px] font-mono">
                      {seg.rotation}&deg; {aligned ? '✓' : ''}
                    </span>
                  </button>
                );
              })}
              <span className="text-xs font-mono text-emerald-300 px-2 py-1 bg-slate-800 rounded">
                &rarr; OUTLET
              </span>
            </div>

            {pipeState.isSolved && (
              <div className="flex flex-col items-center space-y-3 pt-2">
                <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm">
                  <CheckCircle className="w-5 h-5" />
                  <span>Pipe Route Sealed & Connected!</span>
                </div>
                <button
                  onClick={handleComplete}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-8 py-2.5 rounded-xl shadow-lg"
                >
                  Apply Seal & Complete Repair
                </button>
              </div>
            )}
          </div>
        )}

        {/* Puzzle B: Valve Configuration */}
        {puzzleType === 'valve_config' && (
          <div className="py-6 flex flex-col items-center space-y-5">
            <p className="text-sm text-slate-300 text-center">
              Configure all 4 coupled underground bypass valves to Position 0 (OPEN).
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-lg">
              {valveState.valves.map((val, idx) => {
                const open = val === 0;
                return (
                  <button
                    key={idx}
                    onClick={() => {
                      soundManager.playValveTurn();
                      setValveState(turnValve(valveState, idx));
                    }}
                    className={`p-4 rounded-xl border-2 flex flex-col items-center justify-center transition-colors ${
                      open
                        ? 'bg-emerald-950/70 border-emerald-400 text-emerald-200'
                        : 'bg-slate-800 border-slate-600 text-slate-200 hover:border-teal-400'
                    }`}
                  >
                    <span className="text-xs font-semibold text-slate-400">Valve #{idx + 1}</span>
                    <span className="text-xl font-bold font-mono my-1">Pos {val}</span>
                    <span className="text-[10px] font-semibold">
                      {open ? '✓ OPEN' : 'CLOSED'}
                    </span>
                  </button>
                );
              })}
            </div>

            {valveState.isSolved && (
              <div className="flex flex-col items-center space-y-3 pt-2">
                <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm">
                  <CheckCircle className="w-5 h-5" />
                  <span>Underground Bypass Valves Aligned!</span>
                </div>
                <button
                  onClick={handleComplete}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-8 py-2.5 rounded-xl shadow-lg"
                >
                  Lock Valve Configuration
                </button>
              </div>
            )}
          </div>
        )}

        {/* Puzzle C: Pump Calibration */}
        {puzzleType === 'pump_calibrate' && (
          <div className="py-6 flex flex-col space-y-5">
            <p className="text-sm text-slate-300 text-center">
              Calibrate pump pressure (70–80 PSI), flow rate (75–85 L/min), and voltage trim (-2 to +2).
            </p>
            <div className="space-y-4 bg-slate-800/70 p-4 rounded-xl border border-slate-700">
              <div>
                <div className="flex justify-between text-xs font-semibold mb-1 text-slate-200">
                  <span>
                    Effective Pressure: {pumpState.pressure + pumpState.voltageTrim} PSI
                  </span>
                  <span className="text-teal-300">Safe Zone: 70–80 PSI</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={pumpState.pressure}
                  onChange={(e) =>
                    setPumpState(
                      updatePumpPuzzle(
                        pumpState,
                        Number(e.target.value),
                        pumpState.flow,
                        pumpState.voltageTrim,
                      ),
                    )
                  }
                  className="w-full accent-teal-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1 text-slate-200">
                  <span>Flow Rate: {pumpState.flow} L/min</span>
                  <span className="text-teal-300">Safe Zone: 75–85 L/min</span>
                </div>
                <input
                  type="range"
                  min="10"
                  max="100"
                  value={pumpState.flow}
                  onChange={(e) =>
                    setPumpState(
                      updatePumpPuzzle(
                        pumpState,
                        pumpState.pressure,
                        Number(e.target.value),
                        pumpState.voltageTrim,
                      ),
                    )
                  }
                  className="w-full accent-teal-500 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-semibold mb-1 text-slate-200">
                  <span>Voltage Trim Offset: {pumpState.voltageTrim}</span>
                  <span className="text-teal-300">Safe Zone: -2 to +2</span>
                </div>
                <input
                  type="range"
                  min="-10"
                  max="10"
                  value={pumpState.voltageTrim}
                  onChange={(e) =>
                    setPumpState(
                      updatePumpPuzzle(
                        pumpState,
                        pumpState.pressure,
                        pumpState.flow,
                        Number(e.target.value),
                      ),
                    )
                  }
                  className="w-full accent-cyan-400 cursor-pointer"
                />
              </div>
            </div>

            {pumpState.isSolved && (
              <div className="flex flex-col items-center space-y-3 pt-1">
                <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm">
                  <CheckCircle className="w-5 h-5" />
                  <span>Pump Operating Within Safe Parameters!</span>
                </div>
                <button
                  onClick={handleComplete}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-8 py-2.5 rounded-xl shadow-lg"
                >
                  Engage Main Pump
                </button>
              </div>
            )}
          </div>
        )}

        {/* Puzzle D: Water Filtration */}
        {puzzleType === 'water_filter' && (
          <div className="py-6 flex flex-col space-y-5">
            <p className="text-sm text-slate-300 text-center">
              Arrange the 4 purification stages from Stage 1 (Inflow) to Stage 4 (Outflow).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              {filterState.stages.map((stage, idx) => {
                const isCorrectSpot = filterState.correctOrder[idx] === stage.id;
                return (
                  <div
                    key={stage.id}
                    className={`p-3 rounded-xl border-2 flex flex-col items-center text-center justify-between ${
                      isCorrectSpot
                        ? 'bg-emerald-950/70 border-emerald-400 text-emerald-100'
                        : 'bg-slate-800 border-slate-600 text-slate-200'
                    }`}
                  >
                    <span className="text-[10px] font-mono text-slate-400">
                      Stage {idx + 1} {isCorrectSpot ? '✓' : ''}
                    </span>
                    <span className="text-2xl my-1">{stage.symbol}</span>
                    <span className="text-xs font-bold">{stage.label}</span>
                    <span className="text-[10px] text-slate-400 mt-1 leading-tight">
                      {stage.desc}
                    </span>
                    <div className="flex space-x-2 mt-3">
                      <button
                        disabled={idx === 0}
                        onClick={() => {
                          soundManager.playClick();
                          setFilterState(moveFilterStage(filterState, idx, idx - 1));
                        }}
                        className="bg-slate-700 hover:bg-slate-600 disabled:opacity-30 px-2.5 py-1 rounded text-xs"
                      >
                        &larr;
                      </button>
                      <button
                        disabled={idx === filterState.stages.length - 1}
                        onClick={() => {
                          soundManager.playClick();
                          setFilterState(moveFilterStage(filterState, idx, idx + 1));
                        }}
                        className="bg-slate-700 hover:bg-slate-600 disabled:opacity-30 px-2.5 py-1 rounded text-xs"
                      >
                        &rarr;
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {filterState.isSolved && (
              <div className="flex flex-col items-center space-y-3 pt-1">
                <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm">
                  <CheckCircle className="w-5 h-5" />
                  <span>Filtration Stages Verified Clean!</span>
                </div>
                <button
                  onClick={handleComplete}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-8 py-2.5 rounded-xl shadow-lg"
                >
                  Restore Clean Water Output
                </button>
              </div>
            )}
          </div>
        )}

        {/* Puzzle E: Reservoir Distribution */}
        {puzzleType === 'reservoir_dist' && (
          <div className="py-6 flex flex-col space-y-5">
            <p className="text-sm text-slate-300 text-center">
              Direct reservoir inflow across all 3 distribution tanks so each reaches 55%–85% without overflowing (Keep Total Gate ~100%).
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {(['North Village Tank', 'Central Market Tank', 'Farm Irrigation Tank'] as const).map(
                (label, idx) => {
                  const i = idx as 0 | 1 | 2;
                  const lvl = reservoirState.tankLevels[i];
                  const safe = lvl >= 55 && lvl <= 85;
                  const overflow = lvl > 85;
                  return (
                    <div
                      key={label}
                      className={`p-4 rounded-xl border-2 flex flex-col space-y-2 ${
                        safe
                          ? 'bg-emerald-950/60 border-emerald-400'
                          : overflow
                          ? 'bg-rose-950/60 border-rose-400'
                          : 'bg-slate-800 border-slate-600'
                      }`}
                    >
                      <span className="text-xs font-bold text-white">{label}</span>
                      <div className="h-20 bg-slate-950 rounded-lg border border-slate-700 relative overflow-hidden flex items-end">
                        <div
                          className={`w-full transition-all ${
                            safe ? 'bg-emerald-500' : overflow ? 'bg-rose-500' : 'bg-cyan-500'
                          }`}
                          style={{ height: `${Math.min(100, lvl)}%` }}
                        />
                        <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-white drop-shadow">
                          {lvl}% {safe ? '✓' : overflow ? 'OVERFLOW' : 'LOW'}
                        </span>
                      </div>
                      <label className="text-[11px] text-slate-300 flex justify-between">
                        <span>Gate Opening</span>
                        <span className="font-mono">{reservoirState.gates[i]}%</span>
                      </label>
                      <input
                        type="range"
                        min="0"
                        max="80"
                        value={reservoirState.gates[i]}
                        onChange={(e) =>
                          setReservoirState(updateReservoirGate(reservoirState, i, Number(e.target.value)))
                        }
                        className="w-full accent-teal-400 cursor-pointer"
                      />
                    </div>
                  );
                },
              )}
            </div>

            <div className="text-center text-xs font-mono text-slate-300">
              Total Gate Opening:{' '}
              <span className="font-bold text-teal-300">
                {reservoirState.gates[0] + reservoirState.gates[1] + reservoirState.gates[2]}%
              </span>{' '}
              (Target: 95%–105%)
            </div>

            {reservoirState.isSolved && (
              <div className="flex flex-col items-center space-y-3 pt-1">
                <div className="flex items-center space-x-2 text-emerald-400 font-bold text-sm">
                  <CheckCircle className="w-5 h-5" />
                  <span>Hilltop Reservoir Distribution Balanced!</span>
                </div>
                <button
                  onClick={handleComplete}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-8 py-2.5 rounded-xl shadow-lg"
                >
                  Authorize Village Distribution
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
