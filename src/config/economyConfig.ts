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
}

export const ECONOMY_CONFIG: EconomyConfig = {
  baseCompletionCoins: 25,
  maxAccuracyBonusCoins: 20,
  starBonusPerStar: 10,
  maxStarBonusCoins: 30,
  firstTryAttemptBonusCoins: 15,
  fastAttemptMaxTries: 3,
  fastAttemptBonusCoins: 5,
  maxTotalLevelRewardCoins: 80
} as const;
