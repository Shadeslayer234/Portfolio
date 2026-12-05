"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { getState, motion, timecodeSeconds, useUI } from "@/lib/store";
import { playClap } from "@/lib/sound";
import { FACE, STICK, TC, TC_RECT, drawSlateFace, drawStick, drawTimecode } from "./slateScreens";
import { Cable, useCanvasTexture } from "./shared";

/*
 * SCENE 01 · OPENING — the slate
 * A big smart slate held up on a C-stand: chalk grid with the name, role and
 * take, a running red LED timecode, and a hinged clapper stick that lifts and
 * snaps shut when the visitor lands here. Around it: apple boxes with the
 * crew's coffee and gaffer tape, an LED panel lighting the board, a floor mark.
 */

const RISER = 0.08;
const SLATE_SCALE = 1.12;
const BW = 2.6;
const BH = (BW * FACE.h) / FACE.w;
const BOARD_Y = 2.1;
const BOARD_T = 0.07;
const STICK_H = 0.24;
const STICK_T = 0.08;
const BOARD_TOP = BOARD_Y + BH / 2;
const HINGE_Y = BOARD_TOP + STICK_H;

const OPEN = 0.55; // radians the stick lifts before a clap
const IDLE_OPEN = 0.42; // resting open while the camera is elsewhere

const METAL = "#2A2826";
const CHROME = "#9E9A92";
const WOOD = "#B9874F";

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
      <meshStandardMaterial color={color} metalness={0.7} roughness={0.35} />
    </mesh>
  );
}

/* ---------- C-stand holding the board ---------- */

function CStand() {
  const col = v(0, 0, -0.3);
  // turtle base: three legs at staggered heights, one long
  const legs = [
    { a: -2.2, y: 0.42, r: 0.75 },
    { a: -0.3, y: 0.5, r: 0.62 },
    { a: 1.6, y: 0.58, r: 0.62 },
  ];
  return (
    <group>
      {legs.map((l, i) => {
        const foot = v(col.x + Math.cos(l.a) * l.r, 0.03, col.z + Math.sin(l.a) * l.r);
        return (
          <group key={i}>
            <Tube from={v(col.x, l.y, col.z)} to={foot} r={0.022} />
            {i === 0 && (
              <mesh position={[foot.x * 0.75, 0.09, foot.z * 0.8 + col.z * 0.2]} rotation={[0, -l.a, Math.PI / 2]} scale={[1, 1, 0.7]} castShadow>
                <capsuleGeometry args={[0.1, 0.32, 4, 10]} />
                <meshStandardMaterial color="#4A4632" roughness={0.95} />
              </mesh>
            )}
          </group>
        );
      })}
      <Tube from={v(col.x, 0.35, col.z)} to={v(col.x, 1.25, col.z)} r={0.03} />
      <Tube from={v(col.x, 1.2, col.z)} to={v(col.x, 1.85, col.z)} r={0.022} />
      {/* riser knuckles */}
      {[1.22, 1.85].map((y) => (
        <mesh key={y} position={[col.x, y, col.z]} castShadow>
          <cylinderGeometry args={[0.045, 0.045, 0.07, 12]} />
          <meshStandardMaterial color={METAL} metalness={0.5} roughness={0.4} />
        </mesh>
      ))}
      {/* grip head + short arm clamped to the back of the board */}
      <mesh position={[col.x, 1.9, col.z]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.07, 0.07, 0.06, 16]} />
        <meshStandardMaterial color={METAL} metalness={0.5} roughness={0.4} />
      </mesh>
      <Tube from={v(col.x, 1.9, col.z)} to={v(col.x, 1.9, -BOARD_T / 2 - 0.02)} r={0.018} />
      <mesh position={[0, 1.9, -BOARD_T / 2 - 0.03]} castShadow>
        <boxGeometry args={[0.16, 0.1, 0.04]} />
        <meshStandardMaterial color={METAL} metalness={0.5} roughness={0.4} />
      </mesh>
      {/* T-handle knob */}
      <Tube from={v(0.02, 1.9, col.z)} to={v(0.16, 1.9, col.z)} r={0.012} color={METAL} />
    </group>
  );
}

/* ---------- props ---------- */

function AppleBox({ size, position, rotation = 0 }: { size: [number, number, number]; position: [number, number, number]; rotation?: number }) {
  const [w, h, d] = size;
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <RoundedBox args={size} radius={0.012} smoothness={2} castShadow receiveShadow>
        <meshStandardMaterial color={WOOD} roughness={0.8} />
      </RoundedBox>
      {/* hand holes on the long sides */}
      {[1, -1].map((s) => (
        <mesh key={s} position={[0, 0, (s * d) / 2 + s * 0.001]} rotation={[0, s > 0 ? 0 : Math.PI, 0]}>
          <planeGeometry args={[w * 0.28, h * 0.28]} />
          <meshStandardMaterial color="#2A1C0F" roughness={1} />
        </mesh>
      ))}
    </group>
  );
}

