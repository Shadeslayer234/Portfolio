"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { SCENE_COUNT, scenes } from "@/lib/content";
import { getState, motion, setState, useUI } from "@/lib/store";
import { goToScene } from "@/lib/navigation";
import { Viewfinder } from "./ui/Viewfinder";
import { Caption } from "./ui/Caption";
import { DetailPanel } from "./ui/DetailPanel";
import { Clapper } from "./ui/Clapper";
import { Loader } from "./ui/Loader";
import { Grain } from "./ui/Grain";
import styles from "./ui/ui.module.css";

// three.js only ever runs in the browser, and is split out of the first paint.
const Soundstage = dynamic(() => import("./three/Soundstage"), { ssr: false });

function hasWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Phones, tablets and small/weak machines get the lighter tier. */
function detectTier() {
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const small = window.matchMedia("(max-width: 900px)").matches;
  const nav = navigator as Navigator & { deviceMemory?: number };
  const weak = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4;
  return (coarse && small) || weak ? "low" : "high";
}

export function FilmSet() {
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const focused = useUI((s) => s.focused);

  // Environment: tier, motion preference, WebGL support.
  useEffect(() => {
    const ok = hasWebGL();
    setWebgl(ok);
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)");
    setState({ tier: detectTier(), reducedMotion: rm.matches });
    const onRm = () => setState({ reducedMotion: rm.matches });
    rm.addEventListener("change", onRm);

    document.documentElement.classList.add(styles.snapRoot);
    return () => {
      rm.removeEventListener("change", onRm);
      document.documentElement.classList.remove(styles.snapRoot);
    };
  }, []);

  // Scroll → dolly progress.
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? (window.scrollY / max) * (SCENE_COUNT - 1) : 0;
      motion.target = Math.max(0, Math.min(SCENE_COUNT - 1, p));
      setState({ scene: Math.round(motion.target) });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  // Keyboard: ←/→ dolly, Enter opens the set in frame, Esc backs out.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      const { scene, focused } = getState();
      if (e.key === "Escape" && focused !== null) {
        setState({ focused: null });
      } else if (focused === null && e.key === "ArrowRight") {
        e.preventDefault();
        goToScene(scene + 1);
      } else if (focused === null && e.key === "ArrowLeft") {
        e.preventDefault();
        goToScene(scene - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // While flown in to a set, the track is locked.
  useEffect(() => {
    const root = document.documentElement;
    root.style.overflow = focused !== null ? "hidden" : "";
    return () => {
      root.style.overflow = "";
    };
  }, [focused]);

  if (webgl === false) {
    return (
      <main className={styles.noGl}>
        <p className={styles.kicker}>NO SIGNAL</p>
        <h1>This browser can&apos;t run the 3D set.</h1>
        <a href="/simple" className={styles.primaryBtn}>
          Open the simple view
        </a>
      </main>
    );
  }

  return (
    <>
      {/* One 100svh "shot" per set: the scroll track the camera follows. */}
      <div className={styles.track} aria-hidden>
        {scenes.map((s, i) => (
          <section key={s.id} id={`shot-${i}`} className={styles.shot} />
        ))}
      </div>

      {webgl && <Soundstage />}

      <Grain />
      <Viewfinder />
      <Caption />
      <DetailPanel />
      <Clapper />
      <Loader />
    </>
  );
}
