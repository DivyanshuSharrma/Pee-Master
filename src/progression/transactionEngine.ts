import { DEFAULT_CHARACTER_ID, findCharacterExact } from '../characters/characterCatalog';
import { APP_CONFIG } from '../config/appConfig';
import type { StarRating } from '../core/levelTypes';
import { LEVEL_GEN_CONFIG } from '../levels/levelConfig';
import type { AtomicMutationOutcome, Phase0SaveRecord } from '../platform/storageTypes';
import {
  buildLevelRewardId,
  calculateLevelJumpCost,
  calculateLevelReward,
  type RewardBreakdown,
  type RewardCalculationInput
} from './rewardCalculator';

export type PurchaseFailureReason =
  | 'character_not_found'
  | 'already_unlocked'
  | 'insufficient_funds';

export interface PurchaseResult {
  readonly ok: boolean;
  readonly reason?: PurchaseFailureReason;
  readonly characterId: string;
  readonly costCoins: number;
  readonly remainingCoins: number;
}

export interface SelectCharacterResult {
  readonly ok: boolean;
  readonly characterId: string;
}

export interface RewardGrantResult {
  readonly breakdown: RewardBreakdown;
  readonly newWalletBalance: number;
}

export type LevelUnlockFailureReason = 'already_unlocked' | 'insufficient_funds';

export interface LevelUnlockResult {
  readonly ok: boolean;
  readonly reason?: LevelUnlockFailureReason;
  readonly targetLevelId: number;
  readonly costCoins: number;
  readonly remainingCoins: number;
}

export function createBaseRecord(
  current: Phase0SaveRecord | null,
  nowIso: string
): Phase0SaveRecord {
  const unlocked = new Set<string>([DEFAULT_CHARACTER_ID, ...(current?.unlockedCharacterIds ?? [])]);
  const selected =
    current?.selectedCharacterId !== undefined && unlocked.has(current.selectedCharacterId)
      ? current.selectedCharacterId
      : DEFAULT_CHARACTER_ID;

  return {
    schemaVersion: APP_CONFIG.storageSchemaVersion,
    updatedAtIso: nowIso,
    lastVisitedLevel: current?.lastVisitedLevel ?? 1,
    highestUnlockedLevel: current?.highestUnlockedLevel ?? 1,
    generatorVersion: current?.generatorVersion ?? LEVEL_GEN_CONFIG.generatorVersion,
    soundMuted: current?.soundMuted ?? false,
    bestStarsLevel1: current?.bestStarsLevel1 ?? 0,
    bestStarsByLevel: current?.bestStarsByLevel ?? {},
    levelSeeds: current?.levelSeeds ?? {},
    coinBalance: Math.max(0, Math.floor(current?.coinBalance ?? 0)),
    unlockedCharacterIds: Array.from(unlocked),
    selectedCharacterId: selected,
    claimedRewardIds: current?.claimedRewardIds ?? [],
    reducedMotion: current?.reducedMotion ?? false,
    dismissedHints: current?.dismissedHints ?? []
  };
}

export function executeRewardGrantTransaction(
  current: Phase0SaveRecord | null,
  input: Omit<RewardCalculationInput, 'alreadyClaimed'>,
  starsEarned: StarRating,
  nowIso: string,
  levelSeed?: number
): AtomicMutationOutcome<RewardGrantResult> {
  const base = createBaseRecord(current, nowIso);
  const rewardId = buildLevelRewardId(input.levelId);
  const claimedSet = new Set(base.claimedRewardIds ?? []);
  const alreadyClaimed = claimedSet.has(rewardId);

  const breakdown = calculateLevelReward({ ...input, alreadyClaimed });
  const key = String(breakdown.levelId);
  const prevStars = base.bestStarsByLevel?.[key] ?? (breakdown.levelId === 1 ? base.bestStarsLevel1 ?? 0 : 0);
  const nextStars = (input.hit ? Math.max(prevStars, starsEarned) : prevStars) as StarRating;

  const nextWallet = (base.coinBalance ?? 0) + breakdown.totalCoins;
  if (input.hit && !alreadyClaimed) {
    claimedSet.add(rewardId);
  }

  const nextSeeds =
    levelSeed === undefined
      ? base.levelSeeds ?? {}
      : { ...(base.levelSeeds ?? {}), [key]: levelSeed };

  const nextRecord: Phase0SaveRecord = {
    ...base,
    updatedAtIso: nowIso,
    lastVisitedLevel: Math.max(base.lastVisitedLevel, breakdown.levelId),
    highestUnlockedLevel: input.hit
      ? Math.max(base.highestUnlockedLevel ?? 1, breakdown.levelId + 1)
      : base.highestUnlockedLevel ?? 1,
    bestStarsLevel1: breakdown.levelId === 1 ? nextStars : base.bestStarsLevel1 ?? 0,
    bestStarsByLevel: { ...(base.bestStarsByLevel ?? {}), [key]: nextStars },
    levelSeeds: nextSeeds,
    coinBalance: nextWallet,
    claimedRewardIds: Array.from(claimedSet)
  };

  return {
    nextRecord,
    result: { breakdown, newWalletBalance: nextWallet }
  };
}

