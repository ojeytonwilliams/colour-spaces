# PRD: colour-space-visualizer

## Overview

A browser-based educational tool for developers and students to learn what colour spaces are, how coordinates map between sRGB/HSL, CMYK, and CIE L*a*b\*, and how device gamuts compare. The layout presents two independent columns. The **left column** toggles between RGB (sRGB unit-cube 3D view + RG/B-slider picker) and HSL (HSL cylinder 3D view + H×S/L-slider picker). The **right column** toggles between CIE L\*a\*b\* (rectangular a\*/b\*/L\* 3D view + b\*/a\*/L picker) and CMYK (CMYK 3D view + Y/M/C/K picker). Each column's toggle controls both the picker and the 3D view simultaneously. Human-visible boundary representation is deferred until freely available real boundary data is identified and validated.

---

## User Stories

| As a…     | I want to…                                                                               | So that…                                                                            |
| --------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| student   | toggle the left column between RGB and HSL                                               | I can compare how the same colour looks in both coordinate systems                  |
| student   | toggle the right column between CIE L\*a\*b\* and CMYK                                   | I can focus on one comparison context at a time                                     |
| student   | see the 3D view change shape when I toggle the left column (cube ↔ cylinder)             | I can immediately understand how the coordinate system maps to a geometric shape    |
| student   | rotate and zoom each 3D view with my mouse                                               | I can explore any angle of the gamut                                                |
| developer | pick a colour in any picker and see it reflected in both 3D views and all readout values | I can understand how one specific colour maps across all four spaces simultaneously |
| developer | choose colours using RGB, HSL, CIE L\*a\*b\*, or CMYK pickers                            | I can explore each model using controls native to that space                        |
| student   | see colours outside sRGB visually distinguished from in-gamut colours                    | I can understand what "out of gamut" means in practice                              |
| student   | see the CMYK gamut at K=0 and K=50%                                                      | I can understand how the K channel affects the printable gamut                      |
| student   | read an explanation of colour theory without leaving the page                            | I can learn while interacting with the visualization                                |
| student   | collapse the educational panel                                                           | the visualization is not obscured when I don't need explanations                    |
| student   | see axis guides on the RGB cube and HSL cylinder                                         | I can understand how picker dimensions map to 3D coordinates                        |
| student   | toggle a slice overlay that embeds the active picker plane into each 3D left-column view | I can directly connect the 2D picker position to the 3D shape                       |

---

## Functional Requirements

**F1 — 3D Gamut Visualization**

- Display exactly two interactive 3D views at a time, one per column
- **Left column** view toggle (RGB | HSL):
  - RGB: sRGB unit cube in R/G/B coordinates (unchanged from current)
  - HSL: HSL cylinder with H=angle (0–360°), S=radius (0–1), L=height (0–1)
- RGB and HSL 3D views include persistent axis cues for their native coordinates:
  - RGB axis cues label and orient R, G, and B directions on the cube
  - HSL axis cues label and orient hue (angular), saturation (radial), and lightness (vertical) directions on the cylinder
- **Right column** view toggle (CIELab | CMYK):
  - CIE L\*a\*b\*: sRGB gamut in Cartesian L\*/a\*/b\* coordinates with axis cues and embedded sRGB hull; CMYK geometry does not appear in this view
  - CMYK: K=0 and K=50% slices projected into L\*a\*b\* space; the CIELab view is not shown simultaneously; sRGB hull may appear as a reference overlay within this CMYK view
- Each column has its own independent toggle control
- Both visible 3D views can be rotated and zoomed independently via mouse/touch

**F2 — Colour Picker & Cross-Space Mapping**

- User can select a colour from any of four picker modes: sRGB, HSL, CIE L\*a\*b\*, and CMYK
- Each column's toggle determines which picker is displayed: left toggle → RGB or HSL picker; right toggle → CIELab or CMYK picker
- The sRGB picker is a rectangular 2D graph (RG plane) with a B slider (existing interaction model)
- The HSL picker is a rectangular 2D graph where x-axis is H (hue, 0–360°) and y-axis is S (saturation), plus a slider controlling L (lightness)
- The CIE L\*a\*b\* picker uses a rectangular graph where x-axis is b\* and y-axis is a\*, plus a slider controlling L\* (luminosity)
- The CMYK picker uses a rectangular graph where x-axis is Y and y-axis is M, plus two sliders controlling C and K
- The selected colour is highlighted as a point in both currently visible 3D views
- Numerical values are displayed for the selected colour in all four spaces: (R,G,B), (H,S,L), (C,M,Y,K), and (L\*,a\*,b\*) regardless of which picker mode produced the selection
- Left-column 3D views support a shared toggleable picker-slice embedding overlay:
  - In RGB mode, render an opaque plane slice at the active B value (matching the RG picker plane)
  - In HSL mode, render an opaque disk slice at the active L value (matching the HS picker plane)
  - The slice overlay defaults off, can be toggled on/off without changing the selected colour, and updates continuously as B or L changes
  - Slice overlay rendering must not remove or hide the selected-colour marker

