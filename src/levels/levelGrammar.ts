import { APP_CONFIG } from '../config/appConfig';
import { GAMEPLAY_CONFIG } from '../config/gameplayConfig';
import type {
  BounceSurfaceSpec,
  LevelDefinition,
  MovingObstacleSpec,
  RectBounds
} from '../core/levelTypes';
import { LEVEL_1 } from './level1';
import type { DifficultyProfile } from './difficultyModel';
import { LEVEL_GEN_CONFIG, type LevelGenConfig } from './levelConfig';
import type { SeededRng } from './seededRng';

function buildToiletBlockers(
  targetOpening: RectBounds,
  floorY: number,
  config: LevelGenConfig
): readonly RectBounds[] {
  const baseX = targetOpening.x - config.toiletBaseWidthPadding;
  const baseY = targetOpening.y + targetOpening.height;
  const baseWidth = targetOpening.width + config.toiletBaseWidthPadding * 2;
  const baseHeight = Math.max(40, floorY - baseY);

  const tankX = targetOpening.x + targetOpening.width + 2;
  const tankY = Math.max(120, targetOpening.y - 113);

  return [
    { x: baseX, y: baseY, width: baseWidth, height: baseHeight },
    {
      x: tankX,
      y: tankY,
      width: config.toiletTankWidth,
      height: Math.min(config.toiletTankHeight, Math.max(40, floorY - tankY))
    }
  ];
}

/**
 * Generates a candidate LevelDefinition from grammar rules, difficulty profile, and deterministic RNG.
 */
