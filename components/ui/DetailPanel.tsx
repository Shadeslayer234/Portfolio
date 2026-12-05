"use client";

import { useEffect, useRef } from "react";
import { rigCopy, scenes } from "@/lib/content";
import { setState, useUI } from "@/lib/store";
import styles from "./ui.module.css";

/** Project details shown once the camera has flown in to a set. */
export function DetailPanel() {
  const focused = useUI((s) => s.focused);
  const heading = useRef<HTMLHeadingElement>(null);
  const returnTo = useRef<Element | null>(null);

  useEffect(() => {
    if (focused !== null) {
      returnTo.current = document.activeElement;
      // wait for the slide-in to start before moving focus
      const t = setTimeout(() => heading.current?.focus(), 50);
      return () => clearTimeout(t);
    }
    if (returnTo.current instanceof HTMLElement) returnTo.current.focus();
    returnTo.current = null;
  }, [focused]);

  if (focused === null) return null;
  const s = scenes[focused];

  return (
    <aside className={styles.panel} role="dialog" aria-modal="false" aria-labelledby="panel-title">
      <p className={styles.kicker}>{s.kicker}</p>
      <h2 id="panel-title" ref={heading} tabIndex={-1} className={styles.panelTitle}>
        {s.title}
      </h2>
      <p className={styles.panelDesc}>{s.desc}</p>
      {s.id === "rig" && (
        <>
          <p className={styles.panelSub}>{rigCopy.heading}</p>
          <p className={styles.panelDesc}>{rigCopy.body}</p>
        </>
      )}
      {s.tags && (
        <ul className={styles.tags} aria-label="Built with">
          {s.tags.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      )}
      <div className={styles.panelActions}>
        {s.link && (
          <a href={s.link.href} target="_blank" rel="noopener" className={styles.primaryBtn}>
            {s.link.text} ↗
          </a>
        )}
        <button type="button" className={styles.outlineBtn} onClick={() => setState({ focused: null })}>
          ← Back to the track <kbd>Esc</kbd>
        </button>
      </div>
    </aside>
  );
}
