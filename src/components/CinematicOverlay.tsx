/**
 * Opening, Chapter Transition, and Ending Cinematic Storytelling Sequences with Skip Controls
 */
import React, { useEffect, useState } from 'react';
import { FastForward, Droplet } from 'lucide-react';
import { ChapterId, EndingId } from '../types';
import { CHAPTERS, ENDINGS } from '../game/storyManager';
import { soundManager } from '../audio/soundManager';

interface CinematicOverlayProps {
  mode: 'intro' | 'chapter' | 'ending';
  chapterId?: ChapterId;
  endingId?: EndingId;
  subtitlesEnabled: boolean;
  onFinish: () => void;
}

const INTRO_SLIDES = [
  {
    heading: 'Aqualand — Years Ago',
    caption:
      'Once, clear river water flowed freely through Aqualand’s canals, gardens bloomed, and the hilltop reservoir kept every household supplied.',
  },
  {
    heading: 'The Water Crisis',
    caption:
      'Years of neglected pipes, damaged valves, and stalled filtration tanks left the public taps dry and the riverbank feeder pipe leaking into the soil.',
  },
  {
    heading: 'Chapter 1: The Last Drop',
    caption:
      "Armed with his late grandfather's engineering notebook and toolkit, young apprentice engineer Tobi arrives in Aqualand to restore the community—one drop at a time.",
  },
];

export const CinematicOverlay: React.FC<CinematicOverlayProps> = ({
  mode,
  chapterId = 1,
  endingId = 'A',
  subtitlesEnabled,
  onFinish,
}) => {
  const slides =
    mode === 'intro'
      ? INTRO_SLIDES
      : mode === 'chapter'
      ? [
          {
            heading: CHAPTERS[chapterId].introHeading,
            caption: CHAPTERS[chapterId].introCaption,
          },
          {
            heading: CHAPTERS[chapterId].subtitle,
            caption:
              chapterId === 2
                ? 'Head east to the Water Treatment Station and explore the northern Forest Trail to recover hidden notes and underground valves.'
                : 'Make your way north to the Hilltop Reservoir, balance the final distribution gates, and return to the Village Square tap.',
          },
        ]
      : ENDINGS[endingId].cinematicSlides;

  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [mode, chapterId, endingId]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex((prev) => {
        if (prev >= slides.length - 1) {
          clearInterval(timer);
          onFinish();
          return prev;
        }
        return prev + 1;
      });
    }, 5000);
    return () => clearInterval(timer);
  }, [slides.length, onFinish]);

  const current = slides[index] || slides[0];
  const headerBadge =
    mode === 'intro'
      ? 'Prologue — Chapter 1'
      : mode === 'chapter'
      ? CHAPTERS[chapterId].title
      : ENDINGS[endingId].title;

  return (
    <div className="absolute inset-0 bg-slate-950/94 flex flex-col justify-between p-8 z-50 select-none">
      {/* Letterbox Top */}
      <div className="flex justify-between items-center border-b border-slate-800 pb-4">
        <div className="flex items-center space-x-2 text-teal-300 text-xs font-semibold uppercase tracking-widest">
          <Droplet className="w-4 h-4" />
          <span>{headerBadge}</span>
        </div>
        <button
          onClick={() => {
            soundManager.playClick();
            onFinish();
          }}
          className="flex items-center space-x-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 px-4 py-1.5 rounded-xl text-xs font-semibold"
        >
          <span>Skip Cutscene</span>
          <FastForward className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Center Storybeat */}
      <div className="max-w-2xl mx-auto text-center space-y-5">
        <h2 className="text-3xl md:text-4xl font-black text-teal-200 tracking-tight">
          {current.heading}
        </h2>
        {subtitlesEnabled && (
          <p className="text-slate-200 text-base md:text-xl leading-relaxed font-light">
            {current.caption}
          </p>
        )}
      </div>

      {/* Footer Progress */}
      <div className="flex items-center justify-between pt-4 border-t border-slate-800">
        <div className="flex space-x-2">
          {slides.map((_, i) => (
            <div
              key={i}
              className={`h-1.5 w-10 rounded-full ${
                i === index ? 'bg-teal-400' : i < index ? 'bg-emerald-700' : 'bg-slate-800'
              }`}
            />
          ))}
        </div>
        <button
          onClick={() => {
            soundManager.playClick();
            if (index < slides.length - 1) {
              setIndex(index + 1);
            } else {
              onFinish();
            }
          }}
          className="bg-teal-600 hover:bg-teal-500 text-white px-5 py-2 rounded-xl text-xs font-semibold"
        >
          {index < slides.length - 1 ? 'Next Scene' : 'Continue'}
        </button>
      </div>
    </div>
  );
};
