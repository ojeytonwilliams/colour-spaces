# TODO: colour-space-visualizer (PRD-alignment transformation)

This TODO replaces the original build-plan checklist. It captures only the work needed to transform the current implementation so it behaves according to the updated `prd.md`.

---

## Phase 1 — Baseline Gap Lock (requirements-to-code mapping)

- [x] TASK: Record a short gap matrix mapping updated `prd.md` F1/F2/F3/NF1 requirements to current components and known mismatches
  - Acceptance: Matrix identifies concrete deltas, including sRGB picker interaction-model mismatch and CMYK out-of-sRGB region-treatment gap

- [x] TASK: Freeze current behavior with regression tests before refactors
  - Acceptance: New tests cover current marker placement, readout updates, and per-view status indicator rendering so later refactors can prove no accidental regressions outside targeted deltas

---

## Phase 2 — Canonical Colour State Refactor (enables true cross-space teaching)

- [x] CODE: Replace single `selectedColor` hex state with a canonical cross-space selection model that preserves source-space coordinates and derived projections
  - Feature: Colour selection domain model
  - Acceptance: Selecting in LAB or CMYK preserves the selected LAB/CMYK coordinate even when no exact sRGB encoding exists; UI still exposes an sRGB preview when available or clipped

- [x] CODE: Add explicit conversion-result metadata (`inGamut`, `clipped`, `delta`) to conversion utilities used by UI state
  - Feature: Conversion diagnostics API
  - Acceptance: UI can distinguish exact mappings from clipped projections; tests verify known out-of-sRGB LAB/CMYK samples report `clipped=true`

- [x] TASK: Update unit tests to validate round-trip expectations from public colour-engine exports only
  - Acceptance: Tests assert stable behavior for in-gamut and out-of-gamut paths without asserting internal helper implementation details

---

## Phase 3 — Picker Model Alignment (F2)

- [x] CODE: Replace the current SRGB native swatch input with the required rectangular 2D graph + single slider interaction model
  - Feature: sRGB rectangular picker
  - Acceptance: sRGB picker presents a 2D plane plus one slider; selecting via plane/slider updates the canonical colour state and all dependent views

- [x] CODE: Rewire LAB and CMYK picker outputs to update canonical state without forcing immediate sRGB clamping
  - Feature: Non-lossy picker integration
  - Acceptance: LAB and CMYK picks can represent colours outside sRGB while still providing mapped values and view markers across all spaces

- [x] CODE: Update numerical readout to show source-space-accurate values plus mapped sRGB output status
  - Feature: Cross-space readout with mapping status
  - Acceptance: Readout always shows (R,G,B), (C,M,Y,K), (L*,a*,b\*); when clipped, sRGB row includes a clear non-colour-only cue (text/icon)

---

## Phase 4 — 3D View Semantics Alignment (F1)

- [x] CODE: Update LAB panel framing to present it as the human-visible reference boundary in CIE L*a*b\* coordinates
  - Feature: Human-visible reference view framing
  - Acceptance: View title/description and legend language consistently describe LAB as the embedding/reference space rather than a peer device gamut

- [x] CODE: Ensure selected-point rendering uses canonical state projections per view instead of deriving from sRGB hex only
  - Feature: Cross-space marker projection
  - Acceptance: Marker in each view corresponds to the same conceptual colour selection, including selections initiated outside sRGB gamut

---

## Phase 5 — Out-of-Gamut Rendering Completion (F3, NF1)

- [x] CODE: Implement explicit CMYK-surface segmentation into in-sRGB and out-of-sRGB regions
  - Feature: CMYK out-of-sRGB region mesh
  - Acceptance: CMYK view renders distinct in/out regions relative to sRGB with reproducible geometry classification and tests

- [x] CODE: Add a non-colour-only visual cue for out-of-sRGB regions in both the LAB reference boundary and CMYK view
  - Feature: Accessibility-safe out-of-gamut styling
  - Acceptance: Out-of-gamut regions remain distinguishable in grayscale simulation via pattern/edge treatment or shape cue, not colour alone

