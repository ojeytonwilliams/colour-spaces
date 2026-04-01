# PRD: colour-space-visualizer

## Overview

A browser-based educational tool for developers and students to learn what colour spaces are, how coordinates map between sRGB, CMYK, and CIE L*a*b\*, and how device gamuts can exclude colours within the human-visible range.

---

## User Stories

| As a…     | I want to…                                                                                | So that…                                                         |
| --------- | ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| student   | see sRGB and CMYK gamuts compared against a human-visible reference in 3D Lab coordinates | I can visually compare gamut coverage and limits                 |
| student   | rotate and zoom each 3D gamut with my mouse                                               | I can explore any angle of the gamut                             |
| developer | pick a colour and see it plotted in all three spaces simultaneously                       | I can understand how a specific colour translates across spaces  |
| developer | choose colours directly in sRGB, CIE L*a*b\*, or CMYK pickers                             | I can explore each model using controls native to that space     |
| student   | see colours outside sRGB visually distinguished from in-gamut colours                     | I can understand what "out of gamut" means in practice           |
| student   | see the CMYK gamut at K=0 and K=50%                                                       | I can understand how the K channel affects the printable gamut   |
| student   | read an explanation of colour theory without leaving the page                             | I can learn while interacting with the visualization             |
| student   | collapse the educational panel                                                            | the visualization is not obscured when I don't need explanations |

---

## Functional Requirements

**F1 — 3D Gamut Visualization**

- Display an interactive 3D gamut for sRGB (unit cube in RGB space)
- Display an interactive 3D human-visible reference boundary rendered in Cartesian CIE L*a*b\* coordinates (axes: L*, a*, b\*)
- In the CIE L*a*b\* view, render the sRGB boundary as an embedded hull (subset boundary) inside the human-visible reference
- Style the embedded sRGB hull for high visibility (wireframe edge plus faint fill) while preserving independent styling of the outer human-visible boundary
- Display CMYK gamut as two K-slices (K=0 and K=50%) projected into L*a*b\* space
- All three visualizations are shown side-by-side on the same page
- Each gamut can be rotated and zoomed independently via mouse/touch

**F2 — Colour Picker & Cross-Space Mapping**

- User can select a colour from any of three picker modes: sRGB, CIE L*a*b\*, and CMYK
- The sRGB picker remains a rectangular 2D graph with one slider (existing interaction model)
- The CIE L*a*b\* picker uses an analogous rectangular graph where x-axis is b* and y-axis is a*, plus a slider controlling L\* (luminosity)
- The CMYK picker uses a rectangular graph where x-axis is Y and y-axis is M, plus two sliders controlling C and K
- The selected colour is highlighted as a point in all three gamut visualizations simultaneously
- Numerical values are displayed for the selected colour in each space: (R,G,B), (C,M,Y,K), and (L*,a*,b\*) regardless of which picker mode produced the selection

**F3 — Out-of-Gamut Highlighting**

- Regions of the human-visible reference and CMYK gamut that fall outside sRGB are rendered with a distinct visual treatment (e.g. desaturated or hatched)
- The sRGB embedded hull remains visually distinguishable from surrounding out-of-sRGB regions in the CIE L*a*b\* view under both colour and grayscale perception
- When a user picks a colour, an indicator shows whether it is out of gamut for each space
- Out-of-gamut indicators use both colour and a secondary visual cue (shape or pattern) so they are not colour-dependent only

**F4 — Educational Side Panel**

- A collapsible panel is accessible from the main view at all times
- Panel contains explanations of: colour spaces, gamuts, additive (sRGB) vs subtractive (CMYK) mixing, CIE L*a*b\* as a perceptual space, and out-of-gamut concepts
- Panel slides in from the side and does not replace or fully obscure the visualization

---

## Locked Colour-Science Assumptions (MVP)

- **Reference RGB space**: sRGB (IEC 61966-2-1), D65 white point
- **Embedding space**: CIE L*a*b\* using D65 illuminant (daylight white point, ~6500K) and the CIE 1931 2° standard observer
- **Coordinate representation**: all 3D embeddings use Cartesian coordinates in their native axes (sRGB: R/G/B, CIE L*a*b\*: L*/a*/b\*), with per-view scaling only for display fitting
- **Gamut boundary definition**: a gamut boundary is the edge/surface of a colour-producing model or device after embedding in CIE L*a*b\*; sRGB and CMYK are treated as sub-spaces within a broader human-visible reference set
- **sRGB-in-LAB representation**: when displayed in the CIE L*a*b\* panel, sRGB is represented as an embedded boundary hull (subset surface), not as a standalone cube in LAB coordinates
- **sRGB transfer handling**: convert sRGB to linear-light RGB before conversion math; convert back to sRGB encoding for UI display
- **Conversion ownership**: all colour conversions and gamut checks are implemented behind one dedicated colour-engine module; `culori` is imported only in that module
- **CMYK model**: device-independent theoretical subtractive model (no ICC profile, no printer calibration, no UCR/GCR)
- **CMYK forward model**: given linear RGB in [0,1], derive CMYK with $K = 1 - \max(R,G,B)$; if $K < 1$, then $C = \frac{1-R-K}{1-K}$, $M = \frac{1-G-K}{1-K}$, $Y = \frac{1-B-K}{1-K}$; if $K = 1$, then $C=M=Y=0$
- **CMYK inverse model**: $R = (1-C)(1-K)$, $G = (1-M)(1-K)$, $B = (1-Y)(1-K)$ in linear-light RGB
- **Human-visible boundary rendering in L*a*b\***: render an approximation of the human-visible boundary in CIE L*a*b\* as a sampled surface mesh for visualization and comparison
- **Out-of-gamut rule**: a colour is out of gamut for a target space when no valid coordinate in that target space maps back (under the above transforms) to the same embedded CIE L*a*b\* point within an implementation-defined epsilon tolerance
- **Drift prevention rule**: tests must target the colour-engine module's exported API (not internal helper details) using fixed reference vectors for sRGB↔L*a*b\*, sRGB↔CMYK, and out-of-gamut classification

---

## Non-Functional Requirements

**NF1 — Accessibility**

- Meets WCAG 2.1 AA
- All interactive controls are keyboard navigable
- 3D views expose keyboard-operable camera controls with visible focus and documented key bindings (for rotate, zoom, and reset view)
- The educational panel toggle remains discoverable and operable from the main view at all times, including narrow viewports
- Colour distinctions (e.g. in/out-of-gamut) are never communicated by colour alone

**NF2 — Browser Support**

- Latest two versions of Chrome, Firefox, Safari, and Edge
- No IE or legacy browser support

**NF3 — Stack Compliance**

- Implemented in TypeScript throughout
- Built with Astro, Three.js, and culori; managed with pnpm
- `culori` usage is centralized in one colour-engine module with test-covered exports

---

## Out of Scope

- ICC/colour profile loading
- K channel ambiguity (UCR/GCR)
- Saving or sharing colour selections
- Colour spaces other than sRGB, CMYK, and CIE L*a*b\*
- Legacy browser support
- Server-side rendering of gamut data
- Offline support (deferred)

---

## Deferred Goals

- **Offline support**: `@vite-pwa/astro` (supports Astro 6 unofficially; `peerDependencyRules` override required in `package.json`)
- **Interactive K slider**: replace fixed K=0 / K=50% CMYK slices with a draggable slider
