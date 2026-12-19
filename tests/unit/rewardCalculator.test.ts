import { describe, expect, it } from 'vitest';
import { ECONOMY_CONFIG } from '../../src/config/economyConfig';
import { buildLevelRewardId, calculateLevelReward } from '../../src/progression/rewardCalculator';

describe('rewardCalculator', () => {
  it('calculates deterministic integer coin breakdown within individual and total caps', () => {
    const perfect = calculateLevelReward({
      levelId: 1,
      hit: true,
      accuracyPct: 100,
      starsEarned: 3,
      attemptsUsed: 1,
      alreadyClaimed: false
    });
    // 25 base + 20 acc + 30 stars + 15 first-try = 90 -> capped at 80
    expect(perfect.baseCoins).toBe(25);
    expect(perfect.accuracyBonus).toBe(20);
    expect(perfect.starBonus).toBe(30);
    expect(perfect.attemptBonus).toBe(15);
    expect(perfect.totalCoins).toBe(ECONOMY_CONFIG.maxTotalLevelRewardCoins);
    expect(Number.isInteger(perfect.totalCoins)).toBe(true);

    const fastMultiTry = calculateLevelReward({
      levelId: 2,
      hit: true,
      accuracyPct: 50,
      starsEarned: 2,
      attemptsUsed: 3,
      alreadyClaimed: false
    });
    // 25 base + 10 acc + 20 stars + 5 fast = 60
    expect(fastMultiTry.totalCoins).toBe(60);
  });

  it('returns zero coins for misses, already-claimed completions, and clamps bad inputs', () => {
    const miss = calculateLevelReward({
      levelId: 1,
      hit: false,
      accuracyPct: 100,
      starsEarned: 3,
      attemptsUsed: 1,
      alreadyClaimed: false
    });
    expect(miss.totalCoins).toBe(0);

    const replay = calculateLevelReward({
      levelId: 1,
      hit: true,
      accuracyPct: 100,
      starsEarned: 3,
      attemptsUsed: 1,
      alreadyClaimed: true
    });
    expect(replay.totalCoins).toBe(0);
    expect(replay.alreadyClaimed).toBe(true);

    const badInputs = calculateLevelReward({
      levelId: Number.NaN,
      hit: true,
      accuracyPct: -50,
      starsEarned: 0,
      attemptsUsed: 10,
      alreadyClaimed: false
    });
    expect(badInputs.levelId).toBe(1);
    expect(badInputs.accuracyBonus).toBe(0);
    expect(badInputs.attemptBonus).toBe(0);
    expect(badInputs.totalCoins).toBe(ECONOMY_CONFIG.baseCompletionCoins);
    expect(buildLevelRewardId(3)).toBe('level-clear:3');
  });
});
