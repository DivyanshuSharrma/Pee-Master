import { describe, expect, it } from 'vitest';
import { GAMEPLAY_CONFIG } from '../../src/config/gameplayConfig';
import { LEVEL_1 } from '../../src/levels/level1';
import { validateLevelGeometry, validateLevelSolvability } from '../../src/levels/levelValidator';
import {
  evaluateMovingObstacleRect,
  evaluateSweptMovingObstacleRect,
  reflectVelocityOnBounce
} from '../../src/simulation/dynamicObstacles';
import { simulateTrajectoryPreview, testShotHitsTarget } from '../../src/simulation/physicsSim';

describe('dynamicObstacles & bounce physics', () => {
  it('evaluates deterministic moving obstacle positions and swept bounds', () => {
    const spec = {
      id: 'm1',
      baseRect: { x: 600, y: 300, width: 32, height: 60 },
      axis: 'vertical' as const,
      amplitudePx: 40,
      speedRadPerSec: 2,
      phaseRad: 0
    };

    const at0 = evaluateMovingObstacleRect(spec, 0);
    const atT = evaluateMovingObstacleRect(spec, 0.5);
    expect(at0.y).toBe(300);
    expect(atT.y).toBeCloseTo(300 + Math.sin(1) * 40, 5);
    expect(evaluateMovingObstacleRect(spec, Number.NaN)).toEqual(at0);

    const swept = evaluateSweptMovingObstacleRect(spec, 0, 0.5);
    expect(swept.y).toBeLessThanOrEqual(at0.y);
    expect(swept.y + swept.height).toBeGreaterThanOrEqual(atT.y + atT.height);
  });

  it('reflects velocity on bounce surfaces with bounded restitution and speed cap', () => {
    const up = reflectVelocityOnBounce(400, 500, 'up', 0.7);
    expect(up.x).toBe(400);
    expect(up.y).toBeCloseTo(-350, 5);

    const left = reflectVelocityOnBounce(500, 100, 'left', 0.5);
    expect(left.x).toBeCloseTo(-250, 5);

    // Extreme restitution and speed are clamped safely
    const capped = reflectVelocityOnBounce(2000, 2000, 'up', 5.0);
    expect(Math.hypot(capped.x, capped.y)).toBeCloseTo(GAMEPLAY_CONFIG.maxBounceSpeedPxPerSec, 3);
  });

  it('validates bounce surfaces and moving obstacles with preview/live parity', () => {
    const bounceLevel = {
      ...LEVEL_1,
      bounceSurfaces: [
        {
          id: 'b1',
          rect: { x: 540, y: 582, width: 120, height: 18 },
          restitution: 0.75,
          normal: 'up' as const
        }
      ],
      movingObstacles: [
        {
          id: 'm1',
          baseRect: { x: 640, y: 260, width: 32, height: 60 },
          axis: 'horizontal' as const,
          amplitudePx: 30,
          speedRadPerSec: 2,
          phaseRad: 0
        }
      ]
    };

    expect(validateLevelGeometry(bounceLevel).valid).toBe(true);
    expect(validateLevelSolvability(bounceLevel).valid).toBe(true);

    // Preview and testShotHitsTarget agree on bounce shot
    const preview = simulateTrajectoryPreview(20, 56, bounceLevel);
    const hits = testShotHitsTarget(20, 56, bounceLevel);
    expect(preview.willHitTarget).toBe(hits);
    expect(preview.points.length).toBeGreaterThan(2);
  });
});
