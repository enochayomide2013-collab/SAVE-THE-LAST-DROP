/**
 * Credits Modal Component
 */
import React from 'react';
import { X, Droplet } from 'lucide-react';
import { soundManager } from '../audio/soundManager';

interface CreditsModalProps {
  onOpenCreator?: () => void;
  onClose: () => void;
}

export const CreditsModal: React.FC<CreditsModalProps> = ({ onOpenCreator, onClose }) => {
  return (
    <div className="absolute inset-0 bg-slate-950/92 flex items-center justify-center z-50 p-4 select-none">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-lg rounded-2xl p-6 shadow-2xl flex flex-col space-y-5 text-center">
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center space-x-2 text-teal-300">
            <Droplet className="w-5 h-5" />
            <h2 className="text-lg font-bold text-white">Credits</h2>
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

        <div className="space-y-3 text-sm text-slate-300 py-2">
          <div>
            <h3 className="text-teal-300 font-bold text-base">SAVE THE LAST DROP</h3>
            <p className="text-xs text-slate-400">Aqualand Water Conservation &amp; Engineering Adventure</p>
          </div>
          <div className="border-t border-slate-800 pt-3 space-y-1.5 text-xs">
            <p><strong className="text-amber-300">Creator &amp; Lead Developer:</strong> Ayomide Adebayo</p>
            <p><strong className="text-white">World &amp; Narrative:</strong> Aqualand Community Restoration Project</p>
            <p><strong className="text-white">3D Simulation &amp; Puzzles:</strong> Procedural Three.js WebGL Engine</p>
            <p><strong className="text-white">Procedural Audio:</strong> Web Audio Synthesizer, Voices &amp; Spatial Sound</p>
            <p><strong className="text-white">Central Message:</strong> Every drop matters. Every action makes a difference.</p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 justify-center">
          {onOpenCreator && (
            <button
              onClick={() => {
                soundManager.playClick();
                onOpenCreator();
              }}
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-5 py-2.5 rounded-xl text-sm"
            >
              About Creator Ayomide Adebayo
            </button>
          )}
          <button
            onClick={() => {
              soundManager.playClick();
              onClose();
            }}
            className="bg-teal-600 hover:bg-teal-500 text-white font-semibold px-6 py-2.5 rounded-xl text-sm"
          >
            Back to Menu
          </button>
        </div>
      </div>
    </div>
  );
};
