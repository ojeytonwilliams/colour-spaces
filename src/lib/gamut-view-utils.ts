import { isInSrgbGamut } from "./colour-engine.js";
import type { CanonicalColour, LabColor } from "./colour-engine.js";

type LabViewLayerId = "AXIS_FRAME" | "LAB_REFERENCE_BOUNDARY" | "SRGB_HULL";

interface LabAxisDefinition {
  color: string;
  from: LabColor;
  label: string;
  to: LabColor;
}

type CameraKeyAction =
  | "RESET"
  | "ROTATE_DOWN"
  | "ROTATE_LEFT"
  | "ROTATE_RIGHT"
  | "ROTATE_UP"
  | "ZOOM_IN"
  | "ZOOM_OUT";

type GamutViewMode = "CMYK" | "LAB" | "SRGB";

interface KeyboardBindingRow {
  action: string;
  keys: string;
}

interface LabGamutPartition {
  inSrgb: LabColor[];
  outSrgb: LabColor[];
}

interface LabGridClassification {
  inSrgbIndices: number[];
  outSrgbIndices: number[];
}

const LAB_AXIS_SCALE = 100;
const LAB_LIGHTNESS_OFFSET = 1;
const LAB_LIGHTNESS_SCALE = 50;
const SRGB_CUBE_HALF = 0.5;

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

const classifyLabGridCells = (
  points: LabColor[],
  lightnessSlices: number,
  hueSteps: number,
): LabGridClassification => {
  const inSrgb = points.map((p) => isInSrgbGamut(p));
  const inSrgbIndices: number[] = [];
  const outSrgbIndices: number[] = [];

  for (let rowIndex = 0; rowIndex < lightnessSlices - 1; rowIndex += 1) {
    for (let colIndex = 0; colIndex < hueSteps; colIndex += 1) {
      const nextCol = (colIndex + 1) % hueSteps;
      const topLeft = rowIndex * hueSteps + colIndex;
      const topRight = rowIndex * hueSteps + nextCol;
      const bottomLeft = (rowIndex + 1) * hueSteps + colIndex;
      const bottomRight = (rowIndex + 1) * hueSteps + nextCol;

      const allInSrgb =
        (inSrgb[topLeft] ?? false) &&
        (inSrgb[topRight] ?? false) &&
        (inSrgb[bottomLeft] ?? false) &&
        (inSrgb[bottomRight] ?? false);

      if (allInSrgb) {
        inSrgbIndices.push(topLeft, bottomLeft, topRight, topRight, bottomLeft, bottomRight);
      } else {
        outSrgbIndices.push(topLeft, bottomLeft, topRight, topRight, bottomLeft, bottomRight);
      }
    }
  }

  return { inSrgbIndices, outSrgbIndices };
};

const createGridSurfaceIndices = (width: number, height: number): number[] => {
  if (width < 2 || height < 2) {
    return [];
  }

  const indices: number[] = [];

  for (let rowIndex = 0; rowIndex < height - 1; rowIndex += 1) {
    for (let columnIndex = 0; columnIndex < width - 1; columnIndex += 1) {
      const topLeft = rowIndex * width + columnIndex;
      const topRight = topLeft + 1;
      const bottomLeft = topLeft + width;
      const bottomRight = bottomLeft + 1;

      indices.push(topLeft, bottomLeft, topRight, topRight, bottomLeft, bottomRight);
    }
  }

  return indices;
};

const getCameraKeyAction = (key: string): CameraKeyAction | undefined => CAMERA_KEY_ACTIONS[key];

const getKeyboardBindingRows = (): KeyboardBindingRow[] => KEYBOARD_BINDING_ROWS;

const getMarkerPosition = (
  mode: GamutViewMode,
  canonical: CanonicalColour,
): [number, number, number] => {
  if (mode === "SRGB") {
    const { srgb } = canonical;

    return [srgb.r - SRGB_CUBE_HALF, srgb.g - SRGB_CUBE_HALF, srgb.b - SRGB_CUBE_HALF];
  }

  return toLabScenePosition(canonical.lab);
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

const LAB_VIEW_LAYER_IDS: LabViewLayerId[] = ["LAB_REFERENCE_BOUNDARY", "SRGB_HULL", "AXIS_FRAME"];

const getLabAxisDefinitions = (): LabAxisDefinition[] => LAB_AXIS_DEFINITIONS;

const getLabViewLayerIds = (): LabViewLayerId[] => LAB_VIEW_LAYER_IDS;

const toLabScenePosition = (lab: LabColor): [number, number, number] => [
  lab.a / LAB_AXIS_SCALE,
  lab.l / LAB_LIGHTNESS_SCALE - LAB_LIGHTNESS_OFFSET,
  lab.b / LAB_AXIS_SCALE,
];

export {
  classifyLabGridCells,
  createGridSurfaceIndices,
  getCameraKeyAction,
  getKeyboardBindingRows,
  getLabAxisDefinitions,
  getLabViewLayerIds,
  getMarkerPosition,
  partitionByGamut,
  toLabScenePosition,
};
export type {
  CameraKeyAction,
  GamutViewMode,
  KeyboardBindingRow,
  LabAxisDefinition,
  LabGamutPartition,
  LabGridClassification,
  LabViewLayerId,
};
