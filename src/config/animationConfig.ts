export type CharacterPersonality = 'energetic' | 'relaxed' | 'heroic' | 'rhythmic' | 'eccentric';

export interface PersonalityMotionProfile {
  readonly idleBobPx: number;
  readonly idleDurationMs: number;
  readonly aimLeanDeg: number;
  readonly shootRecoilPx: number;
  readonly victoryJumpPx: number;
}

export const PERSONALITY_PROFILES: Record<CharacterPersonality, PersonalityMotionProfile> = {
  energetic: {
    idleBobPx: 4,
    idleDurationMs: 780,
    aimLeanDeg: 5,
    shootRecoilPx: 9,
    victoryJumpPx: 26
  },
  relaxed: {
    idleBobPx: 2.5,
    idleDurationMs: 1150,
    aimLeanDeg: 3,
    shootRecoilPx: 6,
    victoryJumpPx: 18
  },
  heroic: {
    idleBobPx: 3.5,
    idleDurationMs: 920,
    aimLeanDeg: 6,
    shootRecoilPx: 11,
    victoryJumpPx: 30
  },
  rhythmic: {
    idleBobPx: 5,
    idleDurationMs: 680,
    aimLeanDeg: 5,
    shootRecoilPx: 8,
    victoryJumpPx: 28
  },
  eccentric: {
    idleBobPx: 4,
    idleDurationMs: 820,
    aimLeanDeg: 6,
    shootRecoilPx: 10,
    victoryJumpPx: 24
  }
};

export const CHARACTER_PERSONALITY_MAP: Record<string, CharacterPersonality> = {
  'sunny-boy': 'energetic',
  'chill-lou': 'relaxed',
  'captain-flush': 'heroic',
  'disco-ray': 'rhythmic',
  'prof-fizz': 'eccentric'
};

export const ANIMATION_CONFIG = {
  blinkIntervalMs: 3200,
  blinkDurationMs: 130,
  aimReturnToIdleMs: 1600,
  anticipationDurationMs: 90,
  shootDurationMs: 110,
  recoilDurationMs: 180,
  streamMinWidthPx: 5,
  streamMaxWidthPx: 11,
  streamDropletSpacing: 5,
  streamTailBreakupCount: 5,
  particlePoolSize: 96,
  victoryConfettiCount: 28,
  reducedMotionParticleScale: 0.35,
  hitStopMs: 45,
  cameraFollowOffsetPx: 28,
  cameraWinZoom: 1.035,
  cameraTransitionMs: 260,
  buttonHoverScale: 1.04,
  buttonPressScale: 0.94,
  buttonTweenMs: 90,
  overlayPopMs: 190,
  coinCountUpMs: 480,
  starRevealStaggerMs: 140
} as const;
