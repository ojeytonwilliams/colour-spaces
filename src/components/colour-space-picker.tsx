import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ChangeEvent, PointerEvent, ReactElement } from "react";
import { canonicalFromCmyk, canonicalFromLab, canonicalFromSrgb } from "../lib/colour-engine.js";
import type { CanonicalColour, CmykColor, LabColor, SrgbColor } from "../lib/colour-engine.js";
import {
  generateCmykPlaneRgba,
  generateLabPlaneRgba,
  generateSrgbPlaneRgba,
} from "../lib/colour-picker-utils.js";

interface CmykPickerProps {
  draft: CmykColor;
  onChange: (cmyk: CmykColor) => void;
}

interface CmykPlaneCanvasOptions {
  canvas: HTMLCanvasElement;
  cyan: number;
  key: number;
}

interface ColourSpacePickerProps {
  onChange: (canonical: CanonicalColour) => void;
  value: CanonicalColour;
}

interface LabPickerProps {
  draft: LabColor;
  onChange: (lab: LabColor) => void;
}

interface LabPlaneCanvasOptions {
  canvas: HTMLCanvasElement;
  lightness: number;
}

interface PlanePoint {
  x: number;
  y: number;
}

interface SrgbPickerProps {
  draft: SrgbColor;
  onChange: (srgb: SrgbColor) => void;
}

interface SrgbPlaneCanvasOptions {
  blue: number;
  canvas: HTMLCanvasElement;
}

type PickerMode = "CMYK" | "LAB" | "SRGB";

const CMYK_AXIS_MAX = 1;
const CMYK_AXIS_MIN = 0;
const CMYK_PLANE_HEIGHT = 160;
const CMYK_PLANE_WIDTH = 208;
const LAB_AXIS_MAX = 127;
const LAB_AXIS_MIN = -128;
const LAB_LIGHTNESS_MAX = 100;
const LAB_LIGHTNESS_MIN = 0;
const LAB_PLANE_HEIGHT = 160;
const LAB_PLANE_WIDTH = 208;
const PICKER_MODES: PickerMode[] = ["SRGB", "LAB", "CMYK"];
const SRGB_AXIS_MAX = 1;
const SRGB_AXIS_MIN = 0;
const SRGB_PLANE_HEIGHT = 160;
const SRGB_PLANE_WIDTH = 208;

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

