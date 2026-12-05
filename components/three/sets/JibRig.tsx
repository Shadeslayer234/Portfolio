"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox, useFBO } from "@react-three/drei";
import * as THREE from "three";
import { getState, motion, timecodeSeconds, useUI } from "@/lib/store";
import { setX } from "@/lib/track";
import { createScreenMaterial } from "../materials/screenMaterial";
import { SIDE_SIZE, drawCanvasUI, drawCineshot } from "./screens";
import { CASE_LABEL, OVERLAY_SIZE, createFeedMaterial, drawCaseLabel, drawFeedOverlay } from "./rigScreens";
import { Cable, useCanvasTexture } from "./shared";

/*
 * SCENE 05 · CAMERA RIG — Cineshot + CanvasUI
 * A cinema camera on a jib arm, slowly booming and panning while it keeps the
 * Ignitive Labs miniature (the set next door) in frame. What it sees is
 * rendered live onto its onboard monitor and the director's monitor, under a
 * Cineshot-style frame overlay. A laptop on the cart runs a CanvasUI curve.
 */

const SET_INDEX = 4;
const RISER = 0.08;
export const RIG_SCALE = 1.25;

const PIVOT = new THREE.Vector3(0.6, 1.65, -0.7);
const ARM_FRONT = 2.1;
const ARM_BACK = 0.85;
const BASE_YAW = 0.15;

const CART = { x: -0.15, z: 0.75, top: 0.9, w: 0.9, d: 0.55 };

const METAL = "#2A2826";
const ALU = "#A8A49B";

/* ---------- small parts ---------- */

function Tube({ from, to, r, color, metal = 0.6 }: { from: THREE.Vector3; to: THREE.Vector3; r: number; color: string; metal?: number }) {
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
      <meshStandardMaterial color={color} metalness={metal} roughness={0.38} />
    </mesh>
  );
}

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

function Tripod() {
  const hub = v(PIVOT.x, 1.12, PIVOT.z);
  const feet = [0, 1, 2].map((i) => {
    const a = (i / 3) * Math.PI * 2 + 0.4;
    return v(PIVOT.x + Math.cos(a) * 0.62, 0.02, PIVOT.z + Math.sin(a) * 0.62);
  });
  return (
    <group>
      {feet.map((f, i) => (
        <group key={i}>
          <Tube from={f} to={hub} r={0.026} color={ALU} />
          <Tube from={f.clone().lerp(hub, 0.35)} to={v(PIVOT.x, 0.42, PIVOT.z)} r={0.01} color={METAL} />
          {/* sandbag over each foot */}
          <mesh position={[f.x, 0.08, f.z]} rotation={[0, i * 2.1, Math.PI / 2]} scale={[1, 1, 0.7]} castShadow>
            <capsuleGeometry args={[0.09, 0.3, 4, 10]} />
            <meshStandardMaterial color="#4A4632" roughness={0.95} />
          </mesh>
        </group>
      ))}
      {/* centre column + head */}
      <Tube from={v(PIVOT.x, 0.4, PIVOT.z)} to={v(PIVOT.x, PIVOT.y - 0.08, PIVOT.z)} r={0.035} color={METAL} />
      <mesh position={[PIVOT.x, PIVOT.y - 0.04, PIVOT.z]} castShadow>
        <cylinderGeometry args={[0.09, 0.07, 0.08, 16]} />
        <meshStandardMaterial color={METAL} metalness={0.6} roughness={0.35} />
      </mesh>
    </group>
  );
}

