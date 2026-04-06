## [1.22.1] - 2026-04-06

### Fix — Embedded sRGB slice orientation and camera-facing visibility

- Reworked `createSrgbSliceMesh` in `gamut-views.tsx` to use explicit `BufferGeometry` front/back faces with `BackSide` rendering, preserving the cube wall colour mapping while keeping the interior projection visually consistent
- Added `shouldShowSrgbSlice(blue, cameraZ)` in `gamut-views.tsx`; the embedded sRGB slice now hides when it is flush with the wall facing the camera (+Z hides at B=0, -Z hides at B=1), preventing wall-z-fighting artifacts while orbiting
- Updated slice lifecycle in `GamutView` (`updateSlice`) to include camera depth in state, clamp slice values, and re-evaluate visibility during animation frames so slice rendering stays correct as camera position changes
- Added `getEmbeddedSrgbSliceZ()` to `gamut-view-utils.ts` and switched SRGB marker depth to use it, keeping marker/slice alignment while offsetting boundary slices slightly inside cube surfaces
- Added targeted tests in `gamut-views.test.tsx` and `gamut-view-utils.test.ts` for sRGB slice colour mapping, `BackSide` material usage, wall-touch visibility rules, and embedded-z boundary/interior behavior
- Updated the left-panel Embed slice control to include `aria-pressed` and active button styling parity in `left-space-panel.tsx`

## [1.22.0] - 2026-04-06

### Feature — Left-column axis overlays and picker-slice embedding

- Added `SceneAxisDefinition` interface and `getRgbAxisDefinitions` / `getHslAxisDefinitions` utility functions to `gamut-view-utils.ts`; RGB axes run from the black corner to each primary colour corner; HSL axes show the L (vertical) and S (radial) directions
- Updated `createSrgbMeshGroup` and `createHslCylinderGroup` in `gamut-views.tsx` to include persistent axis-line overlays via a shared `createSceneAxisGroup` helper; overlays appear only in the mode that owns them
- Added `showSlice?` / `sliceValue?` props to `GamutView`; when slice is enabled, RGB mode renders a B-constant RG plane (`PlaneGeometry` with per-vertex colour) and HSL mode renders an L-constant HS disk (fan mesh in the XZ plane); slice geometry is managed via an `updateSlice` closure stored in `RuntimeState`, initialised from refs on scene setup and updated via a dedicated `useEffect`
- Added "Embed slice" toggle to `LeftSpacePanel`; toggle state is preserved across RGB↔HSL switches; slice value tracks `canonical.srgb.b` in RGB mode and `hslFromCanonical(canonical).l` in HSL mode

## [1.21.1] - 2026-04-06

### Fix — Gamut view shell rendering behavior

- Updated `createSrgbMeshGroup` in `gamut-views.tsx` to use `BoxGeometry` with per-vertex colours and `MeshBasicMaterial` on `BackSide`, keeping the outer shell from blocking the view while preserving interior face readability
- Updated `createHslCylinderGroup` in `gamut-views.tsx` to use `MeshBasicMaterial` with explicit face culling (`FrontSide`) so cylinder visibility behavior can be controlled via side selection instead of opacity blending
- Removed legacy manual cube vertex/index arrays and the old translucent Phong-based shell path in `gamut-views.tsx` in favor of geometry/material setup consistent with the current sRGB cube rendering approach

## [1.21.0] - 2026-04-08

### Fix — sRGB 2D picker / 3D cube axis alignment

- Corrected `generateSrgbPlaneRgba` so that R increases left-to-right (columns) and G increases bottom-to-top (rows), matching the 3D cube's R=world-X, G=world-Y orientation
- Updated `SrgbPicker` marker placement and pointer handler to use `r` on the x-axis and `g` on the y-axis; axis labels corrected to show R (horizontal) and G (vertical)
- When B=0, the top-left corner of the 2D picker now maps 1-to-1 to the top-left of the B=0 cube face with no horizontal or vertical reflection

## [1.20.0] - 2026-04-06

### Feature — UX consistency: accessible toggles, externally controlled picker mode, readout placement

