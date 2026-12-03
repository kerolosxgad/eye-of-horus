/** A tiny IndexedDB key-value store, so we don't re-download CelesTrak data on every visit. */

const DB = 'eye-of-horus';
const STORE = 'kv';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  try {
    return await new Promise<T>((resolve, reject) => {
      const req = fn(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  } finally {
    db.close();
  }
}

interface Entry<T> {
  savedAt: number;
  value: T;
}

/** Returns the stored value if it is younger than maxAgeMs, otherwise null. Never throws. */
export async function cacheGet<T>(key: string, maxAgeMs: number): Promise<{ value: T; savedAt: number } | null> {
  try {
    const entry = await run<Entry<T> | undefined>('readonly', (s) => s.get(key));
    if (!entry || Date.now() - entry.savedAt > maxAgeMs) return null;
    return entry;
  } catch {
    return null;
  }
}

/** Stores a value. Failures (private mode, quota) are ignored: the cache is an optimisation. */
export async function cacheSet<T>(key: string, value: T): Promise<void> {
  try {
    await run('readwrite', (s) => s.put({ savedAt: Date.now(), value } satisfies Entry<T>, key));
  } catch {
    /* ignore */
  }
}
