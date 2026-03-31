declare module "culori" {
  interface GenericColor {
    [channel: string]: number | string | undefined;
    mode: string;
  }

  interface RgbColor {
    b: number;
    g: number;
    mode: "rgb";
    r: number;
  }

  interface LinearRgbColor {
    b: number;
    g: number;
    mode: "lrgb";
    r: number;
  }

  interface Lab65Color {
    a: number;
    b: number;
    l: number;
    mode: "lab65";
  }

  type CuloriColor = GenericColor | Lab65Color | LinearRgbColor | RgbColor;

  function parse(input: string): CuloriColor | undefined;

  function converter(mode: "lab65"): (input: CuloriColor) => Lab65Color | undefined;
  function converter(mode: "lrgb"): (input: CuloriColor) => LinearRgbColor | undefined;
  function converter(mode: "rgb"): (input: CuloriColor) => RgbColor | undefined;
}
