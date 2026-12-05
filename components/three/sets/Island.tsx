"use client";

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getState, motion, useUI } from "@/lib/store";
import { fonts } from "./screens";
import { useCanvasTexture } from "./shared";
import {
  BASIN_R,
  SEABED,
  buildFoam,
  buildTerrain,
  coastRadius,
  heightAt,
  inWip,
  landPoint,
  treeSpots,
  WIP_FROM,
  WIP_TO,
} from "./islandTerrain";

/*
 * SCENE 04 · THE MINIATURE — Ignitive Labs Island
 * A maquette on a model-maker's bench: a low-poly island in a resin-water
 * basin on a slow turntable. One side is finished; the other is still grey
 * clay with a wireframe and a transform gizmo over it, because the real
 * project is in progress in Blender.
 */

const SET_INDEX = 3;
const RISER = 0.08;
// Modelled at bench scale, shown 1.3x so the miniature holds its own in the wide shot.
export const ISLAND_SET_SCALE = 1.3;
const TABLE = { w: 4.4, d: 3.2, top: 1.0 };
const PLINTH_R = 1.45;
const PLINTH_H = 0.3;
const SPIN = 0.06; // rad/s
const START_ANGLE = -1.8; // brings the WIP side round to the front-right

/* ---------- island pieces ---------- */

function Terrain({ low }: { low: boolean }) {
  const { terrain, wire } = useMemo(() => buildTerrain(low ? 20 : 30, low ? 48 : 80), [low]);
  useEffect(
    () => () => {
      terrain.dispose();
      wire.dispose();
    },
    [terrain, wire],
  );
  return (
    <group>
      <mesh geometry={terrain} castShadow receiveShadow>
        <meshStandardMaterial vertexColors flatShading roughness={0.85} />
      </mesh>
      <lineSegments geometry={wire} position={[0, 0.003, 0]}>
        <lineBasicMaterial color="#F5A623" transparent opacity={0.55} toneMapped={false} />
      </lineSegments>
    </group>
  );
}

function Water({ low }: { low: boolean }) {
  const mesh = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => {
    const g = new THREE.RingGeometry(0.02, BASIN_R, low ? 40 : 72, low ? 8 : 14).toNonIndexed();
    g.rotateX(-Math.PI / 2);
    g.computeVertexNormals();
    return g;
  }, [low]);
  const base = useMemo(() => Float32Array.from(geo.attributes.position.array as Float32Array), [geo]);
  useEffect(() => () => geo.dispose(), [geo]);

  useFrame((state) => {
    if (low || getState().reducedMotion || Math.abs(motion.target - SET_INDEX) > 1.2) return;
    const t = state.clock.elapsedTime;
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    for (let i = 0; i < arr.length; i += 3) {
      const x = base[i], z = base[i + 2];
      arr[i + 1] = 0.011 * Math.sin(x * 7 + t * 1.5) + 0.008 * Math.sin(z * 8.3 - t * 1.2) + 0.004 * Math.sin((x + z) * 15 + t * 2.3);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  });

  return (
    <mesh ref={mesh} geometry={geo} receiveShadow>
      <meshStandardMaterial
        color="#1E4FBF"
        flatShading
        roughness={0.15}
        metalness={0.1}
        transparent
        opacity={0.82}
      />
    </mesh>
  );
}

