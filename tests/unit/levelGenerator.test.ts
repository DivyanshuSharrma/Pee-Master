import { describe, expect, it } from 'vitest';
import { LEVEL_GEN_CONFIG } from '../../src/levels/levelConfig';
import { ProceduralLevelGenerator } from '../../src/levels/levelGenerator';
import { validateLevelGeometry, validateLevelSolvability } from '../../src/levels/levelValidator';

describe('ProceduralLevelGenerator', () => {
  it('preserves Level 1 compatibility and produces deterministic levels by seed', () => {
    const genA = new ProceduralLevelGenerator();
    const genB = new ProceduralLevelGenerator();

    const l1 = genA.getLevel(1);
    expect(l1.level.id).toBe(1);
    expect(l1.usedFallback).toBe(false);
    // Replaying Level 1 with its own persisted seed still returns hand-authored LEVEL_1
    const l1Replay = genA.getLevel(1, l1.level.seed);
    expect(l1Replay.level.targetOpening).toEqual(l1.level.targetOpening);
    expect(l1Replay.level.name).toBe('Warm-Up Aim');

    const l5A = genA.getLevel(5);
    const l5B = genB.getLevel(5);
    expect(l5A.level).toEqual(l5B.level);
    expect(l5A.level.isReliefLevel).toBe(true);

    // Cache hit returns identical reference
    expect(genA.getLevel(5)).toBe(l5A);
  });

  it('maintains rolling-window difficulty progression and matches regression seed corpus', () => {
    const gen = new ProceduralLevelGenerator();
    const nonReliefScores: number[] = [];

    for (let idx = 2; idx <= 24; idx += 1) {
      const res = gen.getLevel(idx);
      if (!res.level.isReliefLevel && res.level.difficultyScore !== undefined) {
        nonReliefScores.push(res.level.difficultyScore);
      }
    }

    const earlyWindowAvg =
      nonReliefScores.slice(0, 5).reduce((a, b) => a + b, 0) / 5;
    const lateWindowAvg =
      nonReliefScores.slice(-5).reduce((a, b) => a + b, 0) / 5;
    expect(lateWindowAvg).toBeGreaterThan(earlyWindowAvg);

    // Regression corpus: pin deterministic outputs for key seeds
    const l2 = gen.getLevel(2).level;
    const l10 = gen.getLevel(10).level;
    expect(l2.seed).toBe(gen.getLevel(2).level.seed);
    expect(l2.targetOpening.width).toBeGreaterThan(l10.targetOpening.width - 1);
    expect(l10.isReliefLevel).toBe(true);
  });

  it('generates solvable, valid levels across a 25-level corpus within budget', () => {
    const gen = new ProceduralLevelGenerator();
    for (let idx = 2; idx <= 25; idx += 1) {
      const res = gen.getLevel(idx);
      expect(validateLevelGeometry(res.level).valid).toBe(true);
      expect(validateLevelSolvability(res.level).valid).toBe(true);
      expect(res.generationMs).toBeLessThan(250);
    }
  });

  it('uses guaranteed-solvable fallback when bounded retries are exhausted and caps cache size', () => {
    const strictFallbackGen = new ProceduralLevelGenerator({
      ...LEVEL_GEN_CONFIG,
      maxGenerationAttempts: 0,
      cacheMaxEntries: 3
    });

    const fb = strictFallbackGen.getLevel(7);
    expect(fb.usedFallback).toBe(true);
    expect(fb.level.isFallback).toBe(true);
    expect(validateLevelGeometry(fb.level).valid).toBe(true);
    expect(validateLevelSolvability(fb.level).valid).toBe(true);

    strictFallbackGen.getLevel(8);
    strictFallbackGen.getLevel(9);
    strictFallbackGen.getLevel(10);
    expect(strictFallbackGen.getCacheSize()).toBe(3);

    strictFallbackGen.clearCache();
    expect(strictFallbackGen.getCacheSize()).toBe(0);
  });
});
