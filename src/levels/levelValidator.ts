import { GAMEPLAY_CONFIG, type GameplayConfig } from '../config/gameplayConfig';
import type { LevelDefinition, RectBounds } from '../core/levelTypes';
import { testShotHitsTarget } from '../simulation/physicsSim';
import { LEVEL_GEN_CONFIG, type LevelGenConfig } from './levelConfig';

export interface GeometryValidationResult {
  readonly valid: boolean;
  readonly reason?: string;
}

export interface SolvabilityValidationResult {
  readonly valid: boolean;
  readonly solutionCount: number;
  readonly sampleSolution: { readonly angleDeg: number; readonly pressurePct: number } | null;
  readonly durationMs: number;
}

function isFinitePositiveRect(r: RectBounds): boolean {
  return (
    Number.isFinite(r.x) &&
    Number.isFinite(r.y) &&
    Number.isFinite(r.width) &&
    Number.isFinite(r.height) &&
    r.width > 0 &&
    r.height > 0
  );
}

function rectsOverlap(a: RectBounds, b: RectBounds, padding = 0): boolean {
  return (
    a.x - padding < b.x + b.width &&
    a.x + a.width + padding > b.x &&
    a.y - padding < b.y + b.height &&
    a.y + a.height + padding > b.y
  );
}

/**
 * Validates all level coordinates, bounds, spawn clearance, and non-overlapping obstacle rules.
 */
export function validateLevelGeometry(level: LevelDefinition): GeometryValidationResult {
  if (
    !Number.isFinite(level.worldWidth) ||
    !Number.isFinite(level.worldHeight) ||
    !Number.isFinite(level.floorY) ||
    level.worldWidth <= 0 ||
    level.worldHeight <= 0 ||
    level.floorY <= 0 ||
    level.floorY > level.worldHeight
  ) {
    return { valid: false, reason: 'Invalid world or floor dimensions.' };
  }

  if (
    !Number.isFinite(level.spawnOrigin.x) ||
    !Number.isFinite(level.spawnOrigin.y) ||
    level.spawnOrigin.x <= 0 ||
    level.spawnOrigin.x >= level.worldWidth ||
    level.spawnOrigin.y <= 0 ||
    level.spawnOrigin.y >= level.floorY
  ) {
    return { valid: false, reason: 'Spawn origin out of playable bounds.' };
  }

  const target = level.targetOpening;
  if (
    !isFinitePositiveRect(target) ||
    target.x < level.spawnOrigin.x + 120 ||
    target.x + target.width > level.worldWidth - 60 ||
    target.y < 140 ||
    target.y + target.height > level.floorY
  ) {
    return { valid: false, reason: 'Target opening out of playable bounds.' };
  }

  const spawnClearance: RectBounds = {
    x: level.spawnOrigin.x - 40,
    y: level.spawnOrigin.y - 40,
    width: 80,
    height: 80
  };

  for (let i = 0; i < level.blockers.length; i += 1) {
    const blocker = level.blockers[i];
    if (blocker === undefined || !isFinitePositiveRect(blocker)) {
      return { valid: false, reason: 'Invalid blocker dimensions.' };
    }
    if (blocker.x < 0 || blocker.x + blocker.width > level.worldWidth || blocker.y < 0 || blocker.y + blocker.height > level.floorY + 2) {
      return { valid: false, reason: 'Blocker out of world bounds.' };
    }
    if (rectsOverlap(blocker, spawnClearance, 4)) {
      return { valid: false, reason: 'Blocker overlaps spawn clearance.' };
    }
    // Extra procedural obstacles (index >= 2) must not overlap targetOpening or each other
    if (i >= 2) {
      if (rectsOverlap(blocker, target, 12)) {
        return { valid: false, reason: 'Procedural obstacle overlaps target opening.' };
      }
      for (let j = 0; j < i; j += 1) {
        const prev = level.blockers[j];
        if (prev !== undefined && rectsOverlap(blocker, prev, 8)) {
          return { valid: false, reason: 'Procedural obstacles overlap each other.' };
        }
      }
    }
  }

  if (level.movingObstacles !== undefined) {
    for (const dyn of level.movingObstacles) {
      if (
        !isFinitePositiveRect(dyn.baseRect) ||
        !Number.isFinite(dyn.amplitudePx) ||
        dyn.amplitudePx < 0 ||
        !Number.isFinite(dyn.speedRadPerSec) ||
        dyn.speedRadPerSec < 0 ||
        !Number.isFinite(dyn.phaseRad)
      ) {
        return { valid: false, reason: 'Invalid moving obstacle spec.' };
      }
      const envX = dyn.axis === 'horizontal' ? dyn.baseRect.x - dyn.amplitudePx : dyn.baseRect.x;
      const envY = dyn.axis === 'vertical' ? dyn.baseRect.y - dyn.amplitudePx : dyn.baseRect.y;
      const envW = dyn.axis === 'horizontal' ? dyn.baseRect.width + dyn.amplitudePx * 2 : dyn.baseRect.width;
      const envH = dyn.axis === 'vertical' ? dyn.baseRect.height + dyn.amplitudePx * 2 : dyn.baseRect.height;
      const envelope: RectBounds = { x: envX, y: envY, width: envW, height: envH };
      if (envX < 0 || envX + envW > level.worldWidth || envY < 0 || envY + envH > level.floorY) {
        return { valid: false, reason: 'Moving obstacle oscillation envelope out of bounds.' };
      }
      if (rectsOverlap(envelope, spawnClearance, 4) || rectsOverlap(envelope, target, 12)) {
        return { valid: false, reason: 'Moving obstacle envelope overlaps spawn or target.' };
      }
    }
  }

  if (level.bounceSurfaces !== undefined) {
    for (const surf of level.bounceSurfaces) {
      if (
        !isFinitePositiveRect(surf.rect) ||
        surf.restitution < GAMEPLAY_CONFIG.minBounceRestitution ||
        surf.restitution > GAMEPLAY_CONFIG.maxBounceRestitution
      ) {
        return { valid: false, reason: 'Invalid bounce surface spec.' };
      }
      if (
        surf.rect.x < 0 ||
        surf.rect.x + surf.rect.width > level.worldWidth ||
        surf.rect.y < 0 ||
        surf.rect.y + surf.rect.height > level.floorY + 2
      ) {
        return { valid: false, reason: 'Bounce surface out of playable bounds.' };
      }
      if (rectsOverlap(surf.rect, spawnClearance, 4) || rectsOverlap(surf.rect, target, 12)) {
        return { valid: false, reason: 'Bounce surface overlaps spawn or target.' };
      }
      for (const blocker of level.blockers) {
        if (rectsOverlap(surf.rect, blocker, 4)) {
          return { valid: false, reason: 'Bounce surface overlaps blocker.' };
        }
      }
    }
  }

  return { valid: true };
}

