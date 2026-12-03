import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import { BufferAttribute, BufferGeometry, ShaderMaterial, Sphere, Vector3 } from 'three';
import type { Sat } from '../data/types.ts';
import type { LiveOrbits } from './live.ts';

/** Point colours (linear RGB) and sizes (px) for each state. */
const STYLE = {
  PAY: { color: [0.72, 0.8, 1.0], size: 1.5 },
  'R/B': { color: [0.6, 0.6, 0.66], size: 1.6 },
  DEB: { color: [1.0, 0.34, 0.28], size: 1.3 },
  UNK: { color: [0.6, 0.6, 0.66], size: 1.4 },
  match: { color: [1.0, 0.66, 0.2], size: 2.6 },
  dimmed: { color: [0.2, 0.24, 0.32], size: 1.1 },
  focus: { color: [0.25, 0.9, 1.0], size: 8 },
} as const;

const vertexShader = /* glsl */ `
  attribute vec3 velocity;
  attribute vec3 color;
  attribute float size;
  uniform float uDt;
  uniform float uPixelRatio;
  varying vec3 vColor;
  void main() {
    vec3 p = position + velocity * uDt;
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    // Grow a little as the camera closes in, within limits.
    float zoom = clamp(4.0 / -mv.z, 0.9, 3.0);
    gl_PointSize = size * zoom * uPixelRatio;
    vColor = color;
  }
`;

const fragmentShader = /* glsl */ `
  varying vec3 vColor;
  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5) discard;
    float a = smoothstep(0.5, 0.2, r) * 0.9;
    gl_FragColor = vec4(vColor, a);
    #include <colorspace_fragment>
  }
`;

interface Props {
  sats: readonly Sat[];
  live: LiveOrbits;
  /** 1 for objects matching the filters; all zero when no filter is active. */
  mask: Uint8Array;
  filtering: boolean;
  hovered: number | null;
  selected: number | null;
}

/** All tracked objects as one GPU point cloud, moved by the worker and extrapolated per frame. */
export function SatellitePoints({ sats, live, mask, filtering, hovered, selected }: Props) {
  const n = sats.length;
  const pixelRatio = useThree((s) => s.viewport.dpr);
  const seen = useRef(-1);

  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('velocity', new BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('color', new BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('size', new BufferAttribute(new Float32Array(n), 1));
    // Positions change constantly; a generous fixed bound keeps the cloud from being culled.
    g.boundingSphere = new Sphere(new Vector3(), 1000);
    return g;
  }, [n]);
  useEffect(() => () => geometry.dispose(), [geometry]);

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: { uDt: { value: 0 }, uPixelRatio: { value: 1 } },
        transparent: true,
        depthWrite: false,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);

  // Colours and sizes follow the filters, hover and selection.
  useEffect(() => {
    const color = geometry.getAttribute('color') as BufferAttribute;
    const size = geometry.getAttribute('size') as BufferAttribute;
    const c = color.array as Float32Array;
    const s = size.array as Float32Array;
    for (let i = 0; i < n; i++) {
      const style =
        i === selected || i === hovered
          ? STYLE.focus
          : filtering
            ? mask[i]
              ? STYLE.match
              : STYLE.dimmed
            : STYLE[sats[i].type];
      c[i * 3] = style.color[0];
      c[i * 3 + 1] = style.color[1];
      c[i * 3 + 2] = style.color[2];
      s[i] = style.size;
    }
    color.needsUpdate = true;
    size.needsUpdate = true;
  }, [geometry, sats, n, mask, filtering, hovered, selected]);

  useFrame(() => {
    if (live.version !== seen.current && live.positions.length === n * 3) {
      seen.current = live.version;
      const pos = geometry.getAttribute('position') as BufferAttribute;
      const vel = geometry.getAttribute('velocity') as BufferAttribute;
      (pos.array as Float32Array).set(live.positions);
      (vel.array as Float32Array).set(live.velocities);
      pos.needsUpdate = true;
      vel.needsUpdate = true;
    }
    material.uniforms.uDt.value = live.ready ? live.dt() : 0;
    material.uniforms.uPixelRatio.value = pixelRatio;
  });

  // Draw after the Earth and atmosphere so the transparent points blend over them.
  return <points geometry={geometry} material={material} frustumCulled={false} renderOrder={2} />;
}
