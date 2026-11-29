import type { OutboxItem, OutboxStore } from '@ev/core';

/** Minimal IndexedDB helpers – one DB, simple key/value stores. Falls back to memory if IDB is unavailable. */
const DB_NAME = 'event-voca';
const DB_VERSION = 1;
export const STORES = ['outbox', 'cache', 'meta'] as const;
type StoreName = (typeof STORES)[number];

let dbp: Promise<IDBDatabase | null> | null = null;
function open(): Promise<IDBDatabase | null> {
  if (!dbp) {
    dbp = new Promise((resolve) => {
      try {
        const req = indexedDB.open(DB_NAME, DB_VERSION);
        req.onupgradeneeded = () => {
          for (const s of STORES) if (!req.result.objectStoreNames.contains(s)) req.result.createObjectStore(s);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }
  return dbp;
}

const mem = new Map<string, Map<string, unknown>>();
const memStore = (s: string) => mem.get(s) ?? mem.set(s, new Map()).get(s)!;

function run<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  return open().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        if (!db) return reject(new Error('no-idb'));
        const r = fn(db.transaction(store, mode).objectStore(store));
        r.onsuccess = () => resolve(r.result as T);
        r.onerror = () => reject(r.error);
      }),
  );
}

export const kv = {
  async get<T>(store: StoreName, key: string): Promise<T | undefined> {
    try {
      return await run<T>(store, 'readonly', (s) => s.get(key));
    } catch {
      return memStore(store).get(key) as T | undefined;
    }
  },
  async set(store: StoreName, key: string, value: unknown): Promise<void> {
    try {
      await run(store, 'readwrite', (s) => s.put(value, key));
    } catch {
      memStore(store).set(key, value);
    }
  },
  async del(store: StoreName, key: string): Promise<void> {
    try {
      await run(store, 'readwrite', (s) => s.delete(key));
    } catch {
      memStore(store).delete(key);
    }
  },
  async values<T>(store: StoreName): Promise<T[]> {
    try {
      return await run<T[]>(store, 'readonly', (s) => s.getAll());
    } catch {
      return [...memStore(store).values()] as T[];
    }
  },
  async clearAll(): Promise<void> {
    for (const s of STORES) {
      try {
        await run(s, 'readwrite', (st) => st.clear());
      } catch {
        memStore(s).clear();
      }
    }
  },
};

export const idbOutboxStore: OutboxStore = {
  put: (i: OutboxItem) => kv.set('outbox', i.envelope.idempotencyKey, i),
  get: (k: string) => kv.get<OutboxItem>('outbox', k),
  list: () => kv.values<OutboxItem>('outbox'),
  delete: (k: string) => kv.del('outbox', k),
};
