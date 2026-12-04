/**
 * Supersonic AI Racing Arena Modal (Sonic, Flash, Reverse Flash) with Step Up Turbo Boost & Flight Tradeoff
 */
import React, { useState } from 'react';
import { Zap, Trophy, Play, X, ShieldAlert, FastForward, Award } from 'lucide-react';
import { soundManager } from '../audio/soundManager';

interface Racer {
  id: string;
  name: string;
  title: string;
  speedMph: number;
  color: string;
  avatarIcon: string;
}

const RACERS: Racer[] = [
  { id: 'sonic', name: 'Sonic the Hedgehog', title: 'Blue Blur', speedMph: 3000, color: 'text-blue-400', avatarIcon: '🦔' },
  { id: 'flash', name: 'The Flash', title: 'Fastest Man Alive', speedMph: 3000, color: 'text-amber-400', avatarIcon: '⚡' },
  { id: 'reverse_flash', name: 'Reverse Flash', title: 'Speed Force Rival', speedMph: 3000, color: 'text-rose-500', avatarIcon: '🔴' },
];

interface RacingArenaModalProps {
  flightLockedTimer: number; // seconds remaining
  onStartRace: (racer: Racer, useStepUp: boolean) => void;
  onClose: () => void;
}

export const RacingArenaModal: React.FC<RacingArenaModalProps> = ({
  flightLockedTimer,
  onStartRace,
  onClose,
}) => {
  const [selectedRacer, setSelectedRacer] = useState<Racer>(RACERS[0]);
  const [stepUpActive, setStepUpActive] = useState<boolean>(false);
  const [racing, setRacing] = useState<boolean>(false);
  const [raceResult, setRaceResult] = useState<{ won: boolean; userTime: string; aiTime: string } | null>(null);

  const handleBeginRace = () => {
    soundManager.playClick();
    setRacing(true);
    onStartRace(selectedRacer, stepUpActive);

    // Simulate 3-lap supersonic race outcome (2.5 seconds)
    setTimeout(() => {
      // User base speed 2900 MPH. With stepUpActive (+300) = 3200 MPH (beats AI 3000 MPH!)
      const won = stepUpActive || Math.random() > 0.55;
      setRacing(false);
      setRaceResult({
        won,
        userTime: stepUpActive ? '11.42s (Supersonic Victory!)' : '13.85s',
        aiTime: '12.10s',
      });
      soundManager.playSuccess();
    }, 2500);
  };

  return (
    <div className="absolute inset-0 bg-slate-950/90 flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-slate-900 border-2 border-amber-500/60 w-full max-w-2xl rounded-2xl p-6 shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="bg-amber-900/50 p-2.5 rounded-xl border border-amber-500/40">
              <Zap className="w-6 h-6 text-amber-300" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Aqualand Sonic Speed Dome</h2>
              <p className="text-xs text-amber-400">Race against Legendary AI Speedsters (3,000 MPH Limit)</p>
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

        {racing ? (
          <div className="py-16 flex flex-col items-center justify-center space-y-6">
            <div className="relative w-24 h-24 flex items-center justify-center animate-spin">
              <div className="absolute inset-0 rounded-full border-4 border-amber-500 border-t-transparent" />
              <Zap className="w-10 h-10 text-amber-300 animate-pulse" />
            </div>
            <div className="text-center">
              <h3 className="text-2xl font-black text-white">SUPERSONIC RACE IN PROGRESS...</h3>
              <p className="text-sm text-slate-400 mt-1">
                You vs {selectedRacer.name} ({selectedRacer.speedMph} MPH)
              </p>
            </div>
          </div>
        ) : raceResult ? (
          <div className="py-8 flex flex-col items-center justify-center space-y-5 text-center">
            <div className={`p-4 rounded-2xl border ${raceResult.won ? 'bg-amber-950/60 border-amber-500/50 text-amber-300' : 'bg-slate-800 border-slate-700 text-slate-300'}`}>
              <Trophy className="w-12 h-12 mx-auto mb-2 text-amber-400" />
              <h3 className="text-2xl font-black text-white">
                {raceResult.won ? 'VICTORY! YOU DEFEATED THE AI!' : 'CLOSE RACE! TRY STEP UP BOOST!'}
              </h3>
              <p className="text-xs text-slate-300 mt-1">
                Your Time: {raceResult.userTime} &bull; {selectedRacer.name}: {raceResult.aiTime}
              </p>
            </div>
            <button
              onClick={() => {
                soundManager.playClick();
                setRaceResult(null);
              }}
              className="bg-amber-600 hover:bg-amber-500 text-white font-bold px-8 py-3 rounded-xl shadow-lg transition-colors"
            >
              Race Again
            </button>
          </div>
        ) : (
          <div className="py-4 space-y-5 overflow-y-auto">
            <div>
              <label className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2 block">
                Select AI Supersonic Opponent (3,000 MPH)
              </label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {RACERS.map((r) => (
                  <button
                    key={r.id}
                    onClick={() => {
                      soundManager.playClick();
                      setSelectedRacer(r);
                    }}
                    className={`p-4 rounded-xl border text-left flex flex-col space-y-1.5 transition-colors ${
                      selectedRacer.id === r.id
                        ? 'bg-amber-950/60 border-amber-500 shadow-lg'
                        : 'bg-slate-800/60 hover:bg-slate-800 border-slate-700'
                    }`}
                  >
                    <span className="text-2xl">{r.avatarIcon}</span>
                    <span className="text-sm font-bold text-white">{r.name}</span>
                    <span className={`text-xs font-medium ${r.color}`}>{r.title} ({r.speedMph} MPH)</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Step Up Turbo Boost Tradeoff */}
            <div className="bg-slate-950/80 border border-amber-500/40 rounded-xl p-4 flex flex-col space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <FastForward className="w-5 h-5 text-amber-400" />
                  <h4 className="text-sm font-bold text-white">Step Up Turbo Boost (+300 MPH)</h4>
                </div>
                <button
                  onClick={() => {
                    soundManager.playClick();
                    setStepUpActive(!stepUpActive);
                  }}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
                    stepUpActive
                      ? 'bg-amber-600 hover:bg-amber-500 text-white shadow-lg'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                  }`}
                >
                  {stepUpActive ? 'Step Up Enabled (3,200 MPH)' : 'Enable Step Up'}
                </button>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Your normal top speed is 2,900 MPH. Enabling <span className="text-amber-300 font-semibold">Step Up</span> pushes you to 3,200 MPH to comfortably beat Sonic and Flash, but <span className="text-rose-400 font-semibold">disables Flight Mode for 10 in-game hours</span> as a tactical tradeoff.
              </p>
              {flightLockedTimer > 0 && (
                <div className="flex items-center space-x-2 text-xs bg-rose-950/60 border border-rose-500/40 text-rose-200 p-2.5 rounded-lg">
                  <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400" />
                  <span>Flight Locked due to recent Step Up use: {Math.ceil(flightLockedTimer)}s remaining</span>
                </div>
              )}
            </div>

            <button
              onClick={handleBeginRace}
              className="w-full flex items-center justify-center space-x-2 bg-gradient-to-r from-amber-600 to-amber-500 hover:from-amber-500 hover:to-amber-400 text-white font-bold py-3.5 rounded-xl shadow-xl transition-all text-base"
            >
              <Play className="w-5 h-5 fill-current" />
              <span>Start Supersonic Race ({selectedRacer.name})</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
