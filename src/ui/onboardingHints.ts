import type { LevelDefinition } from '../core/levelTypes';
import type { OnboardingHint } from './OnboardingToast';

export const ALL_ONBOARDING_HINT_IDS = [
  'moving-obstacle',
  'bounce-surface',
  'wind-modifier'
] as const;

/**
 * Selects the first relevant, undismissed contextual hint for the active level.
 */
export function selectContextualHint(
  level: LevelDefinition,
  dismissedHints: readonly string[]
): OnboardingHint | null {
  if ((level.movingObstacles?.length ?? 0) > 0 && !dismissedHints.includes('moving-obstacle')) {
    return {
      id: 'moving-obstacle',
      message: 'Tip: Time your shot around the moving barrier!'
    };
  }
  if ((level.bounceSurfaces?.length ?? 0) > 0 && !dismissedHints.includes('bounce-surface')) {
    return {
      id: 'bounce-surface',
      message: 'Tip: Aim onto the green bounce pad to bank your shot!'
    };
  }
  if ((level.windAccelX ?? 0) !== 0 && !dismissedHints.includes('wind-modifier')) {
    return {
      id: 'wind-modifier',
      message: 'Tip: Watch the Wind indicator — it curves your stream!'
    };
  }
  return null;
}
