import {
  getEmbeddedSrgbSliceZ,
  getCameraKeyAction,
  getHslAxisDefinitions,
  getKeyboardBindingRows,
  getLabAxisDefinitions,
  getMarkerPosition,
  getRgbAxisDefinitions,
  partitionByGamut,
  toHslScenePosition,
  toLabScenePosition,
} from "./gamut-view-utils.js";
import {
  canonicalFromHsl,
  canonicalFromLab,
  canonicalFromSrgb,
  hslFromCanonical,
  isInSrgbGamut,
} from "./colour-engine.js";
import type { LabColor } from "./colour-engine.js";

describe("gamut-view-utils", () => {
  it("maps CIE L*a*b* values into expected scene coordinate ranges", () => {
    const result = toLabScenePosition({ a: 20, b: -40, l: 75 });

    expect(result[0]).toBeCloseTo(0.2, 3);
    expect(result[1]).toBeCloseTo(0.5, 3);
    expect(result[2]).toBeCloseTo(-0.4, 3);
  });

  it("maps documented keyboard keys to camera actions", () => {
    const result = getCameraKeyAction("ArrowLeft");

    expect(result).toBe("ROTATE_LEFT");
  });

  it("returns undefined for unsupported keys", () => {
    const result = getCameraKeyAction("x");

    expect(result).toBeUndefined();
  });

  it("returns keyboard help rows for rotate zoom and reset", () => {
    const result = getKeyboardBindingRows();

    expect(result).toHaveLength(4);
  });
});

describe(toHslScenePosition, () => {
  it("maps hue 0 saturation 1 lightness 0.5 to the positive-x cylinder equator", () => {
    const result = toHslScenePosition({ h: 0, l: 0.5, s: 1 });

    expect(result[0]).toBeCloseTo(0.5, 3);
    expect(result[1]).toBeCloseTo(0, 3);
    expect(result[2]).toBeCloseTo(0, 3);
  });

  it("maps hue 90 saturation 1 lightness 0.5 to the positive-z cylinder equator", () => {
    const result = toHslScenePosition({ h: 90, l: 0.5, s: 1 });

    expect(result[0]).toBeCloseTo(0, 3);
    expect(result[1]).toBeCloseTo(0, 3);
    expect(result[2]).toBeCloseTo(0.5, 3);
  });

  it("maps saturation 0 to the cylinder axis regardless of hue", () => {
    const result = toHslScenePosition({ h: 120, l: 0.5, s: 0 });

    expect(result[0]).toBeCloseTo(0, 3);
    expect(result[2]).toBeCloseTo(0, 3);
  });

  it("maps lightness to vertical height centred on zero", () => {
    const top = toHslScenePosition({ h: 0, l: 1, s: 0 });
    const bottom = toHslScenePosition({ h: 0, l: 0, s: 0 });

    expect(top[1]).toBeCloseTo(0.5, 3);
    expect(bottom[1]).toBeCloseTo(-0.5, 3);
  });
});

