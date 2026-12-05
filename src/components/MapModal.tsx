/**
 * Interactive 13-District Aqualand Map Modal with Live Player GPS, Active World Events & Fast Travel
 */
import React from 'react';
import { X, Map as MapIcon, Navigation, Lock, AlertTriangle } from 'lucide-react';
import { AreaId, GameMode, WorldEvent } from '../types';
import { AREA_METADATA } from '../game/worldCatalog';
import { soundManager } from '../audio/soundManager';

interface MapModalProps {
  currentArea: AreaId;
  playerPos: [number, number, number];
  unlockedAreas: AreaId[];
  gameMode: GameMode;
  activeEvents?: WorldEvent[];
  damagedDistricts?: AreaId[];
  onFastTravel: (x: number, z: number, areaName: string) => void;
  onClose: () => void;
}

const REGION_LIST: Array<{
  id: AreaId;
  unlockHint: string;
  spawn: [number, number];
  mapX: number;
  mapY: number;
}> = [
  { id: 'windmill_valley', unlockHint: 'Mission 5', spawn: [-60, -55], mapX: 16, mapY: 16 },
  { id: 'hilltop_reservoir', unlockHint: 'Chapter 3', spawn: [0, -56], mapX: 48, mapY: 15 },
  { id: 'greenfields', unlockHint: 'Open Belt', spawn: [54, -48], mapX: 74, mapY: 20 },
  { id: 'highland_ridge', unlockHint: 'Open Ridge', spawn: [66, -74], mapX: 84, mapY: 12 },
  { id: 'water_station', unlockHint: 'Chapter 2', spawn: [16, -15], mapX: 66, mapY: 36 },
  { id: 'west_orchard', unlockHint: 'Mission 2', spawn: [-53, 5], mapX: 16, mapY: 48 },
  { id: 'riverbank', unlockHint: 'Mission 2', spawn: [-20, 4], mapX: 33, mapY: 48 },
  { id: 'village_centre', unlockHint: 'Unlocked', spawn: [0, 4], mapX: 50, mapY: 48 },
  { id: 'market_quarter', unlockHint: 'Unlocked', spawn: [29, 10], mapX: 70, mapY: 54 },
  { id: 'savanna_outpost', unlockHint: 'Chapter 2', spawn: [70, 10], mapX: 86, mapY: 56 },
  { id: 'forest_trail', unlockHint: 'Chapter 2', spawn: [0, 22], mapX: 50, mapY: 70 },
  { id: 'river_delta', unlockHint: 'Mission 5', spawn: [-35, 85], mapX: 28, mapY: 82 },
  { id: 'fishermans_haven', unlockHint: 'Harbor Open', spawn: [-24, 114], mapX: 34, mapY: 93 },
];

