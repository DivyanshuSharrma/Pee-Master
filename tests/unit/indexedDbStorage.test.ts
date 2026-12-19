import { describe, expect, it } from 'vitest';
import { IndexedDbStorageAdapter } from '../../src/platform/indexedDbStorage';
import type { Phase0SaveRecord } from '../../src/platform/storageTypes';

function createFakeIdbFactory(options?: {
  failOnOpen?: boolean;
  failOnPut?: boolean;
  abortTx?: boolean;
}): {
  factory: IDBFactory;
  stores: Map<string, Map<string, unknown>>;
} {
  const stores = new Map<string, Map<string, unknown>>();

  const makeRequest = <T>(executor: (req: { result: T; error: DOMException | null }) => void): IDBRequest<T> => {
    const req = {
      result: undefined as T,
      error: null as DOMException | null,
      onsuccess: null as ((ev: Event) => void) | null,
      onerror: null as ((ev: Event) => void) | null
    };
    queueMicrotask(() => {
      try {
        executor(req);
        if (req.error !== null) {
          req.onerror?.(new Event('error'));
        } else {
          req.onsuccess?.(new Event('success'));
        }
      } catch (err) {
        req.error = err as DOMException;
        req.onerror?.(new Event('error'));
      }
    });
    return req as unknown as IDBRequest<T>;
  };

  const factory = {
    open: () => {
      const openReq = {
        result: null as unknown as IDBDatabase,
        error: null as DOMException | null,
        onupgradeneeded: null as ((ev: IDBVersionChangeEvent) => void) | null,
        onsuccess: null as ((ev: Event) => void) | null,
        onerror: null as ((ev: Event) => void) | null
      };

      const db = {
        objectStoreNames: {
          contains: (name: string) => stores.has(name)
        },
        createObjectStore: (name: string) => {
          const map = new Map<string, unknown>();
          stores.set(name, map);
          return {};
        },
        close: () => undefined,
        transaction: (storeName: string) => {
          const storeMap = stores.get(storeName) ?? new Map<string, unknown>();
          stores.set(storeName, storeMap);
          const tx = {
            error: null as DOMException | null,
            oncomplete: null as ((ev: Event) => void) | null,
            onerror: null as ((ev: Event) => void) | null,
            onabort: null as ((ev: Event) => void) | null,
            objectStore: () => ({
              get: (key: string) =>
                makeRequest<unknown>((req) => {
                  req.result = storeMap.get(key);
                }),
              put: (value: unknown, key: string) =>
                makeRequest<IDBValidKey>((req) => {
                  if (options?.failOnPut) {
                    req.error = new DOMException('Simulated write failure');
                    return;
                  }
                  storeMap.set(key, value);
                  req.result = key;
                }),
              delete: (key: string) =>
                makeRequest<undefined>((req) => {
                  storeMap.delete(key);
                  req.result = undefined;
                })
            })
          };
          setTimeout(() => {
            if (options?.abortTx) {
              tx.error = new DOMException('Simulated abort');
              tx.onabort?.(new Event('abort'));
              return;
            }
            if (options?.failOnPut) {
              tx.error = new DOMException('Simulated write failure');
              tx.onerror?.(new Event('error'));
              return;
            }
            tx.oncomplete?.(new Event('complete'));
          }, 0);
          return tx as unknown as IDBTransaction;
        }
      };

      openReq.result = db as unknown as IDBDatabase;
      queueMicrotask(() => {
        if (options?.failOnOpen) {
          openReq.error = new DOMException('Simulated open failure');
          openReq.onerror?.(new Event('error'));
          return;
        }
        openReq.onupgradeneeded?.(new Event('upgradeneeded') as IDBVersionChangeEvent);
        openReq.onsuccess?.(new Event('success'));
      });
      return openReq as unknown as IDBOpenDBRequest;
    }
  } as unknown as IDBFactory;

  return { factory, stores };
}

