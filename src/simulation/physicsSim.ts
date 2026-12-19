import { GAMEPLAY_CONFIG, type GameplayConfig } from '../config/gameplayConfig';
import type { AttemptResult, CollisionKind, LevelDefinition, StarRating, Vec2 } from '../core/levelTypes';
import { clampFinite } from './aimControls';
import { evaluateStepCollision } from './collision';
import { reflectVelocityOnBounce } from './dynamicObstacles';

export interface ProjectileState {
  readonly x: number;
  readonly y: number;
  readonly vx: number;
  readonly vy: number;
  readonly elapsedSec: number;
  readonly bouncesUsed?: number;
}

export interface TrajectoryPreview {
  readonly points: readonly Vec2[];
  readonly predictedImpact: Vec2;
  readonly willHitTarget: boolean;
}

export interface AccumulatorStepResult {
  readonly stepsToRun: number;
  readonly remainingAccumulatorSec: number;
}

export interface SimulationStepOutcome {
  readonly nextState: ProjectileState;
  readonly point: Vec2;
  readonly collisionKind: CollisionKind;
  readonly bounced: boolean;
}

export function computeLaunchVelocity(
  angleDeg: number,
  pressurePct: number,
  config: GameplayConfig = GAMEPLAY_CONFIG
): Vec2 {
  const safeAngle = clampFinite(angleDeg, config.angleMinDeg, config.angleMaxDeg, config.defaultAngleDeg);
  const safePressure = clampFinite(
    pressurePct,
    config.pressureMinPct,
    config.pressureMaxPct,
    config.defaultPressurePct
  );

  const pressureSpan = Math.max(1, config.pressureMaxPct - config.pressureMinPct);
  const normalizedPressure = (safePressure - config.pressureMinPct) / pressureSpan;
  const speed =
    config.minLaunchSpeedPxPerSec +
    normalizedPressure * (config.maxLaunchSpeedPxPerSec - config.minLaunchSpeedPxPerSec);

  const angleRad = (safeAngle * Math.PI) / 180;
  return { x: Math.cos(angleRad) * speed, y: -Math.sin(angleRad) * speed };
}

export function createProjectileState(
  angleDeg: number,
  pressurePct: number,
  level: LevelDefinition,
  config: GameplayConfig = GAMEPLAY_CONFIG
): ProjectileState {
  const velocity = computeLaunchVelocity(angleDeg, pressurePct, config);
  return {
    x: level.spawnOrigin.x,
    y: level.spawnOrigin.y,
    vx: velocity.x,
    vy: velocity.y,
    elapsedSec: 0,
    bouncesUsed: 0
  };
}

export function stepProjectile(
  state: ProjectileState,
  dtSec: number,
  config: GameplayConfig = GAMEPLAY_CONFIG,
  windAccelX = 0
): ProjectileState {
  const safeWind = Number.isFinite(windAccelX) ? windAccelX : 0;
  const nextVx = state.vx + safeWind * dtSec;
  const nextVy = state.vy + config.gravityPxPerSec2 * dtSec;
  const nextX = state.x + state.vx * dtSec + 0.5 * safeWind * dtSec * dtSec;
  const nextY = state.y + state.vy * dtSec + 0.5 * config.gravityPxPerSec2 * dtSec * dtSec;
  return {
    x: nextX,
    y: nextY,
    vx: nextVx,
    vy: nextVy,
    elapsedSec: state.elapsedSec + dtSec,
    bouncesUsed: state.bouncesUsed ?? 0
  };
}

/**
 * Unified single fixed-step advance + collision/bounce resolution shared by
 * live flight, trajectory preview, and solvability validation.
 */
export function advanceSimulationStep(
  state: ProjectileState,
  level: LevelDefinition,
  config: GameplayConfig = GAMEPLAY_CONFIG
): SimulationStepOutcome {
  const prevElapsed = state.elapsedSec;
  const prev: Vec2 = { x: state.x, y: state.y };
  const stepped = stepProjectile(state, config.fixedStepSec, config, level.windAccelX ?? 0);
  const next: Vec2 = { x: stepped.x, y: stepped.y };
  const col = evaluateStepCollision(
    prev,
    next,
    level,
    config.streamRadiusPx,
    prevElapsed,
    stepped.elapsedSec
  );

  if (col.kind === 'bounce' && col.bounceNormal !== undefined && col.bounceRestitution !== undefined) {
    const used = stepped.bouncesUsed ?? 0;
    if (used < config.maxBouncesPerShot) {
      const reflected = reflectVelocityOnBounce(
        stepped.vx,
        stepped.vy,
        col.bounceNormal,
        col.bounceRestitution,
        config
      );
      const nudgedX = col.bounceNormal === 'left' ? col.point.x - config.bounceSurfaceNudgePx : col.point.x;
      const nudgedY = col.bounceNormal === 'up' ? col.point.y - config.bounceSurfaceNudgePx : col.point.y;
      return {
        nextState: {
          x: nudgedX,
          y: nudgedY,
          vx: reflected.x,
          vy: reflected.y,
          elapsedSec: stepped.elapsedSec,
          bouncesUsed: used + 1
        },
        point: col.point,
        collisionKind: 'none',
        bounced: true
      };
    }
    return { nextState: stepped, point: col.point, collisionKind: 'blocker', bounced: false };
  }

  return {
    nextState: stepped,
    point: col.kind === 'none' ? next : col.point,
    collisionKind: col.kind,
    bounced: false
  };
}

