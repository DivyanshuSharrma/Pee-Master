export interface Phase0SaveRecord {
  readonly schemaVersion: number;
  readonly updatedAtIso: string;
  readonly lastVisitedLevel: number;
  readonly soundMuted: boolean;
  readonly bestStarsLevel1?: 0 | 1 | 2 | 3;
  readonly highestUnlockedLevel?: number;
  readonly generatorVersion?: number;
  readonly bestStarsByLevel?: Readonly<Record<string, 0 | 1 | 2 | 3>>;
  readonly levelSeeds?: Readonly<Record<string, number>>;
  readonly coinBalance?: number;
  readonly unlockedCharacterIds?: readonly string[];
  readonly selectedCharacterId?: string;
  readonly claimedRewardIds?: readonly string[];
  readonly reducedMotion?: boolean;
  readonly dismissedHints?: readonly string[];
}

export interface StorageLoadResult {
  readonly status: 'ok' | 'empty' | 'recovered';
  readonly record: Phase0SaveRecord | null;
  readonly reason?: string;
}

export interface AtomicMutationOutcome<T> {
  readonly nextRecord: Phase0SaveRecord;
  readonly result: T;
}

export interface StorageAdapter {
  load(): Promise<StorageLoadResult>;
  save(record: Phase0SaveRecord): Promise<void>;
  clear(): Promise<void>;
  updateAtomically?<T>(
    mutator: (current: Phase0SaveRecord | null) => AtomicMutationOutcome<T>
  ): Promise<T>;
}

function validateStarsMap(raw: unknown): Record<string, 0 | 1 | 2 | 3> | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return null;
  }
  const out: Record<string, 0 | 1 | 2 | 3> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v > 3) {
      return null;
    }
    out[k] = v as 0 | 1 | 2 | 3;
  }
  return out;
}

function validateSeedsMap(raw: unknown): Record<string, number> | null {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return null;
  }
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 0) {
      return null;
    }
    out[k] = v;
  }
  return out;
}

function validateStringArray(raw: unknown): string[] | null {
  if (!Array.isArray(raw)) {
    return null;
  }
  const seen = new Set<string>();
  for (const item of raw) {
    if (typeof item !== 'string' || item.length === 0) {
      return null;
    }
    seen.add(item);
  }
  return Array.from(seen);
}

/**
 * Validates untrusted persisted save data and rejects malformed or non-finite values.
 */
export function validateSaveRecord(raw: unknown, expectedSchemaVersion: number): Phase0SaveRecord | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }

  const candidate = raw as Record<string, unknown>;
  const schemaVersion = candidate['schemaVersion'];
  const updatedAtIso = candidate['updatedAtIso'];
  const lastVisitedLevel = candidate['lastVisitedLevel'];
  const soundMuted = candidate['soundMuted'];

  if (typeof schemaVersion !== 'number' || !Number.isInteger(schemaVersion) || schemaVersion !== expectedSchemaVersion) {
    return null;
  }
  if (typeof updatedAtIso !== 'string' || updatedAtIso.length === 0) {
    return null;
  }
  if (typeof lastVisitedLevel !== 'number' || !Number.isInteger(lastVisitedLevel) || lastVisitedLevel < 1) {
    return null;
  }
  if (typeof soundMuted !== 'boolean') {
    return null;
  }

  const bestStarsRaw = candidate['bestStarsLevel1'];
  if (bestStarsRaw !== undefined && (typeof bestStarsRaw !== 'number' || !Number.isInteger(bestStarsRaw) || bestStarsRaw < 0 || bestStarsRaw > 3)) {
    return null;
  }

  const highestRaw = candidate['highestUnlockedLevel'];
  if (highestRaw !== undefined && (typeof highestRaw !== 'number' || !Number.isInteger(highestRaw) || highestRaw < 1)) {
    return null;
  }

  const genVerRaw = candidate['generatorVersion'];
  if (genVerRaw !== undefined && (typeof genVerRaw !== 'number' || !Number.isInteger(genVerRaw) || genVerRaw < 1)) {
    return null;
  }

  const starsMap = candidate['bestStarsByLevel'] === undefined ? undefined : validateStarsMap(candidate['bestStarsByLevel']);
  if (candidate['bestStarsByLevel'] !== undefined && starsMap === null) {
    return null;
  }

  const seedsMap = candidate['levelSeeds'] === undefined ? undefined : validateSeedsMap(candidate['levelSeeds']);
  if (candidate['levelSeeds'] !== undefined && seedsMap === null) {
    return null;
  }

  const coinBalanceRaw = candidate['coinBalance'];
  if (coinBalanceRaw !== undefined && (typeof coinBalanceRaw !== 'number' || !Number.isInteger(coinBalanceRaw) || coinBalanceRaw < 0)) {
    return null;
  }

  const unlockedArr = candidate['unlockedCharacterIds'] === undefined ? undefined : validateStringArray(candidate['unlockedCharacterIds']);
  if (candidate['unlockedCharacterIds'] !== undefined && unlockedArr === null) {
    return null;
  }

  const selectedCharRaw = candidate['selectedCharacterId'];
  if (selectedCharRaw !== undefined && (typeof selectedCharRaw !== 'string' || selectedCharRaw.length === 0)) {
    return null;
  }

  const claimedArr = candidate['claimedRewardIds'] === undefined ? undefined : validateStringArray(candidate['claimedRewardIds']);
  if (candidate['claimedRewardIds'] !== undefined && claimedArr === null) {
    return null;
  }

  const reducedMotionRaw = candidate['reducedMotion'];
  if (reducedMotionRaw !== undefined && typeof reducedMotionRaw !== 'boolean') {
    return null;
  }

  const dismissedArr = candidate['dismissedHints'] === undefined ? undefined : validateStringArray(candidate['dismissedHints']);
  if (candidate['dismissedHints'] !== undefined && dismissedArr === null) {
    return null;
  }

  const base: Phase0SaveRecord = {
    schemaVersion,
    updatedAtIso,
    lastVisitedLevel,
    soundMuted
  };

  return {
    ...base,
    ...(bestStarsRaw === undefined ? {} : { bestStarsLevel1: bestStarsRaw as 0 | 1 | 2 | 3 }),
    ...(highestRaw === undefined ? {} : { highestUnlockedLevel: highestRaw }),
    ...(genVerRaw === undefined ? {} : { generatorVersion: genVerRaw }),
    ...(starsMap === undefined || starsMap === null ? {} : { bestStarsByLevel: starsMap }),
    ...(seedsMap === undefined || seedsMap === null ? {} : { levelSeeds: seedsMap }),
    ...(coinBalanceRaw === undefined ? {} : { coinBalance: coinBalanceRaw }),
    ...(unlockedArr === undefined || unlockedArr === null ? {} : { unlockedCharacterIds: unlockedArr }),
    ...(selectedCharRaw === undefined ? {} : { selectedCharacterId: selectedCharRaw }),
    ...(claimedArr === undefined || claimedArr === null ? {} : { claimedRewardIds: claimedArr }),
    ...(reducedMotionRaw === undefined ? {} : { reducedMotion: reducedMotionRaw }),
    ...(dismissedArr === undefined || dismissedArr === null ? {} : { dismissedHints: dismissedArr })
  };
}
