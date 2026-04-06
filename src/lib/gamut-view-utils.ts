import { hslFromCanonical, isInSrgbGamut } from "./colour-engine.js";
import type { CanonicalColour, HslColor, LabColor } from "./colour-engine.js";

interface LabAxisDefinition {
  color: string;
  from: LabColor;
  label: string;
  to: LabColor;
}

interface SceneAxisDefinition {
  color: string;
  from: [number, number, number];
  label: string;
  to: [number, number, number];
}

type CameraKeyAction =
  | "RESET"
  | "ROTATE_DOWN"
  | "ROTATE_LEFT"
  | "ROTATE_RIGHT"
  | "ROTATE_UP"
  | "ZOOM_IN"
  | "ZOOM_OUT";

type GamutViewMode = "CMYK" | "HSL" | "LAB" | "SRGB";

interface KeyboardBindingRow {
  action: string;
  keys: string;
}

interface LabGamutPartition {
  inSrgb: LabColor[];
  outSrgb: LabColor[];
}

const HSL_CYLINDER_RADIUS = 0.5;
const HSL_DEGREES_TO_RADIANS = Math.PI / 180;
const HSL_HEIGHT_OFFSET = 0.5;
const LAB_AXIS_SCALE = 100;
const LAB_LIGHTNESS_OFFSET = 1;
const LAB_LIGHTNESS_SCALE = 50;
const SRGB_CUBE_HALF = 0.5;
const SRGB_SLICE_SURFACE_EPSILON = 0.001;

const CAMERA_KEY_ACTIONS: Record<string, CameraKeyAction> = {
  "+": "ZOOM_IN",
  "-": "ZOOM_OUT",
  ArrowDown: "ROTATE_DOWN",
  ArrowLeft: "ROTATE_LEFT",
  ArrowRight: "ROTATE_RIGHT",
  ArrowUp: "ROTATE_UP",
  Equal: "ZOOM_IN",
  KeyR: "RESET",
};

const KEYBOARD_BINDING_ROWS: KeyboardBindingRow[] = [
  { action: "Rotate", keys: "Arrow keys" },
  { action: "Zoom in", keys: "+ or =" },
  { action: "Zoom out", keys: "-" },
  { action: "Reset camera", keys: "R" },
];

const partitionByGamut = (points: LabColor[]): LabGamutPartition => {
  const inSrgb: LabColor[] = [];
  const outSrgb: LabColor[] = [];

  for (const point of points) {
    if (isInSrgbGamut(point)) {
      inSrgb.push(point);
    } else {
      outSrgb.push(point);
    }
  }

  return { inSrgb, outSrgb };
};

const getCameraKeyAction = (key: string): CameraKeyAction | undefined => CAMERA_KEY_ACTIONS[key];

const getKeyboardBindingRows = (): KeyboardBindingRow[] => KEYBOARD_BINDING_ROWS;

const toHslScenePosition = (hsl: HslColor): [number, number, number] => {
  const radians = hsl.h * HSL_DEGREES_TO_RADIANS;

  return [
    hsl.s * HSL_CYLINDER_RADIUS * Math.cos(radians),
    hsl.l - HSL_HEIGHT_OFFSET,
    hsl.s * HSL_CYLINDER_RADIUS * Math.sin(radians),
  ];
};

const getMarkerPosition = (
  mode: GamutViewMode,
  canonical: CanonicalColour,
): [number, number, number] => {
  if (mode === "SRGB") {
    const { srgb } = canonical;

    return [srgb.r - SRGB_CUBE_HALF, srgb.g - SRGB_CUBE_HALF, getEmbeddedSrgbSliceZ(srgb.b)];
  }

  if (mode === "HSL") {
    return toHslScenePosition(hslFromCanonical(canonical));
  }

  return toLabScenePosition(canonical.lab);
};

const getEmbeddedSrgbSliceZ = (blue: number): number => {
  const boundedBlue = Math.max(0, Math.min(1, blue));
  const rawZ = boundedBlue - SRGB_CUBE_HALF;

  if (rawZ <= -SRGB_CUBE_HALF) {
    return -SRGB_CUBE_HALF + SRGB_SLICE_SURFACE_EPSILON;
  }

  if (rawZ >= SRGB_CUBE_HALF) {
    return SRGB_CUBE_HALF - SRGB_SLICE_SURFACE_EPSILON;
  }

  return rawZ;
};

const LAB_AXIS_A_RANGE = 100;
const LAB_AXIS_B_RANGE = 100;
const LAB_LIGHTNESS_MID = 50;

const LAB_AXIS_DEFINITIONS: LabAxisDefinition[] = [
  {
    color: "#4ade80",
    from: { a: 0, b: 0, l: 0 },
    label: "L*",
    to: { a: 0, b: 0, l: 100 },
  },
  {
    color: "#f87171",
    from: { a: -LAB_AXIS_A_RANGE, b: 0, l: LAB_LIGHTNESS_MID },
    label: "a*",
    to: { a: LAB_AXIS_A_RANGE, b: 0, l: LAB_LIGHTNESS_MID },
  },
  {
    color: "#60a5fa",
    from: { a: 0, b: -LAB_AXIS_B_RANGE, l: LAB_LIGHTNESS_MID },
    label: "b*",
    to: { a: 0, b: LAB_AXIS_B_RANGE, l: LAB_LIGHTNESS_MID },
  },
];

const getLabAxisDefinitions = (): LabAxisDefinition[] => LAB_AXIS_DEFINITIONS;

const SRGB_BLACK_CORNER: [number, number, number] = [-0.5, -0.5, -0.5];

const RGB_AXIS_DEFINITIONS: SceneAxisDefinition[] = [
  { color: "#f87171", from: SRGB_BLACK_CORNER, label: "R", to: [0.5, -0.5, -0.5] },
  { color: "#4ade80", from: SRGB_BLACK_CORNER, label: "G", to: [-0.5, 0.5, -0.5] },
  { color: "#60a5fa", from: SRGB_BLACK_CORNER, label: "B", to: [-0.5, -0.5, 0.5] },
];

const HSL_AXIS_DEFINITIONS: SceneAxisDefinition[] = [
  { color: "#4ade80", from: [0, -0.5, 0], label: "L", to: [0, 0.5, 0] },
  { color: "#f87171", from: [0, 0, 0], label: "S", to: [0.5, 0, 0] },
];

const getRgbAxisDefinitions = (): SceneAxisDefinition[] => RGB_AXIS_DEFINITIONS;

const getHslAxisDefinitions = (): SceneAxisDefinition[] => HSL_AXIS_DEFINITIONS;

const toLabScenePosition = (lab: LabColor): [number, number, number] => [
  lab.a / LAB_AXIS_SCALE,
  lab.l / LAB_LIGHTNESS_SCALE - LAB_LIGHTNESS_OFFSET,
  lab.b / LAB_AXIS_SCALE,
];

export {
  getCameraKeyAction,
  getEmbeddedSrgbSliceZ,
  getHslAxisDefinitions,
  getKeyboardBindingRows,
  getLabAxisDefinitions,
  getMarkerPosition,
  getRgbAxisDefinitions,
  partitionByGamut,
  toHslScenePosition,
  toLabScenePosition,
};
export type {
  CameraKeyAction,
  GamutViewMode,
  KeyboardBindingRow,
  LabAxisDefinition,
  LabGamutPartition,
  SceneAxisDefinition,
};