function Foam({ low }: { low: boolean }) {
  const geo = useMemo(() => buildFoam(low ? 64 : 128), [low]);
  const mat = useRef<THREE.MeshBasicMaterial>(null);
  useEffect(() => () => geo.dispose(), [geo]);
  useFrame((s) => {
    if (mat.current && !getState().reducedMotion) mat.current.opacity = 0.55 + 0.2 * Math.sin(s.clock.elapsedTime * 1.7);
  });
  return (
    <mesh geometry={geo} position={[0, 0.016, 0]}>
      <meshBasicMaterial ref={mat} color="#F4F1EA" transparent opacity={0.6} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Lighthouse({ at }: { at: THREE.Vector3 }) {
  const beam = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (beam.current && !getState().reducedMotion) beam.current.rotation.y += dt * 1.1;
  });
  const seg = 0.075;
  return (
    <group position={at}>
      {/* rock base */}
      <mesh position={[0, -0.01, 0]} castShadow>
        <cylinderGeometry args={[0.075, 0.09, 0.05, 8]} />
        <meshStandardMaterial color="#8A8378" flatShading roughness={0.9} />
      </mesh>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0, 0.015 + seg / 2 + i * seg, 0]} castShadow>
          <cylinderGeometry args={[0.048 - (i + 1) * 0.004, 0.048 - i * 0.004, seg, 16]} />
          <meshStandardMaterial color={i % 2 ? "#FF7A45" : "#F4F1EA"} roughness={0.6} />
        </mesh>
      ))}
      <group position={[0, 0.015 + seg * 4, 0]}>
        {/* gallery */}
        <mesh castShadow>
          <cylinderGeometry args={[0.045, 0.045, 0.012, 16]} />
          <meshStandardMaterial color="#222222" roughness={0.5} />
        </mesh>
        {/* lantern */}
        <mesh position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.024, 0.024, 0.045, 12]} />
          <meshBasicMaterial color={[3.5, 3, 1.8]} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.068, 0]} castShadow>
          <coneGeometry args={[0.034, 0.04, 12]} />
          <meshStandardMaterial color="#C24A2C" roughness={0.5} />
        </mesh>
        {/* rotating beams */}
        <group ref={beam} position={[0, 0.03, 0]}>
          {[0, Math.PI].map((r) => (
            <mesh key={r} rotation={[0, r, Math.PI / 2]} position={[Math.cos(r) * 0.3, 0, -Math.sin(r) * 0.3]}>
              <coneGeometry args={[0.045, 0.6, 16, 1, true]} />
              <meshBasicMaterial
                color="#FFE7B3"
                transparent
                opacity={0.07}
                depthWrite={false}
                blending={THREE.AdditiveBlending}
                side={THREE.DoubleSide}
                toneMapped={false}
              />
            </mesh>
          ))}
        </group>
        <pointLight position={[0, 0.03, 0]} color="#FFD49A" intensity={0.25} distance={0.8} decay={2} />
      </group>
    </group>
  );
}

