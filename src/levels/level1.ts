import { APP_CONFIG } from '../config/appConfig';
import { GAMEPLAY_CONFIG } from '../config/gameplayConfig';
import type { LevelDefinition } from '../core/levelTypes';

/**
 * Hand-authored Level 1 ("Warm-Up Aim") for Phase 1 vertical slice.
 * Coordinates match the 1280x720 landscape playfield with character on left and toilet on right.
 */
export const LEVEL_1: LevelDefinition = {
  id: 1,
  name: 'Warm-Up Aim',
  worldWidth: APP_CONFIG.referenceWidth,
  worldHeight: APP_CONFIG.referenceHeight,
  spawnOrigin: { x: 325, y: 445 },
  targetOpening: { x: 938, y: 458, width: 118, height: 34 },
  blockers: [
    // Toilet ceramic base below the bowl opening
    { x: 926, y: 492, width: 142, height: 108 },
    // Raised toilet lid / tank backstop behind the opening
    { x: 1058, y: 345, width: 58, height: 150 }
  ],
  floorY: GAMEPLAY_CONFIG.floorY,
  starRules: {
    threeStarMaxAttempts: 1,
    twoStarMaxAttempts: 3,
    threeStarCenterTolerancePx: 36
  }
};
