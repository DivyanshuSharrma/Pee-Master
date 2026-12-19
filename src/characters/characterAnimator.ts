import {
  ANIMATION_CONFIG,
  CHARACTER_PERSONALITY_MAP,
  PERSONALITY_PROFILES,
  type CharacterPersonality,
  type PersonalityMotionProfile
} from '../config/animationConfig';
import type { CharacterExpression } from './characterSprites';

export type CharacterAnimState =
  | 'idle'
  | 'blink'
  | 'aim'
  | 'anticipation'
  | 'shoot'
  | 'sustained'
  | 'recoil'
  | 'happy'
  | 'surprised'
  | 'disappointed'
  | 'victory'
  | 'celebration';

export interface CharacterPoseTransform {
  readonly state: CharacterAnimState;
  readonly expression: CharacterExpression;
  readonly useShootingStance: boolean;
  readonly offsetX: number;
  readonly offsetY: number;
  readonly scaleX: number;
  readonly scaleY: number;
  readonly angleDeg: number;
  readonly torsoLeanDeg: number;
  readonly hipShiftX: number;
  readonly kneeBendPx: number;
  readonly headTiltDeg: number;
}

export function getCharacterPersonality(characterId: string): CharacterPersonality {
  return CHARACTER_PERSONALITY_MAP[characterId] ?? 'energetic';
}

export function getPersonalityProfile(characterId: string): PersonalityMotionProfile {
  return PERSONALITY_PROFILES[getCharacterPersonality(characterId)];
}

/**
 * Pure deterministic character animation state machine with coordinated
 * three-quarter shooting stance and Reduced-Motion support.
 */
export class CharacterAnimator {
  private state: CharacterAnimState = 'idle';
  private stateElapsedMs = 0;
  private blinkTimerMs = 0;
  private aimAngleDeg = 45;
  private reducedMotion = false;
  private readonly profile: PersonalityMotionProfile;

  constructor(characterId: string, reducedMotion = false) {
    this.profile = getPersonalityProfile(characterId);
    this.reducedMotion = reducedMotion;
  }

  setReducedMotion(enabled: boolean): void {
    this.reducedMotion = enabled;
  }

  getState(): CharacterAnimState {
    return this.state;
  }

  setAimAngle(angleDeg: number): void {
    this.aimAngleDeg = angleDeg;
    if (this.state === 'idle' || this.state === 'blink' || this.state === 'aim') {
      this.transitionTo('aim');
    }
  }

  triggerShoot(): void {
    this.transitionTo('anticipation');
  }

  stopShooting(): void {
    if (this.state === 'anticipation' || this.state === 'shoot' || this.state === 'sustained') {
      this.transitionTo('recoil');
    }
  }

  triggerWin(): void {
    this.transitionTo('happy');
  }

  triggerMiss(): void {
    this.transitionTo('surprised');
  }

  reset(): void {
    this.blinkTimerMs = 0;
    this.transitionTo('idle');
  }

  transitionTo(next: CharacterAnimState): void {
    this.state = next;
    this.stateElapsedMs = 0;
  }

  step(deltaMs: number): CharacterAnimState {
    const dt = Math.max(0, deltaMs);
    this.stateElapsedMs += dt;

    if (this.state === 'idle') {
      this.blinkTimerMs += dt;
      if (this.blinkTimerMs >= ANIMATION_CONFIG.blinkIntervalMs) {
        this.blinkTimerMs = 0;
        this.transitionTo('blink');
      }
    } else if (this.state === 'blink' && this.stateElapsedMs >= ANIMATION_CONFIG.blinkDurationMs) {
      this.transitionTo('idle');
    } else if (this.state === 'aim' && this.stateElapsedMs >= ANIMATION_CONFIG.aimReturnToIdleMs) {
      this.transitionTo('idle');
    } else if (
      this.state === 'anticipation' &&
      this.stateElapsedMs >= ANIMATION_CONFIG.anticipationDurationMs
    ) {
      this.transitionTo('shoot');
    } else if (this.state === 'shoot' && this.stateElapsedMs >= ANIMATION_CONFIG.shootDurationMs) {
      this.transitionTo('sustained');
    } else if (this.state === 'recoil' && this.stateElapsedMs >= ANIMATION_CONFIG.recoilDurationMs) {
      this.transitionTo('idle');
    } else if (this.state === 'happy' && this.stateElapsedMs >= 260) {
      this.transitionTo('victory');
    } else if (this.state === 'victory' && this.stateElapsedMs >= 420) {
      this.transitionTo('celebration');
    } else if (this.state === 'surprised' && this.stateElapsedMs >= 420) {
      this.transitionTo('disappointed');
    }

    return this.state;
  }

