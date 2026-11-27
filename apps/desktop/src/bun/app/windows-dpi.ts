import type { WindowFrame, WindowStateStore } from "@llm-space/core/server";
import {
  dlopen,
  FFIType,
  type Library,
  type Symbols,
} from "bun:ffi";


// DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2 (winuser.h).
const PER_MONITOR_AWARE_V2 = -4n;
// PROCESS_PER_MONITOR_DPI_AWARE (shellscalingapi.h).
const PROCESS_PER_MONITOR_DPI_AWARE = 2;

const USER32_SYMBOLS = {
  SetProcessDpiAwarenessContext: {
    args: [FFIType.i64],
    returns: FFIType.bool,
  },
  GetDpiForSystem: { args: [], returns: FFIType.u32 },
} as const satisfies Symbols;

const SHCORE_SYMBOLS = {
  SetProcessDpiAwareness: { args: [FFIType.i32], returns: FFIType.i32 },
} as const satisfies Symbols;

type User32Library = Library<typeof USER32_SYMBOLS>;
type ShcoreLibrary = Library<typeof SHCORE_SYMBOLS>;

let user32: User32Library | undefined;
let shcore: ShcoreLibrary | undefined;

function loadUser32(): User32Library {
  user32 ??= dlopen("user32.dll", USER32_SYMBOLS);
  return user32;
}

/**
 * Opt the Bun process into per-monitor DPI awareness.
 *
 * Electrobun's Windows shell ships without a DPI-aware manifest, so Windows
 * treats the app as DPI-unaware and bitmap-stretches the whole window when the
 * display scale is not 100% — every glyph is rasterized at 96 DPI and then
 * scaled up by DWM, which makes the entire UI look blurry. The renderer
 * (WebView2) only rasterizes at the native display scale once the hosting
 * process declares awareness.
 *
 * Must run before the first window is created. Call this at the very top of the
 * Bun entrypoint.
 */
export function enableWindowsDpiAwareness(): void {
  if (process.platform !== "win32") return;

  try {
    // SetProcessDpiAwarenessContext is Win10 1703+. Fall back to the
    // older shcore API on systems where the export is unavailable.
    const user32 = loadUser32();
    if (user32.symbols.SetProcessDpiAwarenessContext(PER_MONITOR_AWARE_V2)) {
      return;
    }
    setLegacyProcessDpiAwareness();
  } catch {
    setLegacyProcessDpiAwareness();
  }
}

function setLegacyProcessDpiAwareness(): void {
  try {
    shcore ??= dlopen("shcore.dll", SHCORE_SYMBOLS);
    const hr = shcore.symbols.SetProcessDpiAwareness(
      PROCESS_PER_MONITOR_DPI_AWARE
    );
    if (hr !== 0) {
      console.warn(
        `[dpi] SetProcessDpiAwareness failed with HRESULT 0x${hr.toString(16)}`
      );
    }
  } catch (error) {
    console.warn("[dpi] Failed to enable per-monitor DPI awareness:", error);
  }
}

/** The system display scale (1 = 100%, 1.5 = 150%, 2 = 200%). */
export function getWindowsDisplayScale(): number {
  if (process.platform !== "win32") return 1;
  try {
    const dpi = loadUser32().symbols.GetDpiForSystem();
    return dpi > 0 ? dpi / 96 : 1;
  } catch {
    return 1;
  }
}

/**
 * Convert a window frame from DPI-unaware (OS-virtualized) coordinates to
 * physical pixels. Rounding keeps the persisted frame stable across restarts.
 */
export function scaleWindowFrame(
  frame: WindowFrame,
  scale: number
): WindowFrame {
  if (scale === 1) return frame;
  return {
    x: Math.round(frame.x * scale),
    y: Math.round(frame.y * scale),
    width: Math.round(frame.width * scale),
    height: Math.round(frame.height * scale),
  };
}

/**
 * Resolve the persisted window frame, translating frames written by a
 * DPI-unaware build into the now-physical coordinate space.
 *
 * Before DPI awareness, `getFrame()` reported Windows-virtualized coordinates
 * (physical / display scale), so a 1920x1110 physical window at 150% was stored
 * as 1280x740. Reading such a frame as physical would shrink the user's window
 * to two thirds of its size, so scale it once and record that the state is
 * already in physical coordinates.
 */
export function resolveWindowFrameForDpi(
  store: WindowStateStore
): WindowFrame | undefined {
  const state = store.state;
  const frame = state.frame;
  if (!frame) return undefined;
  if (process.platform !== "win32" || state.dpiAware) return frame;

  const migrated = scaleWindowFrame(frame, getWindowsDisplayScale());

  void store
    .update({ frame: migrated, dpiAware: true })
    .catch((error: unknown) => {
      console.warn("Failed to persist DPI-aware window frame:", error);
    });

  return migrated;
}