- Updated `LeftSpacePanel` and `RightSpacePanel` column toggles to use `role="tablist"` on the container, `role="tab"` on each button, and `aria-selected` instead of `aria-pressed`; toggle buttons now share `picker-mode__button` / `picker-mode__button--active` CSS classes with the existing picker-mode style
- Removed the internal picker-mode button row from `ColourSpacePicker`; `mode` is now a required external prop; `defaultMode` prop removed; panels pass their toggle-derived mode directly without needing to remount the picker via `key`
- Moved `ColourReadout` above the gamut-layout columns and placed the "Colour theory" button inline with the explainer description paragraph; `ColourControls` updated accordingly; `index.astro` mount order updated

## [1.19.0] - 2026-04-06

### Feature — Four-space readout and layout wiring

- Updated `ColourReadout` to display four rows: sRGB, HSL (H°, S%, L% via `hslFromCanonical`), L*a*b\*, and CMYK; HSL row carries no clipped flag (HSL shares the sRGB gamut); CMYK row now shows a clipped flag when the selection is outside sRGB
- Updated `index.astro`: gamut layout (LeftSpacePanel + RightSpacePanel side by side) is now above `ColourControls` (readout + info-panel toggle), placing the readout below the 3D views; page description updated to mention all four spaces

## [1.18.0] - 2026-04-06

### Feature — RightSpacePanel island (CIELab ↔ CMYK right column)

- Created `src/components/right-space-panel.tsx`; mirrors `LeftSpacePanel` with a CIELab|CMYK toggle; toggleing simultaneously switches the `ColourSpacePicker` (via `defaultMode` + `key` remount) and the `GamutView`; the CIELab view renders only the sRGB hull and axis cues, the CMYK view renders only K-slices — geometries never mix
- Updated `index.astro` to mount `<RightSpacePanel client:load />` in place of `<ComparisonView client:load />`; `ComparisonView` import removed

## [1.17.0] - 2026-04-06

### Feature — LeftSpacePanel island (RGB ↔ HSL left column)

- Added `defaultMode?: PickerMode` prop to `ColourSpacePicker`; used to set the initial picker mode so external toggles can control it on remount
- Created `src/components/left-space-panel.tsx`; renders an RGB|HSL toggle, a `ColourSpacePicker` in the active mode (remounted via `key` on toggle), and a `GamutView` in the active mode; reads and writes `canonicalStore`
- Removed `ColourSpacePicker` from `ColourControls`; the island now shows only `ColourReadout`, the info-panel toggle, and the explainer paragraph
- Updated `index.astro` to mount `<LeftSpacePanel client:load />` in place of `<SrgbView client:load />`; `SrgbView` import removed

## [1.16.0] - 2026-04-06

### Feature — HSL cylinder 3D view

- Extended `GamutViewMode` to include `"HSL"`
- Added `toHslScenePosition` to `gamut-view-utils.ts`; maps H → angle, S → radial distance (0–0.5), L → vertical height centred on 0; exported and unit-tested
- Updated `getMarkerPosition` to handle `"HSL"` mode via `hslFromCanonical` + `toHslScenePosition`
- Updated `getGamutSpace` to map `"HSL"` → `"SRGB"` (HSL shares the sRGB gamut)
- Added `createHslCylinderGroup` to `gamut-views.tsx`; renders a per-vertex-coloured cylinder surface (S=1, 36×16 grid) with `DoubleSide` transparency; existing modes are unaffected

## [1.15.0] - 2026-04-06

### Feature — HSL colour engine and picker

- Added `HslColor` interface and `srgbToHsl` / `hslToSrgb` conversion functions to `colour-engine.ts`; the pair round-trips all sRGB-gamut colours within floating-point tolerance
- Added `hslFromCanonical` and `canonicalFromHsl` following the existing `srgbFromCanonical` / `canonicalFromSrgb` pattern; `canonicalFromHsl` sets `source: "HSL"` and `srgbClipped: false` (HSL shares the sRGB gamut)
- Extended `CanonicalColour.source` union to include `"HSL"`
- Added `generateHslPlaneRgba` to `colour-picker-utils.ts`; maps x → hue (0–360°) and y → saturation (0–1) at a fixed lightness
- Added `HslPicker` sub-component to `colour-space-picker.tsx`; renders an H×S 2D plane plus an L slider; pointer capture and drag-outside-bounds behaviour matches the other pickers
- Added `"HSL"` to `PICKER_MODES` in `ColourSpacePicker`; existing SRGB, LAB, and CMYK modes are unaffected

## [1.14.3] - 2026-04-04

### Refactor — Simplify colour draft hook and callbacks

