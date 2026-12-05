/**
 * 3D Spatial Audio System for NPCs & Bustling Town Centers
 * Uses Web Audio API AudioListener + HRTF PannerNodes positioned in 3D world space
 * to synthesize directional crowd chatter, market bustle, workshop clinks,
 * harbor murmurs, and nearby NPC conversational hums with smooth distance rolloff.
 */
import * as THREE from 'three';
import { NPCData } from '../types';

interface SpatialHubSource {
  id: string;
  position: THREE.Vector3;
  baseGain: number;
  maxDistance: number;
  kind: 'market' | 'plaza' | 'harbor' | 'courtyard';
  panner: PannerNode;
  gain: GainNode;
  nextBurstAt: number;
}

interface SpatialNpcEmitter {
  id: string;
  pitch: number;
  rate: number;
  position: THREE.Vector3;
  panner: PannerNode;
  gain: GainNode;
  nextChatterAt: number;
}

export interface SpatialNpcInput {
  data: NPCData;
  position: THREE.Vector3;
  active: boolean;
}

class SpatialAudioManager {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private hubs: SpatialHubSource[] = [];
  private npcEmitters: Map<string, SpatialNpcEmitter> = new Map();
  private userUnlocked = false;
  private volume = 0.5;
  private isPaused = false;
  private isDucked = false;
  private isFrozen = false;
  private destroyed = false;

  public unlock() {
    this.userUnlocked = true;
    this.ensureContext();
  }

  public setVolume(masterVolume: number, sfxVolume: number) {
    this.volume = Math.max(0, Math.min(1, masterVolume * sfxVolume));
    if (this.masterGain && this.ctx) {
      const target = this.computeEffectiveMasterGain();
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }
  }

  public setPlaybackFlags(opts: { paused: boolean; ducked: boolean; frozen: boolean }) {
    this.isPaused = opts.paused;
    this.isDucked = opts.ducked;
    this.isFrozen = opts.frozen;
    if (this.masterGain && this.ctx) {
      const target = this.computeEffectiveMasterGain();
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }
  }

  private computeEffectiveMasterGain(): number {
    if (this.destroyed || this.isFrozen) return 0;
    if (this.isPaused && !this.isDucked) return 0;
    return this.isDucked ? this.volume * 0.22 : this.volume;
  }

  private ensureContext(): boolean {
    if (this.destroyed || !this.userUnlocked) return false;
    try {
      if (!this.ctx) {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new AudioContextClass();

        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.computeEffectiveMasterGain();
        this.masterGain.connect(this.ctx.destination);

        // Precompute reusable 2-second pink-tinted noise buffer for ambient crowd murmur
        const len = this.ctx.sampleRate * 2;
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const data = buf.getChannelData(0);
        let b0 = 0;
        let b1 = 0;
        let b2 = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.997 * b0 + white * 0.029;
          b1 = 0.985 * b1 + white * 0.032;
          b2 = 0.95 * b2 + white * 0.048;
          data[i] = (b0 + b1 + b2 + white * 0.08) * 1.4;
        }
        this.noiseBuffer = buf;

        this.initTownHubs();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx.state === 'running';
    } catch {
      return false;
    }
  }

