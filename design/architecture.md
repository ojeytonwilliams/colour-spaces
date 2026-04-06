# Architecture Notes: colour-space-visualizer

## Colour-Science Implementation Constants and Formulas

These are locked for the MVP and must not be changed without updating the PRD and tests.

### Reference spaces

- **RGB space**: sRGB (IEC 61966-2-1)
- **HSL**: cylindrical re-parameterisation of sRGB (same gamut, no new colour space); H ∈ [0, 360°), S ∈ [0, 1], L ∈ [0, 1]
- **White point**: D65 (daylight, ~6500 K)
- **Standard observer**: CIE 1931 2° (used for all XYZ ↔ L*a*b\* conversions)
- **Embedding space**: CIE L*a*b\* with D65/2°

### Linear-light conversion flow

All colour math operates in **linear-light** RGB. The sRGB pipeline is:

```
sRGB (encoded) → linear-light RGB → XYZ (D65) → CIE L*a*b*
```

Reverse:

```
CIE L*a*b* → XYZ (D65) → linear-light RGB → sRGB (encoded)
```

HSL is derived directly from sRGB (encoded) values with no intermediate linear conversion:

```
sRGB (encoded) → HSL     (cylindrical re-parameterisation)
HSL → sRGB (encoded)     (inverse)
```

`culori` handles the sRGB ↔ linear-light transfer function, the XYZ ↔ L*a*b\* math, and the sRGB ↔ HSL conversion internally. The colour-engine module relies on `culori` for all of these steps.

### CMYK forward model (linear-light RGB → CMYK)

Given linear-light RGB values in [0, 1]:

```
K = 1 − max(R, G, B)

if K < 1:
  C = (1 − R − K) / (1 − K)
  M = (1 − G − K) / (1 − K)
  Y = (1 − B − K) / (1 − K)

if K = 1:
  C = M = Y = 0
```

### CMYK inverse model (CMYK → linear-light RGB)

```
R = (1 − C) × (1 − K)
G = (1 − M) × (1 − K)
B = (1 − Y) × (1 − K)
```

### Gamut-boundary definition

A gamut boundary is the surface of a colour space after embedding in CIE L*a*b*. sRGB and CMYK are treated as sub-spaces within CIE L*a*b*.

### Out-of-gamut epsilon policy

A colour is considered **out of gamut** for a target space when no valid coordinate in that target space maps back (under the transforms above) to the same embedded CIE L*a*b* point within an epsilon of **1e-4** (in L*a*b* units). This constant is defined once in the colour-engine module.

---

## Colour-Engine Module Boundary

### Module path

```
src/lib/colour-engine.ts
```

### Rule

**No file other than `src/lib/colour-engine.ts` may import `culori` directly.**

All colour math is accessed through the exports of `colour-engine.ts`. This is enforced by convention and should be verified during code review.

### Approved exports

The colour-engine module exposes exactly these functions (names are illustrative; types and signatures are defined in the module itself):

| Export                  | Purpose                                                |
| ----------------------- | ------------------------------------------------------ |
| `srgbToLab`             | Convert sRGB hex/object to CIE L*a*b\*                 |
| `labToSrgb`             | Convert CIE L*a*b\* to sRGB                            |
| `srgbToCmyk`            | Convert sRGB to theoretical CMYK                       |
| `cmykToSrgb`            | Convert CMYK to sRGB via linear-light inverse          |
| `hslToSrgb`             | Convert HSL to sRGB (encoded)                          |
| `srgbToHsl`             | Convert sRGB (encoded) to HSL                          |
| `hslFromCanonical`      | Derive HSL coordinates from a CanonicalColour          |
| `canonicalFromHsl`      | Construct a CanonicalColour from HSL coordinates       |
| `isInSrgbGamut`         | Check if a CIE L*a*b\* colour is in sRGB gamut         |
| `isOutOfGamut`          | Check if a CIE L*a*b\* colour is out of a target gamut |
| `srgbGamutPoints`       | Sample the sRGB boundary in L*a*b\* space              |
| `labVisibleGamutPoints` | Sample the visible CIE L*a*b\* gamut boundary          |
| `cmykKSlicePoints`      | Sample CMYK gamut at a given K value in L*a*b\* space  |

Only these exports are tested and treated as the stable public API. Internal helpers are not exported and must not be imported by test files.
