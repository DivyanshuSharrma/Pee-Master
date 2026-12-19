/**
 * Centralized, integer-only coin economy configuration and caps.
 */
export interface EconomyConfig {
  readonly baseCompletionCoins: number;
  readonly maxAccuracyBonusCoins: number;
  readonly starBonusPerStar: number;
  readonly maxStarBonusCoins: number;
  readonly firstTryAttemptBonusCoins: number;
  readonly fastAttemptMaxTries: number;
  readonly fastAttemptBonusCoins: number;
  readonly maxTotalLevelRewardCoins: number;
  readonly levelJumpCoinCostPerStep: number;
  readonly maxLevelJumpCoinCost: number;
}

export const ECONOMY_CONFIG: EconomyConfig = {
  baseCompletionCoins: 2,
  maxAccuracyBonusCoins: 2,
  starBonusPerStar: 1,
  maxStarBonusCoins: 3,
  firstTryAttemptBonusCoins: 2,
  fastAttemptMaxTries: 3,
  fastAttemptBonusCoins: 1,
  maxTotalLevelRewardCoins: 8,
  levelJumpCoinCostPerStep: 3,
  maxLevelJumpCoinCost: 30
} as const;