describe(getMarkerPosition, () => {
  it("returns the sRGB cube position for red", () => {
    const canonical = canonicalFromSrgb({ b: 0, g: 0, r: 1 });

    const result = getMarkerPosition("SRGB", canonical);

    expect(result[0]).toBeCloseTo(0.5, 3);
    expect(result[1]).toBeCloseTo(-0.5, 3);
    expect(result[2]).toBeCloseTo(getEmbeddedSrgbSliceZ(canonical.srgb.b), 6);
  });

  it("keeps SRGB marker depth aligned with embedded SRGB slice depth", () => {
    const canonical = canonicalFromSrgb({ b: 0.2, g: 0.4, r: 0.6 });

    const result = getMarkerPosition("SRGB", canonical);

    expect(result[2]).toBeCloseTo(getEmbeddedSrgbSliceZ(canonical.srgb.b), 6);
  });

  it("returns the cube centre for mid-grey in SRGB mode", () => {
    const canonical = canonicalFromSrgb({ b: 0.5, g: 0.5, r: 0.5 });

    const result = getMarkerPosition("SRGB", canonical);

    expect(result[0]).toBeCloseTo(0, 3);
    expect(result[1]).toBeCloseTo(0, 3);
    expect(result[2]).toBeCloseTo(0, 3);
  });

  it("returns the lab scene top for white in LAB mode", () => {
    const canonical = canonicalFromSrgb({ b: 1, g: 1, r: 1 });

    const result = getMarkerPosition("LAB", canonical);

    expect(result[0]).toBeCloseTo(0, 3);
    expect(result[1]).toBeCloseTo(1, 3);
    expect(result[2]).toBeCloseTo(0, 3);
  });

  it("returns the lab scene bottom for black in LAB mode", () => {
    const canonical = canonicalFromSrgb({ b: 0, g: 0, r: 0 });

    const result = getMarkerPosition("LAB", canonical);

    expect(result[0]).toBeCloseTo(0, 3);
    expect(result[1]).toBeCloseTo(-1, 3);
    expect(result[2]).toBeCloseTo(0, 3);
  });

  it("returns the cylinder equator for pure red in HSL mode", () => {
    const canonical = canonicalFromSrgb({ b: 0, g: 0, r: 1 });

    const result = getMarkerPosition("HSL", canonical);

    expect(result[0]).toBeCloseTo(0.5, 3);
    expect(result[1]).toBeCloseTo(0, 3);
    expect(result[2]).toBeCloseTo(0, 3);
  });

  it("returns the cylinder top for white in HSL mode", () => {
    const canonical = canonicalFromSrgb({ b: 1, g: 1, r: 1 });

    const result = getMarkerPosition("HSL", canonical);

    expect(result[0]).toBeCloseTo(0, 3);
    expect(result[1]).toBeCloseTo(0.5, 3);
    expect(result[2]).toBeCloseTo(0, 3);
  });

  it("returns the same position as LAB mode for CMYK mode", () => {
    const canonical = canonicalFromSrgb({ b: 0.5, g: 0.3, r: 0.8 });

    const labResult = getMarkerPosition("LAB", canonical);
    const cmykResult = getMarkerPosition("CMYK", canonical);

    expect(cmykResult[0]).toBeCloseTo(labResult[0], 3);
    expect(cmykResult[1]).toBeCloseTo(labResult[1], 3);
    expect(cmykResult[2]).toBeCloseTo(labResult[2], 3);
  });

  it("uses the exact lab coordinate for a LAB-sourced out-of-sRGB colour", () => {
    const outOfSrgbLab = { a: 120, b: 140, l: 65 };
    const canonical = canonicalFromLab(outOfSrgbLab);

    const result = getMarkerPosition("LAB", canonical);

    expect(result[0]).toBeCloseTo(outOfSrgbLab.a / 100, 3);
    expect(result[1]).toBeCloseTo(outOfSrgbLab.l / 50 - 1, 3);
    expect(result[2]).toBeCloseTo(outOfSrgbLab.b / 100, 3);
  });

  it("matches HSL cylinder projection for a chromatic HSL selection", () => {
    const canonical = canonicalFromHsl({ h: 210, l: 0.4, s: 0.8 });

    const marker = getMarkerPosition("HSL", canonical);
    const projected = toHslScenePosition(hslFromCanonical(canonical));

    expect(marker[0]).toBeCloseTo(projected[0], 3);
    expect(marker[1]).toBeCloseTo(projected[1], 3);
    expect(marker[2]).toBeCloseTo(projected[2], 3);
  });

  it("matches HSL cylinder projection for an achromatic HSL selection", () => {
    const canonical = canonicalFromHsl({ h: 120, l: 0.5, s: 0 });

    const marker = getMarkerPosition("HSL", canonical);
    const projected = toHslScenePosition(hslFromCanonical(canonical));

    expect(marker[0]).toBeCloseTo(projected[0], 3);
    expect(marker[1]).toBeCloseTo(projected[1], 3);
    expect(marker[2]).toBeCloseTo(projected[2], 3);
  });

  it("keeps HSL-derived canonical colours inside the sRGB gamut", () => {
    const canonical = canonicalFromHsl({ h: 330, l: 0.2, s: 1 });

    expect(isInSrgbGamut(canonical.lab)).toBe(true);
  });
});

describe(getEmbeddedSrgbSliceZ, () => {
  it("offsets the B=0 slice slightly inside the back cube face", () => {
    const result = getEmbeddedSrgbSliceZ(0);

    expect(result).toBeGreaterThan(-0.5);
    expect(result).toBeLessThan(0);
  });

  it("offsets the B=1 slice slightly inside the front cube face", () => {
    const result = getEmbeddedSrgbSliceZ(1);

    expect(result).toBeLessThan(0.5);
    expect(result).toBeGreaterThan(0);
  });

  it("maps interior slices with z equal to b minus 0.5", () => {
    const result = getEmbeddedSrgbSliceZ(0.25);

    expect(result).toBeCloseTo(-0.25, 6);
  });
});

