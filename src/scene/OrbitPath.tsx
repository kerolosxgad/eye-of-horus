import { Line } from '@react-three/drei';
import { useMemo } from 'react';
import { json2satrec, propagate } from 'satellite.js';
import { toOmm } from '../data/orbit.ts';
import type { Sat } from '../data/types.ts';
import { eciToScene } from './frame.ts';

const SEGMENTS = 360;

/** Points along one full orbit, starting now, in scene coordinates (inertial frame). */
export function orbitPoints(sat: Sat, start = Date.now()): [number, number, number][] {
  const rec = json2satrec(toOmm(sat.id, sat.name, sat.cospar, sat.el));
  const periodMs = (1440 / sat.el.meanMotion) * 60_000;
  const pts: [number, number, number][] = [];
  const out = [0, 0, 0];
  for (let i = 0; i <= SEGMENTS; i++) {
    const p = propagate(rec, new Date(start + (periodMs * i) / SEGMENTS))?.position;
    if (!p || !Number.isFinite(p.x)) continue;
    eciToScene(p.x, p.y, p.z, out);
    pts.push([out[0], out[1], out[2]]);
  }
  return pts;
}

/** The selected object's orbit. In the inertial frame this is a closed ellipse. */
export function OrbitPath({ sat }: { sat: Sat }) {
  const points = useMemo(() => orbitPoints(sat), [sat]);
  if (points.length < 2) return null;
  return <Line points={points} color="#3fd8ff" lineWidth={1.6} transparent opacity={0.85} renderOrder={1} />;
}
