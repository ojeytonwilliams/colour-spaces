import { converter, parse } from "culori";

interface CmykColor {
  c: number;
  m: number;
  y: number;
  k: number;
}

interface LabColor {
  l: number;
  a: number;
  b: number;
}

interface SrgbColor {
  r: number;
  g: number;
  b: number;
}

interface CanonicalColour {
  cmyk: CmykColor;
  lab: LabColor;
  source: "CMYK" | "HSL" | "LAB" | "SRGB";
  srgb: SrgbColor;
  srgbClipped: boolean;
  srgbDelta: number;
}

interface HslColor {
  h: number;
  l: number;
  s: number;
}

interface SrgbMappingResult {
  clipped: boolean;
  delta: number;
  inGamut: boolean;
  srgb: SrgbColor;
}

type GamutSpace = "CMYK" | "LAB_VISIBLE" | "SRGB";
type SrgbInput = SrgbColor | string;

const CHANNEL_MAX = 1;
const CHANNEL_MIN = 0;
const DEFAULT_K_SLICE_SAMPLES = 8;
const DEFAULT_SRGB_BOUNDARY_SAMPLES = 8;
const EPSILON = 1e-4;
const HSL_HUE_MAX = 360;
const HSL_HUE_SECTOR = 60;
const LAB_LIGHTNESS_MAX = 100;
const LAB_LIGHTNESS_MIN = 0;
const LAB_VISIBLE_CHROMA_EXPONENT = 0.85;
const LAB_VISIBLE_MAX_CHROMA = 220;
const MIN_SAMPLE_COUNT = 2;

const toLab65 = converter("lab65");
const toLinearRgb = converter("lrgb");
const toRgb = converter("rgb");

const assertFinite = (value: number, channelName: string): number => {
  if (!Number.isFinite(value)) {
    throw new Error(`${channelName} must be a finite number.`);
  }

  return value;
};

const fromParsedRgb = (input: string): SrgbColor => {
  const parsed = parse(input);

  if (parsed === undefined) {
    throw new Error("Invalid sRGB input string.");
  }

  const rgb = toRgb(parsed);

  if (rgb === undefined) {
    throw new Error("Unable to convert input string to sRGB.");
  }

  return {
    b: assertFinite(rgb.b, "b"),
    g: assertFinite(rgb.g, "g"),
    r: assertFinite(rgb.r, "r"),
  };
};

const normalizeSrgbInput = (input: SrgbInput): SrgbColor => {
  if (typeof input === "string") {
    return fromParsedRgb(input);
  }

  return {
    b: assertFinite(input.b, "b"),
    g: assertFinite(input.g, "g"),
    r: assertFinite(input.r, "r"),
  };
};

const normalizeSampleCount = (value: number, label: string): number => {
  const rounded = Math.floor(assertFinite(value, label));

  if (rounded < MIN_SAMPLE_COUNT) {
    throw new Error(`${label} must be at least ${MIN_SAMPLE_COUNT}.`);
  }

  return rounded;
};

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

const isWithinEncodedSrgb = (channel: number): boolean =>
  channel >= CHANNEL_MIN - EPSILON && channel <= CHANNEL_MAX + EPSILON;

const inUnitRange = (value: number): boolean =>
  value >= CHANNEL_MIN - EPSILON && value <= CHANNEL_MAX + EPSILON;

const chromaForVisibleLabLightness = (lightness: number): number => {
  const normalizedLightness = clamp(lightness / LAB_LIGHTNESS_MAX, CHANNEL_MIN, CHANNEL_MAX);
  const bell = Math.sin(Math.PI * normalizedLightness);

  return LAB_VISIBLE_MAX_CHROMA * bell ** LAB_VISIBLE_CHROMA_EXPONENT;
};

const isInLabVisibleGamut = (lab: LabColor): boolean => {
  const inLightnessRange =
    lab.l >= LAB_LIGHTNESS_MIN - EPSILON && lab.l <= LAB_LIGHTNESS_MAX + EPSILON;

  if (!inLightnessRange) {
    return false;
  }

  const chroma = Math.hypot(lab.a, lab.b);
  const maxChroma = chromaForVisibleLabLightness(lab.l);

  return chroma <= maxChroma + EPSILON;
};

const labFromCmyk = (cmyk: CmykColor): LabColor => srgbToLab(cmykToSrgb(cmyk));

const srgbToLab = (input: SrgbInput): LabColor => {
  const srgb = normalizeSrgbInput(input);
  const lab = toLab65({
    b: srgb.b,
    g: srgb.g,
    mode: "rgb",
    r: srgb.r,
  });

  if (lab === undefined) {
    throw new Error("Unable to convert sRGB to CIE L*a*b*.");
  }

  return {
    a: assertFinite(lab.a, "a"),
    b: assertFinite(lab.b, "b"),
    l: assertFinite(lab.l, "l"),
  };
};

