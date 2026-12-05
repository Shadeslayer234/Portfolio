"use client";

import { useEffect, useRef, useState } from "react";
import { getState, useUI } from "@/lib/store";
import { playClap } from "@/lib/sound";
import styles from "./ui.module.css";

/** Clapperboard snap each time a new set comes into frame. */
export function Clapper() {
  const scene = useUI((s) => s.scene);
  const ready = useUI((s) => s.sceneReady);
  const [take, setTake] = useState(0);
  const prev = useRef(scene);

  useEffect(() => {
    if (scene === prev.current) return;
    prev.current = scene;
    if (!ready) return;
    // the stick lands ~0.18s in; sync the snap sound to it
    const t = setTimeout(playClap, getState().reducedMotion ? 0 : 180);
    setTake((n) => n + 1);
    return () => clearTimeout(t);
  }, [scene, ready]);

  if (!take) return null;

  return (
    <div key={take} className={styles.clapper} aria-hidden>
      <div className={styles.clapStick} />
      <div className={styles.clapBoard}>
        SCENE {String(scene + 1).padStart(2, "0")} · TAKE 1
      </div>
    </div>
  );
}