describe(getLabAxisDefinitions, () => {
  it("returns three axis definitions", () => {
    expect(getLabAxisDefinitions()).toHaveLength(3);
  });

  it("includes an axis labeled L*", () => {
    const labels = getLabAxisDefinitions().map((axis) => axis.label);

    expect(labels).toContain("L*");
  });

  it("includes an axis labeled a*", () => {
    const labels = getLabAxisDefinitions().map((axis) => axis.label);

    expect(labels).toContain("a*");
  });

  it("includes an axis labeled b*", () => {
    const labels = getLabAxisDefinitions().map((axis) => axis.label);

    expect(labels).toContain("b*");
  });

  it("axis definitions match the expected snapshot", () => {
    expect(getLabAxisDefinitions()).toMatchSnapshot();
  });
});

describe(partitionByGamut, () => {
  const IN_SRGB: LabColor = { a: 0, b: 0, l: 50 };
  const OUT_SRGB: LabColor = { a: 120, b: 140, l: 65 };

  it("places all in-sRGB points in the inSrgb group", () => {
    const result = partitionByGamut([IN_SRGB, IN_SRGB]);

    expect(result.inSrgb).toHaveLength(2);
    expect(result.outSrgb).toHaveLength(0);
  });

  it("places all out-of-sRGB points in the outSrgb group", () => {
    const result = partitionByGamut([OUT_SRGB, OUT_SRGB]);

    expect(result.inSrgb).toHaveLength(0);
    expect(result.outSrgb).toHaveLength(2);
  });

  it("splits a mixed array correctly", () => {
    const result = partitionByGamut([IN_SRGB, OUT_SRGB, IN_SRGB]);

    expect(result.inSrgb).toHaveLength(2);
    expect(result.outSrgb).toHaveLength(1);
  });

  it("returns empty groups for an empty input", () => {
    const result = partitionByGamut([]);

    expect(result.inSrgb).toHaveLength(0);
    expect(result.outSrgb).toHaveLength(0);
  });
});

describe(getRgbAxisDefinitions, () => {
  it("returns three axis definitions", () => {
    expect(getRgbAxisDefinitions()).toHaveLength(3);
  });

  it("all axes originate from the black corner", () => {
    const axes = getRgbAxisDefinitions();

    for (const axis of axes) {
      expect(axis.from[0]).toBeCloseTo(-0.5, 3);
      expect(axis.from[1]).toBeCloseTo(-0.5, 3);
      expect(axis.from[2]).toBeCloseTo(-0.5, 3);
    }
  });

  it("r axis ends at the positive-x corner", () => {
    const rAxis = getRgbAxisDefinitions().find((a) => a.label === "R")!;

    expect(rAxis.to[0]).toBeCloseTo(0.5, 3);
    expect(rAxis.to[1]).toBeCloseTo(-0.5, 3);
    expect(rAxis.to[2]).toBeCloseTo(-0.5, 3);
  });

  it("g axis ends at the positive-y corner", () => {
    const gAxis = getRgbAxisDefinitions().find((a) => a.label === "G")!;

    expect(gAxis.to[0]).toBeCloseTo(-0.5, 3);
    expect(gAxis.to[1]).toBeCloseTo(0.5, 3);
    expect(gAxis.to[2]).toBeCloseTo(-0.5, 3);
  });

  it("b axis ends at the positive-z corner", () => {
    const bAxis = getRgbAxisDefinitions().find((a) => a.label === "B")!;

    expect(bAxis.to[0]).toBeCloseTo(-0.5, 3);
    expect(bAxis.to[1]).toBeCloseTo(-0.5, 3);
    expect(bAxis.to[2]).toBeCloseTo(0.5, 3);
  });
});

describe(getHslAxisDefinitions, () => {
  it("returns two axis definitions", () => {
    expect(getHslAxisDefinitions()).toHaveLength(2);
  });

  it("includes an axis labeled L", () => {
    const labels = getHslAxisDefinitions().map((a) => a.label);

    expect(labels).toContain("L");
  });

  it("includes an axis labeled S", () => {
    const labels = getHslAxisDefinitions().map((a) => a.label);

    expect(labels).toContain("S");
  });

  it("l axis spans from bottom to top vertically", () => {
    const lAxis = getHslAxisDefinitions().find((a) => a.label === "L")!;

    expect(lAxis.from[1]).toBeCloseTo(-0.5, 3);
    expect(lAxis.to[1]).toBeCloseTo(0.5, 3);
  });

  it("s axis extends radially outward from the origin", () => {
    const sAxis = getHslAxisDefinitions().find((a) => a.label === "S")!;

    const fromMagnitude = Math.hypot(sAxis.from[0], sAxis.from[2]);
    const toMagnitude = Math.hypot(sAxis.to[0], sAxis.to[2]);

    expect(fromMagnitude).toBeCloseTo(0, 3);
    expect(toMagnitude).toBeGreaterThan(0);
  });
});
