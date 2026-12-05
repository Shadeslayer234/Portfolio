import * as THREE from "three";
import { SCENE_COUNT } from "./content";

/** Distance between set centres along the stage (world units ≈ metres). */
export const SPACING = 12;


export const setX = (i: number) => i * SPACING;

/** Total stage length, first set to last. */
export const STAGE_LENGTH = (SCENE_COUNT - 1) * SPACING;

export interface Pose {
  position: THREE.Vector3;
  target: THREE.Vector3;
}

/** Lens for the frame shape: portrait phones need a wider vertical field. */
export const fovFor = (aspect: number) => (aspect < 0.8 ? 52 : 38);

/** Width of a set the frame must always show, in world units. */
const SET_WIDTH = 8.5;
const SET_WIDTH_PORTRAIT = 7;

/**
 * Distance from the sets that keeps a whole set in frame horizontally, and
 * leaves the lower part of the frame clear for the caption.
 */
export function framingDistance(aspect: number) {
  const vHalf = THREE.MathUtils.degToRad(fovFor(aspect) / 2);
  const hHalf = Math.atan(Math.tan(vHalf) * aspect);
  const width = aspect < 0.8 ? SET_WIDTH_PORTRAIT : SET_WIDTH;
  const fitWidth = width / 2 / Math.tan(hHalf);
  // 13.5 keeps a ~4m-tall set in the top ~40% of a landscape frame.
  return Math.max(13.5, fitWidth);
}

/**
 * Camera pose on the dolly track for a continuous progress value in scene units.
 * The track bows gently away from the sets between stops so the move feels
 * like a real dolly rather than a flat pan.
 */
export function railPose(progress: number, aspect: number, out: Pose): Pose {
  const x = progress * SPACING;
  const d = framingDistance(aspect);
  // 0 at a set, 1 halfway between two sets
  const between = Math.abs(Math.sin(progress * Math.PI));
  out.position.set(x, 2.6 + between * 0.5, d + between * 1.5);
  // Aim low so the set sits in the upper part of the frame, above the caption.
  out.target.set(x, 0.3, 0);
  return out;
}

/**
 * Close-up framing per set (landscape). `cx`/`cy` is the point of interest in
 * set-local coordinates, `dist` how far the camera stands from it. The camera
 * shifts right of that point so it lands left of centre, clear of the detail
 * panel on the right.
 */
interface CloseUp {
  cx: number;
  cy: number;
  dist: number;
  /** Camera height; defaults to just above `cy` (eye level). Higher looks down onto the set. */
  height?: number;
  /** Portrait phones: what to centre and how far back (the panel is a bottom sheet). */
  portrait?: { cx: number; cy: number; dist: number; height?: number };
}
const DEFAULT_CLOSE_UP: CloseUp = { cx: 0, cy: 1.4, dist: 7.6 };
const CLOSE_UPS: Partial<Record<number, CloseUp>> = {
  // monitor wall: hero screen + side column; on phones just the hero screen
  1: { cx: -0.15, cy: 2.35, dist: 8, portrait: { cx: -0.75, cy: 2.3, dist: 10 } },
  // desk: the X card on the wall and the monitor; on phones a tighter two-shot
  // island: look down onto the tabletop miniature
  3: { cx: -0.5, cy: 1.9, dist: 5.4, height: 4.0, portrait: { cx: 0, cy: 1.9, dist: 7.6, height: 4.8 } },
  // camera rig: the camera head on the jib and the director's monitor
  4: { cx: -0.95, cy: 1.7, dist: 5.4, height: 2.5, portrait: { cx: -1.05, cy: 1.8, dist: 8, height: 3.0 } },
  2: { cx: -0.35, cy: 1.75, dist: 4.5, portrait: { cx: -0.36, cy: 2.0, dist: 7 } },
};

/** Close-up pose when a set is clicked: the camera flies off the track toward it. */
export function focusPose(index: number, aspect: number, out: Pose): Pose {
  const x = setX(index);
  const c = CLOSE_UPS[index] ?? DEFAULT_CLOSE_UP;
  const vHalf = THREE.MathUtils.degToRad(fovFor(aspect) / 2);
  if (aspect < 0.8) {
    // Portrait: the panel is a bottom sheet, so put the subject ~30% above centre.
    const p = c.portrait ?? { cx: c.cx, cy: c.cy, dist: 9.5 };
    const halfHeight = p.dist * Math.tan(vHalf);
    out.position.set(x + p.cx, p.height ?? p.cy + 0.2, p.dist);
    out.target.set(x + p.cx, p.cy - 0.25 * halfHeight, 0);
    return out;
  }
  // Landscape: put the point of interest ~30% left of centre (NDC -0.3).
  const halfWidth = c.dist * Math.tan(vHalf) * aspect;
  const shift = 0.3 * halfWidth;
  out.position.set(x + c.cx + shift, c.height ?? c.cy + 0.25, c.dist);
  out.target.set(x + c.cx + shift, c.cy, 0);
  return out;
}

export const makePose = (): Pose => ({
  position: new THREE.Vector3(),
  target: new THREE.Vector3(),
});
