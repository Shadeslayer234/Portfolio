"use client";

// All audio is synthesised with Web Audio, so there are no files to download.
// Nothing plays and no AudioContext exists until the visitor turns sound on.

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let roomTone: AudioBufferSourceNode | null = null;
let enabled = false;

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0;
  master.connect(ctx.destination);
  return ctx;
}

function noiseBuffer(c: AudioContext, seconds: number, brown = false) {
  const buf = c.createBuffer(1, Math.floor(c.sampleRate * seconds), c.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    if (brown) {
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.5;
    } else {
      data[i] = white;
    }
  }
  return buf;
}

function startRoomTone(c: AudioContext) {
  if (roomTone || !master) return;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, 4, true);
  src.loop = true;
  const lp = c.createBiquadFilter();
  lp.type = "lowpass";
  lp.frequency.value = 220;
  const g = c.createGain();
  g.gain.value = 0.12;
  src.connect(lp).connect(g).connect(master);
  src.start();
  roomTone = src;
}

export function setSoundEnabled(on: boolean) {
  enabled = on;
  if (!on) {
    if (ctx && master) master.gain.setTargetAtTime(0, ctx.currentTime, 0.08);
    return;
  }
  const c = ensureContext();
  if (!c || !master) return;
  void c.resume();
  startRoomTone(c);
  master.gain.setTargetAtTime(0.9, c.currentTime, 0.15);
}

/** Clapperboard snap: a short bright noise burst with a woody body. */
export function playClap() {
  if (!enabled || !ctx || !master) return;
  const c = ctx;
  const t = c.currentTime;

  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, 0.15);
  const bp = c.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.value = 2400;
  bp.Q.value = 0.8;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.9, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
  src.connect(bp).connect(g).connect(master);
  src.start(t);

  const osc = c.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(240, t);
  osc.frequency.exponentialRampToValueAtTime(90, t + 0.08);
  const og = c.createGain();
  og.gain.setValueAtTime(0.35, t);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
  osc.connect(og).connect(master);
  osc.start(t);
  osc.stop(t + 0.12);
}
