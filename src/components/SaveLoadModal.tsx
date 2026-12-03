/**
 * Multi-Slot Save & Load Modal with Save/Load Confirmation
 */
import React, { useState } from 'react';
import { X, Save, FolderOpen, Trash2 } from 'lucide-react';
import { GameSaveData } from '../types';
import { soundManager } from '../audio/soundManager';

interface SaveLoadModalProps {
  mode: 'save' | 'load';
  slots: (GameSaveData | null)[];
  onSaveSlot: (slotIndex: number) => void;
  onLoadSlot: (slotIndex: number) => void;
  onDeleteSlot: (slotIndex: number) => void;
  onClose: () => void;
}

export const SaveLoadModal: React.FC<SaveLoadModalProps> = ({
  mode,
  slots,
  onSaveSlot,
  onLoadSlot,
  onDeleteSlot,
  onClose,
}) => {
  const [confirmSlot, setConfirmSlot] = useState<number | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleAction = (idx: number) => {
    soundManager.playClick();
    if (mode === 'save') {
      if (slots[idx] && confirmSlot !== idx) {
        setConfirmSlot(idx);
        return;
      }
      onSaveSlot(idx);
      setConfirmSlot(null);
      setStatusMsg(`Saved progress to Slot ${idx + 1}.`);
    } else {
      if (!slots[idx]) return;
      if (confirmSlot !== idx) {
        setConfirmSlot(idx);
        return;
      }
      onLoadSlot(idx);
    }
  };

  return (
    <div className="absolute inset-0 bg-slate-950/90 flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-xl rounded-2xl p-6 shadow-2xl flex flex-col">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="bg-teal-900/50 p-2.5 rounded-xl border border-teal-500/40">
              {mode === 'save' ? (
                <Save className="w-5 h-5 text-teal-300" />
              ) : (
                <FolderOpen className="w-5 h-5 text-cyan-300" />
              )}
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">
                {mode === 'save' ? 'Save Progress' : 'Load Saved Game'}
              </h2>
              <p className="text-xs text-slate-400">
                Versioned persistent slots stored locally on this device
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

        {statusMsg && (
          <div className="mt-4 bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs px-4 py-2 rounded-xl">
            {statusMsg}
          </div>
        )}

        <div className="py-4 space-y-3">
          {slots.map((slot, idx) => {
            const isConfirming = confirmSlot === idx;
            return (
              <div
                key={idx}
                className="bg-slate-800/60 border border-slate-700 p-4 rounded-xl flex items-center justify-between gap-3"
              >
                <div className="flex flex-col">
                  <span className="text-sm font-bold text-white">Save Slot {idx + 1}</span>
                  {slot ? (
                    <>
                      <span className="text-xs text-teal-300">
                        {slot.gameMode === 'free_exploration'
                          ? 'Free Exploration'
                          : `Ch. ${slot.currentChapter || 1} • Mission ${slot.currentMissionId}`}{' '}
                        &bull; Supply {Math.round(slot.waterSim.communitySupplyPct)}% &bull;{' '}
                        {slot.restorationPoints} pts
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Saved: {new Date(slot.timestamp).toLocaleString()}
                      </span>
                    </>
                  ) : (
                    <span className="text-xs text-slate-400 italic">Empty Slot</span>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  {(mode === 'save' || slot) && (
                    <button
                      onClick={() => handleAction(idx)}
                      className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors ${
                        isConfirming
                          ? 'bg-amber-600 hover:bg-amber-500 text-white'
                          : 'bg-teal-600 hover:bg-teal-500 text-white'
                      }`}
                    >
                      {isConfirming
                        ? mode === 'save'
                          ? 'Confirm Overwrite'
                          : 'Confirm Load'
                        : mode === 'save'
                        ? 'Save Here'
                        : 'Load'}
                    </button>
                  )}
                  {slot && (
                    <button
                      onClick={() => {
                        soundManager.playClick();
                        onDeleteSlot(idx);
                        setConfirmSlot(null);
                      }}
                      className="p-2 bg-slate-700 hover:bg-rose-700 text-slate-300 hover:text-white rounded-xl"
                      title="Delete Slot"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="pt-3 border-t border-slate-800 flex justify-end">
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold px-6 py-2 rounded-xl text-sm"
          >
            Back
          </button>
        </div>
      </div>
    </div>
  );
};
