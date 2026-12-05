// Canvas drawings for the X-Planner desk set.
import { fonts } from "./screens";

const INK = "#111111";
const PAPER = "#EDE6D6";
const ACCENT = "#FFC93C";
const RED = "#E23A2E";
const GREEN = "#2E9E55";

type Ctx = CanvasRenderingContext2D;

export const DAYS_DONE = 31; // matches the prototype: 31 of 49 crossed off
const TODAY = DAYS_DONE; // zero-based index of today's cell (day 32)

function seeded(seed: number) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

/** A hand-drawn marker X. `progress` 0-1 draws the two strokes in order. */
function markerX(ctx: Ctx, cx: number, cy: number, size: number, rnd: () => number, progress = 1) {
  const j = () => (rnd() - 0.5) * size * 0.16;
  const strokes: [number, number, number, number][] = [
    [cx - size / 2 + j(), cy - size / 2 + j(), cx + size / 2 + j(), cy + size / 2 + j()],
    [cx + size / 2 + j(), cy - size / 2 + j(), cx - size / 2 + j(), cy + size / 2 + j()],
  ];
  ctx.strokeStyle = RED;
  ctx.lineCap = "round";
  ctx.lineWidth = size * 0.15;
  strokes.forEach(([x0, y0, x1, y1], i) => {
    const p = Math.min(1, Math.max(0, progress * 2 - i));
    if (p <= 0) return;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    // slight bow, like a felt tip dragged across paper
    const mx = (x0 + x1) / 2 + (y1 - y0) * 0.04;
    const my = (y0 + y1) / 2 - (x1 - x0) * 0.04;
    const ex = x0 + (x1 - x0) * p;
    const ey = y0 + (y1 - y0) * p;
    ctx.quadraticCurveTo(x0 + (mx - x0) * p, y0 + (my - y0) * p, ex, ey);
    ctx.stroke();
  });
}

function xGrid(
  ctx: Ctx,
  x: number,
  y: number,
  cell: number,
  gap: number,
  opts: { line: string; todayRing: string; done: number; todayProgress?: number; seed: number },
) {
  const rnd = seeded(opts.seed);
  for (let i = 0; i < 49; i++) {
    const cx = x + (i % 7) * (cell + gap);
    const cy = y + Math.floor(i / 7) * (cell + gap);
    ctx.strokeStyle = opts.line;
    ctx.lineWidth = Math.max(1, cell * 0.03);
    ctx.strokeRect(cx, cy, cell, cell);
    if (i < opts.done) markerX(ctx, cx + cell / 2, cy + cell / 2, cell * 0.62, rnd);
    if (i === TODAY) {
      if (opts.todayProgress && opts.todayProgress > 0) {
        markerX(ctx, cx + cell / 2, cy + cell / 2, cell * 0.62, seeded(99), opts.todayProgress);
      } else {
        ctx.strokeStyle = opts.todayRing;
        ctx.lineWidth = Math.max(2, cell * 0.06);
        ctx.strokeRect(cx + 3, cy + 3, cell - 6, cell - 6);
      }
    }
  }
}

/* ---------- the printed X card pinned to the wall ---------- */

export const POSTER_SIZE = { w: 768, h: 960 };
export function drawXCardPoster(ctx: Ctx) {
  const { w, h } = POSTER_SIZE;
  const f = fonts();
  ctx.fillStyle = "#F3EDE0";
  ctx.fillRect(0, 0, w, h);
  // paper tooth
  const rnd = seeded(11);
  ctx.fillStyle = "#0000000A";
  for (let i = 0; i < 2500; i++) ctx.fillRect(rnd() * w, rnd() * h, 1.5, 1.5);

  ctx.fillStyle = INK;
  ctx.font = `86px ${f.display}`;
  ctx.fillText("X CARD · 49 DAYS", 56, 136);
  ctx.font = `500 22px ${f.mono}`;
  ctx.fillStyle = "#6B6457";
  ctx.fillText(`DAY ${String(TODAY + 1).padStart(2, "0")} / 49`, 58, 184);
  ctx.textAlign = "right";
  ctx.fillText("ONE X A DAY", w - 56, 184);
  ctx.textAlign = "left";

  xGrid(ctx, 56, 224, 86, 8, { line: INK, todayRing: ACCENT, done: DAYS_DONE, seed: 5 });

  ctx.fillStyle = INK;
  ctx.font = `500 20px ${f.mono}`;
  ctx.fillText("X-PLANNER", 58, h - 44);
  ctx.textAlign = "right";
  ctx.fillStyle = RED;
  ctx.fillText(`${DAYS_DONE} DONE · ${49 - DAYS_DONE} TO GO`, w - 56, h - 44);
  ctx.textAlign = "left";
}

