import { GAMEPLAY_CONFIG } from '../config/gameplayConfig';
import type { CollisionKind, LevelDefinition, Vec2 } from '../core/levelTypes';
import {
  advanceFixedAccumulator,
  advanceSimulationStep,
  type ProjectileState
} from '../simulation/physicsSim';

export interface FlightStepOutput {
  readonly nextProjectile: ProjectileState;
  readonly nextAccumulatorSec: number;
  readonly appendedPoints: readonly Vec2[];
  readonly bouncedThisFrame: boolean;
  readonly finished: {
    readonly point: Vec2;
    readonly kind: Exclude<CollisionKind, 'none' | 'bounce'>;
    readonly elapsedSec: number;
  } | null;
}

export function stepActiveFlight(
  projectile: ProjectileState,
  accumulatorSec: number,
  frameDeltaSec: number,
  level: LevelDefinition
): FlightStepOutput {
  const stepPlan = advanceFixedAccumulator(accumulatorSec, frameDeltaSec, GAMEPLAY_CONFIG);
  let current = projectile;
  const appendedPoints: Vec2[] = [];
  let bouncedThisFrame = false;

  for (let i = 0; i < stepPlan.stepsToRun; i += 1) {
    const out = advanceSimulationStep(current, level, GAMEPLAY_CONFIG);
    current = out.nextState;
    appendedPoints.push(out.point);
    if (out.bounced) {
      bouncedThisFrame = true;
    }

    if (out.collisionKind !== 'none' && out.collisionKind !== 'bounce') {
      return {
        nextProjectile: current,
        nextAccumulatorSec: stepPlan.remainingAccumulatorSec,
        appendedPoints,
        bouncedThisFrame,
        finished: { point: out.point, kind: out.collisionKind, elapsedSec: current.elapsedSec }
      };
    }
    if (current.elapsedSec >= GAMEPLAY_CONFIG.maxFlightSec) {
      return {
        nextProjectile: current,
        nextAccumulatorSec: stepPlan.remainingAccumulatorSec,
        appendedPoints,
        bouncedThisFrame,
        finished: { point: out.point, kind: 'bounds', elapsedSec: current.elapsedSec }
      };
    }
  }

  return {
    nextProjectile: current,
    nextAccumulatorSec: stepPlan.remainingAccumulatorSec,
    appendedPoints,
    bouncedThisFrame,
    finished: null
  };
}
