import { Stars } from '@react-three/drei';
import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import type { Sat } from '../data/types.ts';
import { CameraRig } from './CameraRig.tsx';
import { Earth } from './Earth.tsx';
import type { LiveOrbits } from './live.ts';
import { OrbitPath } from './OrbitPath.tsx';
import { Picker } from './Picker.tsx';
import { SatellitePoints } from './SatellitePoints.tsx';
import { ViewOffset } from './ViewOffset.tsx';

interface Props {
  sats: readonly Sat[];
  live: LiveOrbits;
  mask: Uint8Array;
  filtering: boolean;
  hovered: number | null;
  selected: number | null;
  flyTo: { index: number; nonce: number } | null;
  /** Pixels to shift the view right, to make room for the side panel. */
  viewOffset: number;
  onHover: (index: number | null, x: number, y: number) => void;
  onSelect: (index: number | null) => void;
}

export function Scene(props: Props) {
  const { sats, live, selected } = props;
  return (
    <Canvas
      className="scene"
      flat
      dpr={[1, 2]}
      camera={{ position: [-1.6, 1.4, 3.6], fov: 45, near: 0.01, far: 2000 }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
    >
      <color attach="background" args={['#020308']} />
      <Stars radius={400} depth={80} count={7000} factor={6} saturation={0} fade speed={0} />
      <Suspense fallback={null}>
        <Earth />
      </Suspense>
      {sats.length > 0 && (
        <SatellitePoints
          sats={sats}
          live={live}
          mask={props.mask}
          filtering={props.filtering}
          hovered={props.hovered}
          selected={selected}
        />
      )}
      {selected !== null && sats[selected] && <OrbitPath sat={sats[selected]} />}
      <Picker live={live} onHover={props.onHover} onSelect={props.onSelect} />
      <CameraRig live={live} flyTo={props.flyTo} />
      <ViewOffset px={props.viewOffset} />
    </Canvas>
  );
}
