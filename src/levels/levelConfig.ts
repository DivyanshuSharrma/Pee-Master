/**
 * Centralized, validated configuration for deterministic procedural level generation.
 */
export interface LevelGenConfig {
  readonly generatorVersion: number;
  readonly baseSeedSalt: number;
  readonly maxGenerationAttempts: number;
  readonly reliefInterval: number;
  readonly minTargetX: number;
  readonly maxTargetX: number;
  readonly minTargetY: number;
  readonly maxTargetY: number;
  readonly minTargetWidth: number;
  readonly maxTargetWidth: number;
  readonly targetHeight: number;
  readonly minObstacleX: number;
  readonly maxObstacleX: number;
  readonly minObstacleY: number;
  readonly maxObstacleY: number;
  readonly maxObstacles: number;
  readonly windUnlockLevel: number;
  readonly maxWindAccelPxPerSec2: number;
  readonly solverAngleStepDeg: number;
  readonly solverPressureStepPct: number;
  readonly minValidSolutions: number;
  readonly cacheMaxEntries: number;
  readonly toiletBaseWidthPadding: number;
  readonly toiletTankWidth: number;
  readonly toiletTankHeight: number;
  readonly movingObstacleUnlockLevel: number;
  readonly bounceSurfaceUnlockLevel: number;
  readonly movingObstacleMaxAmplitudePx: number;
  readonly defaultBounceRestitution: number;
  readonly bouncePadWidth: number;
  readonly bouncePadHeight: number;
  readonly bounceSurfaceChance: number;
}

export const LEVEL_GEN_CONFIG: LevelGenConfig = {
  generatorVersion: 1,
  baseSeedSalt: 0x5045454d,
  maxGenerationAttempts: 24,
  reliefInterval: 5,
  minTargetX: 650,
  maxTargetX: 1060,
  minTargetY: 320,
  maxTargetY: 490,
  minTargetWidth: 76,
  maxTargetWidth: 122,
  targetHeight: 34,
  minObstacleX: 460,
  maxObstacleX: 830,
  minObstacleY: 220,
  maxObstacleY: 500,
  maxObstacles: 3,
  windUnlockLevel: 4,
  maxWindAccelPxPerSec2: 140,
  solverAngleStepDeg: 2,
  solverPressureStepPct: 2,
  minValidSolutions: 2,
  cacheMaxEntries: 32,
  toiletBaseWidthPadding: 12,
  toiletTankWidth: 56,
  toiletTankHeight: 144,
  movingObstacleUnlockLevel: 3,
  bounceSurfaceUnlockLevel: 4,
  movingObstacleMaxAmplitudePx: 52,
  defaultBounceRestitution: 0.72,
  bouncePadWidth: 112,
  bouncePadHeight: 18,
  bounceSurfaceChance: 0.55
} as const;
