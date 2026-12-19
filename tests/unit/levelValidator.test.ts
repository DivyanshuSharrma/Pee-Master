import { describe, expect, it } from 'vitest';
import { LEVEL_1 } from '../../src/levels/level1';
import { validateLevelGeometry, validateLevelSolvability } from '../../src/levels/levelValidator';

describe('levelValidator', () => {
  it('validates LEVEL_1 geometry and physics solvability', () => {
    expect(validateLevelGeometry(LEVEL_1)).toEqual({ valid: true });
    const solvability = validateLevelSolvability(LEVEL_1);
    expect(solvability.valid).toBe(true);
    expect(solvability.solutionCount).toBeGreaterThanOrEqual(2);
    expect(solvability.sampleSolution).not.toBeNull();
  });

  it('rejects invalid world bounds, spawn violations, and overlapping obstacles', () => {
    expect(validateLevelGeometry({ ...LEVEL_1, worldWidth: 0 }).valid).toBe(false);
    expect(validateLevelGeometry({ ...LEVEL_1, spawnOrigin: { x: -5, y: 400 } }).valid).toBe(false);
    expect(
      validateLevelGeometry({
        ...LEVEL_1,
        blockers: [...LEVEL_1.blockers, { x: 500, y: 400, width: 0, height: 40 }]
      }).valid
    ).toBe(false);
    expect(
      validateLevelGeometry({
        ...LEVEL_1,
        blockers: [...LEVEL_1.blockers, { x: 1250, y: 400, width: 80, height: 40 }]
      }).valid
    ).toBe(false);
    expect(
      validateLevelGeometry({
        ...LEVEL_1,
        targetOpening: { x: 200, y: 458, width: 100, height: 34 }
      }).valid
    ).toBe(false);
    expect(
      validateLevelGeometry({
        ...LEVEL_1,
        blockers: [...LEVEL_1.blockers, { x: 310, y: 430, width: 40, height: 40 }]
      }).valid
    ).toBe(false);
    expect(
      validateLevelGeometry({
        ...LEVEL_1,
        blockers: [
          ...LEVEL_1.blockers,
          { x: 600, y: 400, width: 40, height: 100 },
          { x: 610, y: 410, width: 40, height: 100 }
        ]
      }).valid
    ).toBe(false);
  });

  it('rejects unsolvable obstacle walls via Phase 1 physics', () => {
    const blockedLevel = {
      ...LEVEL_1,
      blockers: [
        ...LEVEL_1.blockers,
        // Full-height wall directly in front of and covering the toilet opening
        { x: 900, y: 0, width: 180, height: 550 }
      ]
    };
    const result = validateLevelSolvability(blockedLevel);
    expect(result.valid).toBe(false);
    expect(result.solutionCount).toBe(0);
  });
});
