import { describe, expect, it } from 'vitest';
import { DEFAULT_CHARACTER_ID } from '../../src/characters/characterCatalog';
import { migrateSaveRecord } from '../../src/platform/saveMigration';

describe('saveMigration', () => {
  it('migrates schema v1 save records to v2 while preserving Phase 1/2 progress', () => {
    const v1 = {
      schemaVersion: 1,
      updatedAtIso: '2026-12-19T06:00:00.000Z',
      lastVisitedLevel: 4,
      highestUnlockedLevel: 4,
      generatorVersion: 1,
      soundMuted: true,
      bestStarsLevel1: 3,
      bestStarsByLevel: { '1': 3, '2': 2 },
      levelSeeds: { '2': 98765 }
    };

    const migrated = migrateSaveRecord(v1, 2);
    expect(migrated.status).toBe('migrated');
    expect(migrated.record?.schemaVersion).toBe(2);
    expect(migrated.record?.lastVisitedLevel).toBe(4);
    expect(migrated.record?.bestStarsByLevel).toEqual({ '1': 3, '2': 2 });
    expect(migrated.record?.levelSeeds).toEqual({ '2': 98765 });
    expect(migrated.record?.coinBalance).toBe(0);
    expect(migrated.record?.unlockedCharacterIds).toEqual([DEFAULT_CHARACTER_ID]);
    expect(migrated.record?.selectedCharacterId).toBe(DEFAULT_CHARACTER_ID);
  });

  it('normalizes unknown selected character and flags corrupt payloads', () => {
    const v2 = {
      schemaVersion: 2,
      updatedAtIso: '2026-12-19T06:00:00.000Z',
      lastVisitedLevel: 2,
      soundMuted: false,
      coinBalance: 50,
      unlockedCharacterIds: ['sunny-boy', 'unknown-id'],
      selectedCharacterId: 'unknown-id',
      claimedRewardIds: ['level-clear:1']
    };
    const ok = migrateSaveRecord(v2, 2);
    expect(ok.status).toBe('ok');
    expect(ok.record?.unlockedCharacterIds).toEqual([DEFAULT_CHARACTER_ID]);
    expect(ok.record?.selectedCharacterId).toBe(DEFAULT_CHARACTER_ID);

    expect(migrateSaveRecord({ schemaVersion: 99 }, 2)).toEqual({ status: 'corrupt', record: null });
  });
});
