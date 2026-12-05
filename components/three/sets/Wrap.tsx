"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { getState, useUI } from "@/lib/store";
import { fonts } from "./screens";
import { Cable, useCanvasTexture } from "./shared";

/*
 * SCENE 06 · WRAP
 * The shoot is over. A marquee sign spelling WRAP in bulbs powers up letter
 * by letter as the camera arrives, its border bulbs chasing. The director's
 * chair is turned to face it, name on the back. A ghost light (the one bulb
 * left burning on an empty stage) stands to one side; the day's film cans
 * are stacked on a road case.
 */

const SET_INDEX = 5;
const RISER = 0.08;
const WRAP_SCALE = 1.1;

const METAL = "#2A2826";
const CHROME = "#9E9A92";
const GOLD = "#B8902E";
const WOOD = "#7A5434";

const SIGN = { w: 4.4, h: 1.45, y: 2.75, z: -0.9 };

const BULB_ON = new THREE.Color(2.6, 1.85, 0.85);
const BULB_HALF = new THREE.Color(0.75, 0.5, 0.22);
const BULB_OFF = new THREE.Color(0.11, 0.08, 0.05);

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function Tube({ from, to, r, color = CHROME }: { from: THREE.Vector3; to: THREE.Vector3; r: number; color?: string }) {
  const { pos, q, len } = useMemo(() => {
    const d = new THREE.Vector3().subVectors(to, from);
    return {
      pos: from.clone().addScaledVector(d, 0.5),
      q: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()),
      len: d.length(),
    };
  }, [from, to]);
  return (
    <mesh position={pos} quaternion={q} castShadow>
      <cylinderGeometry args={[r, r, len, 10]} />
      <meshStandardMaterial color={color} metalness={0.6} roughness={0.4} />
    </mesh>
  );
}

/* ---------- marquee sign ---------- */

interface Bulb {
  x: number;
  y: number;
  letter: number;
}

/** Bulb positions that spell `text`, sampled from the text drawn in Anton. */
function letterBulbs(text: string, width: number, height: number): Bulb[] {
  const cols = 46;
  const rows = 14;
  const c = document.createElement("canvas");
  c.width = cols * 4;
  c.height = rows * 4;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.textBaseline = "middle";
  ctx.font = `${c.height * 0.95}px ${fonts().display}`;
  // spread the letters evenly over the width, remembering which is which
  const advances = [...text].map((ch) => ctx.measureText(ch).width);
  const gap = (c.width - advances.reduce((a, b) => a + b, 0)) / (text.length + 1);
  let x = gap;
  const ranges: [number, number][] = [];
  [...text].forEach((ch, i) => {
    ctx.fillText(ch, x, c.height / 2 + 2);
    ranges.push([x, x + advances[i]]);
    x += advances[i] + gap;
  });
  const data = ctx.getImageData(0, 0, c.width, c.height).data;
  const out: Bulb[] = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const px = i * 4 + 2;
      const py = j * 4 + 2;
      if (data[(py * c.width + px) * 4 + 3] < 140) continue;
      const letter = Math.max(0, ranges.findIndex(([a, b]) => px >= a - 1 && px <= b + 1));
      out.push({ x: (px / c.width - 0.5) * width, y: (0.5 - py / c.height) * height, letter });
    }
  }
  return out;
}

function borderBulbs(w: number, h: number, step: number) {
  const out: [number, number][] = [];
  const nx = Math.round(w / step);
  const ny = Math.round(h / step);
  for (let i = 0; i < nx; i++) out.push([-w / 2 + (i * w) / nx, h / 2]);
  for (let j = 0; j < ny; j++) out.push([w / 2, h / 2 - (j * h) / ny]);
  for (let i = 0; i < nx; i++) out.push([w / 2 - (i * w) / nx, -h / 2]);
  for (let j = 0; j < ny; j++) out.push([-w / 2, -h / 2 + (j * h) / ny]);
  return out;
}

const dummy = new THREE.Object3D();

