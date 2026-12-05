"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { getState, motion, timecodeSeconds, useUI } from "@/lib/store";
import { createScreenMaterial } from "../materials/screenMaterial";
import {
  MAIN_SIZE,
  SIDE_SIZE,
  SMALL_SIZE,
  drawBars,
  drawCanvasUI,
  drawCineshot,
  drawScenewrightSite,
  drawTimecode,
  drawVectorscope,
  drawWaveform,
} from "./screens";
import { Cable, useCanvasTexture } from "./shared";

/*
 * SCENE 02 · MONITOR WALL — Scenewright Labs
 * A video-village wall: aluminium box truss, a big hero monitor showing the
 * Scenewright Labs site (it scrolls), Cineshot and CanvasUI on the side column,
 * scopes along the bottom, cables to the floor and some set dressing.
 * Everything is procedural: no model files to download.
 */

const SET_INDEX = 1;

/* ---------- truss ---------- */

type Seg = [THREE.Vector3, THREE.Vector3];

/** Square box truss between two points: four chords plus zig-zag lacing on each face. */
function trussSegments(a: THREE.Vector3, b: THREE.Vector3, size: number, step: number) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  dir.normalize();
  const up = Math.abs(dir.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const u = new THREE.Vector3().crossVectors(dir, up).normalize().multiplyScalar(size / 2);
  const v = new THREE.Vector3().crossVectors(dir, u).normalize().multiplyScalar(size / 2);
  const corners = [
    u.clone().add(v),
    u.clone().sub(v),
    u.clone().negate().sub(v),
    u.clone().negate().add(v),
  ];
  const chords: Seg[] = corners.map((c) => [a.clone().add(c), b.clone().add(c)]);
  const lacing: Seg[] = [];
  const n = Math.max(1, Math.round(len / step));
  for (let face = 0; face < 4; face++) {
    const c0 = corners[face];
    const c1 = corners[(face + 1) % 4];
    for (let i = 0; i < n; i++) {
      const p0 = a.clone().addScaledVector(dir, (len / n) * i);
      const p1 = a.clone().addScaledVector(dir, (len / n) * (i + 1));
      const [from, to] = i % 2 ? [c0, c1] : [c1, c0];
      lacing.push([p0.clone().add(from), p1.clone().add(to)]);
    }
  }
  return { chords, lacing };
}

function Tubes({ segs, radius, color, metalness = 0.55, roughness = 0.4 }: { segs: Seg[]; radius: number; color: string; metalness?: number; roughness?: number }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const Y = new THREE.Vector3(0, 1, 0);
    segs.forEach(([p, q], i) => {
      const d = new THREE.Vector3().subVectors(q, p);
      o.position.copy(p).addScaledVector(d, 0.5);
      o.quaternion.setFromUnitVectors(Y, d.clone().normalize());
      o.scale.set(1, d.length(), 1);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [segs]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, segs.length]} castShadow receiveShadow>
      <cylinderGeometry args={[radius, radius, 1, 8]} />
      <meshStandardMaterial color={color} metalness={metalness} roughness={roughness} />
    </instancedMesh>
  );
}

const TOWER_X = 3.15;
const TRUSS_Z = -0.32;
const TRUSS_TOP = 4.25;
const TRUSS_SIZE = 0.29;

