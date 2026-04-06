import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ChangeEvent, PointerEvent, ReactElement } from "react";
import {
  canonicalFromCmyk,
  canonicalFromHsl,
  canonicalFromLab,
  canonicalFromSrgb,
  hslFromCanonical,
} from "../lib/colour-engine.js";
import type {
  CanonicalColour,
  CmykColor,
  HslColor,
  LabColor,
  SrgbColor,
} from "../lib/colour-engine.js";
import {
  generateCmykPlaneRgba,
  generateHslPlaneRgba,
  generateLabPlaneRgba,
  generateSrgbPlaneRgba,
  mapPointToRange,
} from "../lib/colour-picker-utils.js";

interface CmykPickerProps {
  draft: CmykColor;
  onChange: (cmyk: CmykColor) => void;
}

interface ColourPlaneCanvasProps {
  generateRgba: (width: number, height: number) => Uint8ClampedArray;
  height: number;
  width: number;
}

interface ColourSpacePickerProps {
  defaultMode?: PickerMode;
  onChange: (canonical: CanonicalColour) => void;
  value: CanonicalColour;
}

interface LabPickerProps {
  draft: LabColor;
  onChange: (lab: LabColor) => void;
}

interface PickerAxisProps {
  direction: "x" | "y";
  label: string;
}

interface PickerMarkerProps {
  x: number;
  y: number;
}

interface PlanePoint {
  x: number;
  y: number;
}

interface RangeSliderProps {
  id: string;
  label: string;
  max: number;
  min: number;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  step: number;
  value: number;
}

interface HslPickerProps {
  draft: HslColor;
  onChange: (hsl: HslColor) => void;
}

interface SrgbPickerProps {
  draft: SrgbColor;
  onChange: (srgb: SrgbColor) => void;
}

type PickerMode = "CMYK" | "HSL" | "LAB" | "SRGB";

const CMYK_AXIS_MAX = 1;
const CMYK_AXIS_MIN = 0;
const CMYK_PLANE_HEIGHT = 160;
const CMYK_PLANE_WIDTH = 208;
const HSL_HUE_MAX = 360;
const HSL_HUE_MIN = 0;
const HSL_LIGHTNESS_MAX = 1;
const HSL_LIGHTNESS_MIN = 0;
const HSL_PLANE_HEIGHT = 160;
const HSL_PLANE_WIDTH = 208;
const HSL_SATURATION_MAX = 1;
const HSL_SATURATION_MIN = 0;
const LAB_AXIS_MAX = 127;
const LAB_AXIS_MIN = -128;
const LAB_LIGHTNESS_MAX = 100;
const LAB_LIGHTNESS_MIN = 0;
const LAB_PLANE_HEIGHT = 160;
const LAB_PLANE_WIDTH = 208;
const PICKER_MODES: PickerMode[] = ["SRGB", "HSL", "LAB", "CMYK"];
const SRGB_AXIS_MAX = 1;
const SRGB_AXIS_MIN = 0;
const SRGB_PLANE_HEIGHT = 160;
const SRGB_PLANE_WIDTH = 208;

const clamp = (value: number, min: number, max: number): number =>
  Math.max(min, Math.min(max, value));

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

const useColourDraft = (value: CanonicalColour, mode: PickerMode) => {
  const [cmykDraft, setCmykDraft] = useState<CmykColor>(() => value.cmyk);
  const [hslDraft, setHslDraft] = useState<HslColor>(() => hslFromCanonical(value));
  const [labDraft, setLabDraft] = useState<LabColor>(() => value.lab);
  const [srgbDraft, setSrgbDraft] = useState<SrgbColor>(() => value.srgb);

  useEffect(() => {
    setCmykDraft(value.cmyk);
    setHslDraft(hslFromCanonical(value));
    setLabDraft(value.lab);
    setSrgbDraft(value.srgb);
  }, [mode, value]);

  return { cmykDraft, hslDraft, labDraft, srgbDraft };
};

const ColourPlaneCanvas = ({
  generateRgba,
  height,
  width,
}: ColourPlaneCanvasProps): ReactElement => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useLayoutEffect(() => {
    if (canvasRef.current === null) {
      return;
    }

    const context = canvasRef.current.getContext("2d");

    if (context === null) {
      return;
    }

    const rgba = generateRgba(width, height);
    const imageData = context.createImageData(width, height);

    imageData.data.set(rgba);
    context.putImageData(imageData, 0, 0);
  }, [generateRgba, height, width]);

  return (
    <canvas
      aria-hidden="true"
      className="space-picker-plane__canvas"
      height={height}
      ref={canvasRef}
      width={width}
    />
  );
};

