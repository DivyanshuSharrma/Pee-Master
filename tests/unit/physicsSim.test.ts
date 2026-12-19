import { describe, expect, it } from 'vitest';
import { GAMEPLAY_CONFIG } from '../../src/config/gameplayConfig';
import { LEVEL_1 } from '../../src/levels/level1';
import { evaluateStepCollision } from '../../src/simulation/collision';
import {
  advanceFixedAccumulator,
  computeLaunchVelocity,
  createProjectileState,
  evaluateAttemptOutcome,
  simulateTrajectoryPreview,
  stepProjectile
} from '../../src/simulation/physicsSim';

describe('physicsSim', () => {
  it('computes deterministic launch velocity and clamps invalid inputs', () => {
    const v1 = computeLaunchVelocity(45, 70);
    const v2 = computeLaunchVelocity(45, 70);
    expect(v1).toEqual(v2);
    expect(v1.x).toBeGreaterThan(0);
    expect(v1.y).toBeLessThan(0);

    const fallback = computeLaunchVelocity(Number.NaN, Number.NaN);
    expect(fallback).toEqual(computeLaunchVelocity(GAMEPLAY_CONFIG.defaultAngleDeg, GAMEPLAY_CONFIG.defaultPressurePct));
  });

  it('bounds fixed-step accumulator catch-up on large frame deltas', () => {
    const res = advanceFixedAccumulator(0, 5.0);
    expect(res.stepsToRun).toBe(GAMEPLAY_CONFIG.maxCatchUpSteps);
    expect(res.remainingAccumulatorSec).toBeLessThanOrEqual(GAMEPLAY_CONFIG.fixedStepSec);

    const nanRes = advanceFixedAccumulator(Number.NaN, Number.NaN);
    expect(nanRes.stepsToRun).toBe(0);
    expect(nanRes.remainingAccumulatorSec).toBe(0);
  });

  it('matches live simulation impact exactly with trajectory preview', () => {
    const testCases: ReadonlyArray<readonly [number, number, boolean]> = [
      [45, 65, true],
      [45, 20, false],
      [25, 95, false]
    ];

    for (const [angleDeg, pressurePct, expectedHit] of testCases) {
      const preview = simulateTrajectoryPreview(angleDeg, pressurePct, LEVEL_1);
      expect(preview.willHitTarget).toBe(expectedHit);

      let sim = createProjectileState(angleDeg, pressurePct, LEVEL_1);
      let impact = { x: sim.x, y: sim.y };
      let hit = false;
      const maxSteps = Math.ceil(GAMEPLAY_CONFIG.maxFlightSec / GAMEPLAY_CONFIG.fixedStepSec);

      for (let i = 1; i <= maxSteps; i += 1) {
        const prev = { x: sim.x, y: sim.y };
        sim = stepProjectile(sim, GAMEPLAY_CONFIG.fixedStepSec);
        const next = { x: sim.x, y: sim.y };
        const col = evaluateStepCollision(prev, next, LEVEL_1, GAMEPLAY_CONFIG.streamRadiusPx);
        if (col.kind !== 'none') {
          impact = col.point;
          hit = col.kind === 'target';
          break;
        }
      }

      expect(hit).toBe(preview.willHitTarget);
      expect(impact.x).toBeCloseTo(preview.predictedImpact.x, 6);
      expect(impact.y).toBeCloseTo(preview.predictedImpact.y, 6);
    }
  });

  it('scores 3, 2, 1, and 0 stars accurately based on attempts and center offset', () => {
    const centerX = LEVEL_1.targetOpening.x + LEVEL_1.targetOpening.width / 2;
    const centerY = LEVEL_1.targetOpening.y + 10;

    const threeStar = evaluateAttemptOutcome({ x: centerX, y: centerY }, LEVEL_1, 1.2, 1, 'target');
    expect(threeStar.starsEarned).toBe(3);
    expect(threeStar.accuracyPct).toBe(100);

    const twoStar = evaluateAttemptOutcome({ x: centerX, y: centerY }, LEVEL_1, 1.2, 2, 'target');
    expect(twoStar.starsEarned).toBe(2);

    const oneStar = evaluateAttemptOutcome({ x: centerX, y: centerY }, LEVEL_1, 1.2, 5, 'target');
    expect(oneStar.starsEarned).toBe(1);

    const miss = evaluateAttemptOutcome({ x: 500, y: 592 }, LEVEL_1, 0.9, 1, 'floor');
    expect(miss.hit).toBe(false);
    expect(miss.starsEarned).toBe(0);
    expect(miss.accuracyPct).toBe(0);
  });

  it('handles min/max/zero pressure and angle boundary values deterministically', () => {
    const minP = simulateTrajectoryPreview(GAMEPLAY_CONFIG.angleMinDeg, 0, LEVEL_1);
    const clampedMinP = simulateTrajectoryPreview(
      GAMEPLAY_CONFIG.angleMinDeg,
      GAMEPLAY_CONFIG.pressureMinPct,
      LEVEL_1
    );
    expect(minP.predictedImpact).toEqual(clampedMinP.predictedImpact);

    const maxAngle = simulateTrajectoryPreview(
      GAMEPLAY_CONFIG.angleMaxDeg,
      GAMEPLAY_CONFIG.pressureMaxPct,
      LEVEL_1
    );
    expect(Number.isFinite(maxAngle.predictedImpact.x)).toBe(true);
    expect(Number.isFinite(maxAngle.predictedImpact.y)).toBe(true);
  });
});
