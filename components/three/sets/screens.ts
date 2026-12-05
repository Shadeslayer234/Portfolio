// Canvas drawings shown on the monitor wall's screens.
// Palette and type match the site: Anton / Inter / JetBrains Mono.

const INK = "#111111";
const PAPER = "#EDE6D6";
const ACCENT = "#FFC93C";
const BLUE = "#2B3FF5";

export function fonts() {
  const cs = getComputedStyle(document.documentElement);
  const v = (name: string, fallback: string) => cs.getPropertyValue(name).trim() || fallback;
  return {
    display: v("--font-anton", "Anton, Impact, sans-serif"),
    body: v("--font-inter", "Inter, system-ui, sans-serif"),
    mono: v("--font-mono", "'JetBrains Mono', monospace"),
  };
}

type Ctx = CanvasRenderingContext2D;

function wrap(ctx: Ctx, text: string, x: number, y: number, maxW: number, lineH: number) {
  const words = text.split(" ");
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y);
      line = w;
      y += lineH;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, y);
}

/** Main monitor: the Scenewright Labs site, as a tall page the screen scrolls through. */
export const MAIN_SIZE = { w: 1024, h: 1760 };
export function drawScenewrightSite(ctx: Ctx) {
  const { w, h } = MAIN_SIZE;
  const f = fonts();
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, w, h);

  // nav
  ctx.fillStyle = INK;
  ctx.font = `30px ${f.display}`;
  ctx.textBaseline = "middle";
  ctx.fillText("SCENEWRIGHT LABS", 56, 54);
  ctx.font = `500 17px ${f.mono}`;
  ctx.textAlign = "right";
  ctx.fillText("TOOLS     ABOUT     CONTACT", w - 56, 54);
  ctx.textAlign = "left";
  ctx.fillRect(56, 96, w - 112, 2);

  // hero
  ctx.textBaseline = "alphabetic";
  ctx.font = `500 18px ${f.mono}`;
  ctx.fillStyle = "#6B6457";
  ctx.fillText("UNITY ASSET STORE PUBLISHER", 56, 196);
  ctx.fillStyle = INK;
  ctx.font = `168px ${f.display}`;
  ctx.fillText("SCENEWRIGHT", 50, 370);
  ctx.fillText("LABS", 50, 540);
  // accent frame beside "LABS"
  ctx.fillStyle = ACCENT;
  ctx.fillRect(400, 410, 300, 130);
  ctx.fillStyle = INK;
  ctx.font = `500 16px ${f.mono}`;
  ctx.fillText("SC 01 · TK 01", 420, 440);
  ctx.font = `38px ${f.body}`;
  ctx.fillText("Tools for telling stories in Unity", 56, 620);
  // button
  ctx.fillRect(56, 666, 300, 72);
  ctx.fillStyle = PAPER;
  ctx.font = `500 20px ${f.mono}`;
  ctx.fillText("SEE THE TOOLS  →", 84, 710);

  // tools section
  ctx.fillStyle = INK;
  ctx.font = `500 18px ${f.mono}`;
  ctx.fillText("THE TOOLS", 56, 860);
  ctx.fillRect(56, 880, w - 112, 2);

  const cards = [
    { x: 56, bg: BLUE, fg: PAPER, name: "CINESHOT", body: "Cinematic camera setups for video creators." },
    { x: 532, bg: ACCENT, fg: INK, name: "CANVASUI", body: "UI animation with presets, custom curves and staggered motion." },
  ];
  for (const c of cards) {
    ctx.fillStyle = c.bg;
    ctx.fillRect(c.x, 920, 436, 440);
    ctx.fillStyle = c.fg;
    ctx.font = `72px ${f.display}`;
    ctx.fillText(c.name, c.x + 32, 1020);
    ctx.font = `28px ${f.body}`;
    wrap(ctx, c.body, c.x + 32, 1080, 372, 40);
    ctx.font = `500 16px ${f.mono}`;
    ctx.fillText("VIEW ON ASSET STORE ↗", c.x + 32, 1320);
  }

  // footer
  ctx.fillStyle = INK;
  ctx.fillRect(0, 1440, w, h - 1440);
  ctx.fillStyle = PAPER;
  ctx.font = `64px ${f.display}`;
  ctx.fillText("MADE FOR STORYTELLERS.", 56, 1560);
  ctx.font = `26px ${f.body}`;
  ctx.fillStyle = "#B5AE9E";
  ctx.fillText("Published under Scenewright Labs on the Unity Asset Store.", 56, 1620);
  ctx.fillStyle = ACCENT;
  ctx.font = `500 20px ${f.mono}`;
  ctx.fillText("scenewrightlabs.com", 56, 1690);
}

