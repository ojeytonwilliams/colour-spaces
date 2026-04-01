import {
  classifyLabGridCells,
  createGridSurfaceIndices,
  getCameraKeyAction,
  getKeyboardBindingRows,
  getLabAxisDefinitions,
  getLabViewLayerIds,
  getMarkerPosition,
  partitionByGamut,
  toLabScenePosition,
} from "./gamut-view-utils.js";
import { canonicalFromLab, canonicalFromSrgb } from "./colour-engine.js";
import type { LabColor } from "./colour-engine.js";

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
    const canonical = canonicalFromSrgb({ b: 0, g: 0, r: 1 });

    const result = getMarkerPosition("SRGB", canonical);

    expect(result[0]).toBeCloseTo(0.5, 3);
    expect(result[1]).toBeCloseTo(-0.5, 3);
    expect(result[2]).toBeCloseTo(-0.5, 3);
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
});

describe(classifyLabGridCells, () => {
  const IN_SRGB_POINT: LabColor = { a: 0, b: 0, l: 50 };
  const OUT_SRGB_POINT: LabColor = { a: 120, b: 140, l: 65 };
  const GRID_SLICES = 2;
  const GRID_HUE_STEPS = 4;
  // 2 slices × 4 hue steps = 8 points, 1 row × 4 cells = 24 indices

  it("places all cells in inSrgbIndices when all points are within sRGB", () => {
    const points = Array<LabColor>(GRID_SLICES * GRID_HUE_STEPS).fill(IN_SRGB_POINT);

    const result = classifyLabGridCells(points, GRID_SLICES, GRID_HUE_STEPS);

    expect(result.outSrgbIndices).toHaveLength(0);
  });

  it("places all cells in outSrgbIndices when all points are outside sRGB", () => {
    const points = Array<LabColor>(GRID_SLICES * GRID_HUE_STEPS).fill(OUT_SRGB_POINT);

    const result = classifyLabGridCells(points, GRID_SLICES, GRID_HUE_STEPS);

    expect(result.inSrgbIndices).toHaveLength(0);
  });

  it("routes cells with any out-of-sRGB vertex to outSrgbIndices", () => {
    const points = Array<LabColor>(GRID_SLICES * GRID_HUE_STEPS).fill(IN_SRGB_POINT);
    points[0] = OUT_SRGB_POINT;

    const result = classifyLabGridCells(points, GRID_SLICES, GRID_HUE_STEPS);

    // Vertex 0 is topLeft of cell (0,0) and topRight of cell (0,3) via hue wrap.
    // 2 cells out-of-sRGB, 2 cells in-sRGB; 6 indices each.
    expect(result.outSrgbIndices).toHaveLength(12);
    expect(result.inSrgbIndices).toHaveLength(12);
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
});

describe("lab view layer composition", () => {
  it("includes a reference boundary layer", () => {
    expect(getLabViewLayerIds()).toContain("LAB_REFERENCE_BOUNDARY");
  });

  it("includes an embedded sRGB hull layer", () => {
    expect(getLabViewLayerIds()).toContain("SRGB_HULL");
  });

  it("includes an axis frame layer", () => {
    expect(getLabViewLayerIds()).toContain("AXIS_FRAME");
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
