import { describe, expect, it } from 'vitest';
import type { Phase0SaveRecord, StorageAdapter, StorageLoadResult } from '../../src/platform/storageTypes';
import {
  applyLevelSuccess,
  createDefaultProgress,
  ProgressService
} from '../../src/progression/progressService';

function createMemoryStorage(initial?: Phase0SaveRecord | null, throwOnLoad = false): {
  adapter: StorageAdapter;
  getSaved: () => Phase0SaveRecord | null;
} {
  let stored: Phase0SaveRecord | null = initial ?? null;
  return {
    adapter: {
      load(): Promise<StorageLoadResult> {
        if (throwOnLoad) {
          return Promise.reject(new Error('Load failed'));
        }
        return Promise.resolve(
          stored === null ? { status: 'empty', record: null } : { status: 'ok', record: stored }
        );
      },
      save(record: Phase0SaveRecord): Promise<void> {
        stored = record;
        return Promise.resolve();
      },
      clear(): Promise<void> {
        stored = null;
        return Promise.resolve();
      }
    },
    getSaved: () => stored
  };
}

describe('ProgressService', () => {
  it('never downgrades earned stars on replay', () => {
    const start = createDefaultProgress();
    const afterThree = applyLevelSuccess(start, 1, 3);
    expect(afterThree.bestStarsLevel1).toBe(3);

    const afterOne = applyLevelSuccess(afterThree, 1, 1);
    expect(afterOne.bestStarsLevel1).toBe(3);
  });

  it('loads, saves stars and mute state, and falls back safely on load error', async () => {
    const { adapter, getSaved } = createMemoryStorage({
      schemaVersion: 1,
      updatedAtIso: '2026-12-19T06:00:00.000Z',
      lastVisitedLevel: 1,
      soundMuted: false,
      bestStarsLevel1: 2
    });

    const service = new ProgressService(adapter);
    expect(service.getSnapshot()).toEqual(createDefaultProgress());
    const loaded = await service.load();
    expect(loaded.bestStarsLevel1).toBe(2);

    const emptyService = new ProgressService(createMemoryStorage(null, false).adapter);
    expect(await emptyService.load()).toEqual(createDefaultProgress());

    const updated = await service.recordSuccess(1, 3, '2026-12-19T06:05:00.000Z', 999);
    expect(updated.bestStarsLevel1).toBe(3);
    expect(service.getBestStarsForLevel(1)).toBe(3);
    expect(service.getBestStarsForLevel(99)).toBe(0);
    expect(getSaved()?.bestStarsLevel1).toBe(3);

    const advanced = await service.setCurrentLevel(2, 55555, '2026-12-19T06:05:30.000Z');
    expect(advanced.lastVisitedLevel).toBe(2);
    expect(advanced.levelSeeds['2']).toBe(55555);

    const withoutSeed = await service.setCurrentLevel(3, undefined, '2026-12-19T06:05:45.000Z');
    expect(withoutSeed.lastVisitedLevel).toBe(3);

    const muted = await service.setSoundMuted(true, '2026-12-19T06:06:00.000Z');
    expect(muted.soundMuted).toBe(true);
    expect(getSaved()?.soundMuted).toBe(true);

    const broken = new ProgressService(createMemoryStorage(null, true).adapter);
    const fallback = await broken.load();
    expect(fallback).toEqual(createDefaultProgress());
  });
});
