import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ChangeEvent, PointerEvent, ReactElement } from "react";
import { canonicalFromCmyk, canonicalFromLab, canonicalFromSrgb } from "../lib/colour-engine.js";
import type { CanonicalColour, CmykColor, LabColor } from "../lib/colour-engine.js";
import {
  generateCmykPlaneRgba,
  generateLabPlaneRgba,
  generateSrgbPlaneRgba,
} from "../lib/colour-picker-utils.js";

interface ColourSpacePickerProps {
  onChange: (canonical: CanonicalColour) => void;
  value: CanonicalColour;
}

type PickerMode = "CMYK" | "LAB" | "SRGB";

interface PlanePoint {
  x: number;
  y: number;
}

interface LabPlaneCanvasOptions {
  canvas: HTMLCanvasElement;
  lightness: number;
}

interface CmykPlaneCanvasOptions {
  canvas: HTMLCanvasElement;
  cyan: number;
  key: number;
}

const CMYK_AXIS_MAX = 1;
const CMYK_AXIS_MIN = 0;
const SRGB_AXIS_MAX = 1;
const SRGB_AXIS_MIN = 0;
const SRGB_PLANE_HEIGHT = 160;
const SRGB_PLANE_WIDTH = 208;
const LAB_AXIS_MAX = 127;
const LAB_AXIS_MIN = -128;
const LAB_LIGHTNESS_MAX = 100;
const LAB_LIGHTNESS_MIN = 0;
const LAB_PLANE_HEIGHT = 160;
const LAB_PLANE_WIDTH = 208;
const CMYK_PLANE_HEIGHT = 160;
const CMYK_PLANE_WIDTH = 208;
const PICKER_MODES: PickerMode[] = ["SRGB", "LAB", "CMYK"];

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

const mapPointToRange = (point: number, min: number, max: number): number =>
  min + point * (max - min);

const mapRangeToPoint = (value: number, min: number, max: number): number =>
  (clamp(value, min, max) - min) / (max - min);

const getRelativePointerPosition = (event: PointerEvent<HTMLDivElement>): PlanePoint => {
  const rect = event.currentTarget.getBoundingClientRect();
  const x = clamp((event.clientX - rect.left) / rect.width, 0, 1);
  const y = clamp((event.clientY - rect.top) / rect.height, 0, 1);

  return { x, y };
};

const drawLabPlaneCanvas = ({ canvas, lightness }: LabPlaneCanvasOptions): void => {
  const context = canvas.getContext("2d");

  if (context === null) {
    return;
  }

  const rgba = generateLabPlaneRgba({
    aMax: LAB_AXIS_MAX,
    aMin: LAB_AXIS_MIN,
    bMax: LAB_AXIS_MAX,
    bMin: LAB_AXIS_MIN,
    height: LAB_PLANE_HEIGHT,
    lightness,
    width: LAB_PLANE_WIDTH,
  });
  const imageData = context.createImageData(LAB_PLANE_WIDTH, LAB_PLANE_HEIGHT);

  imageData.data.set(rgba);
  context.putImageData(imageData, 0, 0);
};

const drawCmykPlaneCanvas = ({ canvas, cyan, key }: CmykPlaneCanvasOptions): void => {
  const context = canvas.getContext("2d");

  if (context === null) {
    return;
  }

  const rgba = generateCmykPlaneRgba({
    cyan,
    height: CMYK_PLANE_HEIGHT,
    key,
    width: CMYK_PLANE_WIDTH,
  });
  const imageData = context.createImageData(CMYK_PLANE_WIDTH, CMYK_PLANE_HEIGHT);

  imageData.data.set(rgba);
  context.putImageData(imageData, 0, 0);
};

