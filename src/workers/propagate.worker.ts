/// <reference lib="webworker" />
/**
 * Propagates every object with SGP4 once a second, off the main thread.
 * Posts scene-space positions and velocities; the vertex shader extrapolates between ticks
 * (position + velocity * dt), so motion stays smooth without propagating every frame.
 */
import { gstime, json2satrec, propagate, type SatRec } from 'satellite.js';
import { toOmm } from '../data/orbit.ts';
import { eciToScene, KM_TO_UNITS } from '../scene/frame.ts';
import type { Elements } from '../data/types.ts';

export interface InitMessage {
  type: 'init';
  sats: { id: number; name: string; cospar: string; el: Elements }[];
}

export interface TickMessage {
  type: 'tick';
  /** Epoch milliseconds the positions are valid for. */
  time: number;
  /** Greenwich mean sidereal time in radians, for rotating the Earth. */
  gmst: number;
  /** xyz per object, in scene units; (0, 0, 0), hidden inside the Earth, when SGP4 fails. */
  positions: Float32Array;
  /** xyz per object, in scene units per second. */
  velocities: Float32Array;
}

const TICK_MS = 1000;

let satrecs: (SatRec | null)[] = [];
let timer: ReturnType<typeof setInterval> | undefined;

function tick() {
  const now = Date.now();
  const date = new Date(now);
  const n = satrecs.length;
  const positions = new Float32Array(n * 3);
  const velocities = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const rec = satrecs[i];
    const pv = rec ? propagate(rec, date) : null;
    const p = pv?.position;
    const v = pv?.velocity;
    if (!p || !v || !Number.isFinite(p.x) || !Number.isFinite(p.y) || !Number.isFinite(p.z)) {
      continue; // left at the origin, where the Earth hides it
    }
    eciToScene(p.x, p.y, p.z, positions, i * 3);
    eciToScene(v.x, v.y, v.z, velocities, i * 3, KM_TO_UNITS);
  }
  const msg: TickMessage = { type: 'tick', time: now, gmst: gstime(date), positions, velocities };
  postMessage(msg, [positions.buffer, velocities.buffer]);
}

addEventListener('message', (e: MessageEvent<InitMessage>) => {
  if (e.data.type !== 'init') return;
  satrecs = e.data.sats.map((s) => {
    try {
      return json2satrec(toOmm(s.id, s.name, s.cospar, s.el));
    } catch {
      return null;
    }
  });
  clearInterval(timer);
  tick();
  timer = setInterval(tick, TICK_MS);
});