- Removed skip-current-mode guards in `useColourDraft`'s `useEffect`: the canonical round-trip is lossless (each `canonicalFrom*` function stores the source values verbatim), so resetting all drafts on every value change has no visible effect
- Removed draft setters from `useColourDraft`'s return value; picker `onChange` callbacks now call `onChange(canonical)` directly without redundant optimistic draft updates
- Collapsed block-form arrow function callbacks to one-liners in `ColourSpacePicker` and `ColourControls`

## [1.14.2] - 2026-04-03

### Refactor — Remove dead code and fix duplication

- Removed `PickerContainer` wrapper component: it forwarded all props 1:1 to a `<div>` with no added logic; inlined the `<div>` with `role="application"` directly in each picker
- Reverted `onClick` block form in `ColourSpacePicker` tab buttons back to a one-liner
- Deleted `colour-picker.tsx` (`ColourPicker` component): never imported or rendered by any production module
- Removed hex conversion functions (`hexToSrgb`, `srgbToHex`, `hexToLab`, `labToHex`, `hexToCmyk`, `cmykToHex`) and their helpers (`toHexByte`) and dead constants (`HEX_BASE`, `HEX_COMPONENT_LENGTH`) from `colour-picker-utils.ts`; their tests were removed alongside
- Removed dead `.colour-picker*` CSS rules from `index.astro`
- Exported `mapPointToRange` from `colour-picker-utils.ts` and removed the duplicate private definition in `colour-space-picker.tsx`

## [1.14.1] - 2026-04-03

### Refactor — ColourSpacePicker sub-component extraction

- Extracted `ColourPlaneCanvas` component: consolidates the canvas ref, `useLayoutEffect` draw logic, and `aria-hidden` attribute; accepts a `generateRgba(width, height)` callback so callers own colour generation without touching the DOM
- Replaced three per-picker `drawXPlaneCanvas` functions with `useCallback`-wrapped `generateRgba` closures inside `CmykPicker`, `LabPicker`, and `SrgbPicker`; dependency arrays are now narrower (only the slice of draft state that affects colour generation)
- Extracted `PickerMarker` component: renders the positional marker `<div>` from pre-computed `x`/`y` fractions; removed inline `style` construction from three call sites
- Extracted `PickerAxis` component: renders axis label `<span>` with a `direction` prop (`"x"` | `"y"`) driving the class name
- Extracted `RangeSlider` component: wraps `<label>` + `<input type="range">` with typed props; replaced six inline `<label>/<input>` blocks across the three pickers
- Extracted `handleBlueChange` in `SrgbPicker` from an inline arrow function to a named handler for consistency with the other pickers

## [1.14.0] - 2026-04-01

### Feature — Pointer capture for picker drag

- Replaced `makePointerHandlers` with a `usePointerHandlers` hook that uses a `isDragging` ref and the Pointer Events capture API
- Picker planes now call `setPointerCapture` on pointer down and `releasePointerCapture` on pointer up/cancel, so dragging outside the plane boundary continues to update the selected colour with position clamped to the plane
- Added `onPointerUp` and `onPointerCancel` handlers to all three picker planes (sRGB, LAB, CMYK)
- Added pointer capture tests: `setPointerCapture` called with correct pointerId, onChange fires on move after down even when `buttons === 0`, no onChange on move without prior down, no onChange on move after pointer up
- Added `Element.prototype.setPointerCapture`/`releasePointerCapture` stubs to `vitest.setup.ts` for JSDOM compatibility

## [1.13.1] - 2026-04-01

### Test — ColourSpacePicker component tests

- Added `src/components/colour-space-picker.test.tsx` with 13 tests covering: initial render (three mode tabs, SRGB selected by default, sRGB graph visible on mount), mode switching (LAB/CMYK tabs update aria-selected and show the correct graph, mode switches do not fire onChange), sRGB/LAB/CMYK slider interactions (fireEvent.change asserts the correct channel value is passed to onChange), and pointer-down on the sRGB plane (getBoundingClientRect mocked to give a non-zero rect so coordinates resolve correctly)
- Installed `@testing-library/react`, `@testing-library/user-event`, `@testing-library/jest-dom`, `jsdom`, `vitest-canvas-mock`; upgraded vitest to 4.1.2
- Added `vitest.config.ts` (jsdom environment, globals, setupFiles) and `vitest.setup.ts` (imports jest-dom matchers and vitest-canvas-mock)

