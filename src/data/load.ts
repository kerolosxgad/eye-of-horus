import { cacheGet, cacheSet } from './cache.ts';
import { decodeSnapshot, type Snapshot } from './snapshot.ts';
import { fetchGp, fetchLiveCatalog } from './source.ts';
import type { Catalog, Sat } from './types.ts';

/** CelesTrak updates GP data a few times a day and asks clients to fetch at most every two hours. */
export const REFRESH_MS = 2 * 60 * 60 * 1000;
const CATALOG_KEY = 'catalog-v1';

export type LoadStage = 'cache' | 'live' | 'snapshot';

let pending: Promise<Catalog> | null = null;

/**
 * Load the catalog: fresh cache → live CelesTrak → stale cache → bundled snapshot.
 * Concurrent callers share one request, so CelesTrak is never asked twice.
 */
export function loadCatalog(onStage?: (stage: LoadStage) => void): Promise<Catalog> {
  pending ??= load(onStage).finally(() => (pending = null));
  return pending;
}

async function load(onStage?: (stage: LoadStage) => void): Promise<Catalog> {
  onStage?.('cache');
  const cached = await cacheGet<Sat[]>(CATALOG_KEY, REFRESH_MS);
  if (cached) return { sats: cached.value, fetchedAt: new Date(cached.savedAt).toISOString(), source: 'cache' };

  try {
    onStage?.('live');
    const sats = await fetchLiveCatalog(AbortSignal.timeout(45_000));
    if (sats.length === 0) throw new Error('CelesTrak returned an empty catalog');
    void cacheSet(CATALOG_KEY, sats);
    return { sats, fetchedAt: new Date().toISOString(), source: 'live' };
  } catch (err) {
    console.warn('Live CelesTrak data unavailable, falling back to older data.', err);
  }

  // An older cached copy is still more recent than the bundled snapshot.
  const stale = await cacheGet<Sat[]>(CATALOG_KEY, Infinity);
  if (stale) return { sats: stale.value, fetchedAt: new Date(stale.savedAt).toISOString(), source: 'cache' };

  onStage?.('snapshot');
  const res = await fetch(`${import.meta.env.BASE_URL}data/snapshot.json`);
  if (!res.ok) throw new Error(`Could not load the bundled snapshot (${res.status}).`);
  const snap = (await res.json()) as Snapshot;
  return { sats: decodeSnapshot(snap), fetchedAt: snap.fetchedAt, source: 'snapshot' };
}

/** NORAD ids in a CelesTrak group (for presets such as GPS), cached like the catalog. */
export async function loadGroupIds(group: string): Promise<Set<number>> {
  const key = `group-v1:${group}`;
  const cached = await cacheGet<number[]>(key, REFRESH_MS);
  if (cached) return new Set(cached.value);
  try {
    const ids = (await fetchGp(group, AbortSignal.timeout(20_000))).map((r) => r.NORAD_CAT_ID);
    void cacheSet(key, ids);
    return new Set(ids);
  } catch (err) {
    // CelesTrak refuses repeat downloads per IP; an older list is fine for highlighting.
    const stale = await cacheGet<number[]>(key, Infinity);
    if (stale) return new Set(stale.value);
    throw err;
  }
}
