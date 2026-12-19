export type SlapstickEventKind =
  | 'launch_squirt'
  | 'bounce_boing'
  | 'target_splash'
  | 'miss_splat';

export interface SlapstickEffectPlan {
  readonly kind: SlapstickEventKind;
  readonly particleCount: number;
  readonly shakeIntensity: number;
  readonly caption: string;
  readonly showCatPeek: boolean;
}

const MAX_SPLASH_PARTICLES = 10;

/**
 * Computes a bounded, non-blocking slapstick effect plan that respects Reduced-Motion.
 */
export function resolveSlapstickEffect(
  kind: SlapstickEventKind,
  reducedMotion: boolean,
  attemptsUsed = 1
): SlapstickEffectPlan {
  if (reducedMotion) {
    return {
      kind,
      particleCount: 0,
      shakeIntensity: 0,
      caption: kind === 'bounce_boing' ? 'BOING!' : '',
      showCatPeek: false
    };
  }

  switch (kind) {
    case 'launch_squirt':
      return { kind, particleCount: 4, shakeIntensity: 0, caption: '', showCatPeek: false };
    case 'bounce_boing':
      return { kind, particleCount: 6, shakeIntensity: 0.003, caption: 'BOING!', showCatPeek: false };
    case 'target_splash':
      return {
        kind,
        particleCount: MAX_SPLASH_PARTICLES,
        shakeIntensity: 0.005,
        caption: 'SPLASH!',
        showCatPeek: false
      };
    case 'miss_splat':
      return {
        kind,
        particleCount: 6,
        shakeIntensity: 0.004,
        caption: 'WHOOPS!',
        showCatPeek: attemptsUsed >= 2
      };
  }
}
