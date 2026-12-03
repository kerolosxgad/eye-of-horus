import { describe, expect, it } from 'vitest';
import { DEBRIS_GP, ISS_GP } from './fixtures.ts';
import { fetchLiveCatalog, type JsonFetcher } from './source.ts';

/** A fake CelesTrak: GP answers per group, SATCAT always empty; listed groups fail with a 500. */
function fakeCelestrak(failing: string[]): JsonFetcher {
  return async <T>(url: string) => {
    const group = new URL(url).searchParams.get('GROUP') ?? '';
    if (failing.includes(group)) throw new Error(`CelesTrak 500 for ${url}`);
    if (url.includes('satcat')) return [] as T;
    return (group === 'active' ? [ISS_GP] : group === 'fengyun-1c-debris' ? [DEBRIS_GP] : []) as T;
  };
}

describe('fetchLiveCatalog', () => {
  it('keeps the live catalog when a debris feed fails', async () => {
    const sats = await fetchLiveCatalog(undefined, fakeCelestrak(['fengyun-1c-debris']));
    expect(sats.map((s) => s.id)).toEqual([25544]);
  });

  it('fails when the active feed fails', async () => {
    await expect(fetchLiveCatalog(undefined, fakeCelestrak(['active']))).rejects.toThrow('500');
  });

  it('fails on any feed in strict mode', async () => {
    await expect(fetchLiveCatalog(undefined, fakeCelestrak(['iridium-33-debris']), { strict: true })).rejects.toThrow();
  });

  it('marks debris-group members as debris', async () => {
    const sats = await fetchLiveCatalog(undefined, fakeCelestrak([]));
    expect(sats.find((s) => s.id === DEBRIS_GP.NORAD_CAT_ID)?.type).toBe('DEB');
  });
});