/** Cineshot: a camera viewfinder with thirds and letterbox. */
export const SIDE_SIZE = { w: 768, h: 456 };
export function drawCineshot(ctx: Ctx) {
  const { w, h } = SIDE_SIZE;
  const f = fonts();
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#3446FF");
  g.addColorStop(1, "#1726B8");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  // letterbox 2.39:1
  const bar = (h - w / 2.39) / 2;
  ctx.fillStyle = "#0A0F3A";
  ctx.fillRect(0, 0, w, bar);
  ctx.fillRect(0, h - bar, w, bar);
  // thirds
  ctx.strokeStyle = "#EDE6D655";
  ctx.lineWidth = 2;
  for (let i = 1; i < 3; i++) {
    ctx.beginPath();
    ctx.moveTo((w / 3) * i, bar);
    ctx.lineTo((w / 3) * i, h - bar);
    ctx.moveTo(0, bar + ((h - 2 * bar) / 3) * i);
    ctx.lineTo(w, bar + ((h - 2 * bar) / 3) * i);
    ctx.stroke();
  }
  // focus brackets
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 4;
  const bx = w / 3 - 40, by = h / 2 - 50, bw = 80, bh = 100, k = 18;
  ctx.beginPath();
  ctx.moveTo(bx, by + k); ctx.lineTo(bx, by); ctx.lineTo(bx + k, by);
  ctx.moveTo(bx + bw - k, by); ctx.lineTo(bx + bw, by); ctx.lineTo(bx + bw, by + k);
  ctx.moveTo(bx, by + bh - k); ctx.lineTo(bx, by + bh); ctx.lineTo(bx + k, by + bh);
  ctx.moveTo(bx + bw - k, by + bh); ctx.lineTo(bx + bw, by + bh); ctx.lineTo(bx + bw, by + bh - k);
  ctx.stroke();

  ctx.fillStyle = PAPER;
  ctx.font = `96px ${f.display}`;
  ctx.textAlign = "right";
  ctx.fillText("CINESHOT", w - 40, h / 2 + 34);
  ctx.textAlign = "left";
  ctx.font = `500 18px ${f.mono}`;
  ctx.fillText("● REC", 24, bar - 20);
  ctx.textAlign = "right";
  ctx.fillText("2.39 : 1", w - 24, bar - 20);
  ctx.textAlign = "left";
}

/** CanvasUI: an easing curve editor with a staggered row. `t` animates the playhead (0-1). */
export function drawCanvasUI(ctx: Ctx, t: number) {
  const { w, h } = SIDE_SIZE;
  const f = fonts();
  ctx.fillStyle = ACCENT;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = INK;
  ctx.font = `76px ${f.display}`;
  ctx.fillText("CANVASUI", 32, 96);

  // curve panel
  const px = 32, py = 130, pw = 420, ph = 290;
  ctx.fillStyle = "#11111114";
  ctx.fillRect(px, py, pw, ph);
  ctx.strokeStyle = "#11111133";
  ctx.lineWidth = 1;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath();
    ctx.moveTo(px + (pw / 4) * i, py);
    ctx.lineTo(px + (pw / 4) * i, py + ph);
    ctx.moveTo(px, py + (ph / 4) * i);
    ctx.lineTo(px + pw, py + (ph / 4) * i);
    ctx.stroke();
  }
  // ease-out-back style bezier
  const p0 = [px, py + ph], c1 = [px + pw * 0.3, py - ph * 0.15], c2 = [px + pw * 0.55, py + ph * 0.05], p1 = [px + pw, py + ph * 0.12];
  ctx.strokeStyle = INK;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]);
  ctx.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], p1[0], p1[1]);
  ctx.stroke();
  // handles
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p0[0], p0[1]); ctx.lineTo(c1[0], c1[1]);
  ctx.moveTo(p1[0], p1[1]); ctx.lineTo(c2[0], c2[1]);
  ctx.stroke();
  for (const [x, y] of [c1, c2]) {
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  // playhead on the curve
  const b = (a: number, b1: number, b2: number, d: number) =>
    (1 - t) ** 3 * a + 3 * (1 - t) ** 2 * t * b1 + 3 * (1 - t) * t * t * b2 + t ** 3 * d;
  const hx = b(p0[0], c1[0], c2[0], p1[0]);
  const hy = b(p0[1], c1[1], c2[1], p1[1]);
  ctx.fillStyle = BLUE;
  ctx.beginPath();
  ctx.arc(hx, hy, 11, 0, Math.PI * 2);
  ctx.fill();

  // staggered elements
  ctx.fillStyle = INK;
  ctx.font = `500 15px ${f.mono}`;
  ctx.fillText("STAGGER 0.08s", 480, 150);
  for (let i = 0; i < 5; i++) {
    const local = Math.min(1, Math.max(0, (t - i * 0.08) / 0.6));
    const e = 1 - (1 - local) ** 3;
    ctx.fillStyle = i % 2 ? "#111111" : "#11111199";
    ctx.fillRect(480, 180 + i * 48, 40 + e * 220, 30);
  }
}