function Marquee({ active, ready }: { active: boolean; ready: boolean }) {
  const [letters, setLetters] = useState<Bulb[]>([]);
  useEffect(() => {
    let live = true;
    const build = () => live && setLetters(letterBulbs("WRAP", SIGN.w - 0.7, SIGN.h - 0.45));
    build();
    document.fonts?.ready.then(build);
    return () => {
      live = false;
    };
  }, []);
  const border = useMemo(() => borderBulbs(SIGN.w - 0.22, SIGN.h - 0.22, 0.16), []);

  const letterMesh = useRef<THREE.InstancedMesh>(null);
  const borderMesh = useRef<THREE.InstancedMesh>(null);

  // place instances
  useEffect(() => {
    const m = letterMesh.current;
    if (!m) return;
    letters.forEach((b, i) => {
      dummy.position.set(b.x, b.y, 0);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, BULB_OFF);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [letters]);
  useEffect(() => {
    const m = borderMesh.current;
    if (!m) return;
    border.forEach(([x, y], i) => {
      dummy.position.set(x, y, 0);
      dummy.updateMatrix();
      m.setMatrixAt(i, dummy.matrix);
      m.setColorAt(i, BULB_OFF);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [border]);

  // power-up on arrival: letters light one by one with a flicker, border chases
  const on = useRef({ at: -1, was: false, tick: -1 });
  const tmp = useMemo(() => new THREE.Color(), []);
  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const s = on.current;
    const here = active && ready;
    if (here && !s.was) s.at = t + 0.35;
    if (!here && s.was) s.at = -1;
    s.was = here;

    const tick = Math.floor(t * 14);
    if (tick === s.tick) return;
    s.tick = tick;
    const rm = getState().reducedMotion;

    const letterLevel = (l: number) => {
      if (!here) return 0;
      if (rm) return 1;
      const start = s.at + l * 0.32;
      if (t < start) return 0;
      if (t < start + 0.22) return Math.sin((t - start) * 90 + l) > 0 ? 1 : 0.15; // flicker on
      return 1;
    };

    const lm = letterMesh.current;
    if (lm && letters.length) {
      letters.forEach((b, i) => {
        const k = letterLevel(b.letter);
        // a faint shimmer between bulbs once lit
        const tw = k === 1 && !rm ? 0.9 + 0.1 * Math.sin(t * 3 + i * 1.7) : 1;
        lm.setColorAt(i, tmp.copy(BULB_OFF).lerp(BULB_ON, k * tw));
      });
      if (lm.instanceColor) lm.instanceColor.needsUpdate = true;
    }

    const bm = borderMesh.current;
    if (bm) {
      const allLit = !here ? 0 : rm ? 1 : t > s.at + 4 * 0.32 ? 1 : 0;
      const step = Math.floor(t * 7);
      border.forEach((_, i) => {
        let c = BULB_OFF;
        if (allLit) c = rm || (i + step) % 3 === 0 ? BULB_ON : BULB_HALF;
        bm.setColorAt(i, c);
      });
      if (bm.instanceColor) bm.instanceColor.needsUpdate = true;
    }
  });

  return (
    <group position={[0, SIGN.y, SIGN.z]}>
      {/* backing box + gold trim */}
      <RoundedBox args={[SIGN.w, SIGN.h, 0.16]} radius={0.03} smoothness={2} castShadow receiveShadow>
        <meshStandardMaterial color="#14110E" roughness={0.7} />
      </RoundedBox>
      {[
        [0, SIGN.h / 2, SIGN.w + 0.04, 0.05],
        [0, -SIGN.h / 2, SIGN.w + 0.04, 0.05],
        [SIGN.w / 2, 0, 0.05, SIGN.h],
        [-SIGN.w / 2, 0, 0.05, SIGN.h],
      ].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0.06]}>
          <boxGeometry args={[w, h, 0.07]} />
          <meshStandardMaterial color={GOLD} metalness={0.8} roughness={0.35} />
        </mesh>
      ))}
      <group position={[0, 0, 0.1]}>
        {letters.length > 0 && (
          <instancedMesh key={letters.length} ref={letterMesh} args={[undefined, undefined, letters.length]}>
            <sphereGeometry args={[0.04, 10, 8]} />
            <meshBasicMaterial toneMapped={false} />
          </instancedMesh>
        )}
        <instancedMesh ref={borderMesh} args={[undefined, undefined, border.length]}>
          <sphereGeometry args={[0.032, 8, 6]} />
          <meshBasicMaterial toneMapped={false} />
        </instancedMesh>
      </group>
      {/* hung from the grid */}
      {[-1, 1].map((sx) => (
        <Tube key={sx} from={v(sx * (SIGN.w / 2 - 0.4), SIGN.h / 2, 0)} to={v(sx * (SIGN.w / 2 - 0.4), 4.5, 0)} r={0.008} color="#1A1A1A" />
      ))}
    </group>
  );
}

