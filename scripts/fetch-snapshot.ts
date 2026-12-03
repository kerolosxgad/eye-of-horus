/**
 * Refresh the bundled fallback catalog (public/data/snapshot.json) from CelesTrak.
 * The app only uses it when the live CelesTrak request fails.
 *
 *   npm run snapshot
 *
 * CelesTrak refuses (403) to resend data that has not changed since your last download,
 * so raw responses are kept in .cache/celestrak/ and reused in that case.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { encodeSnapshot } from '../src/data/snapshot.ts';
import { fetchLiveCatalog, getJson, NotUpdatedError, type JsonFetcher } from '../src/data/source.ts';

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
const sats = await fetchLiveCatalog(AbortSignal.timeout(180_000), cachedFetch);
const json = JSON.stringify(encodeSnapshot(sats, new Date().toISOString()));
await writeFile(out, json);
console.log(`Wrote ${sats.length} objects (${(json.length / 1e6).toFixed(1)} MB) to ${out}`);