const labToSrgb = (lab: LabColor): SrgbColor => {
  const converted = toRgb({
    a: assertFinite(lab.a, "a"),
    b: assertFinite(lab.b, "b"),
    l: assertFinite(lab.l, "l"),
    mode: "lab65",
  });

  if (converted === undefined) {
    throw new Error("Unable to convert CIE L*a*b* to sRGB.");
  }

  return {
    b: assertFinite(converted.b, "b"),
    g: assertFinite(converted.g, "g"),
    r: assertFinite(converted.r, "r"),
  };
};

const clampSrgb = (srgb: SrgbColor): SrgbColor => ({
  b: clamp(srgb.b, CHANNEL_MIN, CHANNEL_MAX),
  g: clamp(srgb.g, CHANNEL_MIN, CHANNEL_MAX),
  r: clamp(srgb.r, CHANNEL_MIN, CHANNEL_MAX),
});

const labToSrgbMapped = (lab: LabColor): SrgbMappingResult => {
  const raw = labToSrgb(lab);
  const inGamut =
    isWithinEncodedSrgb(raw.r) && isWithinEncodedSrgb(raw.g) && isWithinEncodedSrgb(raw.b);

  if (inGamut) {
    return { clipped: false, delta: 0, inGamut: true, srgb: raw };
  }

  const clamped = clampSrgb(raw);
  const clampedLab = srgbToLab(clamped);
  const delta = Math.hypot(lab.l - clampedLab.l, lab.a - clampedLab.a, lab.b - clampedLab.b);

  return { clipped: true, delta, inGamut: false, srgb: clamped };
};

const srgbToCmyk = (input: SrgbInput): CmykColor => {
  const srgb = normalizeSrgbInput(input);
  const linear = toLinearRgb({
    b: srgb.b,
    g: srgb.g,
    mode: "rgb",
    r: srgb.r,
  });

  if (linear === undefined) {
    throw new Error("Unable to convert sRGB to linear RGB.");
  }

  const red = assertFinite(linear.r, "r");
  const green = assertFinite(linear.g, "g");
  const blue = assertFinite(linear.b, "b");
  const key = CHANNEL_MAX - Math.max(red, green, blue);

  if (Math.abs(CHANNEL_MAX - key) <= EPSILON) {
    return { c: 0, k: 1, m: 0, y: 0 };
  }

  const denominator = CHANNEL_MAX - key;

  return {
    c: (CHANNEL_MAX - red - key) / denominator,
    k: key,
    m: (CHANNEL_MAX - green - key) / denominator,
    y: (CHANNEL_MAX - blue - key) / denominator,
  };
};

const cmykToSrgb = (cmyk: CmykColor): SrgbColor => {
  const cyan = assertFinite(cmyk.c, "c");
  const magenta = assertFinite(cmyk.m, "m");
  const yellow = assertFinite(cmyk.y, "y");
  const key = assertFinite(cmyk.k, "k");

  if (!inUnitRange(cyan) || !inUnitRange(magenta) || !inUnitRange(yellow) || !inUnitRange(key)) {
    throw new Error("CMYK channels must be in the [0, 1] range.");
  }

  const linearRed = (CHANNEL_MAX - cyan) * (CHANNEL_MAX - key);
  const linearGreen = (CHANNEL_MAX - magenta) * (CHANNEL_MAX - key);
  const linearBlue = (CHANNEL_MAX - yellow) * (CHANNEL_MAX - key);

  const rgb = toRgb({
    b: linearBlue,
    g: linearGreen,
    mode: "lrgb",
    r: linearRed,
  });

  if (rgb === undefined) {
    throw new Error("Unable to convert CMYK to sRGB.");
  }

  return {
    b: assertFinite(rgb.b, "b"),
    g: assertFinite(rgb.g, "g"),
    r: assertFinite(rgb.r, "r"),
  };
};

const isInSrgbGamut = (lab: LabColor): boolean => {
  const srgb = labToSrgb(lab);

  return isWithinEncodedSrgb(srgb.r) && isWithinEncodedSrgb(srgb.g) && isWithinEncodedSrgb(srgb.b);
};

const isOutOfGamut = (lab: LabColor, target: GamutSpace): boolean => {
  switch (target) {
    case "CMYK": {
      return !isInSrgbGamut(lab);
    }

    case "LAB_VISIBLE": {
      return !isInLabVisibleGamut(lab);
    }

    case "SRGB": {
      return !isInSrgbGamut(lab);
    }

    default: {
      return true;
    }
  }
};

const srgbToHsl = (input: SrgbInput): HslColor => {
  const { b, g, r } = normalizeSrgbInput(input);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;

  if (max - min < EPSILON) {
    return { h: 0, l, s: 0 };
  }

  const d = max - min;
  const s = d / (1 - Math.abs(2 * l - 1));

  let hSector: number;
  if (max === r) {
    hSector = ((g - b) / d + HSL_HUE_MAX / HSL_HUE_SECTOR) % (HSL_HUE_MAX / HSL_HUE_SECTOR);
  } else if (max === g) {
    hSector = (b - r) / d + 2;
  } else {
    hSector = (r - g) / d + 4;
  }

  return { h: hSector * HSL_HUE_SECTOR, l, s };
};

