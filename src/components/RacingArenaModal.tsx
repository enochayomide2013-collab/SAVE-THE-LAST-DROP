/**
 * Physical 3D Speedster Racing Setup Lobby
 * Lets the player pick Track (6 circuits), Race Mode (9 modes), and AI Rivals
 * (Sonic, Flash, Reverse Flash, Superman, Quicksilver, Dash, Makkari) then launches
 * live 3D Three.js racing on the actual world track.
 */
import React, { useState } from 'react';
import { Zap, Trophy, Play, X, ShieldAlert, Flag, Users, Camera } from 'lucide-react';
import { RaceBestRecord, RaceCameraView, RaceMode, RaceTrackId, SpeedsterId } from '../types';
import { RACE_TRACKS, SPEEDSTER_PROFILES } from '../game/worldCatalog';
import { soundManager } from '../audio/soundManager';

interface RacingArenaModalProps {
  flightLockedHoursRemaining: number;
  raceRecords?: Partial<Record<RaceTrackId, RaceBestRecord>>;
  onLaunchRace: (
    trackId: RaceTrackId,
    mode: RaceMode,
    rivalIds: SpeedsterId[],
    cameraView: RaceCameraView,
  ) => void;
  onClose: () => void;
}

const RACE_MODES: Array<{ id: RaceMode; label: string; desc: string }> = [
  { id: 'championship', label: 'Championship', desc: 'Multi-lap podium showdown against top AI rivals.' },
  { id: 'battle_spectrum', label: 'Battle Spectrum', desc: 'All 7 supersonic combat & temporal powers enabled.' },
  { id: 'city_sprint', label: 'City Sprint', desc: 'High-speed 2-lap street dash through Aqualand.' },
  { id: 'circuit', label: 'Circuit Race', desc: 'Standard speedster laps with drafting slipstreams.' },
  { id: 'duel', label: '1v1 Speed Duel', desc: 'Head-to-head sprint against your chosen rival.' },
  { id: 'elimination', label: 'Elimination', desc: 'Slowest runner drops at the end of each lap.' },
  { id: 'time_trial', label: 'Time Trial', desc: 'Solo run to shatter Aqualand track time records.' },
  { id: 'team_relay', label: 'Team Relay', desc: 'Sprint pace endurance test across full circuit.' },
  { id: 'speed_survival', label: 'Speed Survival', desc: 'Maintain 2,500+ MPH pace until the checkered flag.' },
];

const AI_RIVALS = SPEEDSTER_PROFILES.filter((p) => p.id !== 'tobi');

