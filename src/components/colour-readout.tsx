import { srgbToCmyk, srgbToLab } from "../lib/colour-engine.js";
import type { ReactElement } from "react";

interface ColourReadoutProps {
  hex: string;
}

const DECIMAL_PLACES = 1;
const HEX_RADIX = 16;
const PERCENT_SCALE = 100;

const ColourReadout = ({ hex }: ColourReadoutProps): ReactElement => {
  const lab = srgbToLab(hex);
  const cmyk = srgbToCmyk(hex);
  const r = parseInt(hex.slice(1, 3), HEX_RADIX);
  const g = parseInt(hex.slice(3, 5), HEX_RADIX);
  const b = parseInt(hex.slice(5, 7), HEX_RADIX);

  return (
    <dl className="colour-readout">
      <div className="colour-readout__group">
        <dt>sRGB</dt>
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
