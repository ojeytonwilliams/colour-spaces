interface Topic {
  body: string;
  heading: string;
  id: string;
}

const TOPICS: Topic[] = [
  {
    body: "A colour space is a coordinate system — a defined model that assigns numbers to colours. Different coordinate systems suit different purposes: sRGB encodes colour for screens, CMYK for printing, and CIE L*a*b* for measuring perceived colour differences. Choosing the right colour space is essential when colour must move accurately from one device or medium to another.",
    heading: "What is a colour space?",
    id: "colour-space",
  },
  {
    body: "A gamut is the subset of visible colours that a colour space or device can represent. Different spaces cover different subsets: sRGB's gamut reflects the phosphors of consumer displays, while CMYK's gamut reflects the limits of printer inks. Colours outside a device's gamut cannot be reproduced faithfully and must be mapped to the nearest representable point.",
    heading: "What is a gamut?",
    id: "gamut",
  },
  {
    body: "Additive colour mixing combines emitted light: red, green, and blue primaries sum to white when at full intensity. This is how screens and monitors work—each pixel emits varying amounts of red, green, and blue light. The sRGB colour space standardises these primaries so colours look consistent across devices.",
    heading: "Additive mixing — sRGB",
    id: "additive",
  },
  {
    body: "Subtractive colour mixing works by absorbing light from a white background: cyan, magenta, and yellow inks each block one primary colour of light. Layering them together produces darker, more saturated colours, with the combination approaching black. A separate black ink (K) is added to improve contrast and shadow detail while using less coloured ink.",
    heading: "Subtractive mixing — CMYK",
    id: "subtractive",
  },
  {
    body: "CIE L*a*b* is a coordinate system designed to match human visual perception, so equal numerical steps correspond to equal perceived colour differences. The L* axis runs from 0 (black) to 100 (white), while a* encodes the green–red axis and b* the blue–yellow axis. Because it encompasses all human-perceivable colours, it serves as the embedding reference space within which device gamuts like sRGB and CMYK are compared as subsets.",
    heading: "CIE L*a*b* — reference coordinate space",
    id: "lab",
  },
  {
    body: "A colour is out of gamut for a target space when it cannot be faithfully reproduced in that space. For example, a vivid cyan that a CMYK printer can produce may lie outside the sRGB gamut, so it will look duller on screen. When converting between spaces, out-of-gamut colours must be clipped or remapped—this is why a printed photo can look different from its screen preview.",
    heading: "Out-of-gamut colours",
    id: "out-of-gamut",
  },
];

export { TOPICS };
export type { Topic };