function Trees({ spots, clay, sway }: { spots: THREE.Vector3[]; clay?: boolean; sway: boolean }) {
  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  const kinds = useMemo(() => spots.map((_, i) => (i % 3 === 0 ? "pine" : "round")), [spots]);
  const scales = useMemo(() => spots.map((_, i) => 0.75 + ((i * 37) % 10) / 20), [spots]);

  const place = (t: number) => {
    const tm = trunks.current, cm = crowns.current;
    if (!tm || !cm) return;
    const o = new THREE.Object3D();
    spots.forEach((p, i) => {
      const s = scales[i];
      o.position.set(p.x, p.y + 0.03 * s, p.z);
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(s);
      o.updateMatrix();
      tm.setMatrixAt(i, o.matrix);
      const lean = sway ? Math.sin(t * 1.8 + i * 1.3) * 0.06 : 0;
      o.position.set(p.x, p.y + (kinds[i] === "pine" ? 0.1 : 0.085) * s, p.z);
      o.rotation.set(lean, i, lean * 0.6);
      o.scale.set(s, kinds[i] === "pine" ? s * 1.6 : s, s);
      o.updateMatrix();
      cm.setMatrixAt(i, o.matrix);
    });
    tm.instanceMatrix.needsUpdate = true;
    cm.instanceMatrix.needsUpdate = true;
  };

  useLayoutEffect(() => {
    const cm = crowns.current;
    if (!cm) return;
    const greens = ["#24814A", "#2E9A57", "#1F6E3F", "#3FBF6B"];
    spots.forEach((_, i) => cm.setColorAt(i, new THREE.Color(clay ? "#A9A398" : greens[i % greens.length])));
    if (cm.instanceColor) cm.instanceColor.needsUpdate = true;
    place(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spots, clay]);

  useFrame((s) => {
    if (sway && !getState().reducedMotion && Math.abs(motion.target - SET_INDEX) < 1.2) place(s.clock.elapsedTime);
  });

  return (
    <group>
      <instancedMesh ref={trunks} args={[undefined, undefined, spots.length]} castShadow>
        <cylinderGeometry args={[0.008, 0.011, 0.06, 6]} />
        <meshStandardMaterial color={clay ? "#9E988D" : "#6B4A33"} flatShading roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={crowns} args={[undefined, undefined, spots.length]} castShadow>
        <icosahedronGeometry args={[0.05, 0]} />
        <meshStandardMaterial flatShading roughness={0.85} />
      </instancedMesh>
    </group>
  );
}

function Hut({ at }: { at: THREE.Vector3 }) {
  return (
    <group position={at} rotation={[0, 0.6, 0]}>
      <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.09, 0.06, 0.07]} />
        <meshStandardMaterial color="#EDE6D6" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.078, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[0.075, 0.05, 4]} />
        <meshStandardMaterial color="#FF7A45" flatShading roughness={0.7} />
      </mesh>
      <mesh position={[0.046, 0.032, 0]}>
        <planeGeometry args={[0.02, 0.03]} />
        <meshBasicMaterial color={[2.2, 1.8, 1]} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function Dock({ angle }: { angle: number }) {
  const rc = coastRadius(angle);
  const len = 0.3;
  const mid = rc - 0.04 + len / 2;
  return (
    <group rotation={[0, -angle, 0]}>
      <mesh position={[mid, 0.03, 0]} castShadow receiveShadow>
        <boxGeometry args={[len, 0.008, 0.06]} />
        <meshStandardMaterial color="#8A6A45" roughness={0.9} />
      </mesh>
      {[0.05, 0.15, 0.25].map((d) =>
        [-1, 1].map((s) => (
          <mesh key={`${d}${s}`} position={[rc - 0.04 + d, 0.005, s * 0.028]}>
            <cylinderGeometry args={[0.005, 0.005, 0.06, 6]} />
            <meshStandardMaterial color="#5A3E2B" roughness={0.9} />
          </mesh>
        )),
      )}
    </group>
  );
}

function Boat({ angle }: { angle: number }) {
  const ref = useRef<THREE.Group>(null);
  const r = coastRadius(angle) + 0.33;
  useFrame((s) => {
    if (!ref.current || getState().reducedMotion) return;
    const t = s.clock.elapsedTime;
    ref.current.position.y = 0.012 + Math.sin(t * 1.4) * 0.006;
    ref.current.rotation.z = Math.sin(t * 1.1) * 0.06;
    ref.current.rotation.x = Math.sin(t * 0.9 + 1) * 0.05;
  });
  return (
    <group rotation={[0, -angle, 0]}>
      <group ref={ref} position={[r, 0.012, 0.09]}>
        <mesh castShadow>
          <boxGeometry args={[0.12, 0.022, 0.045]} />
          <meshStandardMaterial color="#F4F1EA" roughness={0.6} />
        </mesh>
        <mesh position={[0.07, 0, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[1, 1, 0.55]} castShadow>
          <coneGeometry args={[0.04, 0.04, 4, 1]} />
          <meshStandardMaterial color="#F4F1EA" flatShading roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.006, 0]}>
          <boxGeometry args={[0.122, 0.006, 0.047]} />
          <meshStandardMaterial color="#FF7A45" roughness={0.6} />
        </mesh>
        <mesh position={[-0.02, 0.025, 0]} castShadow>
          <boxGeometry args={[0.04, 0.03, 0.035]} />
          <meshStandardMaterial color="#2B3FF5" roughness={0.6} />
        </mesh>
      </group>
    </group>
  );
}

