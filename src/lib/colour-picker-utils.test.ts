import {
  clampChannel,
  generateCmykPlaneRgba,
  generateHslPlaneRgba,
  generateLabPlaneRgba,
  generateSrgbPlaneRgba,
} from "./colour-picker-utils.js";

describe("colour-picker-utils", () => {
  it("clamps channel values into [0, 1]", () => {
    expect(clampChannel(-0.2)).toBe(0);
    expect(clampChannel(1.4)).toBe(1);
  });

  it("generates Lab plane RGBA data for the requested dimensions", () => {
    const width = 4;
    const height = 3;

    const result = generateLabPlaneRgba({
      aMax: 127,
      aMin: -128,
      bMax: 127,
      bMin: -128,
      height,
      lightness: 50,
      width,
    });

    expect(result).toHaveLength(width * height * 4);
    expect(result[3]).toBe(255);
  });

  it("changes Lab plane colors when lightness changes", () => {
    const width = 3;
    const height = 2;
    const dark = generateLabPlaneRgba({
      aMax: 127,
      aMin: -128,
      bMax: 127,
      bMin: -128,
      height,
      lightness: 20,
      width,
    });
    const light = generateLabPlaneRgba({
      aMax: 127,
      aMin: -128,
      bMax: 127,
      bMin: -128,
      height,
      lightness: 80,
      width,
    });

    expect(dark[0]).not.toBe(light[0]);
  });

  it("generates CMYK plane RGBA data for requested dimensions", () => {
    const width = 5;
    const height = 4;

    const result = generateCmykPlaneRgba({ cyan: 0.2, height, key: 0.1, width });

    expect(result).toHaveLength(width * height * 4);
    expect(result[3]).toBe(255);
  });

  it("changes CMYK plane colors when cyan or black changes", () => {
    const lowInk = generateCmykPlaneRgba({ cyan: 0.1, height: 2, key: 0.1, width: 3 });
    const highInk = generateCmykPlaneRgba({ cyan: 0.9, height: 2, key: 0.7, width: 3 });

    expect(lowInk[0]).not.toBe(highInk[0]);
  });

  it("generates sRGB plane RGBA data for the requested dimensions", () => {
    const width = 5;
    const height = 4;

    const result = generateSrgbPlaneRgba({ blue: 0.5, height, width });

    expect(result).toHaveLength(width * height * 4);
  });

  it("sets the alpha channel to 255 for all sRGB plane pixels", () => {
    const result = generateSrgbPlaneRgba({ blue: 0.0, height: 2, width: 3 });

    expect(result[3]).toBe(255);
  });

  it("changes sRGB plane colors when blue changes", () => {
    const lowBlue = generateSrgbPlaneRgba({ blue: 0.0, height: 2, width: 3 });
    const highBlue = generateSrgbPlaneRgba({ blue: 1.0, height: 2, width: 3 });

    expect(lowBlue[2]).not.toBe(highBlue[2]);
  });

  it("increases R from left to right across the sRGB plane", () => {
    // 2×2 plane, blue=0: top-left pixel (row=0, col=0) has R=0; bottom-right (row=1, col=1) has R=max.
    const result = generateSrgbPlaneRgba({ blue: 0, height: 2, width: 2 });
    const [topLeftR] = result;
    const bottomRightIndex = (1 * 2 + 1) * 4;
    const bottomRightR = result[bottomRightIndex];

    expect(topLeftR).toBe(0);
    expect(bottomRightR).toBe(255);
  });

  it("increases G from bottom to top across the sRGB plane", () => {
    // 2×2 plane, blue=0: top-left pixel (row=0, col=0) has G=max; bottom-right (row=1, col=1) has G=0.
    const result = generateSrgbPlaneRgba({ blue: 0, height: 2, width: 2 });
    const [, topLeftG] = result;
    const bottomRightIndex = (1 * 2 + 1) * 4;
    const bottomRightG = result[bottomRightIndex + 1];

    expect(topLeftG).toBe(255);
    expect(bottomRightG).toBe(0);
  });

  it("keeps R and G at 255 on the top-left of the HSL plane (H=0, S=1, L=0.5)", () => {
    const result = generateHslPlaneRgba({ height: 2, lightness: 0.5, width: 2 });
    const [topLeftR, topLeftG, topLeftB] = result;

    expect(topLeftR).toBe(255);
    expect(topLeftG).toBe(0);
    expect(topLeftB).toBe(0);
  });

  it("maps hue from left to right across the HSL plane top row", () => {
    const result = generateHslPlaneRgba({ height: 2, lightness: 0.5, width: 2 });
    const bottomRightIndex = (1 * 2 + 1) * 4;
    const topLeftRgb = result.slice(0, 3);
    const bottomRightRgb = result.slice(bottomRightIndex, bottomRightIndex + 3);

    expect(topLeftRgb).toStrictEqual(Uint8ClampedArray.from([255, 0, 0]));
    expect(bottomRightRgb).toStrictEqual(Uint8ClampedArray.from([128, 128, 128]));
  });

  it("decreases saturation from top to bottom across the HSL plane", () => {
    const result = generateHslPlaneRgba({ height: 2, lightness: 0.5, width: 2 });
    const bottomLeftIndex = (1 * 2 + 0) * 4;
    const topLeftRgb = result.slice(0, 3);
    const bottomLeftRgb = result.slice(bottomLeftIndex, bottomLeftIndex + 3);

    expect(topLeftRgb).toStrictEqual(Uint8ClampedArray.from([255, 0, 0]));
    expect(bottomLeftRgb).toStrictEqual(Uint8ClampedArray.from([128, 128, 128]));
  });
});
