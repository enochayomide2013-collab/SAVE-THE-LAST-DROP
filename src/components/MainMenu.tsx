/**
 * Main Menu Component with Story Mode, Free Exploration, Challenge Mode, & Save Protection
 */
import React, { useState } from 'react';
import {
  Droplet,
  Play,
  Award,
  Settings,
  BookOpen,
  FolderOpen,
  Info,
  Compass,
  Timer,
  Power,
  AlertTriangle,
  Download,
  RefreshCw,
  User,
} from 'lucide-react';
import { soundManager } from '../audio/soundManager';

interface MainMenuProps {
  hasStorySave: boolean;
  storySummaryText?: string;
  unlockedAreasCount: number;
  onContinueStory: () => void;
  onNewStory: () => void;
  onStartFreeExploration: () => void;
  onOpenChallenges: () => void;
  onOpenLoadGame: () => void;
  onOpenSettings: () => void;
  onOpenAchievements: () => void;
  onOpenCredits: () => void;
  onOpenCreator: () => void;
  onOpenDownload: () => void;
  updateAvailable?: boolean;
  isInstalled?: boolean;
  appVersion?: string;
  onExitGame: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  hasStorySave,
  storySummaryText,
  unlockedAreasCount,
  onContinueStory,
  onNewStory,
  onStartFreeExploration,
  onOpenChallenges,
  onOpenLoadGame,
  onOpenSettings,
  onOpenAchievements,
  onOpenCredits,
  onOpenCreator,
  onOpenDownload,
  updateAvailable = false,
  isInstalled = false,
  appVersion = '1.5.0',
  onExitGame,
}) => {
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);

  const handleNewStoryClick = () => {
    soundManager.playClick();
    if (hasStorySave) {
      setConfirmOverwrite(true);
    } else {
      onNewStory();
    }
  };

  return (
    <div className="absolute inset-0 bg-gradient-to-br from-teal-950 via-emerald-950 to-slate-950 flex flex-col items-center justify-center text-white z-50 p-6 select-none overflow-y-auto">
      <div className="relative z-10 flex flex-col items-center max-w-2xl text-center space-y-5">
        <div className="flex items-center space-x-3 bg-teal-900/70 border border-teal-400/40 px-5 py-2 rounded-xl">
          <Droplet className="w-5 h-5 text-teal-300" />
          <span className="text-teal-200 font-semibold tracking-wider uppercase text-xs">
            Aqualand Rural Water Restoration Initiative
          </span>
        </div>

        <h1 className="text-4xl sm:text-6xl md:text-7xl font-black tracking-tight bg-gradient-to-r from-teal-200 via-emerald-300 to-cyan-200 bg-clip-text text-transparent drop-shadow-lg">
          SAVE THE LAST DROP
        </h1>

        <p className="text-slate-300 text-sm sm:text-base font-light max-w-xl leading-relaxed">
          Every drop matters. Every action makes a difference. Step into Aqualand as apprentice
          engineer Tobi to restore damaged water networks and guide your community into a cleaner future.
        </p>

        {/* Primary Game Mode Selection */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-xl pt-2">
          {hasStorySave && (
            <button
              onClick={() => {
                soundManager.playClick();
                onContinueStory();
              }}
              className="sm:col-span-2 flex items-center justify-between bg-teal-600 hover:bg-teal-500 text-white font-semibold py-3.5 px-5 rounded-xl shadow-lg transition-colors"
            >
              <div className="flex items-center space-x-2.5">
                <Play className="w-5 h-5 fill-current" />
                <span>Continue Story</span>
              </div>
              {storySummaryText && (
                <span className="text-xs text-teal-100 font-normal">{storySummaryText}</span>
              )}
            </button>
          )}

          <button
            onClick={handleNewStoryClick}
            className="flex items-center justify-center space-x-2 bg-emerald-700 hover:bg-emerald-600 text-white font-semibold py-3.5 px-5 rounded-xl shadow-lg transition-colors"
          >
            <BookOpen className="w-4 h-4" />
            <span>New Story</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onStartFreeExploration();
            }}
            className="flex items-center justify-center space-x-2 bg-cyan-800 hover:bg-cyan-700 border border-cyan-500/40 text-white font-semibold py-3.5 px-5 rounded-xl shadow-lg transition-colors"
          >
            <Compass className="w-4 h-4 text-cyan-200" />
            <span>Free Exploration ({unlockedAreasCount}/5)</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onOpenChallenges();
            }}
            className="flex items-center justify-center space-x-2 bg-amber-800/80 hover:bg-amber-700 border border-amber-500/40 text-amber-100 font-semibold py-3 px-5 rounded-xl shadow-lg transition-colors"
          >
            <Timer className="w-4 h-4 text-amber-300" />
            <span>Challenge Mode</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onOpenLoadGame();
            }}
            className="flex items-center justify-center space-x-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-semibold py-3 px-5 rounded-xl shadow-lg transition-colors"
          >
            <FolderOpen className="w-4 h-4 text-cyan-300" />
            <span>Load Save Slot</span>
          </button>
        </div>

        {/* Secondary System Buttons */}
        <div className="flex flex-wrap justify-center gap-2.5 pt-1">
          <button
            onClick={() => {
              soundManager.playClick();
              onOpenAchievements();
            }}
            className="flex items-center space-x-2 bg-slate-900 hover:bg-slate-800 text-slate-200 py-2.5 px-4 rounded-xl border border-slate-700 transition-colors text-xs sm:text-sm"
          >
            <Award className="w-4 h-4 text-amber-400" />
            <span>Achievements</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onOpenSettings();
            }}
            className="flex items-center space-x-2 bg-slate-900 hover:bg-slate-800 text-slate-200 py-2.5 px-4 rounded-xl border border-slate-700 transition-colors text-xs sm:text-sm"
          >
            <Settings className="w-4 h-4 text-teal-400" />
            <span>Settings</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onOpenCredits();
            }}
            className="flex items-center space-x-2 bg-slate-900 hover:bg-slate-800 text-slate-200 py-2.5 px-4 rounded-xl border border-slate-700 transition-colors text-xs sm:text-sm"
          >
            <Info className="w-4 h-4 text-cyan-400" />
            <span>Credits</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onOpenCreator();
            }}
            className="flex items-center space-x-2 bg-amber-950/75 hover:bg-amber-900/80 text-amber-100 py-2.5 px-4 rounded-xl border border-amber-500/50 transition-colors text-xs sm:text-sm font-semibold"
          >
            <User className="w-4 h-4 text-amber-300" />
            <span>Creator</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onOpenDownload();
            }}
            className={`flex items-center space-x-2 py-2.5 px-4 rounded-xl border transition-colors text-xs sm:text-sm font-semibold ${
              updateAvailable
                ? 'bg-emerald-800/80 hover:bg-emerald-700 border-emerald-400/70 text-emerald-100'
                : 'bg-cyan-950/80 hover:bg-cyan-900 border-cyan-500/50 text-cyan-100'
            }`}
          >
            {updateAvailable ? (
              <RefreshCw className="w-4 h-4 text-emerald-300" />
            ) : (
              <Download className="w-4 h-4 text-cyan-300" />
            )}
            <span>
              {updateAvailable
                ? 'Update Available!'
                : isInstalled
                ? `Game App & Updates (v${appVersion})`
                : 'Download Full Game'}
            </span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onExitGame();
            }}
            className="flex items-center space-x-2 bg-rose-950/70 hover:bg-rose-900/70 text-rose-200 py-2.5 px-4 rounded-xl border border-rose-500/40 transition-colors text-xs sm:text-sm"
          >
            <Power className="w-4 h-4 text-rose-400" />
            <span>Exit Game</span>
          </button>
        </div>
      </div>

      {/* New Story Overwrite Confirmation Modal */}
      {confirmOverwrite && (
        <div className="fixed inset-0 bg-slate-950/90 flex items-center justify-center z-50 p-4">
          <div className="bg-slate-900 border-2 border-amber-500/50 rounded-2xl p-6 max-w-md w-full text-center space-y-4 shadow-2xl">
            <div className="mx-auto w-12 h-12 rounded-full bg-amber-950/70 border border-amber-500/40 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-amber-400" />
            </div>
            <h2 className="text-lg font-bold text-white">Overwrite Existing Story?</h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Starting a new Story Mode campaign will overwrite your current autosaved Story progress
              ({storySummaryText || 'Active Campaign'}). Manual Save Slots will not be affected.
            </p>
            <div className="flex gap-3 pt-2">
              <button
                onClick={() => {
                  soundManager.playClick();
                  setConfirmOverwrite(false);
                }}
                className="flex-1 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 font-semibold py-2.5 rounded-xl text-sm"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  soundManager.playClick();
                  setConfirmOverwrite(false);
                  onNewStory();
                }}
                className="flex-1 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold py-2.5 rounded-xl text-sm"
              >
                Start New Story
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="mt-8 text-slate-400 text-xs tracking-wider text-center">
        WASD Move &bull; Drag Mouse Rotate Camera &bull; Shift / R Run &bull; T Flash Turbo (677
        MPH) &bull; G Fly &bull; V Mission Trail &bull; Space Jump/Up &bull; Ctrl Crouch/Down &bull; E Interact
      </div>
    </div>
  );
};
