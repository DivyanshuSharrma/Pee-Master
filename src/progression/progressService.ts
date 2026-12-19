import { APP_CONFIG } from '../config/appConfig';
import type { StarRating } from '../core/levelTypes';
import { LEVEL_GEN_CONFIG } from '../levels/levelConfig';
import type { AtomicMutationOutcome, Phase0SaveRecord, StorageAdapter } from '../platform/storageTypes';
import {
  applyLevelSuccess,
  createDefaultProgress,
  recordToProgressState,
  type PlayerProgressState
} from './progressModel';
import type { RewardCalculationInput } from './rewardCalculator';
import {
  createBaseRecord,
  executeCharacterPurchaseTransaction,
  executeCharacterSelectTransaction,
  executeLevelUnlockTransaction,
  executeRewardGrantTransaction,
  type LevelUnlockResult,
  type PurchaseResult,
  type RewardGrantResult,
  type SelectCharacterResult
} from './transactionEngine';

export { applyLevelSuccess, createDefaultProgress, type PlayerProgressState };

/**
 * Authoritative progression & atomic economy service backed by StorageAdapter.
 */
export class ProgressService {
  private readonly storage: StorageAdapter;
  private state: PlayerProgressState = createDefaultProgress();
  private mutatedLocally = false;
  private opQueue: Promise<void> = Promise.resolve();

  constructor(storage: StorageAdapter) {
    this.storage = storage;
  }

  getSnapshot(): PlayerProgressState {
    return this.state;
  }

  getBestStarsForLevel(levelId: number): StarRating {
    const fromMap = this.state.bestStarsByLevel[String(levelId)];
    if (fromMap !== undefined) {
      return fromMap;
    }
    return levelId === 1 ? this.state.bestStarsLevel1 : 0;
  }

  async load(): Promise<PlayerProgressState> {
    try {
      const res = await this.storage.load();
      if (res.status === 'ok' && res.record !== null && !this.mutatedLocally) {
        this.state = recordToProgressState(res.record);
      }
    } catch {
      if (!this.mutatedLocally) {
        this.state = createDefaultProgress();
      }
    }
    return this.state;
  }

  recordSuccess(
    levelId: number,
    starsEarned: StarRating,
    nowIso: string = new Date().toISOString(),
    levelSeed?: number
  ): Promise<PlayerProgressState> {
    return this.runAtomic((current) => {
      const base = createBaseRecord(current, nowIso);
      const key = String(levelId);
      const prevStars = base.bestStarsByLevel?.[key] ?? (levelId === 1 ? base.bestStarsLevel1 ?? 0 : 0);
      const nextStars = Math.max(prevStars, starsEarned) as StarRating;
      const nextSeeds =
        levelSeed === undefined ? base.levelSeeds ?? {} : { ...(base.levelSeeds ?? {}), [key]: levelSeed };
      const nextRecord: Phase0SaveRecord = {
        ...base,
        updatedAtIso: nowIso,
        lastVisitedLevel: Math.max(base.lastVisitedLevel, levelId),
        highestUnlockedLevel: Math.max(base.highestUnlockedLevel ?? 1, levelId + 1),
        bestStarsLevel1: levelId === 1 ? nextStars : base.bestStarsLevel1 ?? 0,
        bestStarsByLevel: { ...(base.bestStarsByLevel ?? {}), [key]: nextStars },
        levelSeeds: nextSeeds
      };
      return { nextRecord, result: recordToProgressState(nextRecord) };
    });
  }

  recordLevelCompletion(
    input: Omit<RewardCalculationInput, 'alreadyClaimed'>,
    starsEarned: StarRating,
    nowIso: string = new Date().toISOString(),
    levelSeed?: number
  ): Promise<RewardGrantResult> {
    return this.runAtomic((current) =>
      executeRewardGrantTransaction(current, input, starsEarned, nowIso, levelSeed)
    );
  }

  purchaseCharacter(
    characterId: string,
    nowIso: string = new Date().toISOString()
  ): Promise<PurchaseResult> {
    return this.runAtomic((current) =>
      executeCharacterPurchaseTransaction(current, characterId, nowIso)
    );
  }

  selectCharacter(
    characterId: string,
    nowIso: string = new Date().toISOString()
  ): Promise<SelectCharacterResult> {
    return this.runAtomic((current) =>
      executeCharacterSelectTransaction(current, characterId, nowIso)
    );
  }

