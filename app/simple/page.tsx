import type { Metadata } from "next";
import { contacts, person, rigCopy, scenes } from "@/lib/content";
import styles from "./simple.module.css";

export const metadata: Metadata = {
  title: "Praveen Weerabahu — Portfolio (simple view)",
  description: "Plain, fast version of Praveen Weerabahu's portfolio.",
};

// Fully static: no client JS beyond what Next needs, no WebGL.
export const dynamic = "force-static";

export default function SimplePage() {
  const projects = scenes.filter((s) => s.id !== "slate" && s.id !== "wrap");

  return (
    <main className={styles.page}>
      <p className={styles.back}>
        <a href="/">← Back to the film set</a>
      </p>

      <header className={styles.header}>
        <p className={styles.kicker}>PORTFOLIO</p>
        <h1 className={styles.name}>{person.name}</h1>
        <p className={styles.meta}>
          <span>{person.role}</span>
          <span>{person.stack}</span>
        </p>
      </header>

      <section aria-labelledby="work">
        <h2 id="work" className={styles.kicker}>
          WORK
        </h2>
        <ul className={styles.list}>
          {projects.map((p) => (
            <li key={p.id} className={styles.item}>
              <h3 className={styles.title}>{p.title}</h3>
              {p.id === "rig" && <p className={styles.sub}>{rigCopy.heading}</p>}
              <p className={styles.desc}>{p.desc}</p>
              {p.id === "rig" && <p className={styles.desc}>{rigCopy.body}</p>}
              {p.tags && <p className={styles.tags}>{p.tags.join(" · ")}</p>}
              {p.link && (
                <a className={styles.link} href={p.link.href} rel="noopener">
                  {p.link.text} ↗
                </a>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="contact" className={styles.contact}>
        <h2 id="contact" className={styles.wrap}>
          That&apos;s a wrap.
        </h2>
        <p className={styles.desc}>{person.availability}</p>
        <ul className={styles.contacts}>
          {contacts.map((c) => (
            <li key={c.href}>
              <a
                href={c.href}
                className={c.primary ? styles.primary : styles.button}
                download={c.download}
                {...(c.external ? { rel: "noopener" } : {})}
              >
                {c.text}
              </a>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