/* ---------- the X-Planner app on the monitor ---------- */

export const APP_SIZE = { w: 1024, h: 576 };
const CYCLE = 9; // seconds

/**
 * The app window. Over a 9s loop: idle → the shutdown check pops up → "Mark X"
 * is pressed → today's X is drawn → the check turns green.
 * Pass `t = null` for a still frame (X already marked).
 */
export function drawXPlannerApp(ctx: Ctx, t: number | null) {
  const { w, h } = APP_SIZE;
  const f = fonts();
  const p = t === null ? 8 : t % CYCLE;
  const modal = p > 2 && p < 4.8;
  const pressed = p > 4.1 && p < 4.8;
  const xProgress = p < 4.8 ? 0 : Math.min(1, (p - 4.8) / 0.7);
  const marked = xProgress >= 1;

  // desktop wallpaper behind a slightly inset window
  ctx.fillStyle = "#1B1A17";
  ctx.fillRect(0, 0, w, h);

  const wx = 18, wy = 16, ww = w - 36, wh = h - 64;
  ctx.fillStyle = PAPER;
  ctx.fillRect(wx, wy, ww, wh);
  // title bar
  ctx.fillStyle = "#DDD5C3";
  ctx.fillRect(wx, wy, ww, 40);
  markerX(ctx, wx + 22, wy + 20, 14, seeded(3));
  ctx.fillStyle = INK;
  ctx.font = `500 17px ${f.body}`;
  ctx.textBaseline = "middle";
  ctx.fillText("X-Planner", wx + 42, wy + 21);
  ctx.font = `500 16px ${f.mono}`;
  ctx.textAlign = "right";
  ctx.fillText("—    ☐    ✕", wx + ww - 18, wy + 21);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";

  // left: the X card
  ctx.fillStyle = INK;
  ctx.font = `44px ${f.display}`;
  ctx.fillText("X CARD", wx + 30, wy + 100);
  ctx.font = `500 16px ${f.mono}`;
  ctx.fillStyle = "#6B6457";
  ctx.fillText(`DAY ${TODAY + 1} / 49`, wx + 190, wy + 98);
  xGrid(ctx, wx + 30, wy + 118, 48, 6, {
    line: "#11111155",
    todayRing: ACCENT,
    done: DAYS_DONE,
    todayProgress: xProgress,
    seed: 5,
  });

  // right: evening planning + shutdown check
  const rx = wx + 450;
  ctx.fillStyle = INK;
  ctx.font = `500 15px ${f.mono}`;
  ctx.fillText("EVENING PLANNING · TOMORROW", rx, wy + 92);
  ctx.fillRect(rx, wy + 104, ww - 480, 2);
  const items = ["Morning run", "Deep work: 2 blocks", "Reply to client emails", "Read 20 pages"];
  ctx.font = `20px ${f.body}`;
  items.forEach((it, i) => {
    const y = wy + 150 + i * 46;
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(rx, y - 17, 20, 20);
    ctx.fillStyle = INK;
    ctx.fillText(it, rx + 34, y);
  });

  // shutdown check card
  const cy = wy + 350;
  ctx.fillStyle = marked ? "#2E9E5522" : "#E23A2E18";
  ctx.fillRect(rx, cy, ww - 480, 104);
  ctx.fillStyle = INK;
  ctx.font = `500 15px ${f.mono}`;
  ctx.fillText("BEFORE SHUTDOWN", rx + 20, cy + 34);
  ctx.font = `500 22px ${f.body}`;
  ctx.fillStyle = marked ? GREEN : RED;
  ctx.fillText(marked ? "✓ Today's X is marked" : "Today's X isn't marked yet", rx + 20, cy + 74);

  // shutdown-check dialog
  if (modal) {
    const a = Math.min(1, (p - 2) / 0.25);
    ctx.fillStyle = `rgba(17,17,17,${0.45 * a})`;
    ctx.fillRect(wx, wy + 40, ww, wh - 40);
    const dw = 480, dh = 220;
    const dx = (w - dw) / 2, dy = (h - dh) / 2 - 10 + (1 - a) * 20;
    ctx.fillStyle = "#F7F2E7";
    ctx.fillRect(dx, dy, dw, dh);
    ctx.fillStyle = INK;
    ctx.font = `38px ${f.display}`;
    ctx.fillText("BEFORE YOU SHUT DOWN", dx + 32, dy + 66);
    ctx.font = `22px ${f.body}`;
    ctx.fillText("Did you earn today's X?", dx + 32, dy + 108);
    // buttons
    ctx.strokeStyle = INK;
    ctx.lineWidth = 2;
    ctx.strokeRect(dx + 32, dy + 144, 150, 50);
    ctx.font = `500 17px ${f.mono}`;
    ctx.fillText("NOT YET", dx + 70, dy + 175);
    ctx.fillStyle = pressed ? "#D9A82A" : ACCENT;
    ctx.fillRect(dx + 200, dy + 144, 180, 50);
    ctx.fillStyle = INK;
    ctx.fillText("MARK X  ✕", dx + 236, dy + 175);
  }

  // taskbar
  ctx.fillStyle = "#0F0E0C";
  ctx.fillRect(0, h - 36, w, 36);
  ctx.fillStyle = "#EDE6D6AA";
  ctx.font = `500 15px ${f.mono}`;
  ctx.textAlign = "right";
  ctx.fillText("21:40", w - 18, h - 12);
  ctx.textAlign = "left";
  ctx.fillStyle = ACCENT;
  ctx.fillRect(w / 2 - 14, h - 28, 28, 20);
}

