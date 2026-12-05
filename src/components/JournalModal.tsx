/**
 * Detailed Story & Mission Journal Modal (Chapters, Main/Side Quests, Town Gossip, Village Stories, Discoveries & Decisions)
 */
import React, { useState } from 'react';
import { X, BookOpen, CheckCircle, Circle, Compass, GitBranch, Sparkles } from 'lucide-react';
import {
  ChapterId,
  GameMode,
  Mission,
  PlayerChoiceRecord,
  StoryDiscovery,
} from '../types';
import { CHAPTERS } from '../game/storyManager';
import { soundManager } from '../audio/soundManager';

interface JournalModalProps {
  gameMode: GameMode;
  currentChapter: ChapterId;
  missions: Mission[];
  currentMissionId: number;
  discoveries: StoryDiscovery[];
  playerChoices: PlayerChoiceRecord[];
  onClose: () => void;
}

export const JournalModal: React.FC<JournalModalProps> = ({
  gameMode,
  currentChapter,
  missions,
  currentMissionId,
  discoveries,
  playerChoices,
  onClose,
}) => {
  const [tab, setTab] = useState<'main' | 'side' | 'gossip' | 'stories' | 'discoveries' | 'decisions'>('main');
  const visibleMissions = missions.filter((m) => (tab === 'side' ? m.isSideQuest : !m.isSideQuest));
  const mainList = missions.filter((m) => !m.isSideQuest);
  const sideList = missions.filter((m) => m.isSideQuest);
  const townGossip = discoveries.filter((d) => d.category === 'town_gossip');
  const villageStories = discoveries.filter((d) => d.category === 'village_story');
  const engineeringNotes = discoveries.filter(
    (d) => d.category !== 'village_story' && d.category !== 'town_gossip',
  );

  return (
    <div className="absolute inset-0 bg-slate-950/90 flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-3xl rounded-2xl p-6 shadow-2xl flex flex-col max-h-[86vh]">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="bg-teal-900/50 p-2.5 rounded-xl border border-teal-500/40">
              <BookOpen className="w-5 h-5 text-teal-300" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Engineering Story Journal</h2>
              <p className="text-xs text-teal-300 font-medium">
                {gameMode === 'free_exploration'
                  ? 'Free Exploration Mode — Campaign Records, Town Gossip & Village Chronicles'
                  : `${CHAPTERS[currentChapter].title} • ${CHAPTERS[currentChapter].subtitle}`}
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

        <div className="flex flex-wrap gap-2 pt-4">
          <button
            onClick={() => {
              soundManager.playClick();
              setTab('main');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
              tab === 'main'
                ? 'bg-teal-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Main Story ({mainList.filter((m) => m.completed).length}/{mainList.length})
          </button>
          <button
            onClick={() => {
              soundManager.playClick();
              setTab('side');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
              tab === 'side'
                ? 'bg-teal-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Side Stories ({sideList.filter((m) => m.completed).length}/{sideList.length})
          </button>
          <button
            onClick={() => {
              soundManager.playClick();
              setTab('gossip');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
              tab === 'gossip'
                ? 'bg-fuchsia-700 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Town Gossip ({townGossip.length}/18)
          </button>
          <button
            onClick={() => {
              soundManager.playClick();
              setTab('stories');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
              tab === 'stories'
                ? 'bg-teal-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Village Stories ({villageStories.length})
          </button>
          <button
            onClick={() => {
              soundManager.playClick();
              setTab('discoveries');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
              tab === 'discoveries'
                ? 'bg-teal-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Discoveries ({engineeringNotes.length})
          </button>
          <button
            onClick={() => {
              soundManager.playClick();
              setTab('decisions');
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
              tab === 'decisions'
                ? 'bg-teal-600 text-white'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            Decisions ({playerChoices.length})
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 overflow-y-auto py-4 pr-1">
          {(tab === 'main' || tab === 'side') &&
            visibleMissions.map((mission) => {
              const isActive =
                mission.id === currentMissionId || (mission.isSideQuest && !mission.completed);
              return (
                <div
                  key={mission.id}
                  className={`border p-4 rounded-xl ${
                    mission.completed
                      ? 'bg-emerald-950/30 border-emerald-500/40'
                      : isActive
                      ? 'bg-teal-950/40 border-teal-500/60'
                      : 'bg-slate-800/30 border-slate-800 opacity-75'
                  }`}
                >
                  <div className="flex flex-wrap justify-between items-center gap-2 mb-1.5">
                    <div className="flex items-center space-x-2">
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-teal-900/60 text-teal-300 border border-teal-500/30">
                        {mission.isSideQuest
                          ? `Ch. ${mission.chapter} Side Story`
                          : `Ch. ${mission.chapter} • Mission ${mission.id}`}
                      </span>
                      <h3 className="text-sm font-bold text-white">{mission.title}</h3>
                    </div>
                    <span className="text-xs font-semibold text-teal-300">
                      {mission.completed ? 'Completed' : isActive ? 'Active' : 'Upcoming'} &bull; +
                      {mission.rewardPoints} pts
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 mb-3 leading-relaxed">
                    {mission.description}
                  </p>

                  <div className="space-y-1.5 pl-2.5 border-l-2 border-teal-500/30">
                    {mission.objectives.map((obj) => (
                      <div key={obj.id} className="flex items-center space-x-2 text-xs">
                        {obj.completed ? (
                          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                        ) : (
                          <Circle className="w-4 h-4 text-slate-500 shrink-0" />
                        )}
                        <span
                          className={
                            obj.completed ? 'text-emerald-300 line-through' : 'text-slate-200'
                          }
                        >
                          {obj.text}
                        </span>
                      </div>
                    ))}
                  </div>

                  {mission.optionalObjectives && mission.optionalObjectives.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-slate-800/80 space-y-1.5 pl-2.5 border-l-2 border-amber-500/40">
                      <div className="text-[10px] font-bold uppercase tracking-wider text-amber-300">
                        Optional Objectives
                      </div>
                      {mission.optionalObjectives.map((opt) => (
                        <div key={opt.id} className="flex items-center space-x-2 text-xs">
                          {opt.completed ? (
                            <CheckCircle className="w-4 h-4 text-amber-300 shrink-0" />
                          ) : (
                            <Circle className="w-4 h-4 text-amber-500/60 shrink-0" />
                          )}
                          <span
                            className={
                              opt.completed ? 'text-amber-200 line-through' : 'text-slate-300'
                            }
                          >
                            {opt.text}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}

          {tab === 'gossip' &&
            (townGossip.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-sm">
                No Town Gossip unlocked yet. Walk up to any Aqualand citizen, press{' '}
                <strong className="text-white">E</strong>, and click the{' '}
                <strong className="text-fuchsia-300">Greeting (+RP Gossip)</strong> button to hear their voiced stories!
              </div>
            ) : (
              townGossip.map((gs) => (
                <div
                  key={gs.id}
                  className="bg-fuchsia-950/30 border border-fuchsia-500/35 p-4 rounded-xl space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <Sparkles className="w-4 h-4 text-fuchsia-300" />
                      <h3 className="text-sm font-bold text-white">{gs.title}</h3>
                    </div>
                    {gs.speaker && (
                      <span className="text-[11px] font-semibold text-fuchsia-300">
                        Shared by {gs.speaker}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{gs.detail}</p>
                </div>
              ))
            ))}

          {tab === 'stories' &&
            (villageStories.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-sm">
                No village stories unlocked yet. Speak with Elder Adebayo, Pa Bayo, Blacksmith Emeka,
                Captain Tunde, Dr. Zainab, and Elder Kofi across Aqualand!
              </div>
            ) : (
              villageStories.map((st) => (
                <div
                  key={st.id}
                  className="bg-slate-800/50 border border-amber-500/30 p-4 rounded-xl space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center space-x-2">
                      <BookOpen className="w-4 h-4 text-amber-300" />
                      <h3 className="text-sm font-bold text-white">{st.title}</h3>
                    </div>
                    {st.speaker && (
                      <span className="text-[11px] font-semibold text-amber-300">
                        Told by {st.speaker}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-200 leading-relaxed">{st.detail}</p>
                </div>
              ))
            ))}

          {tab === 'discoveries' &&
            (engineeringNotes.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-sm">
                No major engineering discoveries recorded yet. Inspect damaged infrastructure and
                collect Grandfather’s hidden notebook pages!
              </div>
            ) : (
              engineeringNotes.map((disc) => (
                <div
                  key={disc.id}
                  className="bg-slate-800/50 border border-cyan-500/30 p-4 rounded-xl space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <Compass className="w-4 h-4 text-cyan-300" />
                      <h3 className="text-sm font-bold text-white">{disc.title}</h3>
                    </div>
                    <span className="text-[11px] font-semibold text-cyan-300">
                      Chapter {disc.chapter}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">{disc.detail}</p>
                </div>
              ))
            ))}

          {tab === 'decisions' &&
            (playerChoices.length === 0 ? (
              <div className="text-center py-10 text-slate-400 text-sm">
                No engineering or community allocation choices made yet. Speak with Elder Adebayo,
                Mama Ngozi, Technician Chioma, and Chidi during your journey.
              </div>
            ) : (
              playerChoices.map((ch) => (
                <div
                  key={ch.choiceId}
                  className="bg-slate-800/50 border border-emerald-500/30 p-4 rounded-xl space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-2">
                      <GitBranch className="w-4 h-4 text-emerald-300" />
                      <h3 className="text-sm font-bold text-white">{ch.title}</h3>
                    </div>
                    <span className="text-[11px] font-semibold text-emerald-300">
                      Chapter {ch.chapter}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-teal-200">
                    Chosen Path: {ch.selectedOption}
                  </div>
                  <div className="text-xs text-slate-300">{ch.impactSummary}</div>
                </div>
              ))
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
            Close Journal
          </button>
        </div>
      </div>
    </div>
  );
};
