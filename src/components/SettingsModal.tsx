/**
 * Settings Modal with Audio, Camera, Graphics Presets, Accessibility, and Key Remapping
 */
import React, { useEffect, useState } from 'react';
import { X, Settings as SettingsIcon, Gauge, Flame } from 'lucide-react';
import { GameSettings, KeyBindings } from '../types';
import { DEFAULT_KEY_BINDINGS } from '../game/gameData';
import { soundManager } from '../audio/soundManager';

interface SettingsModalProps {
  settings: GameSettings;
  onUpdateSettings: (newSettings: GameSettings) => void;
  onClose: () => void;
}

const KEY_LABELS: { key: keyof KeyBindings; label: string }[] = [
  { key: 'forward', label: 'Move Forward' },
  { key: 'backward', label: 'Move Backward' },
  { key: 'left', label: 'Move Left' },
  { key: 'right', label: 'Move Right' },
  { key: 'sprint', label: 'Run / Sprint (Hold)' },
  { key: 'runToggle', label: 'Toggle Run Mode' },
  { key: 'turboToggle', label: 'Flash Turbo (677 MPH)' },
  { key: 'flightToggle', label: 'Toggle Flight Mode' },
  { key: 'missionTrailToggle', label: 'Mission Guide Trail' },
  { key: 'jump', label: 'Jump / Fly Up' },
  { key: 'crouch', label: 'Crouch / Fly Down' },
  { key: 'interact', label: 'Interact' },
  { key: 'flashlight', label: 'Flashlight' },
  { key: 'timeStop', label: 'Time Stop (10s)' },
  { key: 'reverseTime', label: 'Reverse Time (8s)' },
  { key: 'stepUpBoost', label: 'Step Up Boost (Race)' },
  { key: 'phone', label: 'Smartphone' },
  { key: 'inventory', label: 'Inventory' },
  { key: 'journal', label: 'Mission Journal' },
  { key: 'map', label: 'World Map' },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  onUpdateSettings,
  onClose,
}) => {
  const [tab, setTab] = useState<'general' | 'controls'>('general');
  const [listeningKey, setListeningKey] = useState<keyof KeyBindings | null>(null);

  const handleChange = <K extends keyof GameSettings>(key: K, value: GameSettings[K]) => {
    const updated = { ...settings, [key]: value };
    onUpdateSettings(updated);
    if (key === 'masterVolume' || key === 'musicVolume' || key === 'sfxVolume') {
      soundManager.setVolumes(updated.masterVolume, updated.musicVolume, updated.sfxVolume);
    }
  };

  useEffect(() => {
    if (!listeningKey) return;
    const onKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      const updatedBindings = { ...settings.keyBindings, [listeningKey]: e.code };
      handleChange('keyBindings', updatedBindings);
      setListeningKey(null);
      soundManager.playClick();
    };
    window.addEventListener('keydown', onKey, { once: true });
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <div className="absolute inset-0 bg-slate-950/90 flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-2xl p-6 shadow-2xl flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="bg-teal-900/50 p-2.5 rounded-xl border border-teal-500/40">
              <SettingsIcon className="w-5 h-5 text-teal-300" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Game Settings &amp; Accessibility</h2>
              <p className="text-xs text-slate-400">
                Audio, camera, graphics quality, subtitles, and control remapping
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

        <div className="flex space-x-2 pt-4">
          <button
            onClick={() => {
              soundManager.playClick();
              setTab('general');
            }}
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold ${
              tab === 'general'
                ? 'bg-teal-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Audio, Video &amp; Accessibility
          </button>
          <button
            onClick={() => {
              soundManager.playClick();
              setTab('controls');
            }}
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold ${
              tab === 'controls'
                ? 'bg-teal-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Key Remapping
          </button>
        </div>

        {tab === 'general' ? (
          <div className="py-4 space-y-4 overflow-y-auto pr-1">
            {/* Volumes */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-800/50 p-4 rounded-xl border border-slate-700/70">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
                  <span>Master</span>
                  <span>{Math.round(settings.masterVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.masterVolume}
                  onChange={(e) => handleChange('masterVolume', Number(e.target.value))}
                  className="w-full accent-teal-500 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
                  <span>Music</span>
                  <span>{Math.round(settings.musicVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.musicVolume}
                  onChange={(e) => handleChange('musicVolume', Number(e.target.value))}
                  className="w-full accent-teal-500 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
                  <span>SFX</span>
                  <span>{Math.round(settings.sfxVolume * 100)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={settings.sfxVolume}
                  onChange={(e) => handleChange('sfxVolume', Number(e.target.value))}
                  className="w-full accent-teal-500 cursor-pointer"
                />
              </div>
            </div>

            {/* Camera */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-800/50 p-4 rounded-xl border border-slate-700/70">
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
                  <span>Sensitivity</span>
                  <span>{settings.mouseSensitivity.toFixed(1)}x</span>
                </div>
                <input
                  type="range"
                  min="0.4"
                  max="2.5"
                  step="0.1"
                  value={settings.mouseSensitivity}
                  onChange={(e) => handleChange('mouseSensitivity', Number(e.target.value))}
                  className="w-full accent-teal-500 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
                  <span>Camera FOV</span>
                  <span>{settings.cameraFov}&deg;</span>
                </div>
                <input
                  type="range"
                  min="45"
                  max="85"
                  step="5"
                  value={settings.cameraFov}
                  onChange={(e) => handleChange('cameraFov', Number(e.target.value))}
                  className="w-full accent-teal-500 cursor-pointer"
                />
              </div>
              <div>
                <div className="flex justify-between text-xs font-semibold text-slate-300 mb-1">
                  <span>Cam Distance</span>
                  <span>{settings.cameraDistance.toFixed(1)}m</span>
                </div>
                <input
                  type="range"
                  min="4.0"
                  max="11.0"
                  step="0.5"
                  value={settings.cameraDistance}
                  onChange={(e) => handleChange('cameraDistance', Number(e.target.value))}
                  className="w-full accent-teal-500 cursor-pointer"
                />
              </div>
            </div>

            {/* Graphics Quality & Shadows */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-800/50 p-4 rounded-xl border border-slate-700/70">
              <div className="flex items-center space-x-2">
                <span className="text-xs font-semibold text-slate-300">Graphics Preset:</span>
                {(['low', 'medium', 'high'] as const).map((q) => (
                  <button
                    key={q}
                    onClick={() => {
                      soundManager.playClick();
                      handleChange('graphicsQuality', q);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold uppercase ${
                      settings.graphicsQuality === q
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
              <label className="flex items-center space-x-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.shadowsEnabled}
                  onChange={(e) => handleChange('shadowsEnabled', e.target.checked)}
                  className="accent-teal-500"
                />
                <span>Dynamic Shadows</span>
              </label>
            </div>

            {/* Accessibility */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-800/50 p-4 rounded-xl border border-slate-700/70">
              <div className="flex items-center space-x-2">
                <span className="text-xs font-semibold text-slate-300">Dialogue Text Size:</span>
                {(['small', 'medium', 'large'] as const).map((sz) => (
                  <button
                    key={sz}
                    onClick={() => {
                      soundManager.playClick();
                      handleChange('dialogueTextSize', sz);
                    }}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize ${
                      settings.dialogueTextSize === sz
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-700 text-slate-300'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
              <label className="flex items-center space-x-2 text-xs text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.subtitlesEnabled}
                  onChange={(e) => handleChange('subtitlesEnabled', e.target.checked)}
                  className="accent-teal-500"
                />
                <span>Subtitles Enabled</span>
              </label>
            </div>

            {/* Flash Turbo Speed Governor Limiter */}
            <div className="bg-slate-800/50 p-4 rounded-xl border border-amber-500/40 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <div className="p-1.5 bg-amber-950/80 rounded-lg border border-amber-500/50 text-amber-400">
                    <Gauge className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-white flex items-center space-x-1.5">
                      <span>Flash Turbo Speed Governor</span>
                      <Flame className="w-3.5 h-3.5 text-amber-400" />
                    </h4>
                    <p className="text-[11px] text-slate-400">
                      Configure maximum Turbo velocity limit (200 - 2,500 MPH)
                    </p>
                  </div>
                </div>
                <div className="font-mono text-sm font-extrabold text-amber-300 bg-amber-950/80 px-3 py-1 rounded-xl border border-amber-500/40">
                  {settings.maxSpeedLimitMph ?? 2000} MPH
                </div>
              </div>

              {/* Preset Buttons */}
              <div className="flex items-center space-x-2 pt-1">
                <span className="text-[11px] font-semibold text-slate-400">Presets:</span>
                {[500, 1000, 2000, 2500].map((preset) => {
                  const active = (settings.maxSpeedLimitMph ?? 2000) === preset;
                  return (
                    <button
                      key={preset}
                      onClick={() => {
                        soundManager.playClick();
                        handleChange('maxSpeedLimitMph', preset);
                      }}
                      className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                        active
                          ? 'bg-amber-500 text-slate-950 shadow-md ring-1 ring-amber-300'
                          : 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                      }`}
                    >
                      {preset} MPH{preset === 2500 ? ' (Max)' : ''}
                    </button>
                  );
                })}
              </div>

              {/* Slider */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px] text-slate-400">
                  <span>200 MPH (Cruising)</span>
                  <span>1,000 MPH</span>
                  <span>2,000 MPH</span>
                  <span>2,500 MPH (Super-Sonic Limit)</span>
                </div>
                <input
                  type="range"
                  min="200"
                  max="2500"
                  step="50"
                  value={settings.maxSpeedLimitMph ?? 2000}
                  onChange={(e) => handleChange('maxSpeedLimitMph', Number(e.target.value))}
                  className="w-full accent-amber-400 cursor-pointer h-2 bg-slate-700 rounded-lg appearance-none"
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="py-4 space-y-2 overflow-y-auto pr-1">
            <div className="flex justify-between items-center mb-2">
              <span className="text-xs text-slate-400">
                Click any binding and press a new key to remap.
              </span>
              <button
                onClick={() => {
                  soundManager.playClick();
                  handleChange('keyBindings', DEFAULT_KEY_BINDINGS);
                }}
                className="text-xs text-teal-400 hover:underline"
              >
                Reset Defaults
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {KEY_LABELS.map(({ key, label }) => {
                const isListening = listeningKey === key;
                return (
                  <div
                    key={key}
                    className="flex items-center justify-between bg-slate-800/60 border border-slate-700 px-3 py-2 rounded-xl"
                  >
                    <span className="text-xs font-medium text-slate-200">{label}</span>
                    <button
                      onClick={() => setListeningKey(key)}
                      className={`px-3 py-1 rounded-lg text-xs font-mono border ${
                        isListening
                          ? 'bg-amber-600 border-amber-300 text-white'
                          : 'bg-slate-900 border-slate-600 text-teal-300 hover:border-teal-400'
                      }`}
                    >
                      {isListening ? 'Press Key...' : settings.keyBindings[key]}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <div className="pt-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="bg-teal-600 hover:bg-teal-500 text-white font-semibold px-6 py-2 rounded-xl"
          >
            Save &amp; Close
          </button>
        </div>
      </div>
    </div>
  );
};
