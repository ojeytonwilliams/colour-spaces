import { useState } from "react";
import type { ReactElement } from "react";
import { useStore } from "@nanostores/react";
import { GamutView } from "./gamut-views.js";
import { canonicalStore } from "../lib/colour-store.js";
import type { GamutViewMode } from "../lib/gamut-view-utils.js";

type ComparisonMode = Extract<GamutViewMode, "CMYK" | "LAB">;

interface ModeDefinition {
  description: string;
  title: string;
}

const MODE_DEFINITIONS: Record<ComparisonMode, ModeDefinition> = {
  CMYK: {
    description:
      "CMYK is a coordinate system for print. K=0 and K=50% slices show the gamut \u2014 the printable colour subset.",
    title: "CMYK K-slices",
  },
  LAB: {
    description:
      "CIE L*a*b* coordinate space. Axes show L* (lightness), a* (green\u2013red), and b* (blue\u2013yellow) directions. The blue hull is the sRGB gamut as a 3D subset within this space.",
    title: "sRGB gamut in L*a*b* coordinates",
  },
};

const ComparisonView = (): ReactElement => {
  const canonical = useStore(canonicalStore);
  const [mode, setMode] = useState<ComparisonMode>("LAB");
  const { description, title } = MODE_DEFINITIONS[mode];

  return (
    <div className="comparison-view">
      <div className="comparison-toggle">
        <button
          className={`comparison-toggle__button${mode === "LAB" ? " comparison-toggle__button--active" : ""}`}
          onClick={() => {
            setMode("LAB");
          }}
          type="button"
        >
          L*a*b*
        </button>
        <button
          className={`comparison-toggle__button${mode === "CMYK" ? " comparison-toggle__button--active" : ""}`}
          onClick={() => {
            setMode("CMYK");
          }}
          type="button"
        >
          CMYK
        </button>
      </div>
      <GamutView
        canonical={canonical}
        description={description}
        key={mode}
        mode={mode}
        title={title}
      />
    </div>
  );
};

export { ComparisonView };
