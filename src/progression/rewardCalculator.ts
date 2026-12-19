import { ECONOMY_CONFIG, type EconomyConfig } from '../config/economyConfig';
import type { StarRating } from '../core/levelTypes';

export interface RewardCalculationInput {
  readonly levelId: number;
  readonly hit: boolean;
  readonly accuracyPct: number;
  readonly starsEarned: StarRating;
  readonly attemptsUsed: number;
  readonly alreadyClaimed: boolean;
}

export interface RewardBreakdown {
  readonly levelId: number;
  readonly baseCoins: number;
  readonly accuracyBonus: number;
  readonly starBonus: number;
  readonly attemptBonus: number;
  readonly totalCoins: number;
  readonly alreadyClaimed: boolean;
}

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.min(max, Math.max(min, Math.floor(value)));
}

export function buildLevelRewardId(levelId: number): string {
  const safeId = clampInt(levelId, 1, Number.MAX_SAFE_INTEGER);
  return `level-clear:${String(safeId)}`;
}

/**
 * Pure, deterministic integer-only level reward calculator with individual and total caps.
 * Never awards coins for failed attempts or already-claimed level completions.
 */
export function calculateLevelReward(
  input: RewardCalculationInput,
  config: EconomyConfig = ECONOMY_CONFIG
): RewardBreakdown {
  const safeLevelId = clampInt(input.levelId, 1, Number.MAX_SAFE_INTEGER);

  if (!input.hit || input.alreadyClaimed) {
    return {
      levelId: safeLevelId,
      baseCoins: 0,
      accuracyBonus: 0,
      starBonus: 0,
      attemptBonus: 0,
      totalCoins: 0,
      alreadyClaimed: input.alreadyClaimed
    };
  }

  const safeAccuracy = clampInt(input.accuracyPct, 0, 100);
  const safeStars = clampInt(input.starsEarned, 0, 3);
  const safeAttempts = clampInt(input.attemptsUsed, 1, 999);

  const baseCoins = Math.max(0, Math.floor(config.baseCompletionCoins));
  const accuracyBonus = Math.min(
    config.maxAccuracyBonusCoins,
    Math.floor((safeAccuracy * config.maxAccuracyBonusCoins) / 100)
  );
  const starBonus = Math.min(config.maxStarBonusCoins, safeStars * config.starBonusPerStar);

  let attemptBonus = 0;
  if (safeAttempts === 1) {
    attemptBonus = config.firstTryAttemptBonusCoins;
  } else if (safeAttempts <= config.fastAttemptMaxTries) {
    attemptBonus = config.fastAttemptBonusCoins;
  }

  const rawTotal = baseCoins + accuracyBonus + starBonus + attemptBonus;
  const totalCoins = Math.min(config.maxTotalLevelRewardCoins, Math.max(0, rawTotal));

  return {
    levelId: safeLevelId,
    baseCoins,
    accuracyBonus,
    starBonus,
    attemptBonus,
    totalCoins,
    alreadyClaimed: false
  };
}

/**
 * Pure, deterministic integer coin cost to jump ahead and unlock a locked level.
 */
export function calculateLevelJumpCost(
  targetLevelId: number,
  highestUnlockedLevel: number,
  config: EconomyConfig = ECONOMY_CONFIG
): number {
  const safeTarget = clampInt(targetLevelId, 1, Number.MAX_SAFE_INTEGER);
  const safeHighest = clampInt(highestUnlockedLevel, 1, Number.MAX_SAFE_INTEGER);
  if (safeTarget <= safeHighest) {
    return 0;
  }
  const stepsAhead = safeTarget - safeHighest;
  return Math.min(config.maxLevelJumpCoinCost, Math.max(0, stepsAhead * config.levelJumpCoinCostPerStep));
}
