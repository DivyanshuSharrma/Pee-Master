import { describe, expect, it } from 'vitest';
import {
  CharacterAnimator,
  getCharacterPersonality,
  getPersonalityProfile
} from '../../src/characters/characterAnimator';
import { ANIMATION_CONFIG } from '../../src/config/animationConfig';

describe('characterAnimator', () => {
  it('resolves personality profiles for all characters and defaults unknown IDs', () => {
    expect(getCharacterPersonality('sunny-boy')).toBe('energetic');
    expect(getCharacterPersonality('chill-lou')).toBe('relaxed');
    expect(getCharacterPersonality('captain-flush')).toBe('heroic');
    expect(getCharacterPersonality('disco-ray')).toBe('rhythmic');
    expect(getCharacterPersonality('prof-fizz')).toBe('eccentric');
    expect(getCharacterPersonality('unknown-char')).toBe('energetic');
    expect(getPersonalityProfile('captain-flush').victoryJumpPx).toBeGreaterThan(
      getPersonalityProfile('chill-lou').victoryJumpPx
    );
  });

  it('transitions through idle, blink, aim, anticipation, shoot, recoil, win, and miss states', () => {
    const anim = new CharacterAnimator('sunny-boy', false);
    expect(anim.getState()).toBe('idle');

    anim.step(ANIMATION_CONFIG.blinkIntervalMs);
    expect(anim.getState()).toBe('blink');
    expect(anim.getPose().scaleY).toBeLessThan(1);

    anim.step(ANIMATION_CONFIG.blinkDurationMs);
    expect(anim.getState()).toBe('idle');

    anim.setAimAngle(75);
    expect(anim.getState()).toBe('aim');
    expect(anim.getPose().useShootingStance).toBe(true);
    expect(anim.getPose().torsoLeanDeg).toBeLessThan(0);
    anim.step(ANIMATION_CONFIG.aimReturnToIdleMs + 10);
    expect(anim.getState()).toBe('idle');
    expect(anim.getPose().useShootingStance).toBe(false);

    anim.triggerShoot();
    expect(anim.getState()).toBe('anticipation');
    expect(anim.getPose().useShootingStance).toBe(true);
    expect(anim.getPose().expression).toBe('shoot');
    expect(anim.getPose().kneeBendPx).toBeGreaterThan(3);
    anim.step(ANIMATION_CONFIG.anticipationDurationMs);
    expect(anim.getState()).toBe('shoot');
    expect(anim.getPose().offsetX).toBeGreaterThan(0);
    anim.step(ANIMATION_CONFIG.shootDurationMs);
    expect(anim.getState()).toBe('sustained');
    expect(anim.getPose().useShootingStance).toBe(true);
    anim.stopShooting();
    expect(anim.getState()).toBe('recoil');
    expect(anim.getPose().offsetX).toBeLessThan(0);
    anim.step(ANIMATION_CONFIG.recoilDurationMs);
    expect(anim.getState()).toBe('idle');

    anim.triggerWin();
    expect(anim.getState()).toBe('happy');
    expect(anim.getPose().expression).toBe('happy');
    anim.step(300);
    expect(anim.getState()).toBe('victory');
    expect(anim.getPose().offsetY).toBeLessThan(0);
    anim.step(450);
    expect(anim.getState()).toBe('celebration');
    expect(anim.getPose().expression).toBe('happy');

    anim.triggerMiss();
    expect(anim.getState()).toBe('surprised');
    expect(anim.getPose().expression).toBe('surprised');
    anim.step(450);
    expect(anim.getState()).toBe('disappointed');
    expect(anim.getPose().expression).toBe('surprised');

    anim.reset();
    expect(anim.getState()).toBe('idle');
    expect(anim.getPose().offsetX).toBe(0);
  });

  it('suppresses motion offsets while preserving expression changes when Reduced-Motion is enabled', () => {
    const anim = new CharacterAnimator('disco-ray', true);
    expect(anim.getPose().expression).toBe('idle');

    anim.triggerWin();
    anim.step(300);
    const victoryPose = anim.getPose();
    expect(victoryPose.expression).toBe('happy');
    expect(victoryPose.offsetY).toBe(0);
    expect(victoryPose.angleDeg).toBe(0);

    anim.triggerMiss();
    expect(anim.getPose().expression).toBe('surprised');
    expect(anim.getPose().offsetX).toBe(0);

    anim.triggerWin();
    anim.setReducedMotion(false);
    anim.step(300);
    expect(anim.getPose().offsetY).toBeLessThan(0);
  });
});
