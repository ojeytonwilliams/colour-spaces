import {
  createGridSurfaceIndices,
  getCameraKeyAction,
  getKeyboardBindingRows,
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
