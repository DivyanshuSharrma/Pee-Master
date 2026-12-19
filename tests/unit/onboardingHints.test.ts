import { describe, expect, it } from 'vitest';
import { LEVEL_1 } from '../../src/levels/level1';
import type { Phase0SaveRecord, StorageAdapter, StorageLoadResult } from '../../src/platform/storageTypes';
import { ProgressService } from '../../src/progression/progressService';
import { ALL_ONBOARDING_HINT_IDS, selectContextualHint } from '../../src/ui/onboardingHints';

function createMemAdapter(): StorageAdapter {
  let stored: Phase0SaveRecord | null = null;
  return {
    load: (): Promise<StorageLoadResult> =>
      Promise.resolve(stored === null ? { status: 'empty', record: null } : { status: 'ok', record: stored }),
    save: (r: Phase0SaveRecord): Promise<void> => {
      stored = r;
      return Promise.resolve();
    },
    clear: (): Promise<void> => {
      stored = null;
      return Promise.resolve();
    }
  };
}

describe('onboardingHints & reducedMotion persistence', () => {
  it('selects relevant contextual hints and respects dismissed IDs', () => {
    expect(selectContextualHint(LEVEL_1, [])).toBeNull();

    const withDyn = {
      ...LEVEL_1,
      movingObstacles: [
        {
          id: 'm1',
          baseRect: { x: 600, y: 300, width: 32, height: 60 },
          axis: 'vertical' as const,
          amplitudePx: 30,
          speedRadPerSec: 2,
          phaseRad: 0
        }
      ],
      windAccelX: 50
    };

    expect(selectContextualHint(withDyn, [])?.id).toBe('moving-obstacle');
    expect(selectContextualHint(withDyn, ['moving-obstacle'])?.id).toBe('wind-modifier');
    expect(selectContextualHint(withDyn, ALL_ONBOARDING_HINT_IDS)).toBeNull();
  });

  it('persists reducedMotion and dismissedHints in ProgressService', async () => {
    const service = new ProgressService(createMemAdapter());
    await service.load();
    expect(service.getSnapshot().reducedMotion).toBe(false);

    await service.setReducedMotion(true);
    expect(service.getSnapshot().reducedMotion).toBe(true);

    await service.dismissHints(['moving-obstacle']);
    expect(service.getSnapshot().dismissedHints).toEqual(['moving-obstacle']);
  });
});
