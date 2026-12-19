import { APP_CONFIG } from '../config/appConfig';
import { migrateSaveRecord } from './saveMigration';
import {
  validateSaveRecord,
  type AtomicMutationOutcome,
  type Phase0SaveRecord,
  type StorageAdapter,
  type StorageLoadResult
} from './storageTypes';

const DB_NAME = 'pee-master-save-db';
const STORE_NAME = 'saves';
const PRIMARY_KEY = 'active-save';
const RECOVERY_KEY = 'corrupt-backup';

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => {
      resolve(request.result);
    };
    request.onerror = () => {
      reject(request.error ?? new Error('IndexedDB request failed.'));
    };
  });
}

function transactionToPromise(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => {
      resolve();
    };
    tx.onerror = () => {
      reject(tx.error ?? new Error('IndexedDB transaction failed.'));
    };
    tx.onabort = () => {
      reject(tx.error ?? new Error('IndexedDB transaction aborted.'));
    };
  });
}

/**
 * Browser IndexedDB persistence adapter with schema migration, corrupt-record backup,
 * and serialized atomic readwrite transactions.
 */
export class IndexedDbStorageAdapter implements StorageAdapter {
  private readonly idbFactory: IDBFactory;
  private readonly schemaVersion: number;
  private txQueue: Promise<void> = Promise.resolve();

  constructor(
    idbFactory: IDBFactory = globalThis.indexedDB,
    schemaVersion: number = APP_CONFIG.storageSchemaVersion
  ) {
    this.idbFactory = idbFactory;
    this.schemaVersion = schemaVersion;
  }

  private openDatabase(): Promise<IDBDatabase> {
    const request = this.idbFactory.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    return requestToPromise(request);
  }

  private enqueue<T>(work: () => Promise<T>): Promise<T> {
    const next = this.txQueue.then(work, work);
    this.txQueue = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }

  load(): Promise<StorageLoadResult> {
    return this.enqueue(async () => {
      const db = await this.openDatabase();
      try {
        const readTx = db.transaction(STORE_NAME, 'readonly');
        const raw: unknown = await requestToPromise(readTx.objectStore(STORE_NAME).get(PRIMARY_KEY));
        await transactionToPromise(readTx);

        if (raw === undefined) {
          return { status: 'empty', record: null };
        }

        const migrated = migrateSaveRecord(raw, this.schemaVersion);
        if (migrated.record !== null) {
          if (migrated.status === 'migrated') {
            const writeTx = db.transaction(STORE_NAME, 'readwrite');
            writeTx.objectStore(STORE_NAME).put(migrated.record, PRIMARY_KEY);
            await transactionToPromise(writeTx);
          }
          return { status: 'ok', record: migrated.record };
        }

        const backupTx = db.transaction(STORE_NAME, 'readwrite');
        const store = backupTx.objectStore(STORE_NAME);
        store.put(raw, RECOVERY_KEY);
        store.delete(PRIMARY_KEY);
        await transactionToPromise(backupTx);

        return {
          status: 'recovered',
          record: null,
          reason: 'Malformed save record archived to recovery slot.'
        };
      } finally {
        db.close();
      }
    });
  }

  save(record: Phase0SaveRecord): Promise<void> {
    return this.enqueue(async () => {
      const validated = validateSaveRecord(record, this.schemaVersion);
      if (validated === null) {
        throw new Error('Refusing to persist invalid save record.');
      }
      const db = await this.openDatabase();
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(validated, PRIMARY_KEY);
        await transactionToPromise(tx);
      } finally {
        db.close();
      }
    });
  }

  updateAtomically<T>(
    mutator: (current: Phase0SaveRecord | null) => AtomicMutationOutcome<T>
  ): Promise<T> {
    return this.enqueue(async () => {
      const db = await this.openDatabase();
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        const store = tx.objectStore(STORE_NAME);
        const raw: unknown = await requestToPromise(store.get(PRIMARY_KEY));

        let current: Phase0SaveRecord | null = null;
        if (raw !== undefined) {
          const migrated = migrateSaveRecord(raw, this.schemaVersion);
          if (migrated.record !== null) {
            current = migrated.record;
          } else {
            store.put(raw, RECOVERY_KEY);
          }
        }

        const outcome = mutator(current);
        const validatedNext = validateSaveRecord(outcome.nextRecord, this.schemaVersion);
        if (validatedNext === null) {
          throw new Error('Atomic mutation produced an invalid save record.');
        }

        store.put(validatedNext, PRIMARY_KEY);
        await transactionToPromise(tx);
        return outcome.result;
      } finally {
        db.close();
      }
    });
  }

  clear(): Promise<void> {
    return this.enqueue(async () => {
      const db = await this.openDatabase();
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).delete(PRIMARY_KEY);
        await transactionToPromise(tx);
      } finally {
        db.close();
      }
    });
  }
}
