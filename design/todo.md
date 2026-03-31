# TODO: colour-space-visualizer

Tasks are ordered from foundational to dependent. All `CODE` items map to functional or non-functional requirements in `prd.md`.

---

## Phase 1 — Project Setup

- [x] TASK: Initialise Astro project with TypeScript and pnpm (`pnpm create astro`)
  - Acceptance: `pnpm dev` serves a working Astro page with no TypeScript errors

- [x] TASK: Install and configure dependencies: Three.js (`@types/three`), culori, and any Astro React integration needed for Three.js components
  - Acceptance: Dependencies present in `package.json`; project builds cleanly with `pnpm build`

- [x] TASK: Configure Astro for fully static output (no SSR adapter)
  - Acceptance: `pnpm build` produces a `dist/` folder of static assets with no server runtime required

- [x] TASK: Lock colour-science implementation constants and formulas to match `prd.md` assumptions
  - Acceptance: Implementation notes include D65/2° embedding, linear-light conversion flow, CMYK forward/inverse formulas, gamut-boundary definition, and out-of-gamut epsilon policy before geometry coding starts

- [x] TASK: Define module boundary for colour math so `culori` is imported in exactly one colour-engine module
  - Acceptance: Architecture note specifies module path, approved exports, and a rule that no other file imports `culori` directly

---

## Phase 2 — Colour Math (underpins F1, F2, F3)

- [x] CODE: Implement colour conversion utilities using culori (sRGB ↔ CIE L*a*b\*, sRGB ↔ CMYK theoretical)
  - Feature: Colour space conversion module
  - Acceptance: Given an sRGB value, returns correct L*a*b\* and CMYK equivalents; values verified against known reference colours

- [x] TASK: Add unit tests for colour-engine exports using fixed reference vectors
  - Acceptance: Tests assert sRGB↔L*a*b\* conversion, sRGB↔CMYK conversion, and out-of-gamut classification via public exports only (no direct test dependency on `culori` internals)

- [x] CODE: Implement gamut boundary sampler for sRGB (unit cube vertex/edge/face points in L*a*b\* space)
  - Feature: sRGB gamut geometry data
  - Acceptance: Returns a set of 3D points that correctly traces the sRGB cube boundary when rendered

- [x] CODE: Implement gamut boundary sampler for CIE L*a*b* (visible gamut surface at each L* slice)
  - Feature: L*a*b\* gamut geometry data
  - Acceptance: Returns a surface mesh that approximates the visible gamut; clearly larger than sRGB in at least some regions

- [x] CODE: Implement CMYK K-slice sampler — full CMY gamut at K=0 and K=50%, projected into L*a*b\*
  - Feature: CMYK K-slice geometry data
  - Acceptance: Returns two distinct sets of 3D points (K=0 and K=50%) correctly positioned in L*a*b\* space

- [x] CODE: Implement out-of-gamut detection — given a colour and a target space, return whether the colour is in or out of that space's gamut
  - Feature: Out-of-gamut detection utility
  - Acceptance: Correctly identifies known out-of-gamut colours (e.g. a highly saturated cyan that CMYK can print but sRGB cannot display)

---

## Phase 3 — 3D Visualization (F1, NF3)

- [x] CODE: Implement reusable Three.js scene component with camera, renderer, and OrbitControls
  - Feature: Three.js scene wrapper
  - Acceptance: Renders a blank 3D scene; user can rotate and zoom via mouse and touch

- [x] CODE: Implement keyboard-operable camera controls for each 3D view (rotate, zoom, reset) with visible focus state and documented key bindings
  - Feature: Accessible 3D camera controls
  - Acceptance: Each view can be explored without a mouse using keyboard only; focus is visible; key bindings are shown in UI/help text

- [x] TASK: Validate each gamut view has independent camera/controls state
  - Acceptance: Rotating or zooming one view does not change camera pose in the other two views

- [x] CODE: Render sRGB gamut as an interactive 3D unit cube
  - Feature: sRGB 3D gamut view
  - Acceptance: Cube is visible, correctly coloured, and rotatable/zoomable independently of other views

- [x] CODE: Render CIE L*a*b\* visible gamut boundary as an interactive 3D mesh
  - Feature: L*a*b\* 3D gamut view
  - Acceptance: Mesh is visible, correctly oriented in L*a*b\* space, and rotatable/zoomable independently

- [x] CODE: Render CMYK K-slices (K=0 and K=50%) as two 3D surfaces within the L*a*b\* scene
  - Feature: CMYK K-slice 3D view
  - Acceptance: Both slices are visually distinct from each other and correctly positioned relative to the L*a*b\* gamut

