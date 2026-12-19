import { LEVEL_GEN_CONFIG } from './levelConfig';

/**
 * Derives a deterministic unsigned 32-bit seed from generatorVersion and levelIndex.
 */
export function deriveLevelSeed(
  levelIndex: number,
  generatorVersion: number = LEVEL_GEN_CONFIG.generatorVersion
): number {
  const safeIndex = Math.max(1, Math.floor(Number.isFinite(levelIndex) ? levelIndex : 1));
  const safeVer = Math.max(1, Math.floor(Number.isFinite(generatorVersion) ? generatorVersion : 1));

  let hash = LEVEL_GEN_CONFIG.baseSeedSalt ^ (safeVer * 0x9e3779b1);
  hash = Math.imul(hash ^ safeIndex, 0x85ebca6b);
  hash = Math.imul(hash ^ (hash >>> 13), 0xc2b2ae35);
  return (hash ^ (hash >>> 16)) >>> 0;
}

/**
 * Deterministic 32-bit Mulberry32 PRNG with explicit state save/restore.
 */
export class SeededRng {
  private state: number;

  constructor(seed: number) {
    this.state = (Number.isFinite(seed) ? Math.floor(seed) : 1) >>> 0;
  }

  getState(): number {
    return this.state;
  }

  setState(nextState: number): void {
    this.state = (Number.isFinite(nextState) ? Math.floor(nextState) : 1) >>> 0;
  }

  /** Returns a deterministic float in [0, 1). */
  nextFloat(): number {
    this.state = (this.state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), 1 | this.state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  /** Returns a deterministic integer in [min, max] inclusive. */
  nextInt(min: number, max: number): number {
    if (max <= min) {
      return min;
    }
    return min + Math.floor(this.nextFloat() * (max - min + 1));
  }

  /** Returns a deterministic float in [min, max]. */
  nextRange(min: number, max: number): number {
    if (max <= min) {
      return min;
    }
    return min + this.nextFloat() * (max - min);
  }
}