/** Blender-style transform gizmo hovering over the unfinished side. */
function Gizmo({ at }: { at: THREE.Vector3 }) {
  const axis = (color: string, rot: [number, number, number]) => (
    <group rotation={rot}>
      <mesh position={[0, 0.09, 0]}>
        <cylinderGeometry args={[0.005, 0.005, 0.18, 6]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.19, 0]}>
        <coneGeometry args={[0.016, 0.04, 10]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
    </group>
  );
  return (
    <group position={[at.x, at.y + 0.22, at.z]}>
      {axis("#6BCB3B", [0, 0, 0])}
      {axis("#E5484D", [0, 0, -Math.PI / 2])}
      {axis("#3B82F6", [Math.PI / 2, 0, 0])}
      <mesh>
        <sphereGeometry args={[0.014, 12, 8]} />
        <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
      </mesh>
      {/* dashed line down to the selected vertex */}
      <mesh position={[0, -0.11, 0]}>
        <cylinderGeometry args={[0.002, 0.002, 0.22, 4]} />
        <meshBasicMaterial color="#F5A623" toneMapped={false} />
      </mesh>
    </group>
  );
}

function Rocks() {
  const spots = useMemo(() => {
    const out: [THREE.Vector3, number][] = [];
    for (let i = 0; i < 9; i++) {
      const a = i * 0.83 + 0.4;
      if (inWip(Math.cos(a), Math.sin(a))) continue;
      const r = coastRadius(a) + 0.02;
      out.push([new THREE.Vector3(Math.cos(a) * r, 0.0, Math.sin(a) * r), 0.025 + (i % 3) * 0.012]);
    }
    return out;
  }, []);
  return (
    <group>
      {spots.map(([p, s], i) => (
        <mesh key={i} position={p} rotation={[i, i * 2, 0]} castShadow>
          <dodecahedronGeometry args={[s, 0]} />
          <meshStandardMaterial color="#7D766B" flatShading roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

function IslandModel() {
  const low = useUI((s) => s.tier === "low");
  const spin = useRef<THREE.Group>(null);

  const lighthouse = useMemo(() => landPoint(0.5, 0.07), []);
  const hut = useMemo(() => landPoint(1.25, 0.28), []);
  const gizmoAt = useMemo(() => {
    const a = (WIP_FROM + WIP_TO) / 2;
    const r = coastRadius(a) * 0.55;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    return new THREE.Vector3(x, heightAt(x, z), z);
  }, []);
  const trees = useMemo(() => treeSpots(low ? 16 : 28, false, 7, [lighthouse, hut]), [low, lighthouse, hut]);
  const clayTrees = useMemo(() => treeSpots(5, true, 13, [gizmoAt]), [gizmoAt]);

  useFrame((_, dt) => {
    if (!spin.current) return;
    if (getState().reducedMotion) spin.current.rotation.y = START_ANGLE;
    else spin.current.rotation.y += dt * SPIN;
  });

  return (
    <group ref={spin} rotation={[0, START_ANGLE, 0]}>
      {/* seabed */}
      <mesh position={[0, SEABED - 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[BASIN_R, 64]} />
        <meshStandardMaterial color="#143A7A" roughness={0.9} />
      </mesh>
      <Terrain low={low} />
      <Water low={low} />
      <Foam low={low} />
      <Rocks />
      <Lighthouse at={lighthouse} />
      <Hut at={hut} />
      <Dock angle={2.3} />
      <Boat angle={2.3} />
      <Trees spots={trees} sway={!low} />
      <Trees spots={clayTrees} clay sway={false} />
      <Gizmo at={gizmoAt} />
    </group>
  );
}

/* ---------- bench + dressing ---------- */

function drawCuttingMat(ctx: CanvasRenderingContext2D) {
  const w = 1024, h = 744;
  ctx.fillStyle = "#2E5A4C";
  ctx.fillRect(0, 0, w, h);
  for (let x = 0; x <= w; x += 16) {
    ctx.fillStyle = x % 80 === 0 ? "#6FA08C" : "#44786A";
    ctx.fillRect(x, 0, x % 80 === 0 ? 2 : 1, h);
  }
  for (let y = 0; y <= h; y += 16) {
    ctx.fillStyle = y % 80 === 0 ? "#6FA08C" : "#44786A";
    ctx.fillRect(0, y, w, y % 80 === 0 ? 2 : 1);
  }
  // 45° guide lines
  ctx.strokeStyle = "#6FA08C88";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(h, 0);
  ctx.moveTo(w - h, h);
  ctx.lineTo(w, 0);
  ctx.stroke();
}

const LABEL = { w: 640, h: 360 };
function drawLabel(ctx: CanvasRenderingContext2D) {
  const f = fonts();
  ctx.fillStyle = "#F3EDE0";
  ctx.fillRect(0, 0, LABEL.w, LABEL.h);
  ctx.fillStyle = "#111111";
  ctx.font = `72px ${f.display}`;
  ctx.fillText("IGNITIVE LABS", 40, 110);
  ctx.font = `500 24px ${f.mono}`;
  ctx.fillText("ISLAND · MAQUETTE", 42, 160);
  ctx.fillStyle = "#E23A2E";
  ctx.fillText("WIP · MODELLED IN BLENDER", 42, 214);
  ctx.fillStyle = "#6B6457";
  ctx.fillText("ignitivelabs.net", 42, 316);
  ctx.fillStyle = "#FFC93C";
  ctx.fillRect(LABEL.w - 70, 0, 30, LABEL.h);
}

function Bench() {
  const mat = useCanvasTexture(1024, 744, drawCuttingMat);
  const label = useCanvasTexture(LABEL.w, LABEL.h, drawLabel);
  const T = TABLE.top;
  return (
    <group>
      {/* top + legs */}
      <mesh position={[0, T - 0.04, 0]} castShadow receiveShadow>
        <boxGeometry args={[TABLE.w, 0.08, TABLE.d]} />
        <meshStandardMaterial color="#6B4A33" roughness={0.7} />
      </mesh>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * (TABLE.w / 2 - 0.12), (T - 0.08) / 2, sz * (TABLE.d / 2 - 0.12)]} castShadow>
            <boxGeometry args={[0.1, T - 0.08, 0.1]} />
            <meshStandardMaterial color="#5A3E2B" roughness={0.75} />
          </mesh>
        )),
      )}
      {/* stretchers */}
      {[-1, 1].map((sx) => (
        <mesh key={sx} position={[sx * (TABLE.w / 2 - 0.12), 0.22, 0]} castShadow>
          <boxGeometry args={[0.06, 0.06, TABLE.d - 0.3]} />
          <meshStandardMaterial color="#5A3E2B" roughness={0.75} />
        </mesh>
      ))}
      {/* cutting mat */}
      <mesh position={[0, T + 0.002, 0.05]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[4.0, 2.9]} />
        <meshStandardMaterial map={mat.tex} roughness={0.95} />
      </mesh>

      {/* museum-style label, propped at the front left */}
      <group position={[-1.5, T + 0.12, 1.2]} rotation={[-0.75, 0.25, 0]}>
        <mesh castShadow>
          <planeGeometry args={[0.56, 0.315]} />
          <meshStandardMaterial map={label.tex} roughness={0.9} />
        </mesh>
        <mesh position={[0, 0, -0.006]}>
          <boxGeometry args={[0.58, 0.33, 0.01]} />
          <meshStandardMaterial color="#1A1A1A" roughness={0.6} />
        </mesh>
      </group>

      {/* paint pots */}
      {(["#1E4FBF", "#3FBF6B", "#FF7A45", "#EDE6D6"] as const).map((c, i) => (
        <group key={c} position={[1.45 + (i % 2) * 0.16, T, 0.95 + Math.floor(i / 2) * 0.16]}>
          <mesh position={[0, 0.04, 0]} castShadow>
            <cylinderGeometry args={[0.05, 0.05, 0.08, 16]} />
            <meshStandardMaterial color="#DAD6CC" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.081, 0]}>
            <circleGeometry args={[0.045, 16]} />
            <meshStandardMaterial color={c} roughness={0.3} />
          </mesh>
        </group>
      ))}
      {/* brush jar */}
      <group position={[1.85, T, -0.9]}>
        <mesh position={[0, 0.07, 0]} castShadow>
          <cylinderGeometry args={[0.06, 0.055, 0.14, 16, 1, true]} />
          <meshStandardMaterial color="#9FB8B0" roughness={0.1} transparent opacity={0.5} side={THREE.DoubleSide} />
        </mesh>
        {[-0.15, 0.05, 0.2].map((r, i) => (
          <mesh key={i} position={[i * 0.015 - 0.015, 0.16, 0]} rotation={[0, 0, r]} castShadow>
            <cylinderGeometry args={[0.006, 0.008, 0.26, 6]} />
            <meshStandardMaterial color={["#C24A2C", "#111111", "#EDE6D6"][i]} roughness={0.5} />
          </mesh>
        ))}
      </group>
      {/* craft knife */}
      <group position={[-1.7, T + 0.01, 0.55]} rotation={[0, 0.5, Math.PI / 2]}>
        <mesh castShadow>
          <cylinderGeometry args={[0.009, 0.009, 0.16, 10]} />
          <meshStandardMaterial color="#B8B8B8" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.095, 0]}>
          <coneGeometry args={[0.008, 0.03, 4]} />
          <meshStandardMaterial color="#E8E8E8" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>
      {/* offcut of foam board */}
      <mesh position={[-1.75, T + 0.01, -0.85]} rotation={[0, 0.3, 0]} castShadow>
        <boxGeometry args={[0.4, 0.02, 0.28]} />
        <meshStandardMaterial color="#F4F1EA" roughness={0.9} />
      </mesh>
    </group>
  );
}

