import { useRef, useState } from "react";
import type { ReactElement } from "react";
import { useStore } from "@nanostores/react";
import { ColourReadout } from "./colour-readout.js";
import { ColourSpacePicker } from "./colour-space-picker.js";
import { InfoPanel } from "./info-panel.js";
import { canonicalStore } from "../lib/colour-store.js";

const ColourControls = (): ReactElement => {
  const canonical = useStore(canonicalStore);
  const [isPanelOpen, setIsPanelOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  const closePanel = (): void => {
    setIsPanelOpen(false);
    toggleRef.current?.focus();
  };

  return (
    <div>
      <div className="gamut-controls">
        <ColourSpacePicker
          onChange={(c) => {
            canonicalStore.set(c);
          }}
          value={canonical}
        />
        <ColourReadout canonical={canonical} />
        <button
          aria-controls="info-panel"
          aria-expanded={isPanelOpen}
          className="panel-toggle"
          onClick={() => {
            setIsPanelOpen(true);
          }}
          ref={toggleRef}
          type="button"
        >
          Colour theory
        </button>
      </div>
      <p className="gamut-explainer">
        Each colour space is a coordinate system; its gamut is the subset of visible colours it can
        represent. A colour selected in one space may fall outside another&apos;s gamut, so values
        are mapped to the nearest representable point.
      </p>
      <InfoPanel isOpen={isPanelOpen} onClose={closePanel} />
    </div>
  );
};

export { ColourControls };