export function executeCharacterPurchaseTransaction(
  current: Phase0SaveRecord | null,
  characterId: string,
  nowIso: string
): AtomicMutationOutcome<PurchaseResult> {
  const base = createBaseRecord(current, nowIso);
  const wallet = base.coinBalance ?? 0;
  const char = findCharacterExact(characterId);

  if (char === null) {
    return {
      nextRecord: base,
      result: { ok: false, reason: 'character_not_found', characterId, costCoins: 0, remainingCoins: wallet }
    };
  }

  const unlocked = base.unlockedCharacterIds ?? [DEFAULT_CHARACTER_ID];
  if (unlocked.includes(char.id)) {
    return {
      nextRecord: base,
      result: {
        ok: false,
        reason: 'already_unlocked',
        characterId: char.id,
        costCoins: char.costCoins,
        remainingCoins: wallet
      }
    };
  }

  if (wallet < char.costCoins) {
    return {
      nextRecord: base,
      result: {
        ok: false,
        reason: 'insufficient_funds',
        characterId: char.id,
        costCoins: char.costCoins,
        remainingCoins: wallet
      }
    };
  }

  const remainingCoins = wallet - char.costCoins;
  const nextRecord: Phase0SaveRecord = {
    ...base,
    updatedAtIso: nowIso,
    coinBalance: remainingCoins,
    unlockedCharacterIds: [...unlocked, char.id],
    selectedCharacterId: char.id
  };

  return {
    nextRecord,
    result: {
      ok: true,
      characterId: char.id,
      costCoins: char.costCoins,
      remainingCoins
    }
  };
}

export function executeCharacterSelectTransaction(
  current: Phase0SaveRecord | null,
  characterId: string,
  nowIso: string
): AtomicMutationOutcome<SelectCharacterResult> {
  const base = createBaseRecord(current, nowIso);
  const unlocked = base.unlockedCharacterIds ?? [DEFAULT_CHARACTER_ID];
  if (!unlocked.includes(characterId)) {
    return {
      nextRecord: base,
      result: { ok: false, characterId }
    };
  }

  return {
    nextRecord: {
      ...base,
      updatedAtIso: nowIso,
      selectedCharacterId: characterId
    },
    result: { ok: true, characterId }
  };
}

export function executeLevelUnlockTransaction(
  current: Phase0SaveRecord | null,
  targetLevelId: number,
  nowIso: string
): AtomicMutationOutcome<LevelUnlockResult> {
  const base = createBaseRecord(current, nowIso);
  const safeTarget = Math.max(1, Math.floor(Number.isFinite(targetLevelId) ? targetLevelId : 1));
  const highestUnlocked = Math.max(1, base.highestUnlockedLevel ?? 1, base.lastVisitedLevel);
  const wallet = Math.max(0, Math.floor(base.coinBalance ?? 0));

  if (safeTarget <= highestUnlocked) {
    return {
      nextRecord: base,
      result: {
        ok: false,
        reason: 'already_unlocked',
        targetLevelId: safeTarget,
        costCoins: 0,
        remainingCoins: wallet
      }
    };
  }

  const costCoins = calculateLevelJumpCost(safeTarget, highestUnlocked);
  if (wallet < costCoins) {
    return {
      nextRecord: base,
      result: {
        ok: false,
        reason: 'insufficient_funds',
        targetLevelId: safeTarget,
        costCoins,
        remainingCoins: wallet
      }
    };
  }

  const remainingCoins = wallet - costCoins;
  const nextRecord: Phase0SaveRecord = {
    ...base,
    updatedAtIso: nowIso,
    coinBalance: remainingCoins,
    highestUnlockedLevel: safeTarget,
    lastVisitedLevel: safeTarget
  };

  return {
    nextRecord,
    result: {
      ok: true,
      targetLevelId: safeTarget,
      costCoins,
      remainingCoins
    }
  };
}