- [x] CODE: Keep per-space out-of-gamut indicator synchronized with canonical selection state
  - Feature: Per-space indicator correctness
  - Acceptance: Indicator truth table matches `isOutOfGamut` results for SRGB, CMYK, and LAB-visible reference cases across test vectors

---

## Phase 6 — Education Copy and UX Coherence (F4)

- [x] TASK: Update in-app labels/help text to emphasize “spaces are coordinate systems; gamuts are representable subsets”
  - Acceptance: Gamut card headers, panel copy, and legends use consistent terminology aligned with updated PRD wording

- [x] TASK: Add a concise inline explainer near views describing why one selected colour can map differently across spaces
  - Acceptance: Explainer is visible without opening the side panel and references gamut limits in one to two sentences

---

## Phase 7 — LAB Cartesian Frame + Embedded sRGB Hull Visibility (F1, F3, NF1)

- [x] CODE: Add explicit 3D Cartesian axis cues to the LAB view for L*, a*, and b\* directions
  - Feature: LAB axis frame overlay
  - Acceptance: LAB render shows persistent axis geometry that communicates all three directions and does not obstruct marker visibility

- [x] CODE: Render the sRGB boundary as an embedded hull within the LAB panel using LAB-space positions
  - Feature: sRGB-in-LAB embedded hull
  - Acceptance: LAB panel includes a distinct sRGB subset boundary mesh derived from sRGB boundary samples mapped into LAB coordinates

- [x] CODE: Tune visual hierarchy between LAB reference boundary and embedded sRGB hull
  - Feature: Boundary contrast hierarchy
  - Acceptance: sRGB hull remains clearly readable (edge + faint fill) while outer LAB reference boundary remains visible but visually subordinate

- [x] CODE: Add a non-colour-only cue to the embedded sRGB hull presentation in LAB view
  - Feature: Accessibility-safe hull differentiation
  - Acceptance: Embedded sRGB boundary remains distinguishable from surrounding LAB-only regions under grayscale simulation or reduced colour perception

- [x] TASK: Update LAB card microcopy/legend to explain the axis frame and embedded hull semantics
  - Acceptance: LAB description identifies axes as L*/a*/b\* directions and labels the embedded sRGB hull as a subset boundary

- [x] TASK: Add targeted tests for LAB-view geometry composition
  - Acceptance: Tests assert LAB view composition includes both reference boundary and embedded sRGB boundary layers without depending on renderer-internal implementation details

- [x] TASK: Add visual regression or snapshot coverage for LAB boundary/hull distinguishability
  - Acceptance: Test artifacts catch accidental loss of axis cues or sRGB hull contrast in the LAB panel

---

## Phase 8 — Defer Human-Visible Boundary Approximation

- [x] TASK: Remove approximate LAB-visible boundary rendering from product scope and implementation plan
  - Acceptance: TODO/plan no longer treats approximate human-visible rendering as an MVP requirement; remaining work references only sRGB and CMYK visualizations

## Phase 9 — Dual Comparison Island Layout

- [x] TASK: Install `nanostores` and `@nanostores/react` as dependencies before any implementation begins
  - Acceptance: Both packages appear in `package.json` dependencies and `pnpm-lock.yaml`; `pnpm check` passes after install

- [x] CODE: Create cross-island canonical colour store
  - Feature: Shared colour state atom
  - Acceptance: `src/lib/colour-store.ts` exports a nanostore `atom<CanonicalColour>` named `canonicalStore`; atom is initialised from `canonicalFromSrgb` with a default colour; the default colour constant moves here from `gamut-views.tsx`

- [x] CODE: Decouple `GamutView` from the `GamutViews` composite root
  - Feature: Standalone GamutView export
  - Acceptance: `GamutView` (and all Three.js scene helpers) is exported from `gamut-views.tsx` independently of any root composite; `GamutViews` composite and `VIEW_DEFINITIONS` are removed; existing Three.js logic, props, and behaviour are unchanged