export const MapModal: React.FC<MapModalProps> = ({
  currentArea,
  playerPos,
  unlockedAreas,
  gameMode,
  activeEvents = [],
  damagedDistricts = [],
  onFastTravel,
  onClose,
}) => {
  // Map world coordinates [-85..95] x [-88..128] onto 5..95%
  const dotLeft = Math.max(5, Math.min(95, ((playerPos[0] + 85) / 180) * 100));
  const dotTop = Math.max(5, Math.min(95, ((playerPos[2] + 88) / 216) * 100));

  return (
    <div className="absolute inset-0 bg-slate-950/90 flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-5xl rounded-2xl p-6 shadow-2xl flex flex-col max-h-[90vh]">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="bg-teal-900/50 p-2.5 rounded-xl border border-teal-500/40">
              <MapIcon className="w-5 h-5 text-teal-300" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Aqualand Regional Map (13 Districts)</h2>
              <p className="text-xs text-slate-400">
                {gameMode === 'free_exploration'
                  ? 'Free Exploration: Click any district to fast travel • Live event beacons shown'
                  : 'Click an unlocked district to fast travel • Live GPS & Emergency radar active'}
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
          <div className="relative h-80 md:h-auto min-h-[340px] rounded-xl border border-slate-700 bg-gradient-to-b from-emerald-950 via-teal-950 to-slate-900 overflow-hidden">
            {/* River & Southern Ocean */}
            <div className="absolute left-[29%] top-0 bottom-0 w-4 bg-cyan-600/40 border-x border-cyan-400/30" />
            <div className="absolute inset-x-0 bottom-0 h-10 bg-cyan-700/45 border-t border-cyan-400/30" />
            {/* Main village roads */}
            <div className="absolute left-[14%] right-[12%] top-[48%] h-2 bg-amber-800/60" />
            <div className="absolute left-[50%] top-[14%] bottom-[22%] w-2 bg-amber-800/60" />

            {REGION_LIST.map((reg) => {
              const meta = AREA_METADATA[reg.id];
              const active = reg.id === currentArea;
              const unlocked = unlockedAreas.includes(reg.id);
              const hasEvent = activeEvents.some((e) => e.district === reg.id && e.status !== 'resolved');
              const isDamaged = damagedDistricts.includes(reg.id);
              return (
                <button
                  key={reg.id}
                  disabled={!unlocked}
                  onClick={() => {
                    soundManager.playClick();
                    onFastTravel(reg.spawn[0], reg.spawn[1], meta.name);
                  }}
                  style={{ left: `${reg.mapX}%`, top: `${reg.mapY}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 px-2 py-1 rounded-lg border text-[10px] font-semibold shadow-lg transition-colors flex items-center space-x-1 whitespace-nowrap ${
                    !unlocked
                      ? 'bg-slate-950/90 border-slate-700 text-slate-500 cursor-not-allowed'
                      : isDamaged
                      ? 'bg-rose-950/95 border-rose-400 text-rose-100'
                      : active
                      ? 'bg-teal-600 border-teal-300 text-white'
                      : 'bg-slate-900/90 hover:bg-slate-800 border-slate-600 text-slate-200'
                  }`}
                >
                  {!unlocked && <Lock className="w-2.5 h-2.5 shrink-0" />}
                  {(hasEvent || isDamaged) && (
                    <AlertTriangle className="w-2.5 h-2.5 text-amber-300 shrink-0" />
                  )}
                  <span>{meta.name.replace('Aqualand ', '').replace(' Agricultural Belt', '').replace(' Overlook', '')}</span>
                </button>
              );
            })}

            {/* Tobi Live GPS Dot */}
            <div
              style={{ left: `${dotLeft}%`, top: `${dotTop}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-amber-400 border-2 border-white shadow-md pointer-events-none"
              title="Tobi's Live Position"
            />
          </div>

          {/* 13 District Directory Cards */}
          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {REGION_LIST.map((reg) => {
              const meta = AREA_METADATA[reg.id];
              const isCurrent = reg.id === currentArea;
              const unlocked = unlockedAreas.includes(reg.id);
              const zoneEvents = activeEvents.filter((e) => e.district === reg.id && e.status !== 'resolved');
              const isDamaged = damagedDistricts.includes(reg.id);

              return (
                <div
                  key={reg.id}
                  className={`border p-3 rounded-xl flex items-center justify-between gap-2 ${
                    !unlocked
                      ? 'bg-slate-900/60 border-slate-800 opacity-70'
                      : isDamaged
                      ? 'bg-rose-950/40 border-rose-500/60'
                      : isCurrent
                      ? 'bg-teal-950/50 border-teal-400'
                      : 'bg-slate-800/50 border-slate-700'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <h3 className="text-xs sm:text-sm font-bold text-white">{meta.name}</h3>
                      {isCurrent && (
                        <span className="text-[10px] bg-teal-600/40 text-teal-200 px-1.5 py-0.5 rounded font-semibold">
                          Here
                        </span>
                      )}
                      {isDamaged && (
                        <span className="text-[10px] bg-rose-900 text-rose-200 px-1.5 py-0.5 rounded font-semibold">
                          Needs Rebuild
                        </span>
                      )}
                      {zoneEvents.length > 0 && (
                        <span className="text-[10px] bg-amber-900 text-amber-200 px-1.5 py-0.5 rounded font-semibold">
                          {zoneEvents.length} Active Alert
                        </span>
                      )}
                      {!unlocked && (
                        <span className="text-[10px] bg-slate-800 text-slate-400 px-1.5 py-0.5 rounded font-semibold">
                          {reg.unlockHint}
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-300 mt-0.5">{meta.shortDesc}</p>
                  </div>
                  <button
                    disabled={!unlocked}
                    onClick={() => {
                      soundManager.playClick();
                      onFastTravel(reg.spawn[0], reg.spawn[1], meta.name);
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
            Unlocked Districts: {unlockedAreas.length}/13 &bull; X={playerPos[0].toFixed(1)}, Z=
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
