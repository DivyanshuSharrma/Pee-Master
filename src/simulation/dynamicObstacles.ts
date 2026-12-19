import { GAMEPLAY_CONFIG, type GameplayConfig } from '../config/gameplayConfig';
import type { MovingObstacleSpec, RectBounds, Vec2 } from '../core/levelTypes';
import { clampFinite } from './aimControls';

/**
 * Evaluates a moving obstacle's exact deterministic rectangle at simulation time elapsedSec.
 */
export function evaluateMovingObstacleRect(
  spec: MovingObstacleSpec,
  elapsedSec: number
): RectBounds {
  const t = Number.isFinite(elapsedSec) ? Math.max(0, elapsedSec) : 0;
  const offset = Math.sin(t * spec.speedRadPerSec + spec.phaseRad) * spec.amplitudePx;

  if (spec.axis === 'horizontal') {
    return {
      x: spec.baseRect.x + offset,
      y: spec.baseRect.y,
      width: spec.baseRect.width,
      height: spec.baseRect.height
    };
  }

  return {
    x: spec.baseRect.x,
    y: spec.baseRect.y + offset,
    width: spec.baseRect.width,
    height: spec.baseRect.height
  };
}

/**
 * Computes the conservative swept bounding box of a moving obstacle over [t0, t1]
 * so fast-moving obstacles cannot tunnel past a projectile between fixed steps.
 */
export function evaluateSweptMovingObstacleRect(
  spec: MovingObstacleSpec,
  t0Sec: number,
  t1Sec: number
): RectBounds {
  const r0 = evaluateMovingObstacleRect(spec, t0Sec);
  const r1 = evaluateMovingObstacleRect(spec, t1Sec);
  const minX = Math.min(r0.x, r1.x);
  const minY = Math.min(r0.y, r1.y);
  const maxX = Math.max(r0.x + r0.width, r1.x + r1.width);
  const maxY = Math.max(r0.y + r0.height, r1.y + r1.height);

  return {
    x: minX,
    y: minY,
    width: maxX - minX,
    height: maxY - minY
  };
}

/**
 * Reflects projectile velocity off a bounce surface with bounded restitution and speed cap.
 */
export function reflectVelocityOnBounce(
  vx: number,
  vy: number,
  normal: 'up' | 'left',
  restitution: number,
  config: GameplayConfig = GAMEPLAY_CONFIG
): Vec2 {
  const safeVx = Number.isFinite(vx) ? vx : 0;
  const safeVy = Number.isFinite(vy) ? vy : 0;
  const safeR = clampFinite(
    restitution,
    config.minBounceRestitution,
    config.maxBounceRestitution,
    config.minBounceRestitution
  );
  const nextVx = normal === 'left' ? -Math.abs(safeVx) * safeR : safeVx;
  const nextVy = normal === 'up' ? -Math.abs(safeVy) * safeR : safeVy;

  const speed = Math.hypot(nextVx, nextVy);
  if (speed > config.maxBounceSpeedPxPerSec && speed > 0) {
    const scale = config.maxBounceSpeedPxPerSec / speed;
    return { x: nextVx * scale, y: nextVy * scale };
  }
  return { x: nextVx, y: nextVy };
}
