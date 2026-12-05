import * as THREE from 'three';
import {
  BattleAbilityId,
  RaceCameraView,
  RaceHudState,
  RaceMode,
  RaceParticipantHud,
  RaceTrackId,
  SpeedsterId,
  SpeedsterRacerProfile,
} from '../types';
import { createSpeedsterRacerRig, groundHeightAt, SpeedsterVisualRig } from './models';
import { RACE_TRACKS, RaceTrackDef, SPEEDSTER_PROFILES } from './worldCatalog';
import { soundManager } from '../audio/soundManager';

interface RacerRuntime {
  profile: SpeedsterRacerProfile;
  rig: SpeedsterVisualRig;
  isPlayer: boolean;
  distanceAlongTrack: number; // total meters/world-units along spline (cumulative across laps)
  laneOffset: number; // -trackWidth*0.4 .. +trackWidth*0.4
  targetLaneOffset: number;
  currentMph: number;
  lap: number;
  finished: boolean;
  finishTimeSec?: number;
  eliminated: boolean;
  shieldTimer: number;
  frozenTimer: number;
  burstTimer: number;
  pulseSlowTimer: number;
  runCycle: number;
  history: Array<{ dist: number; lane: number; mph: number }>;
}

const MPH_TO_WORLD_UNITS = 0.036; // 2900 MPH -> ~104.4 units/sec across our stadium circuits

export class PhysicalRaceManager {
  private scene: THREE.Scene;
  private raceGroup: THREE.Group | null = null;
  private curve: THREE.CatmullRomCurve3 | null = null;
  private trackLength = 100;
  private trackDef: RaceTrackDef = RACE_TRACKS[0];

  public active = false;
  public phase: 'idle' | 'countdown' | 'racing' | 'finished' = 'idle';
  private cameraView: RaceCameraView = 'player';
  private cameraJustSwitched = false;
  private countdownTimer = 3.4;
  private lastCountdownBeep = 4;
  private elapsedSec = 0;
  private mode: RaceMode = 'championship';
  private totalLaps = 3;

  private racers: RacerRuntime[] = [];
  private playerRacer: RacerRuntime | null = null;

  private stepUpRemainingSec = 0;
  private stepUpCooldownSec = 0;
  private flightLockHours = 0;

  private abilityCooldowns: Record<BattleAbilityId, number> = {
    turbo_burst: 0,
    energy_shield: 0,
    time_stop: 0,
    reverse_time: 0,
    phase_dash: 0,
    energy_pulse: 0,
    rival_draft: 0,
  };

  private lastEliminatedLap = 0;

  // Pre-allocated math helpers to prevent GC in render loop
  private _pos = new THREE.Vector3();
  private _tan = new THREE.Vector3();
  private _side = new THREE.Vector3();
  private _up = new THREE.Vector3(0, 1, 0);
  private _camTarget = new THREE.Vector3();
  private _camLook = new THREE.Vector3();

  private onFinishCallback?: (state: RaceHudState) => void;
  private onFlightLockCallback?: (hours: number) => void;

  constructor(
    scene: THREE.Scene,
    onFinish?: (state: RaceHudState) => void,
    onFlightLock?: (hours: number) => void
  ) {
    this.scene = scene;
    this.onFinishCallback = onFinish;
    this.onFlightLockCallback = onFlightLock;
  }

  public setCameraView(view: RaceCameraView) {
    if (this.cameraView === view) return;
    this.cameraView = view;
    this.cameraJustSwitched = true;
    if (this.playerRacer) {
      this.playerRacer.rig.root.visible = !this.playerRacer.eliminated && view !== 'first_person';
    }
  }

  public cycleCameraView(): RaceCameraView {
    const order: RaceCameraView[] = ['player', 'first_person', 'side'];
    const next = order[(order.indexOf(this.cameraView) + 1) % order.length];
    this.setCameraView(next);
    return next;
  }