/** Lattice jib arm along local x; the camera hangs off the -x end. */
function Arm() {
  const top = 0.06, bot = -0.08;
  const struts = useMemo(() => {
    const out: [THREE.Vector3, THREE.Vector3][] = [];
    const n = 9;
    for (let i = 0; i < n; i++) {
      const x0 = -ARM_FRONT + ((ARM_FRONT + ARM_BACK) / n) * i;
      const x1 = x0 + (ARM_FRONT + ARM_BACK) / n;
      out.push(i % 2 ? [v(x0, top, 0), v(x1, bot, 0)] : [v(x0, bot, 0), v(x1, top, 0)]);
    }
    return out;
  }, []);
  return (
    <group>
      <Tube from={v(-ARM_FRONT, top, 0)} to={v(ARM_BACK, top, 0)} r={0.022} color={ALU} />
      <Tube from={v(-ARM_FRONT, bot, 0)} to={v(ARM_BACK, bot, 0)} r={0.022} color={ALU} />
      {struts.map(([a, b], i) => (
        <Tube key={i} from={a} to={b} r={0.01} color={ALU} />
      ))}
      {/* pivot block */}
      <mesh position={[0, -0.01, 0]} castShadow>
        <boxGeometry args={[0.16, 0.2, 0.14]} />
        <meshStandardMaterial color={METAL} metalness={0.6} roughness={0.35} />
      </mesh>
      {/* counterweights */}
      <Tube from={v(ARM_BACK - 0.02, -0.01, 0)} to={v(ARM_BACK + 0.25, -0.01, 0)} r={0.015} color={METAL} />
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[ARM_BACK + 0.06 + i * 0.06, -0.01, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.13 - i * 0.01, 0.13 - i * 0.01, 0.05, 24]} />
          <meshStandardMaterial color={i === 1 ? "#FFC93C" : "#1A1A1A"} metalness={0.4} roughness={0.45} />
        </mesh>
      ))}
      {/* drop bracket for the head */}
      <Tube from={v(-ARM_FRONT, bot, 0)} to={v(-ARM_FRONT, -0.3, 0)} r={0.02} color={METAL} />
    </group>
  );
}

/** Cinema camera with lens along local +z. */
function CameraBody({ onboard }: { onboard: THREE.Material }) {
  const tally = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((s) => {
    if (tally.current) tally.current.color.setScalar(0).setRGB(Math.floor(s.clock.elapsedTime * 2) % 2 ? 0.4 : 4, 0, 0);
  });
  return (
    <group>
      {/* body */}
      <RoundedBox args={[0.24, 0.2, 0.32]} radius={0.02} smoothness={2} castShadow>
        <meshStandardMaterial color="#1C1C1E" roughness={0.5} metalness={0.3} />
      </RoundedBox>
      <mesh position={[0, 0, 0.162]}>
        <cylinderGeometry args={[0.07, 0.07, 0.01, 24]} />
        <meshStandardMaterial color="#C24A2C" roughness={0.4} />
      </mesh>
      {/* lens */}
      <group rotation={[Math.PI / 2, 0, 0]}>
        <mesh position={[0, 0.27, 0]} castShadow>
          <cylinderGeometry args={[0.062, 0.058, 0.22, 24]} />
          <meshStandardMaterial color="#111111" roughness={0.45} />
        </mesh>
        {[0.2, 0.3].map((y) => (
          <mesh key={y} position={[0, y, 0]}>
            <cylinderGeometry args={[0.066, 0.066, 0.025, 24]} />
            <meshStandardMaterial color="#2C2C2C" roughness={0.7} />
          </mesh>
        ))}
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[0.0665, 0.0665, 0.004, 24]} />
          <meshStandardMaterial color="#EDE6D6" roughness={0.6} />
        </mesh>
        {/* front glass */}
        <mesh position={[0, 0.382, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 0.004, 24]} />
          <meshStandardMaterial color="#1A2A4A" metalness={0.9} roughness={0.05} />
        </mesh>
      </group>
      {/* matte box */}
      <group position={[0, 0, 0.44]}>
        {[
          [0, 0.1, 0.3, 0.012],
          [0, -0.1, 0.3, 0.012],
          [0.145, 0, 0.012, 0.21],
          [-0.145, 0, 0.012, 0.21],
        ].map(([x, y, w, h], i) => (
          <mesh key={i} position={[x, y, 0]} castShadow>
            <boxGeometry args={[w, h, 0.1]} />
            <meshStandardMaterial color="#141414" roughness={0.6} />
          </mesh>
        ))}
        <mesh position={[0, 0.112, 0.07]} rotation={[0.35, 0, 0]} castShadow>
          <boxGeometry args={[0.3, 0.005, 0.14]} />
          <meshStandardMaterial color="#141414" roughness={0.6} />
        </mesh>
      </group>
      {/* rods + follow focus */}
      {[-0.05, 0.05].map((x) => (
        <mesh key={x} position={[x, -0.125, 0.12]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.5, 8]} />
          <meshStandardMaterial color={ALU} metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      <mesh position={[0.09, -0.06, 0.25]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.035, 0.035, 0.03, 16]} />
        <meshStandardMaterial color="#111111" roughness={0.5} />
      </mesh>
      {/* top handle */}
      <mesh position={[0, 0.135, 0]} castShadow>
        <boxGeometry args={[0.03, 0.03, 0.26]} />
        <meshStandardMaterial color="#141414" roughness={0.5} />
      </mesh>
      {[-0.1, 0.1].map((z) => (
        <mesh key={z} position={[0, 0.115, z]}>
          <boxGeometry args={[0.025, 0.04, 0.025]} />
          <meshStandardMaterial color="#141414" roughness={0.5} />
        </mesh>
      ))}
      {/* tally light */}
      <mesh position={[0, 0.16, 0.12]}>
        <sphereGeometry args={[0.012, 10, 8]} />
        <meshBasicMaterial ref={tally} color={[4, 0, 0]} toneMapped={false} />
      </mesh>
      {/* V-mount battery */}
      <mesh position={[0, 0, -0.2]} castShadow>
        <boxGeometry args={[0.14, 0.17, 0.06]} />
        <meshStandardMaterial color="#4A4A4C" roughness={0.6} />
      </mesh>
      <mesh position={[0.071, 0.05, -0.2]} rotation={[0, Math.PI / 2, 0]}>
        <planeGeometry args={[0.03, 0.008]} />
        <meshBasicMaterial color={[0.4, 2.2, 0.6]} toneMapped={false} />
      </mesh>
      {/* onboard monitor on the side facing the audience (+x local) */}
      <group position={[0.2, 0.12, -0.02]} rotation={[0, Math.PI / 2 - 0.35, 0]}>
        <mesh>
          <boxGeometry args={[0.2, 0.13, 0.02]} />
          <meshStandardMaterial color="#141414" roughness={0.5} />
        </mesh>
        <mesh position={[0, 0, 0.011]} material={onboard}>
          <planeGeometry args={[0.18, 0.101]} />
        </mesh>
        <mesh position={[-0.07, -0.08, -0.02]} rotation={[0, 0, 0.4]}>
          <boxGeometry args={[0.012, 0.08, 0.012]} />
          <meshStandardMaterial color={METAL} metalness={0.6} roughness={0.35} />
        </mesh>
      </group>
      {/* remote-head yoke */}
      <mesh position={[0, 0.2, -0.02]} castShadow>
        <boxGeometry args={[0.05, 0.08, 0.05]} />
        <meshStandardMaterial color={METAL} metalness={0.6} roughness={0.35} />
      </mesh>
    </group>
  );
}

