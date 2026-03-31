import {
  createGridSurfaceIndices,
  getCameraKeyAction,
  getKeyboardBindingRows,
  getMarkerPosition,
  toLabScenePosition,
} from "./gamut-view-utils.js";

describe("gamut-view-utils", () => {
  it("maps CIE L*a*b* values into expected scene coordinate ranges", () => {
    const result = toLabScenePosition({ a: 20, b: -40, l: 75 });

    expect(result[0]).toBeCloseTo(0.2, 3);
    expect(result[1]).toBeCloseTo(0.5, 3);
    expect(result[2]).toBeCloseTo(-0.4, 3);
  });

  it("creates two triangles per cell for grid surface indexing", () => {
    const result = createGridSurfaceIndices(3, 3);

    expect(result).toHaveLength(24);
  });

  it("returns no indices for invalid grid dimensions", () => {
    const result = createGridSurfaceIndices(1, 4);

    expect(result).toHaveLength(0);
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

describe(getMarkerPosition, () => {
  it("returns the sRGB cube position for red", () => {
    const result = getMarkerPosition("SRGB", { b: 0, g: 0, r: 1 });

    expect(result[0]).toBeCloseTo(0.5, 3);
    expect(result[1]).toBeCloseTo(-0.5, 3);
    expect(result[2]).toBeCloseTo(-0.5, 3);
  });

  it("returns the cube centre for mid-grey in SRGB mode", () => {
    const result = getMarkerPosition("SRGB", { b: 0.5, g: 0.5, r: 0.5 });

    expect(result[0]).toBeCloseTo(0, 3);
    expect(result[1]).toBeCloseTo(0, 3);
    expect(result[2]).toBeCloseTo(0, 3);
  });

  it("returns the lab scene top for white in LAB mode", () => {
    const result = getMarkerPosition("LAB", { b: 1, g: 1, r: 1 });

    expect(result[0]).toBeCloseTo(0, 3);
    expect(result[1]).toBeCloseTo(1, 3);
    expect(result[2]).toBeCloseTo(0, 3);
  });

  it("returns the lab scene bottom for black in LAB mode", () => {
    const result = getMarkerPosition("LAB", { b: 0, g: 0, r: 0 });

    expect(result[0]).toBeCloseTo(0, 3);
    expect(result[1]).toBeCloseTo(-1, 3);
    expect(result[2]).toBeCloseTo(0, 3);
  });

  it("returns the same position as LAB mode for CMYK mode", () => {
    const srgb = { b: 0.5, g: 0.3, r: 0.8 };

    const labResult = getMarkerPosition("LAB", srgb);
    const cmykResult = getMarkerPosition("CMYK", srgb);

    expect(cmykResult[0]).toBeCloseTo(labResult[0], 3);
    expect(cmykResult[1]).toBeCloseTo(labResult[1], 3);
    expect(cmykResult[2]).toBeCloseTo(labResult[2], 3);
  });
});
