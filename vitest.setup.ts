// oxlint-disable import/no-unassigned-import
import "@testing-library/jest-dom";
import "vitest-canvas-mock";

// JSDOM does not implement the Pointer Events capture API.
// Stub the methods so tests can spy on them.
window.Element.prototype.setPointerCapture = () => {};
window.Element.prototype.releasePointerCapture = () => {};