/* ---------- cart + case ---------- */

function Cart({ director, laptop }: { director: THREE.Material; laptop: THREE.Material }) {
  const { x, z, top, w, d } = CART;
  return (
    <group position={[x, 0, z]} rotation={[0, 0.15, 0]}>
      {/* posts, shelves, wheels */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <group key={`${sx}${sz}`}>
            <mesh position={[(sx * w) / 2 - sx * 0.02, top / 2, (sz * d) / 2 - sz * 0.02]} castShadow>
              <boxGeometry args={[0.03, top - 0.06, 0.03]} />
              <meshStandardMaterial color={METAL} metalness={0.6} roughness={0.4} />
            </mesh>
            <mesh position={[(sx * w) / 2 - sx * 0.02, 0.035, (sz * d) / 2 - sz * 0.02]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.035, 0.035, 0.025, 14]} />
              <meshStandardMaterial color="#111111" roughness={0.6} />
            </mesh>
          </group>
        )),
      )}
      {[top, 0.25].map((y) => (
        <mesh key={y} position={[0, y - 0.015, 0]} castShadow receiveShadow>
          <boxGeometry args={[w, 0.03, d]} />
          <meshStandardMaterial color="#1C1B19" roughness={0.6} />
        </mesh>
      ))}
      {/* director's monitor on a pole */}
      <mesh position={[0, top + 0.25, -d / 2 + 0.06]} castShadow>
        <cylinderGeometry args={[0.018, 0.018, 0.5, 10]} />
        <meshStandardMaterial color={METAL} metalness={0.6} roughness={0.35} />
      </mesh>
      <group position={[0, top + 0.52, -d / 2 + 0.1]} rotation={[-0.05, 0, 0]}>
        <RoundedBox args={[0.66, 0.4, 0.05]} radius={0.012} smoothness={2} castShadow>
          <meshStandardMaterial color="#121212" roughness={0.45} />
        </RoundedBox>
        <mesh position={[0, 0, 0.026]} material={director}>
          <planeGeometry args={[0.62, 0.349]} />
        </mesh>
        {/* sun hood */}
        {[
          [0, 0.21, 0.66, 0.008, 0.1, 0.1],
          [0.335, 0, 0.008, 0.42, 0.1, 0],
          [-0.335, 0, 0.008, 0.42, 0.1, 0],
        ].map(([hx, hy, hw, hh, hd, tilt], i) => (
          <mesh key={i} position={[hx, hy, 0.06]} rotation={[tilt, 0, 0]}>
            <boxGeometry args={[hw, hh, hd]} />
            <meshStandardMaterial color="#141414" roughness={0.6} />
          </mesh>
        ))}
      </group>
      {/* laptop running CanvasUI */}
      <group position={[0.16, top, 0.08]} rotation={[0, -0.2, 0]}>
        <mesh position={[0, 0.008, 0]} castShadow>
          <boxGeometry args={[0.36, 0.016, 0.24]} />
          <meshStandardMaterial color="#B9B7B2" metalness={0.6} roughness={0.35} />
        </mesh>
        <group position={[0, 0.016, -0.115]} rotation={[-0.25, 0, 0]}>
          <mesh position={[0, 0.115, -0.004]} castShadow>
            <boxGeometry args={[0.36, 0.23, 0.008]} />
            <meshStandardMaterial color="#B9B7B2" metalness={0.6} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.115, 0.001]} material={laptop}>
            <planeGeometry args={[0.33, 0.196]} />
          </mesh>
        </group>
      </group>
      {/* gaffer tape roll + walkie */}
      <mesh position={[-0.3, top + 0.025, 0.12]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.045, 0.022, 8, 20]} />
        <meshStandardMaterial color="#1A1A1A" roughness={0.8} />
      </mesh>
      <mesh position={[-0.15, top + 0.06, 0.18]} castShadow>
        <boxGeometry args={[0.05, 0.12, 0.03]} />
        <meshStandardMaterial color="#222222" roughness={0.5} />
      </mesh>
    </group>
  );
}

