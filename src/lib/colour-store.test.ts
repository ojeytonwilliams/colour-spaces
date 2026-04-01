import { canonicalStore, DEFAULT_COLOUR } from "./colour-store.js";

describe("colour store", () => {
  it("is initialised with a CanonicalColour sourced from sRGB", () => {
    const value = canonicalStore.get();

    expect(value.source).toBe("SRGB");
  });

  it("has valid in-range sRGB channels in the initial value", () => {
    const { srgb } = canonicalStore.get();

    expect(srgb.r).toBeGreaterThanOrEqual(0);
    expect(srgb.r).toBeLessThanOrEqual(1);
    expect(srgb.g).toBeGreaterThanOrEqual(0);
    expect(srgb.g).toBeLessThanOrEqual(1);
  });
});

describe("default colour constant", () => {
  it("is the expected default hex colour", () => {
    expect(DEFAULT_COLOUR).toBe("#e63946");
  });
});
