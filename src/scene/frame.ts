/**
 * Everything in the scene is drawn in the inertial (ECI/TEME) frame: satellites, orbit paths
 * and the Sun. Only the Earth mesh rotates, by Greenwich sidereal time. In that frame an orbit
 * is a closed ellipse; in an Earth-fixed frame it would smear into a spiral.
 *
 * three.js is y-up and ECI is z-up, so ECI (x, y, z) maps to scene (x, z, -y).
 * One scene unit is one Earth radius.
 */
import { EARTH_RADIUS_KM } from '../data/orbit.ts';

export const KM_TO_UNITS = 1 / EARTH_RADIUS_KM;

export function eciToScene(x: number, y: number, z: number, out: Float32Array | number[], offset = 0, scale = KM_TO_UNITS) {
  out[offset] = x * scale;
  out[offset + 1] = z * scale;
  out[offset + 2] = -y * scale;
}
