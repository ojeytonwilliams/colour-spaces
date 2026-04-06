import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RightSpacePanel } from "./right-space-panel.js";

// oxlint-disable-next-line jest/no-untyped-mock-factory, vitest/prefer-import-in-mock
vi.mock("./gamut-views.js", () => ({
  GamutView: ({ mode }: { mode: string }) => <div data-testid={`gamut-view-${mode}`} />,
}));

describe(RightSpacePanel, () => {
  it("renders CIELab and CMYK toggle buttons", () => {
    render(<RightSpacePanel />);

    expect(screen.getByRole("button", { name: "CIELab" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "CMYK" })).toBeInTheDocument();
  });

  it("starts in CIELab mode", () => {
    render(<RightSpacePanel />);

    expect(screen.getByRole("button", { name: "CIELab" })).toHaveAttribute("aria-pressed", "true");
  });

  it("starts with the LAB 3D view visible", () => {
    render(<RightSpacePanel />);

    expect(screen.getByTestId("gamut-view-LAB")).toBeInTheDocument();
  });

  it("starts with the LAB picker tab active", () => {
    render(<RightSpacePanel />);

    expect(screen.getByRole("tab", { name: "LAB" })).toHaveAttribute("aria-selected", "true");
  });

  it("clicking CMYK activates the CMYK toggle", async () => {
    const user = userEvent.setup();
    render(<RightSpacePanel />);

    await user.click(screen.getByRole("button", { name: "CMYK" }));

    expect(screen.getByRole("button", { name: "CMYK" })).toHaveAttribute("aria-pressed", "true");
  });

  it("clicking CMYK switches to the CMYK 3D view", async () => {
    const user = userEvent.setup();
    render(<RightSpacePanel />);

    await user.click(screen.getByRole("button", { name: "CMYK" }));

    expect(screen.getByTestId("gamut-view-CMYK")).toBeInTheDocument();
  });

  it("clicking CMYK switches the picker to CMYK mode", async () => {
    const user = userEvent.setup();
    render(<RightSpacePanel />);

    await user.click(screen.getByRole("button", { name: "CMYK" }));

    expect(screen.getByRole("tab", { name: "CMYK" })).toHaveAttribute("aria-selected", "true");
  });

  it("switching back to CIELab restores the LAB picker", async () => {
    const user = userEvent.setup();
    render(<RightSpacePanel />);

    await user.click(screen.getByRole("button", { name: "CMYK" }));
    await user.click(screen.getByRole("button", { name: "CIELab" }));

    expect(screen.getByRole("tab", { name: "LAB" })).toHaveAttribute("aria-selected", "true");
  });
});
