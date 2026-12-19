import { DEFAULT_CHARACTER_ID, findCharacterExact } from '../characters/characterCatalog';
import { APP_CONFIG } from '../config/appConfig';
import { validateSaveRecord, type Phase0SaveRecord } from './storageTypes';

export interface MigrationResult {
  readonly status: 'ok' | 'migrated' | 'corrupt';
  readonly record: Phase0SaveRecord | null;
}

/**
 * Normalizes and migrates persisted save records from schema v1 -> v2 without losing user progress.
 */
export function migrateSaveRecord(
  raw: unknown,
  targetSchemaVersion: number = APP_CONFIG.storageSchemaVersion
): MigrationResult {
  const currentValid = validateSaveRecord(raw, targetSchemaVersion);
  if (currentValid !== null) {
    if (targetSchemaVersion < 2) {
      return { status: 'ok', record: currentValid };
    }
    const unlocked = normalizeUnlockedList(currentValid.unlockedCharacterIds);
    const selected = normalizeSelectedCharacter(currentValid.selectedCharacterId, unlocked);
    return {
      status: 'ok',
      record: {
        ...currentValid,
        coinBalance: currentValid.coinBalance ?? 0,
        unlockedCharacterIds: unlocked,
        selectedCharacterId: selected,
        claimedRewardIds: currentValid.claimedRewardIds ?? [],
        reducedMotion: currentValid.reducedMotion ?? false,
        dismissedHints: currentValid.dismissedHints ?? []
      }
    };
  }

  if (targetSchemaVersion >= 2) {
    const v1 = validateSaveRecord(raw, 1);
    if (v1 !== null) {
      const unlocked = normalizeUnlockedList(v1.unlockedCharacterIds);
      const selected = normalizeSelectedCharacter(v1.selectedCharacterId, unlocked);
      return {
        status: 'migrated',
        record: {
          ...v1,
          schemaVersion: targetSchemaVersion,
          coinBalance: v1.coinBalance ?? 0,
          unlockedCharacterIds: unlocked,
          selectedCharacterId: selected,
          claimedRewardIds: v1.claimedRewardIds ?? [],
          reducedMotion: v1.reducedMotion ?? false,
          dismissedHints: v1.dismissedHints ?? []
        }
      };
    }
  }

  return { status: 'corrupt', record: null };
}

function normalizeUnlockedList(list?: readonly string[]): readonly string[] {
  const set = new Set<string>([DEFAULT_CHARACTER_ID]);
  if (list !== undefined) {
    for (const id of list) {
      if (findCharacterExact(id) !== null) {
        set.add(id);
      }
    }
  }
  return Array.from(set);
}

function normalizeSelectedCharacter(
  selectedId: string | undefined,
  unlocked: readonly string[]
): string {
  if (selectedId !== undefined && unlocked.includes(selectedId)) {
    return selectedId;
  }
  return DEFAULT_CHARACTER_ID;
}
