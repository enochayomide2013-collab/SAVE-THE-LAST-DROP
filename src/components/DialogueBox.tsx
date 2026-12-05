/**
 * NPC Dialogue Box Component with Per-NPC Voice Synthesis, Greeting + Town Gossip Unlock,
 * Village Lore Topics, Choices, and Accessible Text Sizing.
 */
import React, { useEffect, useRef, useState } from 'react';
import {
  MessageSquare,
  ArrowRight,
  User,
  BookOpen,
  Check,
  Volume2,
  VolumeX,
  Sparkles,
  RotateCcw,
} from 'lucide-react';
import { DialogueChoice, NPCData, NPCDialogueGesture, NPCLoreTopic } from '../types';
import { soundManager } from '../audio/soundManager';
import { voiceManager } from '../audio/voiceManager';

interface DialogueBoxProps {
  npc: NPCData;
  textSize: 'small' | 'medium' | 'large';
  alreadyGreeted?: boolean;
  masterVolume?: number;
  subtitlesEnabled?: boolean;
  onChoiceAction: (choice: DialogueChoice) => void;
  onLoreTopicAction?: (topic: NPCLoreTopic) => void;
  onGreetAction?: (npc: NPCData) => void;
  onGestureChange?: (npcId: string, gesture: NPCDialogueGesture, durationSec?: number) => void;
  onComplete: () => void;
}

