"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { getState, motion, useUI } from "@/lib/store";
import { createScreenMaterial } from "../materials/screenMaterial";
import {
  APP_SIZE,
  NOTEBOOK_SIZE,
  POSTER_SIZE,
  drawNotebook,
  drawXCardPoster,
  drawXPlannerApp,
} from "./deskScreens";
import { Cable, useCanvasTexture } from "./shared";

/*
 * SCENE 03 · THE DESK — X-Planner
 * A three-quarter room built as a film set: a wallpapered flat with its
 * bracing visible at the edges, a wooden desk at 21:40, the printed X card
 * pinned to the wall, and X-Planner on the monitor running its shutdown check.
 * Modelled in metres at real scale; displayed at DESK_SCALE.
 */

const SET_INDEX = 2;
const RISER = 0.08; // top of the stage riser
// Built at real scale, shown 1.2x so a human-sized room holds its own in the wide shot.
export const DESK_SCALE = 1.2;

const FLAT = { w: 6.0, h: 3.6, t: 0.1, z: -1.8 };
const WALL_Z = FLAT.z + FLAT.t / 2; // front face of the flat
const DESK = { w: 2.6, d: 1.0, top: 0.76, z: WALL_Z + 0.02 + 0.5 };

const WOOD = "#5A3E2B";
const WOOD_TOP = "#6B4A33";
const PLY = "#B89B72";

/* ---------- the flat (set wall) ---------- */

function useWallpaper() {
  const wp = useCanvasTexture(256, 256, (ctx) => {
    ctx.fillStyle = "#22302A";
    ctx.fillRect(0, 0, 256, 256);
    for (let x = 0; x < 256; x += 32) {
      ctx.fillStyle = "#2A3A33";
      ctx.fillRect(x, 0, 14, 256);
      ctx.fillStyle = "#1D2924";
      ctx.fillRect(x + 14, 0, 2, 256);
    }
  });
  useEffect(() => {
    wp.tex.wrapS = wp.tex.wrapT = THREE.RepeatWrapping;
    wp.tex.repeat.set(FLAT.w * 2.5, FLAT.h * 2.5);
    wp.tex.needsUpdate = true;
  }, [wp.tex]);
  return wp.tex;
}

function Flat() {
  const wallpaper = useWallpaper();
  const mats = useMemo(() => {
    const ply = new THREE.MeshStandardMaterial({ color: PLY, roughness: 0.9 });
    const front = new THREE.MeshStandardMaterial({ map: wallpaper, roughness: 0.85 });
    // box faces: +x, -x, +y, -y, +z (front), -z (back)
    return [ply, ply, ply, ply, front, ply];
  }, [wallpaper]);
  useEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);

  return (
    <group>
      <mesh position={[0, FLAT.h / 2, FLAT.z]} material={mats} castShadow receiveShadow>
        <boxGeometry args={[FLAT.w, FLAT.h, FLAT.t]} />
      </mesh>
      {/* baseboard */}
      <mesh position={[0, 0.06, WALL_Z + 0.015]} receiveShadow>
        <boxGeometry args={[FLAT.w, 0.12, 0.03]} />
        <meshStandardMaterial color="#141210" roughness={0.6} />
      </mesh>
      {/* stage jacks bracing the flat from behind, with sandbags */}
      {[-2.5, 2.5].map((x) => (
        <group key={x} position={[x, 0, FLAT.z - FLAT.t / 2]}>
          <mesh position={[0, 1.5, -0.03]} castShadow>
            <boxGeometry args={[0.06, 3.0, 0.06]} />
            <meshStandardMaterial color={PLY} roughness={0.9} />
          </mesh>
          <mesh position={[0, 1.0, -0.45]} rotation={[-0.42, 0, 0]} castShadow>
            <boxGeometry args={[0.06, 2.2, 0.06]} />
            <meshStandardMaterial color={PLY} roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.1, -0.85]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.7]} castShadow>
            <capsuleGeometry args={[0.1, 0.36, 4, 10]} />
            <meshStandardMaterial color="#4A4632" roughness={0.95} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ---------- wall dressing ---------- */

function Poster() {
  const { tex } = useCanvasTexture(POSTER_SIZE.w, POSTER_SIZE.h, drawXCardPoster);
  const w = 0.96, h = 1.2;
  return (
    <group position={[-0.85, 2.05, WALL_Z + 0.004]} rotation={[0, 0, 0.012]}>
      <mesh receiveShadow>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial map={tex} roughness={0.92} />
      </mesh>
      {/* masking tape at the top corners */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * w) / 2 - s * 0.03, h / 2 - 0.02, 0.002]} rotation={[0, 0, s * 0.6]}>
          <planeGeometry args={[0.14, 0.04]} />
          <meshStandardMaterial color="#E8DDB8" roughness={0.9} transparent opacity={0.92} />
        </mesh>
      ))}
    </group>
  );
}