/** SMPTE-style colour bars. */
export const SMALL_SIZE = { w: 512, h: 308 };
export function drawBars(ctx: Ctx) {
  const { w, h } = SMALL_SIZE;
  const top = ["#C0C0C0", "#C0C000", "#00C0C0", "#00C000", "#C000C0", "#C00000", "#0000C0"];
  const mid = ["#0000C0", "#131313", "#C000C0", "#131313", "#00C0C0", "#131313", "#C0C0C0"];
  const bw = w / 7;
  top.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(i * bw, 0, bw + 1, h * 0.67);
  });
  mid.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(i * bw, h * 0.67, bw + 1, h * 0.08);
  });
  const low = ["#00214C", "#FFFFFF", "#32006A", "#131313", "#090909", "#131313", "#1D1D1D", "#131313"];
  const lw = [1.25, 1.25, 1.25, 1.25, 1 / 3, 1 / 3, 1 / 3, 1].map((x) => x * bw);
  let x = 0;
  low.forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.fillRect(x, h * 0.75, lw[i] + 1, h * 0.25);
    x += lw[i];
  });
}

/** Waveform monitor: graticule plus luma traces. */
export function drawWaveform(ctx: Ctx) {
  const { w, h } = SMALL_SIZE;
  const f = fonts();
  ctx.fillStyle = "#0B0C0A";
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = "#EDE6D633";
  ctx.lineWidth = 1;
  ctx.fillStyle = "#EDE6D666";
  ctx.font = `500 12px ${f.mono}`;
  for (let i = 0; i <= 4; i++) {
    const y = 24 + ((h - 48) / 4) * i;
    ctx.beginPath();
    ctx.moveTo(36, y);
    ctx.lineTo(w - 12, y);
    ctx.stroke();
    ctx.fillText(String(100 - i * 25), 6, y + 4);
  }
  // pseudo-random but stable traces
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  ctx.fillStyle = "#FFC93C22";
  for (let i = 0; i < 9000; i++) {
    const x = 36 + rnd() * (w - 48);
    const band = Math.sin(x * 0.02) * 0.18 + (rnd() < 0.5 ? 0.72 : 0.3);
    const y = 24 + (1 - band + (rnd() - 0.5) * 0.12) * (h - 48);
    ctx.fillRect(x, y, 2, 2);
  }
}

/** Timecode slate: redrawn a few times a second. */
export function drawTimecode(ctx: Ctx, seconds: number, recOn: boolean) {
  const { w, h } = SMALL_SIZE;
  const f = fonts();
  ctx.fillStyle = "#050505";
  ctx.fillRect(0, 0, w, h);
  const fr = Math.floor(seconds * 24);
  const p = (n: number) => String(n).padStart(2, "0");
  const tc = `${p(Math.floor(fr / 86400) % 24)}:${p(Math.floor(fr / 1440) % 60)}:${p(Math.floor(fr / 24) % 60)}:${p(fr % 24)}`;
  ctx.fillStyle = "#FF3B30";
  ctx.font = `500 40px ${f.mono}`;
  ctx.textAlign = "center";
  ctx.fillText(tc, w / 2, h / 2 + 10);
  ctx.fillStyle = PAPER;
  ctx.font = `500 20px ${f.mono}`;
  ctx.fillText("SCENE 02 · TAKE 1", w / 2, h / 2 + 64);
  ctx.textAlign = "left";
  if (recOn) {
    ctx.fillStyle = "#FF3B30";
    ctx.beginPath();
    ctx.arc(34, 34, 10, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = PAPER;
  ctx.font = `500 18px ${f.mono}`;
  ctx.fillText("REC", 52, 40);
}

/** Vectorscope: graticule, colour targets and a trace blob. */
export function drawVectorscope(ctx: Ctx) {
  const { w, h } = SMALL_SIZE;
  ctx.fillStyle = "#0B0C0A";
  ctx.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, r = h * 0.42;
  ctx.strokeStyle = "#EDE6D644";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.moveTo(cx - r, cy);
  ctx.lineTo(cx + r, cy);
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx, cy + r);
  ctx.stroke();
  const targets: [number, string][] = [
    [103, "#C00000"], [167, "#C000C0"], [241, "#0000C0"], [283, "#00C0C0"], [347, "#00C000"], [61, "#C0C000"],
  ];
  for (const [deg, col] of targets) {
    const a = (deg * Math.PI) / 180;
    ctx.strokeStyle = col;
    ctx.strokeRect(cx + Math.cos(a) * r * 0.75 - 7, cy - Math.sin(a) * r * 0.75 - 7, 14, 14);
  }
  let s = 3;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  ctx.fillStyle = "#FFC93C30";
  for (let i = 0; i < 4000; i++) {
    const a = 1.9 + (rnd() - 0.5) * 1.1;
    const d = rnd() ** 1.6 * r * 0.55;
    ctx.fillRect(cx + Math.cos(a) * d, cy - Math.sin(a) * d, 2, 2);
  }
}
