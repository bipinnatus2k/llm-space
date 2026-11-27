import { describe, expect, test } from "bun:test";

import { usesCustomWindowControls } from "./window-controls-config";

const WINDOWS_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36 Edg/140.0.0.0";
const MAC_UA =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15";
const LINUX_UA =
  "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36";

describe("usesCustomWindowControls", () => {
  test("draws caption buttons on Windows, which has no native controls", () => {
    expect(usesCustomWindowControls(WINDOWS_UA)).toBe(true);
  });

  test("keeps the native macOS traffic lights", () => {
    expect(usesCustomWindowControls(MAC_UA)).toBe(false);
  });

  test("draws caption buttons on Linux frameless windows", () => {
    expect(usesCustomWindowControls(LINUX_UA)).toBe(true);
  });
});
