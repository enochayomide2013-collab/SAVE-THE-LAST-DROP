/**
 * Interactive Aqualand Map Modal with Live Player Indicator & Region Unlock Fast Travel
 */
import React from 'react';
import { X, Map as MapIcon, Navigation, Lock } from 'lucide-react';
import { AreaId, GameMode } from '../types';
import { soundManager } from '../audio/soundManager';

interface MapModalProps {
  currentArea: AreaId;
  playerPos: [number, number, number];
  unlockedAreas: AreaId[];
  gameMode: GameMode;
  onFastTravel: (x: number, z: number, areaName: string) => void;
  onClose: () => void;
}

const REGIONS: {
  id: AreaId;
  name: string;
  desc: string;
  unlockHint: string;
  spawn: [number, number];
  mapX: number;
  mapY: number;
}[] = [
  {
    id: 'hilltop_reservoir',
    name: 'Hilltop Reservoir',
    desc: 'Elevated water tower & final distribution valve console.',
    unlockHint: 'Unlocks in Chapter 3',
    spawn: [0, -56],
    mapX: 52,
    mapY: 14,
  },
  {
    id: 'west_orchard',
    name: 'School & Orchard',
    desc: 'West bank Primary School, Nurse Funke Clinic, Rainwater Cistern & Workshop.',
    unlockHint: 'Unlocks in Chapter 1 (Cross Bridge)',
    spawn: [-53, 5],
    mapX: 13,
    mapY: 50,
  },
  {
    id: 'riverbank',
    name: 'Riverbank',
    desc: 'Flowing river, wooden bridge, sample point, farm plots & burst pipe.',
    unlockHint: 'Unlocks in Chapter 1 (Mission 2)',
    spawn: [-20, 4],
    mapX: 31,
    mapY: 50,
  },
  {
    id: 'village_centre',
    name: 'Village Centre',
    desc: 'Community square, Elder Adebayo, Founders Plaque, Heritage Well & tap.',
    unlockHint: 'Always unlocked',
    spawn: [0, 4],
    mapX: 52,
    mapY: 50,
  },
  {
    id: 'market_quarter',
    name: 'Oja Market Quarter',
    desc: 'Market stalls, Blacksmith Emeka forge, Pa Bayo Pavilion & Market Borehole.',
    unlockHint: 'Always unlocked',
    spawn: [29, 10],
    mapX: 82,
    mapY: 58,
  },
  {
    id: 'water_station',
    name: 'Water Treatment Station',
    desc: 'Main distribution pump, Technician Chioma, & multi-stage filtration.',
    unlockHint: 'Unlocks in Chapter 2',
    spawn: [16, -15],
    mapX: 78,
    mapY: 32,
  },
  {
    id: 'forest_trail',
    name: 'Forest Trail',
    desc: 'Dense acacia grove, hidden notebook page, & underground valve chamber.',
    unlockHint: 'Unlocks in Chapter 2',
    spawn: [0, 22],
    mapX: 52,
    mapY: 84,
  },
  {
    id: 'savanna_outpost',
    name: 'Savanna Wildlife Outpost',
    desc: 'Grasslands, Ranger Binta, bushfire defense & wildlife sanctuary.',
    unlockHint: 'Unlocks in Chapter 2',
    spawn: [70, 10],
    mapX: 88,
    mapY: 80,
  },
  {
    id: 'river_delta',
    name: 'River Delta Settlement',
    desc: 'Delta fish weirs, Fisherman Jamil & tidal sluice gates.',
    unlockHint: 'Unlocks in Chapter 2 (Mission 5)',
    spawn: [-35, 85],
    mapX: 20,
    mapY: 92,
  },
  {
    id: 'windmill_valley',
    name: 'Windmill Valley Power Station',
    desc: 'High-altitude wind turbines, Miller Zaynab & renewable pumps.',
    unlockHint: 'Unlocks in Chapter 2 (Mission 5)',
    spawn: [-60, -55],
    mapX: 14,
    mapY: 18,
  },
];

