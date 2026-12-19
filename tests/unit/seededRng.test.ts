import { describe, expect, it } from 'vitest';
import { deriveLevelSeed, SeededRng } from '../../src/levels/seededRng';

describe('seededRng', () => {
  it('derives deterministic seeds by level index and generator version', () => {
    const s1 = deriveLevelSeed(2, 1);
    const s2 = deriveLevelSeed(2, 1);
    const s3 = deriveLevelSeed(3, 1);
    const s4 = deriveLevelSeed(2, 2);

    expect(s1).toBe(s2);
    expect(s1).not.toBe(s3);
    expect(s1).not.toBe(s4);
    expect(deriveLevelSeed(Number.NaN, Number.NaN)).toBe(deriveLevelSeed(1, 1));
  });

  it('produces identical sequences for identical seeds and supports state restore', () => {
    const a = new SeededRng(123456);
    const b = new SeededRng(123456);
    const c = new SeededRng(654321);

    const seqA = Array.from({ length: 10 }, () => a.nextFloat());
    const seqB = Array.from({ length: 10 }, () => b.nextFloat());
    const seqC = Array.from({ length: 10 }, () => c.nextFloat());

    expect(seqA).toEqual(seqB);
    expect(seqA).not.toEqual(seqC);

    const savedState = a.getState();
    const afterSave1 = [a.nextInt(1, 50), a.nextRange(10, 20)];
    a.setState(savedState);
    const afterSave2 = [a.nextInt(1, 50), a.nextRange(10, 20)];
    expect(afterSave1).toEqual(afterSave2);

    expect(a.nextInt(5, 5)).toBe(5);
    expect(a.nextRange(10, 10)).toBe(10);
  });
});