## [1.13.0] - 2026-04-01

### Phase 9 — Dual Comparison Island Layout

- Added `nanostores` and `@nanostores/react` dependencies for cross-island shared state
- Added `src/lib/colour-store.ts` exporting a nanostore `atom<CanonicalColour>` named `canonicalStore` initialised from the default hex colour `#e63946`; moved `DEFAULT_COLOUR` constant here from `gamut-views.tsx`; covered by three unit tests (source field, sRGB channel range, constant value)
- Decoupled `GamutView` (and all Three.js scene helpers) from the `GamutViews` composite root in `gamut-views.tsx`; exported `GamutView` and `GamutViewProps` independently; removed `GamutViews`, `VIEW_DEFINITIONS`, and the imports that only served the composite (`ColourSpacePicker`, `ColourReadout`, `InfoPanel`, `canonicalFromSrgb`, `useState`)
- Added `src/components/colour-controls.tsx`: reads and writes `canonicalStore` via `useStore`; renders `ColourSpacePicker`, `ColourReadout`, panel toggle button, gamut explainer paragraph, and `InfoPanel` with local open/close state; no props required from the page
- Added `src/components/srgb-view.tsx`: reads `canonicalStore` via `useStore` and renders a single `GamutView` with `mode="SRGB"`; remains mounted independently of the comparison slot
- Added `src/components/comparison-view.tsx`: holds local `mode: 'LAB' | 'CMYK'` state (default `'LAB'`); reads `canonicalStore` via `useStore`; renders a two-button toggle and a `GamutView` for the active mode with `key={mode}` to remount on switch
- Updated `index.astro` to mount `<ColourControls client:load />`, then a two-column `.gamut-layout` containing `<SrgbView client:load />` and `<ComparisonView client:load />`; added `.comparison-view` and `.comparison-toggle` CSS; updated responsive breakpoint from 1080 px to 720 px; removed `<GamutViews client:load />` import and usage

## [1.12.1] - 2026-04-01

### Refactor — Dead Code Removal and Structural Cleanup

- Deleted `classifyLabGridCells`, `createGridSurfaceIndices`, and `LabGridClassification` from `gamut-view-utils.ts`; removed their exports and all associated tests — these were only used by the removed LAB reference boundary feature
- Deleted `labVisibleGamutPoints` from `colour-engine.ts`; removed its export, its tests, and the three constants (`DEFAULT_LAB_HUE_STEPS`, `DEFAULT_LAB_LIGHTNESS_SLICES`, `RADIAN_CIRCLE`) that were only used by it
- Deleted `LabViewLayerId`, `LAB_VIEW_LAYER_IDS`, and `getLabViewLayerIds()` from `gamut-view-utils.ts`; removed their exports and the two `getLabViewLayerIds()` tests; moved the axis-definitions snapshot test into `describe(getLabAxisDefinitions, ...)`
- Extracted `createSrgbConvexGeometry()` in `gamut-views.tsx` to eliminate the three-line sRGB convex-hull construction duplicated in `createLabGroup()` and `createCmykGroup()`
- Renamed `normalizeToVector3` → `tupleToVector3` in `gamut-views.tsx` to accurately describe the function (converts a coordinate tuple to a `Vector3`; does not normalize to unit length)
- Added named constants `CMYK_IN_SRGB_FILL_OPACITY`, `CMYK_OUT_SRGB_FILL_OPACITY`, `CMYK_OUT_SRGB_EDGE_OPACITY` in `gamut-views.tsx` to replace bare opacity literals in `addSegmentedCmykSlice`
- Added Three.js geometry and material disposal in the `useEffect` cleanup in `gamut-views.tsx`; scene is traversed on each mode-change unmount to call `.dispose()` on all `Mesh`, `LineSegments`, and `Line` objects, preventing GPU memory leaks

## [1.12.0] - 2026-04-01

### Phase 8 — Defer Human-Visible Boundary Approximation

