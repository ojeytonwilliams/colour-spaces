# Summary: colour-space-visualizer

## Problem Statement

Developers and students lack an interactive, educational tool to understand how RGB, CMYK, and CIE L*a*b\* colour spaces relate to each other — what a gamut is, how colours map between spaces, and which colours fall outside what a screen can display.

## Target Users

Developers and students learning colour theory.

## Goals

- Render side-by-side interactive 3D visualizations for sRGB and CMYK gamuts plus a human-visible reference boundary in CIE L*a*b\* coordinates
- Let users pick a colour and see how it maps across all three spaces
- Highlight out-of-gamut colours (colours in the human-visible reference and CMYK regions that sRGB cannot display)
- Provide a collapsible, unobtrusive educational panel explaining colour theory inline
- Work fully in-browser with no server dependency

## Non-Goals (MVP)

- No ICC/colour profile loading
- No K channel ambiguity explanation
- No saving or sharing colour selections
- No colour spaces beyond sRGB, CMYK, and CIE L*a*b\*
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

- User can rotate all three gamuts and identify where a picked colour falls in each
- Out-of-gamut colours are visually distinct from in-gamut colours
- Educational panel is accessible, collapsible, and non-intrusive
- App runs entirely in the browser with no server required

## Locked Assumptions (MVP)

- sRGB is the reference RGB space (not Display P3 or AdobeRGB)
- Embedding/visual comparison space is CIE L*a*b\* using D65 illuminant (daylight white point, ~6500K) and the CIE 1931 2° standard observer
- A gamut boundary is the edge/surface of a colour-producing model or device after embedding in CIE L*a*b\*; sRGB and CMYK are compared against a broader human-visible reference set
- CMYK is represented as a theoretical/idealised model, not tied to a specific printer or ICC profile
- sRGB conversion math is done in linear-light RGB, then re-encoded for display