const PickerAxis = ({ direction, label }: PickerAxisProps): ReactElement => (
  <span className={`space-picker-plane__axis-${direction}`}>{label}</span>
);

const PickerMarker = ({ x, y }: PickerMarkerProps): ReactElement => (
  <div className="space-picker-plane__marker" style={{ left: `${x * 100}%`, top: `${y * 100}%` }} />
);

const RangeSlider = ({
  id,
  label,
  max,
  min,
  onChange,
  step,
  value,
}: RangeSliderProps): ReactElement => (
  <label className="space-picker-slider" htmlFor={id}>
    {label}
    <input id={id} max={max} min={min} onChange={onChange} step={step} type="range" value={value} />
  </label>
);

const CmykPicker = ({ draft, onChange }: CmykPickerProps): ReactElement => {
  const generateRgba = useCallback(
    (width: number, height: number) =>
      generateCmykPlaneRgba({ cyan: draft.c, height, key: draft.k, width }),
    [draft.c, draft.k],
  );
  const markerX = mapRangeToPoint(draft.y, CMYK_AXIS_MIN, CMYK_AXIS_MAX);
  const markerY = 1 - mapRangeToPoint(draft.m, CMYK_AXIS_MIN, CMYK_AXIS_MAX);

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
        <ColourPlaneCanvas
          generateRgba={generateRgba}
          height={CMYK_PLANE_HEIGHT}
          width={CMYK_PLANE_WIDTH}
        />
        <PickerMarker x={markerX} y={markerY} />
        <PickerAxis direction="x" label="Y" />
        <PickerAxis direction="y" label="M" />
      </div>
      <RangeSlider
        id="cmyk-cyan"
        label="C"
        max={CMYK_AXIS_MAX}
        min={CMYK_AXIS_MIN}
        onChange={handleSliderChange("c")}
        step={0.01}
        value={draft.c}
      />
      <RangeSlider
        id="cmyk-black"
        label="K"
        max={CMYK_AXIS_MAX}
        min={CMYK_AXIS_MIN}
        onChange={handleSliderChange("k")}
        step={0.01}
        value={draft.k}
      />
    </div>
  );
};

const LabPicker = ({ draft, onChange }: LabPickerProps): ReactElement => {
  const generateRgba = useCallback(
    (width: number, height: number) =>
      generateLabPlaneRgba({
        aMax: LAB_AXIS_MAX,
        aMin: LAB_AXIS_MIN,
        bMax: LAB_AXIS_MAX,
        bMin: LAB_AXIS_MIN,
        height,
        lightness: draft.l,
        width,
      }),
    [draft.l],
  );
  const markerX = mapRangeToPoint(draft.b, LAB_AXIS_MIN, LAB_AXIS_MAX);
  const markerY = 1 - mapRangeToPoint(draft.a, LAB_AXIS_MIN, LAB_AXIS_MAX);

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
        <ColourPlaneCanvas
          generateRgba={generateRgba}
          height={LAB_PLANE_HEIGHT}
          width={LAB_PLANE_WIDTH}
        />
        <PickerMarker x={markerX} y={markerY} />
        <PickerAxis direction="x" label="b*" />
        <PickerAxis direction="y" label="a*" />
      </div>
      <RangeSlider
        id="lab-lightness"
        label="L* (luminosity)"
        max={LAB_LIGHTNESS_MAX}
        min={LAB_LIGHTNESS_MIN}
        onChange={handleLightnessChange}
        step={1}
        value={Math.round(draft.l)}
      />
    </div>
  );
};