export const DialogueBox: React.FC<DialogueBoxProps> = ({
  npc,
  textSize,
  alreadyGreeted = false,
  masterVolume = 0.85,
  subtitlesEnabled = true,
  onChoiceAction,
  onLoreTopicAction,
  onGreetAction,
  onGestureChange,
  onComplete,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [choiceReply, setChoiceReply] = useState<string | null>(null);
  const [activeLoreTopic, setActiveLoreTopic] = useState<NPCLoreTopic | null>(null);
  const [visitedTopicIds, setVisitedTopicIds] = useState<string[]>([]);
  const [greetingView, setGreetingView] = useState<boolean>(false);
  const [hasGreetedHere, setHasGreetedHere] = useState<boolean>(alreadyGreeted);
  const [voiceMuted, setVoiceMuted] = useState<boolean>(() => voiceManager.getMuted());
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);

  const isLastLine = currentIndex === npc.dialogueSequence.length - 1;
  const hasChoices = !!(
    npc.choices &&
    npc.choices.length > 0 &&
    isLastLine &&
    !choiceReply &&
    !activeLoreTopic &&
    !greetingView
  );

  const textSizeClass =
    textSize === 'small'
      ? 'text-sm'
      : textSize === 'large'
      ? 'text-lg md:text-xl'
      : 'text-base';

  const displayLine = greetingView
    ? `${npc.greetingLine || `Warm greetings to you, Tobi!`}${
        npc.townGossip ? ` — ${npc.townGossip.detail}` : ''
      }`
    : activeLoreTopic
    ? activeLoreTopic.tale
    : choiceReply ?? npc.dialogueSequence[currentIndex];

  const resolveVoiceFile = (): string | undefined => {
    if (greetingView) {
      return npc.voiceFiles?.greeting || npc.voiceFile;
    }
    if (activeLoreTopic) {
      return npc.voiceFiles?.lore || npc.voiceFile;
    }
    if (choiceReply) {
      return npc.voiceFiles?.choiceReply || npc.voiceFile;
    }
    return (
      npc.voiceFiles?.lines?.[currentIndex] ||
      (currentIndex === 0 ? npc.voiceFiles?.intro : undefined) ||
      npc.voiceFile
    );
  };

  const activeVoiceFile = resolveVoiceFile();

  const resolveDialogueGesture = (line: string, isInitialOpen: boolean): NPCDialogueGesture => {
    if (choiceReply) return 'nod';
    if (greetingView) {
      return npc.townGossip ? 'shrug' : 'wave';
    }
    if (activeLoreTopic) {
      return /\?|secret|mystery|wonder/i.test(line) ? 'shrug' : 'talk';
    }
    if (isInitialOpen || currentIndex === 0) {
      return 'wave';
    }
    if (/\?|wonder|frozen|stuck|broken|disappear|mystery|not sure|problem|leak/i.test(line)) {
      return 'shrug';
    }
    if (/ahead|follow|pump|valve|check|help|over there|bridge|look/i.test(line)) {
      return 'point';
    }
    return 'talk';
  };

  const speakCurrentLine = (line: string, voiceFileOverride?: string, gestureOverride?: NPCDialogueGesture) => {
    const gesture = gestureOverride ?? resolveDialogueGesture(line, false);
    onGestureChange?.(npc.id, gesture, 3.0);
    voiceManager.setVolume(masterVolume);
    voiceManager.speak({
      npcId: npc.id,
      npcName: npc.name,
      text: line,
      profile: npc.voiceProfile,
      voiceFile: voiceFileOverride ?? activeVoiceFile,
      muted: voiceMuted,
      onStart: () => setIsSpeaking(true),
      onEnd: () => {
        setIsSpeaking(false);
        onGestureChange?.(npc.id, 'idle', 0);
      },
    });
  };

  const prevNpcIdRef = useRef<string>(npc.id);

  // Trigger opening dialogue session playback on mount/NPC change and replay on line/topic/mute updates
  useEffect(() => {
    if (prevNpcIdRef.current !== npc.id) {
      prevNpcIdRef.current = npc.id;
      setCurrentIndex(0);
      setChoiceReply(null);
      setActiveLoreTopic(null);
      setGreetingView(false);
      const openingFile = npc.voiceFiles?.lines?.[0] || npc.voiceFiles?.intro || npc.voiceFile;
      speakCurrentLine(npc.dialogueSequence[0] ?? '', openingFile, 'wave');
    } else {
      speakCurrentLine(
        displayLine,
        activeVoiceFile,
        resolveDialogueGesture(displayLine, currentIndex === 0 && !greetingView && !activeLoreTopic && !choiceReply),
      );
    }
    return () => {
      voiceManager.stop();
      onGestureChange?.(npc.id, 'idle', 0);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [npc.id, currentIndex, choiceReply, activeLoreTopic?.id, greetingView, voiceMuted]);

  const handleNext = () => {
    soundManager.playClick();
    if (greetingView) {
      setGreetingView(false);
      return;
    }
    if (activeLoreTopic) {
      setActiveLoreTopic(null);
      return;
    }
    if (choiceReply) {
      voiceManager.stop();
      onComplete();
      return;
    }
    if (currentIndex < npc.dialogueSequence.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else if (!hasChoices) {
      voiceManager.stop();
      onComplete();
    }
  };

  const handleSelectTopic = (topic: NPCLoreTopic) => {
    soundManager.playClick();
    setGreetingView(false);
    setActiveLoreTopic(topic);
    if (!visitedTopicIds.includes(topic.id)) {
      setVisitedTopicIds((prev) => [...prev, topic.id]);
    }
    onLoreTopicAction?.(topic);
  };

  const handleGreet = () => {
    soundManager.playPickup();
    setActiveLoreTopic(null);
    setGreetingView(true);
    if (!hasGreetedHere) {
      setHasGreetedHere(true);
    }
    onGreetAction?.(npc);
  };

  const handleToggleMute = () => {
    soundManager.playClick();
    const next = !voiceMuted;
    setVoiceMuted(next);
    voiceManager.setMuted(next);
    if (next) setIsSpeaking(false);
  };

  return (
    <div className="absolute inset-x-0 bottom-5 flex justify-center px-4 z-50 pointer-events-none select-none">
      <div className="bg-slate-900/95 border-2 border-teal-500/60 w-full max-w-2xl rounded-2xl p-6 shadow-2xl flex flex-col pointer-events-auto">
        <div className="flex items-center space-x-3 mb-3 pb-3 border-b border-slate-800">
          <div className="bg-teal-900/60 p-2.5 rounded-xl border border-teal-500/40 relative">
            <User className="w-5 h-5 text-teal-300" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-white">{npc.name}</h3>
              {npc.phoneNumber && (
                <span className="text-[10px] font-mono bg-slate-800 border border-slate-700 text-cyan-300 px-2 py-0.5 rounded">
                  {npc.phoneNumber}
                </span>
              )}
              {activeLoreTopic && (
                <span className="text-[11px] bg-amber-900/60 border border-amber-500/40 text-amber-200 px-2 py-0.5 rounded-md font-semibold">
                  {activeLoreTopic.title}
                </span>
              )}
              {greetingView && npc.townGossip && (
                <span className="text-[11px] bg-fuchsia-950/80 border border-fuchsia-500/50 text-fuchsia-200 px-2 py-0.5 rounded-md font-semibold">
                  Town Gossip: {npc.townGossip.title}
                </span>
              )}
            </div>
            <div className="flex items-center space-x-2 text-xs text-teal-400 font-medium">
              <span>{npc.title}</span>
              {isSpeaking && !voiceMuted && (
                <span className="text-[10px] text-emerald-300 font-semibold">
                  &bull; Speaking
                </span>
              )}
            </div>
          </div>

          {/* Voice Playback & Mute Controls */}
          <div className="flex items-center space-x-1.5">
            <button
              onClick={() => speakCurrentLine(displayLine, activeVoiceFile)}
              className="p-2 bg-slate-800 hover:bg-slate-700 text-teal-300 rounded-lg border border-slate-700"
              title="Replay Voice Line"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleToggleMute}
              className={`p-2 rounded-lg border transition-colors ${
                voiceMuted
                  ? 'bg-rose-950/60 border-rose-500/40 text-rose-300'
                  : 'bg-slate-800 hover:bg-slate-700 border-slate-700 text-emerald-300'
              }`}
              title={voiceMuted ? 'Unmute NPC Voices' : 'Mute NPC Voices'}
            >
              {voiceMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
            <MessageSquare className="w-4 h-4 text-slate-500 ml-1" />
          </div>
        </div>

        {/* Spoken Subtitles / Text Display */}
        {subtitlesEnabled ? (
          <p className={`text-slate-100 leading-relaxed min-h-[3.5rem] mb-4 ${textSizeClass}`}>
            &ldquo;{displayLine}&rdquo;
          </p>
        ) : (
          <p className="text-slate-400 italic text-xs min-h-[2.5rem] mb-4">
            (Audio voice playing — subtitles disabled in Settings)
          </p>
        )}

        {/* Greeting + Town Gossip Reward Pill */}
        {greetingView && npc.townGossip && (
          <div className="mb-4 bg-fuchsia-950/40 border border-fuchsia-500/40 rounded-xl p-3 flex items-center justify-between text-xs">
            <div className="flex items-center space-x-2 text-fuchsia-200">
              <Sparkles className="w-4 h-4 text-fuchsia-300 shrink-0" />
              <span>
                <strong>Town Gossip Saved:</strong> {npc.townGossip.title}
              </span>
            </div>
            <span className="font-mono font-bold text-emerald-300 bg-emerald-950/80 border border-emerald-500/40 px-2 py-0.5 rounded shrink-0">
              +{npc.townGossip.rewardPoints} RP
            </span>
          </div>
        )}

        {/* Friendly Greeting + Lore Action Row */}
        {!activeLoreTopic && !greetingView && (
          <div className="mb-4 bg-slate-950/60 border border-slate-800 rounded-xl p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center space-x-1.5 text-[11px] uppercase tracking-wider text-amber-300 font-bold">
                <BookOpen className="w-3.5 h-3.5" />
                <span>Greetings, Gossip &amp; Village Stories</span>
              </div>
              {npc.townGossip && (
                <button
                  onClick={handleGreet}
                  className={`flex items-center space-x-1.5 text-xs px-3 py-1.5 rounded-lg border font-semibold transition-colors ${
                    hasGreetedHere
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200 hover:bg-emerald-900/60'
                      : 'bg-fuchsia-900/50 border-fuchsia-400/60 text-fuchsia-100 hover:bg-fuchsia-800/70'
                  }`}
                >
                  {hasGreetedHere ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-fuchsia-300" />
                  )}
                  <span>
                    {hasGreetedHere
                      ? 'Greeting & Gossip (Saved)'
                      : `Greeting (+${npc.townGossip.rewardPoints} RP Gossip)`}
                  </span>
                </button>
              )}
            </div>

            {npc.loreTopics && npc.loreTopics.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {npc.loreTopics.map((topic) => {
                  const visited = visitedTopicIds.includes(topic.id);
                  return (
                    <button
                      key={topic.id}
                      onClick={() => handleSelectTopic(topic)}
                      className={`flex items-center space-x-1.5 text-xs px-3 py-1.5 rounded-lg border transition-colors ${
                        visited
                          ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200 hover:bg-emerald-900/60'
                          : 'bg-slate-800 border-amber-500/40 text-amber-200 hover:bg-amber-950/60'
                      }`}
                    >
                      {visited && <Check className="w-3 h-3 text-emerald-400" />}
                      <span>Ask: {topic.title}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {hasChoices && (
          <div className="flex flex-col space-y-2 mb-4">
            {npc.choices!.map((ch, idx) => (
              <button
                key={idx}
                onClick={() => {
                  soundManager.playClick();
                  onChoiceAction(ch);
                  setChoiceReply(ch.reply);
                }}
                className="text-left bg-slate-800 hover:bg-teal-900/60 border border-slate-700 hover:border-teal-400 text-teal-100 text-sm px-4 py-2.5 rounded-xl transition-colors"
              >
                &rsaquo; {ch.label}
              </button>
            ))}
          </div>
        )}

        {!hasChoices && (
          <div className="flex justify-between items-center pt-2 border-t border-slate-800">
            <span className="text-xs text-slate-400 font-mono">
              {greetingView
                ? 'Friendly Greeting'
                : activeLoreTopic
                ? 'Village Story'
                : choiceReply
                ? 'Response'
                : `Line ${currentIndex + 1} of ${npc.dialogueSequence.length}`}
            </span>
            <button
              onClick={handleNext}
              className="flex items-center space-x-2 bg-teal-600 hover:bg-teal-500 text-white font-semibold px-5 py-2 rounded-xl shadow-lg transition-colors text-sm"
            >
              <span>
                {greetingView || activeLoreTopic
                  ? 'Back to Conversation'
                  : choiceReply || isLastLine
                  ? 'Finish Conversation'
                  : 'Continue'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
