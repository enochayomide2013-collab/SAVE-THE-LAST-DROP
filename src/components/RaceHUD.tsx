/**
 * Live 3D Physical Speedster Race HUD Overlay
 * Renders perimeter telemetry, countdown splash, Step Up Boost, 7 Battle Spectrum abilities,
 * live leaderboard, and Finish Podium over the active 3D WebGL race viewport.
 */
import React from 'react';
import {
  Zap,
  Shield,
  Clock,
  RotateCcw,
  Wind,
  Activity,
  Navigation,
  Trophy,
  X,
  FastForward,
  AlertTriangle,
  Camera,
} from 'lucide-react';
import { BattleAbilityId, RaceCameraView, RaceHudState } from '../types';
import { soundManager } from '../audio/soundManager';

interface RaceHUDProps {
  raceState: RaceHudState;
  onChangeCameraView: (view: RaceCameraView) => void;
  onTriggerStepUp: () => void;
  onTriggerAbility: (id: BattleAbilityId) => void;
  onRestartRace: () => void;
  onQuitRace: () => void;
}

const ABILITIES: Array<{
  id: BattleAbilityId;
  hotkey: string;
  label: string;
  color: string;
  icon: React.ReactNode;
}> = [
  { id: 'turbo_burst', hotkey: '1', label: 'Turbo Burst', color: 'border-amber-400 text-amber-200', icon: <Zap className="w-3.5 h-3.5" /> },
  { id: 'energy_shield', hotkey: '2', label: 'Energy Shield', color: 'border-cyan-400 text-cyan-200', icon: <Shield className="w-3.5 h-3.5" /> },
  { id: 'time_stop', hotkey: '3', label: 'Time Freeze', color: 'border-sky-400 text-sky-200', icon: <Clock className="w-3.5 h-3.5" /> },
  { id: 'reverse_time', hotkey: '4', label: 'Time Sling', color: 'border-purple-400 text-purple-200', icon: <RotateCcw className="w-3.5 h-3.5" /> },
  { id: 'phase_dash', hotkey: '5', label: 'Phase Dash', color: 'border-emerald-400 text-emerald-200', icon: <Navigation className="w-3.5 h-3.5" /> },
  { id: 'energy_pulse', hotkey: '6', label: 'Energy Pulse', color: 'border-rose-400 text-rose-200', icon: <Activity className="w-3.5 h-3.5" /> },
  { id: 'rival_draft', hotkey: '7', label: 'Rival Draft', color: 'border-teal-400 text-teal-200', icon: <Wind className="w-3.5 h-3.5" /> },
];

