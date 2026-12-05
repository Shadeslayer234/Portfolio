"use client";

import { SCENE_COUNT } from "./content";
import { getState, setState } from "./store";

/**
 * Scenes are real scroll positions: one 100svh "shot" per set, with CSS scroll
 * snapping. Moving between scenes is therefore just scrolling, so the browser's
 * own keys, scrollbar and touch gestures all work.
 */
export function goToScene(i: number) {
  const index = Math.max(0, Math.min(SCENE_COUNT - 1, i));
  const shot = document.getElementById(`shot-${index}`);
  if (!shot) return;
  if (getState().focused !== null) setState({ focused: null });
  window.scrollTo({
    top: shot.offsetTop,
    behavior: getState().reducedMotion ? "auto" : "smooth",
  });
}
