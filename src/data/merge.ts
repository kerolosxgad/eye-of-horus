import { derivedOrbit } from './orbit.ts';
import type { GpRecord, ObjectType, Sat, SatcatRecord } from './types.ts';

function objectType(satcatType: string | undefined, name: string, fromDebrisGroup: boolean): ObjectType {
  if (satcatType === 'PAY' || satcatType === 'R/B' || satcatType === 'DEB') return satcatType;
  if (/\bDEB\b/.test(name)) return 'DEB';
  if (/\bR\/B\b/.test(name)) return 'R/B';
  if (fromDebrisGroup) return 'DEB';
  return satcatType === 'UNK' ? 'UNK' : 'PAY';
}

const num = (v: number | null | undefined): v is number => typeof v === 'number' && Number.isFinite(v);

/**
 * Join orbital elements (GP) with catalog metadata (SATCAT) on NORAD id.
 * Every GP record becomes one Sat; SATCAT fills in owner, type and launch date when it has them,
 * and orbit figures it lacks are derived from the elements.
 */
export function mergeCatalog(gp: GpRecord[], satcat: SatcatRecord[], debrisIds: Set<number> = new Set()): Sat[] {
  const meta = new Map<number, SatcatRecord>();
  for (const r of satcat) meta.set(r.NORAD_CAT_ID, r);

  const seen = new Set<number>();
  const sats: Sat[] = [];
  for (const g of gp) {
    if (seen.has(g.NORAD_CAT_ID) || !num(g.MEAN_MOTION) || g.MEAN_MOTION <= 0) continue;
    seen.add(g.NORAD_CAT_ID);
    const m = meta.get(g.NORAD_CAT_ID);
    const el = {
      epoch: g.EPOCH,
      meanMotion: g.MEAN_MOTION,
      ecc: g.ECCENTRICITY,
      inc: g.INCLINATION,
      raan: g.RA_OF_ASC_NODE,
      argp: g.ARG_OF_PERICENTER,
      meanAnomaly: g.MEAN_ANOMALY,
      bstar: g.BSTAR,
      ndot: g.MEAN_MOTION_DOT,
      nddot: g.MEAN_MOTION_DDOT,
    };
    const d = derivedOrbit(el);
    sats.push({
      id: g.NORAD_CAT_ID,
      name: g.OBJECT_NAME,
      cospar: g.OBJECT_ID,
      owner: m?.OWNER || 'TBD',
      type: objectType(m?.OBJECT_TYPE, g.OBJECT_NAME, debrisIds.has(g.NORAD_CAT_ID)),
      launch: m?.LAUNCH_DATE || null,
      period: num(m?.PERIOD) ? m.PERIOD : d.period,
      inclination: num(m?.INCLINATION) ? m.INCLINATION : g.INCLINATION,
      apogee: num(m?.APOGEE) ? m.APOGEE : d.apogee,
      perigee: num(m?.PERIGEE) ? m.PERIGEE : d.perigee,
      rcs: num(m?.RCS) ? m.RCS : null,
      el,
    });
  }
  return sats;
}
