import { describe, expect, it } from 'vitest';
import { RANGES } from '../data/filters.ts';
import { mergeCatalog } from '../data/merge.ts';
import { DEBRIS_GP, GEO_GP, ISS_GP, ISS_SATCAT } from '../data/fixtures.ts';
import { toPos, toValue } from './RangeSlider.tsx';
import { searchSats } from './Search.tsx';

describe('range slider scale', () => {
  it('maps stops to evenly spaced positions and back', () => {
    const spec = RANGES.apogee;
    expect(toPos(0, spec)).toBe(0);
    expect(toPos(2000, spec)).toBe(400);
    expect(toPos(600000, spec)).toBe(1000);
    for (const v of [0, 250, 2000, 7000, 35786, 600000]) expect(toValue(toPos(v, spec), spec)).toBeCloseTo(v, -2);
  });
});

describe('search', () => {
  const sats = mergeCatalog([GEO_GP, DEBRIS_GP, ISS_GP], [ISS_SATCAT]);
  it('finds by name and NORAD id', () => {
    expect(searchSats(sats, 'iss').map((i) => sats[i].id)).toEqual([25544]);
    expect(searchSats(sats, '25544').map((i) => sats[i].id)).toEqual([25544]);
    expect(searchSats(sats, 'x')).toEqual([]);
  });
});
