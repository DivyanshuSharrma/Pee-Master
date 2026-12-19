import { describe, expect, it } from 'vitest';
import {
  buildDifficultyProfile,
  getDifficultyBand,
  scoreLevelDifficulty
} from '../../src/levels/difficultyModel';
import { LEVEL_1 } from '../../src/levels/level1';

describe('difficultyModel', () => {
  it('assigns progressive difficulty bands and periodic relief levels', () => {
    expect(getDifficultyBand(1)).toBe('intro');
    expect(getDifficultyBand(4)).toBe('casual');
    expect(getDifficultyBand(8)).toBe('intermediate');
    expect(getDifficultyBand(14)).toBe('advanced');
    expect(getDifficultyBand(25)).toBe('master');

    const level4 = buildDifficultyProfile(4);
    const relief5 = buildDifficultyProfile(5);
    const level9 = buildDifficultyProfile(9);
    const relief10 = buildDifficultyProfile(10);

    expect(level4.isReliefLevel).toBe(false);
    expect(relief5.isReliefLevel).toBe(true);
    expect(relief5.maxWindAbs).toBe(0);
    expect(relief10.isReliefLevel).toBe(true);
    expect(relief10.obstacleCount).toBeLessThanOrEqual(level9.obstacleCount);
    expect(relief10.targetWidth).toBeGreaterThan(level9.targetWidth);
  });

  it('scores level difficulty within bounded 1..100 range', () => {
    const score1 = scoreLevelDifficulty(LEVEL_1);
    expect(score1).toBeGreaterThanOrEqual(1);
    expect(score1).toBeLessThanOrEqual(100);

    const harderScore = scoreLevelDifficulty({
      ...LEVEL_1,
      targetOpening: { x: 1050, y: 330, width: 76, height: 34 },
      windAccelX: -120,
      blockers: [...LEVEL_1.blockers, { x: 600, y: 400, width: 40, height: 150 }]
    });
    expect(harderScore).toBeGreaterThan(score1);
  });
});
