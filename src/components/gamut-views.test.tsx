import { BackSide } from "three";
import { createSrgbSliceMesh, shouldShowSrgbSlice } from "./gamut-views.js";

const SLICE_VALUE = 0.35;
const RGB_CHANNEL_COUNT = 3;
const VERTEX_INDEX_LEFT_BOTTOM = 0;
const VERTEX_INDEX_RIGHT_BOTTOM = 1;
const CAMERA_POSITIVE_Z = 1;
const CAMERA_NEGATIVE_Z = -1;
const BLUE_MIN = 0;
const BLUE_MAX = 1;

describe("gamut SRGB slice mesh", () => {
  it("maps red left-to-right using the same wall mapping as the cube", () => {
    const mesh = createSrgbSliceMesh(SLICE_VALUE);
    const colourAttribute = mesh.geometry.getAttribute("color");

    const leftRed = colourAttribute.getX(VERTEX_INDEX_LEFT_BOTTOM);
    const rightRed = colourAttribute.getX(VERTEX_INDEX_RIGHT_BOTTOM);
    const leftBlue = colourAttribute.getZ(VERTEX_INDEX_LEFT_BOTTOM);
    const rightBlue = colourAttribute.getZ(VERTEX_INDEX_RIGHT_BOTTOM);

    expect(colourAttribute.itemSize).toBe(RGB_CHANNEL_COUNT);
    expect(leftRed).toBeCloseTo(0);
    expect(rightRed).toBeCloseTo(1);
    expect(leftBlue).toBeCloseTo(SLICE_VALUE);
    expect(rightBlue).toBeCloseTo(SLICE_VALUE);
  });

  it("renders with BackSide so the visible slice face matches cube interior projection", () => {
    const mesh = createSrgbSliceMesh(SLICE_VALUE);

    expect((mesh.material as { side: number }).side).toBe(BackSide);
  });
});

describe(shouldShowSrgbSlice, () => {
  it("hides the slice when it touches the back wall for a +Z camera", () => {
    const result = shouldShowSrgbSlice(BLUE_MIN, CAMERA_POSITIVE_Z);

    expect(result).toBe(false);
  });

  it("hides the slice when it touches the front wall for a -Z camera", () => {
    const result = shouldShowSrgbSlice(BLUE_MAX, CAMERA_NEGATIVE_Z);

    expect(result).toBe(false);
  });

  it("shows interior slices for both camera sides", () => {
    const positiveCameraResult = shouldShowSrgbSlice(SLICE_VALUE, CAMERA_POSITIVE_Z);
    const negativeCameraResult = shouldShowSrgbSlice(SLICE_VALUE, CAMERA_NEGATIVE_Z);

    expect(positiveCameraResult).toBe(true);
    expect(negativeCameraResult).toBe(true);
  });
});
