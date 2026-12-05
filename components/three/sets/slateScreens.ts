import { person } from "@/lib/content";
import { fonts } from "./screens";

/*
 * Canvas drawings for the opening slate: the board face (chalk-white grid on
 * black, as in the prototype), the striped clapper sticks and the red LED
 * timecode of a smart slate.
 */

type Ctx = CanvasRenderingContext2D;

const INK = "#0E0E0E";
const PAPER = "#EDE6D6";
const ACCENT = "#FFC93C";
const MUTED = "#9A9384";

export const FACE = { w: 1024, h: 690 };
/** Where the LED timecode window sits on the face, in canvas px. */
export const TC_RECT = { x: 560, y: 560, w: 424, h: 96 };

function fitText(ctx: Ctx, text: string, maxW: number, px: number, family: string) {
  ctx.font = `${px}px ${family}`;
  const w = ctx.measureText(text).width;
  if (w > maxW) ctx.font = `${Math.floor((px * maxW) / w)}px ${family}`;
}

export function drawSlateFace(ctx: Ctx) {
  const { w, h } = FACE;
  const f = fonts();
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, w, h);

  // chalk grid
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  const rule = (y: number) => {
    ctx.beginPath();
    ctx.moveTo(14, y);
    ctx.lineTo(w - 14, y);
    ctx.stroke();
  };
  const col = (x: number, y0: number, y1: number) => {
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x, y1);
    ctx.stroke();
  };
  rule(118);
  rule(312);
  rule(452);
  col(w / 2, 14, 118);
  col(w / 3, 312, 452);
  col((w / 3) * 2, 312, 452);

  const label = (t: string, x: number, y: number) => {
    ctx.fillStyle = MUTED;
    ctx.font = `500 22px ${f.mono}`;
    ctx.fillText(t, x, y);
  };
  const value = (t: string, x: number, y: number, px = 40, colour = ACCENT) => {
    ctx.fillStyle = colour;
    ctx.font = `${px}px ${f.display}`;
    ctx.fillText(t, x, y);
  };

  ctx.textBaseline = "alphabetic";
  // row 1: production / roll
  label("PROD.", 40, 56);
  value("PORTFOLIO", 40, 100, 38, PAPER);
  label("ROLL", w / 2 + 26, 56);
  value("A001", w / 2 + 26, 100, 38, PAPER);

  // the name, as big as it fits
  ctx.fillStyle = PAPER;
  fitText(ctx, person.name.toUpperCase(), w - 80, 140, f.display);
  ctx.fillText(person.name.toUpperCase(), 40, 268);

  // ROLE / SCENE / TAKE
  const cells: [string, string][] = [
    ["ROLE", person.role],
    ["SCENE", "Portfolio"],
    ["TAKE", "01"],
  ];
  cells.forEach(([l, v], i) => {
    const x = (w / 3) * i + 30;
    label(l, x, 356);
    ctx.fillStyle = ACCENT;
    fitText(ctx, v, w / 3 - 56, 52, f.display);
    ctx.fillText(v, x, 420);
  });

  // stack line + timecode label
  ctx.fillStyle = MUTED;
  ctx.font = `500 22px ${f.mono}`;
  ctx.fillText(person.stack, 40, 500);
  label("DATE", 40, 560);
  ctx.fillStyle = PAPER;
  ctx.font = `500 30px ${f.mono}`;
  ctx.fillText("DAY 01 · INT. SOUNDSTAGE", 40, 604);
  label("TIMECODE", TC_RECT.x, TC_RECT.y - 14);

  // the LED window is a separate glowing mesh; leave a dark well under it
  ctx.fillStyle = "#050505";
  ctx.fillRect(TC_RECT.x, TC_RECT.y, TC_RECT.w, TC_RECT.h);
}

export const STICK = { w: 1024, h: 104 };
export function drawStick(ctx: Ctx) {
  const { w, h } = STICK;
  ctx.fillStyle = INK;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = PAPER;
  const step = 104;
  for (let x = -h; x < w + h; x += step) {
    ctx.beginPath();
    ctx.moveTo(x, h);
    ctx.lineTo(x + step / 2, h);
    ctx.lineTo(x + step / 2 + h, 0);
    ctx.lineTo(x + h, 0);
    ctx.closePath();
    ctx.fill();
  }
}

export const TC = { w: 424, h: 96 };
const p2 = (n: number) => String(n).padStart(2, "0");
export function drawTimecode(ctx: Ctx, seconds: number) {
  const { w, h } = TC;
  const f = fonts();
  ctx.fillStyle = "#050505";
  ctx.fillRect(0, 0, w, h);
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";
  ctx.font = `700 64px ${f.mono}`;
  // unlit segments behind, like a real LED display
  ctx.fillStyle = "rgba(255,40,30,0.09)";
  ctx.fillText("88:88:88:88", w / 2, h / 2 + 3);
  const fr = Math.floor(seconds * 24);
  const tc = `${p2(Math.floor(fr / 86400) % 24)}:${p2(Math.floor(fr / 1440) % 60)}:${p2(Math.floor(fr / 24) % 60)}:${p2(fr % 24)}`;
  ctx.fillStyle = "#FF3B2E";
  ctx.fillText(tc, w / 2, h / 2 + 3);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}