- Removed approximate human-visible LAB boundary mesh from `createLabGroup()` in `gamut-views.tsx`; the LAB view now shows only the sRGB convex hull (blue fill + EdgeGeometry wireframe) and the L\*/a\*/b\* axis frame
- Removed `labVisibleGamutPoints` import and `classifyLabGridCells` import from `gamut-views.tsx`; removed `LIGHTNESS_SLICES`, `HUE_STEPS`, and `LAB_IN_SRGB_MESH_OPACITY` constants that were only used by the removed boundary code; removed `BufferAttribute` Three.js import
- Changed `getGamutSpace("LAB")` to return `"SRGB"` (was `"LAB_VISIBLE"`); the LAB view gamut-status badge now reflects whether the selected colour is within the sRGB hull shown in the view
- Updated LAB card title from `"Human-visible L*a*b* boundary"` to `"sRGB gamut in L*a*b* coordinates"` and description to match; removed reference to outer visible-gamut surface
- Narrowed `LabViewLayerId` union to `"AXIS_FRAME" | "SRGB_HULL"`; removed `"LAB_REFERENCE_BOUNDARY"` entry from `LAB_VIEW_LAYER_IDS` and its associated composition test in `gamut-view-utils.test.ts`
- `labVisibleGamutPoints` and `classifyLabGridCells` remain exported and unit-tested in their source modules; they are deferred from active rendering use pending acquisition of validated real boundary data

## [1.11.0] - 2026-04-01

### Phase 7 — LAB Cartesian Frame + Embedded sRGB Hull Visibility

