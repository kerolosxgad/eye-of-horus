import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { Vector3 } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { LiveOrbits } from './live.ts';

const FLY_MS = 1400;
const TILT = (20 * Math.PI) / 180;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

interface Props {
  live: LiveOrbits;
  /** Object index to fly to; a new value (or the same with a new nonce) starts a flight. */
  flyTo: { index: number; nonce: number } | null;
}

/** Orbit controls around the Earth, plus a smooth camera flight towards a chosen object. */
export function CameraRig({ live, flyTo }: Props) {
  const camera = useThree((s) => s.camera);
  const controls = useRef<OrbitControlsImpl>(null);
  const flight = useRef<{ from: Vector3; to: Vector3; start: number } | null>(null);
  const aspect = useThree((s) => s.size.width / s.size.height);

  // On a portrait screen the vertical field of view is the wide one; back off so the globe fits across.
  useEffect(() => {
    if (aspect < 1) camera.position.setLength(Math.min(4.2 / aspect, 9));
    // Only on first layout: after that the camera belongs to the user.
  }, [camera]);

  useEffect(() => {
    if (!flyTo) return;
    const p = new Vector3();
    if (!live.positionAt(flyTo.index, p)) return;
    const k = flyTo.index * 3;
    const v = new Vector3(live.velocities[k], live.velocities[k + 1], live.velocities[k + 2]);
    const r = p.length();
    const distance = Math.max(r * 2.2, r + 2.2);
    // Look from above the orbit plane, so the orbit reads as an ellipse rather than a line.
    const normal = p.clone().cross(v).normalize();
    const dir = p.clone().normalize().multiplyScalar(Math.cos(TILT)).addScaledVector(normal, Math.sin(TILT)).normalize();
    flight.current = { from: camera.position.clone(), to: dir.multiplyScalar(distance), start: performance.now() };
  }, [flyTo, live, camera]);

  useFrame(() => {
    const f = flight.current;
    if (!f) return;
    const t = Math.min((performance.now() - f.start) / FLY_MS, 1);
    const k = ease(t);
    // Interpolate direction and distance separately so the path arcs around the Earth.
    const dir = f.from.clone().normalize().lerp(f.to.clone().normalize(), k).normalize();
    const dist = f.from.length() + (f.to.length() - f.from.length()) * k;
    camera.position.copy(dir.multiplyScalar(dist));
    controls.current?.update();
    if (t >= 1) flight.current = null;
  });

  return (
    <OrbitControls
      ref={controls}
      enablePan={false}
      enableDamping
      dampingFactor={0.08}
      rotateSpeed={0.5}
      zoomSpeed={0.8}
      minDistance={1.25}
      maxDistance={80}
      onStart={() => (flight.current = null)}
    />
  );
}
