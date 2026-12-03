/**
 * Refresh the bundled fallback catalog (public/data/snapshot.json) from CelesTrak.
 * The app only uses it when the live CelesTrak request fails.
 *
 *   npm run snapshot
 *
 * CelesTrak refuses (403) to resend data that has not changed since your last download,
 * so raw responses are kept in .cache/celestrak/ and reused in that case.
 *
 * The snapshot also carries the NORAD ids of the groups behind the constellation presets
 * (GROUP_PRESETS), so those work offline too.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { GROUP_PRESETS } from '../src/data/presets.ts';
import { encodeSnapshot, type Snapshot } from '../src/data/snapshot.ts';
import { fetchLiveCatalog, getJson, gpUrl, NotUpdatedError, type JsonFetcher } from '../src/data/source.ts';
import type { GpRecord } from '../src/data/types.ts';

const root = new URL('../', import.meta.url);
const out = fileURLToPath(new URL('public/data/snapshot.json', root));
const cacheDir = fileURLToPath(new URL('.cache/celestrak/', root));

const cachedFetch: JsonFetcher = async <T>(url: string, signal?: AbortSignal): Promise<T> => {
  const file = cacheDir + new URL(url).search.replace(/[^\w-]+/g, '_') + (url.includes('satcat') ? '.satcat' : '.gp') + '.json';
  try {
    const data = await getJson<T>(url, signal);
    await writeFile(file, JSON.stringify(data));
    return data;
  } catch (err) {
    if (!(err instanceof NotUpdatedError)) throw err;
    console.log(`Unchanged since last download, using cached copy: ${url}`);
    return JSON.parse(await readFile(file, 'utf8')) as T;
  }
};

await mkdir(cacheDir, { recursive: true });
const sats = await fetchLiveCatalog(AbortSignal.timeout(180_000), cachedFetch, { strict: true });

// A failed group list should not cost us the catalog refresh: keep the previous list instead.
const previous = await readFile(out, 'utf8')
  .then((text) => (JSON.parse(text) as Snapshot).groups ?? {})
  .catch(() => ({}) as Record<string, number[]>);
const groups: Record<string, number[]> = {};
for (const group of new Set(GROUP_PRESETS.flatMap((p) => (p.group ? [p.group] : [])))) {
  try {
    const records = await cachedFetch<GpRecord[]>(gpUrl(group), AbortSignal.timeout(60_000));
    groups[group] = records.map((r) => r.NORAD_CAT_ID).sort((a, b) => a - b);
  } catch (err) {
    console.warn(`Could not fetch group ${group}${previous[group] ? ', keeping the previous list' : ''}:`, err);
    if (previous[group]) groups[group] = previous[group];
  }
}

const json = JSON.stringify(encodeSnapshot(sats, new Date().toISOString(), groups));
await writeFile(out, json);
const groupSummary = Object.entries(groups).map(([g, ids]) => `${g} ${ids.length}`).join(', ');
console.log(`Wrote ${sats.length} objects and groups (${groupSummary}), ${(json.length / 1e6).toFixed(1)} MB, to ${out}`);
