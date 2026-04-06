import { fireEvent, render, screen } from "@testing-library/react";
import { canonicalFromSrgb, hslFromCanonical } from "../lib/colour-engine.js";
import type { CanonicalColour } from "../lib/colour-engine.js";
import { ColourSpacePicker } from "./colour-space-picker.js";
import type { PickerMode } from "./colour-space-picker.js";

// A mid-tone red — all three spaces have non-trivial coordinates.
const DEFAULT_VALUE = canonicalFromSrgb({ b: 0.2, g: 0.2, r: 0.9 });

const MOCK_RECT: DOMRect = {
  bottom: 100,
  height: 100,
  left: 0,
  right: 100,
  toJSON: vi.fn(),
  top: 0,
  width: 100,
  x: 0,
  y: 0,
};

type OnChange = (canonical: CanonicalColour) => void;

const makeMock = () => vi.fn<OnChange>();

const renderPicker = (mode: PickerMode = "SRGB", onChange: OnChange = () => {}) =>
  render(<ColourSpacePicker mode={mode} onChange={onChange} value={DEFAULT_VALUE} />);

describe(ColourSpacePicker, () => {
  // ── Mode rendering ────────────────────────────────────────────────────────

  it("shows the sRGB graph in SRGB mode", () => {
    renderPicker("SRGB");

    expect(screen.getByRole("application", { name: "sRGB graph" })).toBeInTheDocument();
  });

  it("shows the L*a*b* graph in LAB mode", () => {
    renderPicker("LAB");

    expect(screen.getByRole("application", { name: "CIE L*a*b* graph" })).toBeInTheDocument();
  });

  it("shows the CMYK graph in CMYK mode", () => {
    renderPicker("CMYK");

    expect(screen.getByRole("application", { name: "CMYK graph" })).toBeInTheDocument();
  });

  it("shows the HSL graph in HSL mode", () => {
    renderPicker("HSL");

    expect(screen.getByRole("application", { name: "HSL graph" })).toBeInTheDocument();
  });

  // ── sRGB slider ───────────────────────────────────────────────────────────

  it("calls onChange with updated blue channel when the B slider changes", () => {
    const onChange = makeMock();
    renderPicker("SRGB", onChange);

    fireEvent.change(screen.getByRole("slider", { name: "B" }), { target: { value: "0.5" } });

    expect(onChange.mock.lastCall![0].srgb.b).toBe(0.5);
  });

  // ── LAB slider ────────────────────────────────────────────────────────────

  it("calls onChange with updated lightness when the L* slider changes", () => {
    const onChange = makeMock();
    renderPicker("LAB", onChange);

    fireEvent.change(screen.getByRole("slider", { name: "L* (luminosity)" }), {
      target: { value: "75" },
    });

    expect(onChange.mock.lastCall![0].lab.l).toBe(75);
  });

  // ── CMYK sliders ──────────────────────────────────────────────────────────

  it("calls onChange with updated cyan when the C slider changes", () => {
    const onChange = makeMock();
    renderPicker("CMYK", onChange);

    fireEvent.change(screen.getByRole("slider", { name: "C" }), { target: { value: "0.4" } });

    expect(onChange.mock.lastCall![0].cmyk.c).toBe(0.4);
  });

  it("calls onChange with updated black when the K slider changes", () => {
    const onChange = makeMock();
    renderPicker("CMYK", onChange);

    fireEvent.change(screen.getByRole("slider", { name: "K" }), { target: { value: "0.3" } });

    expect(onChange.mock.lastCall![0].cmyk.k).toBe(0.3);
  });

  // ── HSL slider ────────────────────────────────────────────────────────────

  it("calls onChange with updated lightness when the HSL L slider changes", () => {
    const onChange = makeMock();
    renderPicker("HSL", onChange);

    fireEvent.change(screen.getByRole("slider", { name: "L (lightness)" }), {
      target: { value: "0.7" },
    });

    expect(onChange.mock.lastCall![0].source).toBe("HSL");
  });

  // ── Pointer plane ─────────────────────────────────────────────────────────

  it("calls onChange when the sRGB plane receives a pointer down event", () => {
    const onChange = makeMock();
    renderPicker("SRGB", onChange);

    const plane = screen.getByRole("application", { name: "sRGB graph" });
    vi.spyOn(plane, "getBoundingClientRect").mockReturnValue(MOCK_RECT);

    fireEvent.pointerDown(plane, { clientX: 50, clientY: 50 });

    expect(onChange).toHaveBeenCalledOnce();
  });

  it("maps the top-left of the sRGB plane to R=0 G=1 (aligns with B=0 cube face)", () => {
    const onChange = makeMock();
    renderPicker("SRGB", onChange);

    const plane = screen.getByRole("application", { name: "sRGB graph" });
    vi.spyOn(plane, "getBoundingClientRect").mockReturnValue(MOCK_RECT);

    fireEvent.pointerDown(plane, { clientX: 0, clientY: 0 });

    expect(onChange.mock.lastCall![0].srgb.r).toBeCloseTo(0);
    expect(onChange.mock.lastCall![0].srgb.g).toBeCloseTo(1);
  });

  it("maps the bottom-right of the sRGB plane to R=1 G=0 (aligns with B=0 cube face)", () => {
    const onChange = makeMock();
    renderPicker("SRGB", onChange);

    const plane = screen.getByRole("application", { name: "sRGB graph" });
    vi.spyOn(plane, "getBoundingClientRect").mockReturnValue(MOCK_RECT);

    fireEvent.pointerDown(plane, { clientX: 100, clientY: 100 });

    expect(onChange.mock.lastCall![0].srgb.r).toBeCloseTo(1);
    expect(onChange.mock.lastCall![0].srgb.g).toBeCloseTo(0);
  });

  it("calls onChange when the HSL plane receives a pointer down event", () => {
    const onChange = makeMock();
    renderPicker("HSL", onChange);

    const plane = screen.getByRole("application", { name: "HSL graph" });
    vi.spyOn(plane, "getBoundingClientRect").mockReturnValue(MOCK_RECT);

    fireEvent.pointerDown(plane, { clientX: 50, clientY: 50 });

    expect(onChange).toHaveBeenCalledOnce();
  });

  it("maps the top-left of the HSL plane to H=0 and S=1", () => {
    const onChange = makeMock();
    renderPicker("HSL", onChange);

    const plane = screen.getByRole("application", { name: "HSL graph" });
    vi.spyOn(plane, "getBoundingClientRect").mockReturnValue(MOCK_RECT);

    fireEvent.pointerDown(plane, { clientX: 0, clientY: 0 });

    const hsl = hslFromCanonical(onChange.mock.lastCall![0]);

    expect(hsl.h).toBeCloseTo(0);
    expect(hsl.s).toBeCloseTo(1);
  });

  it("maps the bottom-right of the HSL plane to S=0 (grayscale axis)", () => {
    const onChange = makeMock();
    renderPicker("HSL", onChange);

    const plane = screen.getByRole("application", { name: "HSL graph" });
    vi.spyOn(plane, "getBoundingClientRect").mockReturnValue(MOCK_RECT);

    fireEvent.pointerDown(plane, { clientX: 100, clientY: 100 });

    const hsl = hslFromCanonical(onChange.mock.lastCall![0]);

    expect(hsl.s).toBeCloseTo(0);
  });

  // ── Pointer capture ────────────────────────────────────────────────────────

  it("calls setPointerCapture with the pointer id on pointer down", () => {
    renderPicker("SRGB");

    const plane = screen.getByRole("application", { name: "sRGB graph" });
    const setCapture = vi.spyOn(plane, "setPointerCapture");
    vi.spyOn(plane, "getBoundingClientRect").mockReturnValue(MOCK_RECT);

    fireEvent.pointerDown(plane, { clientX: 50, clientY: 50, pointerId: 7 });

    expect(setCapture).toHaveBeenCalledWith(7);
  });

  it("calls onChange on pointer move after pointer down even when buttons is 0", () => {
    const onChange = makeMock();
    renderPicker("SRGB", onChange);

    const plane = screen.getByRole("application", { name: "sRGB graph" });
    vi.spyOn(plane, "setPointerCapture");
    vi.spyOn(plane, "getBoundingClientRect").mockReturnValue(MOCK_RECT);

    fireEvent.pointerDown(plane, { clientX: 50, clientY: 50 });
    fireEvent.pointerMove(plane, { buttons: 0, clientX: 75, clientY: 25 });

    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("does not call onChange on pointer move without a prior pointer down", () => {
    const onChange = makeMock();
    renderPicker("SRGB", onChange);

    const plane = screen.getByRole("application", { name: "sRGB graph" });

    fireEvent.pointerMove(plane, { clientX: 50, clientY: 50 });

    expect(onChange).not.toHaveBeenCalled();
  });

  it("does not call onChange on pointer move after pointer up", () => {
    const onChange = makeMock();
    renderPicker("SRGB", onChange);

    const plane = screen.getByRole("application", { name: "sRGB graph" });
    vi.spyOn(plane, "setPointerCapture");
    vi.spyOn(plane, "releasePointerCapture");
    vi.spyOn(plane, "getBoundingClientRect").mockReturnValue(MOCK_RECT);

    fireEvent.pointerDown(plane, { clientX: 50, clientY: 50, pointerId: 1 });
    fireEvent.pointerUp(plane, { pointerId: 1 });
    fireEvent.pointerMove(plane, { clientX: 75, clientY: 25 });

    expect(onChange).toHaveBeenCalledOnce();
  });
});
