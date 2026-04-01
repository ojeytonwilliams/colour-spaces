# Gap Matrix: PRD vs Current Implementation

Maps updated `prd.md` F1/F2/F3/NF1 requirements to current components and identifies concrete deltas.

---

## F1 — 3D Gamut Visualization

| Requirement                                       | Current Component                            | Delta                                                                                                                                           |
| ------------------------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| sRGB unit cube in RGB space                       | `createSrgbMeshGroup()` in `gamut-views.tsx` | None                                                                                                                                            |
| Human-visible reference boundary in CIE L\*a\*b\* | `createLabGroup()` in `gamut-views.tsx`      | **Language gap**: card describes it as "CIE L\*a\*b\* gamut" — PRD requires framing it as the embedding/reference space, not a peer gamut       |
| CMYK K=0 and K=50% slices in L\*a\*b\*            | `createCmykGroup()` in `gamut-views.tsx`     | **Missing segmentation**: renders as full convex hulls with no in/out-sRGB region split (unlike the LAB view which uses `classifyLabGridCells`) |
| Independent rotation and zoom per view            | `OrbitControls` per `GamutView` instance     | None                                                                                                                                            |

---

## F2 — Colour Picker & Cross-Space Mapping

| Requirement                                                 | Current Component                                            | Delta                                                                                                                                                                                |
| ----------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| sRGB picker — rectangular 2D graph + one slider             | `renderSrgbPicker()` in `colour-space-picker.tsx`            | **Interaction model mismatch**: uses a native `<input type="color">` swatch + hex text field, not a 2D graph + slider                                                                |
| LAB picker — 2D plane (b\* × a\*) + L\* slider              | `renderLabPicker()` in `colour-space-picker.tsx`             | None                                                                                                                                                                                 |
| CMYK picker — 2D plane (Y × M) + C and K sliders            | `renderCmykPicker()` in `colour-space-picker.tsx`            | None                                                                                                                                                                                 |
| Selected colour highlighted in all three views              | `GamutView` → `getMarkerPosition()` in `gamut-view-utils.ts` | **Canonical state gap**: marker is derived from the `selectedColor` hex string only; LAB/CMYK selections outside sRGB are clamped to the nearest in-sRGB hex before marker placement |
| Numerical readout showing (R,G,B), (C,M,Y,K), (L\*,a\*,b\*) | `ColourReadout` in `colour-readout.tsx`                      | **Clipping gap**: all three values are computed from the hex string; out-of-sRGB LAB/CMYK picks show clipped sRGB-derived values with no indicator that the value was mapped         |

---

## F3 — Out-of-Gamut Highlighting

| Requirement                                               | Current Component                                    | Delta                                                                                                                                                                                                                               |
| --------------------------------------------------------- | ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| LAB out-of-sRGB regions rendered with distinct treatment  | `createLabGroup()` via `classifyLabGridCells()`      | None — in/out regions rendered separately                                                                                                                                                                                           |
| CMYK out-of-sRGB regions rendered with distinct treatment | `createCmykGroup()` in `gamut-views.tsx`             | **CMYK region gap**: no segmentation; convex hull rendered as single mesh                                                                                                                                                           |
| Per-space out-of-gamut indicator                          | `GamutView` → `isOutOfGamut()` in `colour-engine.ts` | **Accuracy gap**: indicator is computed from `srgbToLab(selectedColor)` (clamped hex), not the original LAB/CMYK coordinates. Additionally, `isOutOfGamut` for `"CMYK"` is identical to `"SRGB"` — both delegate to `isInSrgbGamut` |
| Non-colour-only gamut cue                                 | Status badge with icon (✓/!) + text + colour class   | None                                                                                                                                                                                                                                |

---

## NF1 — Accessibility

| Requirement                                 | Current Component                                              | Delta |
| ------------------------------------------- | -------------------------------------------------------------- | ----- |
| All interactive controls keyboard-navigable | Arrow/zoom/reset key handler in `GamutView.onKeyDown`          | None  |
| 3D views expose keyboard camera controls    | `getCameraKeyAction()` + `handleCameraKeyAction()`             | None  |
| Educational panel toggle always accessible  | Panel toggle `<button>` with `aria-controls` / `aria-expanded` | None  |
| Colour distinctions not by colour alone     | Status badge uses icon + text                                  | None  |

---

## Summary of concrete deltas

1. **sRGB picker interaction model** (`colour-space-picker.tsx` `renderSrgbPicker`): native swatch instead of 2D graph + slider — Phase 3
2. **Canonical colour state missing** (`gamut-views.tsx`, `colour-space-picker.tsx`): `selectedColor` is a hex string; LAB/CMYK picks outside sRGB are clamped before any downstream use — Phase 2
3. **Conversion-result metadata absent** (`colour-engine.ts`): no `inGamut`, `clipped`, or `delta` fields — Phase 2
4. **CMYK view has no in/out-sRGB segmentation** (`gamut-views.tsx` `createCmykGroup`): full convex hull only — Phase 5
5. **CMYK gamut check is identical to sRGB** (`colour-engine.ts` `isOutOfGamut`): `"CMYK"` case delegates to `isInSrgbGamut` — Phase 5
6. **LAB view framing language** (card headers/descriptions): describes as "gamut" not "human-visible reference boundary" — Phase 4 / Phase 6
7. **Readout has no clipping indicator** (`colour-readout.tsx`): no cue when displayed values differ from original LAB/CMYK input — Phase 3
