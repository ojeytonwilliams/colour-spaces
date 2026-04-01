import {
  clampChannel,
  cmykToHex,
  generateCmykPlaneRgba,
  generateLabPlaneRgba,
  generateSrgbPlaneRgba,
  hexToCmyk,
  hexToLab,
  hexToSrgb,
  labToHex,
  srgbToHex,
} from "./colour-picker-utils.js";

const CHANNEL_PRECISION = 3;

describe("colour-picker-utils", () => {
  it("converts hex to normalized sRGB channels", () => {
    const result = hexToSrgb("#3366ff");

    expect(result.r).toBeCloseTo(0.2, CHANNEL_PRECISION);
    expect(result.g).toBeCloseTo(0.4, CHANNEL_PRECISION);
    expect(result.b).toBeCloseTo(1, CHANNEL_PRECISION);
  });

  it("converts sRGB channels back to hex", () => {
    const result = srgbToHex({ b: 1, g: 0.4, r: 0.2 });

    expect(result).toBe("#3366ff");
  });

  it("round-trips hex through Lab conversion", () => {
    const start = "#d97706";

    const result = labToHex(hexToLab(start));

    expect(result).toBe(start);
  });

  it("round-trips hex through CMYK conversion", () => {
    const start = "#22d3ee";

    const result = cmykToHex(hexToCmyk(start));

    expect(result).toBe(start);
  });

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
});
