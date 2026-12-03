import { useThree } from '@react-three/fiber';
import { useLayoutEffect } from 'react';
import type { PerspectiveCamera } from 'three';

/** Shift the rendered view right by `px` pixels, so the Earth stays centred in the space beside a side panel. */
export function ViewOffset({ px }: { px: number }) {
  const camera = useThree((s) => s.camera) as PerspectiveCamera;
  const { width, height } = useThree((s) => s.size);
  useLayoutEffect(() => {
    if (px) camera.setViewOffset(width, height, -px, 0, width, height);
    else camera.clearViewOffset();
  }, [camera, width, height, px]);
  return null;
}