function WallClock() {
  const second = useRef<THREE.Group>(null);
  useFrame((s) => {
    if (second.current && !getState().reducedMotion) second.current.rotation.z = -((s.clock.elapsedTime % 60) / 60) * Math.PI * 2;
  });
  // 21:40
  const hourA = -((9 + 40 / 60) / 12) * Math.PI * 2;
  const minA = -(40 / 60) * Math.PI * 2;
  return (
    <group position={[1.4, 2.45, WALL_Z + 0.03]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.2, 0.2, 0.05, 40]} />
        <meshStandardMaterial color="#141210" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.026]}>
        <circleGeometry args={[0.18, 40]} />
        <meshStandardMaterial color="#EDE6D6" roughness={0.8} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.sin(a) * 0.155, Math.cos(a) * 0.155, 0.028]} rotation={[0, 0, -a]}>
            <planeGeometry args={[0.008, i % 3 ? 0.02 : 0.035]} />
            <meshBasicMaterial color="#111111" />
          </mesh>
        );
      })}
      <group rotation={[0, 0, hourA]}>
        <mesh position={[0, 0.045, 0.03]}>
          <planeGeometry args={[0.014, 0.09]} />
          <meshBasicMaterial color="#111111" />
        </mesh>
      </group>
      <group rotation={[0, 0, minA]}>
        <mesh position={[0, 0.065, 0.031]}>
          <planeGeometry args={[0.009, 0.13]} />
          <meshBasicMaterial color="#111111" />
        </mesh>
      </group>
      <group ref={second}>
        <mesh position={[0, 0.06, 0.032]}>
          <planeGeometry args={[0.004, 0.15]} />
          <meshBasicMaterial color="#E23A2E" />
        </mesh>
      </group>
    </group>
  );
}

function Shelf() {
  const books: [number, number, string][] = [
    [0.04, 0.24, "#2B3FF5"],
    [0.05, 0.27, "#EDE6D6"],
    [0.035, 0.22, "#8A2E24"],
    [0.06, 0.25, "#111111"],
    [0.04, 0.2, "#FFC93C"],
  ];
  let x = -0.28;
  return (
    <group position={[1.4, 1.72, WALL_Z + 0.11]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.8, 0.03, 0.22]} />
        <meshStandardMaterial color={WOOD} roughness={0.7} />
      </mesh>
      {books.map(([t, h, c], i) => {
        const bx = x + t / 2;
        x += t + 0.006;
        return (
          <mesh key={i} position={[bx, 0.015 + h / 2, 0]} castShadow>
            <boxGeometry args={[t, h, 0.16]} />
            <meshStandardMaterial color={c} roughness={0.8} />
          </mesh>
        );
      })}
      {/* last book leaning */}
      <mesh position={[0.12, 0.015 + 0.1, 0]} rotation={[0, 0, -0.35]} castShadow>
        <boxGeometry args={[0.04, 0.22, 0.15]} />
        <meshStandardMaterial color="#3E5C4A" roughness={0.8} />
      </mesh>
      {/* a little plant */}
      <mesh position={[0.3, 0.07, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.04, 0.1, 16]} />
        <meshStandardMaterial color="#B0603C" roughness={0.8} />
      </mesh>
      <mesh position={[0.3, 0.17, 0]} scale={[1, 0.8, 1]} castShadow>
        <sphereGeometry args={[0.08, 14, 10]} />
        <meshStandardMaterial color="#3FBF6B" roughness={0.9} />
      </mesh>
    </group>
  );
}

