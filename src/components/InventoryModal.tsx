/**
 * Inventory Modal Component with Usable Tools & Readable Notes
 */
import React, { useState } from 'react';
import { X, Package, Check } from 'lucide-react';
import { InventoryItem } from '../types';
import { soundManager } from '../audio/soundManager';

interface InventoryModalProps {
  inventory: InventoryItem[];
  onUseItem: (item: InventoryItem) => void;
  onClose: () => void;
}

export const InventoryModal: React.FC<InventoryModalProps> = ({
  inventory,
  onUseItem,
  onClose,
}) => {
  const [selectedNote, setSelectedNote] = useState<InventoryItem | null>(null);

  return (
    <div className="absolute inset-0 bg-slate-950/90 flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-3xl rounded-2xl p-6 shadow-2xl flex flex-col max-h-[85vh]">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center space-x-3">
            <div className="bg-teal-900/50 p-2.5 rounded-xl border border-teal-500/40">
              <Package className="w-5 h-5 text-teal-300" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Engineering Inventory</h2>
              <p className="text-xs text-slate-400">
                Tools, replacement parts, water samples, and Grandfather&rsquo;s notes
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

        {selectedNote && (
          <div className="mt-4 bg-amber-950/40 border border-amber-500/40 rounded-xl p-4">
            <div className="flex justify-between items-center mb-1">
              <h3 className="text-sm font-bold text-amber-200">{selectedNote.name}</h3>
              <button
                onClick={() => setSelectedNote(null)}
                className="text-xs text-slate-300 hover:text-white"
              >
                Close Note
              </button>
            </div>
            <p className="text-xs text-amber-100/90 leading-relaxed">{selectedNote.fullText}</p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 overflow-y-auto py-4 pr-1">
          {inventory.map((item) => (
            <div
              key={item.id}
              className="bg-slate-800/70 border border-slate-700 p-3.5 rounded-xl flex items-start space-x-3"
            >
              <div className="text-2xl bg-slate-900 p-2.5 rounded-xl border border-slate-700">
                {item.icon}
              </div>
              <div className="flex flex-col flex-1 min-w-0">
                <div className="flex justify-between items-center gap-2">
                  <span className="font-bold text-white text-sm truncate">{item.name}</span>
                  <span className="text-[11px] bg-teal-900/60 text-teal-300 px-2 py-0.5 rounded border border-teal-500/30 font-mono shrink-0">
                    x{item.count}
                  </span>
                </div>
                <span className="text-xs text-slate-300 mt-1 leading-snug">
                  {item.description}
                </span>
                <div className="flex items-center justify-between mt-2">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                    {item.category}
                  </span>
                  {item.fullText ? (
                    <button
                      onClick={() => {
                        soundManager.playClick();
                        setSelectedNote(item);
                      }}
                      className="text-xs bg-amber-700/60 hover:bg-amber-600/70 text-amber-100 px-2.5 py-1 rounded-lg"
                    >
                      Read Note
                    </button>
                  ) : item.usable ? (
                    <button
                      onClick={() => {
                        soundManager.playClick();
                        onUseItem(item);
                      }}
                      className="flex items-center space-x-1 text-xs bg-teal-600 hover:bg-teal-500 text-white px-2.5 py-1 rounded-lg"
                    >
                      <Check className="w-3 h-3" />
                      <span>Use Tool</span>
                    </button>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-4 border-t border-slate-800 flex justify-between items-center text-xs text-slate-400">
          <span>Carrying capacity: {inventory.length} / 16 slots</span>
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="bg-teal-600 hover:bg-teal-500 text-white font-semibold px-6 py-2 rounded-xl"
          >
            Close Inventory
          </button>
        </div>
      </div>
    </div>
  );
};
