/**
 * NPC Dialogue Box Component with Optional Choices & Accessible Text Sizing
 */
import React, { useState } from 'react';
import { MessageSquare, ArrowRight, User } from 'lucide-react';
import { DialogueChoice, NPCData } from '../types';
import { soundManager } from '../audio/soundManager';

interface DialogueBoxProps {
  npc: NPCData;
  textSize: 'small' | 'medium' | 'large';
  onChoiceAction: (choice: DialogueChoice) => void;
  onComplete: () => void;
}

export const DialogueBox: React.FC<DialogueBoxProps> = ({
  npc,
  textSize,
  onChoiceAction,
  onComplete,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [choiceReply, setChoiceReply] = useState<string | null>(null);

  const isLastLine = currentIndex === npc.dialogueSequence.length - 1;
  const hasChoices = !!(npc.choices && npc.choices.length > 0 && isLastLine && !choiceReply);

  const textSizeClass =
    textSize === 'small'
      ? 'text-sm'
      : textSize === 'large'
      ? 'text-lg md:text-xl'
      : 'text-base';

  const handleNext = () => {
    soundManager.playClick();
    if (choiceReply) {
      onComplete();
      return;
    }
    if (currentIndex < npc.dialogueSequence.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else if (!hasChoices) {
      onComplete();
    }
  };

  return (
    <div className="absolute inset-x-0 bottom-5 flex justify-center px-4 z-50 pointer-events-none select-none">
      <div className="bg-slate-900/95 border-2 border-teal-500/60 w-full max-w-2xl rounded-2xl p-6 shadow-2xl flex flex-col pointer-events-auto">
        <div className="flex items-center space-x-3 mb-3 pb-3 border-b border-slate-800">
          <div className="bg-teal-900/60 p-2.5 rounded-xl border border-teal-500/40">
            <User className="w-5 h-5 text-teal-300" />
          </div>
          <div className="flex-1">
            <h3 className="text-base font-bold text-white">{npc.name}</h3>
            <span className="text-xs text-teal-400 font-medium">{npc.title}</span>
          </div>
          <MessageSquare className="w-4 h-4 text-slate-500" />
        </div>

        <p className={`text-slate-100 leading-relaxed min-h-[3.5rem] mb-4 ${textSizeClass}`}>
          &ldquo;{choiceReply ?? npc.dialogueSequence[currentIndex]}&rdquo;
        </p>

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
              {choiceReply ? 'Response' : `Line ${currentIndex + 1} of ${npc.dialogueSequence.length}`}
            </span>
            <button
              onClick={handleNext}
              className="flex items-center space-x-2 bg-teal-600 hover:bg-teal-500 text-white font-semibold px-5 py-2 rounded-xl shadow-lg transition-colors text-sm"
            >
              <span>{choiceReply || isLastLine ? 'Finish Conversation' : 'Continue'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