function Props() {
  return (
    <group>
      {/* apple boxes, crew coffee, gaffer tape, marker */}
      <group position={[1.95, 0, 0.45]}>
        <AppleBox size={[0.7, 0.26, 0.42]} position={[0, 0.13, 0]} rotation={-0.2} />
        <AppleBox size={[0.7, 0.13, 0.42]} position={[0.02, 0.325, 0.02]} rotation={0.12} />
        {/* paper cup */}
        <group position={[-0.16, 0.39, 0.04]}>
          <mesh position={[0, 0.08, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.045, 0.16, 18]} />
            <meshStandardMaterial color="#EDE6D6" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.075, 0]}>
            <cylinderGeometry args={[0.0545, 0.0495, 0.06, 18, 1, true]} />
            <meshStandardMaterial color="#7A5232" roughness={0.9} />
          </mesh>
          <mesh position={[0, 0.17, 0]} castShadow>
            <cylinderGeometry args={[0.058, 0.063, 0.022, 18]} />
            <meshStandardMaterial color="#1A1A1A" roughness={0.5} />
          </mesh>
        </group>
        {/* yellow gaffer tape */}
        <group position={[0.14, 0.42, -0.02]} rotation={[0, 0, 0]}>
          <mesh castShadow>
            <cylinderGeometry args={[0.1, 0.1, 0.055, 24]} />
            <meshStandardMaterial color="#FFC93C" roughness={0.55} />
          </mesh>
          <mesh>
            <cylinderGeometry args={[0.066, 0.066, 0.057, 20]} />
            <meshStandardMaterial color="#7C6A4A" roughness={0.9} />
          </mesh>
        </group>
        {/* dry-erase marker */}
        <mesh position={[0.05, 0.4, 0.15]} rotation={[0, 0.5, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.014, 0.014, 0.16, 10]} />
          <meshStandardMaterial color="#111111" roughness={0.4} />
        </mesh>
      </group>

      {/* T floor mark for the first position */}
      <group position={[0.2, 0.002, 1.55]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh>
          <planeGeometry args={[0.36, 0.05]} />
          <meshStandardMaterial color="#FFC93C" roughness={0.9} />
        </mesh>
        <mesh position={[0, -0.1, 0]}>
          <planeGeometry args={[0.05, 0.2]} />
          <meshStandardMaterial color="#FFC93C" roughness={0.9} />
        </mesh>
      </group>
    </group>
  );
}

/** A small LED panel on a stand, angled at the board. */
function LedPanel({ low }: { low: boolean }) {
  const base = v(-2.0, 0, 0.35);
  const top = v(base.x, 1.75, base.z);
  return (
    <group>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.3;
        return <Tube key={i} from={v(base.x + Math.cos(a) * 0.38, 0.02, base.z + Math.sin(a) * 0.38)} to={v(base.x, 0.55, base.z)} r={0.016} color={METAL} />;
      })}
      <Tube from={v(base.x, 0.5, base.z)} to={top} r={0.02} color={METAL} />
      <group position={[top.x, top.y + 0.28, top.z]} rotation={[0, 0.75, 0]}>
        <group rotation={[-0.12, 0, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.62, 0.48, 0.06]} />
            <meshStandardMaterial color="#1B1A18" roughness={0.6} metalness={0.3} />
          </mesh>
          <mesh position={[0, 0, 0.031]}>
            <planeGeometry args={[0.56, 0.42]} />
            <meshBasicMaterial color={[1.9, 1.75, 1.45]} toneMapped={false} />
          </mesh>
          {/* yoke */}
          <Tube from={v(-0.33, 0, 0)} to={v(-0.33, -0.28, 0)} r={0.012} color={METAL} />
          <Tube from={v(0.33, 0, 0)} to={v(0.33, -0.28, 0)} r={0.012} color={METAL} />
          <Tube from={v(-0.33, -0.28, 0)} to={v(0.33, -0.28, 0)} r={0.012} color={METAL} />
        </group>
        {!low && <pointLight position={[0, 0, 0.5]} color="#FFE4BC" intensity={1.6} distance={3.2} decay={2} />}
      </group>
      <Cable
        points={[
          [top.x + 0.05, top.y + 0.05, top.z - 0.05],
          [top.x + 0.1, 0.9, top.z - 0.1],
          [top.x + 0.3, 0.02, top.z - 0.35],
          [top.x + 0.9, 0.02, -0.9],
        ]}
        radius={0.01}
      />
    </group>
  );
}

/* ---------- the set ---------- */

