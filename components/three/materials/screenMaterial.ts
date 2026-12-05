import * as THREE from "three";

/**
 * Monitor screen: samples a canvas texture through a scrolling window, then adds
 * scanlines, a slow rolling bar, edge falloff and a faint flicker. Output is
 * not tone mapped and goes above 1.0, so the bloom pass makes screens glow.
 */
export function createScreenMaterial(
  map: THREE.Texture,
  opts: { lines?: number; glow?: number; seed?: number; roll?: number } = {},
) {
  return new THREE.ShaderMaterial({
    uniforms: {
      map: { value: map },
      time: { value: 0 },
      glow: { value: opts.glow ?? 1.5 },
      lines: { value: opts.lines ?? 260 },
      seed: { value: opts.seed ?? Math.random() },
      // visible window of the texture: x = height fraction, y = offset from top
      windowV: { value: new THREE.Vector2(1, 0) },
      power: { value: 1 }, // 0 = screen off, for a power-on flicker
      rollAmt: { value: opts.roll ?? 0.07 }, // CRT rolling bar strength; 0 for LCDs
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      uniform float time, glow, lines, seed, power, rollAmt;
      uniform vec2 windowV;
      varying vec2 vUv;

      void main() {
        // slight barrel bulge, like a monitor face
        vec2 c = vUv - 0.5;
        vec2 uv = 0.5 + c * (1.0 - 0.025 * dot(c, c));
        vec2 tuv = vec2(uv.x, 1.0 - (windowV.y + (1.0 - uv.y) * windowV.x));
        vec3 col = texture2D(map, tuv).rgb;

        // fade scanlines out when they get finer than ~2 pixels (avoids moiré far away / on phones)
        float linesPerPx = fwidth(uv.y) * lines;
        float scanAmp = 0.1 * (1.0 - smoothstep(0.25, 0.5, linesPerPx)) * step(0.5, lines); // lines = 0: LCD, no scanlines
        float scan = 1.0 - scanAmp + scanAmp * sin(uv.y * lines * 3.14159);
        float roll = 1.0 - rollAmt * exp(-pow((fract(uv.y + time * 0.11 + seed) - 0.5) * 14.0, 2.0));
        float edge = smoothstep(0.75, 0.25, length(c * vec2(1.0, 1.15)));
        float flick = 0.975 + 0.025 * sin(time * 37.0 + seed * 40.0);

        col *= scan * roll * mix(0.72, 1.0, edge) * flick * glow * power;
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }
    `,
    toneMapped: false,
  });
}
