# Summary: colour-space-visualizer

## Problem Statement

Developers and students lack an interactive, educational tool to understand how RGB, CMYK, and CIE L*a*b\* colour spaces relate to each other — what a gamut is, how colours map between spaces, and how two-space comparisons clarify trade-offs.

## Target Users

Developers and students learning colour theory.

## Goals

- Show exactly two interactive columns, each with a 2D picker and a 3D view
- **Left column** — toggle between RGB (sRGB unit-cube view + RG/B-slider picker) and HSL (HSL cylinder view + H×S/L-slider picker)
- **Right column** — toggle between CIE L\*a\*b\* (rectangular a\*/b\*/L\* view + b\*/a\*/L\* picker) and CMYK (CMYK view + Y/M/C/K picker)
- Each column's toggle controls both the picker and the 3D view simultaneously
- Let users pick a colour and see it synchronized across both columns' pickers, readout, and 3D views
- Highlight out-of-gamut colours in CMYK regions that sRGB cannot display
- Provide a collapsible, unobtrusive educational panel explaining colour theory inline
- Work fully in-browser with no server dependency

## Non-Goals (MVP)

- No ICC/colour profile loading
- No K channel ambiguity explanation
- No saving or sharing colour selections
- No colour spaces beyond sRGB/HSL, CMYK, and CIE L\*a\*b\* (HSL is a cylindrical re-parameterisation of sRGB, not a new space)
- No approximation-based human-visible boundary rendering (deferred pending freely available real data)
- No legacy browser support

## CMYK Approach

- Theoretical (idealised subtractive) model — not tied to a printer profile
- 4D space made navigable via fixed K-slices: K=0 and K=50%, projected into L*a*b\* for comparison
- **Deferred**: interactive K slider replacing fixed slices

## Tech Stack

| Concern         | Choice                       | Notes                                                                                    |
| --------------- | ---------------------------- | ---------------------------------------------------------------------------------------- |
| Language        | TypeScript                   | —                                                                                        |
| Package manager | pnpm                         | —                                                                                        |
| Framework       | Astro                        | —                                                                                        |
| Offline         | @vite-pwa/astro _(deferred)_ | Supports Astro 6 unofficially; `peerDependencyRules` override required in `package.json` |
| 3D rendering    | Three.js (MIT)               | WebGL, interactive rotate/zoom, TS types via `@types/three`                              |
| Colour math     | culori (MIT)                 | Gamut mapping, tree-shakeable, TS types included                                         |

## Success Metrics

- User can toggle the left column between RGB and HSL and see the corresponding picker and 3D view change simultaneously
- User can toggle the right column between CIE L\*a\*b\* and CMYK and see both picker and 3D view change simultaneously
- Picking a colour in any picker updates the other column's picker, the readout (all four spaces), and both 3D views
- User can rotate both visible 3D views and identify where a picked colour falls in each
- Out-of-gamut colours are visually distinct from in-gamut colours
- Educational panel is accessible, collapsible, and non-intrusive
- App runs entirely in the browser with no server required

## Locked Assumptions (MVP)

- sRGB is the reference RGB space (not Display P3 or AdobeRGB)
- HSL is a cylindrical re-parameterisation of sRGB: H (0–360°), S (0–1), L (0–1); no new colour science is required
- Embedding/visual comparison space is CIE L*a*b\* using D65 illuminant (daylight white point, ~6500K) and the CIE 1931 2° standard observer
- Exactly two columns are visible at once; the left column toggles between RGB and HSL; the right column toggles between CIE L\*a\*b\* and CMYK; each column's toggle controls the picker and the 3D view simultaneously
- Canonical/internal colour state remains CIELab; all pickers are input views into that state
- Human-visible boundary rendering is deferred for MVP until freely available real data with clear redistribution terms is acquired and validated
- If Astro islands are used for controls and view panels, selected-colour state is shared and synchronized deterministically across islands
- CMYK is represented as a theoretical/idealised model, not tied to a specific printer or ICC profile
- sRGB conversion math is done in linear-light RGB, then re-encoded for display