const usePointerHandlers = (handler: (event: PointerEvent<HTMLDivElement>) => void) => {
  const isDragging = useRef(false);

  return {
    handlePointerCancel: (event: PointerEvent<HTMLDivElement>): void => {
      isDragging.current = false;
      event.currentTarget.releasePointerCapture(event.pointerId);
    },
    handlePointerDown: (event: PointerEvent<HTMLDivElement>): void => {
      isDragging.current = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      handler(event);
    },
    handlePointerMove: (event: PointerEvent<HTMLDivElement>): void => {
      if (isDragging.current) {
        handler(event);
      }
    },
    handlePointerUp: (event: PointerEvent<HTMLDivElement>): void => {
      isDragging.current = false;
      event.currentTarget.releasePointerCapture(event.pointerId);
    },
  };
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

const drawSrgbPlaneCanvas = ({ blue, canvas }: SrgbPlaneCanvasOptions): void => {
  const context = canvas.getContext("2d");

  if (context === null) {
    return;
  }

  const rgba = generateSrgbPlaneRgba({ blue, height: SRGB_PLANE_HEIGHT, width: SRGB_PLANE_WIDTH });
  const imageData = context.createImageData(SRGB_PLANE_WIDTH, SRGB_PLANE_HEIGHT);

  imageData.data.set(rgba);
  context.putImageData(imageData, 0, 0);
};

const useColourDraft = (value: CanonicalColour, mode: PickerMode) => {
  const [cmykDraft, setCmykDraft] = useState<CmykColor>(() => value.cmyk);
  const [labDraft, setLabDraft] = useState<LabColor>(() => value.lab);
  const [srgbDraft, setSrgbDraft] = useState<SrgbColor>(() => value.srgb);

  useEffect(() => {
    if (mode !== "CMYK") {
      setCmykDraft(value.cmyk);
    }

    if (mode !== "LAB") {
      setLabDraft(value.lab);
    }

    if (mode !== "SRGB") {
      setSrgbDraft(value.srgb);
    }
  }, [mode, value]);

  return { cmykDraft, labDraft, setCmykDraft, setLabDraft, setSrgbDraft, srgbDraft };
};

const CmykPicker = ({ draft, onChange }: CmykPickerProps): ReactElement => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const markerLeft = `${mapRangeToPoint(draft.y, CMYK_AXIS_MIN, CMYK_AXIS_MAX) * 100}%`;
  const markerTop = `${(1 - mapRangeToPoint(draft.m, CMYK_AXIS_MIN, CMYK_AXIS_MAX)) * 100}%`;

  useLayoutEffect(() => {
    if (canvasRef.current !== null) {
      drawCmykPlaneCanvas({ canvas: canvasRef.current, cyan: draft.c, key: draft.k });
    }
  }, [draft.c, draft.k]);

  const handlePlanePointer = (event: PointerEvent<HTMLDivElement>): void => {
    const point = getRelativePointerPosition(event);

    onChange({
      c: draft.c,
      k: draft.k,
      m: mapPointToRange(1 - point.y, CMYK_AXIS_MIN, CMYK_AXIS_MAX),
      y: mapPointToRange(point.x, CMYK_AXIS_MIN, CMYK_AXIS_MAX),
    });
  };

  const handleSliderChange =
    (channel: "c" | "k") =>
    (event: ChangeEvent<HTMLInputElement>): void => {
      const nextValue = Number.parseFloat(event.target.value);

      onChange({
        c: channel === "c" ? clamp(nextValue, CMYK_AXIS_MIN, CMYK_AXIS_MAX) : draft.c,
        k: channel === "k" ? clamp(nextValue, CMYK_AXIS_MIN, CMYK_AXIS_MAX) : draft.k,
        m: draft.m,
        y: draft.y,
      });
    };

  const { handlePointerCancel, handlePointerDown, handlePointerMove, handlePointerUp } =
    usePointerHandlers(handlePlanePointer);

  return (
    <div className="space-picker-panel">
      <div
        aria-label="CMYK graph"
        className="space-picker-plane space-picker-plane--cmyk"
        onPointerCancel={handlePointerCancel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        role="application"
      >
        <canvas
          aria-hidden="true"
          className="space-picker-plane__canvas"
          height={CMYK_PLANE_HEIGHT}
          ref={canvasRef}
          width={CMYK_PLANE_WIDTH}
        />
        <div className="space-picker-plane__marker" style={{ left: markerLeft, top: markerTop }} />
        <span className="space-picker-plane__axis-x">Y</span>
        <span className="space-picker-plane__axis-y">M</span>
      </div>
      <label className="space-picker-slider" htmlFor="cmyk-cyan">
        C
        <input
          id="cmyk-cyan"
          max={CMYK_AXIS_MAX}
          min={CMYK_AXIS_MIN}
          onChange={handleSliderChange("c")}
          step={0.01}
          type="range"
          value={draft.c}
        />
      </label>
      <label className="space-picker-slider" htmlFor="cmyk-black">
        K
        <input
          id="cmyk-black"
          max={CMYK_AXIS_MAX}
          min={CMYK_AXIS_MIN}
          onChange={handleSliderChange("k")}
          step={0.01}
          type="range"
          value={draft.k}
        />
      </label>
    </div>
  );
};

const LabPicker = ({ draft, onChange }: LabPickerProps): ReactElement => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const markerLeft = `${mapRangeToPoint(draft.b, LAB_AXIS_MIN, LAB_AXIS_MAX) * 100}%`;
  const markerTop = `${(1 - mapRangeToPoint(draft.a, LAB_AXIS_MIN, LAB_AXIS_MAX)) * 100}%`;

  useLayoutEffect(() => {
    if (canvasRef.current !== null) {
      drawLabPlaneCanvas({ canvas: canvasRef.current, lightness: draft.l });
    }
  }, [draft.l]);

  const handlePlanePointer = (event: PointerEvent<HTMLDivElement>): void => {
    const point = getRelativePointerPosition(event);

    onChange({
      a: mapPointToRange(1 - point.y, LAB_AXIS_MIN, LAB_AXIS_MAX),
      b: mapPointToRange(point.x, LAB_AXIS_MIN, LAB_AXIS_MAX),
      l: draft.l,
    });
  };

  const handleLightnessChange = (event: ChangeEvent<HTMLInputElement>): void => {
    const lightness = Number.parseFloat(event.target.value);

    onChange({
      a: draft.a,
      b: draft.b,
      l: clamp(lightness, LAB_LIGHTNESS_MIN, LAB_LIGHTNESS_MAX),
    });
  };

  const { handlePointerCancel, handlePointerDown, handlePointerMove, handlePointerUp } =
    usePointerHandlers(handlePlanePointer);

  return (
    <div className="space-picker-panel">
      <div
        aria-label="CIE L*a*b* graph"
        className="space-picker-plane space-picker-plane--lab"
        onPointerCancel={handlePointerCancel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        role="application"
      >
        <canvas
          aria-hidden="true"
          className="space-picker-plane__canvas"
          height={LAB_PLANE_HEIGHT}
          ref={canvasRef}
          width={LAB_PLANE_WIDTH}
        />
        <div className="space-picker-plane__marker" style={{ left: markerLeft, top: markerTop }} />
        <span className="space-picker-plane__axis-x">b*</span>
        <span className="space-picker-plane__axis-y">a*</span>
      </div>
      <label className="space-picker-slider" htmlFor="lab-lightness">
        L* (luminosity)
        <input
          id="lab-lightness"
          max={LAB_LIGHTNESS_MAX}
          min={LAB_LIGHTNESS_MIN}
          onChange={handleLightnessChange}
          step={1}
          type="range"
          value={Math.round(draft.l)}
        />
      </label>
    </div>
  );
};

const SrgbPicker = ({ draft, onChange }: SrgbPickerProps): ReactElement => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const markerLeft = `${mapRangeToPoint(draft.g, SRGB_AXIS_MIN, SRGB_AXIS_MAX) * 100}%`;
  const markerTop = `${(1 - mapRangeToPoint(draft.r, SRGB_AXIS_MIN, SRGB_AXIS_MAX)) * 100}%`;

  useLayoutEffect(() => {
    if (canvasRef.current !== null) {
      drawSrgbPlaneCanvas({ blue: draft.b, canvas: canvasRef.current });
    }
  }, [draft.b]);

  const handlePlanePointer = (event: PointerEvent<HTMLDivElement>): void => {
    const point = getRelativePointerPosition(event);

    onChange({
      b: draft.b,
      g: mapPointToRange(point.x, SRGB_AXIS_MIN, SRGB_AXIS_MAX),
      r: mapPointToRange(1 - point.y, SRGB_AXIS_MIN, SRGB_AXIS_MAX),
    });
  };

  const { handlePointerCancel, handlePointerDown, handlePointerMove, handlePointerUp } =
    usePointerHandlers(handlePlanePointer);

  return (
    <div className="space-picker-panel">
      <div
        aria-label="sRGB graph"
        className="space-picker-plane space-picker-plane--srgb"
        onPointerCancel={handlePointerCancel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        role="application"
      >
        <canvas
          aria-hidden="true"
          className="space-picker-plane__canvas"
          height={SRGB_PLANE_HEIGHT}
          ref={canvasRef}
          width={SRGB_PLANE_WIDTH}
        />
        <div className="space-picker-plane__marker" style={{ left: markerLeft, top: markerTop }} />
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
            onChange({
              b: clamp(Number.parseFloat(event.target.value), SRGB_AXIS_MIN, SRGB_AXIS_MAX),
              g: draft.g,
              r: draft.r,
            });
          }}
          step={0.01}
          type="range"
          value={draft.b}
        />
      </label>
    </div>
  );
};