/* ---------- director's chair ---------- */

function DirectorsChair() {
  const back = useCanvasTexture(512, 176, (ctx) => {
    const f = fonts();
    ctx.fillStyle = "#121212";
    ctx.fillRect(0, 0, 512, 176);
    ctx.fillStyle = "#FFC93C";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = `92px ${f.display}`;
    ctx.fillText("WEERABAHU", 256, 74);
    ctx.fillStyle = "#EDE6D6";
    ctx.font = `500 26px ${f.mono}`;
    ctx.fillText("D I R E C T O R", 256, 146);
  });

  const W = 0.62; // seat width
  const D = 0.46;
  const SEAT = 0.82;
  return (
    // turned away from the lens, toward the sign: we read the name on the back
    <group position={[-0.95, 0, 0.55]} rotation={[0, Math.PI + 0.32, 0]}>
      {[-1, 1].map((sx) => (
        <group key={sx} position={[(sx * W) / 2, 0, 0]}>
          {/* legs + X brace on each side */}
          <Tube from={v(0, 0, D / 2)} to={v(0, SEAT + 0.3, D / 2)} r={0.022} color={WOOD} />
          <Tube from={v(0, 0, -D / 2)} to={v(0, SEAT + 0.62, -D / 2 - 0.04)} r={0.022} color={WOOD} />
          <Tube from={v(0, 0.08, D / 2)} to={v(0, SEAT - 0.04, -D / 2)} r={0.016} color={WOOD} />
          <Tube from={v(0, 0.08, -D / 2)} to={v(0, SEAT - 0.04, D / 2)} r={0.016} color={WOOD} />
          <Tube from={v(0, 0.03, D / 2)} to={v(0, 0.03, -D / 2)} r={0.016} color={WOOD} />
          {/* armrest */}
          <mesh position={[0, SEAT + 0.3, 0]} castShadow>
            <boxGeometry args={[0.07, 0.035, D + 0.12]} />
            <meshStandardMaterial color={WOOD} roughness={0.6} />
          </mesh>
        </group>
      ))}
      {/* canvas seat */}
      <mesh position={[0, SEAT, 0]} castShadow receiveShadow>
        <boxGeometry args={[W, 0.02, D]} />
        <meshStandardMaterial color="#121212" roughness={0.95} />
      </mesh>
      {/* canvas back, name printed on the outside */}
      <group position={[0, SEAT + 0.48, -D / 2 - 0.03]}>
        <mesh castShadow>
          <boxGeometry args={[W + 0.04, 0.22, 0.012]} />
          <meshStandardMaterial color="#121212" roughness={0.95} />
        </mesh>
        <mesh position={[0, 0, -0.007]} rotation={[0, Math.PI, 0]}>
          <planeGeometry args={[W, (W * 176) / 512]} />
          <meshStandardMaterial map={back.tex} roughness={0.9} />
        </mesh>
      </group>
      {/* call sheet left on the seat */}
      <group position={[0.08, SEAT + 0.018, 0.04]} rotation={[-Math.PI / 2, 0, 0.4]}>
        <mesh>
          <planeGeometry args={[0.22, 0.3]} />
          <meshStandardMaterial color="#EDE6D6" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.13, 0.004]}>
          <boxGeometry args={[0.09, 0.03, 0.01]} />
          <meshStandardMaterial color={CHROME} metalness={0.7} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

/* ---------- ghost light ---------- */

