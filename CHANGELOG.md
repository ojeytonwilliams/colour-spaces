## [1.1.0] - 2026-03-31

### Phase 1 — Project Setup

- Initialised Astro project with TypeScript, strict mode, and pnpm; added `src/pages/index.astro` as the working entry page
- Installed and configured Three.js (`three`, `@types/three`), culori, and `@astrojs/react` integration
- Configured Astro for fully static output (`output: "static"`) with no SSR adapter
- Added `check` npm script (`astro check`) for Astro diagnostics and type checking
- Locked colour-science implementation constants in `design/architecture.md`: D65/2° embedding, linear-light conversion flow, CMYK forward/inverse formulas, gamut-boundary definition, and out-of-gamut epsilon policy (1e-4)
- Defined colour-engine module boundary in `design/architecture.md`: `culori` is imported only in `src/lib/colour-engine.ts`; approved public exports specified
