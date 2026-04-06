import { useState } from "react";
import type { ReactElement } from "react";
import { useStore } from "@nanostores/react";
import { hslFromCanonical } from "../lib/colour-engine.js";
import { canonicalStore } from "../lib/colour-store.js";
import type { GamutViewMode } from "../lib/gamut-view-utils.js";
import { ColourSpacePicker } from "./colour-space-picker.js";
import type { PickerMode } from "./colour-space-picker.js";
import { GamutView } from "./gamut-views.js";

type LeftPanelMode = "HSL" | "RGB";

interface LeftModeDefinition {
  description: string;
  pickerMode: Extract<PickerMode, "HSL" | "SRGB">;
  title: string;
  viewMode: Extract<GamutViewMode, "HSL" | "SRGB">;
}

const LEFT_MODE_DEFINITIONS: Record<LeftPanelMode, LeftModeDefinition> = {
  HSL: {
    description:
      "HSL is a cylindrical re-parameterisation of sRGB. Hue maps to angle, saturation to radial distance, and lightness to height.",
    pickerMode: "HSL",
    title: "HSL cylinder",
    viewMode: "HSL",
  },
  RGB: {
    description:
      "sRGB is a coordinate system for screens. The unit cube shows the gamut \u2014 the subset of visible colours it can represent.",
    pickerMode: "SRGB",
    title: "sRGB gamut",
    viewMode: "SRGB",
  },
};

const LEFT_PANEL_MODES: LeftPanelMode[] = ["RGB", "HSL"];

const LeftSpacePanel = (): ReactElement => {
  const canonical = useStore(canonicalStore);
  const [mode, setMode] = useState<LeftPanelMode>("RGB");
  const [showSlice, setShowSlice] = useState(false);
  const { description, pickerMode, title, viewMode } = LEFT_MODE_DEFINITIONS[mode];
  const sliceValue = mode === "RGB" ? canonical.srgb.b : hslFromCanonical(canonical).l;

  return (
    <div className="left-space-panel">
      <div aria-label="Left space panel mode" className="picker-mode" role="tablist">
        {LEFT_PANEL_MODES.map((m) => (
          <button
            aria-selected={mode === m}
            className={`picker-mode__button${mode === m ? " picker-mode__button--active" : ""}`}
            key={m}
            onClick={() => {
              setMode(m);
            }}
            role="tab"
            type="button"
          >
            {m}
          </button>
        ))}
      </div>
      <button
        aria-pressed={showSlice}
        className={`picker-mode__button${showSlice ? " picker-mode__button--active" : ""}`}
        onClick={() => {
          setShowSlice((prev) => !prev);
        }}
        type="button"
      >
        Embed slice
      </button>
      <ColourSpacePicker
        mode={pickerMode}
        onChange={(c) => {
          canonicalStore.set(c);
        }}
        value={canonical}
      />
      <GamutView
        canonical={canonical}
        description={description}
        mode={viewMode}
        showSlice={showSlice}
        sliceValue={sliceValue}
        title={title}
      />
    </div>
  );
};

export { LeftSpacePanel };
