import type { ReactElement } from "react";
import { useStore } from "@nanostores/react";
import { GamutView } from "./gamut-views.js";
import { canonicalStore } from "../lib/colour-store.js";

const SRGB_DESCRIPTION =
  "sRGB is a coordinate system for screens. The unit cube shows the gamut \u2014 the subset of visible colours it can represent.";
const SRGB_TITLE = "sRGB gamut";

const SrgbView = (): ReactElement => {
  const canonical = useStore(canonicalStore);

  return (
    <GamutView
      canonical={canonical}
      description={SRGB_DESCRIPTION}
      mode="SRGB"
      title={SRGB_TITLE}
    />
  );
};

export { SrgbView };
