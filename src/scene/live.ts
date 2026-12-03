import type { Vector3 } from 'three';
import type { TickMessage } from '../workers/propagate.worker.ts';

/**
 * The latest positions from the propagation worker. Mutable and outside React state:
 * it changes every second and is read every frame.
 */
export class LiveOrbits {
  time = 0;
  positions: Float32Array = new Float32Array(0);
  velocities: Float32Array = new Float32Array(0);
  version = 0;

  apply(msg: TickMessage) {
    this.time = msg.time;
    this.positions = msg.positions;
    this.velocities = msg.velocities;
    this.version++;
  }

  get ready() {
    return this.version > 0;
  }

  /** Seconds between the last tick and `now`, used to extrapolate along the velocity. */
  dt(now = Date.now()) {
    return (now - this.time) / 1000;
  }

  /** Object i's position at `now`, extrapolated from the last tick. False if it has none. */
  positionAt(i: number, out: Vector3, now = Date.now()): boolean {
    const p = this.positions;
    const v = this.velocities;
    const k = i * 3;
    if (k + 2 >= p.length || (p[k] === 0 && p[k + 1] === 0 && p[k + 2] === 0)) return false;
    const dt = this.dt(now);
    out.set(p[k] + v[k] * dt, p[k + 1] + v[k + 1] * dt, p[k + 2] + v[k + 2] * dt);
    return true;
  }
}
