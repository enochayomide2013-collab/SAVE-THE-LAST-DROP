/**
 * Achievements Modal Component
 */
import React from 'react';
import { X, Award, CheckCircle } from 'lucide-react';
import { Achievement } from '../types';
import { soundManager } from '../audio/soundManager';

interface AchievementsModalProps {
  achievements: Achievement[];
  onClose: () => void;
}

export const AchievementsModal: React.FC<AchievementsModalProps> = ({ achievements, onClose }) => {
  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  return (
    <div className="absolute inset-0 bg-slate-950/90 flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-2xl rounded-2xl p-6 shadow-2xl flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="bg-amber-900/50 p-2.5 rounded-xl border border-amber-500/40">
              <Award className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Achievements ({unlockedCount}/{achievements.length})</h2>
              <p className="text-xs text-slate-400">Water conservation &amp; community milestones</p>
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

        <div className="grid grid-cols-1 gap-3 overflow-y-auto py-4 pr-1">
          {achievements.map((ach) => (
            <div
              key={ach.id}
              className={`border p-3.5 rounded-xl flex items-center space-x-3.5 ${
                ach.unlocked
                  ? 'bg-amber-950/30 border-amber-500/50'
                  : 'bg-slate-800/40 border-slate-800 opacity-65'
              }`}
            >
              <div className="text-2xl bg-slate-900 p-2.5 rounded-xl border border-slate-700">
                {ach.icon}
              </div>
              <div className="flex flex-col flex-1">
                <div className="flex justify-between items-center">
                  <span className="font-bold text-white text-sm">{ach.title}</span>
                  {ach.unlocked ? (
                    <span className="flex items-center space-x-1 text-xs text-amber-300 font-semibold bg-amber-900/50 px-2 py-0.5 rounded border border-amber-500/30">
                      <CheckCircle className="w-3.5 h-3.5" />
                      <span>Unlocked</span>
                    </span>
                  ) : (
                    <span className="text-xs text-slate-400">Locked</span>
                  )}
                </div>
                <span className="text-xs text-slate-300 mt-1">{ach.description}</span>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="bg-teal-600 hover:bg-teal-500 text-white font-semibold px-6 py-2 rounded-xl"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
