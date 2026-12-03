/** One general-perturbations (GP) element set, as CelesTrak returns it in OMM JSON form. */
export interface GpRecord {
  OBJECT_NAME: string;
  OBJECT_ID: string;
  NORAD_CAT_ID: number;
  EPOCH: string;
  MEAN_MOTION: number;
  ECCENTRICITY: number;
  INCLINATION: number;
  RA_OF_ASC_NODE: number;
  ARG_OF_PERICENTER: number;
  MEAN_ANOMALY: number;
  BSTAR: number;
  MEAN_MOTION_DOT: number;
  MEAN_MOTION_DDOT: number;
  ELEMENT_SET_NO?: number;
  REV_AT_EPOCH?: number;
  EPHEMERIS_TYPE?: number;
  CLASSIFICATION_TYPE?: string;
}

/** One SATCAT (satellite catalog) record from CelesTrak. Numeric fields may be null. */
export interface SatcatRecord {
  NORAD_CAT_ID: number;
  OBJECT_NAME: string;
  OBJECT_ID: string;
  OBJECT_TYPE: string;
  OWNER: string;
  LAUNCH_DATE: string | null;
  PERIOD: number | null;
  INCLINATION: number | null;
  APOGEE: number | null;
  PERIGEE: number | null;
  RCS: number | null;
}

export type ObjectType = 'PAY' | 'R/B' | 'DEB' | 'UNK';

/** The orbital elements needed to rebuild an SGP4 satrec. */
export interface Elements {
  epoch: string;
  meanMotion: number;
  ecc: number;
  inc: number;
  raan: number;
  argp: number;
  meanAnomaly: number;
  bstar: number;
  ndot: number;
  nddot: number;
}

/** A tracked object, with everything the app shows and filters on. */
export interface Sat {
  id: number;
  name: string;
  cospar: string;
  owner: string;
  type: ObjectType;
  /** ISO date (YYYY-MM-DD) or null when unknown. */
  launch: string | null;
  /** Minutes. */
  period: number;
  /** Degrees. */
  inclination: number;
  /** Kilometres above the surface. */
  apogee: number;
  perigee: number;
  /** Radar cross-section in m², or null when CelesTrak has none. */
  rcs: number | null;
  el: Elements;
}

export type DataSource = 'live' | 'cache' | 'snapshot';

export interface Catalog {
  sats: Sat[];
  /** When the data was fetched from CelesTrak (ISO). */
  fetchedAt: string;
  source: DataSource;
}
