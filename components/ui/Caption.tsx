"use client";

import { contacts, isProject, person, scenes } from "@/lib/content";
import { setState, useUI } from "@/lib/store";
import styles from "./ui.module.css";

/** The copy for the set in frame, laid over the bottom of the shot. */
export function Caption() {
  const scene = useUI((s) => s.scene);
  const focused = useUI((s) => s.focused);
  const s = scenes[scene];

  return (
    <section
      key={scene}
      className={styles.caption}
      data-hidden={focused !== null}
      aria-label={s.kicker}
    >
      <p className={styles.kicker}>{s.kicker}</p>

      {s.id === "slate" && (
        <>
          <h1 className={styles.heroName}>{person.name}</h1>
          <p className={styles.slateMeta}>
            <span>
              ROLE <b>{person.role}</b>
            </span>
            <span>
              SCENE <b>Portfolio</b>
            </span>
            <span>
              TAKE <b>01</b>
            </span>
          </p>
          <p className={styles.stack}>{person.stack}</p>
        </>
      )}

      {s.id === "wrap" ? (
        <>
          <h2 className={styles.wrapTitle}>THAT&apos;S A WRAP.</h2>
          <ul className={styles.contactRow}>
            {contacts.map((c) => (
              <li key={c.href}>
                <a
                  href={c.href}
                  className={c.primary ? styles.primaryBtn : styles.outlineBtn}
                  download={c.download}
                  {...(c.external ? { target: "_blank", rel: "noopener" } : {})}
                >
                  {c.text}
                </a>
              </li>
            ))}
          </ul>
          <p className={styles.desc}>{s.desc}</p>
        </>
      ) : (
        <>
          <h2 className={styles.title}>{s.title}</h2>
          <p className={styles.desc}>{s.desc}</p>
        </>
      )}

      <div className={styles.captionActions}>
        {isProject(scene) && (
          <button type="button" className={styles.openBtn} onClick={() => setState({ focused: scene })}>
            Step onto the set
          </button>
        )}
        {s.link && (
          <a href={s.link.href} target="_blank" rel="noopener" className={styles.monoLink}>
            {s.link.text} ↗
          </a>
        )}
      </div>
    </section>
  );
}