  unlockLevel(
    targetLevelId: number,
    nowIso: string = new Date().toISOString()
  ): Promise<LevelUnlockResult> {
    return this.runAtomic((current) =>
      executeLevelUnlockTransaction(current, targetLevelId, nowIso)
    );
  }

  setCurrentLevel(
    levelId: number,
    levelSeed?: number,
    nowIso: string = new Date().toISOString()
  ): Promise<PlayerProgressState> {
    const safeLevel = Math.max(1, Math.floor(Number.isFinite(levelId) ? levelId : 1));
    return this.runAtomic((current) => {
      const base = createBaseRecord(current, nowIso);
      const nextSeeds =
        levelSeed === undefined
          ? base.levelSeeds ?? {}
          : { ...(base.levelSeeds ?? {}), [String(safeLevel)]: levelSeed };
      const nextRecord: Phase0SaveRecord = {
        ...base,
        updatedAtIso: nowIso,
        lastVisitedLevel: safeLevel,
        levelSeeds: nextSeeds
      };
      return { nextRecord, result: recordToProgressState(nextRecord) };
    });
  }

  setSoundMuted(
    muted: boolean,
    nowIso: string = new Date().toISOString()
  ): Promise<PlayerProgressState> {
    return this.runAtomic((current) => {
      const base = createBaseRecord(current, nowIso);
      const nextRecord: Phase0SaveRecord = {
        ...base,
        updatedAtIso: nowIso,
        soundMuted: muted
      };
      return { nextRecord, result: recordToProgressState(nextRecord) };
    });
  }

  setReducedMotion(
    enabled: boolean,
    nowIso: string = new Date().toISOString()
  ): Promise<PlayerProgressState> {
    return this.runAtomic((current) => {
      const base = createBaseRecord(current, nowIso);
      const nextRecord: Phase0SaveRecord = {
        ...base,
        updatedAtIso: nowIso,
        reducedMotion: enabled
      };
      return { nextRecord, result: recordToProgressState(nextRecord) };
    });
  }

  dismissHints(
    hintIds: readonly string[],
    nowIso: string = new Date().toISOString()
  ): Promise<PlayerProgressState> {
    return this.runAtomic((current) => {
      const base = createBaseRecord(current, nowIso);
      const merged = Array.from(new Set([...(base.dismissedHints ?? []), ...hintIds]));
      const nextRecord: Phase0SaveRecord = {
        ...base,
        updatedAtIso: nowIso,
        dismissedHints: merged
      };
      return { nextRecord, result: recordToProgressState(nextRecord) };
    });
  }

  private runAtomic<T>(
    mutator: (current: Phase0SaveRecord | null) => AtomicMutationOutcome<T>
  ): Promise<T> {
    const task = this.opQueue.then(async () => {
      this.mutatedLocally = true;
      if (this.storage.updateAtomically !== undefined) {
        return this.storage.updateAtomically((current) => {
          const outcome = mutator(current);
          this.state = recordToProgressState(outcome.nextRecord);
          return outcome;
        });
      }

      const loaded = await this.storage.load();
      const current = loaded.status === 'ok' && loaded.record !== null ? loaded.record : this.stateToRecord();
      const outcome = mutator(current);
      await this.storage.save(outcome.nextRecord);
      this.state = recordToProgressState(outcome.nextRecord);
      return outcome.result;
    });

    this.opQueue = task.then(
      () => undefined,
      () => undefined
    );
    return task;
  }

  private stateToRecord(): Phase0SaveRecord {
    return {
      schemaVersion: APP_CONFIG.storageSchemaVersion,
      updatedAtIso: new Date().toISOString(),
      lastVisitedLevel: this.state.lastVisitedLevel,
      highestUnlockedLevel: this.state.highestUnlockedLevel,
      generatorVersion: LEVEL_GEN_CONFIG.generatorVersion,
      soundMuted: this.state.soundMuted,
      bestStarsLevel1: this.state.bestStarsLevel1,
      bestStarsByLevel: this.state.bestStarsByLevel,
      levelSeeds: this.state.levelSeeds,
      coinBalance: this.state.coinBalance,
      unlockedCharacterIds: this.state.unlockedCharacterIds,
      selectedCharacterId: this.state.selectedCharacterId,
      claimedRewardIds: this.state.claimedRewardIds,
      reducedMotion: this.state.reducedMotion,
      dismissedHints: this.state.dismissedHints
    };
  }
}
