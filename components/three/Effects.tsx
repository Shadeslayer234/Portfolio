"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Bloom, DepthOfField, EffectComposer, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode, type DepthOfFieldEffect } from "postprocessing";
import { lookTarget } from "./CameraRig";

const ORIGIN: [number, number, number] = [0, 1.3, 0];

/**
 * Desktop only: depth of field that tracks the set in frame, bloom for screens
 * and practicals, a lens vignette. The composer disables the renderer's own
 * tone mapping, so ACES is applied here, last, to match the phone tier.
 */
export function Effects() {
  const dof = useRef<DepthOfFieldEffect>(null);

  useFrame(() => {
    dof.current?.target?.copy(lookTarget);
  });

  return (
    <EffectComposer multisampling={4}>
      <DepthOfField ref={dof} target={ORIGIN} worldFocusRange={5} bokehScale={4} />
      <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.55} radius={0.7} />
      <Vignette offset={0.25} darkness={0.8} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
