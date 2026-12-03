import { describe, expect, it } from 'vitest';
import { json2satrec, propagate } from 'satellite.js';
import { defaultFilters, isActive, matches, ORBIT_PRESETS, selectionMask, type Filters } from './filters.ts';
import { DEBRIS_GP, GEO_GP, ISS_GP, ISS_SATCAT } from './fixtures.ts';
import { mergeCatalog } from './merge.ts';
import { derivedOrbit, EARTH_RADIUS_KM, toOmm } from './orbit.ts';
import { decodeSnapshot, encodeSnapshot } from './snapshot.ts';

const sats = mergeCatalog([ISS_GP, GEO_GP, DEBRIS_GP, ISS_GP], [ISS_SATCAT], new Set([DEBRIS_GP.NORAD_CAT_ID]));
const [iss, geo, debris] = sats;

const withRanges = (ranges: Partial<Filters['ranges']>): Filters => {
  const f = defaultFilters();
  return { ...f, ranges: { ...f.ranges, ...ranges } };
};

describe('mergeCatalog', () => {
  it('joins SATCAT metadata and drops duplicate NORAD ids', () => {
    expect(sats).toHaveLength(3);
    expect(iss).toMatchObject({ id: 25544, owner: 'ISS', type: 'PAY', launch: '1998-11-20', apogee: 423, rcs: 399.0524 });
  });

  it('derives orbit figures when SATCAT has none', () => {
    expect(geo.owner).toBe('TBD');
    expect(geo.period).toBeCloseTo(1436, 0);
    expect(geo.apogee).toBeGreaterThan(35700);
    expect(geo.apogee).toBeLessThan(35900);
  });

  it('classifies debris by name or group', () => {
    expect(debris.type).toBe('DEB');
  });
});

describe('derivedOrbit', () => {
  it('matches the ISS SATCAT figures', () => {
    const d = derivedOrbit({ meanMotion: ISS_GP.MEAN_MOTION, ecc: ISS_GP.ECCENTRICITY });
    expect(d.period).toBeCloseTo(92.92, 1);
    expect(d.apogee).toBeGreaterThan(400);
    expect(d.perigee).toBeLessThan(430);
  });
});

describe('propagation', () => {
  it('puts the ISS about 400 km up', () => {
    const rec = json2satrec(toOmm(iss.id, iss.name, iss.cospar, iss.el));
    const p = propagate(rec, new Date('2026-12-03T06:00:00Z'))?.position;
    expect(p).toBeTruthy();
    const alt = Math.hypot(p!.x, p!.y, p!.z) - EARTH_RADIUS_KM;
    expect(alt).toBeGreaterThan(380);
    expect(alt).toBeLessThan(450);
  });
});

describe('filters', () => {
  it('highlights nothing when no filter is set', () => {
    expect(isActive(defaultFilters())).toBe(false);
    expect([...selectionMask(sats, defaultFilters())]).toEqual([0, 0, 0]);
  });

  it('filters by owner and type', () => {
    expect([...selectionMask(sats, { ...defaultFilters(), owner: 'ISS' })]).toEqual([1, 0, 0]);
    expect([...selectionMask(sats, { ...defaultFilters(), type: 'DEB' })]).toEqual([0, 0, 1]);
  });

  it('applies orbit-class presets', () => {
    const leo = withRanges(ORBIT_PRESETS.leo.ranges);
    const gso = withRanges(ORBIT_PRESETS.geostationary.ranges);
    expect(matches(iss, leo)).toBe(true);
    expect(matches(geo, leo)).toBe(false);
    expect(matches(geo, gso)).toBe(true);
    expect(matches(iss, gso)).toBe(false);
  });

  it('treats a range end at its slider limit as open-ended', () => {
    // Apogee above 10,000 km with the top left at the limit includes everything higher.
    expect(matches(geo, withRanges({ apogee: [10000, 600000] }))).toBe(true);
    expect(matches(iss, withRanges({ apogee: [10000, 600000] }))).toBe(false);
  });

  it('filters by launch year and excludes objects with no launch date', () => {
    const f = withRanges({ launchYear: [1990, 2005] });
    expect(matches(iss, f)).toBe(true);
    expect(matches(geo, f)).toBe(false);
  });

  it('filters by group ids and name prefix', () => {
    expect(matches(iss, { ...defaultFilters(), group: { label: 'x', ids: new Set([25544]) } })).toBe(true);
    expect(matches(geo, { ...defaultFilters(), group: { label: 'x', ids: new Set([25544]) } })).toBe(false);
    expect(matches(debris, { ...defaultFilters(), group: { label: 'x', namePrefix: 'FENGYUN' } })).toBe(true);
  });
});

describe('snapshot', () => {
  const groups = { stations: [25544], 'gps-ops': [24876, 28474] };
  const encoded = () => JSON.parse(JSON.stringify(encodeSnapshot(sats, '2026-12-03T00:00:00Z', groups)));

  it('round-trips the catalog', () => {
    const back = decodeSnapshot(encoded());
    expect(back.fetchedAt).toBe('2026-12-03T00:00:00Z');
    expect(back.sats).toHaveLength(3);
    expect(back.sats[0].el).toEqual(iss.el);
    expect(back.sats[0]).toMatchObject({ id: 25544, name: 'ISS (ZARYA)', owner: 'ISS', type: 'PAY', apogee: 423 });
  });

  it('round-trips the preset group lists', () => {
    expect(decodeSnapshot(encoded()).groups).toEqual(groups);
  });

  it('still reads version 1 files, which have no group lists', () => {
    const { groups: _, ...v1 } = { ...encoded(), version: 1 };
    const back = decodeSnapshot(v1);
    expect(back.sats).toHaveLength(3);
    expect(back.groups).toEqual({});
  });

  it('rejects unknown versions', () => {
    expect(() => decodeSnapshot({ ...encoded(), version: 99 })).toThrow(/version 99/);
  });
});