/**
 * Deterministic physics-based solvability validator reusing the exact Phase 1 simulation.
 */
export function validateLevelSolvability(
  level: LevelDefinition,
  genConfig: LevelGenConfig = LEVEL_GEN_CONFIG,
  gameplayConfig: GameplayConfig = GAMEPLAY_CONFIG
): SolvabilityValidationResult {
  const startMs = performance.now();
  let solutionCount = 0;
  let sampleSolution: { readonly angleDeg: number; readonly pressurePct: number } | null = null;

  for (
    let angle = gameplayConfig.angleMinDeg;
    angle <= gameplayConfig.angleMaxDeg;
    angle += genConfig.solverAngleStepDeg
  ) {
    for (
      let pressure = gameplayConfig.pressureMinPct;
      pressure <= gameplayConfig.pressureMaxPct;
      pressure += genConfig.solverPressureStepPct
    ) {
      if (testShotHitsTarget(angle, pressure, level, gameplayConfig)) {
        solutionCount += 1;
        sampleSolution ??= { angleDeg: angle, pressurePct: pressure };
        if (solutionCount >= genConfig.minValidSolutions) {
          return {
            valid: true,
            solutionCount,
            sampleSolution,
            durationMs: Math.round((performance.now() - startMs) * 100) / 100
          };
        }
      }
    }
  }

  return {
    valid: false,
    solutionCount,
    sampleSolution,
    durationMs: Math.round((performance.now() - startMs) * 100) / 100
  };
}
