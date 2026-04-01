import type { ReactElement } from "react";
import type { CanonicalColour } from "../lib/colour-engine.js";

interface ColourReadoutProps {
  canonical: CanonicalColour;
}

const DECIMAL_PLACES = 1;
const PERCENT_SCALE = 100;
const RGB_CHANNEL_MAX = 255;

const ColourReadout = ({ canonical }: ColourReadoutProps): ReactElement => {
  const { lab, cmyk, srgb } = canonical;
  const r = Math.round(srgb.r * RGB_CHANNEL_MAX);
  const g = Math.round(srgb.g * RGB_CHANNEL_MAX);
  const b = Math.round(srgb.b * RGB_CHANNEL_MAX);

  return (
    <dl className="colour-readout">
      <div className="colour-readout__group">
        <dt>
          sRGB
          {canonical.srgbClipped ? (
            <span aria-label="mapped from outside sRGB gamut" className="readout-clipped-flag">
              {" "}
              ⚠ mapped
            </span>
          ) : null}
        </dt>
        <dd>
          R {r} G {g} B {b}
        </dd>
      </div>
      <div className="colour-readout__group">
        <dt>L*a*b*</dt>
        <dd>
          L* {lab.l.toFixed(DECIMAL_PLACES)} a* {lab.a.toFixed(DECIMAL_PLACES)} b*{" "}
          {lab.b.toFixed(DECIMAL_PLACES)}
        </dd>
      </div>
      <div className="colour-readout__group">
        <dt>CMYK</dt>
        <dd>
          C {Math.round(cmyk.c * PERCENT_SCALE)}% M {Math.round(cmyk.m * PERCENT_SCALE)}% Y{" "}
          {Math.round(cmyk.y * PERCENT_SCALE)}% K {Math.round(cmyk.k * PERCENT_SCALE)}%
        </dd>
      </div>
    </dl>
  );
};

export { ColourReadout };
export type { ColourReadoutProps };