const ColourSpacePicker = ({ onChange, value }: ColourSpacePickerProps): ReactElement => {
  const [mode, setMode] = useState<PickerMode>("SRGB");
  const [labDraft, setLabDraft] = useState<LabColor>(() => value.lab);
  const [cmykDraft, setCmykDraft] = useState<CmykColor>(() => value.cmyk);
  const [srgbDraft, setSrgbDraft] = useState(() => value.srgb);
  const labCanvasRef = useRef<HTMLCanvasElement>(null);
  const cmykCanvasRef = useRef<HTMLCanvasElement>(null);
  const srgbCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (mode !== "LAB") {
      setLabDraft(value.lab);
    }

    if (mode !== "CMYK") {
      setCmykDraft(value.cmyk);
    }

    if (mode !== "SRGB") {
      setSrgbDraft(value.srgb);
    }
  }, [mode, value]);

  useLayoutEffect(() => {
    const canvas = labCanvasRef.current;

    if (canvas === null) {
      return;
    }

    drawLabPlaneCanvas({ canvas, lightness: labDraft.l });
  }, [labDraft.l]);

  useLayoutEffect(() => {
    const canvas = cmykCanvasRef.current;

    if (canvas === null) {
      return;
    }

    drawCmykPlaneCanvas({ canvas, cyan: cmykDraft.c, key: cmykDraft.k });
  }, [cmykDraft.c, cmykDraft.k]);

  useLayoutEffect(() => {
    const canvas = srgbCanvasRef.current;

    if (canvas === null) {
      return;
    }

    const context = canvas.getContext("2d");

    if (context === null) {
      return;
    }

    const rgba = generateSrgbPlaneRgba({
      blue: srgbDraft.b,
      height: SRGB_PLANE_HEIGHT,
      width: SRGB_PLANE_WIDTH,
    });
    const imageData = context.createImageData(SRGB_PLANE_WIDTH, SRGB_PLANE_HEIGHT);

    imageData.data.set(rgba);
    context.putImageData(imageData, 0, 0);
  }, [srgbDraft.b]);

  const handleLabPlanePointer = (event: PointerEvent<HTMLDivElement>): void => {
    const point = getRelativePointerPosition(event);
    const nextLab: LabColor = {
      a: mapPointToRange(1 - point.y, LAB_AXIS_MIN, LAB_AXIS_MAX),
      b: mapPointToRange(point.x, LAB_AXIS_MIN, LAB_AXIS_MAX),
      l: labDraft.l,
    };

    setLabDraft(nextLab);
    onChange(canonicalFromLab(nextLab));
  };

  const handleLabLightnessChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const lightness = Number.parseFloat(event.target.value);
    const nextLab: LabColor = {
      a: labDraft.a,
      b: labDraft.b,
      l: clamp(lightness, LAB_LIGHTNESS_MIN, LAB_LIGHTNESS_MAX),
    };

    setLabDraft(nextLab);
    onChange(canonicalFromLab(nextLab));
  };

  const handleCmykPlanePointer = (event: PointerEvent<HTMLDivElement>): void => {
    const point = getRelativePointerPosition(event);
    const nextCmyk: CmykColor = {
      c: cmykDraft.c,
      k: cmykDraft.k,
      m: mapPointToRange(1 - point.y, CMYK_AXIS_MIN, CMYK_AXIS_MAX),
      y: mapPointToRange(point.x, CMYK_AXIS_MIN, CMYK_AXIS_MAX),
    };

    setCmykDraft(nextCmyk);
    onChange(canonicalFromCmyk(nextCmyk));
  };

  const handleCmykSliderChange =
    (channel: "c" | "k") =>
    (event: ChangeEvent<HTMLInputElement>): void => {
      const nextValue = Number.parseFloat(event.target.value);
      const nextCmyk: CmykColor = {
        c: channel === "c" ? clamp(nextValue, CMYK_AXIS_MIN, CMYK_AXIS_MAX) : cmykDraft.c,
        k: channel === "k" ? clamp(nextValue, CMYK_AXIS_MIN, CMYK_AXIS_MAX) : cmykDraft.k,
        m: cmykDraft.m,
        y: cmykDraft.y,
      };

      setCmykDraft(nextCmyk);
      onChange(canonicalFromCmyk(nextCmyk));
    };

  const renderSrgbPicker = (): ReactElement => {
    const markerLeft = `${mapRangeToPoint(srgbDraft.g, SRGB_AXIS_MIN, SRGB_AXIS_MAX) * 100}%`;
    const markerTop = `${(1 - mapRangeToPoint(srgbDraft.r, SRGB_AXIS_MIN, SRGB_AXIS_MAX)) * 100}%`;

    return (
      <div className="space-picker-panel">
        <div
          aria-label="sRGB graph"
          className="space-picker-plane space-picker-plane--srgb"
          onPointerDown={(event) => {
            const point = getRelativePointerPosition(event);
            const nextSrgb = {
              b: srgbDraft.b,
              g: mapPointToRange(point.x, SRGB_AXIS_MIN, SRGB_AXIS_MAX),
              r: mapPointToRange(1 - point.y, SRGB_AXIS_MIN, SRGB_AXIS_MAX),
            };

            setSrgbDraft(nextSrgb);
            onChange(canonicalFromSrgb(nextSrgb));
          }}
          onPointerMove={(event) => {
            if (event.buttons > 0) {
              const point = getRelativePointerPosition(event);
              const nextSrgb = {
                b: srgbDraft.b,
                g: mapPointToRange(point.x, SRGB_AXIS_MIN, SRGB_AXIS_MAX),
                r: mapPointToRange(1 - point.y, SRGB_AXIS_MIN, SRGB_AXIS_MAX),
              };

              setSrgbDraft(nextSrgb);
              onChange(canonicalFromSrgb(nextSrgb));
            }
          }}
          role="application"
        >
          <canvas
            aria-hidden="true"
            className="space-picker-plane__canvas"
            height={SRGB_PLANE_HEIGHT}
            ref={(canvas) => {
              srgbCanvasRef.current = canvas;

              if (canvas !== null) {
                const context = canvas.getContext("2d");

                if (context !== null) {
                  const rgba = generateSrgbPlaneRgba({
                    blue: srgbDraft.b,
                    height: SRGB_PLANE_HEIGHT,
                    width: SRGB_PLANE_WIDTH,
                  });
                  const imageData = context.createImageData(SRGB_PLANE_WIDTH, SRGB_PLANE_HEIGHT);

                  imageData.data.set(rgba);
                  context.putImageData(imageData, 0, 0);
                }
              }
            }}
            width={SRGB_PLANE_WIDTH}
          />
          <div
            className="space-picker-plane__marker"
            style={{ left: markerLeft, top: markerTop }}
          />
          <span className="space-picker-plane__axis-x">G</span>
          <span className="space-picker-plane__axis-y">R</span>
        </div>
        <label className="space-picker-slider" htmlFor="srgb-blue">
          B
          <input
            id="srgb-blue"
            max={SRGB_AXIS_MAX}
            min={SRGB_AXIS_MIN}
            onChange={(event) => {
              const nextSrgb = {
                b: clamp(Number.parseFloat(event.target.value), SRGB_AXIS_MIN, SRGB_AXIS_MAX),
                g: srgbDraft.g,
                r: srgbDraft.r,
              };

              setSrgbDraft(nextSrgb);
              onChange(canonicalFromSrgb(nextSrgb));
            }}
            step={0.01}
            type="range"
            value={srgbDraft.b}
          />
        </label>
      </div>
    );
  };

  const renderLabPicker = (): ReactElement => {
    const markerLeft = `${mapRangeToPoint(labDraft.b, LAB_AXIS_MIN, LAB_AXIS_MAX) * 100}%`;
    const markerTop = `${(1 - mapRangeToPoint(labDraft.a, LAB_AXIS_MIN, LAB_AXIS_MAX)) * 100}%`;

    return (
      <div className="space-picker-panel">
        <div
          aria-label="CIE L*a*b* graph"
          className="space-picker-plane space-picker-plane--lab"
          onPointerDown={handleLabPlanePointer}
          onPointerMove={(event) => {
            if (event.buttons > 0) {
              handleLabPlanePointer(event);
            }
          }}
          role="application"
        >
          <canvas
            aria-hidden="true"
            className="space-picker-plane__canvas"
            height={LAB_PLANE_HEIGHT}
            ref={(canvas) => {
              labCanvasRef.current = canvas;

              if (canvas !== null) {
                drawLabPlaneCanvas({ canvas, lightness: labDraft.l });
              }
            }}
            width={LAB_PLANE_WIDTH}
          />
          <div
            className="space-picker-plane__marker"
            style={{ left: markerLeft, top: markerTop }}
          />
          <span className="space-picker-plane__axis-x">b*</span>
          <span className="space-picker-plane__axis-y">a*</span>
        </div>
        <label className="space-picker-slider" htmlFor="lab-lightness">
          L* (luminosity)
          <input
            id="lab-lightness"
            max={LAB_LIGHTNESS_MAX}
            min={LAB_LIGHTNESS_MIN}
            onChange={handleLabLightnessChange}
            step={1}
            type="range"
            value={Math.round(labDraft.l)}
          />
        </label>
      </div>
    );
  };

  const renderCmykPicker = (): ReactElement => {
    const markerLeft = `${mapRangeToPoint(cmykDraft.y, CMYK_AXIS_MIN, CMYK_AXIS_MAX) * 100}%`;
    const markerTop = `${(1 - mapRangeToPoint(cmykDraft.m, CMYK_AXIS_MIN, CMYK_AXIS_MAX)) * 100}%`;

    return (
      <div className="space-picker-panel">
        <div
          aria-label="CMYK graph"
          className="space-picker-plane space-picker-plane--cmyk"
          onPointerDown={handleCmykPlanePointer}
          onPointerMove={(event) => {
            if (event.buttons > 0) {
              handleCmykPlanePointer(event);
            }
          }}
          role="application"
        >
          <canvas
            aria-hidden="true"
            className="space-picker-plane__canvas"
            height={CMYK_PLANE_HEIGHT}
            ref={(canvas) => {
              cmykCanvasRef.current = canvas;

              if (canvas !== null) {
                drawCmykPlaneCanvas({ canvas, cyan: cmykDraft.c, key: cmykDraft.k });
              }
            }}
            width={CMYK_PLANE_WIDTH}
          />
          <div
            className="space-picker-plane__marker"
            style={{ left: markerLeft, top: markerTop }}
          />
          <span className="space-picker-plane__axis-x">Y</span>
          <span className="space-picker-plane__axis-y">M</span>
        </div>
        <label className="space-picker-slider" htmlFor="cmyk-cyan">
          C
          <input
            id="cmyk-cyan"
            max={CMYK_AXIS_MAX}
            min={CMYK_AXIS_MIN}
            onChange={handleCmykSliderChange("c")}
            step={0.01}
            type="range"
            value={cmykDraft.c}
          />
        </label>
        <label className="space-picker-slider" htmlFor="cmyk-black">
          K
          <input
            id="cmyk-black"
            max={CMYK_AXIS_MAX}
            min={CMYK_AXIS_MIN}
            onChange={handleCmykSliderChange("k")}
            step={0.01}
            type="range"
            value={cmykDraft.k}
          />
        </label>
      </div>
    );
  };

  return (
    <section className="colour-space-picker">
      <div aria-label="Colour space picker mode" className="picker-mode" role="tablist">
        {PICKER_MODES.map((pickerMode) => (
          <button
            aria-selected={mode === pickerMode}
            className={
              mode === pickerMode
                ? "picker-mode__button picker-mode__button--active"
                : "picker-mode__button"
            }
            key={pickerMode}
            onClick={() => {
              if (pickerMode === "LAB") {
                setLabDraft(value.lab);
              }

              if (pickerMode === "CMYK") {
                setCmykDraft(value.cmyk);
              }

              setMode(pickerMode);
            }}
            role="tab"
            type="button"
          >
            {pickerMode}
          </button>
        ))}
      </div>
      {mode === "SRGB" ? renderSrgbPicker() : null}
      {mode === "LAB" ? renderLabPicker() : null}
      {mode === "CMYK" ? renderCmykPicker() : null}
    </section>
  );
};

export { ColourSpacePicker };
export type { ColourSpacePickerProps, PickerMode };