export const RaceHUD: React.FC<RaceHUDProps> = ({
  raceState,
  onChangeCameraView,
  onTriggerStepUp,
  onTriggerAbility,
  onRestartRace,
  onQuitRace,
}) => {
  const rankSuffix = (r: number) =>
    r === 1 ? 'st' : r === 2 ? 'nd' : r === 3 ? 'rd' : 'th';

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 z-40 select-none">
      {/* Top Telemetry Bar */}
      <div className="flex flex-wrap justify-between items-start gap-3">
        <div className="bg-slate-950/90 border border-amber-500/60 px-4 py-2.5 rounded-xl shadow-xl pointer-events-auto">
          <div className="flex items-center space-x-2">
            <Zap className="w-4 h-4 text-amber-400" />
            <span className="text-xs font-black uppercase tracking-wider text-amber-300">
              {raceState.trackName}
            </span>
          </div>
          <div className="flex items-center space-x-3 mt-1 text-xs text-slate-300 font-mono">
            <span>
              LAP <strong className="text-white">{raceState.currentLap}/{raceState.totalLaps}</strong>
            </span>
            <span>&bull;</span>
            <span>
              TIME <strong className="text-cyan-300">{raceState.elapsedTimeSec.toFixed(1)}s</strong>
            </span>
            <span>&bull;</span>
            <span className="uppercase text-amber-200">{raceState.mode.replace('_', ' ')}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 pointer-events-auto">
          {/* 3-Mode Camera View Selector */}
          <div className="bg-slate-950/90 border border-slate-700 p-1 rounded-xl shadow-xl flex items-center space-x-1">
            <span className="px-1.5 text-[10px] font-bold text-slate-400 hidden sm:flex items-center space-x-1">
              <Camera className="w-3 h-3 text-cyan-400" />
              <span>[C]</span>
            </span>
            {(
              [
                { id: 'first_person', label: '1st Person' },
                { id: 'player', label: "Player's View" },
                { id: 'side', label: 'Side View' },
              ] as const
            ).map((opt) => {
              const active = raceState.cameraView === opt.id;
              return (
                <button
                  key={opt.id}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    soundManager.playClick();
                    onChangeCameraView(opt.id);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors ${
                    active
                      ? 'bg-cyan-600 text-white shadow'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          <div className="bg-slate-950/90 border border-cyan-500/60 px-4 py-2 rounded-xl shadow-xl text-center">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Position</div>
            <div className="text-xl font-black text-amber-300 leading-tight">
              {raceState.playerRank}
              <span className="text-xs">{rankSuffix(raceState.playerRank)}</span>
              <span className="text-xs text-slate-400 font-normal">/{raceState.totalRacers}</span>
            </div>
          </div>

          <div
            className={`px-4 py-2 rounded-xl border shadow-xl text-center ${
              raceState.stepUpActive
                ? 'bg-amber-950/95 border-amber-400'
                : 'bg-slate-950/90 border-slate-700'
            }`}
          >
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Velocity</div>
            <div className="text-xl font-black font-mono text-white leading-tight">
              {raceState.playerSpeedMph} <span className="text-xs text-amber-300">MPH</span>
            </div>
          </div>

          <button
            onClick={() => {
              soundManager.playClick();
              onQuitRace();
            }}
            className="bg-rose-950/90 hover:bg-rose-900 border border-rose-500/60 text-rose-200 px-3 py-2.5 rounded-xl shadow-xl flex items-center space-x-1 text-xs font-bold"
          >
            <X className="w-4 h-4" />
            <span>Exit Track</span>
          </button>
        </div>
      </div>

      {/* Center Countdown or Finish Podium */}
      {raceState.phase === 'countdown' && (
        <div className="self-center my-auto flex flex-col items-center">
          <div className="bg-slate-950/90 border-2 border-amber-400 px-10 py-6 rounded-3xl shadow-2xl text-center">
            <div className="text-xs font-bold uppercase tracking-widest text-amber-300 mb-1">
              Hold W to Accelerate &bull; A / D Steer &bull; [C / V] Switch Camera
            </div>
            <div className="text-6xl font-black text-white">
              {raceState.countdownValue > 0 ? raceState.countdownValue : 'GO!'}
            </div>
          </div>
        </div>
      )}

      {raceState.phase === 'finished' && (
        <div className="self-center my-auto w-full max-w-lg bg-slate-950/95 border-2 border-amber-400 rounded-2xl p-6 shadow-2xl pointer-events-auto">
          <div className="text-center mb-4">
            <Trophy className="w-12 h-12 text-amber-400 mx-auto mb-2" />
            <h2 className="text-2xl font-black text-white">
              {raceState.playerRank === 1
                ? 'CHAMPIONSHIP VICTORY!'
                : `FINISHED IN ${raceState.playerRank}${rankSuffix(raceState.playerRank).toUpperCase()} PLACE`}
            </h2>
            <p className="text-xs text-amber-300 mt-1">
              Winner: {raceState.winnerName || 'Unknown'} &bull; Official Race Complete
            </p>
          </div>

          <div className="space-y-1.5 mb-5 max-h-52 overflow-y-auto pr-1">
            {raceState.participants.map((p) => (
              <div
                key={p.id}
                className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs ${
                  p.id === 'tobi'
                    ? 'bg-teal-950/70 border-teal-400 text-white font-bold'
                    : 'bg-slate-900 border-slate-800 text-slate-300'
                }`}
              >
                <div className="flex items-center space-x-2">
                  <span className="font-mono text-amber-300 w-6">#{p.rank}</span>
                  <span
                    className="w-2.5 h-2.5 rounded-full inline-block"
                    style={{ backgroundColor: p.trailHex }}
                  />
                  <span>{p.name}</span>
                </div>
                <span className="font-mono text-cyan-300">
                  {p.finishTimeSec !== undefined ? `${p.finishTimeSec.toFixed(2)}s` : `${p.speedMph} MPH`}
                </span>
              </div>
            ))}
          </div>

          {raceState.flightLockedHoursRemaining > 0 && (
            <div className="mb-4 bg-rose-950/70 border border-rose-500/50 text-rose-200 px-3 py-2 rounded-xl text-xs flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>
                Step Up Overdrive tradeoff active: Flight Mode locked for{' '}
                {raceState.flightLockedHoursRemaining} in-game hours.
              </span>
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={() => {
                soundManager.playClick();
                onRestartRace();
              }}
              className="flex-1 bg-amber-600 hover:bg-amber-500 text-white font-bold py-2.5 rounded-xl text-sm"
            >
              Race Again
            </button>
            <button
              onClick={() => {
                soundManager.playClick();
                onQuitRace();
              }}
              className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-2.5 rounded-xl text-sm"
            >
              Return to Aqualand
            </button>
          </div>
        </div>
      )}

      {/* Left Mini Standings During Active Racing */}
      {raceState.phase === 'racing' && (
        <div className="self-start bg-slate-950/85 border border-slate-800 rounded-xl p-2.5 w-56 space-y-1 my-auto">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
            Live Standings
          </div>
          {raceState.participants.slice(0, 6).map((p) => (
            <div
              key={p.id}
              className={`flex items-center justify-between text-[11px] px-2 py-1 rounded ${
                p.id === 'tobi' ? 'bg-teal-950/80 text-white font-bold' : 'text-slate-300'
              }`}
            >
              <div className="flex items-center space-x-1.5 truncate">
                <span className="font-mono text-amber-300 w-4">{p.rank}.</span>
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: p.trailHex }}
                />
                <span className="truncate">{p.name}</span>
              </div>
              <span className="font-mono text-[10px] text-cyan-300 shrink-0">{p.speedMph}</span>
            </div>
          ))}
        </div>
      )}

      {/* Bottom Step Up & 7 Battle Spectrum Bar */}
      {raceState.phase !== 'finished' && (
        <div className="self-center bg-slate-950/90 border border-slate-700 rounded-2xl p-2.5 shadow-2xl flex flex-wrap items-center justify-center gap-2 pointer-events-auto">
          <button
            onClick={onTriggerStepUp}
            disabled={raceState.stepUpCooldownSec > 0 && !raceState.stepUpActive}
            className={`px-3 py-2 rounded-xl border text-xs font-black flex items-center space-x-1.5 transition-colors ${
              raceState.stepUpActive
                ? 'bg-amber-500 border-amber-200 text-slate-950'
                : raceState.stepUpCooldownSec > 0
                ? 'bg-slate-900 border-slate-700 text-slate-500 cursor-not-allowed'
                : 'bg-amber-950/80 hover:bg-amber-800 border-amber-400 text-amber-200'
            }`}
            title="Step Up Overdrive (+300 MPH to 3,200 MPH; locks Flight 10h)"
          >
            <FastForward className="w-4 h-4" />
            <span>
              [B] Step Up{' '}
              {raceState.stepUpActive
                ? `${raceState.stepUpRemainingSec}s`
                : raceState.stepUpCooldownSec > 0
                ? `(${Math.ceil(raceState.stepUpCooldownSec)}s)`
                : '+300 MPH'}
            </span>
          </button>

          <div className="w-px h-7 bg-slate-700" />

          {ABILITIES.map((ab) => {
            const cd = raceState.abilityCooldowns[ab.id] || 0;
            const disabled = cd > 0 || raceState.phase !== 'racing';
            return (
              <button
                key={ab.id}
                disabled={disabled}
                onClick={() => onTriggerAbility(ab.id)}
                className={`px-2.5 py-2 rounded-xl border text-[11px] font-bold flex items-center space-x-1 transition-colors ${
                  disabled
                    ? 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
                    : `bg-slate-800/90 hover:bg-slate-700 ${ab.color}`
                }`}
              >
                {ab.icon}
                <span>
                  [{ab.hotkey}] {ab.label}
                </span>
                {cd > 0 && <span className="font-mono text-[10px] text-amber-300">({Math.ceil(cd)}s)</span>}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
