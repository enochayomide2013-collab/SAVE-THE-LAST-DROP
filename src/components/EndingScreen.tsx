/**
 * Final Statistics & Multiple Ending Summary Screen (Ending A / B / C)
 */
import React from 'react';
import { RefreshCw, Trophy, Compass } from 'lucide-react';
import { GameSaveData } from '../types';
import { ENDINGS, evaluateEnding } from '../game/storyManager';
import { soundManager } from '../audio/soundManager';

interface EndingScreenProps {
  saveData: GameSaveData;
  onContinueExplore: () => void;
  onReturnMenu: () => void;
}

export const EndingScreen: React.FC<EndingScreenProps> = ({
  saveData,
  onContinueExplore,
  onReturnMenu,
}) => {
  const mainMissionsDone = saveData.missions.filter((m) => !m.isSideQuest && m.completed).length;
  const endingId = saveData.endingId || evaluateEnding(saveData);
  const ending = ENDINGS[endingId];

  return (
    <div className="absolute inset-0 bg-gradient-to-br from-teal-950 via-emerald-950 to-slate-950 flex flex-col items-center justify-center text-white z-50 p-6 select-none overflow-y-auto">
      <div className="max-w-2xl w-full bg-slate-900/95 border-2 border-teal-500/50 rounded-2xl p-8 shadow-2xl flex flex-col items-center text-center space-y-5 my-auto">
        <div className="bg-teal-900/60 p-4 rounded-full border border-teal-500/40">
          <Trophy className="w-10 h-10 text-teal-300" />
        </div>

        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-amber-300">
            {ending.subtitle}
          </span>
          <h1 className="text-2xl md:text-4xl font-black tracking-tight bg-gradient-to-r from-teal-200 via-emerald-300 to-cyan-200 bg-clip-text text-transparent mt-1">
            {ending.title}
          </h1>
        </div>

        <p className="text-slate-200 text-sm leading-relaxed max-w-xl">{ending.summary}</p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 w-full pt-1">
          <div className="bg-slate-800/70 border border-slate-700 p-3.5 rounded-xl flex flex-col items-center">
            <span className="text-2xl font-bold text-cyan-300">
              {Math.round(saveData.waterSim.communitySupplyPct)}%
            </span>
            <span className="text-[11px] text-slate-400 uppercase mt-1">Water Supply</span>
          </div>

          <div className="bg-slate-800/70 border border-slate-700 p-3.5 rounded-xl flex flex-col items-center">
            <span className="text-2xl font-bold text-emerald-300">
              {Math.round(saveData.waterSim.waterQualityPct)}%
            </span>
            <span className="text-[11px] text-slate-400 uppercase mt-1">Water Quality</span>
          </div>

          <div className="bg-slate-800/70 border border-slate-700 p-3.5 rounded-xl flex flex-col items-center">
            <span className="text-2xl font-bold text-amber-200">{saveData.restorationPoints}</span>
            <span className="text-[11px] text-slate-400 uppercase mt-1">Restoration Score</span>
          </div>

          <div className="bg-slate-800/70 border border-slate-700 p-3.5 rounded-xl flex flex-col items-center">
            <span className="text-2xl font-bold text-teal-300">{saveData.pipesRepairedCount}</span>
            <span className="text-[11px] text-slate-400 uppercase mt-1">Pipes &amp; Taps Sealed</span>
          </div>

          <div className="bg-slate-800/70 border border-slate-700 p-3.5 rounded-xl flex flex-col items-center">
            <span className="text-2xl font-bold text-sky-300">{mainMissionsDone} / 7</span>
            <span className="text-[11px] text-slate-400 uppercase mt-1">Missions Completed</span>
          </div>

          <div className="bg-slate-800/70 border border-slate-700 p-3.5 rounded-xl flex flex-col items-center">
            <span className="text-2xl font-bold text-amber-300">{saveData.collectiblesFoundCount}</span>
            <span className="text-[11px] text-slate-400 uppercase mt-1">Collectibles Found</span>
          </div>
        </div>

        {saveData.playerChoices.length > 0 && (
          <div className="w-full bg-slate-800/60 border border-slate-700 rounded-xl p-4 text-left space-y-2">
            <div className="text-xs font-bold uppercase tracking-wider text-teal-300">
              Key Decisions Made
            </div>
            <div className="space-y-1">
              {saveData.playerChoices.map((ch) => (
                <div key={ch.choiceId} className="text-xs text-slate-300 flex justify-between gap-2">
                  <span className="font-semibold text-white">{ch.title}:</span>
                  <span className="text-teal-200 text-right">{ch.selectedOption}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="bg-teal-950/60 border border-teal-500/40 p-3.5 rounded-xl w-full text-teal-100 text-xs sm:text-sm leading-relaxed">
          &ldquo;Every drop matters. Protect our water. Protect our future.&rdquo;
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full justify-center pt-1">
          <button
            onClick={() => {
              soundManager.playClick();
              onContinueExplore();
            }}
            className="flex items-center justify-center space-x-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold px-6 py-3 rounded-xl shadow-lg"
          >
            <Compass className="w-4 h-4" />
            <span>Continue in Free Exploration</span>
          </button>

          <button
            onClick={() => {
              soundManager.playClick();
              onReturnMenu();
            }}
            className="flex items-center justify-center space-x-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-semibold px-6 py-3 rounded-xl shadow-lg"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Return to Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
};
