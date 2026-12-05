import styles from "./ui.module.css";

/**
 * Film grain over everything, canvas and HTML alike. A tiled SVG noise texture
 * jittered in steps: cheap enough for phones, no per-pixel shader work.
 */
export function Grain() {
  return <div className={styles.grain} aria-hidden />;
}
