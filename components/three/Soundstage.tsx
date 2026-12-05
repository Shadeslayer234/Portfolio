"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { PerformanceMonitor, useProgress } from "@react-three/drei";
import * as THREE from "three";
import { getState, setState, useUI } from "@/lib/store";
import { CameraRig } from "./CameraRig";
import { Effects } from "./Effects";
import { Sets } from "./Sets";
import { Stage } from "./Stage";

/**
 * Flags the loader once a real frame has been drawn, after warming up the GPU.
 * three compiles a material's shader and uploads its textures the first time
 * it is drawn, so without this each set stalls the frame the first time it
 * comes into view. Doing it all here, behind the loader, keeps scrolling smooth.
 */
function FirstFrame() {
  const started = useRef(false);
  useFrame(({ gl, scene, camera }) => {
    if (started.current) return;
    started.current = true;
    const ready = () => requestAnimationFrame(() => setState({ sceneReady: true }));
    uploadTextures(gl, scene);
    // With effects on, the scene is drawn into the composer's buffer, not the
    // screen, and three builds a different shader for that (linear output, no
    // tone mapping). Compile against a buffer too, or the warm-up misses.
    const offscreen = getState().tier === "low" ? null : new THREE.WebGLRenderTarget(1, 1);
    const prev = gl.getRenderTarget();
    gl.setRenderTarget(offscreen);
    const compiling = gl.compileAsync(scene, camera);
    gl.setRenderTarget(prev);
    offscreen?.dispose();
    compiling.then(ready, ready);
  });
  return null;
}

/**
 * Drops to the lighter tier if a desktop GPU really can't keep up. The switch
 * recompiles every shader (fewer lights, no shadows), a visible freeze, so it
 * must not fire on a slow first few seconds or on the gap after the tab was in
 * the background: the monitor only runs once the stage has settled, stops while
 * the tab is hidden, and starts afresh a few seconds after it comes back.
 */
function TierWatch() {
  const ready = useUI((s) => s.sceneReady);
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (!ready) return;
    let timer = 0;
    const arm = () => {
      clearTimeout(timer);
      setArmed(false);
      if (!document.hidden) timer = window.setTimeout(() => setArmed(true), 4000);
    };
    arm();
    document.addEventListener("visibilitychange", arm);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", arm);
    };
  }, [ready]);
  if (!armed || getState().tier === "low") return null;
  // Sustained under ~30fps, not just below a high-refresh screen's 60.
  return <PerformanceMonitor bounds={() => [30, 50]} onDecline={() => setState({ tier: "low" })} />;
}

function uploadTextures(gl: THREE.WebGLRenderer, scene: THREE.Scene) {
  const seen = new Set<THREE.Texture>();
  const add = (v: unknown) => {
    if (v instanceof THREE.Texture && !seen.has(v)) {
      seen.add(v);
      gl.initTexture(v);
    }
  };
  scene.traverse((o) => {
    const m = (o as THREE.Mesh).material;
    if (!m) return;
    for (const mat of Array.isArray(m) ? m : [m]) {
      for (const v of Object.values(mat)) add(v);
      const uniforms = (mat as THREE.ShaderMaterial).uniforms;
      if (uniforms) for (const u of Object.values(uniforms)) add(u.value);
    }
  });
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
  const low = tier === "low";

  useEffect(() => () => setState({ sceneReady: false }), []);

  return (
    <Canvas
      aria-hidden
      // Fixed behind the HTML overlay. pan-y keeps touch scrolling working on phones.
      style={{ position: "fixed", inset: 0, zIndex: 0, touchAction: "pan-y" }}
      // 1.5 rather than 2 on high-DPI screens: DoF, bloom and grain hide the
      // difference, and it renders ~45% fewer pixels.
      dpr={[1, 1.5]}
      shadows={low ? false : "percentage"} // PCF; PCFSoft was removed from three
      flat={false}
      gl={{ antialias: low, powerPreference: "high-performance", stencil: false }}
      camera={{ fov: 38, near: 0.1, far: 90, position: [0, 2.6, 12] }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.05;
      }}
      // Read on click rather than subscribing, so focusing a set doesn't re-render the scene tree.
      onPointerMissed={() => getState().focused !== null && setState({ focused: null })}
    >
      <color attach="background" args={["#050505"]} />
      <fog attach="fog" args={["#050505", 20, 55]} />
      <ambientLight intensity={0.12} />
      <hemisphereLight args={["#3A3328", "#050505", 0.25]} />

      <Stage />
      <Sets />
      <CameraRig />
      {!low && <Effects />}

      <TierWatch />
      <FirstFrame />
      <LoadProgress />
    </Canvas>
  );
}