export const MapModal: React.FC<MapModalProps> = ({
  currentArea,
  playerPos,
  unlockedAreas,
  gameMode,
  onFastTravel,
  onClose,
}) => {
  // Map world coordinates [-75..60] x [-78..55] onto 0..100%
  const dotLeft = Math.max(5, Math.min(95, ((playerPos[0] + 75) / 135) * 100));
  const dotTop = Math.max(5, Math.min(95, ((playerPos[2] + 78) / 133) * 100));

  return (
    <div className="absolute inset-0 bg-slate-950/90 flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-4xl rounded-2xl p-6 shadow-2xl flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="bg-teal-900/50 p-2.5 rounded-xl border border-teal-500/40">
              <MapIcon className="w-5 h-5 text-teal-300" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Aqualand Regional Map</h2>
              <p className="text-xs text-slate-400">
                {gameMode === 'free_exploration'
                  ? 'Free Exploration: Fast travel to any area unlocked in Story Mode'
                  : 'Click an unlocked landmark to travel along village paths • Live GPS position shown'}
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 py-4 overflow-y-auto">
          {/* Interactive Map Canvas */}
          <div className="relative h-72 md:h-auto min-h-[280px] rounded-xl border border-slate-700 bg-gradient-to-b from-emerald-950 via-teal-950 to-slate-900 overflow-hidden">
            {/* River ribbon */}
            <div className="absolute left-[26%] top-0 bottom-0 w-4 bg-cyan-600/40 border-x border-cyan-400/30" />
            {/* Cross roads */}
            <div className="absolute left-[12%] right-[14%] top-[50%] h-2 bg-amber-800/60" />
            <div className="absolute left-[51%] top-[14%] bottom-[16%] w-2 bg-amber-800/60" />

            {REGIONS.map((reg) => {
              const active = reg.id === currentArea;
              const unlocked = unlockedAreas.includes(reg.id);
              return (
                <button
                  key={reg.id}
                  disabled={!unlocked}
                  onClick={() => {
                    soundManager.playClick();
                    onFastTravel(reg.spawn[0], reg.spawn[1], reg.name);
                  }}
                  style={{ left: `${reg.mapX}%`, top: `${reg.mapY}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1 rounded-lg border text-[10px] font-semibold shadow-lg transition-colors flex items-center space-x-1 whitespace-nowrap ${
                    !unlocked
                      ? 'bg-slate-950/90 border-slate-700 text-slate-500 cursor-not-allowed'
                      : active
                      ? 'bg-teal-600 border-teal-300 text-white'
                      : 'bg-slate-900/90 hover:bg-slate-800 border-slate-600 text-slate-200'
                  }`}
                >
                  {!unlocked && <Lock className="w-3 h-3 shrink-0" />}
                  <span>{reg.name}</span>
                </button>
              );
            })}

            {/* Tobi Live Dot */}
            <div
              style={{ left: `${dotLeft}%`, top: `${dotTop}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-amber-400 border-2 border-white shadow-md pointer-events-none"
              title="Tobi's Current Position"
            />
          </div>

          {/* Region Cards */}
          <div className="space-y-2.5">
            {REGIONS.map((reg) => {
              const isCurrent = reg.id === currentArea;
              const unlocked = unlockedAreas.includes(reg.id);
              return (
                <div
                  key={reg.id}
                  className={`border p-3 rounded-xl flex items-center justify-between gap-2 ${
                    !unlocked
                      ? 'bg-slate-900/60 border-slate-800 opacity-70'
                      : isCurrent
                      ? 'bg-teal-950/50 border-teal-400'
                      : 'bg-slate-800/50 border-slate-700'
                  }`}
                >
                  <div>
                    <div className="flex items-center space-x-2">
                      <h3 className="text-sm font-bold text-white">{reg.name}</h3>
                      {isCurrent && (
                        <span className="text-[10px] bg-teal-600/40 text-teal-200 px-1.5 py-0.5 rounded font-semibold">
                          Here
                        </span>
                      )}
                      {!unlocked && (
                        <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded font-semibold">
                          {reg.unlockHint}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-300 mt-0.5">{reg.desc}</p>
                  </div>
                  <button
                    disabled={!unlocked}
                    onClick={() => {
                      soundManager.playClick();
                      onFastTravel(reg.spawn[0], reg.spawn[1], reg.name);
                    }}
                    className={`flex items-center space-x-1 text-xs px-3 py-1.5 rounded-lg shrink-0 transition-colors ${
                      unlocked
                        ? 'bg-slate-700 hover:bg-teal-600 text-white'
                        : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {unlocked ? (
                      <>
                        <Navigation className="w-3.5 h-3.5" />
                        <span>Go</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5" />
                        <span>Locked</span>
                      </>
                    )}
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        <div className="pt-3 border-t border-slate-800 flex justify-between items-center text-xs text-slate-400">
          <span>
            Unlocked Regions: {unlockedAreas.length}/7 &bull; X={playerPos[0].toFixed(1)}, Z=
            {playerPos[2].toFixed(1)}
          </span>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="bg-teal-600 hover:bg-teal-500 text-white font-semibold px-6 py-2 rounded-xl"
          >
            Close Map
          </button>
        </div>
      </div>
    </div>
  );
};
