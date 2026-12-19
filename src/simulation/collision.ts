import type { CollisionKind, LevelDefinition, RectBounds, Vec2 } from '../core/levelTypes';
import { evaluateSweptMovingObstacleRect } from './dynamicObstacles';

/**
 * Liang-Barsky swept segment vs expanded AABB intersection test.
 * Returns the earliest parametric t in [0, 1] of contact, or null if no hit.
 */
export function intersectSegmentRect(
  p0: Vec2,
  p1: Vec2,
  rect: RectBounds,
  radius: number
): number | null {
  const minX = rect.x - radius;
  const maxX = rect.x + rect.width + radius;
  const minY = rect.y - radius;
  const maxY = rect.y + rect.height + radius;

  const dx = p1.x - p0.x;
  const dy = p1.y - p0.y;

  let tMin = 0;
  let tMax = 1;

  const checks: ReadonlyArray<readonly [number, number]> = [
    [-dx, p0.x - minX],
    [dx, maxX - p0.x],
    [-dy, p0.y - minY],
    [dy, maxY - p0.y]
  ];

  for (const [p, q] of checks) {
    if (p === 0) {
      if (q < 0) {
        return null;
      }
    } else {
      const r = q / p;
      if (p < 0) {
        if (r > tMax) {
          return null;
        }
        if (r > tMin) {
          tMin = r;
        }
      } else {
        if (r < tMin) {
          return null;
        }
        if (r < tMax) {
          tMax = r;
        }
      }
    }
  }

  return tMin;
}

export interface StepCollisionResult {
  readonly kind: CollisionKind;
  readonly point: Vec2;
  readonly bounceNormal?: 'up' | 'left';
  readonly bounceRestitution?: number;
}

function interpolatePoint(p0: Vec2, p1: Vec2, t: number): Vec2 {
  return { x: p0.x + (p1.x - p0.x) * t, y: p0.y + (p1.y - p0.y) * t };
}

/**
 * Evaluates collisions along segment [prev, next] over [prevElapsedSec, nextElapsedSec],
 * resolving earliest parametric t across target, static blockers, moving obstacles,
 * bounce surfaces, floor, and world bounds.
 */
export function evaluateStepCollision(
  prev: Vec2,
  next: Vec2,
  level: LevelDefinition,
  radius: number,
  prevElapsedSec = 0,
  nextElapsedSec = 0
): StepCollisionResult {
  const targetT = intersectSegmentRect(prev, next, level.targetOpening, radius);

  let earliestBlockerT: number | null = null;
  for (const blocker of level.blockers) {
    const t = intersectSegmentRect(prev, next, blocker, radius);
    if (t !== null && (earliestBlockerT === null || t < earliestBlockerT)) {
      earliestBlockerT = t;
    }
  }
  if (level.movingObstacles !== undefined) {
    for (const dyn of level.movingObstacles) {
      const sweptRect = evaluateSweptMovingObstacleRect(dyn, prevElapsedSec, nextElapsedSec);
      const t = intersectSegmentRect(prev, next, sweptRect, radius);
      if (t !== null && (earliestBlockerT === null || t < earliestBlockerT)) {
        earliestBlockerT = t;
      }
    }
  }

  let earliestBounceT: number | null = null;
  let bounceSurface: { normal: 'up' | 'left'; restitution: number } | null = null;
  if (level.bounceSurfaces !== undefined) {
    for (const surf of level.bounceSurfaces) {
      const t = intersectSegmentRect(prev, next, surf.rect, radius);
      if (t !== null && (earliestBounceT === null || t < earliestBounceT)) {
        earliestBounceT = t;
        bounceSurface = { normal: surf.normal, restitution: surf.restitution };
      }
    }
  }

  if (
    targetT !== null &&
    (earliestBlockerT === null || targetT <= earliestBlockerT) &&
    (earliestBounceT === null || targetT <= earliestBounceT)
  ) {
    return { kind: 'target', point: interpolatePoint(prev, next, targetT) };
  }

  if (
    earliestBounceT !== null &&
    bounceSurface !== null &&
    (earliestBlockerT === null || earliestBounceT < earliestBlockerT)
  ) {
    return {
      kind: 'bounce',
      point: interpolatePoint(prev, next, earliestBounceT),
      bounceNormal: bounceSurface.normal,
      bounceRestitution: bounceSurface.restitution
    };
  }

  if (earliestBlockerT !== null) {
    return { kind: 'blocker', point: interpolatePoint(prev, next, earliestBlockerT) };
  }

  if (next.y + radius >= level.floorY) {
    const dy = next.y - prev.y;
    const t = dy > 0 ? Math.min(1, Math.max(0, (level.floorY - radius - prev.y) / dy)) : 1;
    return {
      kind: 'floor',
      point: { x: prev.x + (next.x - prev.x) * t, y: level.floorY - radius }
    };
  }

  if (next.x < -radius || next.x > level.worldWidth + radius || next.y < -level.worldHeight) {
    return { kind: 'bounds', point: next };
  }

  return { kind: 'none', point: next };
}