describe('IndexedDbStorageAdapter', () => {
  it('returns empty when no save record exists', async () => {
    const { factory } = createFakeIdbFactory();
    const adapter = new IndexedDbStorageAdapter(factory, 1);
    const result = await adapter.load();
    expect(result).toEqual({ status: 'empty', record: null });
  });

  it('saves, loads, and clears a valid save record', async () => {
    const { factory } = createFakeIdbFactory();
    const adapter = new IndexedDbStorageAdapter(factory, 1);
    const sample: Phase0SaveRecord = {
      schemaVersion: 1,
      updatedAtIso: '2026-12-19T06:00:00.000Z',
      lastVisitedLevel: 4,
      soundMuted: true
    };

    await adapter.save(sample);
    const loaded = await adapter.load();
    expect(loaded).toEqual({ status: 'ok', record: sample });

    await adapter.clear();
    const afterClear = await adapter.load();
    expect(afterClear).toEqual({ status: 'empty', record: null });
  });

  it('archives malformed save data to recovery slot instead of crashing', async () => {
    const { factory, stores } = createFakeIdbFactory();
    const store = new Map<string, unknown>();
    store.set('active-save', { schemaVersion: 99, corrupted: true });
    stores.set('saves', store);

    const adapter = new IndexedDbStorageAdapter(factory, 1);
    const result = await adapter.load();

    expect(result.status).toBe('recovered');
    expect(result.record).toBeNull();
    expect(store.get('active-save')).toBeUndefined();
    expect(store.get('corrupt-backup')).toEqual({ schemaVersion: 99, corrupted: true });
  });

  it('rejects saving invalid records and propagates open errors', async () => {
    const { factory } = createFakeIdbFactory();
    const adapter = new IndexedDbStorageAdapter(factory, 1);
    const badRecord = {
      schemaVersion: 1,
      updatedAtIso: '2026-12-19T06:00:00.000Z',
      lastVisitedLevel: 0,
      soundMuted: false
    };
    await expect(adapter.save(badRecord)).rejects.toThrow('Refusing to persist invalid save record.');

    const failing = createFakeIdbFactory({ failOnOpen: true });
    const failingAdapter = new IndexedDbStorageAdapter(failing.factory, 1);
    await expect(failingAdapter.load()).rejects.toThrow('Simulated open failure');

    const failPut = createFakeIdbFactory({ failOnPut: true });
    const failPutAdapter = new IndexedDbStorageAdapter(failPut.factory, 1);
    await expect(
      failPutAdapter.save({
        schemaVersion: 1,
        updatedAtIso: '2026-12-19T06:00:00.000Z',
        lastVisitedLevel: 1,
        soundMuted: false
      })
    ).rejects.toThrow('Simulated write failure');

    const abortTx = createFakeIdbFactory({ abortTx: true });
    const abortAdapter = new IndexedDbStorageAdapter(abortTx.factory, 1);
    await expect(abortAdapter.clear()).rejects.toThrow('Simulated abort');
  });

  it('auto-migrates v1 records on load and executes serialized updateAtomically transactions', async () => {
    const { factory, stores } = createFakeIdbFactory();
    const store = new Map<string, unknown>();
    store.set('active-save', {
      schemaVersion: 1,
      updatedAtIso: '2026-12-19T06:00:00.000Z',
      lastVisitedLevel: 2,
      soundMuted: false
    });
    stores.set('saves', store);

    const adapter = new IndexedDbStorageAdapter(factory, 2);
    const migrated = await adapter.load();
    expect(migrated.status).toBe('ok');
    expect(migrated.record?.schemaVersion).toBe(2);
    expect(migrated.record?.coinBalance).toBe(0);

    const [r1, r2] = await Promise.all([
      adapter.updateAtomically((cur) => ({
        nextRecord: {
          schemaVersion: 2,
          updatedAtIso: '2026-12-19T06:01:00.000Z',
          lastVisitedLevel: cur?.lastVisitedLevel ?? 1,
          soundMuted: false,
          coinBalance: (cur?.coinBalance ?? 0) + 40
        },
        result: (cur?.coinBalance ?? 0) + 40
      })),
      adapter.updateAtomically((cur) => ({
        nextRecord: {
          schemaVersion: 2,
          updatedAtIso: '2026-12-19T06:02:00.000Z',
          lastVisitedLevel: cur?.lastVisitedLevel ?? 1,
          soundMuted: false,
          coinBalance: (cur?.coinBalance ?? 0) + 25
        },
        result: (cur?.coinBalance ?? 0) + 25
      }))
    ]);

    expect(r1).toBe(40);
    expect(r2).toBe(65);
  });
});
