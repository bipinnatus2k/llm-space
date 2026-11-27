import { enableWindowsDpiAwareness } from "./app/windows-dpi";
import { hydrateShellEnv } from "./env/hydrate";

// Must run before the first native window exists: Windows only gives a process
// one chance to declare DPI awareness, and an unaware window is bitmap-stretched
// by the OS on scaled displays (blurry UI).
enableWindowsDpiAwareness();

/**
 * Initialize process state before loading the desktop composition root.
 */
async function _bootstrapDesktopApp(): Promise<void> {
  hydrateShellEnv();

  // Start the launcher inbox + Electrobun listener immediately after hydration
  // so cold- and warm-start deep links survive the longer bootstrap imports.
  await import("./deep-link/launch");

  const { seedWorkspace } = await import("./workspace/seed");
  seedWorkspace();

  const { seedSkills } = await import("./skills/seed");
  seedSkills();

  const { seedDefaultPlugins } = await import("./plugins/seed");
  seedDefaultPlugins();

  const { startDesktopApp } = await import("./app");
  await startDesktopApp();
}

await _bootstrapDesktopApp();
