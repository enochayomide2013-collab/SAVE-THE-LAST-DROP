/**
 * Creator Profile & Development Roadmap Page for Ayomide Adebayo
 */
import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Check, RefreshCw, ThumbsUp } from 'lucide-react';
import { soundManager } from '../audio/soundManager';

interface CreatorModalProps {
  appVersion?: string;
  updateAvailable?: boolean;
  onOpenDownload: () => void;
  onOpenCredits: () => void;
  onClose: () => void;
}

type BuildLayerId = 'world' | 'voices' | 'racing' | 'phone';
type IdeaCategory = 'all' | 'world' | 'speed' | 'social';

interface BuildLayer {
  id: BuildLayerId;
  index: string;
  title: string;
  summary: string;
  craftNote: string;
  highlightMetric: string;
}

interface CreatorIdea {
  id: string;
  category: Exclude<IdeaCategory, 'all'>;
  categoryLabel: string;
  title: string;
  timeline: string;
  description: string;
  baseVotes: number;
}

const VOTES_STORAGE_KEY = 'AQUALAND_CREATOR_IDEA_VOTES_V1';

const BUILD_LAYERS: BuildLayer[] = [
  {
    id: 'world',
    index: '01',
    title: 'Hand-Crafted Procedural 3D Aqualand',
    summary:
      'Built directly inside a custom Three.js WebGL simulation engine—mapping thirteen connected districts, indoor chambers, dynamic day-to-night lighting, and live water flow balancing.',
    craftNote:
      'Every pipe junction, hilltop reservoir, mango orchard, and timber river bridge was composed through modular 3D geometry builders so the entire world streams smoothly inside any browser.',
    highlightMetric: '13 Districts · 6 Building Interiors',
  },
  {
    id: 'voices',
    index: '02',
    title: 'Living Townspeople, Voices & Spatial Audio',
    summary:
      'Eighteen distinct Aqualand residents follow daily schedules, walk natural routes, animate gestures in dialogue, and speak with dedicated per-character voice recordings.',
    craftNote:
      'A custom Web Audio spatial soundstage projects ambient market bustle around busy town squares while voice synthesis and WAV recordings bring both face-to-face talks and phone calls alive.',
    highlightMetric: '18 Voiced NPCs · 3D Spatial Bustle',
  },
  {
    id: 'racing',
    index: '03',
    title: 'Adjustable Super-Speed & Physical Racing',
    summary:
      'Players dial their own top speed cap from 500 up to 2,500+ MPH and physically race rival speedsters across six banked tracks with Step Up boosts and battle abilities.',
    craftNote:
      'By pairing custom speedster physics with dynamic camera motion streaks and Time Stop / Reverse Time mechanics, exploration shifts seamlessly into high-velocity competition.',
    highlightMetric: '6 Tracks · 500 to 3,200 MPH',
  },
  {
    id: 'phone',
    index: '04',
    title: '17-App Smartphone & Dialable NPC IDs',
    summary:
      'Tobi carries a working in-game smartphone featuring Emergency 911 routing, live news feeds, Strike Control disaster recovery, and a Contacts list with dialable NPC IDs.',
    craftNote:
      'Calling any resident by their NPC ID triggers unique off-duty phone-only stories unrelated to their in-person quests—making the village feel connected even across long distances.',
    highlightMetric: '17 Phone Apps · Direct ID Dialing',
  },
];

