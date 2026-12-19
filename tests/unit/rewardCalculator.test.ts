import { describe, expect, it } from 'vitest';
import { ECONOMY_CONFIG } from '../../src/config/economyConfig';
import { buildLevelRewardId, calculateLevelJumpCost, calculateLevelReward } from '../../src/progression/rewardCalculator';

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
    // 2 base + 2 acc + 3 stars + 2 first-try = 9 -> capped at 8
    expect(perfect.baseCoins).toBe(2);
    expect(perfect.accuracyBonus).toBe(2);
    expect(perfect.starBonus).toBe(3);
    expect(perfect.attemptBonus).toBe(2);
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
    // 2 base + 1 acc + 2 stars + 1 fast = 6
    expect(fastMultiTry.totalCoins).toBe(6);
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

  it('calculates proportional capped coin cost for jumping to locked levels', () => {
    expect(calculateLevelJumpCost(1, 1)).toBe(0);
    expect(calculateLevelJumpCost(2, 5)).toBe(0);
    expect(calculateLevelJumpCost(2, 1)).toBe(ECONOMY_CONFIG.levelJumpCoinCostPerStep);
    expect(calculateLevelJumpCost(4, 1)).toBe(3 * ECONOMY_CONFIG.levelJumpCoinCostPerStep);
    expect(calculateLevelJumpCost(99, 1)).toBe(ECONOMY_CONFIG.maxLevelJumpCoinCost);
  });
});