- [x] CODE: Implement side-by-side layout displaying all three gamut views on the same page
  - Feature: Main page layout
  - Acceptance: All three views are simultaneously visible on a 1280px-wide viewport without scrolling

---

## Phase 4 — Colour Picker & Cross-Space Mapping (F2)

- [x] CODE: Implement sRGB colour picker input component
  - Feature: Colour picker
  - Acceptance: User can select any sRGB colour; selection updates app state

- [x] CODE: Implement colour-space picker mode selector (sRGB, CIE L*a*b\*, CMYK)
  - Feature: Multi-space picker selection
  - Acceptance: User can switch active picker mode between sRGB, CIE L*a*b\*, and CMYK without losing the currently selected colour

- [x] CODE: Implement CIE L*a*b\* picker as a rectangular graph plus luminosity slider
  - Feature: CIE L*a*b\* picker
  - Acceptance: Rectangular graph uses x-axis=b* and y-axis=a*; slider controls L\* (luminosity); manipulating either control updates app state

- [x] CODE: Implement CMYK picker as a Magenta/Yellow graph plus Cyan and Black sliders
  - Feature: CMYK picker
  - Acceptance: Rectangular graph uses x-axis=Y and y-axis=M; one slider controls C and one slider controls K; manipulating any control updates app state

- [x] CODE: Highlight the selected colour as a point in all three gamut visualizations simultaneously
  - Feature: Cross-space colour point
  - Acceptance: Selecting a colour renders a marker at the correct position in each of the three 3D views

- [x] CODE: Display numerical readout of the selected colour in each space — (R,G,B), (C,M,Y,K), (L*,a*,b\*)
  - Feature: Colour value readout
  - Acceptance: Values update on every colour picker change; values are numerically correct for at least five reference colours

---

## Phase 5 — Out-of-Gamut Highlighting (F3)

- [x] CODE: Render out-of-sRGB regions in CMYK and L*a*b\* gamuts with a distinct visual treatment (desaturated fill, hatch pattern, or equivalent)
  - Feature: Out-of-gamut region rendering
  - Acceptance: Regions are visually distinguishable from in-gamut regions without relying on colour alone (NF1)

- [x] CODE: Show a per-space out-of-gamut indicator when the selected colour falls outside a space's gamut
  - Feature: Per-colour out-of-gamut indicator
  - Acceptance: Indicator appears for the correct spaces when a known out-of-gamut colour is selected; indicator uses both colour and a secondary cue (icon or pattern)

---

## Phase 6 — Educational Side Panel (F4)

- [x] CODE: Implement collapsible side panel component that slides in from the side without fully obscuring the visualization
  - Feature: Side panel shell
  - Acceptance: Panel opens and closes via a toggle control; at least 50% of the visualization remains visible when the panel is open at 1280px width

- [x] TASK: Ensure panel toggle is always discoverable and keyboard operable from the main view, including narrow viewports
  - Acceptance: Toggle remains visible/reachable at all supported viewport sizes; operable via keyboard with clear focus indicator and accessible name

- [x] CODE: Write educational content for the side panel covering: what a colour space is, what a gamut is, additive (sRGB) mixing, subtractive (CMYK) mixing, CIE L*a*b\* as a perceptual space, and out-of-gamut concepts
  - Feature: populate side panel with content
  - Acceptance: Each topic has a short prose explanation (2–4 sentences); a reviewer with no prior colour theory knowledge can explain the concept back after reading

---

## Phase 7 — Accessibility & Cross-Browser (NF1, NF2)

- [ ] TASK: Audit keyboard navigation — all interactive controls (colour picker, panel toggle, gamut orbit controls) must be operable without a mouse
  - Acceptance: Full flow is completable using keyboard only; no focus traps

- [ ] TASK: Audit WCAG 2.1 AA compliance using an automated tool (e.g. axe) and manual review
  - Acceptance: Zero critical or serious axe violations; colour contrast ratios meet AA thresholds

- [ ] TASK: Cross-browser test on latest two versions of Chrome, Firefox, Safari, and Edge
  - Acceptance: All functional requirements pass on each browser; no rendering regressions

---

## Stretch (Deferred)

- [ ] CODE: Replace fixed K-slices with an interactive K slider (0–100%)
  - Feature: CMYK K slider
  - Acceptance: Dragging the slider updates the CMYK gamut view in real time; K=0 and K=50% match the fixed-slice renders

- [ ] TASK: Configure offline support via `@vite-pwa/astro`
  - Acceptance: App loads and functions fully with network disabled after first visit; `peerDependencyRules` override for Astro 6 documented in `package.json`