export function generateCandidateLevel(
  levelIndex: number,
  seed: number,
  profile: DifficultyProfile,
  rng: SeededRng,
  config: LevelGenConfig = LEVEL_GEN_CONFIG
): LevelDefinition {
  const targetX = rng.nextInt(profile.minDistanceX, profile.maxDistanceX);
  const baseTargetY = 458;
  const minY = Math.max(config.minTargetY, baseTargetY - profile.maxVerticalOffsetPx);
  const maxY = Math.min(config.maxTargetY, baseTargetY + 24);
  const targetY = rng.nextInt(minY, maxY);

  const targetOpening: RectBounds = {
    x: targetX,
    y: targetY,
    width: profile.targetWidth,
    height: config.targetHeight
  };

  const blockers: RectBounds[] = [...buildToiletBlockers(targetOpening, GAMEPLAY_CONFIG.floorY, config)];

  const obsMinX = Math.max(config.minObstacleX, LEVEL_1.spawnOrigin.x + 135);
  const obsMaxX = Math.min(config.maxObstacleX, targetX - 95);

  if (obsMaxX > obsMinX + 40) {
    for (let i = 0; i < profile.obstacleCount; i += 1) {
      const obsW = rng.nextInt(26, 44);
      const obsH = rng.nextInt(60, 145);
      const obsX = rng.nextInt(obsMinX, obsMaxX - obsW);
      const isFloorStanding = rng.nextFloat() < 0.55;
      const obsY = isFloorStanding
        ? GAMEPLAY_CONFIG.floorY - obsH
        : rng.nextInt(config.minObstacleY, Math.min(config.maxObstacleY - obsH, 380));
      blockers.push({ x: obsX, y: obsY, width: obsW, height: obsH });
    }
  }

  let windAccelX = 0;
  if (profile.maxWindAbs > 0) {
    const dir = rng.nextFloat() < 0.5 ? -1 : 1;
    windAccelX = dir * rng.nextInt(Math.round(profile.maxWindAbs * 0.4), profile.maxWindAbs);
  }

  const movingObstacles: MovingObstacleSpec[] = [];
  if (
    levelIndex >= config.movingObstacleUnlockLevel &&
    !profile.isReliefLevel &&
    obsMaxX > obsMinX + 80
  ) {
    const axis: 'horizontal' | 'vertical' = rng.nextFloat() < 0.6 ? 'vertical' : 'horizontal';
    const amp = rng.nextInt(24, config.movingObstacleMaxAmplitudePx);
    const mw = rng.nextInt(28, 42);
    const mh = rng.nextInt(52, 86);
    const mx = rng.nextInt(obsMinX + amp, Math.max(obsMinX + amp, obsMaxX - mw - amp));
    const my = rng.nextInt(240 + amp, Math.max(240 + amp, 430 - mh - amp));
    movingObstacles.push({
      id: `dyn-${String(levelIndex)}-1`,
      baseRect: { x: mx, y: my, width: mw, height: mh },
      axis,
      amplitudePx: amp,
      speedRadPerSec: Number((1.6 + rng.nextFloat() * 1.2).toFixed(2)),
      phaseRad: Number((rng.nextFloat() * Math.PI * 2).toFixed(2))
    });
  }

  const bounceSurfaces: BounceSurfaceSpec[] = [];
  if (
    levelIndex >= config.bounceSurfaceUnlockLevel &&
    !profile.isReliefLevel &&
    rng.nextFloat() < config.bounceSurfaceChance &&
    targetX > LEVEL_1.spawnOrigin.x + 280
  ) {
    const padW = config.bouncePadWidth;
    const padH = config.bouncePadHeight;
    const padX = rng.nextInt(LEVEL_1.spawnOrigin.x + 120, Math.min(targetX - padW - 40, 740));
    bounceSurfaces.push({
      id: `bounce-${String(levelIndex)}-1`,
      rect: { x: padX, y: GAMEPLAY_CONFIG.floorY - padH, width: padW, height: padH },
      restitution: config.defaultBounceRestitution,
      normal: 'up'
    });
  }

  return {
    id: levelIndex,
    name: profile.isReliefLevel ? `Relief #${String(levelIndex)}` : `Stage ${String(levelIndex)}`,
    worldWidth: APP_CONFIG.referenceWidth,
    worldHeight: APP_CONFIG.referenceHeight,
    spawnOrigin: { ...LEVEL_1.spawnOrigin },
    targetOpening,
    blockers,
    movingObstacles,
    bounceSurfaces,
    floorY: GAMEPLAY_CONFIG.floorY,
    windAccelX,
    seed,
    generatorVersion: config.generatorVersion,
    isReliefLevel: profile.isReliefLevel,
    isFallback: false,
    starRules: {
      threeStarMaxAttempts: 1,
      twoStarMaxAttempts: 3,
      threeStarCenterTolerancePx: Math.max(24, Math.round(profile.targetWidth * 0.3))
    }
  };
}

/**
 * Guaranteed-solvable deterministic fallback level used if bounded retries fail validation.
 */
export function createFallbackLevel(
  levelIndex: number,
  seed: number,
  profile: DifficultyProfile,
  config: LevelGenConfig = LEVEL_GEN_CONFIG
): LevelDefinition {
  const offset = (levelIndex % 4) * 35;
  const targetOpening: RectBounds = {
    x: Math.min(config.maxTargetX - 40, 820 + offset),
    y: 448,
    width: Math.max(config.minTargetWidth + 12, profile.targetWidth),
    height: config.targetHeight
  };

  return {
    id: levelIndex,
    name: `Stage ${String(levelIndex)}`,
    worldWidth: APP_CONFIG.referenceWidth,
    worldHeight: APP_CONFIG.referenceHeight,
    spawnOrigin: { ...LEVEL_1.spawnOrigin },
    targetOpening,
    blockers: buildToiletBlockers(targetOpening, GAMEPLAY_CONFIG.floorY, config),
    floorY: GAMEPLAY_CONFIG.floorY,
    windAccelX: 0,
    seed,
    generatorVersion: config.generatorVersion,
    isReliefLevel: profile.isReliefLevel,
    isFallback: true,
    starRules: { ...LEVEL_1.starRules }
  };
}