function FlightCase() {
  const { tex } = useCanvasTexture(CASE_LABEL.w, CASE_LABEL.h, drawCaseLabel);
  const w = 0.95, h = 0.5, d = 0.6;
  return (
    <group position={[1.55, 0, 0.55]} rotation={[0, -0.3, 0]}>
      <RoundedBox args={[w, h, d]} radius={0.02} smoothness={2} position={[0, h / 2 + 0.03, 0]} castShadow receiveShadow>
        <meshStandardMaterial color="#141414" roughness={0.7} />
      </RoundedBox>
      {/* aluminium edge trims */}
      {[0.03, h + 0.03].map((y) => (
        <mesh key={y} position={[0, y, 0]}>
          <boxGeometry args={[w + 0.01, 0.025, d + 0.01]} />
          <meshStandardMaterial color={ALU} metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      {/* latches */}
      {[-0.3, 0.3].map((x) => (
        <mesh key={x} position={[x, h - 0.05, d / 2 + 0.008]}>
          <boxGeometry args={[0.07, 0.05, 0.015]} />
          <meshStandardMaterial color={ALU} metalness={0.8} roughness={0.3} />
        </mesh>
      ))}
      {/* label */}
      <mesh position={[0, h / 2 - 0.02, d / 2 + 0.002]}>
        <planeGeometry args={[0.6, 0.28]} />
        <meshStandardMaterial map={tex} roughness={0.8} />
      </mesh>
      {/* casters */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * (w / 2 - 0.08), 0.03, sz * (d / 2 - 0.08)]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.03, 0.03, 0.025, 12]} />
            <meshStandardMaterial color="#111111" roughness={0.6} />
          </mesh>
        )),
      )}
    </group>
  );
}

/* ---------- the set ---------- */