const UPCOMING_IDEAS: CreatorIdea[] = [
  {
    id: 'idea_aquifer_caverns',
    category: 'world',
    categoryLabel: 'World & Story',
    title: 'Deep Aquifer Cavern Expansion',
    timeline: 'Next Major Chapter',
    description:
      'Open an underground limestone cave network beneath Hilltop Reservoir with glowing spring chambers, pressure sluice gates, and ancient mural stories.',
    baseVotes: 42,
  },
  {
    id: 'idea_radio_podcasts',
    category: 'social',
    categoryLabel: 'NPC & Social',
    title: 'Live Aqualand Town Radio & Call-In Show',
    timeline: 'Audio Update',
    description:
      'Let players tune into a live village broadcast on Tobi’s phone where Elder Adebayo, Kemi, and Captain Tunde react dynamically to recent repairs and race winners.',
    baseVotes: 37,
  },
  {
    id: 'idea_ghost_trials',
    category: 'speed',
    categoryLabel: 'Speed & Physics',
    title: 'Speedster Ghost Replays & Track Customizer',
    timeline: 'Racing Update',
    description:
      'Race against saved translucent ghost runs of your personal best laps or drop boost rings and jump ramps across Free Exploration roads.',
    baseVotes: 51,
  },
  {
    id: 'idea_group_calls',
    category: 'social',
    categoryLabel: 'NPC & Social',
    title: 'Multi-NPC Conference Phone Calls',
    timeline: 'Phone OS Update',
    description:
      'Bridge two or three NPC IDs onto a single call from the Contacts screen so villagers trade banter and coordinate town festivals together.',
    baseVotes: 29,
  },
  {
    id: 'idea_weather_festivals',
    category: 'world',
    categoryLabel: 'World & Story',
    title: 'Seasonal Rain Harvest Festivals',
    timeline: 'World Event Pack',
    description:
      'Periodic lantern evenings in Oja Market and Fisherman’s Haven with mini-games, decorative stalls, and special town gossip rewards.',
    baseVotes: 34,
  },
  {
    id: 'idea_custom_sliders',
    category: 'speed',
    categoryLabel: 'Speed & Physics',
    title: 'Precision Physics & Gravity Sandbox Presets',
    timeline: 'Sandbox Tuning',
    description:
      'Save custom speed-limit, jump-height, and weather presets inside the phone Settings app so players can invent their own movement challenges.',
    baseVotes: 25,
  },
];

const UPDATE_PILLARS = [
  {
    step: '01',
    title: 'Continuous Direct Releases',
    detail:
      'Every update ships directly through the web app and built-in PWA updater—no manual ZIP downloads, broken installers, or lost save slots.',
  },
  {
    step: '02',
    title: 'Modular Expansion Design',
    detail:
      'Because districts, NPC voice banks, phone apps, and race circuits live in modular catalogs, Ayomide can introduce fresh characters and missions without disrupting existing saves.',
  },
  {
    step: '03',
    title: 'Player-Guided Priorities',
    detail:
      'Feedback from players directly shapes what lands next—from speed customization and richer NPC voices to full-town destruction rebuild loops and new story arcs.',
  },
];

