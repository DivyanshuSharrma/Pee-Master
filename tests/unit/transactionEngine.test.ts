import { describe, expect, it } from 'vitest';
import { DEFAULT_CHARACTER_ID } from '../../src/characters/characterCatalog';
import type { Phase0SaveRecord, StorageAdapter, StorageLoadResult } from '../../src/platform/storageTypes';
import { ProgressService } from '../../src/progression/progressService';
import {
  executeCharacterPurchaseTransaction,
  executeCharacterSelectTransaction,
  executeLevelUnlockTransaction,
  executeRewardGrantTransaction
} from '../../src/progression/transactionEngine';

function createSerializedTestStorage(initial: Phase0SaveRecord | null): StorageAdapter {
  let stored = initial;
  return {
    load(): Promise<StorageLoadResult> {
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
  };
}

describe('transactionEngine & atomic purchases', () => {
  it('grants level rewards idempotently and prevents duplicate claims', () => {
    const first = executeRewardGrantTransaction(
      null,
      { levelId: 1, hit: true, accuracyPct: 90, starsEarned: 3, attemptsUsed: 1 },
      3,
      '2026-12-19T06:00:00.000Z',
      111
    );
    expect(first.result.breakdown.totalCoins).toBe(8);
    expect(first.result.newWalletBalance).toBe(8);

    const duplicate = executeRewardGrantTransaction(
      first.nextRecord,
      { levelId: 1, hit: true, accuracyPct: 100, starsEarned: 3, attemptsUsed: 1 },
      3,
      '2026-12-19T06:01:00.000Z',
      111
    );
    expect(duplicate.result.breakdown.alreadyClaimed).toBe(true);
    expect(duplicate.result.breakdown.totalCoins).toBe(0);
    expect(duplicate.result.newWalletBalance).toBe(8);
  });

  it('validates purchase preconditions and rolls back on failure', () => {
    const notFound = executeCharacterPurchaseTransaction(null, 'missing-char', '2026-12-19T06:00:00.000Z');
    expect(notFound.result.ok).toBe(false);
    expect(notFound.result.reason).toBe('character_not_found');

    const poor = executeCharacterPurchaseTransaction(null, 'chill-lou', '2026-12-19T06:00:00.000Z');
    expect(poor.result.ok).toBe(false);
    expect(poor.result.reason).toBe('insufficient_funds');
    expect(poor.nextRecord.coinBalance).toBe(0);

    const rich = executeRewardGrantTransaction(
      null,
      { levelId: 1, hit: true, accuracyPct: 100, starsEarned: 3, attemptsUsed: 1 },
      3,
      '2026-12-19T06:00:00.000Z'
    ).nextRecord;

    const bought = executeCharacterPurchaseTransaction(rich, 'chill-lou', '2026-12-19T06:01:00.000Z');
    expect(bought.result.ok).toBe(true);
    expect(bought.result.remainingCoins).toBe(3);
    expect(bought.nextRecord.unlockedCharacterIds).toContain('chill-lou');

    const dup = executeCharacterPurchaseTransaction(bought.nextRecord, 'chill-lou', '2026-12-19T06:02:00.000Z');
    expect(dup.result.ok).toBe(false);
    expect(dup.result.reason).toBe('already_unlocked');

    const selLocked = executeCharacterSelectTransaction(bought.nextRecord, 'disco-ray', '2026-12-19T06:03:00.000Z');
    expect(selLocked.result.ok).toBe(false);

    const selOk = executeCharacterSelectTransaction(bought.nextRecord, DEFAULT_CHARACTER_ID, '2026-12-19T06:03:00.000Z');
    expect(selOk.result.ok).toBe(true);
    expect(selOk.nextRecord.selectedCharacterId).toBe(DEFAULT_CHARACTER_ID);
  });

  it('unlocks locked levels atomically with coins and rejects invalid jumps', async () => {
    const already = executeLevelUnlockTransaction(null, 1, '2026-12-19T06:00:00.000Z');
    expect(already.result.ok).toBe(false);
    expect(already.result.reason).toBe('already_unlocked');

    const poor = executeLevelUnlockTransaction(null, 3, '2026-12-19T06:00:00.000Z');
    expect(poor.result.ok).toBe(false);
    expect(poor.result.reason).toBe('insufficient_funds');
    expect(poor.result.costCoins).toBe(6);

    const adapter = createSerializedTestStorage({
      schemaVersion: 3,
      updatedAtIso: '2026-12-19T06:00:00.000Z',
      lastVisitedLevel: 1,
      highestUnlockedLevel: 1,
      soundMuted: false,
      coinBalance: 10,
      unlockedCharacterIds: [DEFAULT_CHARACTER_ID],
      selectedCharacterId: DEFAULT_CHARACTER_ID,
      claimedRewardIds: []
    });
    const service = new ProgressService(adapter);
    await service.load();
    const res = await service.unlockLevel(3, '2026-12-19T06:01:00.000Z');
    expect(res.ok).toBe(true);
    expect(res.costCoins).toBe(6);
    expect(res.remainingCoins).toBe(4);
    expect(service.getSnapshot().highestUnlockedLevel).toBe(3);
    expect(service.getSnapshot().coinBalance).toBe(4);
  });

  it('prevents double-spend across concurrent purchaseCharacter calls', async () => {
    const adapter = createSerializedTestStorage({
      schemaVersion: 2,
      updatedAtIso: '2026-12-19T06:00:00.000Z',
      lastVisitedLevel: 1,
      soundMuted: false,
      coinBalance: 8,
      unlockedCharacterIds: [DEFAULT_CHARACTER_ID],
      selectedCharacterId: DEFAULT_CHARACTER_ID,
      claimedRewardIds: []
    });
    const service = new ProgressService(adapter);
    await service.load();

    const [p1, p2] = await Promise.all([
      service.purchaseCharacter('chill-lou'),
      service.purchaseCharacter('chill-lou')
    ]);

    expect(p1.ok).toBe(true);
    expect(p2.ok).toBe(false);
    expect(p2.reason).toBe('already_unlocked');
    expect(service.getSnapshot().coinBalance).toBe(3);

    // Also verify recordLevelCompletion + selectCharacter through ProgressService
    const grant = await service.recordLevelCompletion(
      { levelId: 2, hit: true, accuracyPct: 80, starsEarned: 2, attemptsUsed: 2 },
      2,
      '2026-12-19T06:05:00.000Z',
      777
    );
    expect(grant.breakdown.totalCoins).toBeGreaterThan(0);
    expect(grant.newWalletBalance).toBe(3 + grant.breakdown.totalCoins);

    const sel = await service.selectCharacter(DEFAULT_CHARACTER_ID);
    expect(sel.ok).toBe(true);
    expect(service.getSnapshot().selectedCharacterId).toBe(DEFAULT_CHARACTER_ID);
  });
});