- [x] CODE: Create `ColourControls` island component
  - Feature: Picker/readout island
  - Acceptance: `src/components/colour-controls.tsx` reads and writes `canonicalStore` via `useStore`; renders `ColourSpacePicker`, `ColourReadout`, and `InfoPanel` (with panel open/close state kept local); no props required from the page

- [x] CODE: Create `SrgbView` island component
  - Feature: Persistent sRGB pane island
  - Acceptance: `src/components/srgb-view.tsx` reads `canonicalStore` via `useStore` and renders a single `GamutView` with `mode="SRGB"`; remains mounted and does not re-render when the comparison slot switches

- [x] CODE: Create `ComparisonView` island component
  - Feature: Switchable LAB/CMYK comparison pane island
  - Acceptance: `src/components/comparison-view.tsx` holds local `mode: 'LAB' | 'CMYK'` state (default `'LAB'`); renders a toggle control and a `GamutView` for the active mode; reads `canonicalStore` via `useStore`; switching mode remounts only the comparison `GamutView`

- [x] TASK: Update `index.astro` to mount the three new islands
  - Acceptance: Page mounts `<ColourControls client:load />`, `<SrgbView client:load />`, and `<ComparisonView client:load />` using static Astro layout markup for the two-column view; the old `<GamutViews client:load />` import and usage are removed

## Phase 10 — Pointer Capture for Picker Drag

- [x] CODE: Use pointer capture so picker planes track the pointer when dragged outside the element bounds
  - Feature: Drag-outside-bounds tracking
  - Acceptance: Pressing and dragging on any picker plane (sRGB, LAB, CMYK) continues to update the selected colour when the pointer moves outside the picker area; position is clamped to the plane boundary; a pointer move without a prior pointer down does not fire onChange

---

## Phase 11 — HSL Colour Engine Support

- [x] CODE: Add HSL ↔ sRGB and HSL ↔ canonical conversions to the colour-engine module
  - Feature: HSL conversion API
  - Acceptance: `colour-engine.ts` exports `srgbToHsl`, `hslToSrgb`, `hslFromCanonical`, and `canonicalFromHsl`; `srgbToHsl` / `hslToSrgb` are inverse round-trips for all sRGB gamut colours within floating-point tolerance; `hslFromCanonical` / `canonicalFromHsl` are consistent with the existing `srgbFromCanonical` / `canonicalFromSrgb` pattern; tests cover known reference vectors (e.g. pure red → `{h:0, s:1, l:0.5}`) and an achromatic edge case (`{r:0.5,g:0.5,b:0.5}` → `{h:0, s:0, l:0.5}`)

---

## Phase 12 — HSL Picker Component

- [x] CODE: Add `'HSL'` mode to `ColourSpacePicker` with a rectangular H×S 2D plane and an L slider
  - Feature: HSL rectangular picker
  - Acceptance: `ColourSpacePicker` renders an H (x-axis, 0–360°) × S (y-axis, 0–1) 2D plane with a gradient background showing the full hue range; an L slider below controls lightness (0–1); selecting a point or moving the slider calls `onChange` with the updated `CanonicalColour`; the marker reflects the current canonical state expressed in HSL coordinates; gradient renders the hue strip across x and a saturation fade across y; existing sRGB, LAB, and CMYK picker modes are unaffected

---

## Phase 13 — HSL Cylinder 3D View

- [x] CODE: Add `mode="HSL"` to `GamutView` rendering an HSL cylinder geometry
  - Feature: HSL cylinder 3D view
  - Acceptance: `GamutView` with `mode="HSL"` renders an HSL cylinder with H mapped to angle (0–360°), S mapped to radial distance from centre (0–1), and L mapped to vertical height (0–1); the cylinder surface uses per-vertex colour derived from H/S/L coordinates; the selected-colour marker is correctly positioned on the cylinder surface using `hslFromCanonical`; the cylinder is rotatable and zoomable via the same controls as the existing sRGB/LAB/CMYK views; existing modes are unaffected

