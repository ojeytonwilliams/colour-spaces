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

- [ ] CODE: Replace the current SRGB native swatch input with the required rectangular 2D graph + single slider interaction model
  - Feature: sRGB rectangular picker
  - Acceptance: sRGB picker presents a 2D plane plus one slider; selecting via plane/slider updates the canonical colour state and all dependent views

- [ ] CODE: Rewire LAB and CMYK picker outputs to update canonical state without forcing immediate sRGB clamping
  - Feature: Non-lossy picker integration
  - Acceptance: LAB and CMYK picks can represent colours outside sRGB while still providing mapped values and view markers across all spaces

- [ ] CODE: Update numerical readout to show source-space-accurate values plus mapped sRGB output status
  - Feature: Cross-space readout with mapping status
  - Acceptance: Readout always shows (R,G,B), (C,M,Y,K), (L*,a*,b\*); when clipped, sRGB row includes a clear non-colour-only cue (text/icon)

---

## Phase 4 — 3D View Semantics Alignment (F1)

- [ ] CODE: Update LAB panel framing to present it as the human-visible reference boundary in CIE L*a*b\* coordinates
  - Feature: Human-visible reference view framing
  - Acceptance: View title/description and legend language consistently describe LAB as the embedding/reference space rather than a peer device gamut

- [ ] CODE: Ensure selected-point rendering uses canonical state projections per view instead of deriving from sRGB hex only
  - Feature: Cross-space marker projection
  - Acceptance: Marker in each view corresponds to the same conceptual colour selection, including selections initiated outside sRGB gamut

---

## Phase 5 — Out-of-Gamut Rendering Completion (F3, NF1)

- [ ] CODE: Implement explicit CMYK-surface segmentation into in-sRGB and out-of-sRGB regions
  - Feature: CMYK out-of-sRGB region mesh
  - Acceptance: CMYK view renders distinct in/out regions relative to sRGB with reproducible geometry classification and tests

- [ ] CODE: Add a non-colour-only visual cue for out-of-sRGB regions in both the LAB reference boundary and CMYK view
  - Feature: Accessibility-safe out-of-gamut styling
  - Acceptance: Out-of-gamut regions remain distinguishable in grayscale simulation via pattern/edge treatment or shape cue, not colour alone

- [ ] CODE: Keep per-space out-of-gamut indicator synchronized with canonical selection state
  - Feature: Per-space indicator correctness
  - Acceptance: Indicator truth table matches `isOutOfGamut` results for SRGB, CMYK, and LAB-visible reference cases across test vectors

---

## Phase 6 — Education Copy and UX Coherence (F4)

- [ ] TASK: Update in-app labels/help text to emphasize “spaces are coordinate systems; gamuts are representable subsets”
  - Acceptance: Gamut card headers, panel copy, and legends use consistent terminology aligned with updated PRD wording

- [ ] TASK: Add a concise inline explainer near views describing why one selected colour can map differently across spaces
  - Acceptance: Explainer is visible without opening the side panel and references gamut limits in one to two sentences

---

## Phase 7 — Validation and Release Readiness

- [ ] TASK: Add focused integration tests for the new picker model and clipped/out-of-gamut workflows
  - Acceptance: Tests cover at least one in-sRGB and one out-of-sRGB selection path from each picker mode

- [ ] TASK: Run quality gates (`pnpm test --run`, `pnpm lint`, `pnpm check`) and resolve only PRD-alignment-related failures
  - Acceptance: All three commands pass with no regressions introduced by transformation changes

- [ ] TASK: Perform manual accessibility review of keyboard flow and non-colour-only out-of-gamut cues
  - Acceptance: Full interaction loop is keyboard-operable and out-of-gamut states remain understandable without colour perception