const HslPicker = ({ draft, onChange }: HslPickerProps): ReactElement => {
  const generateRgba = useCallback(
    (width: number, height: number) => generateHslPlaneRgba({ height, lightness: draft.l, width }),
    [draft.l],
  );
  const markerX = mapRangeToPoint(draft.h, HSL_HUE_MIN, HSL_HUE_MAX);
  const markerY = 1 - mapRangeToPoint(draft.s, HSL_SATURATION_MIN, HSL_SATURATION_MAX);

  const handlePlanePointer = (event: PointerEvent<HTMLDivElement>): void => {
    const point = getRelativePointerPosition(event);

    onChange({
      h: mapPointToRange(point.x, HSL_HUE_MIN, HSL_HUE_MAX),
      l: draft.l,
      s: mapPointToRange(1 - point.y, HSL_SATURATION_MIN, HSL_SATURATION_MAX),
    });
  };

  const handleLightnessChange = (event: ChangeEvent<HTMLInputElement>): void => {
    onChange({
      h: draft.h,
      l: clamp(Number.parseFloat(event.target.value), HSL_LIGHTNESS_MIN, HSL_LIGHTNESS_MAX),
      s: draft.s,
    });
  };

  const { handlePointerCancel, handlePointerDown, handlePointerMove, handlePointerUp } =
    usePointerHandlers(handlePlanePointer);

  return (
    <div className="space-picker-panel">
      <div
        aria-label="HSL graph"
        className="space-picker-plane space-picker-plane--hsl"
        onPointerCancel={handlePointerCancel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        role="application"
      >
        <ColourPlaneCanvas
          generateRgba={generateRgba}
          height={HSL_PLANE_HEIGHT}
          width={HSL_PLANE_WIDTH}
        />
        <PickerMarker x={markerX} y={markerY} />
        <PickerAxis direction="x" label="H" />
        <PickerAxis direction="y" label="S" />
      </div>
      <RangeSlider
        id="hsl-lightness"
        label="L (lightness)"
        max={HSL_LIGHTNESS_MAX}
        min={HSL_LIGHTNESS_MIN}
        onChange={handleLightnessChange}
        step={0.01}
        value={draft.l}
      />
    </div>
  );
};

const SrgbPicker = ({ draft, onChange }: SrgbPickerProps): ReactElement => {
  const generateRgba = useCallback(
    (width: number, height: number) => generateSrgbPlaneRgba({ blue: draft.b, height, width }),
    [draft.b],
  );
  const markerX = mapRangeToPoint(draft.g, SRGB_AXIS_MIN, SRGB_AXIS_MAX);
  const markerY = 1 - mapRangeToPoint(draft.r, SRGB_AXIS_MIN, SRGB_AXIS_MAX);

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

  const handleBlueChange = (event: ChangeEvent<HTMLInputElement>): void => {
    onChange({
      b: clamp(Number.parseFloat(event.target.value), SRGB_AXIS_MIN, SRGB_AXIS_MAX),
      g: draft.g,
      r: draft.r,
    });
  };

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
        <ColourPlaneCanvas
          generateRgba={generateRgba}
          height={SRGB_PLANE_HEIGHT}
          width={SRGB_PLANE_WIDTH}
        />
        <PickerMarker x={markerX} y={markerY} />
        <PickerAxis direction="x" label="G" />
        <PickerAxis direction="y" label="R" />
      </div>
      <RangeSlider
        id="srgb-blue"
        label="B"
        max={SRGB_AXIS_MAX}
        min={SRGB_AXIS_MIN}
        onChange={handleBlueChange}
        step={0.01}
        value={draft.b}
      />
    </div>
  );
};

const ColourSpacePicker = ({
  defaultMode,
  onChange,
  value,
}: ColourSpacePickerProps): ReactElement => {
  const [mode, setMode] = useState<PickerMode>(defaultMode ?? "SRGB");
  const { cmykDraft, hslDraft, labDraft, srgbDraft } = useColourDraft(value, mode);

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
        <SrgbPicker draft={srgbDraft} onChange={(srgb) => onChange(canonicalFromSrgb(srgb))} />
      ) : null}
      {mode === "HSL" ? (
        <HslPicker draft={hslDraft} onChange={(hsl) => onChange(canonicalFromHsl(hsl))} />
      ) : null}
      {mode === "LAB" ? (
        <LabPicker draft={labDraft} onChange={(lab) => onChange(canonicalFromLab(lab))} />
      ) : null}
      {mode === "CMYK" ? (
        <CmykPicker draft={cmykDraft} onChange={(cmyk) => onChange(canonicalFromCmyk(cmyk))} />
      ) : null}
    </section>
  );
};

export { ColourSpacePicker };
export type { ColourSpacePickerProps, PickerMode };
