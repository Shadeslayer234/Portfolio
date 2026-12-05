"use client";

import { useMemo, useRef, useState, type ReactNode } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { isProject, scenes, type SetKind } from "@/lib/content";
import { getState, setState, useUI } from "@/lib/store";
import { SPACING, setX } from "@/lib/track";
import { goToScene } from "@/lib/navigation";
import { MonitorWall } from "./sets/MonitorWall";
import { Desk } from "./sets/Desk";
import { Island } from "./sets/Island";
import { JibRig } from "./sets/JibRig";
import { Slate } from "./sets/Slate";
import { Wrap } from "./sets/Wrap";

/*
 * SETS
 * Each set is a procedural model in ./sets/. Any entry in SETS can be swapped
 * for another component (a GLTF via useGLTF, say) without touching the camera,
 * lighting or click handling, which LitSet provides.
 */

const LIGHT = "#FFE7B3";

const SETS: Record<SetKind, () => ReactNode> = {
  slate: Slate,
  wall: MonitorWall,
  desk: Desk,
  island: Island,
  rig: JibRig,
  wrap: Wrap,
};

/* ---------- a lit set on the stage ---------- */

function LitSet({ index, kind }: { index: number; kind: SetKind }) {
  const tier = useUI((s) => s.tier);
  const low = tier === "low";
  const group = useRef<THREE.Group>(null);
  const spot = useRef<THREE.SpotLight>(null);
  const [hover, setHover] = useState(false);
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 1, 0); // local to the set group
    return o;
  }, [index]);

  const base = 110;
  const frames = useRef(0);
  useFrame((s, dt) => {
    if (spot.current && !low) {
      // Only redraw shadows for sets the camera is near. A far set's shadow map
      // keeps its last frame, so six lights cost one or two shadow passes, not six.
      // Every map is drawn on the first frames so none starts out empty.
      const near = Math.abs(s.camera.position.x - setX(index)) < SPACING - 0.5;
      spot.current.shadow.autoUpdate = near || frames.current < 3;
      frames.current++;
    }
    if (spot.current && !low && !getState().reducedMotion) {
      // practical-light flicker, phase-shifted per set
      const t = s.clock.elapsedTime + index * 1.7;
      spot.current.intensity = base * (0.94 + Math.sin(t * 1.6) * 0.03 + Math.sin(t * 7.3) * 0.015);
    }
    if (group.current) {
      const k = hover && getState().focused === null ? 1.025 : 1;
      const v = THREE.MathUtils.damp(group.current.scale.x, k, 8, dt);
      group.current.scale.setScalar(v);
    }
  });

  const onClick = (e: ThreeEvent<MouseEvent>) => {
    e.stopPropagation();
    const { scene, focused } = getState();
    if (focused === index) return;
    if (scene !== index) goToScene(index); // a neighbouring set: dolly to it first
    else if (isProject(index)) setState({ focused: index });
    else if (index === 0) goToScene(1); // the slate: "action!"
  };

  const SetModel = SETS[kind];

  return (
    <group position={[setX(index), 0, 0]}>
      {/* stage riser */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[7.5, 0.08, 5]} />
        <meshStandardMaterial color="#14120F" roughness={0.95} />
      </mesh>

      <group
        ref={group}
        onClick={onClick}
        onPointerOver={(e) => {
          e.stopPropagation();
          setHover(true);
          document.body.style.cursor = "pointer";
        }}
        onPointerOut={() => {
          setHover(false);
          document.body.style.cursor = "";
        }}
      >
        <SetModel />
      </group>

      {/* key light from the grid, aimed at the set */}
      <primitive object={target} />
      <spotLight
        ref={spot}
        position={[0, 8.5, 3.5]}
        target={target}
        color={LIGHT}
        intensity={base}
        angle={0.5}
        penumbra={0.65}
        decay={2}
        distance={20}
        castShadow={!low}
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
      {/* visible beam: a cheap fake volumetric cone */}
      {!low && (
        <mesh position={[0, 4.4, 1.6]} rotation={[-0.38, 0, 0]}>
          <coneGeometry args={[2.9, 8, 40, 1, true]} />
          <meshBasicMaterial
            color={LIGHT}
            transparent
            opacity={0.01}
            side={THREE.DoubleSide}
            depthWrite={false}
            blending={THREE.AdditiveBlending}
            fog={false}
          />
        </mesh>
      )}
    </group>
  );
}

export function Sets() {
  return (
    <>
      {scenes.map((s, i) => (
        <LitSet key={s.id} index={i} kind={s.id} />
      ))}
    </>
  );
}