function StickyNotes() {
  const notes: [number, number, number, string][] = [
    [0.82, 1.46, 0.05, "#FFC93C"],
    [0.93, 1.4, -0.08, "#FFE38A"],
    [0.86, 1.31, 0.03, "#F7A1B5"],
  ];
  return (
    <group>
      {notes.map(([x, y, r, c], i) => (
        <mesh key={i} position={[x, y, WALL_Z + 0.003 + i * 0.001]} rotation={[0, 0, r]}>
          <planeGeometry args={[0.08, 0.08]} />
          <meshStandardMaterial color={c} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- desk ---------- */

function DeskBody() {
  const pedW = 0.6, pedH = DESK.top - 0.05, pedX = -DESK.w / 2 + pedW / 2 + 0.05;
  const front = DESK.z + DESK.d / 2 - 0.02;
  return (
    <group>
      {/* top */}
      <mesh position={[0, DESK.top - 0.025, DESK.z]} castShadow receiveShadow>
        <boxGeometry args={[DESK.w, 0.05, DESK.d]} />
        <meshStandardMaterial color={WOOD_TOP} roughness={0.55} />
      </mesh>
      {/* left pedestal with three drawers */}
      <mesh position={[pedX, pedH / 2, DESK.z]} castShadow receiveShadow>
        <boxGeometry args={[pedW, pedH, DESK.d - 0.04]} />
        <meshStandardMaterial color={WOOD} roughness={0.65} />
      </mesh>
      {[0, 1, 2].map((i) => {
        const dh = (pedH - 0.08) / 3;
        const y = 0.04 + dh / 2 + i * dh;
        return (
          <group key={i} position={[pedX, y, front + 0.005]}>
            <mesh castShadow>
              <boxGeometry args={[pedW - 0.06, dh - 0.03, 0.02]} />
              <meshStandardMaterial color="#644530" roughness={0.6} />
            </mesh>
            <mesh position={[0, dh * 0.2, 0.018]}>
              <boxGeometry args={[0.14, 0.018, 0.018]} />
              <meshStandardMaterial color="#C9A45C" metalness={0.8} roughness={0.3} />
            </mesh>
          </group>
        );
      })}
      {/* right legs + modesty panel */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[DESK.w / 2 - 0.06, pedH / 2, DESK.z + s * (DESK.d / 2 - 0.06)]} castShadow>
          <boxGeometry args={[0.06, pedH, 0.06]} />
          <meshStandardMaterial color={WOOD} roughness={0.65} />
        </mesh>
      ))}
      <mesh position={[0.3, pedH - 0.2, DESK.z - DESK.d / 2 + 0.05]} castShadow>
        <boxGeometry args={[DESK.w - 0.8, 0.36, 0.02]} />
        <meshStandardMaterial color={WOOD} roughness={0.65} />
      </mesh>
      {/* PC tower under the desk */}
      <mesh position={[0.95, 0.24, DESK.z - 0.1]} castShadow>
        <boxGeometry args={[0.2, 0.46, 0.45]} />
        <meshStandardMaterial color="#1A1918" roughness={0.5} metalness={0.3} />
      </mesh>
      <mesh position={[0.95, 0.36, DESK.z + 0.126]}>
        <planeGeometry args={[0.12, 0.01]} />
        <meshBasicMaterial color="#FFC93C" toneMapped={false} />
      </mesh>
    </group>
  );
}

function Keyboard() {
  const keys = useRef<THREE.InstancedMesh>(null);
  const cols = 15, rows = 5;
  useLayoutEffect(() => {
    const m = keys.current;
    if (!m) return;
    const o = new THREE.Object3D();
    let i = 0;
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++) {
        o.position.set(-0.2 + c * 0.0285, 0.014, -0.05 + r * 0.026);
        o.updateMatrix();
        m.setMatrixAt(i++, o.matrix);
      }
    m.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <group position={[0.3, DESK.top, DESK.z + 0.22]}>
      <mesh position={[0, 0.006, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.44, 0.014, 0.15]} />
        <meshStandardMaterial color="#1C1B19" roughness={0.6} />
      </mesh>
      <instancedMesh ref={keys} args={[undefined, undefined, cols * rows]}>
        <boxGeometry args={[0.024, 0.008, 0.022]} />
        <meshStandardMaterial color="#2C2A27" roughness={0.7} />
      </instancedMesh>
      {/* mouse */}
      <mesh position={[0.33, 0.014, 0.02]} scale={[0.6, 0.35, 1]} castShadow>
        <sphereGeometry args={[0.04, 16, 10]} />
        <meshStandardMaterial color="#1C1B19" roughness={0.5} />
      </mesh>
    </group>
  );
}

function Monitor({ material }: { material: THREE.ShaderMaterial }) {
  const w = 0.64, h = 0.36;
  const z = DESK.z - 0.22;
  return (
    <group position={[0.3, DESK.top, z]} rotation={[0, -0.06, 0]}>
      {/* foot + neck */}
      <mesh position={[0, 0.008, 0]} scale={[1.4, 1, 1]} castShadow receiveShadow>
        <cylinderGeometry args={[0.1, 0.11, 0.016, 32]} />
        <meshStandardMaterial color="#2A2826" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.16, -0.03]} castShadow>
        <boxGeometry args={[0.05, 0.3, 0.025]} />
        <meshStandardMaterial color="#2A2826" metalness={0.5} roughness={0.4} />
      </mesh>
      <group position={[0, 0.4, 0]}>
        <RoundedBox args={[w + 0.024, h + 0.04, 0.03]} radius={0.008} smoothness={2} castShadow>
          <meshStandardMaterial color="#121212" roughness={0.45} />
        </RoundedBox>
        <mesh position={[0, 0.006, 0.0155]} material={material}>
          <planeGeometry args={[w, h]} />
        </mesh>
      </group>
    </group>
  );
}

