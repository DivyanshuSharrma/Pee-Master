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
      sampleRate = 44100;
      destination = {};
      resume(): Promise<void> {
        resumed = true;
        this.state = 'running';
        return Promise.resolve();
      }
      createDynamicsCompressor() {
        return { connect: () => undefined };
      }
      createBuffer(channels: number, length: number) {
        return { getChannelData: () => new Float32Array(channels * length) };
      }
      createBufferSource() {
        return {
          buffer: null as unknown,
          loop: false,
          connect: () => undefined,
          start: () => { starts += 1; },
          stop: () => { stops += 1; },
          disconnect: () => undefined
        };
      }
      createBiquadFilter() {
        return {
          type: 'bandpass',
          frequency: { setValueAtTime: () => undefined },
          Q: { setValueAtTime: () => undefined },
          connect: () => undefined
        };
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
          connect: () => undefined,
          disconnect: () => undefined
        };
      }
    }

    (globalThis as { window?: unknown }).window = { AudioContext: FakeAudioContext };

    const sfx = new SoundEffects();
    sfx.playClick();
    sfx.playLaunch();
    sfx.startWaterJet();
    sfx.startWaterJet();
    sfx.stopWaterJet();
    sfx.playBounce();
    sfx.playObstacleHit();
    sfx.playSplashSuccess();
    sfx.playMissBonk();
    sfx.playCoinChime();
    sfx.playUnlockFanfare();
    sfx.startWaterJet();
    sfx.setMuted(true);

    expect(resumed).toBe(true);
    expect(starts).toBe(15);
    expect(stops).toBe(15);
  });
});
