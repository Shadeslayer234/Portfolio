import * as THREE from "three";
import { fonts } from "./screens";

/*
 * Screens for the camera-rig set: the live feed from the jib camera with a
 * Cineshot-style overlay, and the label on the flight case.
 */

export const OVERLAY_SIZE = { w: 768, h: 432 };

/** Frame guides drawn over the live feed: letterbox, thirds, centre mark, REC + timecode. */
export function drawFeedOverlay(ctx: CanvasRenderingContext2D, seconds: number, recOn: boolean) {
  const { w, h } = OVERLAY_SIZE;
  const f = fonts();
  ctx.clearRect(0, 0, w, h);

  // 2.39:1 letterbox, semi-opaque like a monitor guide
  const bar = (h - w / 2.39) / 2;
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.fillRect(0, 0, w, bar);
  ctx.fillRect(0, h - bar, w, bar);
  ctx.strokeStyle = "rgba(237,230,214,0.8)";
  ctx.lineWidth = 2;
  ctx.strokeRect(1, bar, w - 2, h - 2 * bar);

  // thirds
  ctx.strokeStyle = "rgba(237,230,214,0.28)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 1; i < 3; i++) {
    ctx.moveTo((w / 3) * i, bar);
    ctx.lineTo((w / 3) * i, h - bar);
    ctx.moveTo(0, bar + ((h - 2 * bar) / 3) * i);
    ctx.lineTo(w, bar + ((h - 2 * bar) / 3) * i);
  }
  ctx.stroke();

  // centre cross
  ctx.strokeStyle = "rgba(237,230,214,0.85)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(w / 2 - 14, h / 2);
  ctx.lineTo(w / 2 + 14, h / 2);
  ctx.moveTo(w / 2, h / 2 - 14);
  ctx.lineTo(w / 2, h / 2 + 14);
  ctx.stroke();

  // labels in the letterbox bars
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#EDE6D6";
  ctx.font = `30px ${f.display}`;
  ctx.fillText("CINESHOT", 18, bar / 2 + 2);
  ctx.font = `500 18px ${f.mono}`;
  const p = (n: number) => String(n).padStart(2, "0");
  const fr = Math.floor(seconds * 24);
  const tc = `${p(Math.floor(fr / 86400) % 24)}:${p(Math.floor(fr / 1440) % 60)}:${p(Math.floor(fr / 24) % 60)}:${p(fr % 24)}`;
  ctx.textAlign = "right";
  ctx.fillText(tc, w - 18, bar / 2 + 2);
  if (recOn) {
    ctx.fillStyle = "#FF3B30";
    ctx.beginPath();
    ctx.arc(w - 196, bar / 2 + 1, 7, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = "#EDE6D6";
  ctx.textAlign = "left";
  ctx.fillText("A-CAM · SC 05 · TK 1", 18, h - bar / 2);
  ctx.textAlign = "right";
  ctx.fillText("2.39 : 1", w - 18, h - bar / 2);
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
}

export const CASE_LABEL = { w: 640, h: 300 };
export function drawCaseLabel(ctx: CanvasRenderingContext2D) {
  const { w, h } = CASE_LABEL;
  const f = fonts();
  ctx.fillStyle = "#EDE6D6";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#111111";
  ctx.font = `70px ${f.display}`;
  ctx.fillText("SCENEWRIGHT LABS", 32, 96);
  ctx.font = `500 26px ${f.mono}`;
  ctx.fillText("CINESHOT · CANVASUI", 34, 156);
  ctx.fillStyle = "#FFC93C";
  ctx.fillRect(0, h - 80, w, 80);
  ctx.fillStyle = "#111111";
  ctx.font = `500 24px ${f.mono}`;
  ctx.fillText("ON THE UNITY ASSET STORE", 34, h - 32);
}

/**
 * Monitor showing the jib camera's live render target, tone-mapped (render
 * targets hold linear, un-tone-mapped light), with the canvas overlay on top.
 * `useFeed = 0` shows `fallback` instead (light tier / reduced motion).
 */
export function createFeedMaterial(feed: THREE.Texture, overlay: THREE.Texture, fallback: THREE.Texture) {
  return new THREE.ShaderMaterial({
    uniforms: {
      feed: { value: feed },
      overlay: { value: overlay },
      fallback: { value: fallback },
      useFeed: { value: 1 },
      glow: { value: 1.15 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D feed, overlay, fallback;
      uniform float useFeed, glow;
      varying vec2 vUv;
      void main() {
        vec3 live = texture2D(feed, vUv).rgb * 1.8;
        live = live / (1.0 + live);              // simple Reinhard
        live = pow(live, vec3(0.92));             // a touch of monitor gamma lift
        vec4 o = texture2D(overlay, vUv);
        vec3 lit = mix(live, o.rgb, o.a);
        vec3 still = texture2D(fallback, vUv).rgb;
        vec3 col = mix(still, lit, useFeed) * glow;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
    toneMapped: false,
  });
}
