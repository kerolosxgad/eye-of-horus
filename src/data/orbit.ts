import type { Elements } from './types.ts';

/** Earth's equatorial radius in km (WGS-72, as used by SGP4). */
export const EARTH_RADIUS_KM = 6378.135;
/** Earth's gravitational parameter in km³/s². */
const MU = 398600.8;

export const LOW_ORBIT_KM = 2000;
export const GEOSYNC_KM = 35786;

/** Orbital period (minutes), apogee and perigee (km above the surface) from mean elements. */
export function derivedOrbit(el: Pick<Elements, 'meanMotion' | 'ecc'>) {
  const period = 1440 / el.meanMotion;
  const n = (el.meanMotion * 2 * Math.PI) / 86400; // rad/s
  const a = Math.cbrt(MU / (n * n));
  return {
    period,
    apogee: a * (1 + el.ecc) - EARTH_RADIUS_KM,
    perigee: a * (1 - el.ecc) - EARTH_RADIUS_KM,
  };
}

/** The OMM object satellite.js's json2satrec expects. */
export function toOmm(id: number, name: string, cospar: string, el: Elements) {
  return {
    OBJECT_NAME: name,
    OBJECT_ID: cospar,
    NORAD_CAT_ID: id,
    EPOCH: el.epoch,
    MEAN_MOTION: el.meanMotion,
    ECCENTRICITY: el.ecc,
    INCLINATION: el.inc,
    RA_OF_ASC_NODE: el.raan,
    ARG_OF_PERICENTER: el.argp,
    MEAN_ANOMALY: el.meanAnomaly,
    BSTAR: el.bstar,
    MEAN_MOTION_DOT: el.ndot,
    MEAN_MOTION_DDOT: el.nddot,
    ELEMENT_SET_NO: 999,
    EPHEMERIS_TYPE: 0 as const,
    CLASSIFICATION_TYPE: 'U' as const,
  };
}