export function Slate() {
  const low = useUI((s) => s.tier === "low");
  const active = useUI((s) => s.scene === 0);
  const ready = useUI((s) => s.sceneReady);

  const face = useCanvasTexture(FACE.w, FACE.h, drawSlateFace);
  const stickTex = useCanvasTexture(STICK.w, STICK.h, drawStick);
  const tc = useCanvasTexture(TC.w, TC.h, (c) => drawTimecode(c, 0));

  const stickMats = useMemo(() => {
    const black = new THREE.MeshStandardMaterial({ color: "#111111", roughness: 0.55 });
    const striped = new THREE.MeshStandardMaterial({ map: stickTex.tex, roughness: 0.5 });
    // box faces: +x, -x, +y, -y, +z, -z
    return [black, black, black, black, striped, striped];
  }, [stickTex.tex]);
  useEffect(() => () => stickMats.forEach((m) => m.dispose()), [stickMats]);

  // Clapper stick: a spring toward a target angle, stopped hard by the lower stick.
  const stick = useRef<THREE.Group>(null);
  const sim = useRef({ angle: IDLE_OPEN, vel: 0, clapAt: -1, slammed: true, first: true });
  const was = useRef(false);
  const tcFrame = useRef(-1);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const s = sim.current;
    const rm = getState().reducedMotion;

    // a new arrival: lift, hold, slam (the first one waits for the loader to clear)
    const here = active && ready;
    if (here && !was.current) {
      s.clapAt = t + (s.first ? 2.0 : 0.25);
      s.slammed = false;
    }
    was.current = here;

    if (stick.current) {
      let want: number;
      let k = 70;
      if (!here) want = IDLE_OPEN;
      else if (!s.slammed && t < s.clapAt + 0.55) want = t < s.clapAt ? s.angle : OPEN;
      else {
        want = -0.3; // drive through the lower stick so it hits hard
        k = 520;
      }

      if (rm) {
        s.angle = here ? 0 : IDLE_OPEN;
        s.vel = 0;
      } else {
        const dt = Math.min(delta, 1 / 30);
        const c = 2 * Math.sqrt(k) * (k > 100 ? 0.35 : 0.7);
        s.vel += (k * (want - s.angle) - c * s.vel) * dt;
        s.angle += s.vel * dt;
        if (s.angle < 0) {
          // impact
          if (!s.slammed && here && s.vel < -2) {
            s.slammed = true;
            if (s.first) playClap(); // later arrivals already get the overlay clapper's snap
            s.first = false;
          }
          s.angle = 0;
          s.vel = -s.vel * 0.25;
          if (Math.abs(s.vel) < 0.3) s.vel = 0;
        }
      }
      stick.current.rotation.z = s.angle;
    }

    // smart-slate timecode at 12 fps while the slate is in shot
    if (Math.abs(motion.target) < 1.2) {
      const f = Math.floor(t * 12);
      if (f !== tcFrame.current) {
        tcFrame.current = f;
        drawTimecode(tc.ctx, timecodeSeconds());
        tc.tex.needsUpdate = true;
      }
    }
  });

  // LED window position on the face, from canvas px to board units
  const tcPos: [number, number, number] = [
    ((TC_RECT.x + TC_RECT.w / 2) / FACE.w) * BW - BW / 2,
    BH / 2 - ((TC_RECT.y + TC_RECT.h / 2) / FACE.h) * BH,
    BOARD_T / 2 + 0.003,
  ];
  const tcSize: [number, number] = [(TC_RECT.w / FACE.w) * BW, (TC_RECT.h / FACE.h) * BH];

  return (
    <group position={[0, RISER, 0]} scale={SLATE_SCALE}>
      <CStand />

      <group position={[0, BOARD_Y, 0]} rotation={[0, -0.06, 0]}>
        {/* board */}
        <mesh castShadow receiveShadow>
          <boxGeometry args={[BW, BH, BOARD_T]} />
          <meshStandardMaterial color="#111111" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0, BOARD_T / 2 + 0.001]} receiveShadow>
          <planeGeometry args={[BW, BH]} />
          <meshStandardMaterial map={face.tex} roughness={0.55} />
        </mesh>
        <mesh position={tcPos}>
          <planeGeometry args={tcSize} />
          <meshBasicMaterial map={tc.tex} color={[1.7, 1.7, 1.7]} toneMapped={false} />
        </mesh>

        {/* lower stick, fixed to the board */}
        <mesh position={[0, BH / 2 + STICK_H / 2, 0]} material={stickMats} castShadow>
          <boxGeometry args={[BW, STICK_H, STICK_T]} />
        </mesh>
        {/* hinge */}
        <mesh position={[-BW / 2 + 0.03, HINGE_Y - BOARD_Y, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
          <cylinderGeometry args={[0.045, 0.045, STICK_T + 0.04, 14]} />
          <meshStandardMaterial color={CHROME} metalness={0.8} roughness={0.3} />
        </mesh>
        {/* upper stick, pivoting at its left end */}
        <group ref={stick} position={[-BW / 2, HINGE_Y - BOARD_Y, 0]} rotation={[0, 0, IDLE_OPEN]}>
          <mesh position={[BW / 2, STICK_H / 2, 0]} material={stickMats} castShadow>
            <boxGeometry args={[BW, STICK_H, STICK_T]} />
          </mesh>
        </group>
      </group>

      <Props />
      <LedPanel low={low} />
    </group>
  );
}
