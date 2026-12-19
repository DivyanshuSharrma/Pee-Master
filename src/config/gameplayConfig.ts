/** Validated, centralized gameplay and physics tuning parameters for PEE MASTER. */
export interface GameplayConfig {
  readonly angleMinDeg: number;
  readonly angleMaxDeg: number;
  readonly defaultAngleDeg: number;
  readonly angleStepDeg: number;
  readonly pressureMinPct: number;
  readonly pressureMaxPct: number;
  readonly defaultPressurePct: number;
  readonly pressureStepPct: number;
  readonly gravityPxPerSec2: number;
  readonly minLaunchSpeedPxPerSec: number;
  readonly maxLaunchSpeedPxPerSec: number;
  readonly fixedStepSec: number;
  readonly maxFrameDeltaSec: number;
  readonly maxCatchUpSteps: number;
  readonly maxFlightSec: number;
  readonly streamRadiusPx: number;
  readonly previewPointCount: number;
  readonly previewStepStride: number;
  readonly floorY: number;
  readonly accuracyPaddingPx: number;
  readonly minHitAccuracyPct: number;
  readonly minBounceRestitution: number;
  readonly maxBounceRestitution: number;
  readonly maxBounceSpeedPxPerSec: number;
  readonly maxBouncesPerShot: number;
  readonly bounceSurfaceNudgePx: number;
}

export const GAMEPLAY_CONFIG: GameplayConfig = {
  angleMinDeg: 10,
  angleMaxDeg: 80,
  defaultAngleDeg: 45,
  angleStepDeg: 1,
  pressureMinPct: 10,
  pressureMaxPct: 100,
  defaultPressurePct: 70,
  pressureStepPct: 2,
  gravityPxPerSec2: 980,
  minLaunchSpeedPxPerSec: 320,
  maxLaunchSpeedPxPerSec: 1120,
  fixedStepSec: 1 / 60,
  maxFrameDeltaSec: 0.1,
  maxCatchUpSteps: 5,
  maxFlightSec: 4.5,
  streamRadiusPx: 8,
  previewPointCount: 18,
  previewStepStride: 4,
  floorY: 600,
  accuracyPaddingPx: 20,
  minHitAccuracyPct: 10,
  minBounceRestitution: 0.4,
  maxBounceRestitution: 0.85,
  maxBounceSpeedPxPerSec: 1050,
  maxBouncesPerShot: 2,
  bounceSurfaceNudgePx: 3
} as const;
