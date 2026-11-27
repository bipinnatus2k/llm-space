/** Width reserved by the three 46px-wide caption buttons. */
export const WINDOW_CONTROLS_WIDTH = 138;

/**
 * macOS keeps its native traffic lights because the window uses the
 * `hiddenInset` title bar. Windows and Linux get no native controls at all from
 * that style, so the renderer draws its own caption buttons in the tab strip.
 */
export function usesCustomWindowControls(userAgent: string): boolean {
  return !/Macintosh|Mac OS X/i.test(userAgent);
}
