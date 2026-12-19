import { afterEach, describe, expect, it } from 'vitest';
import { SoundEffects } from '../../src/audio/soundEffects';

describe('SoundEffects', () => {
  const originalWindow: unknown = (globalThis as { window?: unknown }).window;

  afterEach(() => {
    if (originalWindow === undefined) {
      delete (globalThis as { window?: unknown }).window;
    } else {
      (globalThis as { window?: unknown }).window = originalWindow;
    }
  });

  it('tracks mute state and executes safely in headless Node without AudioContext', () => {
    const sfx = new SoundEffects();
    expect(sfx.isMuted()).toBe(false);

    sfx.setMuted(true);
    expect(sfx.isMuted()).toBe(true);
    sfx.playClick();

    sfx.setMuted(false);
    sfx.playAimTick();
    expect(sfx.isMuted()).toBe(false);
  });

  it('schedules oscillator and gain nodes when AudioContext is available', () => {
    let starts = 0;
    let stops = 0;
    let resumed = false;

    class FakeAudioContext {
      state = 'suspended';
      currentTime = 1;
      destination = {};
      resume(): Promise<void> {
        resumed = true;
        this.state = 'running';
        return Promise.resolve();
      }
      createOscillator() {
        return {
          type: 'sine',
          frequency: { setValueAtTime: () => undefined, exponentialRampToValueAtTime: () => undefined },
          connect: () => undefined,
          start: () => {
            starts += 1;
          },
          stop: () => {
            stops += 1;
          }
        };
      }
      createGain() {
        return {
          gain: { setValueAtTime: () => undefined, exponentialRampToValueAtTime: () => undefined },
          connect: () => undefined
        };
      }
    }

    (globalThis as { window?: unknown }).window = { AudioContext: FakeAudioContext };

    const sfx = new SoundEffects();
    sfx.playClick();
    sfx.playLaunch();
    sfx.playBounce();
    sfx.playObstacleHit();
    sfx.playSplashSuccess();
    sfx.playMissBonk();
    sfx.playCoinChime();
    sfx.playUnlockFanfare();

    expect(resumed).toBe(true);
    expect(starts).toBe(13);
    expect(stops).toBe(13);
  });
});
