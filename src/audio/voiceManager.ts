/**
 * Per-NPC Voice Manager
 * Plays mapped per-NPC voice audio files (`NPCData.voiceFile` / `NPCData.voiceFiles`)
 * via HTMLAudioElement, paired with Web Speech API narration and a deterministic
 * Web Audio vocal formant/cadence synthesizer fallback.
 */
import { NPCVoiceProfile } from '../types';

export interface VoiceSpeakOptions {
  npcId: string;
  npcName: string;
  text: string;
  profile?: NPCVoiceProfile;
  voiceFile?: string;
  volume?: number;
  muted?: boolean;
  onStart?: () => void;
  onEnd?: () => void;
}

class VoiceManager {
  private ctx: AudioContext | null = null;
  private isMuted = false;
  private masterVolume = 0.85;
  private cachedVoices: SpeechSynthesisVoice[] = [];
  private activeTimer: number | null = null;
  private activeAudio: HTMLAudioElement | null = null;
  private currentSpeakerName = '';
  private currentVoiceFile = '';
  private playbackSessionId = 0;

  constructor() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const loadVoices = () => {
        this.cachedVoices = window.speechSynthesis.getVoices();
      };
      loadVoices();
      if (window.speechSynthesis.onvoiceschanged !== undefined) {
        window.speechSynthesis.onvoiceschanged = loadVoices;
      }
    }
  }

  public setVolume(volume: number) {
    this.masterVolume = Math.max(0, Math.min(1, volume));
    if (this.activeAudio) {
      this.activeAudio.volume = this.masterVolume;
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
    if (muted) {
      this.stop();
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public getCurrentSpeaker(): string {
    return this.currentSpeakerName;
  }

  public getCurrentVoiceFile(): string {
    return this.currentVoiceFile;
  }

  public stop() {
    this.playbackSessionId += 1;
    if (this.activeTimer !== null) {
      window.clearTimeout(this.activeTimer);
      this.activeTimer = null;
    }
    if (this.activeAudio) {
      try {
        this.activeAudio.onended = null;
        this.activeAudio.onerror = null;
        this.activeAudio.pause();
        this.activeAudio.currentTime = 0;
      } catch {
        // ignore audio cleanup errors
      }
      this.activeAudio = null;
    }
    this.currentSpeakerName = '';
    this.currentVoiceFile = '';
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore speech synthesis cancellation errors
      }
    }
  }

  public playVoiceFile(
    voiceFile: string,
    volume = this.masterVolume,
    onEnded?: () => void,
    onError?: () => void,
  ): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined' || !voiceFile) {
      onError?.();
      return null;
    }

    try {
      const audio = new Audio(voiceFile);
      audio.volume = Math.max(0, Math.min(1, volume));
      audio.preload = 'auto';
      this.activeAudio = audio;
      this.currentVoiceFile = voiceFile;

      audio.onended = () => {
        if (this.activeAudio === audio) {
          this.activeAudio = null;
          this.currentVoiceFile = '';
        }
        onEnded?.();
      };

      audio.onerror = () => {
        if (this.activeAudio === audio) {
          this.activeAudio = null;
          this.currentVoiceFile = '';
        }
        onError?.();
      };

      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          if (this.activeAudio === audio) {
            this.activeAudio = null;
            this.currentVoiceFile = '';
          }
          onError?.();
        });
      }
      return audio;
    } catch {
      onError?.();
      return null;
    }
  }

  public speak(options: VoiceSpeakOptions) {
    this.stop();
    if (this.isMuted || options.muted) {
      options.onEnd?.();
      return;
    }

    const sessionId = this.playbackSessionId;
    const profile: NPCVoiceProfile = options.profile || {
      pitch: 1.0,
      rate: 1.0,
      timbre: 'elder_sage',
    };

    this.currentSpeakerName = options.npcName;
    options.onStart?.();

    const effectiveVol = Math.max(0.05, Math.min(1, (options.volume ?? 1) * this.masterVolume));

    const finishSession = () => {
      if (sessionId !== this.playbackSessionId) return;
      this.currentSpeakerName = '';
      this.currentVoiceFile = '';
      options.onEnd?.();
    };

    const runSpeechOrTimer = () => {
      if (sessionId !== this.playbackSessionId) return;
      let handledBySpeech = false;
      if (typeof window !== 'undefined' && 'speechSynthesis' in window && options.text.trim().length > 0) {
        try {
          const utterance = new SpeechSynthesisUtterance(options.text);
          utterance.pitch = Math.max(0.55, Math.min(1.65, profile.pitch));
          utterance.rate = Math.max(0.75, Math.min(1.3, profile.rate));
          utterance.volume = effectiveVol;

          const chosenVoice = this.pickVoiceForProfile(options.npcId, profile);
          if (chosenVoice) {
            utterance.voice = chosenVoice;
          }

          utterance.onend = () => finishSession();
          utterance.onerror = () => finishSession();

          window.speechSynthesis.speak(utterance);
          handledBySpeech = true;
        } catch {
          handledBySpeech = false;
        }
      }

      if (!handledBySpeech) {
        const estMs = Math.min(4500, Math.max(1200, options.text.length * 42));
        this.activeTimer = window.setTimeout(() => finishSession(), estMs);
      }
    };

    if (options.voiceFile) {
      const audioRef = this.playVoiceFile(
        options.voiceFile,
        Math.min(1, effectiveVol * 0.85),
        () => {
          if (sessionId !== this.playbackSessionId) return;
          // If the mapped file is a full-length recorded line (>1.6s), end right with the file;
          // if it is a short character vocal signature (<1.6s), transition cleanly into spoken text.
          const duration = audioRef?.duration;
          if (duration && Number.isFinite(duration) && duration > 1.6) {
            finishSession();
          } else {
            runSpeechOrTimer();
          }
        },
        () => {
          if (sessionId !== this.playbackSessionId) return;
          this.playVocalSignatureCadence(options.npcId, profile, effectiveVol);
          runSpeechOrTimer();
        },
      );
      if (audioRef) {
        return;
      }
    }

    // Fallback: deterministic vocal cadence chime + speech synthesis
    this.playVocalSignatureCadence(options.npcId, profile, effectiveVol);
    runSpeechOrTimer();
  }

  private pickVoiceForProfile(npcId: string, profile: NPCVoiceProfile): SpeechSynthesisVoice | null {
    if (this.cachedVoices.length === 0 && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      this.cachedVoices = window.speechSynthesis.getVoices();
    }
    if (this.cachedVoices.length === 0) return null;

    const enVoices = this.cachedVoices.filter((v) => v.lang.toLowerCase().startsWith('en'));
    const pool = enVoices.length > 0 ? enVoices : this.cachedVoices;

    let hash = 0;
    const key = `${npcId}:${profile.timbre}`;
    for (let i = 0; i < key.length; i++) {
      hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
    }
    return pool[hash % pool.length];
  }

  private playVocalSignatureCadence(npcId: string, profile: NPCVoiceProfile, volume: number) {
    try {
      if (!this.ctx) {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new AudioContextClass();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }

      const now = this.ctx.currentTime;
      let seed = 0;
      for (let i = 0; i < npcId.length; i++) seed += npcId.charCodeAt(i) * (i + 1);

      const baseFreq = 140 * profile.pitch + (seed % 45);
      const intervals = [1.0, 1.12, 0.94, 1.06];

      intervals.forEach((mult, idx) => {
        if (!this.ctx) return;
        const osc = this.ctx.createOscillator();
        const filter = this.ctx.createBiquadFilter();
        const gain = this.ctx.createGain();

        osc.type =
          profile.timbre.includes('alto') || profile.timbre === 'bright_youth' || profile.timbre === 'calm_healer'
            ? 'triangle'
            : 'sawtooth';

        const f = Math.max(95, Math.min(520, baseFreq * mult));
        osc.frequency.setValueAtTime(f, now + idx * 0.085);
        osc.frequency.exponentialRampToValueAtTime(f * (idx === 3 ? 1.05 : 0.97), now + idx * 0.085 + 0.075);

        filter.type = 'bandpass';
        filter.frequency.value = 600 + profile.pitch * 380;
        filter.Q.value = 2.4;

        const peak = 0.045 * volume;
        gain.gain.setValueAtTime(0.001, now + idx * 0.085);
        gain.gain.linearRampToValueAtTime(peak, now + idx * 0.085 + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.085 + 0.08);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now + idx * 0.085);
        osc.stop(now + idx * 0.085 + 0.085);
      });
    } catch {
      // Audio context not ready until user gesture; fail silently
    }
  }
}

export const voiceManager = new VoiceManager();
