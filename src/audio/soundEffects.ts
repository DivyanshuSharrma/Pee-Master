/**
 * Offline synthesized arcade sound effects using Web Audio API (no network/asset files required).
 */
export class SoundEffects {
  private ctx: AudioContext | null = null;
  private muted = false;

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  playClick(): void {
    this.playTone(520, 660, 0.05, 'triangle', 0.08);
  }

  playAimTick(): void {
    this.playTone(420, 440, 0.025, 'sine', 0.04);
  }

  playLaunch(): void {
    this.playTone(260, 640, 0.14, 'sine', 0.12);
    this.playTone(480, 920, 0.09, 'triangle', 0.05, 0.03);
  }

  playBounce(): void {
    this.playTone(300, 680, 0.11, 'sine', 0.11);
  }

  playObstacleHit(): void {
    this.playTone(240, 120, 0.09, 'square', 0.06);
  }

  playSplashSuccess(): void {
    this.playTone(523, 784, 0.12, 'triangle', 0.14);
    this.playTone(784, 1046, 0.18, 'triangle', 0.12, 0.09);
    this.playTone(1046, 1318, 0.14, 'sine', 0.08, 0.18);
  }

  playMissBonk(): void {
    this.playTone(220, 110, 0.18, 'sawtooth', 0.08);
  }

  playCoinChime(): void {
    this.playTone(880, 1174, 0.08, 'sine', 0.08);
  }

  playUnlockFanfare(): void {
    this.playTone(523, 659, 0.1, 'triangle', 0.12);
    this.playTone(659, 784, 0.1, 'triangle', 0.12, 0.09);
    this.playTone(784, 1046, 0.2, 'triangle', 0.14, 0.18);
  }

  private playTone(
    startHz: number,
    endHz: number,
    durationSec: number,
    type: OscillatorType,
    gainLevel: number,
    delaySec = 0
  ): void {
    if (this.muted || typeof window === 'undefined') {
      return;
    }
    const AudioCtx = window.AudioContext;
    if (typeof AudioCtx !== 'function') {
      return;
    }
    try {
      this.ctx ??= new AudioCtx();
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      const now = this.ctx.currentTime + delaySec;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startHz, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endHz), now + durationSec);
      gain.gain.setValueAtTime(gainLevel, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Ignore audio failures on restricted headless environments
    }
  }
}
