import { cmykToSrgb, labToSrgb, srgbToCmyk, srgbToLab } from "./colour-engine.js";
import type { CmykColor, LabColor, SrgbColor } from "./colour-engine.js";

const CHANNEL_MAX = 1;
const CHANNEL_MIN = 0;
const RGBA_CHANNEL_COUNT = 4;
const HEX_BASE = 16;
const HEX_COMPONENT_LENGTH = 2;
const HEX_MAX_CHANNEL = 255;
const PIXEL_ALPHA_OPAQUE = 255;

const mapPointToRange = (point: number, min: number, max: number): number =>
  min + point * (max - min);

interface LabPlaneOptions {
  width: number;
  height: number;
  lightness: number;
  aMin: number;
  aMax: number;
  bMin: number;
  bMax: number;
}

interface CmykPlaneOptions {
  width: number;
  height: number;
  cyan: number;
  key: number;
}

interface SrgbPlaneOptions {
  blue: number;
  height: number;
  width: number;
}

const clampChannel = (value: number): number => Math.max(CHANNEL_MIN, Math.min(CHANNEL_MAX, value));

const toHexByte = (value: number): string => {
  const rounded = Math.round(clampChannel(value) * HEX_MAX_CHANNEL);

  return rounded.toString(HEX_BASE).padStart(HEX_COMPONENT_LENGTH, "0");
};

const hexToSrgb = (hex: string): SrgbColor => ({
  b: parseInt(hex.slice(5, 7), HEX_BASE) / HEX_MAX_CHANNEL,
  g: parseInt(hex.slice(3, 5), HEX_BASE) / HEX_MAX_CHANNEL,
  r: parseInt(hex.slice(1, 3), HEX_BASE) / HEX_MAX_CHANNEL,
});

const srgbToHex = (srgb: SrgbColor): string =>
  `#${toHexByte(srgb.r)}${toHexByte(srgb.g)}${toHexByte(srgb.b)}`;

const hexToLab = (hex: string): LabColor => srgbToLab(hexToSrgb(hex));

const labToHex = (lab: LabColor): string => srgbToHex(labToSrgb(lab));

const hexToCmyk = (hex: string): CmykColor => srgbToCmyk(hexToSrgb(hex));

const cmykToHex = (cmyk: CmykColor): string => srgbToHex(cmykToSrgb(cmyk));

const generateLabPlaneRgba = ({
  width,
  height,
  lightness,
  aMin,
  aMax,
  bMin,
  bMax,
}: LabPlaneOptions): Uint8ClampedArray => {
  const data = new Uint8ClampedArray(width * height * RGBA_CHANNEL_COUNT);

  for (let y = 0; y < height; y += 1) {
    const a = mapPointToRange(1 - y / Math.max(1, height - 1), aMin, aMax);

    for (let x = 0; x < width; x += 1) {
      const b = mapPointToRange(x / Math.max(1, width - 1), bMin, bMax);
      const srgb = labToSrgb({ a, b, l: lightness });
      const pixelIndex = (y * width + x) * RGBA_CHANNEL_COUNT;

      data[pixelIndex] = Math.round(clampChannel(srgb.r) * HEX_MAX_CHANNEL);
      data[pixelIndex + 1] = Math.round(clampChannel(srgb.g) * HEX_MAX_CHANNEL);
      data[pixelIndex + 2] = Math.round(clampChannel(srgb.b) * HEX_MAX_CHANNEL);
      data[pixelIndex + 3] = PIXEL_ALPHA_OPAQUE;
    }
  }

  return data;
};

const generateCmykPlaneRgba = ({
  width,
  height,
  cyan,
  key,
}: CmykPlaneOptions): Uint8ClampedArray => {
  const data = new Uint8ClampedArray(width * height * RGBA_CHANNEL_COUNT);

  for (let rowIndex = 0; rowIndex < height; rowIndex += 1) {
    const magenta = mapPointToRange(
      1 - rowIndex / Math.max(1, height - 1),
      CHANNEL_MIN,
      CHANNEL_MAX,
    );

    for (let columnIndex = 0; columnIndex < width; columnIndex += 1) {
      const yellow = mapPointToRange(
        columnIndex / Math.max(1, width - 1),
        CHANNEL_MIN,
        CHANNEL_MAX,
      );
      const srgb = cmykToSrgb({ c: cyan, k: key, m: magenta, y: yellow });
      const pixelIndex = (rowIndex * width + columnIndex) * RGBA_CHANNEL_COUNT;

      data[pixelIndex] = Math.round(clampChannel(srgb.r) * HEX_MAX_CHANNEL);
      data[pixelIndex + 1] = Math.round(clampChannel(srgb.g) * HEX_MAX_CHANNEL);
      data[pixelIndex + 2] = Math.round(clampChannel(srgb.b) * HEX_MAX_CHANNEL);
      data[pixelIndex + 3] = PIXEL_ALPHA_OPAQUE;
    }
  }

  return data;
};

const generateSrgbPlaneRgba = ({ blue, height, width }: SrgbPlaneOptions): Uint8ClampedArray => {
  const data = new Uint8ClampedArray(width * height * RGBA_CHANNEL_COUNT);

  for (let rowIndex = 0; rowIndex < height; rowIndex += 1) {
    const red = mapPointToRange(1 - rowIndex / Math.max(1, height - 1), CHANNEL_MIN, CHANNEL_MAX);

    for (let columnIndex = 0; columnIndex < width; columnIndex += 1) {
      const green = mapPointToRange(columnIndex / Math.max(1, width - 1), CHANNEL_MIN, CHANNEL_MAX);
      const pixelIndex = (rowIndex * width + columnIndex) * RGBA_CHANNEL_COUNT;

      data[pixelIndex] = Math.round(red * HEX_MAX_CHANNEL);
      data[pixelIndex + 1] = Math.round(green * HEX_MAX_CHANNEL);
      data[pixelIndex + 2] = Math.round(clampChannel(blue) * HEX_MAX_CHANNEL);
      data[pixelIndex + 3] = PIXEL_ALPHA_OPAQUE;
    }
  }

  return data;
};

export {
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
};
export type { CmykPlaneOptions, LabPlaneOptions, SrgbPlaneOptions };
