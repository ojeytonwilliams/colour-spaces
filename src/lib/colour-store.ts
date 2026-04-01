import { atom } from "nanostores";
import { canonicalFromSrgb } from "./colour-engine.js";

const DEFAULT_COLOUR = "#e63946";

const canonicalStore = atom(canonicalFromSrgb(DEFAULT_COLOUR));

export { canonicalStore, DEFAULT_COLOUR };