export const CreatorModal: React.FC<CreatorModalProps> = ({
  appVersion = '1.5.0',
  updateAvailable = false,
  onOpenDownload,
  onOpenCredits,
  onClose,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const howBuiltRef = useRef<HTMLElement>(null);
  const ideasRef = useRef<HTMLElement>(null);
  const updatesRef = useRef<HTMLElement>(null);

  const [selectedLayerId, setSelectedLayerId] = useState<BuildLayerId>('world');
  const [ideaFilter, setIdeaFilter] = useState<IdeaCategory>('all');
  const [votedIds, setVotedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(VOTES_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
      }
    } catch {
      // Ignore storage read errors
    }
    return [];
  });

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        soundManager.playClick();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const toggleVote = (ideaId: string) => {
    soundManager.playClick();
    setVotedIds((prev) => {
      const next = prev.includes(ideaId) ? prev.filter((id) => id !== ideaId) : [...prev, ideaId];
      try {
        localStorage.setItem(VOTES_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  };

  const scrollToSection = (ref: React.RefObject<HTMLElement | null>) => {
    soundManager.playClick();
    ref.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activeLayer = BUILD_LAYERS.find((l) => l.id === selectedLayerId) || BUILD_LAYERS[0];
  const filteredIdeas =
    ideaFilter === 'all'
      ? UPCOMING_IDEAS
      : UPCOMING_IDEAS.filter((item) => item.category === ideaFilter);

  return (
    <div className="fixed inset-0 bg-[#070c0f] text-slate-100 z-50 flex flex-col font-editorial-body select-none overflow-hidden">
      {/* 3-Zone Top Bar Contract */}
      <header className="w-full border-b border-slate-800/90 bg-[#070c0f] shrink-0">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <button
            onClick={() => {
              soundManager.playClick();
              scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="text-lg font-bold tracking-tight text-white font-editorial-serif whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-400 rounded"
          >
            Ayomide Adebayo
          </button>

          <nav
            aria-label="Creator page sections"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300"
          >
            <button
              onClick={() => {
                soundManager.playClick();
                scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Overview
            </button>
            <button
              onClick={() => scrollToSection(howBuiltRef)}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              How It Was Built
            </button>
            <button
              onClick={() => scrollToSection(ideasRef)}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              New Ideas
            </button>
            <button
              onClick={() => scrollToSection(updatesRef)}
              className="hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Update Roadmap
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              className="flex items-center space-x-2 px-4 py-2 text-xs font-semibold text-slate-950 bg-teal-400 hover:bg-teal-300 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-200"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Menu</span>
            </button>
          </div>
        </div>
      </header>

      {/* Scrollable Editorial Body */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto">
        <main className="max-w-6xl mx-auto px-6 py-10 space-y-16">
          {/* Split-Screen Hero */}
          <section className="space-y-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
              {/* Left Column: Typographic Editorial Story */}
              <div className="lg:col-span-6 flex flex-col justify-between space-y-6 py-2">
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
                    <span className="text-teal-300 font-semibold">Creator Profile</span>
                    <span aria-hidden="true">·</span>
                    <span>Save the Last Drop</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">Release v{appVersion}</span>
                  </div>

                  <h1 className="font-editorial-display text-4xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.08] max-w-xl text-balance">
                    Built with vision, code, and community spirit by Ayomide Adebayo.
                  </h1>

                  <p className="text-[15px] leading-relaxed text-slate-300 max-w-prose">
                    Ayomide Adebayo created <span className="text-white font-semibold">Save the Last Drop</span> to
                    prove that a browser game about water conservation and rural engineering can feel
                    as alive and thrilling as an open-world playground. From sculpting Aqualand&apos;s
                    thirteen 3D districts to tuning 2,500+ MPH speedster races and giving every
                    resident their own voice and phone line, every system was built to spark curiosity
                    and joy.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <button
                    onClick={() => scrollToSection(ideasRef)}
                    className="px-5 py-2.5 bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center space-x-2"
                  >
                    <span>Explore Upcoming Ideas</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </button>

                  <button
                    onClick={() => {
                      soundManager.playClick();
                      onOpenDownload();
                    }}
                    className="px-4 py-2.5 text-sm font-semibold text-teal-300 hover:text-white border border-slate-700 hover:border-teal-400/60 rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center space-x-2"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>{updateAvailable ? 'Install New Update' : 'Check Game Updates'}</span>
                  </button>
                </div>
              </div>

              {/* Right Column: Interactive Architecture Monograph */}
              <div className="lg:col-span-6 bg-[#0d1519] border border-slate-800 rounded-2xl p-6 flex flex-col justify-between space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
                    <div>
                      <p className="text-xs text-slate-400">Studio Architecture Notebook</p>
                      <h2 className="font-editorial-serif text-xl font-bold text-white mt-0.5">
                        Inside Aqualand&apos;s Design Pillars
                      </h2>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-teal-300 shrink-0">
                      {activeLayer.index} / 04
                    </span>
                  </div>

                  {/* Interactive Pillar Switcher */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-[#070c0f] p-1 rounded-xl border border-slate-800">
                    {(
                      [
                        { id: 'world', label: '3D World' },
                        { id: 'voices', label: 'Voices & AI' },
                        { id: 'racing', label: 'Speed & Race' },
                        { id: 'phone', label: 'Phone OS' },
                      ] as const
                    ).map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => {
                          soundManager.playClick();
                          setSelectedLayerId(tab.id);
                        }}
                        className={`px-3 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap truncate ${
                          selectedLayerId === tab.id
                            ? 'bg-teal-500 text-slate-950'
                            : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                        }`}
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-3 pt-1">
                    <h3 className="text-lg font-bold text-white font-editorial-display">
                      {activeLayer.title}
                    </h3>
                    <p className="text-sm text-slate-200 leading-relaxed">{activeLayer.summary}</p>
                    <p className="text-xs text-slate-400 leading-relaxed">{activeLayer.craftNote}</p>
                  </div>
                </div>

                {/* Clean hairline architectural spec row */}
                <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-4 text-xs">
                  <span className="text-slate-400">Engine Pillar Focus</span>
                  <span className="font-mono tabular-nums text-amber-300 font-semibold">
                    {activeLayer.highlightMetric}
                  </span>
                </div>
              </div>
            </div>

            {/* Full-Width 4-Column Metrics Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 border-y border-slate-800/90 py-6">
              <div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white font-editorial-display tabular-nums">
                  13 Districts
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  Seamless Aqualand regions from Village Centre to Highland Ridge
                </div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white font-editorial-display tabular-nums">
                  18 Voiced NPCs
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  Walking residents with animated gestures, gossip, and dialable IDs
                </div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white font-editorial-display tabular-nums">
                  3,200 MPH
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  Customizable speed caps plus Step Up overdrive races across 6 tracks
                </div>
              </div>
              <div>
                <div className="text-2xl sm:text-3xl font-extrabold text-white font-editorial-display tabular-nums">
                  17 Phone Apps
                </div>
                <div className="text-xs text-slate-400 mt-1">
                  Contacts, ID dialer, live news, weather, maps, and disaster recovery
                </div>
              </div>
            </div>
          </section>

          {/* Section 1: How Ayomide Created Save the Last Drop */}
          <section ref={howBuiltRef} className="space-y-8 scroll-mt-6">
            <div className="max-w-2xl space-y-2">
              <p className="text-xs font-semibold text-teal-300">How It Was Created</p>
              <h2 className="font-editorial-serif text-3xl font-bold text-white tracking-tight text-balance">
                From a simple idea about clean water to a full 3D sandbox.
              </h2>
              <p className="text-sm text-slate-300 leading-relaxed">
                Ayomide Adebayo approached game creation step by step—pairing real infrastructure
                storytelling with tactile physics, rich audio, and playful surprises.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <article className="bg-[#0d1519] border border-slate-800 rounded-2xl p-6 space-y-3">
                <div className="text-xs font-mono tabular-nums text-amber-300">Chapter 01</div>
                <h3 className="text-lg font-bold text-white font-editorial-display">
                  Meaningful Worldbuilding First
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Instead of abstract levels, Ayomide anchored the story in Aqualand—giving farmers,
                  nurses, students, blacksmiths, and elders everyday stakes when water pipes break
                  and celebrations when clean pressure returns.
                </p>
              </article>

              <article className="bg-[#0d1519] border border-slate-800 rounded-2xl p-6 space-y-3">
                <div className="text-xs font-mono tabular-nums text-amber-300">Chapter 02</div>
                <h3 className="text-lg font-bold text-white font-editorial-display">
                  Custom Code &amp; Zero Barriers
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Built with TypeScript, React, Three.js, and synthesized Web Audio, the entire
                  world runs straight in the browser and installs cleanly as a standalone offline app—so
                  anyone can play without massive downloads.
                </p>
              </article>

              <article className="bg-[#0d1519] border border-slate-800 rounded-2xl p-6 space-y-3">
                <div className="text-xs font-mono tabular-nums text-amber-300">Chapter 03</div>
                <h3 className="text-lg font-bold text-white font-editorial-display">
                  Iterative Playful Ambition
                </h3>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Every request sparked new systems: physical speedster races, speed sliders up to
                  2,500 MPH, Time Stop &amp; Reverse Time powers, catastrophic blast-and-rebuild
                  emergencies, and NPC phone calls by ID.
                </p>
              </article>
            </div>
          </section>

          {/* Section 2: New Ideas & Interactive Feature Upvotes */}
          <section ref={ideasRef} className="space-y-8 scroll-mt-6 border-t border-slate-800/90 pt-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="max-w-xl space-y-2">
                <p className="text-xs font-semibold text-amber-300">Creator Idea Board</p>
                <h2 className="font-editorial-serif text-3xl font-bold text-white tracking-tight text-balance">
                  New ideas Ayomide is exploring next.
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Filter upcoming concepts by focus area and back the features you would love to see
                  built into Aqualand first.
                </p>
              </div>

              {/* Functional Category Filter Tabs */}
              <div className="flex items-center gap-1 p-1 bg-[#0d1519] border border-slate-800 rounded-xl shrink-0">
                {(
                  [
                    { id: 'all', label: 'All Ideas' },
                    { id: 'world', label: 'World & Story' },
                    { id: 'speed', label: 'Speed & Physics' },
                    { id: 'social', label: 'NPC & Social' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => {
                      soundManager.playClick();
                      setIdeaFilter(tab.id);
                    }}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      ideaFilter === tab.id
                        ? 'bg-teal-500 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredIdeas.map((idea) => {
                const isVoted = votedIds.includes(idea.id);
                const count = idea.baseVotes + (isVoted ? 1 : 0);
                return (
                  <article
                    key={idea.id}
                    className="bg-[#0d1519] border border-slate-800 rounded-2xl p-6 flex flex-col justify-between space-y-5"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2 text-xs text-slate-400">
                        <span className="text-teal-300 font-medium">{idea.categoryLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{idea.timeline}</span>
                      </div>
                      <h3 className="text-base font-bold text-white font-editorial-display">
                        {idea.title}
                      </h3>
                      <p className="text-sm text-slate-300 leading-relaxed">{idea.description}</p>
                    </div>

                    <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-4">
                      <span className="text-xs font-mono tabular-nums text-slate-400">
                        {count} community votes
                      </span>
                      <button
                        onClick={() => toggleVote(idea.id)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors whitespace-nowrap shrink-0 ${
                          isVoted
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                        }`}
                      >
                        {isVoted ? (
                          <Check className="w-3.5 h-3.5" />
                        ) : (
                          <ThumbsUp className="w-3.5 h-3.5" />
                        )}
                        <span>{isVoted ? 'Backed' : 'Vote Idea'}</span>
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>

          {/* Section 3: How He Will Keep Making Updates */}
          <section ref={updatesRef} className="space-y-8 scroll-mt-6 border-t border-slate-800/90 pt-12 pb-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-5 space-y-4">
                <p className="text-xs font-semibold text-teal-300">Long-Term Commitment</p>
                <h2 className="font-editorial-serif text-3xl font-bold text-white tracking-tight text-balance">
                  How Ayomide Adebayo keeps improving the game.
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  <span className="text-white font-semibold">Save the Last Drop</span> is designed as a
                  living project. New districts, voice lines, smartphone tools, racing tracks, and
                  gameplay refinements ship seamlessly so your local save progress carries forward
                  every single release.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      onOpenDownload();
                    }}
                    className="px-4 py-2.5 bg-teal-400 hover:bg-teal-300 text-slate-950 font-bold text-xs rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    Open App &amp; Update Center
                  </button>
                  <button
                    onClick={() => {
                      soundManager.playClick();
                      onOpenCredits();
                    }}
                    className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold text-xs rounded-lg transition-colors whitespace-nowrap shrink-0"
                  >
                    View Credits
                  </button>
                </div>
              </div>

              <div className="lg:col-span-7 divide-y divide-slate-800 border border-slate-800 rounded-2xl bg-[#0d1519]">
                {UPDATE_PILLARS.map((pillar) => (
                  <div key={pillar.step} className="p-6 flex items-start gap-5">
                    <span className="text-sm font-mono tabular-nums font-bold text-amber-300 shrink-0 pt-0.5">
                      {pillar.step}
                    </span>
                    <div className="space-y-1.5">
                      <h3 className="text-base font-bold text-white font-editorial-display">
                        {pillar.title}
                      </h3>
                      <p className="text-sm text-slate-300 leading-relaxed">{pillar.detail}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        </main>

        {/* Quiet Editorial Footer */}
        <footer className="border-t border-slate-800/90 mt-8">
          <div className="max-w-6xl mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
            <span>Created &amp; maintained by Ayomide Adebayo · Save the Last Drop</span>
            <button
              onClick={() => {
                soundManager.playClick();
                onClose();
              }}
              className="text-teal-300 hover:text-white font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              Return to Aqualand Main Menu
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
};
