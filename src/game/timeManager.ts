import { TimeAbilityState } from '../types';

export interface WorldTimeSnapshot {
  timeOfDay: number;
  playerPos: [number, number, number];
  playerYaw: number;
  npcPositions: Array<{ id: string; x: number; y: number; z: number; rotY: number }>;
  vehiclePositions: Array<{ x: number; y: number; z: number; rotY: number }>;
  wildlifePositions: Array<{ x: number; y: number; z: number; rotY: number }>;
}

export class TimeManipulationManager {
  public timeStopActive = false;
  public timeStopRemainingSec = 0;
  public timeStopCooldownSec = 0;

  public reverseTimeActive = false;
  public reverseTimeCooldownSec = 0;
  private reversePlaybackAccumulator = 0;

  private readonly MAX_STOP_DURATION = 10.0;
  private readonly STOP_COOLDOWN = 16.0;
  private readonly REVERSE_COOLDOWN = 18.0;
  private readonly SAMPLE_INTERVAL_SEC = 0.1;
  private readonly MAX_SNAPSHOTS = 80; // 8 seconds at 10Hz

  private sampleTimer = 0;
  private snapshots: WorldTimeSnapshot[] = [];

  public reset() {
    this.timeStopActive = false;
    this.timeStopRemainingSec = 0;
    this.timeStopCooldownSec = 0;
    this.reverseTimeActive = false;
    this.reverseTimeCooldownSec = 0;
    this.snapshots = [];
    this.sampleTimer = 0;
  }

  public toggleTimeStop(): { activated: boolean; deactivated: boolean; reason?: string } {
    if (this.timeStopActive) {
      this.timeStopActive = false;
      this.timeStopRemainingSec = 0;
      this.timeStopCooldownSec = Math.max(this.timeStopCooldownSec, 6.0);
      return { activated: false, deactivated: true };
    }
    if (this.timeStopCooldownSec > 0.1) {
      return {
        activated: false,
        deactivated: false,
        reason: `Time Stop recharging (${Math.ceil(this.timeStopCooldownSec)}s)`,
      };
    }
    this.reverseTimeActive = false;
    this.timeStopActive = true;
    this.timeStopRemainingSec = this.MAX_STOP_DURATION;
    this.timeStopCooldownSec = this.STOP_COOLDOWN;
    return { activated: true, deactivated: false };
  }

  public triggerReverseTime(): { started: boolean; reason?: string } {
    if (this.reverseTimeActive) {
      this.reverseTimeActive = false;
      return { started: false };
    }
    if (this.reverseTimeCooldownSec > 0.1) {
      return {
        started: false,
        reason: `Reverse Time recharging (${Math.ceil(this.reverseTimeCooldownSec)}s)`,
      };
    }
    if (this.snapshots.length < 4) {
      return {
        started: false,
        reason: 'Not enough temporal history recorded yet (wait 1–2s)',
      };
    }
    this.timeStopActive = false;
    this.timeStopRemainingSec = 0;
    this.reverseTimeActive = true;
    this.reverseTimeCooldownSec = this.REVERSE_COOLDOWN;
    this.reversePlaybackAccumulator = 0;
    return { started: true };
  }

  /**
   * Advances timers & returns either a rewind snapshot when rewinding,
   * or null when normal/frozen simulation should run.
   */
  public step(
    dt: number,
    captureSnapshot: () => WorldTimeSnapshot
  ): {
    freezeWorld: boolean;
    rewinding: boolean;
    snapshotToApply: WorldTimeSnapshot | null;
    timeStopEnded: boolean;
  } {
    let timeStopEnded = false;

    if (this.timeStopCooldownSec > 0 && !this.timeStopActive) {
      this.timeStopCooldownSec = Math.max(0, this.timeStopCooldownSec - dt);
    }
    if (this.reverseTimeCooldownSec > 0 && !this.reverseTimeActive) {
      this.reverseTimeCooldownSec = Math.max(0, this.reverseTimeCooldownSec - dt);
    }

    if (this.timeStopActive) {
      this.timeStopRemainingSec -= dt;
      if (this.timeStopRemainingSec <= 0) {
        this.timeStopActive = false;
        this.timeStopRemainingSec = 0;
        timeStopEnded = true;
      }
      return {
        freezeWorld: this.timeStopActive,
        rewinding: false,
        snapshotToApply: null,
        timeStopEnded,
      };
    }

    if (this.reverseTimeActive) {
      // Pop snapshots faster than real time (~2.5x rewind speed = ~3.2s visual rewind for 8s history)
      this.reversePlaybackAccumulator += dt * 2.5;
      let latestSnap: WorldTimeSnapshot | null = null;
      while (this.reversePlaybackAccumulator >= this.SAMPLE_INTERVAL_SEC && this.snapshots.length > 0) {
        this.reversePlaybackAccumulator -= this.SAMPLE_INTERVAL_SEC;
        latestSnap = this.snapshots.pop() || latestSnap;
      }
      if (this.snapshots.length === 0) {
        this.reverseTimeActive = false;
      }
      return {
        freezeWorld: false,
        rewinding: this.reverseTimeActive,
        snapshotToApply: latestSnap,
        timeStopEnded: false,
      };
    }

    // Record snapshot periodically while running forward
    this.sampleTimer += dt;
    if (this.sampleTimer >= this.SAMPLE_INTERVAL_SEC) {
      this.sampleTimer = 0;
      this.snapshots.push(captureSnapshot());
      if (this.snapshots.length > this.MAX_SNAPSHOTS) {
        this.snapshots.shift();
      }
    }

    return {
      freezeWorld: false,
      rewinding: false,
      snapshotToApply: null,
      timeStopEnded: false,
    };
  }

  public getUiState(): TimeAbilityState {
    return {
      timeStopActive: this.timeStopActive,
      timeStopRemainingSec: Number(this.timeStopRemainingSec.toFixed(1)),
      timeStopCooldownSec: Number(this.timeStopCooldownSec.toFixed(1)),
      reverseTimeActive: this.reverseTimeActive,
      reverseTimeCooldownSec: Number(this.reverseTimeCooldownSec.toFixed(1)),
      snapshotSecondsAvailable: Number((this.snapshots.length * this.SAMPLE_INTERVAL_SEC).toFixed(1)),
    };
  }
}
