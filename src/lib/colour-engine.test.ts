import {
  canonicalFromCmyk,
  canonicalFromHsl,
  canonicalFromLab,
  canonicalFromSrgb,
  cmykKSlicePoints,
  cmykToSrgb,
  hslFromCanonical,
  hslToSrgb,
  isOutOfGamut,
  labToSrgb,
  labToSrgbMapped,
  srgbGamutPoints,
  srgbToCmyk,
  srgbToHsl,
  srgbToLab,
} from "./colour-engine.js";

const LAB_TOLERANCE = 0.3;
const LAB_PRECISION = 1;
const CHANNEL_PRECISION = 3;

// Reference vectors for regression tests
// Mid-grey: always in sRGB and visible gamut
const IN_SRGB_LAB = { a: 0, b: 0, l: 50 };
// High-chroma warm: outside sRGB, inside visible approximation
const VIVID_LAB = { a: 120, b: 140, l: 65 };
// Extreme chroma: chroma ≈ 283, outside visible approximation (max ≈ 220 at L=50)
const EXTREME_CHROMA_LAB = { a: 200, b: 200, l: 50 };

const requirePoint = <T>(value: T | undefined): T => {
  if (value === undefined) {
    throw new Error("Expected point to be defined.");
  }

  return value;
};

describe("colour-engine", () => {
  it("converts sRGB red to expected CIE L*a*b* reference values", () => {
    const result = srgbToLab({ b: 0, g: 0, r: 1 });

    expect(result.l).toBeCloseTo(53.24, LAB_PRECISION);
    expect(result.a).toBeCloseTo(80.09, LAB_PRECISION);
    expect(result.b).toBeCloseTo(67.2, LAB_PRECISION);
  });

  it("round-trips CIE L*a*b* back to sRGB within tolerance", () => {
    const start = { a: 43.2, b: 22.8, l: 66.5 };

    const result = srgbToLab(labToSrgb(start));

    expect(result.l).toBeCloseTo(start.l, LAB_PRECISION);
    expect(result.a).toBeCloseTo(start.a, LAB_PRECISION);
    expect(result.b).toBeCloseTo(start.b, LAB_PRECISION);
  });

  it("converts sRGB white to expected theoretical CMYK values", () => {
    const white = srgbToCmyk({ b: 1, g: 1, r: 1 });

    expect(white.c).toBeCloseTo(0, CHANNEL_PRECISION);
    expect(white.k).toBeCloseTo(0, CHANNEL_PRECISION);
    expect(white.m).toBeCloseTo(0, CHANNEL_PRECISION);
    expect(white.y).toBeCloseTo(0, CHANNEL_PRECISION);
  });

  it("converts sRGB black to expected theoretical CMYK values", () => {
    const black = srgbToCmyk({ b: 0, g: 0, r: 0 });

    expect(black.c).toBeCloseTo(0, CHANNEL_PRECISION);
    expect(black.k).toBeCloseTo(1, CHANNEL_PRECISION);
    expect(black.m).toBeCloseTo(0, CHANNEL_PRECISION);
    expect(black.y).toBeCloseTo(0, CHANNEL_PRECISION);
  });

  it("round-trips sRGB through CMYK conversion within tolerance", () => {
    const start = { b: 0.88, g: 0.55, r: 0.13 };

    const result = cmykToSrgb(srgbToCmyk(start));

    expect(result.r).toBeCloseTo(start.r, CHANNEL_PRECISION);
    expect(result.g).toBeCloseTo(start.g, CHANNEL_PRECISION);
    expect(result.b).toBeCloseTo(start.b, CHANNEL_PRECISION);
  });

  it("classifies a high-chroma lab point as out of sRGB but in visible lab gamut", () => {
    const vividLab = { a: 120, b: 140, l: 65 };

    expect(isOutOfGamut(vividLab, "SRGB")).toBe(true);
    expect(isOutOfGamut(vividLab, "LAB_VISIBLE")).toBe(false);
  });

  it("samples sRGB gamut boundary points in lab space", () => {
    const points = srgbGamutPoints(5);
    const firstPoint = points.at(0);

    expect(points.length).toBeGreaterThan(0);
    expect(firstPoint).toBeDefined();
    expect(firstPoint?.l).toBeGreaterThanOrEqual(0);
    expect(firstPoint?.l).toBeLessThanOrEqual(100);
  });

  // Regression: isOutOfGamut truth table — freeze current per-space classification
  it("classifies a mid-grey point as in sRGB gamut", () => {
    expect(isOutOfGamut(IN_SRGB_LAB, "SRGB")).toBe(false);
  });

  it("classifies a mid-grey point as in CMYK gamut", () => {
    expect(isOutOfGamut(IN_SRGB_LAB, "CMYK")).toBe(false);
  });

  it("classifies a mid-grey point as in visible LAB gamut", () => {
    expect(isOutOfGamut(IN_SRGB_LAB, "LAB_VISIBLE")).toBe(false);
  });

  it("classifies a high-chroma point as out of CMYK gamut", () => {
    expect(isOutOfGamut(VIVID_LAB, "CMYK")).toBe(true);
  });

  it("classifies an extreme-chroma point as out of visible LAB gamut", () => {
    expect(isOutOfGamut(EXTREME_CHROMA_LAB, "LAB_VISIBLE")).toBe(true);
  });

  // Regression: labToSrgb returns unclamped channel values for out-of-sRGB input
  it("returns an out-of-range red channel for a vivid warm out-of-sRGB LAB coordinate", () => {
    const srgb = labToSrgb(VIVID_LAB);

    expect(srgb.r).toBeGreaterThan(1);
  });

  // LabToSrgbMapped — conversion-result metadata
  it("reports inGamut=true for an in-sRGB LAB coordinate", () => {
    const result = labToSrgbMapped(IN_SRGB_LAB);

    expect(result.inGamut).toBe(true);
  });

  it("reports clipped=false for an in-sRGB LAB coordinate", () => {
    const result = labToSrgbMapped(IN_SRGB_LAB);

    expect(result.clipped).toBe(false);
  });

  it("reports delta=0 for an in-sRGB LAB coordinate", () => {
    const result = labToSrgbMapped(IN_SRGB_LAB);

    expect(result.delta).toBeCloseTo(0, CHANNEL_PRECISION);
  });

  it("reports inGamut=false for an out-of-sRGB LAB coordinate", () => {
    const result = labToSrgbMapped(VIVID_LAB);

    expect(result.inGamut).toBe(false);
  });

  it("reports clipped=true for an out-of-sRGB LAB coordinate", () => {
    const result = labToSrgbMapped(VIVID_LAB);

    expect(result.clipped).toBe(true);
  });

  it("reports positive delta for an out-of-sRGB LAB coordinate", () => {
    const result = labToSrgbMapped(VIVID_LAB);

    expect(result.delta).toBeGreaterThan(0);
  });

  it("clamps the red channel to [0, 1] for an out-of-sRGB LAB coordinate", () => {
    const result = labToSrgbMapped(VIVID_LAB);

    expect(result.srgb.r).toBeGreaterThanOrEqual(0);
    expect(result.srgb.r).toBeLessThanOrEqual(1);
  });

  it("clamps the green channel to [0, 1] for an out-of-sRGB LAB coordinate", () => {
    const result = labToSrgbMapped(VIVID_LAB);

    expect(result.srgb.g).toBeGreaterThanOrEqual(0);
    expect(result.srgb.g).toBeLessThanOrEqual(1);
  });

  it("clamps the blue channel to [0, 1] for an out-of-sRGB LAB coordinate", () => {
    const result = labToSrgbMapped(VIVID_LAB);

    expect(result.srgb.b).toBeGreaterThanOrEqual(0);
    expect(result.srgb.b).toBeLessThanOrEqual(1);
  });

  // CanonicalFromLab
  it("canonicalFromLab preserves the lab coordinate exactly", () => {
    const result = canonicalFromLab(VIVID_LAB);

    expect(result.lab.l).toBeCloseTo(VIVID_LAB.l, CHANNEL_PRECISION);
    expect(result.lab.a).toBeCloseTo(VIVID_LAB.a, CHANNEL_PRECISION);
    expect(result.lab.b).toBeCloseTo(VIVID_LAB.b, CHANNEL_PRECISION);
  });

  it("canonicalFromLab sets srgbClipped=true for an out-of-sRGB coordinate", () => {
    const result = canonicalFromLab(VIVID_LAB);

    expect(result.srgbClipped).toBe(true);
  });

  it("canonicalFromLab sets srgbClipped=false for an in-sRGB coordinate", () => {
    const result = canonicalFromLab(IN_SRGB_LAB);

    expect(result.srgbClipped).toBe(false);
  });

  it("canonicalFromLab sets source to LAB", () => {
    const result = canonicalFromLab(VIVID_LAB);

    expect(result.source).toBe("LAB");
  });

  // CanonicalFromSrgb
  it("canonicalFromSrgb derives the correct lab coordinate", () => {
    const srgb = { b: 0, g: 0, r: 1 };
    const expectedLab = srgbToLab(srgb);

    const result = canonicalFromSrgb(srgb);

    expect(result.lab.l).toBeCloseTo(expectedLab.l, LAB_PRECISION);
    expect(result.lab.a).toBeCloseTo(expectedLab.a, LAB_PRECISION);
    expect(result.lab.b).toBeCloseTo(expectedLab.b, LAB_PRECISION);
  });

  it("canonicalFromSrgb sets srgbClipped=false for in-range input", () => {
    const result = canonicalFromSrgb({ b: 0.5, g: 0.3, r: 0.8 });

    expect(result.srgbClipped).toBe(false);
  });

  it("canonicalFromSrgb sets source to SRGB", () => {
    const result = canonicalFromSrgb({ b: 0, g: 0, r: 1 });

    expect(result.source).toBe("SRGB");
  });

  // CanonicalFromCmyk
  it("canonicalFromCmyk preserves the cmyk coordinate exactly", () => {
    const cmyk = { c: 0.1, k: 0.2, m: 0.3, y: 0.4 };

    const result = canonicalFromCmyk(cmyk);

    expect(result.cmyk.c).toBeCloseTo(cmyk.c, CHANNEL_PRECISION);
    expect(result.cmyk.m).toBeCloseTo(cmyk.m, CHANNEL_PRECISION);
    expect(result.cmyk.y).toBeCloseTo(cmyk.y, CHANNEL_PRECISION);
    expect(result.cmyk.k).toBeCloseTo(cmyk.k, CHANNEL_PRECISION);
  });

  it("canonicalFromCmyk sets srgbClipped=false for an in-sRGB cmyk coordinate", () => {
    const result = canonicalFromCmyk({ c: 0, k: 0, m: 0, y: 0 });

    expect(result.srgbClipped).toBe(false);
  });

  it("canonicalFromCmyk sets source to CMYK", () => {
    const result = canonicalFromCmyk({ c: 0, k: 0, m: 0, y: 0 });

    expect(result.source).toBe("CMYK");
  });

  // Per-space indicator synchronization with canonical state
  it("isOutOfGamut for SRGB matches srgbClipped on a canonical out-of-sRGB LAB colour", () => {
    const canonical = canonicalFromLab(VIVID_LAB);

    expect(isOutOfGamut(canonical.lab, "SRGB")).toBe(canonical.srgbClipped);
  });

  it("isOutOfGamut for CMYK matches srgbClipped on a canonical out-of-sRGB LAB colour", () => {
    const canonical = canonicalFromLab(VIVID_LAB);

    expect(isOutOfGamut(canonical.lab, "CMYK")).toBe(canonical.srgbClipped);
  });

  it("isOutOfGamut for SRGB is false for a canonical sRGB colour", () => {
    const canonical = canonicalFromSrgb({ b: 0, g: 0, r: 1 });

    expect(isOutOfGamut(canonical.lab, "SRGB")).toBe(false);
  });

  it("returns distinct CMYK K-slice point sets for K=0 and K=0.5", () => {
    const COMPARISON_INDEX = 7;
    const k0Points = cmykKSlicePoints(0, 6);
    const k50Points = cmykKSlicePoints(0.5, 6);
    const comparisonK0 = requirePoint(k0Points.at(COMPARISON_INDEX));
    const comparisonK50 = requirePoint(k50Points.at(COMPARISON_INDEX));

    expect(k0Points).toHaveLength(k50Points.length);
    const deltaL = comparisonK0.l - comparisonK50.l;
    const deltaA = comparisonK0.a - comparisonK50.a;
    const deltaB = comparisonK0.b - comparisonK50.b;
    const delta = Math.hypot(deltaA, deltaB, deltaL);

    expect(delta).toBeGreaterThan(LAB_TOLERANCE);
  });

  // SrgbToHsl
  it("converts pure red sRGB to HSL {h:0, s:1, l:0.5}", () => {
    const result = srgbToHsl({ b: 0, g: 0, r: 1 });

    expect(result.h).toBeCloseTo(0, CHANNEL_PRECISION);
    expect(result.s).toBeCloseTo(1, CHANNEL_PRECISION);
    expect(result.l).toBeCloseTo(0.5, CHANNEL_PRECISION);
  });

  it("converts achromatic sRGB {r:0.5,g:0.5,b:0.5} to HSL {h:0, s:0, l:0.5}", () => {
    const result = srgbToHsl({ b: 0.5, g: 0.5, r: 0.5 });

    expect(result.h).toBeCloseTo(0, CHANNEL_PRECISION);
    expect(result.s).toBeCloseTo(0, CHANNEL_PRECISION);
    expect(result.l).toBeCloseTo(0.5, CHANNEL_PRECISION);
  });

  it("converts pure green sRGB to HSL {h:120, s:1, l:0.5}", () => {
    const result = srgbToHsl({ b: 0, g: 1, r: 0 });

    expect(result.h).toBeCloseTo(120, CHANNEL_PRECISION);
    expect(result.s).toBeCloseTo(1, CHANNEL_PRECISION);
    expect(result.l).toBeCloseTo(0.5, CHANNEL_PRECISION);
  });

  it("converts pure blue sRGB to HSL {h:240, s:1, l:0.5}", () => {
    const result = srgbToHsl({ b: 1, g: 0, r: 0 });

    expect(result.h).toBeCloseTo(240, CHANNEL_PRECISION);
    expect(result.s).toBeCloseTo(1, CHANNEL_PRECISION);
    expect(result.l).toBeCloseTo(0.5, CHANNEL_PRECISION);
  });

  // HslToSrgb
  it("converts HSL {h:0, s:1, l:0.5} back to sRGB red", () => {
    const result = hslToSrgb({ h: 0, l: 0.5, s: 1 });

    expect(result.r).toBeCloseTo(1, CHANNEL_PRECISION);
    expect(result.g).toBeCloseTo(0, CHANNEL_PRECISION);
    expect(result.b).toBeCloseTo(0, CHANNEL_PRECISION);
  });

  it("converts achromatic HSL {h:0, s:0, l:0.5} to sRGB mid-grey", () => {
    const result = hslToSrgb({ h: 0, l: 0.5, s: 0 });

    expect(result.r).toBeCloseTo(0.5, CHANNEL_PRECISION);
    expect(result.g).toBeCloseTo(0.5, CHANNEL_PRECISION);
    expect(result.b).toBeCloseTo(0.5, CHANNEL_PRECISION);
  });

  it("round-trips sRGB through HSL within floating-point tolerance", () => {
    const start = { b: 0.35, g: 0.72, r: 0.18 };

    const result = hslToSrgb(srgbToHsl(start));

    expect(result.r).toBeCloseTo(start.r, CHANNEL_PRECISION);
    expect(result.g).toBeCloseTo(start.g, CHANNEL_PRECISION);
    expect(result.b).toBeCloseTo(start.b, CHANNEL_PRECISION);
  });

  // HslFromCanonical / canonicalFromHsl
  it("hslFromCanonical returns the HSL equivalent of the canonical sRGB", () => {
    const canonical = canonicalFromSrgb({ b: 0, g: 0, r: 1 });

    const result = hslFromCanonical(canonical);

    expect(result.h).toBeCloseTo(0, CHANNEL_PRECISION);
    expect(result.s).toBeCloseTo(1, CHANNEL_PRECISION);
    expect(result.l).toBeCloseTo(0.5, CHANNEL_PRECISION);
  });

  it("canonicalFromHsl sets source to HSL", () => {
    const result = canonicalFromHsl({ h: 0, l: 0.5, s: 1 });

    expect(result.source).toBe("HSL");
  });

  it("canonicalFromHsl sets srgbClipped to false (HSL is always in sRGB gamut)", () => {
    const result = canonicalFromHsl({ h: 120, l: 0.4, s: 0.8 });

    expect(result.srgbClipped).toBe(false);
  });

  it("canonicalFromHsl derives sRGB consistent with hslToSrgb", () => {
    const hsl = { h: 240, l: 0.5, s: 1 };

    const canonical = canonicalFromHsl(hsl);
    const expected = hslToSrgb(hsl);

    expect(canonical.srgb.r).toBeCloseTo(expected.r, CHANNEL_PRECISION);
    expect(canonical.srgb.g).toBeCloseTo(expected.g, CHANNEL_PRECISION);
    expect(canonical.srgb.b).toBeCloseTo(expected.b, CHANNEL_PRECISION);
  });

  it("hslFromCanonical and canonicalFromHsl are consistent round-trip", () => {
    const hsl = { h: 200, l: 0.6, s: 0.7 };

    const result = hslFromCanonical(canonicalFromHsl(hsl));

    expect(result.h).toBeCloseTo(hsl.h, CHANNEL_PRECISION);
    expect(result.s).toBeCloseTo(hsl.s, CHANNEL_PRECISION);
    expect(result.l).toBeCloseTo(hsl.l, CHANNEL_PRECISION);
  });
});
