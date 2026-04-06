import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { canonicalFromSrgb } from "../lib/colour-engine.js";
import type { CanonicalColour } from "../lib/colour-engine.js";
import { ColourSpacePicker } from "./colour-space-picker.js";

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

const renderPicker = (onChange: OnChange = () => {}) =>
  render(<ColourSpacePicker onChange={onChange} value={DEFAULT_VALUE} />);

describe(ColourSpacePicker, () => {
  // ── Initial render ────────────────────────────────────────────────────────

  it("renders a tab for each picker mode", () => {
    renderPicker();

    expect(screen.getAllByRole("tab")).toHaveLength(4);
  });

  it("starts with the SRGB tab selected", () => {
    renderPicker();

    expect(screen.getByRole("tab", { name: "SRGB" })).toHaveAttribute("aria-selected", "true");
  });

  it("shows the sRGB graph plane on mount", () => {
    renderPicker();

    expect(screen.getByRole("application", { name: "sRGB graph" })).toBeInTheDocument();
  });

  // ── Mode switching ────────────────────────────────────────────────────────

  it("marks the LAB tab as selected after clicking it", async () => {
    const user = userEvent.setup();
    renderPicker();

    await user.click(screen.getByRole("tab", { name: "LAB" }));

    expect(screen.getByRole("tab", { name: "LAB" })).toHaveAttribute("aria-selected", "true");
  });

  it("shows the L*a*b* graph after switching to LAB mode", async () => {
    const user = userEvent.setup();
    renderPicker();

    await user.click(screen.getByRole("tab", { name: "LAB" }));

    expect(screen.getByRole("application", { name: "CIE L*a*b* graph" })).toBeInTheDocument();
  });

  it("marks the CMYK tab as selected after clicking it", async () => {
    const user = userEvent.setup();
    renderPicker();

    await user.click(screen.getByRole("tab", { name: "CMYK" }));

    expect(screen.getByRole("tab", { name: "CMYK" })).toHaveAttribute("aria-selected", "true");
  });

  it("shows the CMYK graph after switching to CMYK mode", async () => {
    const user = userEvent.setup();
    renderPicker();

    await user.click(screen.getByRole("tab", { name: "CMYK" }));

    expect(screen.getByRole("application", { name: "CMYK graph" })).toBeInTheDocument();
  });

  it("does not call onChange when switching modes", async () => {
    const onChange = makeMock();
    const user = userEvent.setup();
    renderPicker(onChange);

    await user.click(screen.getByRole("tab", { name: "LAB" }));
    await user.click(screen.getByRole("tab", { name: "CMYK" }));
    await user.click(screen.getByRole("tab", { name: "HSL" }));
    await user.click(screen.getByRole("tab", { name: "SRGB" }));

    expect(onChange).not.toHaveBeenCalled();
  });

  it("marks the HSL tab as selected after clicking it", async () => {
    const user = userEvent.setup();
    renderPicker();

    await user.click(screen.getByRole("tab", { name: "HSL" }));

    expect(screen.getByRole("tab", { name: "HSL" })).toHaveAttribute("aria-selected", "true");
  });

  it("shows the HSL graph after switching to HSL mode", async () => {
    const user = userEvent.setup();
    renderPicker();

    await user.click(screen.getByRole("tab", { name: "HSL" }));

    expect(screen.getByRole("application", { name: "HSL graph" })).toBeInTheDocument();
  });

  // ── sRGB slider ───────────────────────────────────────────────────────────

  it("calls onChange with updated blue channel when the B slider changes", () => {
    const onChange = makeMock();
    renderPicker(onChange);

    fireEvent.change(screen.getByRole("slider", { name: "B" }), { target: { value: "0.5" } });

    expect(onChange.mock.lastCall![0].srgb.b).toBe(0.5);
  });

  // ── LAB slider ────────────────────────────────────────────────────────────

  it("calls onChange with updated lightness when the L* slider changes", async () => {
    const onChange = makeMock();
    const user = userEvent.setup();
    renderPicker(onChange);
    await user.click(screen.getByRole("tab", { name: "LAB" }));

    fireEvent.change(screen.getByRole("slider", { name: "L* (luminosity)" }), {
      target: { value: "75" },
    });

    expect(onChange.mock.lastCall![0].lab.l).toBe(75);
  });

  // ── CMYK sliders ──────────────────────────────────────────────────────────

  it("calls onChange with updated cyan when the C slider changes", async () => {
    const onChange = makeMock();
    const user = userEvent.setup();
    renderPicker(onChange);
    await user.click(screen.getByRole("tab", { name: "CMYK" }));

    fireEvent.change(screen.getByRole("slider", { name: "C" }), { target: { value: "0.4" } });

    expect(onChange.mock.lastCall![0].cmyk.c).toBe(0.4);
  });

  it("calls onChange with updated black when the K slider changes", async () => {
    const onChange = makeMock();
    const user = userEvent.setup();
    renderPicker(onChange);
    await user.click(screen.getByRole("tab", { name: "CMYK" }));

    fireEvent.change(screen.getByRole("slider", { name: "K" }), { target: { value: "0.3" } });

    expect(onChange.mock.lastCall![0].cmyk.k).toBe(0.3);
  });

  // ── HSL slider ────────────────────────────────────────────────────────────

  it("calls onChange with updated lightness when the HSL L slider changes", async () => {
    const onChange = makeMock();
    const user = userEvent.setup();
    renderPicker(onChange);
    await user.click(screen.getByRole("tab", { name: "HSL" }));

    fireEvent.change(screen.getByRole("slider", { name: "L (lightness)" }), {
      target: { value: "0.7" },
    });

    expect(onChange.mock.lastCall![0].source).toBe("HSL");
  });

  // ── Pointer plane ─────────────────────────────────────────────────────────

  it("calls onChange when the sRGB plane receives a pointer down event", () => {
    const onChange = makeMock();
    renderPicker(onChange);

    const plane = screen.getByRole("application", { name: "sRGB graph" });
    vi.spyOn(plane, "getBoundingClientRect").mockReturnValue(MOCK_RECT);

    fireEvent.pointerDown(plane, { clientX: 50, clientY: 50 });

    expect(onChange).toHaveBeenCalledOnce();
  });

  it("calls onChange when the HSL plane receives a pointer down event", async () => {
    const onChange = makeMock();
    const user = userEvent.setup();
    renderPicker(onChange);
    await user.click(screen.getByRole("tab", { name: "HSL" }));

    const plane = screen.getByRole("application", { name: "HSL graph" });
    vi.spyOn(plane, "getBoundingClientRect").mockReturnValue(MOCK_RECT);

    fireEvent.pointerDown(plane, { clientX: 50, clientY: 50 });

    expect(onChange).toHaveBeenCalledOnce();
  });

  // ── Pointer capture ────────────────────────────────────────────────────────

  it("calls setPointerCapture with the pointer id on pointer down", () => {
    renderPicker();

    const plane = screen.getByRole("application", { name: "sRGB graph" });
    const setCapture = vi.spyOn(plane, "setPointerCapture");
    vi.spyOn(plane, "getBoundingClientRect").mockReturnValue(MOCK_RECT);

    fireEvent.pointerDown(plane, { clientX: 50, clientY: 50, pointerId: 7 });

    expect(setCapture).toHaveBeenCalledWith(7);
  });

  it("calls onChange on pointer move after pointer down even when buttons is 0", () => {
    const onChange = makeMock();
    renderPicker(onChange);

    const plane = screen.getByRole("application", { name: "sRGB graph" });
    vi.spyOn(plane, "setPointerCapture");
    vi.spyOn(plane, "getBoundingClientRect").mockReturnValue(MOCK_RECT);

    fireEvent.pointerDown(plane, { clientX: 50, clientY: 50 });
    fireEvent.pointerMove(plane, { buttons: 0, clientX: 75, clientY: 25 });

    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("does not call onChange on pointer move without a prior pointer down", () => {
    const onChange = makeMock();
    renderPicker(onChange);

    const plane = screen.getByRole("application", { name: "sRGB graph" });

    fireEvent.pointerMove(plane, { clientX: 50, clientY: 50 });

    expect(onChange).not.toHaveBeenCalled();
  });

  it("does not call onChange on pointer move after pointer up", () => {
    const onChange = makeMock();
    renderPicker(onChange);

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
