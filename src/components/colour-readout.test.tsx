import { render, screen } from "@testing-library/react";
import { canonicalFromSrgb, canonicalFromHsl } from "../lib/colour-engine.js";
import { ColourReadout } from "./colour-readout.js";

const RED_CANONICAL = canonicalFromSrgb({ b: 0, g: 0, r: 1 });
const GREY_CANONICAL = canonicalFromSrgb({ b: 0.5, g: 0.5, r: 0.5 });
const HSL_CANONICAL = canonicalFromHsl({ h: 120, l: 0.4, s: 0.8 });

describe(ColourReadout, () => {
  it("shows a sRGB row", () => {
    render(<ColourReadout canonical={RED_CANONICAL} />);

    expect(screen.getByText("sRGB", { exact: false })).toBeInTheDocument();
  });

  it("shows an HSL row", () => {
    render(<ColourReadout canonical={RED_CANONICAL} />);

    expect(screen.getByText("HSL", { exact: false })).toBeInTheDocument();
  });

  it("shows a L*a*b* row", () => {
    render(<ColourReadout canonical={RED_CANONICAL} />);

    expect(screen.getByText("L*a*b*", { exact: false })).toBeInTheDocument();
  });

  it("shows a CMYK row", () => {
    render(<ColourReadout canonical={RED_CANONICAL} />);

    expect(screen.getByText("CMYK", { exact: false })).toBeInTheDocument();
  });

  it("displays HSL values derived from the canonical sRGB", () => {
    render(<ColourReadout canonical={GREY_CANONICAL} />);

    // Mid-grey: h=0, s=0, l=50%
    expect(screen.getByText(/S\s*0%/)).toBeInTheDocument();
    expect(screen.getByText(/L\s*50%/)).toBeInTheDocument();
  });

  it("shows hue in degrees for a chromatic HSL colour", () => {
    render(<ColourReadout canonical={HSL_CANONICAL} />);

    expect(screen.getByText(/H\s*120°/)).toBeInTheDocument();
  });

  it("does not show a clipped flag on the HSL row", () => {
    render(<ColourReadout canonical={RED_CANONICAL} />);

    // Only the sRGB and CMYK rows can show a clipped flag; find the HSL dt
    // The HSL row should exist but have no warning span
    const hslLabel = screen.getByText("HSL");

    expect(hslLabel.querySelector(".readout-clipped-flag")).toBeNull();
  });
});
