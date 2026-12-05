"use client";

import { useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { getState, motion } from "@/lib/store";
import { focusPose, fovFor, makePose, railPose } from "@/lib/track";

/** World point the camera is looking at. Depth of field focuses here. */
export const lookTarget = new THREE.Vector3(0, 1.3, 0);

const smooth = (t: number) => t * t * (3 - 2 * t);

/**
 * One camera on a dolly track. Scroll writes `motion.target` (progress in scene
 * units); here it is damped so the move has weight, then blended with a
 * close-up pose when a set has been clicked.
 */
export function CameraRig() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const size = useThree((s) => s.size);

  const progress = useRef(motion.target);
  const focusAmt = useRef(0);
  const lastFocused = useRef(0);
  const rail = useRef(makePose());
  const close = useRef(makePose());
  const pos = useRef(new THREE.Vector3());

  useFrame((state, delta) => {
    const { focused, reducedMotion, tier } = getState();
    const dt = Math.min(delta, 0.1); // avoid a jump after a background tab
    const aspect = size.width / size.height;
    const fov = fovFor(aspect);
    if (camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    const instant = reducedMotion;
    progress.current = instant ? motion.target : THREE.MathUtils.damp(progress.current, motion.target, 3, dt);
    railPose(progress.current, aspect, rail.current);

    if (focused !== null) lastFocused.current = focused;
    const want = focused !== null ? 1 : 0;
    focusAmt.current = instant ? want : THREE.MathUtils.damp(focusAmt.current, want, 2.6, dt);
    focusPose(lastFocused.current, aspect, close.current);

    const k = smooth(THREE.MathUtils.clamp(focusAmt.current, 0, 1));
    pos.current.lerpVectors(rail.current.position, close.current.position, k);
    lookTarget.lerpVectors(rail.current.target, close.current.target, k);

    // A little operator drift so the frame never feels locked off.
    if (!reducedMotion && tier === "high") {
      const t = state.clock.elapsedTime;
      pos.current.x += Math.sin(t * 0.5) * 0.04;
      pos.current.y += Math.sin(t * 0.8 + 1.3) * 0.025;
    }

    camera.position.copy(pos.current);
    camera.lookAt(lookTarget);
  });

  return null;
}