export function advanceFixedAccumulator(
  accumulatorSec: number,
  frameDeltaSec: number,
  config: GameplayConfig = GAMEPLAY_CONFIG
): AccumulatorStepResult {
  const clampedDelta = clampFinite(frameDeltaSec, 0, config.maxFrameDeltaSec, 0);
  const safeAcc = clampFinite(accumulatorSec, 0, config.maxFrameDeltaSec * 2, 0);
  let total = safeAcc + clampedDelta;
  let stepsToRun = 0;

  while (total >= config.fixedStepSec && stepsToRun < config.maxCatchUpSteps) {
    total -= config.fixedStepSec;
    stepsToRun += 1;
  }

  if (stepsToRun === config.maxCatchUpSteps && total > config.fixedStepSec) {
    total = config.fixedStepSec * 0.5;
  }

  return { stepsToRun, remainingAccumulatorSec: total };
}

export function simulateTrajectoryPreview(
  angleDeg: number,
  pressurePct: number,
  level: LevelDefinition,
  config: GameplayConfig = GAMEPLAY_CONFIG
): TrajectoryPreview {
  let sim = createProjectileState(angleDeg, pressurePct, level, config);
  const points: Vec2[] = [{ x: sim.x, y: sim.y }];
  const maxSteps = Math.ceil(config.maxFlightSec / config.fixedStepSec);

  for (let step = 1; step <= maxSteps; step += 1) {
    const out = advanceSimulationStep(sim, level, config);
    sim = out.nextState;

    if (out.collisionKind !== 'none') {
      points.push(out.point);
      return {
        points,
        predictedImpact: out.point,
        willHitTarget: out.collisionKind === 'target'
      };
    }
    if (out.bounced || (step % config.previewStepStride === 0 && points.length < config.previewPointCount)) {
      points.push(out.point);
    }
  }

  const endPoint: Vec2 = { x: sim.x, y: sim.y };
  return { points, predictedImpact: endPoint, willHitTarget: false };
}

export function testShotHitsTarget(
  angleDeg: number,
  pressurePct: number,
  level: LevelDefinition,
  config: GameplayConfig = GAMEPLAY_CONFIG
): boolean {
  let sim = createProjectileState(angleDeg, pressurePct, level, config);
  const maxSteps = Math.ceil(config.maxFlightSec / config.fixedStepSec);

  for (let step = 1; step <= maxSteps; step += 1) {
    const out = advanceSimulationStep(sim, level, config);
    sim = out.nextState;
    if (out.collisionKind !== 'none') {
      return out.collisionKind === 'target';
    }
  }

  return false;
}

export function evaluateAttemptOutcome(
  impactPoint: Vec2,
  level: LevelDefinition,
  elapsedSec: number,
  attemptsUsed: number,
  collisionKind: AttemptResult['collisionKind'],
  config: GameplayConfig = GAMEPLAY_CONFIG
): AttemptResult {
  const hit = collisionKind === 'target';
  const targetCenterX = level.targetOpening.x + level.targetOpening.width / 2;
  const distFromCenter = Math.abs(impactPoint.x - targetCenterX);
  const maxHalfWidth = Math.max(1, level.targetOpening.width / 2 + config.accuracyPaddingPx);
  const accuracyPct = hit
    ? Math.max(
        config.minHitAccuracyPct,
        Math.round((1 - Math.min(1, distFromCenter / maxHalfWidth)) * 100)
      )
    : 0;

  let starsEarned: StarRating = 0;
  if (hit) {
    if (
      attemptsUsed <= level.starRules.threeStarMaxAttempts &&
      distFromCenter <= level.starRules.threeStarCenterTolerancePx
    ) {
      starsEarned = 3;
    } else if (attemptsUsed <= level.starRules.twoStarMaxAttempts) {
      starsEarned = 2;
    } else {
      starsEarned = 1;
    }
  }

  return { hit, collisionKind, impactPoint, elapsedSec, accuracyPct, starsEarned };
}