  getPose(): CharacterPoseTransform {
    const useShootingStance =
      this.state === 'aim' ||
      this.state === 'anticipation' ||
      this.state === 'shoot' ||
      this.state === 'sustained' ||
      this.state === 'recoil';

    const expression: CharacterExpression =
      this.state === 'happy' || this.state === 'victory' || this.state === 'celebration'
        ? 'happy'
        : this.state === 'surprised' || this.state === 'disappointed'
          ? 'surprised'
          : useShootingStance
            ? 'shoot'
            : 'idle';

    if (this.reducedMotion) {
      return {
        state: this.state,
        expression,
        useShootingStance,
        offsetX: 0,
        offsetY: 0,
        scaleX: 1,
        scaleY: 1,
        angleDeg: 0,
        torsoLeanDeg: useShootingStance ? -5 : 0,
        hipShiftX: useShootingStance ? 3 : 0,
        kneeBendPx: 0,
        headTiltDeg: 0
      };
    }

    const aimRatio = (this.aimAngleDeg - 45) / 35;
    const aimLean = aimRatio * this.profile.aimLeanDeg;

    switch (this.state) {
      case 'blink':
        return this.pose(expression, false, 0, 0, 1.01, 0.985, 0, 0, 0, 0, 0);
      case 'aim':
        return this.pose(expression, true, 0, 0, 1, 1, 0, -aimLean * 0.25, 0, 2, 0);
      case 'anticipation':
        return this.pose(expression, true, -2, 3, 1.02, 0.97, 0, 1.5, -2, 6, 0);
      case 'shoot':
        return this.pose(expression, true, 2, -1, 0.99, 1.02, 0, -2 - aimLean * 0.25, 2, 2, 0);
      case 'sustained': {
        const pulse = Math.sin(this.stateElapsedMs * 0.018) * 0.8;
        return this.pose(expression, true, 1, pulse * 0.4, 1, 1, 0, -1.5 - aimLean * 0.2 + pulse * 0.4, 2, 2, 0);
      }
      case 'recoil':
        return this.pose(expression, true, -this.profile.shootRecoilPx * 0.4, 1, 1.01, 0.99, 0, 0, 0, 3, 0);
      case 'happy':
        return this.pose(expression, false, 0, -6, 1.02, 1.02, 0, 0, 0, 0, 0);
      case 'victory':
        return this.pose(expression, false, 0, -this.profile.victoryJumpPx, 0.98, 1.04, 2, 0, 0, 0, 0);
      case 'celebration':
        return this.pose(expression, false, 0, -4, 1, 1, 0, 0, 0, 0, 0);
      case 'surprised':
        return this.pose(expression, false, -4, 0, 1.02, 0.98, -5, 0, 0, 0, 0);
      case 'disappointed':
        return this.pose(expression, false, 0, 4, 1.02, 0.96, -2, 0, 0, 0, 0);
      case 'idle':
      default:
        return this.pose(expression, false, 0, 0, 1, 1, 0, 0, 0, 0, 0);
    }
  }

  private pose(
    expression: CharacterExpression,
    useShootingStance: boolean,
    offsetX: number,
    offsetY: number,
    scaleX: number,
    scaleY: number,
    angleDeg: number,
    torsoLeanDeg: number,
    hipShiftX: number,
    kneeBendPx: number,
    headTiltDeg: number
  ): CharacterPoseTransform {
    return {
      state: this.state,
      expression,
      useShootingStance,
      offsetX,
      offsetY,
      scaleX,
      scaleY,
      angleDeg,
      torsoLeanDeg,
      hipShiftX,
      kneeBendPx,
      headTiltDeg
    };
  }
}