---

## Phase 14 — Left SpacePanel Island (RGB ↔ HSL)

- [x] CODE: Create `LeftSpacePanel` island component that combines the left-column toggle, picker, and 3D view
  - Feature: Switchable left-column island
  - Acceptance: `src/components/left-space-panel.tsx` renders an RGB|HSL toggle, `ColourSpacePicker` in the active mode, and `GamutView` in the active mode; toggling RGB ↔ HSL simultaneously switches both the picker and the 3D view without resetting the canonical colour; reads and writes `canonicalStore`; no props required from the page

- [x] TASK: Remove `SrgbView` island and `ColourControls` island picker section; update `index.astro` to mount `LeftSpacePanel` in place of `SrgbView`
  - Acceptance: `index.astro` mounts `<LeftSpacePanel client:load />` where `<SrgbView client:load />` previously appeared; the sRGB 3D view still renders at page load; picker functionality is no longer duplicated in `ColourControls`

---

## Phase 15 — Right SpacePanel Island (CIELab ↔ CMYK)

- [x] CODE: Refactor `ComparisonView` into `RightSpacePanel` that mirrors the left-column structure with a CIELab|CMYK toggle, picker, and 3D view
  - Feature: Switchable right-column island
  - Acceptance: `src/components/right-space-panel.tsx` (or renamed `comparison-view.tsx`) renders a CIELab|CMYK toggle, `ColourSpacePicker` in the active mode, and `GamutView` in the active mode; toggling CIELab ↔ CMYK switches both the picker and the 3D view simultaneously; canonical colour is preserved across toggle; reads `canonicalStore`; the CIELab view renders only the sRGB hull in L\*a\*b\* space with axis cues — CMYK geometry does not appear in the CIELab view; the CMYK view renders only CMYK K-slices — these two views never render each other's geometry

---

## Phase 16 — Readout, InfoPanel, and Layout Wiring

- [x] CODE: Update `ColourReadout` to display values for all four spaces: sRGB, HSL, CIE L\*a\*b\*, and CMYK
  - Feature: Four-space readout
  - Acceptance: Readout shows a row each for (R,G,B), (H°,S%,L%), (L\*,a\*,b\*), and (C,M,Y,K); HSL row uses `hslFromCanonical`; clipped indicator logic applies to the sRGB and CMYK rows as before; HSL row is never clipped (it shares the sRGB gamut)

- [x] TASK: Update `index.astro` layout to place `LeftSpacePanel` and `RightSpacePanel` side by side with `ColourReadout` below (or inline) and `InfoPanel` accessible via a persistent toggle button
  - Acceptance: Page mounts `<LeftSpacePanel client:load />`, `<RightSpacePanel client:load />`, `ColourReadout` (reading canonicalStore), and `InfoPanel` toggle; `ColourControls` picker section is fully removed; layout remains usable at 1280px+ viewport

---

## Phase 17 — UX Consistency: Toggles, Layout, and Controls

- [x] CODE: Adopt `role="tablist"` / `role="tab"` / `aria-selected` for the column toggles and unify their CSS classes with the picker-mode buttons
  - Feature: Accessible column toggles with consistent styling
  - Acceptance: Both `LeftSpacePanel` and `RightSpacePanel` column toggles use `role="tablist"` on the container, `role="tab"` on each button, and `aria-selected` instead of `aria-pressed`; toggle buttons share the same CSS class names as the picker-mode buttons (`picker-mode__button` / `picker-mode__button--active`); visual appearance of column toggles matches existing picker-mode buttons; existing toggle behaviour tests continue to pass

- [x] CODE: Remove the internal picker-mode button row from `ColourSpacePicker` and accept `mode` as a required external prop
  - Feature: Externally controlled picker mode
  - Acceptance: `ColourSpacePicker` no longer renders the four-button tab row; `mode` is a required prop; `defaultMode` prop is removed; the picker renders the correct sub-picker for the given mode; `LeftSpacePanel` and `RightSpacePanel` pass the mode derived from their own toggle state; existing per-mode rendering tests continue to pass