**F5 — Shared State Across Islands**

- UI composition uses Astro islands for the two column panels, but selected-colour state must remain synchronized across all interactive islands via the canonical CIELab store
- Changing colour from any picker (in either column) updates both visible 3D views and the numerical readout in the same interaction cycle
- Switching a column's toggle must preserve the current selected colour and apply it immediately to the newly shown picker and 3D view

**F3 — Out-of-Gamut Highlighting**

- Regions of the CMYK gamut that fall outside sRGB are rendered with a distinct visual treatment (e.g. desaturated or hatched)
- When a user picks a colour, an indicator shows whether it is out of gamut for each space
- Out-of-gamut indicators use both colour and a secondary visual cue (shape or pattern) so they are not colour-dependent only

**F4 — Educational Side Panel**

- A collapsible panel is accessible from the main view at all times
- Panel contains explanations of: colour spaces, gamuts, additive (sRGB) vs subtractive (CMYK) mixing, CIE L*a*b\* as a perceptual space, and out-of-gamut concepts
- Panel slides in from the side and does not replace or fully obscure the visualization

---

## Locked Colour-Science Assumptions (MVP)

- **Reference RGB space**: sRGB (IEC 61966-2-1), D65 white point
- **HSL model**: cylindrical re-parameterisation of sRGB; H in [0, 360°), S in [0, 1], L in [0, 1]; no new gamut or colour space — HSL and sRGB describe exactly the same set of colours
- **Embedding space**: CIE L*a*b\* using D65 illuminant (daylight white point, ~6500K) and the CIE 1931 2° standard observer
- **Coordinate representation**: sRGB view uses R/G/B axes (unit cube); HSL view uses H/S/L in cylindrical layout; CIE L*a*b\* view uses Cartesian L*/a*/b\* axes; CMYK view uses L*a*b\* projection; per-view scaling for display fitting only
- **Gamut boundary definition**: a gamut boundary is the edge/surface of a colour-producing model or device after embedding in CIE L*a*b*. sRGB and CMYK are treated as sub-spaces within CIE L*a*b*. HSL shares the sRGB gamut boundary.
- **sRGB transfer handling**: convert sRGB to linear-light RGB before conversion math; convert back to sRGB encoding for UI display
- **Conversion ownership**: all colour conversions and gamut checks are implemented behind one dedicated colour-engine module; `culori` is imported only in that module
- **CMYK model**: device-independent theoretical subtractive model (no ICC profile, no printer calibration, no UCR/GCR)
- **CMYK forward model**: given linear RGB in [0,1], derive CMYK with $K = 1 - \max(R,G,B)$; if $K < 1$, then $C = \frac{1-R-K}{1-K}$, $M = \frac{1-G-K}{1-K}$, $Y = \frac{1-B-K}{1-K}$; if $K = 1$, then $C=M=Y=0$
- **CMYK inverse model**: $R = (1-C)(1-K)$, $G = (1-M)(1-K)$, $B = (1-Y)(1-K)$ in linear-light RGB
- **Canonical internal state**: the selected colour is always stored as a CIELab point; all four pickers are input views that convert to/from CIELab
- **Human-visible boundary rendering in L*a*b\***: deferred for MVP; do not render an approximate human-visible boundary. Revisit only after acquiring and validating freely available real boundary data suitable for redistribution and educational use.
- **Out-of-gamut rule**: a colour is out of gamut for a target space when no valid coordinate in that target space maps back (under the above transforms) to the same embedded CIE L*a*b\* point within an implementation-defined epsilon tolerance
- **Drift prevention rule**: tests must target the colour-engine module's exported API (not internal helper details) using fixed reference vectors for sRGB↔L*a*b\*, sRGB↔CMYK, HSL↔sRGB, and out-of-gamut classification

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
- If Astro islands are used to separate controls and view panels, cross-island state synchronization must be deterministic and testable

---

## Out of Scope

- ICC/colour profile loading
- K channel ambiguity (UCR/GCR)
- Saving or sharing colour selections
- Colour spaces beyond sRGB, HSL, CMYK, and CIE L*a*b\* (HSL is a cylindrical re-parameterisation of sRGB, not a new space)
- Representation of a human-visible boundary without validated freely available real data
- Legacy browser support
- Server-side rendering of gamut data
- Offline support (deferred)

---

## Deferred Goals

- **Offline support**: `@vite-pwa/astro` (supports Astro 6 unofficially; `peerDependencyRules` override required in `package.json`)
- **Interactive K slider**: replace fixed K=0 / K=50% CMYK slices with a draggable slider
- **Human-visible boundary in LAB**: after sourcing freely available real boundary data (with clear license/redistribution terms), add a validated human-visible boundary dataset and render path; remove any placeholder/approximation behavior
