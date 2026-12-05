"use client";

import { useEffect, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerformanceMonitor, useProgress } from "@react-three/drei";
import * as THREE from "three";
import { setState, useUI } from "@/lib/store";
import { CameraRig } from "./CameraRig";
import { Effects } from "./Effects";
import { Sets } from "./Sets";
import { Stage } from "./Stage";

/** Flags the loader once a real frame has been drawn. */
function FirstFrame() {
  const done = useRef(false);
  useFrame(() => {
    if (done.current) return;
    done.current = true;
    requestAnimationFrame(() => setState({ sceneReady: true }));
  });
  return null;
}

/** Reports loader progress (GLTFs, textures) to the HTML loading screen. */
function LoadProgress() {
  const { active, progress } = useProgress();
  useEffect(() => {
    setState({ loadProgress: active ? progress : 100 });
  }, [active, progress]);
  return null;
}

export default function Soundstage() {
  const tier = useUI((s) => s.tier);
  const focused = useUI((s) => s.focused);
  const low = tier === "low";

  useEffect(() => () => setState({ sceneReady: false }), []);

  return (
    <Canvas
      aria-hidden
      // Fixed behind the HTML overlay. pan-y keeps touch scrolling working on phones.
      style={{ position: "fixed", inset: 0, zIndex: 0, touchAction: "pan-y" }}
      dpr={low ? [1, 1.5] : [1, 2]}
      shadows={low ? false : "percentage"} // PCF; PCFSoft was removed from three
      flat={false}
      gl={{ antialias: low, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 38, near: 0.1, far: 90, position: [0, 2.6, 12] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
      onPointerMissed={() => focused !== null && setState({ focused: null })}
    >
      <color attach="background" args={["#050505"]} />
      <fog attach="fog" args={["#050505", 20, 55]} />
      <ambientLight intensity={0.12} />
      <hemisphereLight args={["#3A3328", "#050505", 0.25]} />

      <Stage />
      <Sets />
      <CameraRig />
      {!low && <Effects />}

      {/* Drop to the lighter tier if a desktop GPU can't keep up. */}
      <PerformanceMonitor onDecline={() => setState({ tier: "low" })} flipflops={2} />
      <FirstFrame />
      <LoadProgress />
    </Canvas>
  );
}