function Lamp() {
  const low = useUI((s) => s.tier === "low");
  const base = new THREE.Vector3(-0.95, DESK.top, DESK.z - 0.25);
  const elbow = new THREE.Vector3(-0.88, DESK.top + 0.48, DESK.z - 0.18);
  const head = new THREE.Vector3(-0.66, DESK.top + 0.5, DESK.z + 0.06);
  const arm = (a: THREE.Vector3, b: THREE.Vector3) => {
    const d = new THREE.Vector3().subVectors(b, a);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize());
    return { pos: a.clone().addScaledVector(d, 0.5), q, len: d.length() };
  };
  const a1 = arm(base, elbow);
  const a2 = arm(elbow, head);
  return (
    <group>
      <mesh position={[base.x, base.y + 0.012, base.z]} castShadow>
        <cylinderGeometry args={[0.075, 0.085, 0.024, 24]} />
        <meshStandardMaterial color="#1A1A1A" metalness={0.5} roughness={0.35} />
      </mesh>
      {[a1, a2].map((a, i) => (
        <mesh key={i} position={a.pos} quaternion={a.q} castShadow>
          <cylinderGeometry args={[0.009, 0.009, a.len, 8]} />
          <meshStandardMaterial color="#1A1A1A" metalness={0.6} roughness={0.35} />
        </mesh>
      ))}
      <mesh position={elbow}>
        <sphereGeometry args={[0.018, 10, 8]} />
        <meshStandardMaterial color="#1A1A1A" metalness={0.6} roughness={0.35} />
      </mesh>
      {/* shade, tipped toward the notebook */}
      <group position={head} rotation={[0.5, 0, -0.25]}>
        <mesh castShadow>
          <coneGeometry args={[0.09, 0.14, 24, 1, true]} />
          <meshStandardMaterial color="#C24A2C" roughness={0.5} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, -0.03, 0]}>
          <sphereGeometry args={[0.028, 12, 8]} />
          <meshBasicMaterial color={[4, 3.2, 2]} toneMapped={false} />
        </mesh>
      </group>
      <pointLight
        position={[head.x + 0.04, head.y - 0.12, head.z + 0.06]}
        color="#FFD49A"
        intensity={low ? 1.6 : 2.4}
        distance={3}
        decay={2}
      />
    </group>
  );
}

