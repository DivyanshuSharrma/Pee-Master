export interface Vec2 {
  readonly x: number;
  readonly y: number;
}

export interface RectBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface MovingObstacleSpec {
  readonly id: string;
  readonly baseRect: RectBounds;
  readonly axis: 'horizontal' | 'vertical';
  readonly amplitudePx: number;
  readonly speedRadPerSec: number;
  readonly phaseRad: number;
}

export interface BounceSurfaceSpec {
  readonly id: string;
  readonly rect: RectBounds;
  readonly restitution: number;
  readonly normal: 'up' | 'left';
}

export type StarRating = 0 | 1 | 2 | 3;

export type GameFlowState = 'menu' | 'aiming' | 'resolving' | 'paused' | 'result';

export interface LevelDefinition {
  readonly id: number;
  readonly name: string;
  readonly worldWidth: number;
  readonly worldHeight: number;
  readonly spawnOrigin: Vec2;
  readonly targetOpening: RectBounds;
  readonly blockers: readonly RectBounds[];
  readonly movingObstacles?: readonly MovingObstacleSpec[];
  readonly bounceSurfaces?: readonly BounceSurfaceSpec[];
  readonly floorY: number;
  readonly windAccelX?: number;
  readonly seed?: number;
  readonly generatorVersion?: number;
  readonly difficultyScore?: number;
  readonly isReliefLevel?: boolean;
  readonly isFallback?: boolean;
  readonly starRules: {
    readonly threeStarMaxAttempts: number;
    readonly twoStarMaxAttempts: number;
    readonly threeStarCenterTolerancePx: number;
  };
}

export type CollisionKind = 'none' | 'target' | 'blocker' | 'bounce' | 'floor' | 'bounds';

export interface AttemptResult {
  readonly hit: boolean;
  readonly collisionKind: CollisionKind;
  readonly impactPoint: Vec2;
  readonly elapsedSec: number;
  readonly accuracyPct: number;
  readonly starsEarned: StarRating;
}
