"use client";

import { useEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";

/**
 * A texture backed by a 2D canvas. `draw` runs once now and again when web
 * fonts finish loading, so canvas text uses Anton / Inter / JetBrains Mono.
 * Redraw later through the returned `ctx`, then set `tex.needsUpdate = true`.
 */
export function useCanvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  const gl = useThree((s) => s.gl);
  const { tex, ctx } = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, gl.capabilities.getMaxAnisotropy());
    return { tex, ctx };
  }, [w, h, gl]);

  useEffect(() => {
    const paint = () => {
      draw(ctx);
      tex.needsUpdate = true;
    };
    paint();
    document.fonts?.ready.then(paint);
    return () => tex.dispose();
    // draw functions are treated as fixed for the life of the texture
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx, tex]);

  return { tex, ctx };
}

/** A cable as a tube along a smooth curve through the given points. */
export function Cable({
  points,
  color = "#0C0C0C",
  radius = 0.013,
}: {
  points: [number, number, number][];
  color?: string;
  radius?: number;
}) {
  const geo = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    return new THREE.TubeGeometry(curve, 48, radius, 6, false);
  }, [points, radius]);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <mesh geometry={geo} castShadow>
      <meshStandardMaterial color={color} roughness={0.6} />
    </mesh>
  );
}
