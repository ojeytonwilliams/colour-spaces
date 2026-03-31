## [1.3.0] - 2026-03-31

### Phase 3 — 3D Visualization

- Added reusable Three.js gamut view components in `src/components/gamut-views.tsx` with per-view scene/camera/renderer wiring and OrbitControls
- Added keyboard-operable camera controls (rotate, zoom, reset) with visible focus state and on-card keybinding documentation for each view
- Implemented independent control state for all three views so camera interactions in one panel do not affect the others
- Rendered the sRGB unit-cube gamut, an approximate CIE L*a*b\* visible-gamut mesh, and CMYK K-slice surfaces (`K=0`, `K=50%`) in interactive 3D
- Updated `src/pages/index.astro` to display all three views side-by-side at desktop widths with a responsive fallback for narrow screens
- Added `src/lib/gamut-view-utils.ts` and `src/lib/gamut-view-utils.test.ts` for geometry/keybinding utility coverage used by the visualization layer

## [1.2.0] - 2026-03-31

### Phase 2 — Colour Math

- Added `src/lib/colour-engine.ts` as the Phase 2 colour math module, centralizing all `culori` usage behind public API exports for sRGB↔L*a*b\* and sRGB↔CMYK theoretical conversions
- Implemented theoretical CMYK forward and inverse formulas over linear-light RGB, including CMYK channel validation and robust numeric guards
- Implemented gamut samplers for sRGB boundary points in L*a*b* space, visible L*a*b* boundary slices, and CMYK K-slice projections (`K=0`, `K=50%`)
- Implemented out-of-gamut detection by target space (`SRGB`, `CMYK`, `LAB_VISIBLE`) for cross-space gamut checks
- Added `src/lib/colour-engine.test.ts` with fixed reference-vector coverage for conversion accuracy, round-trips, sampler outputs, and out-of-gamut classification through public exports only
- Added `src/types/culori.d.ts` to provide explicit local typings for strict type-aware linting and checks

## [1.1.0] - 2026-03-31

### Phase 1 — Project Setup

- Initialised Astro project with TypeScript, strict mode, and pnpm; added `src/pages/index.astro` as the working entry page
- Installed and configured Three.js (`three`, `@types/three`), culori, and `@astrojs/react` integration
- Configured Astro for fully static output (`output: "static"`) with no SSR adapter
- Added `check` npm script (`astro check`) for Astro diagnostics and type checking
- Locked colour-science implementation constants in `design/architecture.md`: D65/2° embedding, linear-light conversion flow, CMYK forward/inverse formulas, gamut-boundary definition, and out-of-gamut epsilon policy (1e-4)
- Defined colour-engine module boundary in `design/architecture.md`: `culori` is imported only in `src/lib/colour-engine.ts`; approved public exports specified
