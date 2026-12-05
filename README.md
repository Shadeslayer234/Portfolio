# Praveen Weerabahu — Film Set portfolio

Next.js 16 + React Three Fiber. A 3D soundstage: scrolling dollies one camera along a track past six lit sets.

```
npm run dev     # http://localhost:3000
npm run build
```

## Where things live

| Path | What |
| --- | --- |
| `lib/content.ts` | All copy, links and scene order. `/` and `/simple` both read from it. |
| `lib/track.ts` | Set spacing, camera rail pose, close-up pose, aspect-aware framing. |
| `lib/store.ts` | Tiny UI store (scene, focused set, tier, sound) + `motion.target` written by scroll. |
| `lib/sound.ts` | Web Audio clap + room tone, synthesised. Off until the visitor turns it on. |
| `components/FilmSet.tsx` | Root: scroll → progress, keyboard, tier detection, WebGL check. |
| `components/three/` | Canvas, camera rig, stage/track, set list + shared lighting/click handling (`Sets.tsx`), effects. |
| `components/three/sets/` | Detailed sets: `Slate.tsx` (+ `slateScreens.ts`), `MonitorWall.tsx`, `Desk.tsx`, `Island.tsx` (+ `islandTerrain.ts`), `JibRig.tsx` (live feed from its own camera, + `rigScreens.ts`), `Wrap.tsx` (bulb marquee), their canvas-drawn screens, and `shared.tsx` helpers. |
| `components/ui/` | HTML overlay: viewfinder, caption, detail panel, clapper, loader, grain. |
| `app/simple/` | Plain static page, no WebGL. |
| `design/FilmSet.dc.html` | The 2D prototype (artifact v5). |

## How the scroll works

Each scene is a real `100svh` section with CSS `scroll-snap`. Scroll position becomes progress in scene units (`0..5`) in `motion.target`. `CameraRig` damps toward it every frame, so wheel, keys, scrollbar and touch all work without custom handlers.

## Swapping a set for another model

In `components/three/Sets.tsx`, change the entry in `SETS` to a new component in `sets/` (procedural, or one that loads a GLTF with `useGLTF`). Add its close-up framing to `CLOSE_UPS` in `lib/track.ts`. Lighting, hover, click-to-focus and loader progress are handled by `LitSet` and need no changes.

## Tiers

- **high** (desktop): shadows, DPR up to 2, depth of field, vignette, light beams, flicker, handheld drift.
- **low** (phones, ≤4 cores/4 GB, or after `PerformanceMonitor` reports a decline): DPR ≤1.5, no shadows, no post-processing, no beams.
- `prefers-reduced-motion`: camera cuts instead of dollying, no clapper, no grain jitter.
