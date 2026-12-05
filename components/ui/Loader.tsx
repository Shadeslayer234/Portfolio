"use client";

import { useEffect, useState } from "react";
import { useUI } from "@/lib/store";
import styles from "./ui.module.css";

const MIN_MS = 1400; // long enough for the leader to count down once

/** Film-leader countdown shown until fonts, the 3D chunk and the first frame are ready. */
export function Loader() {
  const sceneReady = useUI((s) => s.sceneReady);
  const assets = useUI((s) => s.loadProgress);
  const [fonts, setFonts] = useState(false);
  const [minDone, setMinDone] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    document.fonts?.ready.then(() => setFonts(true)) ?? setFonts(true);
    const t = setTimeout(() => setMinDone(true), MIN_MS);
    return () => clearTimeout(t);
  }, []);

  const done = sceneReady && fonts && minDone;

  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => setGone(true), 700);
    return () => clearTimeout(t);
  }, [done]);

  if (gone) return null;

  // Rough overall progress: fonts 20, canvas assets 60, first frame 20.
  const pct = Math.round((fonts ? 20 : 0) + assets * 0.6 + (sceneReady ? 20 : 0));

  return (
    <div className={styles.loader} data-done={done} role="status" aria-live="polite">
      <div className={styles.leader} aria-hidden>
        <div className={styles.leaderSweep} />
        <div className={styles.leaderCross} />
        <span className={styles.leaderNum} />
      </div>
      <p className={styles.loaderText}>
        LIGHTING THE SET · <span>{done ? 100 : Math.min(pct, 99)}%</span>
      </p>
      <a href="/simple" className={styles.loaderSkip}>
        Skip to simple view
      </a>
    </div>
  );
}
