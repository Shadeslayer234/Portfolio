"use client";

import { useSyncExternalStore } from "react";

export type Tier = "high" | "low";

export interface UIState {
  scene: number; // nearest scene index to the scroll position (0-5)
  focused: number | null; // set the camera has flown into, if any
  sceneReady: boolean; // canvas has rendered its first frame
  loadProgress: number; // 0-100, asset loading inside the canvas
  sound: boolean; // off by default
  tier: Tier;
  reducedMotion: boolean;
}

let state: UIState = {
  scene: 0,
  focused: null,
  sceneReady: false,
  loadProgress: 0,
  sound: false,
  tier: "high",
  reducedMotion: false,
};

const listeners = new Set<() => void>();

export function getState() {
  return state;
}

export function setState(patch: Partial<UIState>) {
  let changed = false;
  for (const k in patch) {
    const key = k as keyof UIState;
    if (state[key] !== patch[key]) changed = true;
  }
  if (!changed) return;
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useUI<T>(select: (s: UIState) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => select(state),
    () => select(state),
  );
}

/**
 * Per-frame values that must not trigger React renders.
 * `target` is written by the scroll handler, read by the camera rig in useFrame.
 */
export const motion = {
  target: 0, // scroll progress in scene units, 0..SCENE_COUNT-1
};

/** Shared clock origin so every timecode on the page (HUD, on-set screens) agrees. */
export const timecodeOrigin = typeof performance !== "undefined" ? performance.now() : 0;
export const timecodeSeconds = () => (performance.now() - timecodeOrigin) / 1000;
