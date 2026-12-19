import { describe, expect, it } from 'vitest';
import { validateSaveRecord } from '../../src/platform/storageTypes';

describe('validateSaveRecord', () => {
  it('accepts a valid schema v1 save record', () => {
    const record = validateSaveRecord(
      {
        schemaVersion: 1,
        updatedAtIso: '2026-12-19T05:30:00.000Z',
        lastVisitedLevel: 3,
        soundMuted: false
      },
      1
    );
    expect(record).toEqual({
      schemaVersion: 1,
      updatedAtIso: '2026-12-19T05:30:00.000Z',
      lastVisitedLevel: 3,
      soundMuted: false
    });
  });

  it('rejects null, primitives, wrong schema version, and malformed fields', () => {
    expect(validateSaveRecord(null, 1)).toBeNull();
    expect(validateSaveRecord('bad', 1)).toBeNull();
    expect(validateSaveRecord({ schemaVersion: 2, updatedAtIso: 'x', lastVisitedLevel: 1, soundMuted: false }, 1)).toBeNull();
    expect(validateSaveRecord({ schemaVersion: 1, updatedAtIso: '', lastVisitedLevel: 1, soundMuted: false }, 1)).toBeNull();
    expect(validateSaveRecord({ schemaVersion: 1, updatedAtIso: 'x', lastVisitedLevel: 0, soundMuted: false }, 1)).toBeNull();
    expect(validateSaveRecord({ schemaVersion: 1, updatedAtIso: 'x', lastVisitedLevel: 1.5, soundMuted: false }, 1)).toBeNull();
    expect(validateSaveRecord({ schemaVersion: 1, updatedAtIso: 'x', lastVisitedLevel: 1, soundMuted: 'no' }, 1)).toBeNull();
    expect(
      validateSaveRecord({ schemaVersion: 1, updatedAtIso: 'x', lastVisitedLevel: 1, soundMuted: false, bestStarsLevel1: 4 }, 1)
    ).toBeNull();
    expect(
      validateSaveRecord({ schemaVersion: 1, updatedAtIso: 'x', lastVisitedLevel: 1, soundMuted: false, bestStarsLevel1: 2 }, 1)
    ).toEqual({
      schemaVersion: 1,
      updatedAtIso: 'x',
      lastVisitedLevel: 1,
      soundMuted: false,
      bestStarsLevel1: 2
    });

    const fullValid = validateSaveRecord(
      {
        schemaVersion: 1,
        updatedAtIso: '2026-12-19T06:00:00.000Z',
        lastVisitedLevel: 3,
        highestUnlockedLevel: 3,
        generatorVersion: 1,
        soundMuted: true,
        bestStarsLevel1: 3,
        bestStarsByLevel: { '1': 3, '2': 2 },
        levelSeeds: { '2': 12345 }
      },
      1
    );
    expect(fullValid?.bestStarsByLevel).toEqual({ '1': 3, '2': 2 });
    expect(fullValid?.levelSeeds).toEqual({ '2': 12345 });

    // Reject malformed Phase 2 fields
    expect(validateSaveRecord({ schemaVersion: 1, updatedAtIso: 'x', lastVisitedLevel: 1, soundMuted: false, highestUnlockedLevel: 0 }, 1)).toBeNull();
    expect(validateSaveRecord({ schemaVersion: 1, updatedAtIso: 'x', lastVisitedLevel: 1, soundMuted: false, generatorVersion: 0 }, 1)).toBeNull();
    expect(validateSaveRecord({ schemaVersion: 1, updatedAtIso: 'x', lastVisitedLevel: 1, soundMuted: false, bestStarsByLevel: { '1': 9 } }, 1)).toBeNull();
    expect(validateSaveRecord({ schemaVersion: 1, updatedAtIso: 'x', lastVisitedLevel: 1, soundMuted: false, bestStarsByLevel: [] }, 1)).toBeNull();
    expect(validateSaveRecord({ schemaVersion: 1, updatedAtIso: 'x', lastVisitedLevel: 1, soundMuted: false, levelSeeds: { '2': -1 } }, 1)).toBeNull();
    expect(validateSaveRecord({ schemaVersion: 1, updatedAtIso: 'x', lastVisitedLevel: 1, soundMuted: false, levelSeeds: 'bad' }, 1)).toBeNull();
    expect(validateSaveRecord({ schemaVersion: 2, updatedAtIso: 'x', lastVisitedLevel: 1, soundMuted: false, coinBalance: -1 }, 2)).toBeNull();
    expect(validateSaveRecord({ schemaVersion: 2, updatedAtIso: 'x', lastVisitedLevel: 1, soundMuted: false, unlockedCharacterIds: [''] }, 2)).toBeNull();
    expect(validateSaveRecord({ schemaVersion: 2, updatedAtIso: 'x', lastVisitedLevel: 1, soundMuted: false, selectedCharacterId: '' }, 2)).toBeNull();
    expect(validateSaveRecord({ schemaVersion: 2, updatedAtIso: 'x', lastVisitedLevel: 1, soundMuted: false, claimedRewardIds: 'bad' }, 2)).toBeNull();
  });
});