  public startRace(
    trackId: RaceTrackId,
    mode: RaceMode,
    rivalIds: SpeedsterId[],
    flightLockRemainingHours = 0,
    initialCameraView?: RaceCameraView
  ) {
    this.stopRace();
    if (initialCameraView) {
      this.cameraView = initialCameraView;
    }
    this.cameraJustSwitched = true;

    this.trackDef = RACE_TRACKS.find((t) => t.id === trackId) || RACE_TRACKS[0];
    this.mode = mode;
    this.totalLaps =
      mode === 'duel' || mode === 'city_sprint'
        ? 2
        : mode === 'time_trial'
        ? 2
        : this.trackDef.defaultLaps;
    this.flightLockHours = flightLockRemainingHours;

    this.raceGroup = new THREE.Group();
    this.scene.add(this.raceGroup);

    // Build smooth closed spline raised slightly above terrain so road never clips hillsides
    const pts = this.trackDef.waypoints.map(
      ([wx, wy, wz]) => new THREE.Vector3(wx, Math.max(wy, groundHeightAt(wx, wz)) + 0.35, wz)
    );
    this.curve = new THREE.CatmullRomCurve3(pts, true, 'catmullrom', 0.4);
    this.trackLength = Math.max(120, this.curve.getLength());

    this.buildTrackGeometry();

    // Build racers (Player + selected rivals)
    const chosenRivals =
      mode === 'time_trial'
        ? []
        : mode === 'duel'
        ? rivalIds.slice(0, 1)
        : rivalIds.length > 0
        ? rivalIds
        : (['sonic', 'flash', 'reverse_flash'] as SpeedsterId[]);

    const rosterIds: SpeedsterId[] = ['tobi', ...chosenRivals.filter((r) => r !== 'tobi')];
    this.racers = [];

    rosterIds.forEach((id, idx) => {
      const profile = SPEEDSTER_PROFILES.find((p) => p.id === id) || SPEEDSTER_PROFILES[0];
      const rig = createSpeedsterRacerRig(profile);
      this.raceGroup!.add(rig.root);

      const col = idx % 2 === 0 ? -2.2 : 2.2;
      const rowOffset = -Math.floor(idx / 2) * 2.4;

      const runtime: RacerRuntime = {
        profile,
        rig,
        isPlayer: id === 'tobi',
        distanceAlongTrack: rowOffset,
        laneOffset: col,
        targetLaneOffset: col,
        currentMph: 0,
        lap: 1,
        finished: false,
        eliminated: false,
        shieldTimer: 0,
        frozenTimer: 0,
        burstTimer: 0,
        pulseSlowTimer: 0,
        runCycle: idx * 0.7,
        history: [],
      };
      if (runtime.isPlayer) {
        this.playerRacer = runtime;
        runtime.rig.root.visible = this.cameraView !== 'first_person';
      }
      this.positionRacerOnSpline(runtime, 0.016);
      this.racers.push(runtime);
    });

    this.active = true;
    this.phase = 'countdown';
    this.countdownTimer = 3.4;
    this.lastCountdownBeep = 4;
    this.elapsedSec = 0;
    this.lastEliminatedLap = 0;
    this.stepUpRemainingSec = 0;
    this.stepUpCooldownSec = 0;
    (Object.keys(this.abilityCooldowns) as BattleAbilityId[]).forEach((k) => {
      this.abilityCooldowns[k] = 0;
    });
  }

