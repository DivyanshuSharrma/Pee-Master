import type { LevelDefinition } from '../core/levelTypes';
import { LEVEL_GEN_CONFIG, type LevelGenConfig } from './levelConfig';

export type DifficultyBand = 'intro' | 'casual' | 'intermediate' | 'advanced' | 'master';

export interface DifficultyProfile {
  readonly levelIndex: number;
  readonly band: DifficultyBand;
  readonly isReliefLevel: boolean;
  readonly targetWidth: number;
  readonly minDistanceX: number;
  readonly maxDistanceX: number;
  readonly maxVerticalOffsetPx: number;
  readonly obstacleCount: number;
  readonly maxWindAbs: number;
  readonly minExpectedScore: number;
  readonly maxExpectedScore: number;
}

export function getDifficultyBand(levelIndex: number): DifficultyBand {
  if (levelIndex <= 2) {
    return 'intro';
  }
  if (levelIndex <= 5) {
    return 'casual';
  }
  if (levelIndex <= 10) {
    return 'intermediate';
  }
  if (levelIndex <= 18) {
    return 'advanced';
  }
  return 'master';
}

/**
 * Computes multi-dimensional difficulty parameters for a level index,
 * including periodic relief levels that ease obstacle/wind pressure.
 */
export function buildDifficultyProfile(
  levelIndex: number,
  config: LevelGenConfig = LEVEL_GEN_CONFIG
): DifficultyProfile {
  const safeLevel = Math.max(1, Math.floor(levelIndex));
  const isReliefLevel = safeLevel > 1 && safeLevel % config.reliefInterval === 0;
  const rawProgress = Math.min(1, (safeLevel - 1) / 20);
  const effectiveProgress = isReliefLevel ? Math.max(0.1, rawProgress * 0.55) : rawProgress;

  const targetWidth = Math.round(
    config.maxTargetWidth - effectiveProgress * (config.maxTargetWidth - config.minTargetWidth)
  );

  const minDistanceX = Math.round(config.minTargetX + effectiveProgress * 120);
  const maxDistanceX = Math.round(
    config.minTargetX + 200 + effectiveProgress * (config.maxTargetX - (config.minTargetX + 200))
  );
  const maxVerticalOffsetPx = Math.round(25 + effectiveProgress * 135);

  let obstacleCount = 0;
  if (safeLevel >= 3) {
    obstacleCount = isReliefLevel ? 1 : Math.min(config.maxObstacles, 1 + Math.floor((safeLevel - 3) / 4));
  }

  let maxWindAbs = 0;
  if (safeLevel >= config.windUnlockLevel && !isReliefLevel) {
    const windProgress = Math.min(1, (safeLevel - config.windUnlockLevel + 1) / 14);
    maxWindAbs = Math.round(35 + windProgress * (config.maxWindAccelPxPerSec2 - 35));
  }

  const minExpectedScore = isReliefLevel ? 1 : Math.max(1, Math.round(effectiveProgress * 45));
  const maxExpectedScore = isReliefLevel ? 55 : Math.min(100, Math.round(38 + effectiveProgress * 62));

  return {
    levelIndex: safeLevel,
    band: getDifficultyBand(safeLevel),
    isReliefLevel,
    targetWidth,
    minDistanceX,
    maxDistanceX,
    maxVerticalOffsetPx,
    obstacleCount,
    maxWindAbs,
    minExpectedScore,
    maxExpectedScore
  };
}

/**
 * Computes a deterministic 0..100 difficulty score across distance, target size,
 * vertical offset, obstacle count, and wind magnitude.
 */
export function scoreLevelDifficulty(
  level: LevelDefinition,
  config: LevelGenConfig = LEVEL_GEN_CONFIG
): number {
  const distanceSpan = Math.max(1, config.maxTargetX - config.minTargetX);
  const distNorm = Math.min(1, Math.max(0, (level.targetOpening.x - config.minTargetX) / distanceSpan));

  const sizeSpan = Math.max(1, config.maxTargetWidth - config.minTargetWidth);
  const sizeNorm = Math.min(1, Math.max(0, (config.maxTargetWidth - level.targetOpening.width) / sizeSpan));

  const vertNorm = Math.min(1, Math.max(0, (460 - level.targetOpening.y) / 140));
  const extraObstacles = Math.max(0, level.blockers.length - 2);
  const obsNorm = Math.min(1, extraObstacles / Math.max(1, config.maxObstacles));
  const windNorm = Math.min(
    1,
    Math.abs(level.windAccelX ?? 0) / Math.max(1, config.maxWindAccelPxPerSec2)
  );

  const weighted = distNorm * 25 + sizeNorm * 25 + vertNorm * 15 + obsNorm * 20 + windNorm * 15;
  return Math.round(Math.min(100, Math.max(1, weighted)));
}