function DeskProps() {
  const { tex } = useCanvasTexture(NOTEBOOK_SIZE.w, NOTEBOOK_SIZE.h, drawNotebook);
  const y = DESK.top;
  return (
    <group>
      {/* open notebook: evening planning */}
      <group position={[-0.42, y + 0.004, DESK.z + 0.18]} rotation={[-Math.PI / 2, 0, 0.18]}>
        <mesh receiveShadow>
          <planeGeometry args={[0.42, 0.276]} />
          <meshStandardMaterial map={tex} roughness={0.9} />
        </mesh>
        <mesh position={[0, 0, -0.004]}>
          <boxGeometry args={[0.43, 0.285, 0.006]} />
          <meshStandardMaterial color="#2B2A28" roughness={0.8} />
        </mesh>
      </group>
      {/* red marker, cap off */}
      <group position={[-0.12, y + 0.009, DESK.z + 0.28]} rotation={[0, 0.7, Math.PI / 2]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.009, 0.009, 0.12, 12]} />
          <meshStandardMaterial color="#E23A2E" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.068, 0]}>
          <coneGeometry args={[0.006, 0.016, 10]} />
          <meshStandardMaterial color="#8A1A12" roughness={0.6} />
        </mesh>
      </group>
      <mesh position={[-0.02, y + 0.01, DESK.z + 0.34]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.01, 0.01, 0.045, 12]} />
        <meshStandardMaterial color="#E23A2E" roughness={0.4} />
      </mesh>
      {/* mug */}
      <group position={[0.92, y, DESK.z - 0.05]}>
        <mesh position={[0, 0.05, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.042, 0.1, 24, 1, true]} />
          <meshStandardMaterial color="#EDE6D6" roughness={0.4} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[0, 0.002, 0]}>
          <cylinderGeometry args={[0.042, 0.042, 0.004, 24]} />
          <meshStandardMaterial color="#EDE6D6" roughness={0.4} />
        </mesh>
        <mesh position={[0, 0.08, 0]}>
          <circleGeometry args={[0.042, 24]} />
          <meshStandardMaterial color="#2A160C" roughness={0.2} />
        </mesh>
        <mesh position={[0.05, 0.05, 0]} castShadow>
          <torusGeometry args={[0.025, 0.007, 8, 16]} />
          <meshStandardMaterial color="#EDE6D6" roughness={0.4} />
        </mesh>
      </group>
      {/* phone, face down */}
      <mesh position={[0.95, y + 0.005, DESK.z + 0.25]} rotation={[0, -0.3, 0]} castShadow>
        <boxGeometry args={[0.075, 0.009, 0.15]} />
        <meshStandardMaterial color="#141414" roughness={0.3} metalness={0.4} />
      </mesh>
    </group>
  );
}

/* ---------- chair + rug ---------- */

