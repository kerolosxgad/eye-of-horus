/**
 * Fetching from CelesTrak. Runs in the browser and in Node (the snapshot script).
 * CelesTrak asks clients not to download the same data more than once every two hours;
 * the browser side honours that with the IndexedDB cache in cache.ts.
 */
import { mergeCatalog } from './merge.ts';
import type { GpRecord, Sat, SatcatRecord } from './types.ts';

const CELESTRAK = 'https://celestrak.org';

/** All active satellites. */
export const ACTIVE_GROUP = 'active';
/** The large debris clouds CelesTrak publishes as their own groups. */
export const DEBRIS_GROUPS = ['fengyun-1c-debris', 'cosmos-2251-debris', 'iridium-33-debris'] as const;

export class NotUpdatedError extends Error {}

/** Fetches a CelesTrak URL and parses the JSON array it returns. */
export type JsonFetcher = <T>(url: string, signal?: AbortSignal) => Promise<T>;

export const getJson: JsonFetcher = async <T>(url: string, signal?: AbortSignal): Promise<T> => {
  const res = await fetch(url, { signal });
  const text = await res.text();
  // 403 with this message means we already have the latest data for this group.
  if (res.status === 403 && /not updated/i.test(text)) throw new NotUpdatedError(text.trim());
  if (!res.ok) throw new Error(`CelesTrak ${res.status} for ${url}`);
  // CelesTrak answers some errors with a 200 and a plain-text message.
  if (!text.startsWith('[')) throw new Error(`CelesTrak returned no data for ${url}: ${text.slice(0, 80)}`);
  return JSON.parse(text) as T;
};

export const gpUrl = (group: string) => `${CELESTRAK}/NORAD/elements/gp.php?GROUP=${encodeURIComponent(group)}&FORMAT=json`;
export const satcatUrl = (group: string) =>
  `${CELESTRAK}/satcat/records.php?GROUP=${encodeURIComponent(group)}&FORMAT=json`;

export const fetchGp = (group: string, signal?: AbortSignal) => getJson<GpRecord[]>(gpUrl(group), signal);

export interface CatalogOptions {
  /**
   * Fail if any group fails. The snapshot script uses this so a flaky debris feed
   * never produces a snapshot without debris; the browser prefers a partial live catalog.
   */
  strict?: boolean;
}

/**
 * Fetch the full catalog the app shows: active satellites plus the major debris clouds.
 * Only the active group is required: if a debris feed fails (CelesTrak sometimes answers 500),
 * the live catalog is still far better than falling back to the bundled snapshot.
 */
export async function fetchLiveCatalog(
  signal?: AbortSignal,
  fetchJson: JsonFetcher = getJson,
  { strict = false }: CatalogOptions = {},
): Promise<Sat[]> {
  const groups = [ACTIVE_GROUP, ...DEBRIS_GROUPS];
  // If a required request fails, cancel the rest: the result will be thrown away anyway,
  // and each completed download counts against CelesTrak's once-per-update allowance.
  const ctrl = new AbortController();
  const all = signal ? AbortSignal.any([signal, ctrl.signal]) : ctrl.signal;
  const gpFor = (g: string, i: number) => {
    const req = fetchJson<GpRecord[]>(gpUrl(g), all);
    if (strict || i === 0) return req;
    return req.catch((err: unknown) => {
      console.warn(`Skipping ${g}: ${err instanceof Error ? err.message : String(err)}`);
      return [] as GpRecord[];
    });
  };
  const [gps, satcats] = await Promise.all([
    Promise.all(groups.map(gpFor)).catch((err: unknown) => {
      ctrl.abort();
      throw err;
    }),
    // Metadata is nice to have; a failed SATCAT request should not cost us the positions.
    Promise.all(groups.map((g) => fetchJson<SatcatRecord[]>(satcatUrl(g), all).catch(() => [] as SatcatRecord[]))),
  ]);
  const debrisIds = new Set(gps.slice(1).flat().map((r) => r.NORAD_CAT_ID));
  return mergeCatalog(gps.flat(), satcats.flat(), debrisIds);
}
