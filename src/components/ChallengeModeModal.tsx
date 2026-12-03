/**
 * Challenge Mode Hub & Result Overlay Component
 */
import React from 'react';
import { Timer, Trophy, Play, RotateCcw, ArrowLeft, Medal } from 'lucide-react';
import { ChallengeBestRecord, ChallengeId, MedalRank } from '../types';
import { CHALLENGES, ChallengeDef } from '../game/storyManager';
import { soundManager } from '../audio/soundManager';

interface ChallengeModeModalProps {
  records: Record<ChallengeId, ChallengeBestRecord>;
  lastResult: {
    challenge: ChallengeDef;
    elapsedSec: number;
    medal: MedalRank;
    score: number;
  } | null;
  onStartChallenge: (challenge: ChallengeDef) => void;
  onClearResult: () => void;
  onClose: () => void;
}

const MEDAL_STYLES: Record<MedalRank, { label: string; badgeClass: string }> = {
  none: {
    label: 'Unattempted',
    badgeClass: 'bg-slate-800 border-slate-700 text-slate-400',
  },
  bronze: {
    label: 'Bronze Medal',
    badgeClass: 'bg-amber-950/70 border-amber-700/60 text-amber-300',
  },
  silver: {
    label: 'Silver Medal',
    badgeClass: 'bg-slate-700/80 border-slate-400/60 text-slate-100',
  },
  gold: {
    label: 'Gold Medal',
    badgeClass: 'bg-yellow-900/60 border-yellow-400 text-yellow-200',
  },
};

export const ChallengeModeModal: React.FC<ChallengeModeModalProps> = ({
  records,
  lastResult,
  onStartChallenge,
  onClearResult,
  onClose,
}) => {
  if (lastResult) {
    const medalInfo = MEDAL_STYLES[lastResult.medal];
    return (
      <div className="absolute inset-0 bg-slate-950/92 flex items-center justify-center z-50 p-4 select-none">
        <div className="bg-slate-900 border-2 border-teal-500/50 w-full max-w-lg rounded-2xl p-7 shadow-2xl flex flex-col items-center text-center space-y-5">
          <div className="bg-teal-900/60 p-4 rounded-full border border-teal-400/50">
            <Trophy className="w-10 h-10 text-amber-300" />
          </div>

          <div>
            <span className="text-xs font-bold uppercase tracking-widest text-teal-400">
              Challenge Complete
            </span>
            <h2 className="text-2xl font-black text-white mt-1">
              {lastResult.challenge.title}
            </h2>
          </div>

          <div
            className={`px-4 py-1.5 rounded-xl border text-sm font-bold flex items-center space-x-2 ${medalInfo.badgeClass}`}
          >
            <Medal className="w-4 h-4" />
            <span>{medalInfo.label}</span>
          </div>

          <div className="grid grid-cols-2 gap-3 w-full">
            <div className="bg-slate-800/70 border border-slate-700 p-3.5 rounded-xl">
              <div className="text-[11px] uppercase text-slate-400">Completion Time</div>
              <div className="text-2xl font-mono font-bold text-cyan-300 mt-1">
                {lastResult.elapsedSec.toFixed(1)}s
              </div>
            </div>
            <div className="bg-slate-800/70 border border-slate-700 p-3.5 rounded-xl">
              <div className="text-[11px] uppercase text-slate-400">Score Earned</div>
              <div className="text-2xl font-mono font-bold text-emerald-300 mt-1">
                {lastResult.score}
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-400">
            Targets: Gold &le; {lastResult.challenge.goldTimeSec}s &bull; Silver &le;{' '}
            {lastResult.challenge.silverTimeSec}s &bull; Bronze &le;{' '}
            {lastResult.challenge.bronzeTimeSec}s
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full pt-1">
            <button
              onClick={() => {
                soundManager.playClick();
                onStartChallenge(lastResult.challenge);
              }}
              className="flex-1 flex items-center justify-center space-x-2 bg-teal-600 hover:bg-teal-500 text-white font-semibold py-2.5 rounded-xl"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Retry Challenge</span>
            </button>
            <button
              onClick={() => {
                soundManager.playClick();
                onClearResult();
              }}
              className="flex-1 flex items-center justify-center space-x-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-semibold py-2.5 rounded-xl"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Challenge Hub</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="absolute inset-0 bg-slate-950/92 flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-4xl rounded-2xl p-6 shadow-2xl flex flex-col max-h-[88vh]">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="bg-amber-900/50 p-2.5 rounded-xl border border-amber-500/40">
              <Timer className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Engineering Challenge Mode</h2>
              <p className="text-xs text-slate-400">
                Replayable timed water conservation &amp; repair drills with Bronze, Silver &amp; Gold medals
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="flex items-center space-x-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 overflow-y-auto py-4 pr-1">
          {CHALLENGES.map((ch) => {
            const rec = records[ch.id];
            const medalInfo = MEDAL_STYLES[rec.medal];
            return (
              <div
                key={ch.id}
                className="bg-slate-800/50 border border-slate-700 rounded-xl p-4 flex flex-col justify-between space-y-3"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-white">{ch.title}</h3>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded border shrink-0 ${medalInfo.badgeClass}`}
                    >
                      {medalInfo.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mt-1.5 leading-relaxed">
                    {ch.description}
                  </p>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 bg-slate-900/80 px-3 py-2 rounded-lg border border-slate-800">
                  <span>
                    Gold &le;{ch.goldTimeSec}s &bull; Silver &le;{ch.silverTimeSec}s
                  </span>
                  <span className="font-mono text-teal-300">
                    {rec.bestTimeSec > 0
                      ? `Best: ${rec.bestTimeSec.toFixed(1)}s (${rec.bestScore} pts)`
                      : 'No record'}
                  </span>
                </div>

                <button
                  onClick={() => {
                    soundManager.playClick();
                    onStartChallenge(ch);
                  }}
                  className="w-full flex items-center justify-center space-x-2 bg-teal-600 hover:bg-teal-500 text-white font-semibold py-2 rounded-xl text-xs transition-colors"
                >
                  <Play className="w-3.5 h-3.5 fill-current" />
                  <span>Start Challenge</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
