import { DEFAULT_CHARACTER_ID } from '../characters/characterCatalog';
import type { StarRating } from '../core/levelTypes';
import type { Phase0SaveRecord } from '../platform/storageTypes';

export interface PlayerProgressState {
  readonly lastVisitedLevel: number;
  readonly highestUnlockedLevel: number;
  readonly bestStarsLevel1: StarRating;
  readonly bestStarsByLevel: Readonly<Record<string, StarRating>>;
  readonly levelSeeds: Readonly<Record<string, number>>;
  readonly soundMuted: boolean;
  readonly coinBalance: number;
  readonly unlockedCharacterIds: readonly string[];
  readonly selectedCharacterId: string;
  readonly claimedRewardIds: readonly string[];
  readonly reducedMotion: boolean;
  readonly dismissedHints: readonly string[];
}

export function createDefaultProgress(): PlayerProgressState {
  return {
    lastVisitedLevel: 1,
    highestUnlockedLevel: 1,
    bestStarsLevel1: 0,
    bestStarsByLevel: {},
    levelSeeds: {},
    soundMuted: false,
    coinBalance: 0,
    unlockedCharacterIds: [DEFAULT_CHARACTER_ID],
    selectedCharacterId: DEFAULT_CHARACTER_ID,
    claimedRewardIds: [],
    reducedMotion: false,
    dismissedHints: []
  };
}

export function recordToProgressState(record: Phase0SaveRecord): PlayerProgressState {
  const l1Stars = record.bestStarsLevel1 ?? record.bestStarsByLevel?.['1'] ?? 0;
  const unlocked = record.unlockedCharacterIds ?? [DEFAULT_CHARACTER_ID];
  const selected =
    record.selectedCharacterId !== undefined && unlocked.includes(record.selectedCharacterId)
      ? record.selectedCharacterId
      : DEFAULT_CHARACTER_ID;

  return {
    lastVisitedLevel: record.lastVisitedLevel,
    highestUnlockedLevel: Math.max(record.highestUnlockedLevel ?? 1, record.lastVisitedLevel),
    bestStarsLevel1: l1Stars,
    bestStarsByLevel: record.bestStarsByLevel ?? (l1Stars > 0 ? { '1': l1Stars } : {}),
    levelSeeds: record.levelSeeds ?? {},
    soundMuted: record.soundMuted,
    coinBalance: Math.max(0, Math.floor(record.coinBalance ?? 0)),
    unlockedCharacterIds: unlocked,
    selectedCharacterId: selected,
    claimedRewardIds: record.claimedRewardIds ?? [],
    reducedMotion: record.reducedMotion ?? false,
    dismissedHints: record.dismissedHints ?? []
  };
}

export function applyLevelSuccess(
  current: PlayerProgressState,
  levelId: number,
  starsEarned: StarRating,
  levelSeed?: number
): PlayerProgressState {
  const key = String(levelId);
  const prevStars = current.bestStarsByLevel[key] ?? (levelId === 1 ? current.bestStarsLevel1 : 0);
  const nextStars = Math.max(prevStars, starsEarned) as StarRating;
  const nextBestLevel1 = levelId === 1 ? nextStars : current.bestStarsLevel1;
  const nextSeeds =
    levelSeed === undefined ? current.levelSeeds : { ...current.levelSeeds, [key]: levelSeed };

  return {
    ...current,
    lastVisitedLevel: Math.max(current.lastVisitedLevel, levelId),
    highestUnlockedLevel: Math.max(current.highestUnlockedLevel, levelId + 1),
    bestStarsLevel1: nextBestLevel1,
    bestStarsByLevel: { ...current.bestStarsByLevel, [key]: nextStars },
    levelSeeds: nextSeeds
  };
}
