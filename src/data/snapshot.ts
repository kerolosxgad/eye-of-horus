/**
 * A compact, row-based encoding of the catalog, used for the committed fallback snapshot.
 * Field order is fixed by Row; bump VERSION if the format changes.
 *
 * Version 2 adds `groups`: the NORAD ids of the CelesTrak groups behind the constellation
 * presets, so those work when CelesTrak refuses the request. Version 1 files (which a
 * service worker may still serve from its cache) decode with no groups.
 */
import type { ObjectType, Sat } from './types.ts';

const VERSION = 2;

type Row = [
  id: number,
  name: string,
  cospar: string,
  owner: string,
  type: ObjectType,
  launch: string | null,
  period: number,
  inclination: number,
  apogee: number,
  perigee: number,
  rcs: number | null,
  epoch: string,
  meanMotion: number,
  ecc: number,
  inc: number,
  raan: number,
  argp: number,
  meanAnomaly: number,
  bstar: number,
  ndot: number,
  nddot: number,
];

export interface Snapshot {
  version: number;
  fetchedAt: string;
  rows: Row[];
  /** CelesTrak group name → NORAD ids (version 2+). */
  groups?: Record<string, number[]>;
}

export interface DecodedSnapshot {
  fetchedAt: string;
  sats: Sat[];
  groups: Record<string, number[]>;
}

const round = (v: number, places: number) => Math.round(v * 10 ** places) / 10 ** places;

export function encodeSnapshot(sats: Sat[], fetchedAt: string, groups: Record<string, number[]> = {}): Snapshot {
  return {
    version: VERSION,
    fetchedAt,
    groups,
    rows: sats.map((s) => [
      s.id,
      s.name,
      s.cospar,
      s.owner,
      s.type,
      s.launch,
      round(s.period, 2),
      round(s.inclination, 2),
      Math.round(s.apogee),
      Math.round(s.perigee),
      s.rcs === null ? null : round(s.rcs, 3),
      s.el.epoch,
      s.el.meanMotion,
      s.el.ecc,
      s.el.inc,
      s.el.raan,
      s.el.argp,
      s.el.meanAnomaly,
      s.el.bstar,
      s.el.ndot,
      s.el.nddot,
    ]),
  };
}

export function decodeSnapshot(snap: Snapshot): DecodedSnapshot {
  if (snap.version !== 1 && snap.version !== VERSION) throw new Error(`Unsupported snapshot version ${snap.version}`);
  return { fetchedAt: snap.fetchedAt, sats: decodeRows(snap.rows), groups: snap.groups ?? {} };
}

function decodeRows(rows: Row[]): Sat[] {
  return rows.map((r) => ({
    id: r[0],
    name: r[1],
    cospar: r[2],
    owner: r[3],
    type: r[4],
    launch: r[5],
    period: r[6],
    inclination: r[7],
    apogee: r[8],
    perigee: r[9],
    rcs: r[10],
    el: {
      epoch: r[11],
      meanMotion: r[12],
      ecc: r[13],
      inc: r[14],
      raan: r[15],
      argp: r[16],
      meanAnomaly: r[17],
      bstar: r[18],
      ndot: r[19],
      nddot: r[20],
    },
  }));
}
