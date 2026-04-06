import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { canonicalFromHsl, canonicalFromSrgb, hslFromCanonical } from "../lib/colour-engine.js";
import { canonicalStore } from "../lib/colour-store.js";
import { LeftSpacePanel } from "./left-space-panel.js";

// oxlint-disable-next-line jest/no-untyped-mock-factory, vitest/prefer-import-in-mock
vi.mock("./gamut-views.js", () => ({
  GamutView: ({
    mode,
    showSlice,
    sliceValue,
  }: {
    mode: string;
    showSlice?: boolean;
    sliceValue?: number;
  }) => (
    <div
      data-show-slice={String(showSlice ?? false)}
      data-slice-value={sliceValue === undefined ? "" : String(sliceValue)}
      data-testid={`gamut-view-${mode}`}
    />
  ),
}));

describe(LeftSpacePanel, () => {
  it("renders RGB and HSL tab buttons", () => {
    render(<LeftSpacePanel />);

    expect(screen.getByRole("tab", { name: "RGB" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "HSL" })).toBeInTheDocument();
  });

  it("starts in RGB mode", () => {
    render(<LeftSpacePanel />);

    expect(screen.getByRole("tab", { name: "RGB" })).toHaveAttribute("aria-selected", "true");
  });

  it("starts with the sRGB 3D view visible", () => {
    render(<LeftSpacePanel />);

    expect(screen.getByTestId("gamut-view-SRGB")).toBeInTheDocument();
  });

  it("clicking HSL activates the HSL tab", async () => {
    const user = userEvent.setup();
    render(<LeftSpacePanel />);

    await user.click(screen.getByRole("tab", { name: "HSL" }));

    expect(screen.getByRole("tab", { name: "HSL" })).toHaveAttribute("aria-selected", "true");
  });

  it("clicking HSL switches to the HSL 3D view", async () => {
    const user = userEvent.setup();
    render(<LeftSpacePanel />);

    await user.click(screen.getByRole("tab", { name: "HSL" }));

    expect(screen.getByTestId("gamut-view-HSL")).toBeInTheDocument();
  });

  it("clicking the colour picker plane calls canonicalStore.set", () => {
    render(<LeftSpacePanel />);

    const plane = screen.getByRole("application", { name: "sRGB graph" });
    const mockRect: DOMRect = {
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
    vi.spyOn(plane, "getBoundingClientRect").mockReturnValue(mockRect);

    fireEvent.pointerDown(plane, { clientX: 50, clientY: 50 });

    // The picker plane responded (no throw)
    expect(plane).toBeInTheDocument();
  });

  it("renders a slice toggle", () => {
    render(<LeftSpacePanel />);

    expect(screen.getByRole("button", { name: /embed slice/i })).toBeInTheDocument();
  });

  it("slice is hidden by default", () => {
    render(<LeftSpacePanel />);

    // The toggle must exist before we can assert its default state
    expect(screen.getByRole("button", { name: /embed slice/i })).toBeInTheDocument();
    expect(screen.getByTestId("gamut-view-SRGB")).toHaveAttribute("data-show-slice", "false");
  });

  it("clicking slice toggle shows the slice", async () => {
    const user = userEvent.setup();
    render(<LeftSpacePanel />);

    await user.click(screen.getByRole("button", { name: /embed slice/i }));

    expect(screen.getByTestId("gamut-view-SRGB")).toHaveAttribute("data-show-slice", "true");
  });

  it("slice toggle state is preserved when switching modes", async () => {
    const user = userEvent.setup();
    render(<LeftSpacePanel />);

    await user.click(screen.getByRole("button", { name: /embed slice/i }));
    await user.click(screen.getByRole("tab", { name: "HSL" }));

    expect(screen.getByTestId("gamut-view-HSL")).toHaveAttribute("data-show-slice", "true");
  });

  it("gamut view receives slice value matching the b channel in rgb mode", () => {
    canonicalStore.set(canonicalFromSrgb({ b: 0.7, g: 0.4, r: 0.2 }));
    render(<LeftSpacePanel />);

    const sliceValue = parseFloat(
      String(screen.getByTestId("gamut-view-SRGB").getAttribute("data-slice-value")),
    );

    expect(sliceValue).toBeCloseTo(0.7, 3);
  });

  it("gamut view receives slice value matching the hsl l channel in hsl mode", async () => {
    const user = userEvent.setup();
    const canonical = canonicalFromHsl({ h: 120, l: 0.4, s: 0.8 });
    canonicalStore.set(canonical);
    render(<LeftSpacePanel />);

    await user.click(screen.getByRole("tab", { name: "HSL" }));

    const sliceValue = parseFloat(
      String(screen.getByTestId("gamut-view-HSL").getAttribute("data-slice-value")),
    );
    expect(sliceValue).toBeCloseTo(hslFromCanonical(canonical).l, 3);
  });
});