  private buildTrackGeometry() {
    if (!this.raceGroup || !this.curve) return;
    const segments = 96;
    const w = this.trackDef.trackWidth;
    const roadMat = new THREE.MeshStandardMaterial({
      color: this.trackDef.surfaceColor,
      roughness: 0.55,
      metalness: 0.2,
    });
    const curbMat = new THREE.MeshStandardMaterial({
      color: this.trackDef.accentColor,
      emissive: this.trackDef.accentColor,
      emissiveIntensity: 0.55,
      roughness: 0.3,
    });

    const segLen = (this.trackLength / segments) * 1.12;
    const roadGeo = new THREE.BoxGeometry(w, 0.24, segLen);
    const curbGeo = new THREE.BoxGeometry(0.42, 0.34, segLen);

    for (let i = 0; i < segments; i++) {
      const t = i / segments;
      const pos = this.curve.getPointAt(t);
      const tan = this.curve.getTangentAt(t).normalize();
      const yaw = Math.atan2(tan.x, tan.z);

      const plate = new THREE.Mesh(roadGeo, roadMat);
      plate.position.copy(pos);
      plate.rotation.y = yaw;
      plate.receiveShadow = true;
      this.raceGroup.add(plate);

      const sideVec = new THREE.Vector3().crossVectors(this._up, tan).normalize();

      const leftCurb = new THREE.Mesh(curbGeo, curbMat);
      leftCurb.position.copy(pos).addScaledVector(sideVec, -w * 0.5);
      leftCurb.position.y += 0.12;
      leftCurb.rotation.y = yaw;
      this.raceGroup.add(leftCurb);

      const rightCurb = new THREE.Mesh(curbGeo, curbMat);
      rightCurb.position.copy(pos).addScaledVector(sideVec, w * 0.5);
      rightCurb.position.y += 0.12;
      rightCurb.rotation.y = yaw;
      this.raceGroup.add(rightCurb);

      // Holographic checkpoint rings every 12 segments
      if (i % 12 === 0 && i > 0) {
        const ring = new THREE.Mesh(
          new THREE.TorusGeometry(w * 0.42, 0.16, 8, 24, Math.PI),
          curbMat
        );
        ring.position.copy(pos);
        ring.rotation.y = yaw;
        this.raceGroup.add(ring);
      }
    }

    // Start / Finish Gantry Arch at t=0
    const startPos = this.curve.getPointAt(0);
    const startTan = this.curve.getTangentAt(0).normalize();
    const startYaw = Math.atan2(startTan.x, startTan.z);
    const archGroup = new THREE.Group();
    archGroup.position.copy(startPos);
    archGroup.rotation.y = startYaw;

    const pillarGeo = new THREE.BoxGeometry(0.7, 6.2, 0.7);
    const pillarMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.25 });
    [-w * 0.52, w * 0.52].forEach((px) => {
      const p = new THREE.Mesh(pillarGeo, pillarMat);
      p.position.set(px, 3.1, 0);
      archGroup.add(p);
    });
    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(w + 1.2, 1.3, 0.6),
      new THREE.MeshStandardMaterial({
        color: 0x0ea5e9,
        emissive: 0x0284c7,
        emissiveIntensity: 0.6,
      })
    );
    banner.position.set(0, 6.1, 0);
    archGroup.add(banner);
    this.raceGroup.add(archGroup);
  }

  public triggerStepUpBoost(): boolean {
    if (!this.active || this.phase !== 'racing' || this.stepUpCooldownSec > 0) return false;
    this.stepUpRemainingSec = 5.0;
    this.stepUpCooldownSec = 14.0;
    this.flightLockHours = 10;
    soundManager.playSonicBurst(true);
    this.onFlightLockCallback?.(10);
    return true;
  }

  public triggerAbility(id: BattleAbilityId): boolean {
    if (!this.active || this.phase !== 'racing' || !this.playerRacer) return false;
    if (this.abilityCooldowns[id] > 0) return false;

    const p = this.playerRacer;
    switch (id) {
      case 'turbo_burst':
        p.burstTimer = 3.2;
        this.abilityCooldowns[id] = 10;
        soundManager.playSonicBurst(true);
        break;
      case 'energy_shield':
        p.shieldTimer = 5.0;
        this.abilityCooldowns[id] = 12;
        soundManager.playScanPulse();
        break;
      case 'time_stop':
        this.racers.forEach((r) => {
          if (!r.isPlayer && r.shieldTimer <= 0) r.frozenTimer = 4.0;
        });
        this.abilityCooldowns[id] = 16;
        soundManager.playTimeStop(true);
        break;
      case 'reverse_time':
        if (p.history.length > 0) {
          const snap = p.history[0];
          p.laneOffset = 0;
          p.targetLaneOffset = 0;
          p.currentMph = Math.max(2400, snap.mph);
          p.distanceAlongTrack += 6; // minor temporal sling forward on clean center line
        }
        this.abilityCooldowns[id] = 15;
        soundManager.playReverseTime();
        break;
      case 'phase_dash':
        p.distanceAlongTrack += 18;
        this.abilityCooldowns[id] = 9;
        soundManager.playSonicBurst(true);
        break;
      case 'energy_pulse':
        this.racers.forEach((r) => {
          if (!r.isPlayer && r.shieldTimer <= 0) {
            if (Math.abs(r.distanceAlongTrack - p.distanceAlongTrack) < 28) {
              r.pulseSlowTimer = 3.0;
            }
          }
        });
        this.abilityCooldowns[id] = 11;
        soundManager.playCombatHit(true);
        break;
      case 'rival_draft': {
        const ahead = this.racers.some(
          (r) => !r.isPlayer && r.distanceAlongTrack > p.distanceAlongTrack && r.distanceAlongTrack - p.distanceAlongTrack < 35
        );
        p.burstTimer = ahead ? 3.8 : 1.8;
        this.abilityCooldowns[id] = 10;
        soundManager.playFlightWhoosh(true);
        break;
      }
    }
    return true;
  }

  public update(
    dt: number,
    input: { forward: boolean; backward: boolean; left: boolean; right: boolean; sprint: boolean },
    camera: THREE.PerspectiveCamera
  ): RaceHudState {
    if (!this.active || !this.curve) {
      return this.getHudState();
    }

    if (this.phase === 'countdown') {
      this.countdownTimer -= dt;
      const ceilSec = Math.ceil(this.countdownTimer);
      if (ceilSec < this.lastCountdownBeep && ceilSec >= 1) {
        this.lastCountdownBeep = ceilSec;
        soundManager.playRaceCountdownBeep(false);
      }
      if (this.countdownTimer <= 0) {
        this.phase = 'racing';
        soundManager.playRaceCountdownBeep(true);
      }
      this.updateCamera(camera, dt);
      return this.getHudState();
    }

    if (this.phase === 'racing') {
      this.elapsedSec += dt;

      if (this.stepUpRemainingSec > 0) this.stepUpRemainingSec = Math.max(0, this.stepUpRemainingSec - dt);
      if (this.stepUpCooldownSec > 0) this.stepUpCooldownSec = Math.max(0, this.stepUpCooldownSec - dt);
      (Object.keys(this.abilityCooldowns) as BattleAbilityId[]).forEach((k) => {
        if (this.abilityCooldowns[k] > 0) {
          this.abilityCooldowns[k] = Math.max(0, this.abilityCooldowns[k] - dt);
        }
      });

      // Step every racer (with 3 sub-steps for smooth high-speed precision)
      const subSteps = 3;
      const subDt = dt / subSteps;

      for (const r of this.racers) {
        if (r.finished || r.eliminated) continue;

        if (r.shieldTimer > 0) r.shieldTimer = Math.max(0, r.shieldTimer - dt);
        if (r.frozenTimer > 0) {
          r.frozenTimer = Math.max(0, r.frozenTimer - dt);
          r.currentMph = 0;
          continue;
        }
        if (r.burstTimer > 0) r.burstTimer = Math.max(0, r.burstTimer - dt);
        if (r.pulseSlowTimer > 0) r.pulseSlowTimer = Math.max(0, r.pulseSlowTimer - dt);

        if (r.isPlayer) {
          const baseCap = this.stepUpRemainingSec > 0 ? 3200 : r.profile.baseMaxMph; // 2900 base + 300 Step Up
          const burstBonus = r.burstTimer > 0 ? 320 : 0;
          const sprintBonus = input.sprint ? 80 : 0;
          const targetMph = input.backward
            ? 850
            : input.forward
            ? baseCap + burstBonus + sprintBonus
            : 2150; // natural speedster momentum glide when coasting

          const accelRate = input.forward ? 2100 : 1200;
          if (r.currentMph < targetMph) {
            r.currentMph = Math.min(targetMph, r.currentMph + accelRate * dt);
          } else {
            r.currentMph = Math.max(targetMph, r.currentMph - 1600 * dt);
          }

          // Steering across track width
          const maxOffset = this.trackDef.trackWidth * 0.42;
          if (input.left) r.laneOffset -= 13.5 * dt;
          if (input.right) r.laneOffset += 13.5 * dt;
          r.laneOffset = Math.max(-maxOffset, Math.min(maxOffset, r.laneOffset));

          r.history.push({ dist: r.distanceAlongTrack, lane: r.laneOffset, mph: r.currentMph });
          if (r.history.length > 40) r.history.shift();
        } else {
          // AI Speedster racing intelligence
          const aiCap =
            r.profile.baseMaxMph *
            (r.pulseSlowTimer > 0 ? 0.65 : 1) *
            (r.burstTimer > 0 ? 1.09 : 1);
          const variance = Math.sin(this.elapsedSec * 1.4 + r.profile.name.length) * 65;
          const targetAi = aiCap + variance;
          r.currentMph += (targetAi - r.currentMph) * Math.min(1, dt * 2.8 * r.profile.acceleration);

          // AI lane weaving / overtaking
          if (Math.random() < dt * 0.6) {
            const halfW = this.trackDef.trackWidth * 0.36;
            r.targetLaneOffset = (Math.random() * 2 - 1) * halfW;
          }
          r.laneOffset += (r.targetLaneOffset - r.laneOffset) * Math.min(1, dt * 3.0);

          // Occasional AI Battle Spectrum use in battle_spectrum/championship
          if (this.mode === 'battle_spectrum' && Math.random() < dt * 0.08 && r.burstTimer <= 0) {
            r.burstTimer = 2.0;
          }
        }

        for (let s = 0; s < subSteps; s++) {
          r.distanceAlongTrack += r.currentMph * MPH_TO_WORLD_UNITS * subDt;
        }

        // Update lap & finish detection
        const completedLap = Math.floor(Math.max(0, r.distanceAlongTrack) / this.trackLength) + 1;
        r.lap = Math.min(this.totalLaps, completedLap);

        if (r.distanceAlongTrack >= this.trackLength * this.totalLaps) {
          r.finished = true;
          r.finishTimeSec = Number(this.elapsedSec.toFixed(2));
          if (r.isPlayer) {
            this.finishAllAndClose();
          }
        }

        this.positionRacerOnSpline(r, dt);
      }

      // Elimination mode: eliminate last place each completed lap
      if (this.mode === 'elimination' && this.playerRacer) {
        const leaderLap = Math.max(...this.racers.map((r) => r.lap));
        if (leaderLap > this.lastEliminatedLap && leaderLap > 1) {
          this.lastEliminatedLap = leaderLap;
          const activeNonFinished = this.racers
            .filter((r) => !r.eliminated && !r.finished)
            .sort((a, b) => a.distanceAlongTrack - b.distanceAlongTrack);
          if (activeNonFinished.length > 1) {
            const last = activeNonFinished[0];
            last.eliminated = true;
            last.rig.root.visible = false;
            if (last.isPlayer) {
              this.finishAllAndClose();
            }
          }
        }
      }
    }

    this.updateCamera(camera, dt);
    return this.getHudState();
  }

  private finishAllAndClose() {
    // Assign projected finish times for remaining AI so podium table is complete
    const sorted = [...this.racers].sort((a, b) => b.distanceAlongTrack - a.distanceAlongTrack);
    sorted.forEach((r, idx) => {
      if (!r.finished) {
        r.finished = true;
        const remainingUnits = Math.max(0, this.trackLength * this.totalLaps - r.distanceAlongTrack);
        const speedUnits = Math.max(60, r.currentMph * MPH_TO_WORLD_UNITS);
        r.finishTimeSec = Number((this.elapsedSec + remainingUnits / speedUnits + idx * 0.05).toFixed(2));
      }
    });
    this.phase = 'finished';
    soundManager.playSuccess();
    this.onFinishCallback?.(this.getHudState());
  }

  private positionRacerOnSpline(r: RacerRuntime, dt: number) {
    if (!this.curve) return;
    const wrapped = ((r.distanceAlongTrack % this.trackLength) + this.trackLength) % this.trackLength;
    const t = wrapped / this.trackLength;

    this.curve.getPointAt(t, this._pos);
    this.curve.getTangentAt(t, this._tan).normalize();
    this._side.crossVectors(this._up, this._tan).normalize();

    this._pos.addScaledVector(this._side, r.laneOffset);
    r.rig.root.position.copy(this._pos);
    r.rig.root.rotation.y = Math.atan2(this._tan.x, this._tan.z);

    // Articulated ultra-high-frequency limb running cycle
    const runRatio = Math.min(1.5, r.currentMph / 2400);
    r.runCycle += dt * (10 + runRatio * 24);
    const swing = Math.sin(r.runCycle) * 1.15;
    r.rig.leftLeg.rotation.x = swing;
    r.rig.rightLeg.rotation.x = -swing;
    r.rig.leftArm.rotation.x = -swing * 0.95;
    r.rig.rightArm.rotation.x = swing * 0.95;
    r.rig.bodyPivot.rotation.x = 0.28 * runRatio; // aggressive speedster forward lean
    r.rig.bodyPivot.position.y = Math.abs(Math.cos(r.runCycle)) * 0.14;

    r.rig.trailMesh.visible = r.currentMph > 1600;
    r.rig.trailMesh.scale.z = 0.8 + runRatio * 0.9;
    r.rig.shieldMesh.visible = r.shieldTimer > 0;
  }

  private updateCamera(camera: THREE.PerspectiveCamera, dt: number) {
    if (!this.playerRacer || !this.curve) return;
    const p = this.playerRacer;
    p.rig.root.visible = !p.eliminated && this.cameraView !== 'first_person';

    const wrapped = ((p.distanceAlongTrack % this.trackLength) + this.trackLength) % this.trackLength;
    const t = wrapped / this.trackLength;

    this.curve.getPointAt(t, this._pos);
    this.curve.getTangentAt(t, this._tan).normalize();
    this._side.crossVectors(this._up, this._tan).normalize();
    this._pos.addScaledVector(this._side, p.laneOffset);

    let lerpSpeed = 10;
    let baseFov = 68;

    if (this.cameraView === 'first_person') {
      // Eye-level supersonic POV looking forward along the track
      this._camTarget
        .copy(this._pos)
        .addScaledVector(this._tan, 0.55)
        .add(new THREE.Vector3(0, 1.65, 0));
      this._camLook
        .copy(this._pos)
        .addScaledVector(this._tan, 30)
        .add(new THREE.Vector3(0, 1.45, 0));
      lerpSpeed = 28;
      baseFov = 76;
    } else if (this.cameraView === 'side') {
      // Side profile tracking shot watching speedsters sprint lateral across the track
      this._camTarget
        .copy(this._pos)
        .addScaledVector(this._side, 11.5)
        .addScaledVector(this._tan, 1.8)
        .add(new THREE.Vector3(0, 2.7, 0));
      this._camLook
        .copy(this._pos)
        .addScaledVector(this._tan, 4.2)
        .add(new THREE.Vector3(0, 1.2, 0));
      lerpSpeed = 12;
      baseFov = 64;
    } else {
      // Default Player View (3rd-person over-the-shoulder chase camera)
      this._camTarget
        .copy(this._pos)
        .addScaledVector(this._tan, -9.5)
        .add(new THREE.Vector3(0, 4.2, 0));
      this._camLook
        .copy(this._pos)
        .addScaledVector(this._tan, 14)
        .add(new THREE.Vector3(0, 1.4, 0));
      lerpSpeed = 10;
      baseFov = 68;
    }

    if (this.cameraJustSwitched) {
      camera.position.copy(this._camTarget);
      this.cameraJustSwitched = false;
    } else {
      camera.position.lerp(this._camTarget, 1 - Math.exp(-lerpSpeed * dt));
    }
    camera.lookAt(this._camLook);

    const targetFov =
      this.stepUpRemainingSec > 0 ? baseFov + 14 : baseFov + Math.min(12, (p.currentMph / 2900) * 10);
    if (Math.abs(camera.fov - targetFov) > 0.2) {
      camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 6);
      camera.updateProjectionMatrix();
    }
  }

  public getHudState(): RaceHudState {
    const sorted = [...this.racers].sort((a, b) => {
      if (a.finished && b.finished) return (a.finishTimeSec ?? 999) - (b.finishTimeSec ?? 999);
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.distanceAlongTrack - a.distanceAlongTrack;
    });

    const totalTrack = Math.max(1, this.trackLength * this.totalLaps);
    const participants: RaceParticipantHud[] = sorted.map((r, idx) => ({
      id: r.profile.id,
      name: r.profile.name,
      trailHex: r.profile.trailHex,
      rank: idx + 1,
      lap: r.lap,
      totalLaps: this.totalLaps,
      speedMph: Math.round(r.currentMph),
      progressPct: Math.min(100, Math.max(0, Math.round((r.distanceAlongTrack / totalTrack) * 100))),
      finished: r.finished,
      finishTimeSec: r.finishTimeSec,
      stepUpActive: r.isPlayer && this.stepUpRemainingSec > 0,
      shieldActive: r.shieldTimer > 0,
    }));

    const playerRank = (participants.find((p) => p.id === 'tobi')?.rank ?? 1);

    return {
      active: this.active,
      phase: this.phase,
      cameraView: this.cameraView,
      countdownValue: Math.max(0, Math.ceil(this.countdownTimer)),
      trackId: this.trackDef.id,
      trackName: this.trackDef.name,
      mode: this.mode,
      elapsedTimeSec: Number(this.elapsedSec.toFixed(2)),
      currentLap: this.playerRacer?.lap ?? 1,
      totalLaps: this.totalLaps,
      playerRank,
      totalRacers: this.racers.length,
      playerSpeedMph: Math.round(this.playerRacer?.currentMph ?? 0),
      stepUpCooldownSec: Number(this.stepUpCooldownSec.toFixed(1)),
      stepUpRemainingSec: Number(this.stepUpRemainingSec.toFixed(1)),
      stepUpActive: this.stepUpRemainingSec > 0,
      flightLockedHoursRemaining: Number(this.flightLockHours.toFixed(1)),
      abilityCooldowns: { ...this.abilityCooldowns },
      participants,
      winnerName: this.phase === 'finished' ? participants[0]?.name : undefined,
    };
  }

  public stopRace() {
    if (this.raceGroup) {
      this.raceGroup.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const m = child as THREE.Mesh;
          m.geometry?.dispose();
          if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
          else m.material?.dispose();
        }
      });
      this.scene.remove(this.raceGroup);
      this.raceGroup = null;
    }
    this.racers = [];
    this.playerRacer = null;
    this.curve = null;
    this.active = false;
    this.phase = 'idle';
  }
}