const hslToSrgb = (hsl: HslColor): SrgbColor => {
  const { h, l, s } = hsl;
  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const x = chroma * (1 - Math.abs(((h / HSL_HUE_SECTOR) % 2) - 1));
  const m = l - chroma / 2;

  let r1: number;
  let g1: number;
  let b1: number;

  if (h < HSL_HUE_SECTOR) {
    [r1, g1, b1] = [chroma, x, 0];
  } else if (h < HSL_HUE_SECTOR * 2) {
    [r1, g1, b1] = [x, chroma, 0];
  } else if (h < HSL_HUE_SECTOR * 3) {
    [r1, g1, b1] = [0, chroma, x];
  } else if (h < HSL_HUE_SECTOR * 4) {
    [r1, g1, b1] = [0, x, chroma];
  } else if (h < HSL_HUE_SECTOR * 5) {
    [r1, g1, b1] = [x, 0, chroma];
  } else {
    [r1, g1, b1] = [chroma, 0, x];
  }

  return { b: b1 + m, g: g1 + m, r: r1 + m };
};

const hslFromCanonical = (canonical: CanonicalColour): HslColor => srgbToHsl(canonical.srgb);

const canonicalFromHsl = (hsl: HslColor): CanonicalColour => {
  const srgb = hslToSrgb(hsl);
  const lab = srgbToLab(srgb);

  return {
    cmyk: srgbToCmyk(srgb),
    lab,
    source: "HSL",
    srgb,
    srgbClipped: false,
    srgbDelta: 0,
  };
};

const canonicalFromLab = (lab: LabColor): CanonicalColour => {
  const mapped = labToSrgbMapped(lab);

  return {
    cmyk: srgbToCmyk(mapped.srgb),
    lab,
    source: "LAB",
    srgb: mapped.srgb,
    srgbClipped: mapped.clipped,
    srgbDelta: mapped.delta,
  };
};

const canonicalFromSrgb = (input: SrgbInput): CanonicalColour => {
  const srgb = normalizeSrgbInput(input);
  const lab = srgbToLab(srgb);

  return {
    cmyk: srgbToCmyk(srgb),
    lab,
    source: "SRGB",
    srgb,
    srgbClipped: false,
    srgbDelta: 0,
  };
};

const canonicalFromCmyk = (cmyk: CmykColor): CanonicalColour => {
  const srgb = cmykToSrgb(cmyk);
  const lab = srgbToLab(srgb);

  return {
    cmyk,
    lab,
    source: "CMYK",
    srgb,
    srgbClipped: false,
    srgbDelta: 0,
  };
};

const srgbGamutPoints = (samples = DEFAULT_SRGB_BOUNDARY_SAMPLES): LabColor[] => {
  const sampleCount = normalizeSampleCount(samples, "samples");
  const maxIndex = sampleCount - 1;
  const points: LabColor[] = [];

  for (let redIndex = 0; redIndex < sampleCount; redIndex += 1) {
    const red = redIndex / maxIndex;

    for (let greenIndex = 0; greenIndex < sampleCount; greenIndex += 1) {
      const green = greenIndex / maxIndex;

      for (let blueIndex = 0; blueIndex < sampleCount; blueIndex += 1) {
        const blue = blueIndex / maxIndex;
        const onBoundary =
          redIndex === 0 ||
          redIndex === maxIndex ||
          greenIndex === 0 ||
          greenIndex === maxIndex ||
          blueIndex === 0 ||
          blueIndex === maxIndex;

        if (onBoundary) {
          points.push(srgbToLab({ b: blue, g: green, r: red }));
        }
      }
    }
  }

  return points;
};

const cmykKSlicePoints = (key: number, samples = DEFAULT_K_SLICE_SAMPLES): LabColor[] => {
  const keyValue = assertFinite(key, "k");

  if (!inUnitRange(keyValue)) {
    throw new Error("k must be in the [0, 1] range.");
  }

  const sampleCount = normalizeSampleCount(samples, "samples");
  const maxIndex = sampleCount - 1;
  const points: LabColor[] = [];

  for (let cyanIndex = 0; cyanIndex < sampleCount; cyanIndex += 1) {
    const cyan = cyanIndex / maxIndex;

    for (let magentaIndex = 0; magentaIndex < sampleCount; magentaIndex += 1) {
      const magenta = magentaIndex / maxIndex;

      for (let yellowIndex = 0; yellowIndex < sampleCount; yellowIndex += 1) {
        const yellow = yellowIndex / maxIndex;

        points.push(
          labFromCmyk({
            c: cyan,
            k: keyValue,
            m: magenta,
            y: yellow,
          }),
        );
      }
    }
  }

  return points;
};

export {
  canonicalFromCmyk,
  canonicalFromHsl,
  canonicalFromLab,
  canonicalFromSrgb,
  cmykKSlicePoints,
  cmykToSrgb,
  hslFromCanonical,
  hslToSrgb,
  isInSrgbGamut,
  isOutOfGamut,
  labToSrgb,
  labToSrgbMapped,
  srgbGamutPoints,
  srgbToCmyk,
  srgbToHsl,
  srgbToLab,
};
export type {
  CanonicalColour,
  CmykColor,
  GamutSpace,
  HslColor,
  LabColor,
  SrgbColor,
  SrgbMappingResult,
};