  private initTownHubs() {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;

    const hubSpecs: Array<{
      id: string;
      pos: [number, number, number];
      baseGain: number;
      maxDistance: number;
      kind: 'market' | 'plaza' | 'harbor' | 'courtyard';
    }> = [
      // Oja Market Quarter — bustling merchant stalls, crowd chatter, forge atmosphere
      { id: 'hub_market_quarter', pos: [30, 1.5, 12], baseGain: 0.42, maxDistance: 36, kind: 'market' },
      // Aqualand Village Centre — lively town square chatter
      { id: 'hub_village_centre', pos: [0, 1.5, -4], baseGain: 0.3, maxDistance: 32, kind: 'plaza' },
      // Fisherman's Haven — dockside chatter & harbor bustle
      { id: 'hub_fishermans_haven', pos: [-24, 1.5, 114], baseGain: 0.28, maxDistance: 30, kind: 'harbor' },
      // West Bank Clinic & School Courtyard
      { id: 'hub_west_orchard', pos: [-52, 1.5, 6], baseGain: 0.24, maxDistance: 28, kind: 'courtyard' },
    ];

    for (const spec of hubSpecs) {
      const panner = this.ctx.createPanner();
      panner.panningModel = 'HRTF';
      panner.distanceModel = 'inverse';
      panner.refDistance = 5;
      panner.maxDistance = spec.maxDistance;
      panner.rolloffFactor = 1.45;
      panner.positionX.value = spec.pos[0];
      panner.positionY.value = spec.pos[1];
      panner.positionZ.value = spec.pos[2];

      const gain = this.ctx.createGain();
      gain.gain.value = 0;

      // Continuous low ambient bed (warm crowd murmur filtered through dual formant bandpass filters)
      const bedNoise = this.ctx.createBufferSource();
      bedNoise.buffer = this.noiseBuffer;
      bedNoise.loop = true;

      const bedFilter = this.ctx.createBiquadFilter();
      bedFilter.type = 'bandpass';
      bedFilter.frequency.value = spec.kind === 'market' ? 680 : spec.kind === 'harbor' ? 460 : 560;
      bedFilter.Q.value = 1.2;

      // Slow organic swell LFO modulating crowd murmur amplitude
      const lfo = this.ctx.createOscillator();
      const lfoDepth = this.ctx.createGain();
      lfo.frequency.value = spec.kind === 'market' ? 0.35 : 0.24;
      lfoDepth.gain.value = 0.08;
      const baseBedGain = this.ctx.createGain();
      baseBedGain.gain.value = 0.22;

      lfo.connect(lfoDepth);
      lfoDepth.connect(baseBedGain.gain);
      bedNoise.connect(bedFilter);
      bedFilter.connect(baseBedGain);
      baseBedGain.connect(gain);
      gain.connect(panner);
      panner.connect(this.masterGain);

      bedNoise.start();
      lfo.start();

      this.hubs.push({
        id: spec.id,
        position: new THREE.Vector3(...spec.pos),
        baseGain: spec.baseGain,
        maxDistance: spec.maxDistance,
        kind: spec.kind,
        panner,
        gain,
        nextBurstAt: this.ctx.currentTime + 0.5 + Math.random() * 1.2,
      });
    }
  }

  public update(
    listenerPos: THREE.Vector3,
    listenerYaw: number,
    timeOfDayHours: number,
    inInterior: boolean,
    npcs: SpatialNpcInput[],
  ) {
    if (!this.ensureContext() || !this.ctx || !this.masterGain) return;
    if (this.isFrozen || (this.isPaused && !this.isDucked)) return;

    const now = this.ctx.currentTime;
    const listener = this.ctx.listener;

    // Update 3D AudioListener position & orientation from player/camera heading
    const fwdX = -Math.sin(listenerYaw);
    const fwdZ = -Math.cos(listenerYaw);
    if (listener.positionX) {
      listener.positionX.setTargetAtTime(listenerPos.x, now, 0.05);
      listener.positionY.setTargetAtTime(listenerPos.y + 1.6, now, 0.05);
      listener.positionZ.setTargetAtTime(listenerPos.z, now, 0.05);
      listener.forwardX.setTargetAtTime(fwdX, now, 0.05);
      listener.forwardY.setTargetAtTime(0, now, 0.05);
      listener.forwardZ.setTargetAtTime(fwdZ, now, 0.05);
      listener.upX.value = 0;
      listener.upY.value = 1;
      listener.upZ.value = 0;
    }

    // Town bustle scales with daytime activity (peak 7 AM - 8 PM, quiet late night)
    const dayActivity =
      timeOfDayHours >= 6 && timeOfDayHours <= 21
        ? 1.0
        : timeOfDayHours >= 5 && timeOfDayHours < 6
        ? 0.5
        : timeOfDayHours > 21 && timeOfDayHours <= 22.5
        ? 0.45
        : 0.14;

    // 1. Update Busy Town Center Bustle Hubs
    for (const hub of this.hubs) {
      const dist = listenerPos.distanceTo(hub.position);
      const proximity = inInterior ? 0 : Math.max(0, 1 - dist / hub.maxDistance);
      const targetGain = hub.baseGain * proximity * dayActivity;
      hub.gain.gain.setTargetAtTime(targetGain, now, 0.15);

      // Schedule lively localized bustle chatter bursts / stall bells when player is nearby
      if (!inInterior && proximity > 0.12 && now >= hub.nextBurstAt) {
        this.triggerHubBustleBurst(hub, proximity * dayActivity);
        const intervalMin = hub.kind === 'market' ? 0.55 : 0.95;
        hub.nextBurstAt = now + intervalMin + Math.random() * 1.4;
      }
    }

    // 2. Update Individual Nearby NPC Spatial Chatter
    for (const entry of npcs) {
      if (inInterior || !entry.active) continue;
      const dist = listenerPos.distanceTo(entry.position);
      if (dist > 19 || dist < 1.0) continue;

      let emitter = this.npcEmitters.get(entry.data.id);
      if (!emitter) {
        const panner = this.ctx.createPanner();
        panner.panningModel = 'HRTF';
        panner.distanceModel = 'inverse';
        panner.refDistance = 2.8;
        panner.maxDistance = 19;
        panner.rolloffFactor = 1.6;

        const gain = this.ctx.createGain();
        gain.gain.value = 0.28;
        gain.connect(panner);
        panner.connect(this.masterGain);

        emitter = {
          id: entry.data.id,
          pitch: entry.data.voiceProfile?.pitch ?? 1.0,
          rate: entry.data.voiceProfile?.rate ?? 1.0,
          position: entry.position.clone(),
          panner,
          gain,
          nextChatterAt: now + 0.8 + Math.random() * 3.5,
        };
        this.npcEmitters.set(entry.data.id, emitter);
      }

      emitter.position.copy(entry.position);
      emitter.panner.positionX.setTargetAtTime(entry.position.x, now, 0.08);
      emitter.panner.positionY.setTargetAtTime(entry.position.y + 1.55, now, 0.08);
      emitter.panner.positionZ.setTargetAtTime(entry.position.z, now, 0.08);

      if (now >= emitter.nextChatterAt && !this.isDucked) {
        this.triggerNpcSpatialChatter(emitter);
        emitter.nextChatterAt = now + 3.2 + Math.random() * 5.0;
      }
    }
  }

