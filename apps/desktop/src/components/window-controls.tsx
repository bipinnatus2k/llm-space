"use client";

import { Tooltip } from "@llm-space/ui/components/tooltip";
import { cn } from "@llm-space/ui/lib/utils";
import { CopyIcon, MinusIcon, SquareIcon, XIcon } from "lucide-react";
import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { createPortal } from "react-dom";

import { useI18n } from "@/i18n/i18n-provider";
import { electrobun } from "@/lib/electrobun";

import {
  usesCustomWindowControls,
  WINDOW_CONTROLS_WIDTH,
} from "./window-controls-config";

const RESIZE_SYNC_DELAY_MS = 120;

// Keep the click from leaving the button with the focus-visible ring; keyboard
// focus still rings it.
const _preventFocusSteal = (event: MouseEvent) => event.preventDefault();

function _WindowControls() {
  const { t } = useI18n();
  const [maximized, setMaximized] = useState(false);
  const [visible] = useState(
    () =>
      typeof navigator !== "undefined" &&
      usesCustomWindowControls(navigator.userAgent)
  );
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined
  );

  const applyMaximized = useCallback((next: boolean) => {
    setMaximized(next);
  }, []);

  const syncMaximized = useCallback(() => {
    clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      void electrobun.rpc?.request
        .isWindowMaximized({})
        .then((result) => applyMaximized(result.maximized))
        .catch(() => undefined);
    }, RESIZE_SYNC_DELAY_MS);
  }, [applyMaximized]);

  useEffect(() => {
    if (!visible) return;
    syncMaximized();
    // Maximizing from the system (Aero Snap, Win+Up) or dragging the window to
    // the top edge resizes it without going through our buttons.
    window.addEventListener("resize", syncMaximized);
    return () => {
      clearTimeout(syncTimerRef.current);
      window.removeEventListener("resize", syncMaximized);
    };
  }, [visible, syncMaximized]);

  const handleMinimize = useCallback(() => {
    void electrobun.rpc?.request.minimizeWindow({}).catch(() => undefined);
  }, []);

  const handleToggleMaximize = useCallback(() => {
    void electrobun.rpc?.request
      .toggleMaximized({})
      .then((result) => applyMaximized(result.maximized))
      .catch(() => undefined);
  }, [applyMaximized]);

  const handleClose = useCallback(() => {
    void electrobun.rpc?.request.closeWindow({}).catch(() => undefined);
  }, []);

  if (!visible) return null;

  const buttonClass =
    "flex h-11.5 w-11.5 items-center justify-center text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 focus-visible:ring-inset focus-visible:outline-none";

  // Portal to <body> so the caption buttons stay above modal overlays, exactly
  // like native window chrome: a dialog must never make close/minimize
  // unreachable. `fixed` pins them to the viewport rather than the app root.
  return createPortal(
    <div
      className="electrobun-webkit-app-region-no-drag pointer-events-auto fixed top-0 right-0 z-[120] flex h-11.5 items-stretch"
      data-window-controls=""
      style={{ width: WINDOW_CONTROLS_WIDTH }}
    >
      <Tooltip content={t.common.tooltips.minimizeWindow}>
        <button
          type="button"
          aria-label={t.common.tooltips.minimizeWindow}
          className={buttonClass}
          onMouseDown={_preventFocusSteal}
          onClick={handleMinimize}
        >
          <MinusIcon className="size-3.5" />
        </button>
      </Tooltip>
      <Tooltip
        content={
          maximized
            ? t.common.tooltips.restoreWindow
            : t.common.tooltips.maximizeWindow
        }
      >
        <button
          type="button"
          aria-label={
            maximized
              ? t.common.tooltips.restoreWindow
              : t.common.tooltips.maximizeWindow
          }
          className={buttonClass}
          onMouseDown={_preventFocusSteal}
          onClick={handleToggleMaximize}
        >
          {maximized ? (
            <CopyIcon className="size-3.5" />
          ) : (
            <SquareIcon className="size-3.5" />
          )}
        </button>
      </Tooltip>
      <Tooltip content={t.common.tooltips.closeWindow}>
        <button
          type="button"
          aria-label={t.common.tooltips.closeWindow}
          className={cn(buttonClass, "hover:bg-[#e81123] hover:text-white")}
          onMouseDown={_preventFocusSteal}
          onClick={handleClose}
        >
          <XIcon className="size-3.5" />
        </button>
      </Tooltip>
    </div>,
    document.body
  );
}

export const WindowControls = memo(_WindowControls);
