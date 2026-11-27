import { describe, expect, test } from "bun:test";

import { scaleWindowFrame } from "./windows-dpi";

describe("scaleWindowFrame", () => {
  test("leaves the frame untouched at 100% scale", () => {
    const frame = { x: 11, y: 37, width: 1280, height: 740 };

    expect(scaleWindowFrame(frame, 1)).toBe(frame);
  });

  test("converts a virtualized 150% frame to physical pixels", () => {
    expect(
      scaleWindowFrame({ x: 11, y: 37, width: 1280, height: 740 }, 1.5)
    ).toEqual({ x: 17, y: 56, width: 1920, height: 1110 });
  });

  test("rounds fractional values so restarts stay stable", () => {
    expect(
      scaleWindowFrame({ x: 3, y: 5, width: 801, height: 601 }, 1.25)
    ).toEqual({ x: 4, y: 6, width: 1001, height: 751 });
  });

  test("converts a 200% frame", () => {
    expect(
      scaleWindowFrame({ x: -1920, y: 0, width: 960, height: 540 }, 2)
    ).toEqual({ x: -3840, y: 0, width: 1920, height: 1080 });
  });
});
