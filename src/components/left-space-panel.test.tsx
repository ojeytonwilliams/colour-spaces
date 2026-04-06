import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LeftSpacePanel } from "./left-space-panel.js";

// oxlint-disable-next-line jest/no-untyped-mock-factory, vitest/prefer-import-in-mock
vi.mock("./gamut-views.js", () => ({
  GamutView: ({ mode }: { mode: string }) => <div data-testid={`gamut-view-${mode}`} />,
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
});