- Added `LabAxisDefinition` interface and `getLabAxisDefinitions()` to `gamut-view-utils.ts`; returns three axis definitions (L\*, a\*, b\*) with Lab endpoints and distinct colours (green/red/blue); covered by four unit tests (count, each label present) plus a snapshot test
- Added `LabViewLayerId` type and `getLabViewLayerIds()` to `gamut-view-utils.ts`; returns `["LAB_REFERENCE_BOUNDARY", "SRGB_HULL", "AXIS_FRAME"]`; covered by three composition tests asserting all three layer types are declared
- Added `createLabAxisGroup()` to `gamut-views.tsx`; iterates `getLabAxisDefinitions()` and renders a `LineSegments` per axis (L\* green, a\* red, b\* blue) at 80% opacity
- Embedded sRGB hull into `createLabGroup()` — same `srgbGamutPoints` → `ConvexGeometry` pattern used by the CMYK view; hull renders as a blue (#3b82f6) fill at 30% opacity plus bright `EdgesGeometry` wireframe (#93c5fd, 85% opacity) for a non-colour-only cue
- Tuned visual hierarchy: in-sRGB region of the outer LAB mesh reduced from 65% to 12% opacity so it is visually subordinate to the prominent sRGB hull; out-of-sRGB region and its wireframe unchanged
- Updated LAB card description to identify axis directions (L\*, a\*, b\*) and call out the blue hull as the embedded sRGB subset boundary

## [1.10.0] - 2026-04-01

### Phase 6 — Education Copy and UX Coherence

- Updated `VIEW_DEFINITIONS` card descriptions in `gamut-views.tsx`: sRGB card now reads "sRGB is a coordinate system for screens. The unit cube shows the gamut — the subset of visible colours it can represent."; CMYK card now reads "CMYK is a coordinate system for print. K=0 and K=50% slices show the gamut — the printable colour subset."; LAB card description updated to include "coordinate space" in the text
- Updated `panel-content.ts` "colour-space" topic body to introduce CIE L\*a\*b\* and sRGB as "coordinate systems" rather than "models"; updated "gamut" topic body to frame gamuts as "the subset of visible colours a colour space can represent" and to note colours outside the gamut must be "mapped to the nearest representable point"
- Added inline `<p className="gamut-explainer">` between the picker controls and the gamut grid in `GamutViews`; visible at all times without opening the side panel; explains in two sentences that each space is a coordinate system, its gamut is a subset, and out-of-gamut selections are mapped to the nearest representable point
- Added `.gamut-explainer` CSS to `index.astro`: muted slate text, 0.9 rem font, 1.5 line-height

## [1.9.0] - 2026-04-01

### Phase 5 — Out-of-Gamut Rendering Completion

- Added `partitionByGamut(points)` to `gamut-view-utils.ts`; splits a `LabColor[]` into `{ inSrgb, outSrgb }` groups using `isInSrgbGamut`; covered by four unit tests (all-in, all-out, mixed, empty input)
- Replaced `createConvexLabMesh` in `gamut-views.tsx` with `addSegmentedCmykSlice`; each CMYK K-slice (K=0 and K=50%) is now partitioned via `partitionByGamut` — in-sRGB points render as a coloured convex hull; out-of-sRGB points (if any) render as a gray hull plus `EdgesGeometry` wireframe for a non-colour-only shape cue, matching the LAB view treatment
- Added three indicator synchronization tests to `colour-engine.test.ts` verifying that `isOutOfGamut(canonical.lab, space)` matches `canonical.srgbClipped` for out-of-sRGB LAB canonicals and returns false for in-sRGB canonicals
- Note: by construction, the theoretical CMYK model always maps within sRGB ([0,1]^4 → [0,1]^3), so the out-of-sRGB CMYK branch will not render with the current model but the segmentation logic is correct and tested

## [1.8.1] - 2026-04-01

### Phase 4 — 3D View Semantics Alignment

- Updated LAB card in `gamut-views.tsx`: title changed from "CIE L\*a\*b\* gamut" to "Human-visible L\*a\*b\* boundary"; description now reads "Human-visible reference space. sRGB and CMYK are subsets embedded within this boundary." — frames LAB as the embedding space, not a peer device gamut
- Updated LAB panel topic in `panel-content.ts`: heading changed to "CIE L\*a\*b\* — reference coordinate space"; body rewritten to describe CIE L\*a\*b\* as a coordinate system that encompasses all human-perceivable colours and serves as the embedding reference within which sRGB and CMYK are compared as subsets
- Cross-space marker projection (Phase 4 item 2) was completed in Phase 2: `getMarkerPosition` already uses `canonical.lab` directly for LAB and CMYK view markers

## [1.8.0] - 2026-04-01

### Phase 3 — Picker Model Alignment

- Replaced the native `<input type="color">` swatch in `colour-space-picker.tsx` with a rectangular 2D plane (R on y-axis × G on x-axis) plus a blue slider, matching the LAB and CMYK picker interaction model; plane is rendered via the new `generateSrgbPlaneRgba()` utility and redraws whenever the blue channel changes
- Added `generateSrgbPlaneRgba({ blue, height, width })` to `colour-picker-utils.ts`; renders pixel-accurate sRGB colour at every R×G coordinate for a fixed blue value; covered by three unit tests (dimensions, alpha channel, blue-change sensitivity)
- Added `⚠ mapped` clipping indicator to the sRGB row of `ColourReadout` when `canonical.srgbClipped` is true; indicator uses text and colour so it is not colour-dependent only; styled via `.readout-clipped-flag` in `index.astro`

## [1.7.0] - 2026-04-01

### Phase 2 — Canonical Colour State Refactor

- Added `SrgbMappingResult` interface and `labToSrgbMapped()` to `colour-engine.ts`; returns a clamped sRGB value alongside `inGamut`, `clipped`, and `delta` (Lab-space distance from original to clipped point) metadata; tested with in-gamut and out-of-gamut reference vectors
- Added `CanonicalColour` interface and `canonicalFromLab()`, `canonicalFromSrgb()`, `canonicalFromCmyk()` factory functions to `colour-engine.ts`; canonical state carries exact `lab`, mapped `srgb` (clamped), `cmyk`, `source` picker mode, `srgbClipped` flag, and `srgbDelta`
- Replaced `selectedColor: string` hex state in `GamutViews` with `canonical: CanonicalColour`; all child components (`ColourSpacePicker`, `ColourReadout`, `GamutView`) now receive and consume canonical state
- Updated `ColourSpacePicker` props to `value: CanonicalColour` / `onChange: (c: CanonicalColour) => void`; LAB and CMYK pickers emit `canonicalFromLab` / `canonicalFromCmyk`; sRGB picker emits `canonicalFromSrgb`; out-of-sRGB LAB/CMYK selections no longer clamp before downstream use
- Updated `ColourReadout` to read `lab`, `cmyk`, and `srgb` directly from canonical state instead of re-deriving from hex
- Updated `getMarkerPosition()` in `gamut-view-utils.ts` to accept `CanonicalColour`; LAB and CMYK view markers now use `canonical.lab` directly, eliminating the sRGB-clamping round-trip for out-of-gamut selections

## [1.6.2] - 2026-04-01

### Phase 1 — Baseline Gap Lock

- Added `design/gap-matrix.md` mapping PRD F1/F2/F3/NF1 requirements to current components; identifies seven concrete deltas including the sRGB picker interaction-model mismatch, missing canonical colour state, absent conversion-result metadata, CMYK out-of-sRGB region gap, CMYK gamut check mirroring sRGB, LAB framing language, and missing clipping indicator in the readout
- Added regression tests to `src/lib/colour-engine.test.ts` covering the `isOutOfGamut` truth table for all three `GamutSpace` values across in-gamut and out-of-gamut reference vectors, and freezing the current unclamped `labToSrgb` output behavior for out-of-sRGB inputs

## [1.6.1] - 2026-03-31

### Picker Rendering Fixes

- Added `src/components/colour-space-picker.tsx` and integrated it into `src/components/gamut-views.tsx` to support picker mode switching between sRGB, CIE L*a*b\*, and CMYK using shared selected-colour state
- Fixed CIE L*a*b\* picker behavior so `a*`, `b*`, and `L*` can be adjusted independently during editing
- Replaced decorative picker gradients with computed canvas rendering for both CIE L*a*b\* and CMYK planes, where each pixel is generated from the active channel combination
- Ensured both picker planes render immediately on mode switch and first mount using current colour coordinates (no black/placeholder first frame)
- Added `src/lib/colour-picker-utils.ts` and `src/lib/colour-picker-utils.test.ts` covering hex/sRGB/Lab/CMYK conversions and per-pixel plane generation for Lab and CMYK
- Updated `src/pages/index.astro` styles for the multi-space picker UI, marker overlays, and canvas-backed planes

## [1.6.0] - 2026-03-31

### Phase 6 — Educational Side Panel

- Added `src/lib/panel-content.ts` with six educational topics (colour space, gamut, additive mixing, subtractive mixing, CIE L\*a\*b\*, out-of-gamut); each body is 3 sentences; covered by three unit tests (topic count, non-empty headings, sentence count)
- Added `src/components/info-panel.tsx` — fixed-position right-side overlay (`aside`) that slides in/out with a CSS transform transition; respects `prefers-reduced-motion`; focus moves to close button on open and returns to toggle on close; Escape key closes the panel
- Added "Colour theory" toggle button to the controls bar in `GamutViews`; button has `aria-expanded`, `aria-controls="info-panel"`, and a visible focus ring; the button is always accessible on all viewport widths
- Added panel, toggle, and topic CSS in `src/pages/index.astro`; at 1280 px the 380 px panel leaves 70% of the viewport for the visualization (exceeds the 50% requirement)

## [1.5.0] - 2026-03-31

### Phase 5 — Out-of-Gamut Highlighting

- Split the L\*a\*b\* visible-gamut grid mesh into two regions: in-sRGB cells (solid blue, 65% opacity) and out-of-sRGB cells (desaturated grey solid + wireframe edge lines); both colour and pattern distinguish the regions, satisfying NF1
- Added `classifyLabGridCells` to `src/lib/gamut-view-utils.ts` — pure function that partitions a grid's triangle indices by sRGB gamut membership; covered by three new unit tests (all-in, all-out, mixed with hue-wrap case)
- Added an sRGB gamut boundary reference mesh to the CMYK view (grey semi-transparent hull + wireframe edges in L\*a\*b\* space) so users can compare K-slice extents against the sRGB gamut
- Added a per-card in/out-of-gamut status badge to each gamut view; badge uses a coloured background (green/amber) AND a text symbol (✓ / !) to communicate status without relying on colour alone

## [1.4.0] - 2026-03-31

### Phase 4 — Colour Picker & Cross-Space Mapping

- Added `src/components/colour-picker.tsx` — a controlled sRGB picker combining a native colour swatch with a validated hex text input; updates shared app state on every valid change
- Added `src/components/colour-readout.tsx` — a numerical readout showing the selected colour in sRGB (0–255), CIE L\*a\*b\*, and theoretical CMYK; values update on every picker change
- Added `getMarkerPosition` to `src/lib/gamut-view-utils.ts` — maps a selected sRGB colour and view mode to the correct 3D scene coordinate (cube position for SRGB, L\*a\*b\* scene position for LAB/CMYK); covered by five new unit tests
- Moved `GamutViewMode` type to `src/lib/gamut-view-utils.ts` so the view mode is co-located with marker-position logic
- Added a white sphere marker to each gamut view in `src/components/gamut-views.tsx`; the marker updates position reactively whenever the selected colour changes, simultaneously across all three views
- Lifted selected-colour state into `GamutViews`, rendering the picker and readout above the gamut grid
- Added CSS in `src/pages/index.astro` for `.gamut-controls`, `.colour-picker`, and `.colour-readout`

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
