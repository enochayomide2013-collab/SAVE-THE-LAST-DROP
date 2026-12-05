/**
 * HUD & Collapsible Bottom Dock Component (Zero Viewport Occlusion, No backdrop-blur)
 */
import React, { useState } from 'react';
import {
  Droplet,
  Shield,
  Flashlight,
  Package,
  BookOpen,
  Map as MapIcon,
  Settings,
  Pause,
  ChevronUp,
  ChevronDown,
  Target,
  Sun,
  Moon,
  CloudRain,
  Radar,
  Gauge,
  FlaskConical,
  Compass,
  Zap,
  Flame,
  Wind,
  Route,
  Smartphone,
  Clock,
  RotateCcw,
  DoorOpen,
  ShieldAlert,
} from 'lucide-react';
import {
  Mission,
  AreaId,
  WeatherType,
  WaterSimulationState,
  GameMode,
  ChapterId,
  TimeAbilityState,
} from '../types';
import { AREA_METADATA } from '../game/worldCatalog';
import { soundManager } from '../audio/soundManager';

interface HUDProps {
  gameMode: GameMode;
  currentChapter: ChapterId;
  currentMission: Mission | undefined;
  waterSim: WaterSimulationState;
  currentArea: AreaId;
  timeOfDay: number;
  weather: WeatherType;
  stamina: number;
  isRunning: boolean;
  runToggled: boolean;
  exhausted: boolean;
  turboActive: boolean;
  flightActive: boolean;
  flightLockedHoursRemaining?: number;
  speedMph: number;
  missionTrailEnabled: boolean;
  missionTargetLabel: string | null;
  missionTargetDist: number;
  flashlightOn: boolean;
  notification: string | null;
  interactionPrompt: string | null;
  timeAbilities?: TimeAbilityState;
  activeInteriorName?: string | null;
  onToggleRun: () => void;
  onToggleTurbo: () => void;
  onToggleFlight: () => void;
  onToggleTimeStop?: () => void;
  onTriggerReverseTime?: () => void;
  onPunch?: () => void;
  onKick?: () => void;
  onExitInterior?: () => void;
  onToggleMissionTrail: () => void;
  onToggleFlashlight: () => void;
  onUseTool: (toolId: 'pressure_gauge' | 'water_test_kit' | 'inspection_scanner') => void;
  onCycleWeather: () => void;
  onOpenInventory: () => void;
  onOpenJournal: () => void;
  onOpenMap: () => void;
  onOpenPhone?: () => void;
  unreadNewsCount?: number;
  speedLimitMph?: number;
  onSetSpeedLimit?: (limit: number) => void;
  onOpenSettings: () => void;
  onOpenPause: () => void;
  onInteractClick: () => void;
}