const ColourSpacePicker = ({ onChange, value }: ColourSpacePickerProps): ReactElement => {
  const [mode, setMode] = useState<PickerMode>("SRGB");
  const { cmykDraft, labDraft, setCmykDraft, setLabDraft, setSrgbDraft, srgbDraft } =
    useColourDraft(value, mode);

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
            onClick={() => setMode(pickerMode)}
            role="tab"
            type="button"
          >
            {pickerMode}
          </button>
        ))}
      </div>
      {mode === "SRGB" ? (
        <SrgbPicker
          draft={srgbDraft}
          onChange={(srgb) => {
            setSrgbDraft(srgb);
            onChange(canonicalFromSrgb(srgb));
          }}
        />
      ) : null}
      {mode === "LAB" ? (
        <LabPicker
          draft={labDraft}
          onChange={(lab) => {
            setLabDraft(lab);
            onChange(canonicalFromLab(lab));
          }}
        />
      ) : null}
      {mode === "CMYK" ? (
        <CmykPicker
          draft={cmykDraft}
          onChange={(cmyk) => {
            setCmykDraft(cmyk);
            onChange(canonicalFromCmyk(cmyk));
          }}
        />
      ) : null}
    </section>
  );
};

export { ColourSpacePicker };
export type { ColourSpacePickerProps, PickerMode };