function GhostLight({ low }: { low: boolean }) {
  const base = v(-2.65, 0, -0.1);
  const top = 1.55;
  const bulb = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((s) => {
    if (!bulb.current || getState().reducedMotion) return;
    const t = s.clock.elapsedTime;
    const k = 1 + Math.sin(t * 11) * 0.03 + Math.sin(t * 2.3) * 0.04;
    bulb.current.color.setRGB(3.2 * k, 2.5 * k, 1.5 * k);
  });
  return (
    <group position={base}>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.5;
        return <Tube key={i} from={v(Math.cos(a) * 0.34, 0.02, Math.sin(a) * 0.34)} to={v(0, 0.42, 0)} r={0.016} color={CHROME} />;
      })}
      <Tube from={v(0, 0.38, 0)} to={v(0, top, 0)} r={0.02} color={CHROME} />
      <group position={[0, top + 0.16, 0]}>
        <mesh>
          <sphereGeometry args={[0.06, 16, 12]} />
          <meshBasicMaterial ref={bulb} color={[3.2, 2.5, 1.5]} toneMapped={false} />
        </mesh>
        {/* wire cage */}
        <mesh>
          <sphereGeometry args={[0.13, 10, 6]} />
          <meshBasicMaterial color="#3A3631" wireframe />
        </mesh>
        <mesh position={[0, -0.13, 0]}>
          <cylinderGeometry args={[0.05, 0.04, 0.06, 12]} />
          <meshStandardMaterial color={METAL} metalness={0.5} roughness={0.4} />
        </mesh>
        <pointLight color="#FFD9A0" intensity={low ? 2 : 4} distance={4.5} decay={2} />
      </group>
      <Cable
        points={[
          [0.02, top - 0.1, 0.02],
          [0.05, 0.4, 0.05],
          [0.2, 0.02, 0.3],
          [0.9, 0.02, -0.6],
        ]}
        radius={0.01}
      />
    </group>
  );
}

/* ---------- film cans on a road case ---------- */

function FilmCans() {
  return (
    <group position={[2.0, 0, 0.35]} rotation={[0, -0.35, 0]}>
      {/* road case */}
      <RoundedBox args={[1.0, 0.5, 0.6]} radius={0.02} smoothness={2} position={[0, 0.25, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#1B1A18" roughness={0.75} />
      </RoundedBox>
      {[-1, 1].map((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 0.48, 0.25, sz * 0.28]}>
            <boxGeometry args={[0.06, 0.52, 0.06]} />
            <meshStandardMaterial color={CHROME} metalness={0.8} roughness={0.3} />
          </mesh>
        )),
      )}
      {/* stacked cans, the top one taped and labelled in yellow */}
      {[0, 1, 2].map((i) => (
        <group key={i} position={[-0.12 + i * 0.015, 0.54 + i * 0.075, 0.02]} rotation={[0, i * 0.4, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.3, 0.3, 0.07, 32]} />
            <meshStandardMaterial color="#5C5850" metalness={0.75} roughness={0.35} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.302, 0.302, 0.025, 32, 1, true]} />
            <meshStandardMaterial color={i === 2 ? "#FFC93C" : "#EDE6D6"} roughness={0.8} side={THREE.DoubleSide} />
          </mesh>
        </group>
      ))}
      {/* a reel leaning on the case */}
      <group position={[0.42, 0.3, 0.38]} rotation={[0.12, -0.6, 0]}>
        <mesh castShadow>
          <torusGeometry args={[0.26, 0.018, 8, 36]} />
          <meshStandardMaterial color={CHROME} metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.17, 0.17, 0.05, 28]} />
          <meshStandardMaterial color="#2A2520" roughness={0.6} />
        </mesh>
        {[0, 1, 2].map((i) => (
          <mesh key={i} rotation={[0, 0, (i * Math.PI * 2) / 3]} position={[0, 0, 0.03]}>
            <boxGeometry args={[0.04, 0.5, 0.012]} />
            <meshStandardMaterial color={CHROME} metalness={0.8} roughness={0.3} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/** A coil of cable on the floor. */
function CableCoil() {
  return (
    <group position={[0.65, 0.02, 1.1]} rotation={[-Math.PI / 2, 0, 0]}>
      {[0.2, 0.17, 0.215, 0.185].map((r, i) => (
        <mesh key={i} position={[i * 0.012, i * 0.01, i * 0.012]} castShadow>
          <torusGeometry args={[r, 0.012, 6, 40]} />
          <meshStandardMaterial color="#0C0C0C" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- the set ---------- */

export function Wrap() {
  const low = useUI((s) => s.tier === "low");
  const active = useUI((s) => s.scene === SET_INDEX);
  const ready = useUI((s) => s.sceneReady);
  return (
    <group position={[0, RISER, 0]} scale={WRAP_SCALE}>
      <Marquee active={active} ready={ready} />
      <DirectorsChair />
      <GhostLight low={low} />
      <FilmCans />
      <CableCoil />
    </group>
  );
}
