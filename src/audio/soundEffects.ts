/**
 * Offline synthesized arcade sound effects using Web Audio API (no network/asset files required).
 */
export class SoundEffects {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private jetSource: AudioBufferSourceNode | null = null;
  private jetGain: GainNode | null = null;
  private muted = false;

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (muted) {
      this.stopWaterJet();
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  playClick(): void {
    this.playTone(520, 660, 0.06, 'triangle', 0.24);
  }

  playAimTick(): void {
    this.playTone(420, 460, 0.03, 'sine', 0.14);
  }

  playLaunch(): void {
    this.playTone(260, 640, 0.15, 'sine', 0.34);
    this.playTone(480, 920, 0.1, 'triangle', 0.22, 0.03);
  }

  startWaterJet(): void {
    if (this.muted || this.jetSource !== null) {
      return;
    }
    const ctx = this.ensureContext();
    if (ctx === null || typeof ctx.createBuffer !== 'function' || typeof ctx.createBufferSource !== 'function') {
      return;
    }
    try {
      const length = Math.max(1024, Math.floor(ctx.sampleRate * 0.6));
      const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i += 1) {
        data[i] = Math.random() * 2 - 1;
      }
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(1150, ctx.currentTime);
      filter.Q.setValueAtTime(1.4, ctx.currentTime);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.01, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.24, ctx.currentTime + 0.08);

      source.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain ?? ctx.destination);
      source.start(ctx.currentTime);
      this.jetSource = source;
      this.jetGain = gain;
    } catch {
      this.stopWaterJet();
    }
  }

  stopWaterJet(): void {
    try {
      if (this.jetSource !== null) {
        this.jetSource.stop();
        this.jetSource.disconnect();
      }
      if (this.jetGain !== null) {
        this.jetGain.disconnect();
      }
    } catch {
      // Ignore audio teardown errors in restricted environments
    } finally {
      this.jetSource = null;
      this.jetGain = null;
    }
  }

  playBounce(): void {
    this.playTone(300, 680, 0.12, 'sine', 0.34);
  }

  playObstacleHit(): void {
    this.playTone(240, 120, 0.1, 'square', 0.22);
  }

  playSplashSuccess(): void {
    this.playTone(523, 784, 0.13, 'triangle', 0.38);
    this.playTone(784, 1046, 0.19, 'triangle', 0.34, 0.09);
    this.playTone(1046, 1318, 0.16, 'sine', 0.26, 0.18);
  }

  playMissBonk(): void {
    this.playTone(220, 110, 0.19, 'sawtooth', 0.26);
  }

  playCoinChime(): void {
    this.playTone(988, 1318, 0.09, 'sine', 0.28);
  }

  playUnlockFanfare(): void {
    this.playTone(523, 659, 0.11, 'triangle', 0.34);
    this.playTone(659, 784, 0.11, 'triangle', 0.34, 0.09);
    this.playTone(784, 1046, 0.22, 'triangle', 0.4, 0.18);
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') {
      return null;
    }
    const AudioCtx = window.AudioContext;
    if (typeof AudioCtx !== 'function') {
      return null;
    }
    try {
      if (this.ctx === null) {
        this.ctx = new AudioCtx();
        const master = this.ctx.createGain();
        master.gain.setValueAtTime(1.35, this.ctx.currentTime);
        if (typeof this.ctx.createDynamicsCompressor === 'function') {
          const comp = this.ctx.createDynamicsCompressor();
          master.connect(comp);
          comp.connect(this.ctx.destination);
        } else {
          master.connect(this.ctx.destination);
        }
        this.masterGain = master;
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return this.ctx;
    } catch {
      return null;
    }
  }

  private playTone(
    startHz: number,
    endHz: number,
    durationSec: number,
    type: OscillatorType,
    gainLevel: number,
    delaySec = 0
  ): void {
    if (this.muted) {
      return;
    }
    const ctx = this.ensureContext();
    if (ctx === null) {
      return;
    }
    try {
      const now = ctx.currentTime + delaySec;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(startHz, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endHz), now + durationSec);
      gain.gain.setValueAtTime(gainLevel, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durationSec);
      osc.connect(gain);
      gain.connect(this.masterGain ?? ctx.destination);
      osc.start(now);
      osc.stop(now + durationSec + 0.02);
    } catch {
      // Ignore audio failures on restricted headless environments
    }
  }
}
