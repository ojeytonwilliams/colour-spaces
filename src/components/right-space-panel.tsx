import { useState } from "react";
import type { ReactElement } from "react";
import { useStore } from "@nanostores/react";
import { ColourSpacePicker } from "./colour-space-picker.js";
import type { PickerMode } from "./colour-space-picker.js";
import { GamutView } from "./gamut-views.js";
import { canonicalStore } from "../lib/colour-store.js";
import type { GamutViewMode } from "../lib/gamut-view-utils.js";

type RightPanelMode = "CIELAB" | "CMYK";

interface RightModeDefinition {
  description: string;
  pickerMode: Extract<PickerMode, "CMYK" | "LAB">;
  title: string;
  viewMode: Extract<GamutViewMode, "CMYK" | "LAB">;
}

const RIGHT_MODE_DEFINITIONS: Record<RightPanelMode, RightModeDefinition> = {
  CIELAB: {
    description:
      "CIE L*a*b* coordinate space. Axes show L* (lightness), a* (green\u2013red), and b* (blue\u2013yellow) directions. The blue hull is the sRGB gamut as a 3D subset within this space.",
    pickerMode: "LAB",
    title: "sRGB gamut in L*a*b* coordinates",
    viewMode: "LAB",
  },
  CMYK: {
    description:
      "CMYK is a coordinate system for print. K=0 and K=50% slices show the gamut \u2014 the printable colour subset.",
    pickerMode: "CMYK",
    title: "CMYK K-slices",
    viewMode: "CMYK",
  },
};

const RIGHT_PANEL_MODES: RightPanelMode[] = ["CIELAB", "CMYK"];

const RIGHT_PANEL_LABELS: Record<RightPanelMode, string> = {
  CIELAB: "CIELab",
  CMYK: "CMYK",
};

const RightSpacePanel = (): ReactElement => {
  const canonical = useStore(canonicalStore);
  const [mode, setMode] = useState<RightPanelMode>("CIELAB");
  const { description, pickerMode, title, viewMode } = RIGHT_MODE_DEFINITIONS[mode];

  return (
    <div className="right-space-panel">
      <div aria-label="Right space panel mode" className="picker-mode" role="tablist">
        {RIGHT_PANEL_MODES.map((m) => (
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
            {RIGHT_PANEL_LABELS[m]}
          </button>
        ))}
      </div>
      <ColourSpacePicker
        mode={pickerMode}
        onChange={(c) => {
          canonicalStore.set(c);
        }}
        value={canonical}
      />
      <GamutView canonical={canonical} description={description} mode={viewMode} title={title} />
    </div>
  );
};

export { RightSpacePanel };