export function JibRig() {
  const low = useUI((s) => s.tier === "low");
  const reduced = useUI((s) => s.reducedMotion);
  const { gl, scene } = useThree();

  const arm = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const rigCam = useRef<THREE.PerspectiveCamera>(null);

  const fbo = useFBO(384, 216, { samples: 0, depthBuffer: true });
  const overlay = useCanvasTexture(OVERLAY_SIZE.w, OVERLAY_SIZE.h, (c) => drawFeedOverlay(c, 0, true));
  const still = useCanvasTexture(SIDE_SIZE.w, SIDE_SIZE.h, drawCineshot);
  const cui = useCanvasTexture(SIDE_SIZE.w, SIDE_SIZE.h, (c) => drawCanvasUI(c, 0.6));

  const mats = useMemo(() => {
    const feed = createFeedMaterial(fbo.texture, overlay.tex, still.tex);
    const laptop = createScreenMaterial(cui.tex, { lines: 0, roll: 0, glow: 1.0, seed: 0.2 });
    return { feed, laptop };
  }, [fbo.texture, overlay.tex, still.tex, cui.tex]);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);

  // The jib camera keeps the miniature next door in frame.
  const target = useMemo(() => new THREE.Vector3(), []);
  const feedLive = !low && !reduced;
  useEffect(() => {
    mats.feed.uniforms.useFeed.value = feedLive ? 1 : 0;
  }, [feedLive, mats]);

  useEffect(() => rigCam.current?.updateProjectionMatrix(), []);

  const frameNo = useRef(0);
  const lastDraw = useRef({ overlay: -1, cui: -1 });

  useFrame((state) => {
    const t = state.clock.elapsedTime;
    const rm = getState().reducedMotion;
    const near = Math.abs(motion.target - SET_INDEX) < 1.2;

    // Move the jib: a slow pan and boom.
    if (arm.current) {
      arm.current.rotation.y = BASE_YAW + (rm ? 0 : Math.sin(t * 0.22) * 0.2);
      arm.current.rotation.z = rm ? 0.04 : 0.04 + Math.sin(t * 0.31) * 0.09;
    }
    // Aim the head at the island (world space), with a slow drift.
    if (head.current) {
      target.set(setX(3) + (rm ? 0 : Math.sin(t * 0.17) * 0.8), 1.75, -0.2);
      head.current.lookAt(target);
    }

    if (!near) return;

    // Live feed, every other frame, without re-rendering shadow maps.
    if (feedLive && rigCam.current && frameNo.current++ % 2 === 0) {
      head.current?.updateWorldMatrix(true, true);
      const prevTarget = gl.getRenderTarget();
      const prevAuto = gl.shadowMap.autoUpdate;
      gl.shadowMap.autoUpdate = false;
      gl.setRenderTarget(fbo);
      gl.clear();
      gl.render(scene, rigCam.current);
      gl.setRenderTarget(prevTarget);
      gl.shadowMap.autoUpdate = prevAuto;
    }

    // Overlay timecode at 8 fps; CanvasUI curve at 20 fps (desktop only).
    const o = Math.floor(t * 8);
    if (o !== lastDraw.current.overlay) {
      lastDraw.current.overlay = o;
      drawFeedOverlay(overlay.ctx, timecodeSeconds(), Math.floor(t * 2) % 2 === 0);
      overlay.tex.needsUpdate = true;
    }
    const c = Math.floor(t * 20);
    if (!low && !rm && c !== lastDraw.current.cui) {
      lastDraw.current.cui = c;
      drawCanvasUI(cui.ctx, Math.min(1, (t % 3) / 2.2));
      cui.tex.needsUpdate = true;
    }
  });

  return (
    <group position={[0, RISER, 0]} scale={RIG_SCALE}>
      <Tripod />
      <group ref={arm} position={PIVOT}>
        <Arm />
        {/* small warm fill so the camera head reads in the close-up */}
        <pointLight position={[-ARM_FRONT + 0.35, -0.1, 0.7]} color="#FFD9A0" intensity={2.2} distance={2.2} decay={2} />
        <group position={[-ARM_FRONT, -0.42, 0]}>
          <group ref={head}>
            <CameraBody onboard={mats.feed} />
            {/* the jib's real camera: looks down the lens (+z of the head) */}
            <perspectiveCamera ref={rigCam} position={[0, 0, 0.5]} rotation={[0, Math.PI, 0]} fov={24} aspect={16 / 9} near={0.3} far={60} />
          </group>
        </group>
      </group>

      <Cart director={mats.feed} laptop={mats.laptop} />
      <FlightCase />

      {/* camera cable: tripod head down to the cart */}
      <Cable
        points={[
          [PIVOT.x, PIVOT.y - 0.1, PIVOT.z],
          [PIVOT.x - 0.05, 0.6, PIVOT.z + 0.05],
          [PIVOT.x - 0.2, 0.02, PIVOT.z + 0.4],
          [CART.x + 0.2, 0.02, CART.z - 0.1],
          [CART.x + 0.3, 0.3, CART.z - 0.2],
        ]}
        radius={0.01}
      />
      {/* floor marks for the dolly move */}
      {[-0.9, -0.2, 0.5].map((x) => (
        <mesh key={x} position={[x, 0.002, 1.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.18, 0.04]} />
          <meshStandardMaterial color="#FFC93C" roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}