- [x] CODE: Move `ColourReadout` to appear between the description paragraph and the column panels, and place the colour-theory button inline with the description
  - Feature: Readout and InfoPanel trigger placement
  - Acceptance: The colour-coordinates readout is rendered between the explainer description and the two column panels (i.e. inside `ColourControls` or `index.astro`, below the description and above `LeftSpacePanel` / `RightSpacePanel`); the "Colour theory" button appears inline or immediately adjacent to the description paragraph rather than in a separate block; `ColourControls` is updated accordingly; layout remains usable at 1280px+ viewport

- [x] CODE: Align the sRGB 2D picker plane with the B=0 face of the 3D cube and eliminate the reflection
  - Feature: 2D/3D sRGB picker alignment
  - Acceptance: When B=0, every colour at picker coordinate (x, y) appears at the visually identical screen position on the B=0 face of the 3D cube in the default camera view — i.e. the top-left corner of the picker matches the top-left corner of the B=0 face, and the bottom-right corner matches the bottom-right corner, with no horizontal or vertical reflection; the axis labels on the picker (R and G) correctly identify the channel that varies along each screen dimension; the selected-colour marker in the 3D cube and the marker in the 2D picker align when both represent the same colour at B=0

---

## Phase 18 — Left-Column Coordinate Guides and Picker-Slice Embedding

- [x] CODE: Add native axis overlays to the RGB cube and HSL cylinder views
  - Feature: RGB/HSL axis guide overlays
  - Acceptance: `GamutView` renders persistent, non-obscuring axis cues in RGB mode (R/G/B) and HSL mode (H/S/L); RGB axis overlays appear only in RGB mode and HSL axis overlays appear only in HSL mode; axis cues remain visible during rotate/zoom; existing LAB and CMYK axis/geometry behavior is unaffected

- [x] CODE: Add a shared left-column toggle for embedding picker-plane slices into the active 3D view
  - Feature: Picker-slice embedding toggle
  - Acceptance: Left column exposes a toggleable control (default OFF) that, when ON, renders an opaque slice matching the active picker plane: RGB mode shows a B-constant RG plane slice and HSL mode shows an L-constant HS disk slice; embedded slices are absent when the toggle is OFF and present only in the active left-column mode when the toggle is ON; switching RGB↔HSL preserves toggle state and selected colour

- [x] CODE: Keep embedded slice geometry synchronized with canonical state and picker controls
  - Feature: Live slice synchronization
  - Acceptance: In RGB mode, changing B updates the embedded RG slice depth immediately; in HSL mode, changing L updates the embedded HS disk height immediately; RGB uses B-slice plane semantics and HSL uses L-slice disk semantics; the selected-colour marker remains visible and consistent with the current colour while a slice is rendered

---

## Phase 19 — Validation and Release Readiness

- [ ] TASK: Add integration tests for the HSL picker → canonical → HSL cylinder projection round-trip
  - Acceptance: Test selects an HSL colour via `canonicalFromHsl`, projects it with `hslFromCanonical`, and asserts the result matches within epsilon; test covers at least one hue, one achromatic, and one out-of-sRGB case (confirm HSL is always in-sRGB-gamut)

- [ ] TASK: Run quality gates (`pnpm test --run`, `pnpm lint`, `pnpm check`) and resolve only new-feature-related failures
  - Acceptance: All three commands pass with no regressions; new HSL engine exports have ≥90% branch coverage in colour-engine tests

- [ ] TASK: Perform manual accessibility review of left-column toggle, HSL picker keyboard operability, and readout HSL row
  - Acceptance: Both column toggles are keyboard-focusable and operable (Enter/Space); HSL picker 2D plane and L slider are keyboard-navigable; HSL readout row has accessible label
