"use client";

import { useLayoutEffect, useRef } from "react";
import * as THREE from "three";
import { STAGE_LENGTH } from "@/lib/track";

const SLEEPER_GAP = 0.9;
const TRACK_FRONT_Z = 5.2; // dolly track seen at the bottom of frame
const RUN_START = -14;
const RUN_END = STAGE_LENGTH + 14;

/** Soundstage floor, the dolly track and a back wall. */
export function Stage() {
  const sleepers = useRef<THREE.InstancedMesh>(null);
  const count = Math.ceil((RUN_END - RUN_START) / SLEEPER_GAP);

  useLayoutEffect(() => {
    const m = sleepers.current;
    if (!m) return;
    const o = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      o.position.set(RUN_START + i * SLEEPER_GAP, 0.03, TRACK_FRONT_Z);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [count]);

  const mid = (RUN_START + RUN_END) / 2;
  const len = RUN_END - RUN_START;

  return (
    <group>
      {/* floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[mid, 0, 0]} receiveShadow>
        <planeGeometry args={[len + 40, 80]} />
        <meshStandardMaterial color="#0E0D0B" roughness={0.92} />
      </mesh>

      {/* dolly track: two rails on sleepers */}
      {[-0.35, 0.35].map((dz) => (
        <mesh key={dz} position={[mid, 0.09, TRACK_FRONT_Z + dz]}>
          <boxGeometry args={[len, 0.05, 0.06]} />
          <meshStandardMaterial color="#6A6255" metalness={0.6} roughness={0.35} />
        </mesh>
      ))}
      <instancedMesh ref={sleepers} args={[undefined, undefined, count]} receiveShadow>
        <boxGeometry args={[0.18, 0.06, 1.0]} />
        <meshStandardMaterial color="#4A443A" roughness={0.9} />
      </instancedMesh>

      {/* back wall / cyclorama, lost in the dark */}
      <mesh position={[mid, 6, -6]}>
        <planeGeometry args={[len + 40, 12]} />
        <meshStandardMaterial color="#0A0908" roughness={1} />
      </mesh>
    </group>
  );
}
