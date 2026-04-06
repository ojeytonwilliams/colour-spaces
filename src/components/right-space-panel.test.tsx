import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { RightSpacePanel } from "./right-space-panel.js";

// oxlint-disable-next-line jest/no-untyped-mock-factory, vitest/prefer-import-in-mock
vi.mock("./gamut-views.js", () => ({
  GamutView: ({ mode }: { mode: string }) => <div data-testid={`gamut-view-${mode}`} />,
}));

describe(RightSpacePanel, () => {
  it("renders CIELab and CMYK tab buttons", () => {
    render(<RightSpacePanel />);

    expect(screen.getByRole("tab", { name: "CIELab" })).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "CMYK" })).toBeInTheDocument();
  });

  it("starts in CIELab mode", () => {
    render(<RightSpacePanel />);

    expect(screen.getByRole("tab", { name: "CIELab" })).toHaveAttribute("aria-selected", "true");
  });

  it("starts with the LAB 3D view visible", () => {
    render(<RightSpacePanel />);

    expect(screen.getByTestId("gamut-view-LAB")).toBeInTheDocument();
  });

  it("clicking CMYK activates the CMYK tab", async () => {
    const user = userEvent.setup();
    render(<RightSpacePanel />);

    await user.click(screen.getByRole("tab", { name: "CMYK" }));

    expect(screen.getByRole("tab", { name: "CMYK" })).toHaveAttribute("aria-selected", "true");
  });

  it("clicking CMYK switches to the CMYK 3D view", async () => {
    const user = userEvent.setup();
    render(<RightSpacePanel />);

    await user.click(screen.getByRole("tab", { name: "CMYK" }));

    expect(screen.getByTestId("gamut-view-CMYK")).toBeInTheDocument();
  });
});