/** Turntable plinth holding the island, tipped toward the camera a touch. */
function Turntable() {
  const T = TABLE.top;
  return (
    <group position={[0, T, -0.15]} rotation={[0.1, 0, 0]}>
      {/* lazy-susan base */}
      <mesh position={[0, 0.025, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[1.1, 1.15, 0.05, 48]} />
        <meshStandardMaterial color="#1E1D1B" metalness={0.5} roughness={0.4} />
      </mesh>
      {/* plinth */}
      <mesh position={[0, 0.05 + PLINTH_H / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[PLINTH_R, PLINTH_R + 0.03, PLINTH_H, 64]} />
        <meshStandardMaterial color="#5A3E2B" roughness={0.6} />
      </mesh>
      {/* brass band */}
      <mesh position={[0, 0.05 + PLINTH_H * 0.7, 0]}>
        <cylinderGeometry args={[PLINTH_R + 0.012, PLINTH_R + 0.012, 0.02, 64, 1, true]} />
        <meshStandardMaterial color="#C9A45C" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* basin rim */}
      <mesh position={[0, 0.05 + PLINTH_H + 0.035, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[BASIN_R + 0.02, 0.035, 10, 72]} />
        <meshStandardMaterial color="#4A3324" roughness={0.6} />
      </mesh>
      {/* island: water level sits just under the rim */}
      <group position={[0, 0.05 + PLINTH_H + 0.04, 0]}>
        <IslandModel />
      </group>
    </group>
  );
}

export function Island() {
  return (
    <group position={[0, RISER, 0]} scale={ISLAND_SET_SCALE}>
      <Bench />
      <Turntable />
    </group>
  );
}