  private triggerHubBustleBurst(hub: SpatialHubSource, intensity: number) {
    if (!this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;

    // 2-3 overlapping distant speech-like formant syllables
    const syllables = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < syllables; i++) {
      const start = now + i * (0.09 + Math.random() * 0.07);
      const dur = 0.14 + Math.random() * 0.12;

      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();

      osc.type = Math.random() > 0.45 ? 'triangle' : 'sawtooth';
      const baseF = 115 + Math.random() * 145;
      osc.frequency.setValueAtTime(baseF, start);
      osc.frequency.exponentialRampToValueAtTime(baseF * (0.9 + Math.random() * 0.22), start + dur);

      filter.type = 'bandpass';
      filter.frequency.value = 500 + Math.random() * 650;
      filter.Q.value = 2.6;

      const peak = Math.min(0.16, 0.09 * intensity);
      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(peak, start + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, start + dur);

      osc.connect(filter);
      filter.connect(g);
      g.connect(hub.gain);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    }

    // Occasional market bell / forged metal clink inside Oja Market Quarter
    if (hub.kind === 'market' && Math.random() < 0.28) {
      const clinkOsc = this.ctx.createOscillator();
      const clinkGain = this.ctx.createGain();
      clinkOsc.type = 'sine';
      clinkOsc.frequency.setValueAtTime(1120 + Math.random() * 540, now + 0.04);
      clinkGain.gain.setValueAtTime(0.045 * intensity, now + 0.04);
      clinkGain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      clinkOsc.connect(clinkGain);
      clinkGain.connect(hub.gain);
      clinkOsc.start(now + 0.04);
      clinkOsc.stop(now + 0.34);
    }
  }

  private triggerNpcSpatialChatter(emitter: SpatialNpcEmitter) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const count = 2 + Math.floor(Math.random() * 2);
    const stepDur = 0.11 / Math.max(0.75, emitter.rate);

    for (let i = 0; i < count; i++) {
      const start = now + i * (stepDur + 0.03);
      const osc = this.ctx.createOscillator();
      const filter = this.ctx.createBiquadFilter();
      const g = this.ctx.createGain();

      osc.type = emitter.pitch > 1.05 ? 'triangle' : 'sawtooth';
      const f = Math.max(95, Math.min(340, 150 * emitter.pitch * (0.94 + Math.random() * 0.14)));
      osc.frequency.setValueAtTime(f, start);
      osc.frequency.exponentialRampToValueAtTime(f * (i === count - 1 ? 1.08 : 0.96), start + stepDur);

      filter.type = 'bandpass';
      filter.frequency.value = 540 + emitter.pitch * 360;
      filter.Q.value = 2.8;

      g.gain.setValueAtTime(0.001, start);
      g.gain.linearRampToValueAtTime(0.08, start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, start + stepDur);

      osc.connect(filter);
      filter.connect(g);
      g.connect(emitter.gain);
      osc.start(start);
      osc.stop(start + stepDur + 0.02);
    }
  }

  public silence() {
    this.isPaused = true;
    this.isDucked = false;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05);
    }
  }

  public destroy() {
    this.destroyed = true;
    this.hubs = [];
    this.npcEmitters.clear();
    if (this.ctx) {
      try {
        this.ctx.close();
      } catch {
        // ignore close errors
      }
      this.ctx = null;
      this.masterGain = null;
      this.noiseBuffer = null;
    }
  }
}

export const spatialAudioManager = new SpatialAudioManager();