export const HUD: React.FC<HUDProps> = ({
  gameMode,
  currentChapter,
  currentMission,
  waterSim,
  currentArea,
  timeOfDay,
  weather,
  stamina,
  isRunning,
  runToggled,
  exhausted,
  turboActive,
  flightActive,
  flightLockedHoursRemaining = 0,
  speedMph,
  missionTrailEnabled,
  missionTargetLabel,
  missionTargetDist,
  flashlightOn,
  notification,
  interactionPrompt,
  timeAbilities,
  activeInteriorName,
  onToggleRun,
  onToggleTurbo,
  onToggleFlight,
  onToggleTimeStop,
  onTriggerReverseTime,
  onPunch,
  onKick,
  onExitInterior,
  onToggleMissionTrail,
  onToggleFlashlight,
  onUseTool,
  onCycleWeather,
  onOpenInventory,
  onOpenJournal,
  onOpenMap,
  onOpenPhone,
  unreadNewsCount,
  speedLimitMph = 2000,
  onSetSpeedLimit,
  onOpenSettings,
  onOpenPause,
  onInteractClick,
}) => {
  const [dockCollapsed, setDockCollapsed] = useState(false);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);

  const formatAreaName = (area: AreaId) => AREA_METADATA[area]?.name || 'Aqualand';

  const formatTime = (h: number) => {
    const hrs = Math.floor(h);
    const mins = Math.floor((h - hrs) * 60);
    const phase =
      h >= 5.5 && h < 7.5
        ? 'Sunrise'
        : h >= 7.5 && h < 12
        ? 'Morning'
        : h >= 12 && h < 17
        ? 'Afternoon'
        : h >= 17 && h < 19.5
        ? 'Sunset'
        : 'Night';
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')} (${phase})`;
  };

  const formatWeather = (w: WeatherType) => {
    switch (w) {
      case 'clear':
        return 'Clear';
      case 'cloudy':
        return 'Cloudy';
      case 'light_rain':
        return 'Light Rain';
      case 'heavy_rain':
        return 'Heavy Rain';
      case 'morning_mist':
        return 'Morning Mist';
      case 'acid_rain':
        return 'Acid Rain';
    }
  };

  const isNight = timeOfDay < 5.5 || timeOfDay > 19.2;
  const pendingOptional = currentMission?.optionalObjectives?.find((o) => !o.completed);
  const turboIntensity = turboActive ? 0.35 + Math.min(1, speedMph / Math.max(1, speedLimitMph)) * 0.65 : 0;

  return (
    <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-4 z-30 select-none overflow-hidden">
      {/* Time Stop Perimeter Visual Aura */}
      {timeAbilities?.timeStopActive && (
        <div
          className="absolute inset-0 pointer-events-none border-4 border-sky-400/80"
          style={{
            background:
              'radial-gradient(circle at center, rgba(14,165,233,0.03) 55%, rgba(56,189,248,0.22) 100%)',
          }}
        />
      )}

      {/* Reverse Time Perimeter Visual Aura */}
      {timeAbilities?.reverseTimeActive && (
        <div
          className="absolute inset-0 pointer-events-none border-4 border-amber-400/85"
          style={{
            background:
              'radial-gradient(circle at center, rgba(245,158,11,0.03) 55%, rgba(251,191,36,0.24) 100%)',
          }}
        />
      )}

      {/* Animated Radial Motion Blur & Speed Lines Perimeter Overlay whenever Flash Turbo is enabled */}
      {turboActive && (
        <div
          className="absolute inset-0 pointer-events-none turbo-blur-vignette"
          style={{
            opacity: turboIntensity,
            background:
              'radial-gradient(circle at center, rgba(0,0,0,0) 46%, rgba(250,204,21,0.16) 76%, rgba(56,189,248,0.34) 100%)',
          }}
        >
          <svg
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full turbo-streak-anim"
          >
            {Array.from({ length: 28 }).map((_, idx) => {
              const angle = (idx / 28) * Math.PI * 2;
              const inner = idx % 2 === 0 ? 310 : 355;
              const outer = 720;
              const x1 = 500 + Math.cos(angle) * inner;
              const y1 = 500 + Math.sin(angle) * inner;
              const x2 = 500 + Math.cos(angle) * outer;
              const y2 = 500 + Math.sin(angle) * outer;
              return (
                <line
                  key={idx}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={idx % 2 === 0 ? '#fde047' : '#38bdf8'}
                  strokeWidth={idx % 3 === 0 ? '4' : '2.2'}
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
        </div>
      )}

      {/* Top Bar */}
      <div className="relative z-10 flex flex-wrap justify-between items-start gap-2 w-full">
        {/* Top-Left: Mode/Chapter, Location, Interior, Time Stop/Reverse Badges, Speed, Waypoint, Time, Weather */}
        <div className="flex flex-wrap items-center gap-2 pointer-events-auto">
          <div className="bg-emerald-950/90 border border-emerald-500/50 text-emerald-200 px-3 py-2 rounded-xl shadow-lg flex items-center space-x-1.5 text-xs font-bold">
            {gameMode === 'free_exploration' ? (
              <>
                <Compass className="w-3.5 h-3.5 text-cyan-300" />
                <span>Free Exploration</span>
              </>
            ) : (
              <span>Chapter {currentChapter}</span>
            )}
          </div>

          <div className="bg-slate-900/90 border border-teal-500/40 text-white px-3.5 py-2 rounded-xl shadow-lg flex items-center space-x-2">
            <MapIcon className="w-4 h-4 text-teal-400" />
            <span className="font-semibold text-xs sm:text-sm">{formatAreaName(currentArea)}</span>
          </div>

          {activeInteriorName && (
            <button
              onClick={onExitInterior}
              className="bg-indigo-950/95 hover:bg-indigo-900 border border-indigo-400 text-indigo-100 px-3 py-2 rounded-xl shadow-lg flex items-center space-x-1.5 text-xs font-bold"
              title="Exit Building back to Aqualand"
            >
              <DoorOpen className="w-3.5 h-3.5 text-indigo-300" />
              <span>Inside: {activeInteriorName} (Exit)</span>
            </button>
          )}

          {timeAbilities?.timeStopActive && (
            <div className="bg-sky-950/95 border border-sky-400 text-sky-100 px-3 py-2 rounded-xl shadow-lg flex items-center space-x-1.5 text-xs font-black">
              <Clock className="w-3.5 h-3.5 text-sky-300" />
              <span>TIME FROZEN ({timeAbilities.timeStopRemainingSec.toFixed(1)}s)</span>
            </div>
          )}

          {timeAbilities?.reverseTimeActive && (
            <div className="bg-amber-950/95 border border-amber-400 text-amber-100 px-3 py-2 rounded-xl shadow-lg flex items-center space-x-1.5 text-xs font-black">
              <RotateCcw className="w-3.5 h-3.5 text-amber-300" />
              <span>REWINDING TIME</span>
            </div>
          )}

          {flightLockedHoursRemaining > 0.05 && (
            <div className="bg-rose-950/90 border border-rose-500/60 text-rose-200 px-3 py-2 rounded-xl shadow-lg flex items-center space-x-1.5 text-xs font-bold">
              <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
              <span>Flight Lock: {flightLockedHoursRemaining.toFixed(1)}h</span>
            </div>
          )}

          {missionTrailEnabled && missionTargetLabel && (
            <div className="bg-teal-950/90 border border-teal-400/70 text-teal-100 px-3 py-2 rounded-xl shadow-lg flex items-center space-x-1.5 text-xs font-semibold">
              <Route className="w-3.5 h-3.5 text-teal-300" />
              <span>
                Trail &rarr; {missionTargetLabel} ({missionTargetDist}m)
              </span>
            </div>
          )}

          {turboActive && (
            <div className="bg-amber-950/90 border border-amber-400 text-amber-200 px-3 py-2 rounded-xl shadow-lg flex items-center space-x-2 text-xs font-bold">
              <Flame className="w-3.5 h-3.5 text-amber-300" />
              <span>{speedMph} / {speedLimitMph} MPH</span>
              <span className="text-[10px] text-amber-400 bg-amber-900/60 px-1.5 py-0.5 rounded border border-amber-500/40 font-mono">
                TURBO
              </span>
            </div>
          )}

          {flightActive && (
            <div className="bg-sky-950/90 border border-sky-400 text-sky-200 px-3 py-2 rounded-xl shadow-lg flex items-center space-x-1.5 text-xs font-bold">
              <Wind className="w-3.5 h-3.5 text-sky-300" />
              <span>FLIGHT (SPACE Up / CTRL Down)</span>
            </div>
          )}

          <div className="bg-slate-900/90 border border-slate-700 text-slate-200 px-3 py-2 rounded-xl shadow-lg flex items-center space-x-2 text-xs">
            {isNight ? (
              <Moon className="w-4 h-4 text-indigo-300" />
            ) : (
              <Sun className="w-4 h-4 text-amber-300" />
            )}
            <span>{formatTime(timeOfDay)}</span>
          </div>

          <button
            onClick={() => {
              soundManager.playClick();
              onCycleWeather();
            }}
            className="bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-slate-200 px-3 py-2 rounded-xl shadow-lg flex items-center space-x-1.5 text-xs transition-colors"
            title="Switch Weather"
          >
            <CloudRain className="w-4 h-4 text-cyan-300" />
            <span>{formatWeather(weather)}</span>
          </button>
        </div>

        {/* Top-Right: Water Simulation Readout & Pause */}
        <div className="flex items-center space-x-2 pointer-events-auto">
          <div className="bg-slate-900/90 border border-cyan-500/40 text-white px-3.5 py-1.5 rounded-xl shadow-lg flex items-center space-x-2">
            <Droplet className="w-4 h-4 text-cyan-400" />
            <div className="flex flex-col leading-tight">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider">Supply</span>
              <span className="font-bold text-xs text-cyan-200">
                {Math.round(waterSim.communitySupplyPct)}%
              </span>
            </div>
          </div>

          <div className="bg-slate-900/90 border border-emerald-500/40 text-white px-3.5 py-1.5 rounded-xl shadow-lg flex items-center space-x-2">
            <Shield className="w-4 h-4 text-emerald-400" />
            <div className="flex flex-col leading-tight">
              <span className="text-[10px] text-slate-400 uppercase tracking-wider">Quality</span>
              <span className="font-bold text-xs text-emerald-200">
                {Math.round(waterSim.waterQualityPct)}%
              </span>
            </div>
          </div>

          <div className="hidden md:flex bg-slate-900/90 border border-slate-700 text-white px-3.5 py-1.5 rounded-xl shadow-lg flex-col leading-tight">
            <span className="text-[10px] text-slate-400 uppercase tracking-wider">Leak Loss</span>
            <span className="font-bold text-xs text-amber-300">{waterSim.leakLossPerMin} L/m</span>
          </div>

          <button
            onClick={() => {
              soundManager.playClick();
              onOpenPause();
            }}
            className="bg-slate-900/90 hover:bg-slate-800 border border-slate-700 text-white p-2.5 rounded-xl shadow-lg transition-colors"
            title="Pause Menu (Esc)"
          >
            <Pause className="w-4 h-4 text-slate-300" />
          </button>
        </div>
      </div>

      {/* Toast Notification & Interaction Prompt */}
      <div className="flex flex-col items-center space-y-3 pointer-events-none">
        {notification && (
          <div className="bg-emerald-950/95 border border-emerald-400/60 text-emerald-100 px-5 py-2.5 rounded-xl shadow-xl text-sm font-medium text-center max-w-xl">
            {notification}
          </div>
        )}

        {interactionPrompt && (
          <button
            onClick={onInteractClick}
            className="pointer-events-auto bg-teal-950/95 hover:bg-teal-900 border-2 border-teal-400/70 text-teal-100 px-5 py-2.5 rounded-xl shadow-2xl flex items-center space-x-2 transition-colors"
          >
            <Target className="w-4 h-4 text-teal-300" />
            <span className="font-bold text-sm tracking-wide">{interactionPrompt}</span>
          </button>
        )}
      </div>

      {/* Unified Collapsible Bottom Control Dock */}
      <div className="self-center flex flex-col items-center w-full max-w-5xl pointer-events-auto">
        <button
          onClick={() => {
            soundManager.playClick();
            setDockCollapsed(!dockCollapsed);
          }}
          className="bg-slate-900/90 hover:bg-slate-800 border border-b-0 border-slate-700 text-slate-300 px-4 py-1 rounded-t-xl text-xs font-medium flex items-center space-x-1 shadow-lg transition-colors"
        >
          <span>{dockCollapsed ? 'Show Controls' : 'Hide Controls'}</span>
          {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
        </button>

        {!dockCollapsed && (
          <div className="bg-slate-900/95 border border-slate-700/90 w-full p-3.5 rounded-2xl shadow-2xl flex flex-col lg:flex-row items-center justify-between gap-3">
            {/* Active Mission / Exploration Status + Stamina */}
            <div className="flex flex-col space-y-2 flex-1 w-full lg:w-auto min-w-0">
              {gameMode === 'free_exploration' ? (
                <div className="flex items-start space-x-2.5 bg-slate-950/80 border border-slate-800 px-3 py-2 rounded-xl">
                  <Compass className="w-4 h-4 text-cyan-400 mt-0.5 shrink-0" />
                  <div className="flex flex-col min-w-0">
                    <span className="text-[10px] text-cyan-400 font-bold uppercase tracking-wider">
                      Free Exploration
                    </span>
                    <span className="text-xs text-slate-300 truncate">
                      Explore 13 Aqualand districts, enter buildings, chat with NPCs, or launch 3D races.
                    </span>
                  </div>
                </div>
              ) : (
                currentMission && (
                  <div className="flex items-start space-x-2.5 bg-slate-950/80 border border-slate-800 px-3 py-2 rounded-xl">
                    <BookOpen className="w-4 h-4 text-teal-400 mt-0.5 shrink-0" />
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center space-x-2">
                        <span className="text-[10px] text-teal-400 font-bold uppercase tracking-wider shrink-0">
                          Mission {currentMission.id}
                        </span>
                        <span className="text-xs font-bold text-white truncate">
                          {currentMission.title}
                        </span>
                      </div>
                      <span className="text-xs text-slate-300 truncate">
                        {currentMission.objectives.find((o) => !o.completed)?.text ||
                          currentMission.description}
                      </span>
                      {pendingOptional && (
                        <span className="text-[10px] text-amber-300 truncate">
                          Optional: {pendingOptional.text}
                        </span>
                      )}
                    </div>
                  </div>
                )
              )}

              {/* Stamina Bar + Run Status */}
              <div className="flex items-center space-x-2 px-1">
                <span className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold w-14">
                  Stamina
                </span>
                <div className="flex-1 h-2 bg-slate-800 rounded-md overflow-hidden border border-slate-700">
                  <div
                    className={`h-full transition-all duration-100 ${
                      exhausted
                        ? 'bg-amber-400'
                        : isRunning
                        ? 'bg-cyan-400'
                        : 'bg-emerald-400'
                    }`}
                    style={{ width: `${Math.round(stamina)}%` }}
                  />
                </div>
                <span className="text-[10px] font-mono text-slate-300 w-8 text-right">
                  {Math.round(stamina)}%
                </span>
                <span
                  className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                    exhausted
                      ? 'bg-amber-950/80 text-amber-300 border border-amber-500/40'
                      : isRunning
                      ? 'bg-cyan-950/80 text-cyan-200 border border-cyan-400/50'
                      : runToggled
                      ? 'bg-teal-950/80 text-teal-300 border border-teal-500/40'
                      : 'text-slate-400'
                  }`}
                >
                  {exhausted
                    ? 'Recovering'
                    : isRunning
                    ? 'Running'
                    : runToggled
                    ? 'Run On (R)'
                    : 'Shift / R Run'}
                </span>
              </div>
            </div>

            {/* Active Tools, Time Powers & Menu Dock */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                onClick={(e) => {
                  e.currentTarget.blur();
                  soundManager.playClick();
                  onToggleRun();
                }}
                className={`px-2.5 py-2 rounded-xl border transition-colors flex items-center space-x-1 text-xs font-semibold ${
                  runToggled || isRunning
                    ? 'bg-cyan-600/30 border-cyan-400 text-cyan-200'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
                title="Toggle Run Mode (R) or Hold Shift"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>Run</span>
              </button>

              <button
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleTurbo();
                }}
                className={`px-2.5 py-2 rounded-xl border transition-colors flex items-center space-x-1 text-xs font-semibold ${
                  turboActive
                    ? 'bg-amber-600/40 border-amber-400 text-amber-200'
                    : 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-700'
                }`}
                title={`Flash Turbo (Max ${speedLimitMph} MPH) (T)`}
              >
                <Flame className="w-3.5 h-3.5" />
                <span>Turbo</span>
              </button>

              {/* Speed Governor Limiter Trigger & Popover */}
              <div className="relative">
                <button
                  onClick={(e) => {
                    e.currentTarget.blur();
                    setShowSpeedMenu((prev) => !prev);
                  }}
                  className={`px-2.5 py-2 rounded-xl border transition-colors flex items-center space-x-1 text-xs font-semibold ${
                    showSpeedMenu
                      ? 'bg-amber-600/40 border-amber-400 text-amber-100'
                      : 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-700'
                  }`}
                  title="Configure Max Flash Turbo Speed Limit (200 - 2,500 MPH)"
                >
                  <Gauge className="w-3.5 h-3.5 text-amber-400" />
                  <span className="font-mono font-bold">{speedLimitMph}</span>
                </button>

                {showSpeedMenu && (
                  <div className="absolute bottom-full mb-2 left-0 w-64 bg-slate-900 border border-amber-500/60 rounded-2xl p-3.5 shadow-2xl z-50 pointer-events-auto space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                      <div className="flex items-center space-x-1.5 text-amber-300 font-bold text-xs">
                        <Gauge className="w-4 h-4 text-amber-400" />
                        <span>SPEED GOVERNOR</span>
                      </div>
                      <span className="font-mono text-xs font-extrabold text-amber-300 bg-amber-950/80 px-2 py-0.5 rounded border border-amber-500/40">
                        {speedLimitMph} MPH
                      </span>
                    </div>

                    <div>
                      <div className="text-[10px] font-semibold text-slate-400 mb-1.5 uppercase tracking-wider">
                        Preset Limits:
                      </div>
                      <div className="grid grid-cols-4 gap-1">
                        {[500, 1000, 2000, 2500].map((preset) => {
                          const active = speedLimitMph === preset;
                          return (
                            <button
                              key={preset}
                              onClick={() => {
                                soundManager.playClick();
                                onSetSpeedLimit?.(preset);
                              }}
                              className={`py-1.5 px-1 rounded-lg text-[10px] font-bold transition-all text-center ${
                                active
                                  ? 'bg-amber-500 text-slate-950 shadow-md ring-1 ring-amber-300'
                                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
                              }`}
                            >
                              {preset}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[10px] text-slate-400 mb-1 font-medium">
                        <span>200 MPH</span>
                        <span>2,500 MPH (Max)</span>
                      </div>
                      <input
                        type="range"
                        min="200"
                        max="2500"
                        step="50"
                        value={speedLimitMph}
                        onChange={(e) => onSetSpeedLimit?.(Number(e.target.value))}
                        className="w-full accent-amber-400 cursor-pointer h-2 bg-slate-700 rounded-lg appearance-none"
                      />
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleFlight();
                }}
                className={`px-2.5 py-2 rounded-xl border transition-colors flex items-center space-x-1 text-xs font-semibold ${
                  flightLockedHoursRemaining > 0.05
                    ? 'bg-rose-950/60 border-rose-500/50 text-rose-300'
                    : flightActive
                    ? 'bg-sky-600/40 border-sky-400 text-sky-200'
                    : 'bg-slate-800 border-slate-700 text-sky-300 hover:bg-slate-700'
                }`}
                title="Toggle Flight Mode (G)"
              >
                <Wind className="w-3.5 h-3.5" />
                <span>{flightLockedHoursRemaining > 0.05 ? 'Locked' : 'Fly'}</span>
              </button>

              {/* Time Stop (I) & Reverse Time (O) */}
              <button
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleTimeStop?.();
                }}
                className={`px-2.5 py-2 rounded-xl border transition-colors flex items-center space-x-1 text-xs font-semibold ${
                  timeAbilities?.timeStopActive
                    ? 'bg-sky-500/40 border-sky-300 text-sky-100'
                    : (timeAbilities?.timeStopCooldownSec ?? 0) > 0.1
                    ? 'bg-slate-900 border-slate-700 text-slate-500'
                    : 'bg-slate-800 border-slate-700 text-sky-300 hover:bg-slate-700'
                }`}
                title="Time Stop (I): Freeze NPCs, vehicles, wildlife & clock for 10s"
              >
                <Clock className="w-3.5 h-3.5" />
                <span>
                  {timeAbilities?.timeStopActive
                    ? `${timeAbilities.timeStopRemainingSec.toFixed(0)}s`
                    : (timeAbilities?.timeStopCooldownSec ?? 0) > 0.1
                    ? `${Math.ceil(timeAbilities!.timeStopCooldownSec)}s`
                    : 'Stop [I]'}
                </span>
              </button>

              <button
                onClick={(e) => {
                  e.currentTarget.blur();
                  onTriggerReverseTime?.();
                }}
                className={`px-2.5 py-2 rounded-xl border transition-colors flex items-center space-x-1 text-xs font-semibold ${
                  timeAbilities?.reverseTimeActive
                    ? 'bg-amber-500/40 border-amber-300 text-amber-100'
                    : (timeAbilities?.reverseTimeCooldownSec ?? 0) > 0.1
                    ? 'bg-slate-900 border-slate-700 text-slate-500'
                    : 'bg-slate-800 border-slate-700 text-amber-300 hover:bg-slate-700'
                }`}
                title="Reverse Time (O): Rewind up to 8s of world movement"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>
                  {timeAbilities?.reverseTimeActive
                    ? 'Rewind'
                    : (timeAbilities?.reverseTimeCooldownSec ?? 0) > 0.1
                    ? `${Math.ceil(timeAbilities!.reverseTimeCooldownSec)}s`
                    : 'Rewind [O]'}
                </span>
              </button>

              <button
                onClick={(e) => {
                  e.currentTarget.blur();
                  onPunch?.();
                }}
                className="px-2.5 py-2 rounded-xl border bg-rose-950/80 hover:bg-rose-900 border-rose-500/70 text-rose-100 transition-colors flex items-center space-x-1 text-xs font-bold"
                title="Punch nearby robbers sky-high [Q]"
              >
                <span>Punch [Q]</span>
              </button>

              <button
                onClick={(e) => {
                  e.currentTarget.blur();
                  onKick?.();
                }}
                className="px-2.5 py-2 rounded-xl border bg-orange-950/80 hover:bg-orange-900 border-orange-500/70 text-orange-100 transition-colors flex items-center space-x-1 text-xs font-bold"
                title="Spinning Kick — launch robbers dramatically through the air [K]"
              >
                <span>Kick [K]</span>
              </button>

              <button
                onClick={(e) => {
                  e.currentTarget.blur();
                  onToggleMissionTrail();
                }}
                className={`px-2.5 py-2 rounded-xl border transition-colors flex items-center space-x-1 text-xs font-semibold ${
                  missionTrailEnabled
                    ? 'bg-teal-600/40 border-teal-400 text-teal-200'
                    : 'bg-slate-800 border-slate-700 text-teal-300 hover:bg-slate-700'
                }`}
                title="Toggle Mission Guide Trail (V)"
              >
                <Route className="w-3.5 h-3.5" />
                <span>Trail</span>
              </button>

              <button
                onClick={() => {
                  soundManager.playClick();
                  onUseTool('pressure_gauge');
                }}
                className="p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-cyan-300 rounded-xl transition-colors"
                title="Use Pressure Gauge"
              >
                <Gauge className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  soundManager.playClick();
                  onUseTool('water_test_kit');
                }}
                className="p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-emerald-300 rounded-xl transition-colors"
                title="Use Water Testing Kit"
              >
                <FlaskConical className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  soundManager.playClick();
                  onUseTool('inspection_scanner');
                }}
                className="p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-teal-300 rounded-xl transition-colors"
                title="Pulse Portable Inspection Device"
              >
                <Radar className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  soundManager.playClick();
                  onToggleFlashlight();
                }}
                className={`p-2 rounded-xl border transition-colors ${
                  flashlightOn
                    ? 'bg-amber-600/30 border-amber-400 text-amber-300'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
                title="Flashlight (F)"
              >
                <Flashlight className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  soundManager.playClick();
                  onOpenInventory();
                }}
                className="p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 rounded-xl transition-colors"
                title="Inventory (Tab)"
              >
                <Package className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  soundManager.playClick();
                  onOpenJournal();
                }}
                className="p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 rounded-xl transition-colors"
                title="Story Journal (J)"
              >
                <BookOpen className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  soundManager.playClick();
                  onOpenMap();
                }}
                className="p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 rounded-xl transition-colors"
                title="Map (M)"
              >
                <MapIcon className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  soundManager.playClick();
                  onOpenPhone?.();
                }}
                className="relative p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 rounded-xl transition-colors"
                title="Tobi's Smartphone & Emergency 911 (P)"
              >
                <Smartphone className="w-4 h-4 text-cyan-400" />
                {(unreadNewsCount ?? 0) > 0 && (
                  <span className="absolute -top-1 -right-1 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow">
                    {unreadNewsCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => {
                  soundManager.playClick();
                  onOpenSettings();
                }}
                className="p-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 rounded-xl transition-colors"
                title="Settings"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