export const RacingArenaModal: React.FC<RacingArenaModalProps> = ({
  flightLockedHoursRemaining,
  raceRecords = {},
  onLaunchRace,
  onClose,
}) => {
  const [selectedTrack, setSelectedTrack] = useState<RaceTrackId>('speed_dome');
  const [selectedMode, setSelectedMode] = useState<RaceMode>('championship');
  const [selectedCameraView, setSelectedCameraView] = useState<RaceCameraView>('player');
  const [selectedRivals, setSelectedRivals] = useState<SpeedsterId[]>([
    'sonic',
    'flash',
    'reverse_flash',
    'superman',
  ]);

  const toggleRival = (id: SpeedsterId) => {
    soundManager.playClick();
    setSelectedRivals((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((x) => x !== id) : prev;
      }
      return [...prev, id];
    });
  };

  const trackRecord = raceRecords[selectedTrack];

  return (
    <div className="absolute inset-0 bg-slate-950/90 flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-slate-900 border-2 border-amber-500/60 w-full max-w-4xl rounded-2xl p-6 shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="bg-amber-900/50 p-2.5 rounded-xl border border-amber-500/40">
              <Zap className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Aqualand 3D Speedster Racing Hub</h2>
              <p className="text-xs text-amber-400">
                Live 3D Circuit Racing &bull; Your Base Speed: 2,900 MPH &bull; Step Up Boost [B]: 3,200 MPH
              </p>
            </div>
          </div>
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

        <div className="py-4 space-y-5 overflow-y-auto pr-1">
          {/* 1. Circuit Selection */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
                <Flag className="w-3.5 h-3.5 text-amber-400" />
                <span>Select 3D Race Track (6 Circuits)</span>
              </span>
              {trackRecord && (
                <span className="text-xs font-mono text-emerald-300 bg-emerald-950/70 border border-emerald-500/40 px-2.5 py-0.5 rounded-lg">
                  Track Best: {trackRecord.bestTimeSec.toFixed(2)}s &bull; Wins: {trackRecord.wins}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {RACE_TRACKS.map((trk) => {
                const active = selectedTrack === trk.id;
                const rec = raceRecords[trk.id];
                return (
                  <button
                    key={trk.id}
                    onClick={() => {
                      soundManager.playClick();
                      setSelectedTrack(trk.id);
                    }}
                    className={`p-3 rounded-xl border text-left transition-colors ${
                      active
                        ? 'bg-amber-950/60 border-amber-400 shadow-lg'
                        : 'bg-slate-800/60 hover:bg-slate-800 border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-bold text-white">{trk.name}</span>
                      <span className="text-[10px] font-mono text-amber-300">{trk.defaultLaps} Laps</span>
                    </div>
                    <p className="text-[11px] text-slate-400 leading-snug">{trk.subtitle}</p>
                    {rec && (
                      <div className="mt-1.5 text-[10px] font-mono text-emerald-300">
                        Best: {rec.bestTimeSec.toFixed(2)}s (#{rec.bestRank})
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Race Mode Selection (9 Modes) */}
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 block">
              Select Race Mode (9 Modes)
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {RACE_MODES.map((m) => (
                <button
                  key={m.id}
                  onClick={() => {
                    soundManager.playClick();
                    setSelectedMode(m.id);
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-colors ${
                    selectedMode === m.id
                      ? 'bg-cyan-950/70 border-cyan-400 text-white'
                      : 'bg-slate-800/50 hover:bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  <div className="text-xs font-bold">{m.label}</div>
                  <div className="text-[10px] text-slate-400 leading-tight mt-0.5">{m.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 3. AI Speedster Rivals */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center space-x-1.5">
                <Users className="w-3.5 h-3.5 text-cyan-400" />
                <span>AI Speedster Competitors ({selectedRivals.length} Selected)</span>
              </span>
              <div className="flex gap-2">
                <button
                  onClick={() => setSelectedRivals(['sonic', 'flash', 'reverse_flash'])}
                  className="text-[11px] bg-slate-800 hover:bg-slate-700 text-amber-300 px-2.5 py-1 rounded-lg border border-slate-700"
                >
                  Big 3 Rivals
                </button>
                <button
                  onClick={() => setSelectedRivals(AI_RIVALS.map((r) => r.id))}
                  className="text-[11px] bg-slate-800 hover:bg-slate-700 text-cyan-300 px-2.5 py-1 rounded-lg border border-slate-700"
                >
                  All 7 Speedsters
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {AI_RIVALS.map((r) => {
                const picked = selectedRivals.includes(r.id);
                return (
                  <button
                    key={r.id}
                    onClick={() => toggleRival(r.id)}
                    className={`p-2.5 rounded-xl border text-left transition-colors ${
                      picked
                        ? 'bg-teal-950/60 border-teal-400 text-white'
                        : 'bg-slate-800/40 border-slate-800 text-slate-400 hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center space-x-1.5">
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: r.trailHex }}
                      />
                      <span className="text-xs font-bold truncate">{r.name}</span>
                    </div>
                    <div className="text-[10px] text-amber-300 font-mono mt-0.5">{r.baseMaxMph} MPH</div>
                    <div className="text-[10px] text-slate-400 truncate">{r.styleTag}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. Camera View Selector */}
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2 flex items-center space-x-1.5">
              <Camera className="w-3.5 h-3.5 text-cyan-400" />
              <span>Starting Camera View (Switch Anytime with [C] or [V])</span>
            </span>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'first_person', label: '1st Person View', desc: 'Eye-level supersonic POV down the track.' },
                  { id: 'player', label: "Player's View", desc: 'Over-the-shoulder speedster chase camera.' },
                  { id: 'side', label: 'Side View', desc: 'Cinematic lateral side-by-side tracking angle.' },
                ] as const
              ).map((cam) => (
                <button
                  key={cam.id}
                  onClick={() => {
                    soundManager.playClick();
                    setSelectedCameraView(cam.id);
                  }}
                  className={`p-2.5 rounded-xl border text-left transition-colors ${
                    selectedCameraView === cam.id
                      ? 'bg-cyan-950/75 border-cyan-400 text-white'
                      : 'bg-slate-800/50 hover:bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  <div className="text-xs font-bold">{cam.label}</div>
                  <div className="text-[10px] text-slate-400 leading-tight mt-0.5">{cam.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Step Up & Battle Spectrum Info */}
          <div className="bg-slate-950/80 border border-amber-500/40 rounded-xl p-3.5 text-xs text-slate-300 space-y-1.5">
            <div className="flex items-center space-x-2 text-amber-300 font-bold">
              <Trophy className="w-4 h-4" />
              <span>Track Controls &amp; Tactical Overdrive</span>
            </div>
            <p className="leading-relaxed">
              Drive manually in full 3D (<strong className="text-white">W/S</strong> throttle &amp; brake,{' '}
              <strong className="text-white">A/D</strong> steer lanes,{' '}
              <strong className="text-cyan-300">C / V</strong> cycle camera views). Activate{' '}
              <strong className="text-amber-300">Step Up [B]</strong> anytime mid-race for{' '}
              <strong>3,200 MPH</strong> overdrive to overtake Sonic &amp; Flash — triggers a{' '}
              <strong className="text-rose-300">10 in-game hour Flight Lock</strong> tradeoff! Use keys{' '}
              <strong className="text-cyan-300">[1]–[7]</strong> for Battle Spectrum powers.
            </p>
            {flightLockedHoursRemaining > 0 && (
              <div className="flex items-center space-x-2 bg-rose-950/70 border border-rose-500/40 text-rose-200 px-3 py-1.5 rounded-lg">
                <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
                <span>Current Flight Lock remaining: {flightLockedHoursRemaining.toFixed(1)} in-game hours</span>
              </div>
            )}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold px-5 py-2.5 rounded-xl text-sm"
          >
            Cancel
          </button>
          <button
            onClick={() => {
              soundManager.playClick();
              onLaunchRace(selectedTrack, selectedMode, selectedRivals, selectedCameraView);
            }}
            className="flex-1 max-w-md flex items-center justify-center space-x-2 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white font-black py-3 rounded-xl shadow-xl transition-all text-sm uppercase tracking-wider"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>Launch Physical 3D Race</span>
          </button>
        </div>
      </div>
    </div>
  );
};
