import { useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { Matrix4, Vector3, type Camera } from 'three';
import type { LiveOrbits } from './live.ts';

const PICK_RADIUS_PX = 10;
const CLICK_SLOP_PX = 5;

/** Does the segment from the camera to the point pass through the Earth (radius 1)? */
function hiddenByEarth(cam: Vector3, p: Vector3): boolean {
  const dx = p.x - cam.x,
    dy = p.y - cam.y,
    dz = p.z - cam.z;
  const a = dx * dx + dy * dy + dz * dz;
  const b = 2 * (cam.x * dx + cam.y * dy + cam.z * dz);
  const c = cam.lengthSq() - 1;
  const disc = b * b - 4 * a * c;
  if (disc <= 0) return false;
  const t = (-b - Math.sqrt(disc)) / (2 * a);
  return t > 0 && t < 1;
}

const viewProj = new Matrix4();
const tmp = new Vector3();

/** Nearest visible object to a screen point, in screen space, or null. */
function pick(live: LiveOrbits, camera: Camera, x: number, y: number, width: number, height: number): number | null {
  if (!live.ready) return null;
  viewProj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const e = viewProj.elements;
  const p = live.positions;
  const v = live.velocities;
  const dt = live.dt();
  const n = p.length / 3;
  const candidates: [number, number][] = [];
  for (let i = 0; i < n; i++) {
    const k = i * 3;
    const px = p[k] + v[k] * dt;
    const py = p[k + 1] + v[k + 1] * dt;
    const pz = p[k + 2] + v[k + 2] * dt;
    if (px === 0 && py === 0 && pz === 0) continue;
    const w = e[3] * px + e[7] * py + e[11] * pz + e[15];
    if (w <= 0) continue;
    const sx = ((e[0] * px + e[4] * py + e[8] * pz + e[12]) / w + 1) * 0.5 * width;
    const sy = (1 - (e[1] * px + e[5] * py + e[9] * pz + e[13]) / w) * 0.5 * height;
    const d2 = (sx - x) ** 2 + (sy - y) ** 2;
    if (d2 <= PICK_RADIUS_PX ** 2) candidates.push([d2, i]);
  }
  candidates.sort((a, b) => a[0] - b[0]);
  for (const [, i] of candidates) {
    live.positionAt(i, tmp);
    if (!hiddenByEarth(camera.position, tmp)) return i;
  }
  return null;
}

interface Props {
  live: LiveOrbits;
  onHover: (index: number | null, x: number, y: number) => void;
  onSelect: (index: number | null) => void;
}

/** Hover and click picking for the point cloud. Drags (orbiting the camera) are not clicks. */
export function Picker({ live, onHover, onSelect }: Props) {
  const camera = useThree((s) => s.camera);
  const el = useThree((s) => s.gl.domElement);
  const handlers = useRef({ onHover, onSelect });
  handlers.current = { onHover, onSelect };

  useEffect(() => {
    let frame = 0;
    let down: { x: number; y: number } | null = null;
    let last: PointerEvent | null = null;

    const at = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      return pick(live, camera, e.clientX - r.left, e.clientY - r.top, r.width, r.height);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return; // no hover on touch screens
      last = e;
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!last || down) return;
        handlers.current.onHover(at(last), last.clientX, last.clientY);
      });
    };
    const pointerDown = (e: PointerEvent) => {
      down = { x: e.clientX, y: e.clientY };
    };
    const pointerUp = (e: PointerEvent) => {
      const start = down;
      down = null;
      if (!start || Math.hypot(e.clientX - start.x, e.clientY - start.y) > CLICK_SLOP_PX) return;
      handlers.current.onSelect(at(e));
    };
    const leave = () => handlers.current.onHover(null, 0, 0);

    el.style.cursor = 'grab';
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerdown', pointerDown);
    el.addEventListener('pointerup', pointerUp);
    el.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerdown', pointerDown);
      el.removeEventListener('pointerup', pointerUp);
      el.removeEventListener('pointerleave', leave);
    };
  }, [el, camera, live]);

  return null;
}
