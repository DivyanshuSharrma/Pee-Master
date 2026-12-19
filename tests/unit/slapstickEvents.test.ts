import { describe, expect, it } from 'vitest';
import { resolveSlapstickEffect } from '../../src/events/slapstickEvents';

describe('slapstickEvents', () => {
  it('produces bounded slapstick effects when motion is enabled', () => {
    const splash = resolveSlapstickEffect('target_splash', false, 1);
    expect(splash.particleCount).toBeGreaterThan(0);
    expect(splash.particleCount).toBeLessThanOrEqual(10);
    expect(splash.caption).toBe('SPLASH!');

    const miss2 = resolveSlapstickEffect('miss_splat', false, 2);
    expect(miss2.showCatPeek).toBe(true);
    expect(resolveSlapstickEffect('bounce_boing', false).caption).toBe('BOING!');
    expect(resolveSlapstickEffect('launch_squirt', false).particleCount).toBe(4);
  });

  it('suppresses particles, shake, and cat peek when reducedMotion is enabled', () => {
    const reduced = resolveSlapstickEffect('target_splash', true, 3);
    expect(reduced.particleCount).toBe(0);
    expect(reduced.shakeIntensity).toBe(0);
    expect(reduced.showCatPeek).toBe(false);

    const reducedBounce = resolveSlapstickEffect('bounce_boing', true, 1);
    expect(reducedBounce.particleCount).toBe(0);
    expect(reducedBounce.caption).toBe('BOING!');
  });
});
