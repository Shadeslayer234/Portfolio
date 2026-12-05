import * as THREE from "three";

/*
 * Procedural low-poly island for the miniature set. Local units: water level
 * is y = 0, the island sits inside a basin of radius BASIN_R.
 *
 * Part of the island (the WIP sector) is left as untextured grey clay with a
 * wireframe over it, like a model still being worked on in Blender.
 */

export const ISLAND_R = 1.02;
export const BASIN_R = 1.4;
export const SEABED = -0.035;

/** WIP sector, as an angle range around the y axis: atan2(z, x). */
export const WIP_FROM = -2.5;
export const WIP_TO = -0.7;
export const inWip = (x: number, z: number) => {
  const a = Math.atan2(z, x);
  return a > WIP_FROM && a < WIP_TO;
};

/* ---------- noise ---------- */

function hash(x: number, y: number) {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function noise(x: number, y: number) {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export function fbm(x: number, y: number) {
  let sum = 0, amp = 0.5, f = 1;
  for (let i = 0; i < 4; i++) {
    sum += amp * noise(x * f, y * f);
    f *= 2;
    amp *= 0.5;
  }
  return sum; // ~0..1
}

/* ---------- height field ---------- */

export function heightAt(x: number, z: number) {
  const r = Math.hypot(x, z) / ISLAND_R;
  const n = fbm(x * 1.7 + 3.1, z * 1.7 + 7.3);
  const edge = 1 - r + (n - 0.5) * 0.6;
  if (edge <= 0) return Math.max(SEABED, edge * 0.5 - 0.005);
  // a peak toward the back-left
  const peak = 0.36 * Math.exp(-((x + 0.25) ** 2 + (z + 0.15) ** 2) / 0.09);
  return 0.03 + Math.pow(edge, 1.25) * 0.42 + peak * Math.min(1, edge * 3) + (n - 0.5) * 0.06;
}

/** Distance from the centre to the shoreline along an angle. */
export function coastRadius(angle: number) {
  const cx = Math.cos(angle), cz = Math.sin(angle);
  for (let r = 0; r < BASIN_R; r += 0.004) {
    if (heightAt(cx * r, cz * r) <= 0) return r;
  }
  return BASIN_R;
}

/** A point on land, `inset` in from the shore along `angle`. */
export function landPoint(angle: number, inset: number) {
  const r = Math.max(0, coastRadius(angle) - inset);
  const x = Math.cos(angle) * r, z = Math.sin(angle) * r;
  return new THREE.Vector3(x, heightAt(x, z), z);
}

/* ---------- geometry ---------- */

const C = (hex: string) => new THREE.Color(hex);
const SAND = C("#E9D6A0");
const WET_SAND = C("#B89F6A");
const GRASS = C("#3FBF6B");
const GRASS_2 = C("#33A35A");
const DARK_GRASS = C("#2B8A4C");
const ROCK = C("#8A8378");
const PEAK = C("#B3AC9F");
const CLAY = C("#B9B3A8");

function colourFor(h: number, x: number, z: number, out: THREE.Color) {
  if (h < 0) return out.copy(WET_SAND);
  if (h < 0.045) return out.copy(SAND);
  if (h < 0.3) return out.copy(fbm(x * 6, z * 6) > 0.5 ? GRASS : GRASS_2);
  if (h < 0.48) return out.copy(DARK_GRASS);
  if (h < 0.62) return out.copy(ROCK);
  return out.copy(PEAK);
}

/**
 * Builds the terrain as flat-shaded triangles with vertex colours, plus a
 * separate geometry for the triangles inside the WIP sector (for the wireframe).
 */
export function buildTerrain(rings: number, segments: number) {
  // polar grid: centre + rings
  const pts: THREE.Vector3[] = [new THREE.Vector3(0, heightAt(0, 0), 0)];
  for (let i = 1; i <= rings; i++) {
    const r = (i / rings) ** 0.9 * (BASIN_R - 0.02);
    for (let j = 0; j < segments; j++) {
      // stagger alternate rings for a less regular low-poly look
      const a = ((j + (i % 2) * 0.5) / segments) * Math.PI * 2;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      pts.push(new THREE.Vector3(x, heightAt(x, z), z));
    }
  }
  const idx = (i: number, j: number) => (i === 0 ? 0 : 1 + (i - 1) * segments + (((j % segments) + segments) % segments));

  const tris: [number, number, number][] = [];
  for (let j = 0; j < segments; j++) tris.push([0, idx(1, j + 1), idx(1, j)]);
  for (let i = 1; i < rings; i++) {
    const shift = i % 2; // account for the stagger
    for (let j = 0; j < segments; j++) {
      const a = idx(i, j), b = idx(i, j + 1);
      const c = idx(i + 1, j + shift), d = idx(i + 1, j + 1 + shift);
      tris.push([a, b, d], [a, d, c]);
    }
  }

  const pos: number[] = [], col: number[] = [], wip: number[] = [];
  const colour = new THREE.Color();
  for (const [a, b, c] of tris) {
    const A = pts[a], B = pts[b], Cc = pts[c];
    const cx = (A.x + B.x + Cc.x) / 3, cz = (A.z + B.z + Cc.z) / 3;
    const h = (A.y + B.y + Cc.y) / 3;
    const isWip = inWip(cx, cz) && Math.hypot(cx, cz) < ISLAND_R * 1.15 && h > -0.02;
    if (isWip) {
      colour.copy(CLAY).multiplyScalar(0.85 + Math.min(0.3, Math.max(0, h)) * 0.5);
      wip.push(A.x, A.y, A.z, B.x, B.y, B.z, Cc.x, Cc.y, Cc.z);
    } else colourFor(h, cx, cz, colour);
    for (const P of [A, B, Cc]) {
      pos.push(P.x, P.y, P.z);
      col.push(colour.r, colour.g, colour.b);
    }
  }

  const terrain = new THREE.BufferGeometry();
  terrain.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  terrain.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  terrain.computeVertexNormals();

  const wipGeo = new THREE.BufferGeometry();
  wipGeo.setAttribute("position", new THREE.Float32BufferAttribute(wip, 3));
  const wire = new THREE.WireframeGeometry(wipGeo);
  wipGeo.dispose();

  return { terrain, wire };
}

/** Thin flat ribbon hugging the shoreline, for foam. */
export function buildFoam(segments: number) {
  const pos: number[] = [];
  const inner = 0.015, outer = 0.07;
  const ring: [number, number, number, number][] = [];
  for (let j = 0; j <= segments; j++) {
    const a = (j / segments) * Math.PI * 2;
    const r = coastRadius(a);
    ring.push([Math.cos(a), Math.sin(a), r - inner, r + outer]);
  }
  for (let j = 0; j < segments; j++) {
    const [c0, s0, i0, o0] = ring[j];
    const [c1, s1, i1, o1] = ring[j + 1];
    const p = (c: number, s: number, r: number) => [c * r, 0, s * r];
    // wound so normals face up
    pos.push(...p(c0, s0, i0), ...p(c1, s1, o1), ...p(c0, s0, o0));
    pos.push(...p(c0, s0, i0), ...p(c1, s1, i1), ...p(c1, s1, o1));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  return g;
}

/** Points for trees: on grass, out of the WIP sector unless `wip` is set. */
export function treeSpots(count: number, wip: boolean, seed: number, avoid: THREE.Vector3[]) {
  let s = seed;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const out: THREE.Vector3[] = [];
  for (let tries = 0; tries < 4000 && out.length < count; tries++) {
    const a = rnd() * Math.PI * 2;
    const r = Math.sqrt(rnd()) * ISLAND_R;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const h = heightAt(x, z);
    if (h < 0.08 || h > 0.46) continue;
    if (inWip(x, z) !== wip) continue;
    if (avoid.some((p) => Math.hypot(p.x - x, p.z - z) < 0.16)) continue;
    if (out.some((p) => Math.hypot(p.x - x, p.z - z) < 0.09)) continue;
    out.push(new THREE.Vector3(x, h, z));
  }
  return out;
}
