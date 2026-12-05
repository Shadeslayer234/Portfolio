"use client";

import { useEffect, useRef } from "react";
import { SCENE_COUNT, cv, scenes } from "@/lib/content";
import { setState, timecodeSeconds, useUI } from "@/lib/store";
import { goToScene } from "@/lib/navigation";
import { setSoundEnabled } from "@/lib/sound";
import styles from "./ui.module.css";

const pad = (n: number) => String(n).padStart(2, "0");

/** Running SMPTE-style timecode at 24 fps, written straight to the DOM. */
function Timecode() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    let raf = 0;
    let last = "";
    const tick = () => {
      const f = Math.floor(timecodeSeconds() * 24);
      const text = `${pad(Math.floor(f / 86400))}:${pad(Math.floor(f / 1440) % 60)}:${pad(Math.floor(f / 24) % 60)}:${pad(f % 24)}`;
      if (text !== last && ref.current) ref.current.textContent = last = text;
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return <span ref={ref}>00:00:00:00</span>;
}

export function Viewfinder() {
  const scene = useUI((s) => s.scene);
  const focused = useUI((s) => s.focused);
  const sound = useUI((s) => s.sound);

  const toggleSound = () => {
    const on = !sound;
    setSoundEnabled(on);
    setState({ sound: on });
  };

  return (
    <div className={styles.viewfinder}>
      <div className={styles.corners} aria-hidden>
        <span />
        <span />
        <span />
        <span />
      </div>

      <header className={styles.topBar}>
        {/* First in the DOM so it is the first tab stop; shown top-right. */}
        <div className={styles.topRight}>
          <a href="/simple" className={styles.skip}>
            Skip to simple view
          </a>
          <a href={cv.href} download={cv.filename} className={styles.ghostBtn}>
            CV ↓
          </a>
          <button
            type="button"
            className={styles.ghostBtn}
            aria-pressed={sound}
            onClick={toggleSound}
          >
            {sound ? "Sound on" : "Sound off"}
          </button>
        </div>
        <span className={styles.rec} aria-hidden>
          <span className={styles.recDot} />
          REC · <Timecode />
        </span>
        <span className={styles.counter} aria-live="polite">
          SCENE {pad(scene + 1)} / {pad(SCENE_COUNT)}
        </span>
      </header>

      <nav className={styles.bottomBar} aria-label="Scenes" data-hidden={focused !== null}>
        <button
          type="button"
          className={styles.arrow}
          aria-label="Dolly back"
          onClick={() => goToScene(scene - 1)}
          disabled={scene === 0}
        >
          ←
        </button>
        <ol className={styles.dots}>
          {scenes.map((s, i) => (
            <li key={s.id}>
              <button
                type="button"
                className={styles.dot}
                aria-current={i === scene ? "step" : undefined}
                aria-label={`Scene ${i + 1}: ${s.title}`}
                onClick={() => goToScene(i)}
              >
                {s.short}
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          className={`${styles.arrow} ${styles.arrowNext}`}
          aria-label="Dolly forward"
          onClick={() => goToScene(scene + 1)}
          disabled={scene === SCENE_COUNT - 1}
        >
          →
        </button>
      </nav>
    </div>
  );
}
