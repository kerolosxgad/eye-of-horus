import { GEOSYNC_KM, LOW_ORBIT_KM } from './orbit.ts';
import type { ObjectType, Sat } from './types.ts';

export type RangeKey = 'launchYear' | 'period' | 'inclination' | 'apogee' | 'perigee';
export type Range = readonly [number, number];

export interface RangeSpec {
  label: string;
  unit: string;
  /**
   * Values at evenly spaced slider stops. The slider is piecewise linear between them,
   * so wide ranges (perigee from 0 to 500,000 km) keep useful resolution near the low end.
   */
  stops: readonly number[];
  step: number;
}

const THIS_YEAR = new Date().getUTCFullYear();

export const RANGES: Record<RangeKey, RangeSpec> = {
  launchYear: { label: 'Launch year', unit: '', stops: [1957, 1980, 2000, 2015, THIS_YEAR], step: 1 },
  period: { label: 'Period', unit: 'min', stops: [0, 90, 120, 600, 1500, 60000], step: 1 },
  inclination: { label: 'Inclination', unit: '°', stops: [0, 30, 60, 90, 120, 180], step: 0.5 },
  apogee: { label: 'Apogee', unit: 'km', stops: [0, 500, 2000, 10000, 40000, 600000], step: 1 },
  perigee: { label: 'Perigee', unit: 'km', stops: [0, 500, 2000, 10000, 40000, 600000], step: 1 },
};

export const RANGE_KEYS = Object.keys(RANGES) as RangeKey[];

export const fullRange = (k: RangeKey): Range => {
  const s = RANGES[k].stops;
  return [s[0], s[s.length - 1]];
};

/** A named subset of objects, e.g. "GPS" (by NORAD id) or "Starlink" (by name). */
export interface GroupFilter {
  label: string;
  ids?: ReadonlySet<number>;
  namePrefix?: string;
}

export interface Filters {
  owner: string | null;
  type: ObjectType | null;
  group: GroupFilter | null;
  ranges: Record<RangeKey, Range>;
}

export function defaultFilters(): Filters {
  return {
    owner: null,
    type: null,
    group: null,
    ranges: Object.fromEntries(RANGE_KEYS.map((k) => [k, fullRange(k)])) as Record<RangeKey, Range>,
  };
}

/** True when any filter narrows the catalog. With nothing active, nothing is highlighted. */
export function isActive(f: Filters): boolean {
  if (f.owner || f.type || f.group) return true;
  return RANGE_KEYS.some((k) => {
    const [lo, hi] = fullRange(k);
    return f.ranges[k][0] !== lo || f.ranges[k][1] !== hi;
  });
}

export function satValue(s: Sat, k: RangeKey): number | null {
  if (k === 'launchYear') return s.launch ? Number(s.launch.slice(0, 4)) : null;
  return s[k];
}

/** Whether one object passes the filters. A range end left at its slider limit is open-ended. */
export function matches(s: Sat, f: Filters): boolean {
  if (f.owner && s.owner !== f.owner) return false;
  if (f.type && s.type !== f.type) return false;
  if (f.group) {
    if (f.group.ids && !f.group.ids.has(s.id)) return false;
    if (f.group.namePrefix && !s.name.startsWith(f.group.namePrefix)) return false;
  }
  for (const k of RANGE_KEYS) {
    const [lo, hi] = f.ranges[k];
    const [min, max] = fullRange(k);
    if (lo === min && hi === max) continue;
    const v = satValue(s, k);
    if (v === null) return false;
    if (lo !== min && v < lo) return false;
    if (hi !== max && v > hi) return false;
  }
  return true;
}

/** 1 for each object that matches, 0 otherwise. All zeros when no filter is active. */
export function selectionMask(sats: readonly Sat[], f: Filters): Uint8Array {
  const mask = new Uint8Array(sats.length);
  if (!isActive(f)) return mask;
  for (let i = 0; i < sats.length; i++) if (matches(sats[i], f)) mask[i] = 1;
  return mask;
}

/* Orbit classes, by altitude in km above the surface. */
const GEO_LO = Math.round(GEOSYNC_KM * 0.98);
const GEO_HI = Math.round(GEOSYNC_KM * 1.02);

export const ORBIT_PRESETS: Record<string, { label: string; ranges: Partial<Record<RangeKey, Range>> }> = {
  leo: { label: 'Low Earth orbit', ranges: { apogee: [0, LOW_ORBIT_KM], perigee: [0, LOW_ORBIT_KM] } },
  meo: { label: 'Medium Earth orbit', ranges: { apogee: [LOW_ORBIT_KM, GEO_LO], perigee: [LOW_ORBIT_KM, GEO_LO] } },
  geosync: { label: 'Geosynchronous', ranges: { apogee: [GEO_LO, GEO_HI], perigee: [GEO_LO, GEO_HI] } },
  geostationary: {
    label: 'Geostationary',
    ranges: { apogee: [GEO_LO, GEO_HI], perigee: [GEO_LO, GEO_HI], inclination: [0, 1] },
  },
  heo: { label: 'High Earth orbit', ranges: { apogee: [GEO_HI, 600000], perigee: [GEO_HI, 600000] } },
};