function Truss() {
  const { chords, lacing } = useMemo(() => {
    const h = TRUSS_SIZE / 2;
    const parts = [
      trussSegments(new THREE.Vector3(-TOWER_X, 0.06, TRUSS_Z), new THREE.Vector3(-TOWER_X, TRUSS_TOP, TRUSS_Z), TRUSS_SIZE, 0.34),
      trussSegments(new THREE.Vector3(TOWER_X, 0.06, TRUSS_Z), new THREE.Vector3(TOWER_X, TRUSS_TOP, TRUSS_Z), TRUSS_SIZE, 0.34),
      trussSegments(
        new THREE.Vector3(-TOWER_X + h, TRUSS_TOP - h, TRUSS_Z),
        new THREE.Vector3(TOWER_X - h, TRUSS_TOP - h, TRUSS_Z),
        TRUSS_SIZE,
        0.34,
      ),
    ];
    return { chords: parts.flatMap((p) => p.chords), lacing: parts.flatMap((p) => p.lacing) };
  }, []);

  // Horizontal pipes the monitors clamp to.
  const pipes = useMemo<Seg[]>(
    () =>
      [3.3, 1.88, 0.98].map((y) => [
        new THREE.Vector3(-TOWER_X + 0.15, y, TRUSS_Z),
        new THREE.Vector3(TOWER_X - 0.15, y, TRUSS_Z),
      ]),
    [],
  );

  return (
    <group>
      <Tubes segs={chords} radius={0.024} color="#A8A49B" />
      <Tubes segs={lacing} radius={0.011} color="#A8A49B" />
      <Tubes segs={pipes} radius={0.026} color="#3A3833" metalness={0.7} roughness={0.35} />
      {[-TOWER_X, TOWER_X].map((x) => (
        <group key={x} position={[x, 0, TRUSS_Z]}>
          {/* base plate */}
          <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.8, 0.04, 0.8]} />
            <meshStandardMaterial color="#2A2824" metalness={0.6} roughness={0.5} />
          </mesh>
          {/* sandbags */}
          {[-0.28, 0.28].map((dz) => (
            <mesh key={dz} position={[0.05, 0.12, dz]} rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.7]} castShadow>
              <capsuleGeometry args={[0.11, 0.42, 4, 10]} />
              <meshStandardMaterial color="#4A4632" roughness={0.95} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/* ---------- monitors ---------- */

interface MonitorProps {
  w: number;
  h: number;
  position: [number, number, number];
  rotation?: [number, number, number];
  material: THREE.ShaderMaterial;
  pipeY: number;
  tape?: boolean;
}

/** A broadcast monitor: bezel, rear housing, status LED, clamp back to the truss pipe. */
function Monitor({ w, h, position, rotation, material, pipeY, tape }: MonitorProps) {
  const bezel = 0.08;
  const depth = 0.12;
  const clampLen = Math.abs(TRUSS_Z) - depth / 2 + 0.02;
  const dy = pipeY - position[1];
  return (
    <group position={position} rotation={rotation}>
      <RoundedBox args={[w + bezel * 2, h + bezel * 2, depth]} radius={0.025} smoothness={3} castShadow receiveShadow>
        <meshStandardMaterial color="#171614" roughness={0.55} metalness={0.25} />
      </RoundedBox>
      {/* rear housing */}
      <mesh position={[0, 0, -depth / 2 - 0.06]} castShadow>
        <boxGeometry args={[w * 0.62, h * 0.55, 0.12]} />
        <meshStandardMaterial color="#121110" roughness={0.7} />
      </mesh>
      {/* screen */}
      <mesh position={[0, 0, depth / 2 + 0.001]} material={material}>
        <planeGeometry args={[w, h]} />
      </mesh>
      {/* status LED */}
      <mesh position={[w / 2 - 0.05, -h / 2 - bezel / 2, depth / 2 + 0.003]}>
        <circleGeometry args={[0.012, 12]} />
        <meshBasicMaterial color="#5BFF7A" toneMapped={false} />
      </mesh>
      {/* gaffer-tape label on the bezel */}
      {tape && (
        <mesh position={[-w / 2 + 0.22, h / 2 + bezel / 2, depth / 2 + 0.002]} rotation={[0, 0, 0.03]}>
          <planeGeometry args={[0.34, 0.05]} />
          <meshStandardMaterial color="#E9E2CF" roughness={0.9} />
        </mesh>
      )}
      {/* clamp arm back to the pipe */}
      <mesh position={[0, dy / 2, -depth / 2 - clampLen / 2]} castShadow>
        <boxGeometry args={[0.06, Math.max(0.06, Math.abs(dy)), 0.06]} />
        <meshStandardMaterial color="#2A2824" metalness={0.6} roughness={0.45} />
      </mesh>
      <mesh position={[0, dy, -depth / 2 - clampLen / 2]} castShadow>
        <boxGeometry args={[0.07, 0.07, clampLen]} />
        <meshStandardMaterial color="#2A2824" metalness={0.6} roughness={0.45} />
      </mesh>
    </group>
  );
}

/* ---------- cables + dressing ---------- */

const CABLES: { points: [number, number, number][]; color?: string }[] = [
  { points: [[-0.75, 1.5, -0.25], [-0.6, 0.7, -0.4], [-0.9, 0.03, -0.75], [-2.2, 0.02, -1.0], [-3.6, 0.02, -1.3]] },
  { points: [[1.95, 1.55, -0.25], [2.05, 0.9, -0.42], [2.2, 0.03, -0.7], [0.5, 0.02, -1.05], [-3.6, 0.02, -1.4]], color: "#1A1A1A" },
  { points: [[-2.05, 0.68, -0.25], [-2.1, 0.3, -0.38], [-2.3, 0.02, -0.6], [-3.6, 0.02, -1.2]] },
  { points: [[0.45, 0.68, -0.25], [0.4, 0.25, -0.45], [0.2, 0.02, -0.8], [-1.2, 0.02, -1.15], [-3.6, 0.02, -1.5]], color: "#FF7A45" },
  { points: [[-0.8, 0.68, -0.25], [-0.85, 0.3, -0.5], [-1.0, 0.02, -0.9]] },
];

function Dressing() {
  return (
    <group>
      {/* apple boxes: full + half */}
      <group position={[-2.6, 0, 1.25]} rotation={[0, 0.3, 0]}>
        <mesh position={[0, 0.1, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.5, 0.2, 0.3]} />
          <meshStandardMaterial color="#8A6A45" roughness={0.85} />
        </mesh>
        <mesh position={[0.03, 0.25, 0]} rotation={[0, -0.15, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.5, 0.1, 0.3]} />
          <meshStandardMaterial color="#9A7A52" roughness={0.85} />
        </mesh>
      </group>
      {/* coiled cable */}
      <mesh position={[2.45, 0.04, 1.1]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.24, 0.035, 8, 32]} />
        <meshStandardMaterial color="#111111" roughness={0.6} />
      </mesh>
      <mesh position={[2.45, 0.1, 1.1]} rotation={[Math.PI / 2, 0, 0.4]} castShadow>
        <torusGeometry args={[0.22, 0.035, 8, 32]} />
        <meshStandardMaterial color="#111111" roughness={0.6} />
      </mesh>
      {/* actor's mark: a gaffer-tape T on the floor */}
      <mesh position={[-0.2, 0.085, 1.7]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.36, 0.05]} />
        <meshStandardMaterial color="#FFC93C" roughness={0.9} />
      </mesh>
      <mesh position={[-0.2, 0.085, 1.84]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.05, 0.26]} />
        <meshStandardMaterial color="#FFC93C" roughness={0.9} />
      </mesh>
    </group>
  );
}

/* ---------- the set ---------- */

const MAIN = { w: 3.4, h: 2.1, x: -0.75, y: 2.6 };
const SIDE = { w: 1.6, h: 0.95, x: 1.95 };
const SMALL = { w: 1.0, h: 0.6, y: 0.98 };
const SMALL_X = [-2.05, -0.8, 0.45, 1.95];

export function MonitorWall() {
  const low = useUI((s) => s.tier === "low");

  const main = useCanvasTexture(MAIN_SIZE.w, MAIN_SIZE.h, drawScenewrightSite);
  const cine = useCanvasTexture(SIDE_SIZE.w, SIDE_SIZE.h, drawCineshot);
  const cui = useCanvasTexture(SIDE_SIZE.w, SIDE_SIZE.h, (c) => drawCanvasUI(c, 0.6));
  const bars = useCanvasTexture(SMALL_SIZE.w, SMALL_SIZE.h, drawBars);
  const wave = useCanvasTexture(SMALL_SIZE.w, SMALL_SIZE.h, drawWaveform);
  const tc = useCanvasTexture(SMALL_SIZE.w, SMALL_SIZE.h, (c) => drawTimecode(c, 0, true));
  const vec = useCanvasTexture(SMALL_SIZE.w, SMALL_SIZE.h, drawVectorscope);

  const mats = useMemo(() => {
    const visible = (MAIN_SIZE.w / (MAIN.w / MAIN.h)) / MAIN_SIZE.h;
    const m = {
      main: createScreenMaterial(main.tex, { lines: 320, glow: 1.35, seed: 0.1 }),
      cine: createScreenMaterial(cine.tex, { lines: 200, glow: 1.5, seed: 0.4 }),
      cui: createScreenMaterial(cui.tex, { lines: 200, glow: 1.35, seed: 0.7 }),
      bars: createScreenMaterial(bars.tex, { lines: 140, glow: 1.2, seed: 0.2 }),
      wave: createScreenMaterial(wave.tex, { lines: 140, glow: 1.6, seed: 0.5 }),
      tc: createScreenMaterial(tc.tex, { lines: 140, glow: 1.6, seed: 0.8 }),
      vec: createScreenMaterial(vec.tex, { lines: 140, glow: 1.6, seed: 0.3 }),
    };
    m.main.uniforms.windowV.value.set(visible, 0);
    return m;
  }, [main.tex, cine.tex, cui.tex, bars.tex, wave.tex, tc.tex, vec.tex]);

  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);

  // Order screens power on when the camera arrives.
  const powerOrder = useMemo(() => [mats.main, mats.cine, mats.cui, mats.bars, mats.wave, mats.tc, mats.vec], [mats]);
  const arrival = useRef<number | null>(null);
  const lastDraw = useRef({ tc: -1, cui: -1 });

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    const { reducedMotion } = getState();

    for (const m of powerOrder) m.uniforms.time.value = reducedMotion ? 0 : t;

    // Power: standby glow from a distance, staggered flicker-on when the camera arrives.
    const near = Math.abs(motion.target - SET_INDEX) < 0.6;
    if (near && arrival.current === null) arrival.current = t;
    if (!near) arrival.current = null;
    powerOrder.forEach((m, i) => {
      const u = m.uniforms.power;
      if (arrival.current === null || reducedMotion) {
        u.value = THREE.MathUtils.damp(u.value, reducedMotion ? 1 : 0.35, 3, dt);
        return;
      }
      const since = t - arrival.current - i * 0.09;
      if (since < 0) return;
      const flicker = since < 0.25 ? (Math.sin(since * 90) > 0 ? 1 : 0.2) : 1;
      u.value = THREE.MathUtils.damp(u.value, flicker, 18, dt);
    });

    // Main monitor scrolls the site: hold, scroll down, hold, scroll back.
    const win = mats.main.uniforms.windowV.value as THREE.Vector2;
    const maxOff = 1 - win.x;
    const cyc = (t % 16) / 16;
    const seg = (a: number, b: number) => THREE.MathUtils.smootherstep(cyc, a, b);
    win.y = reducedMotion ? 0 : maxOff * (seg(0.2, 0.45) - seg(0.7, 0.95));

    // Live redraws, throttled (canvas uploads aren't free).
    const tcRate = low ? 4 : 12;
    if (Math.floor(t * tcRate) !== lastDraw.current.tc) {
      lastDraw.current.tc = Math.floor(t * tcRate);
      drawTimecode(tc.ctx, timecodeSeconds(), Math.floor(t * 2) % 2 === 0);
      tc.tex.needsUpdate = true;
    }
    if (!low && !reducedMotion && Math.floor(t * 20) !== lastDraw.current.cui) {
      lastDraw.current.cui = Math.floor(t * 20);
      const p = (t % 3) / 2.2; // 2.2s play, 0.8s rest
      drawCanvasUI(cui.ctx, Math.min(1, p));
      cui.tex.needsUpdate = true;
    }
  });

  return (
    <group>
      <Truss />

      <Monitor w={MAIN.w} h={MAIN.h} position={[MAIN.x, MAIN.y, 0]} material={mats.main} pipeY={3.3} tape />
      <Monitor w={SIDE.w} h={SIDE.h} position={[SIDE.x, 3.12, 0.06]} rotation={[0, -0.12, 0]} material={mats.cine} pipeY={3.3} tape />
      <Monitor w={SIDE.w} h={SIDE.h} position={[SIDE.x, 2.03, 0.06]} rotation={[0, -0.12, 0]} material={mats.cui} pipeY={1.88} tape />
      {[mats.bars, mats.wave, mats.tc, mats.vec].map((m, i) => (
        <Monitor
          key={i}
          w={SMALL.w}
          h={SMALL.h}
          position={[SMALL_X[i], SMALL.y, 0.04]}
          rotation={[-0.08, 0, 0]}
          material={m}
          pipeY={0.98}
        />
      ))}

      {CABLES.map((c, i) => (
        <Cable key={i} points={c.points} color={c.color} />
      ))}
      <Dressing />

      {/* screen spill onto the floor and dressing */}
      <pointLight position={[-0.75, 2.4, 1.4]} color="#E8E0CC" intensity={low ? 3 : 5} distance={7} decay={2} />
      {!low && <pointLight position={[2.0, 2.8, 1.0]} color="#4656FF" intensity={3} distance={5} decay={2} />}
    </group>
  );
}