/* ---------- the open notebook on the desk ---------- */

export const NOTEBOOK_SIZE = { w: 640, h: 420 };
export function drawNotebook(ctx: Ctx) {
  const { w, h } = NOTEBOOK_SIZE;
  const f = fonts();
  ctx.fillStyle = "#F4EFE3";
  ctx.fillRect(0, 0, w, h);
  // gutter shadow
  const g = ctx.createLinearGradient(w / 2 - 30, 0, w / 2 + 30, 0);
  g.addColorStop(0, "#00000000");
  g.addColorStop(0.5, "#00000030");
  g.addColorStop(1, "#00000000");
  ctx.fillStyle = g;
  ctx.fillRect(w / 2 - 30, 0, 60, h);
  // ruled lines
  ctx.strokeStyle = "#8FB3D955";
  ctx.lineWidth = 2;
  for (let y = 70; y < h - 20; y += 34) {
    ctx.beginPath();
    ctx.moveTo(20, y);
    ctx.lineTo(w / 2 - 24, y);
    ctx.moveTo(w / 2 + 24, y);
    ctx.lineTo(w - 20, y);
    ctx.stroke();
  }
  ctx.fillStyle = "#2B3FF5";
  ctx.font = `italic 500 30px ${f.body}`;
  ctx.fillText("Tomorrow", 30, 58);
  ctx.font = `italic 24px ${f.body}`;
  ["– run", "– 2 deep work blocks", "– emails", "– read 20 pp"].forEach((s, i) => ctx.fillText(s, 34, 98 + i * 34));
  // a little X tally on the right page
  const rnd = seeded(21);
  for (let i = 0; i < 6; i++) markerX(ctx, w / 2 + 60 + i * 44, 100, 26, rnd);
}