function Chair() {
  const fabric = "#1E1D1F";
  return (
    <group position={[1.35, 0, 0.35]} rotation={[0, -2.5, 0]}>
      {Array.from({ length: 5 }, (_, i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <mesh position={[0.16, 0.08, 0]} castShadow>
              <boxGeometry args={[0.32, 0.035, 0.05]} />
              <meshStandardMaterial color="#2A2826" metalness={0.5} roughness={0.4} />
            </mesh>
            <mesh position={[0.31, 0.03, 0]}>
              <sphereGeometry args={[0.03, 10, 8]} />
              <meshStandardMaterial color="#111111" roughness={0.5} />
            </mesh>
          </group>
        );
      })}
      <mesh position={[0, 0.27, 0]} castShadow>
        <cylinderGeometry args={[0.025, 0.03, 0.36, 12]} />
        <meshStandardMaterial color="#3A3835" metalness={0.7} roughness={0.3} />
      </mesh>
      <RoundedBox args={[0.5, 0.08, 0.48]} radius={0.03} smoothness={3} position={[0, 0.48, 0]} castShadow receiveShadow>
        <meshStandardMaterial color={fabric} roughness={0.9} />
      </RoundedBox>
      <mesh position={[0, 0.62, -0.24]} rotation={[-0.12, 0, 0]} castShadow>
        <boxGeometry args={[0.05, 0.3, 0.03]} />
        <meshStandardMaterial color="#2A2826" metalness={0.5} roughness={0.4} />
      </mesh>
      <RoundedBox args={[0.46, 0.55, 0.06]} radius={0.03} smoothness={3} position={[0, 0.95, -0.28]} rotation={[-0.12, 0, 0]} castShadow>
        <meshStandardMaterial color={fabric} roughness={0.9} />
      </RoundedBox>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * 0.27, 0.62, -0.02]}>
          <mesh position={[0, -0.06, 0]} castShadow>
            <boxGeometry args={[0.03, 0.14, 0.03]} />
            <meshStandardMaterial color="#2A2826" metalness={0.5} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.02, 0.02]} castShadow>
            <boxGeometry args={[0.06, 0.03, 0.26]} />
            <meshStandardMaterial color="#141414" roughness={0.7} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function Rug() {
  return (
    <group position={[0.4, 0.002, 0.0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[2.6, 1.8]} />
        <meshStandardMaterial color="#3E1B16" roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.001, 0]} receiveShadow>
        <planeGeometry args={[2.36, 1.56]} />
        <meshStandardMaterial color="#5E2A22" roughness={1} />
      </mesh>
    </group>
  );
}

/* ---------- the set ---------- */

export function Desk() {
  const low = useUI((s) => s.tier === "low");
  const app = useCanvasTexture(APP_SIZE.w, APP_SIZE.h, (c) => drawXPlannerApp(c, null));
  const screen = useMemo(
    () => createScreenMaterial(app.tex, { lines: 0, roll: 0, glow: 0.95, seed: 0.6 }),
    [app.tex],
  );
  useEffect(() => () => screen.dispose(), [screen]);

  const lastFrame = useRef(-1);
  const anim = useRef(0);

  useFrame((state, dt) => {
    screen.uniforms.time.value = state.clock.elapsedTime;
    const { reducedMotion } = getState();
    // Only animate the app when the camera is near this set, and not on the light tier.
    const near = Math.abs(motion.target - SET_INDEX) < 1;
    if (low || reducedMotion || !near) return;
    anim.current += dt;
    const frame = Math.floor(anim.current * 15);
    if (frame === lastFrame.current) return;
    lastFrame.current = frame;
    drawXPlannerApp(app.ctx, anim.current);
    app.tex.needsUpdate = true;
  });

  return (
    <group position={[0, RISER, 0]} scale={DESK_SCALE}>
      <Flat />
      <Poster />
      <WallClock />
      <Shelf />
      <StickyNotes />

      <Rug />
      <DeskBody />
      <Monitor material={screen} />
      <Keyboard />
      <Lamp />
      <DeskProps />
      <Chair />

      <Cable
        points={[
          [0.3, DESK.top + 0.2, DESK.z - 0.27],
          [0.35, DESK.top - 0.05, DESK.z - 0.42],
          [0.55, 0.35, DESK.z - 0.45],
          [0.85, 0.02, DESK.z - 0.35],
        ]}
        radius={0.008}
      />
      <Cable
        points={[
          [-0.95, DESK.top + 0.01, DESK.z - 0.33],
          [-0.98, DESK.top - 0.1, DESK.z - 0.46],
          [-1.1, 0.3, DESK.z - 0.47],
          [-1.4, 0.02, DESK.z - 0.4],
        ]}
        radius={0.006}
      />

      {/* monitor spill */}
      <pointLight position={[0.3, DESK.top + 0.45, DESK.z + 0.25]} color="#EAE2D2" intensity={0.8} distance={1.6} decay={2} />
    </group>
  );
}
