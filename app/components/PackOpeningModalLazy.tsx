"use client";

import dynamic from "next/dynamic";
import type { RefObject } from "react";
import { useReturnFocus } from "../hooks/useReturnFocus";
import type { PackOpeningModalProps } from "./PackOpeningModal";

/** Fetches the dialog's code early, for a pack that follows a scene without a pause. */
export const preloadPackDialog = () => void import("./PackOpeningModal").catch(() => {});

// Lazy load the heavy PackOpeningModal component
const PackOpeningModal = dynamic(
  () => import("./PackOpeningModal").then((mod) => ({ default: mod.PackOpeningModal })),
  {
    ssr: false,
    // The dialog's own background, so the page doesn't show between a scene and its pack.
    loading: ({ error }) =>
      error ? null : (
        <div
          aria-hidden="true"
          className="fixed inset-0 z-dialog bg-gradient-to-br from-slate-50 via-sky-50 to-slate-100"
        />
      ),
  }
);

export function PackOpeningModalLazy({
  returnFocusFallbackRef,
  ...props
}: PackOpeningModalProps & {
  /** Takes focus on close when the opener can't. */
  returnFocusFallbackRef?: RefObject<HTMLElement>;
}) {
  const open = props.reveal.stage !== "idle";

  // Held here: on first open the dialog's code is still loading, too late to
  // see what had focus.
  useReturnFocus(open, returnFocusFallbackRef);

  // Only render when actually needed
  if (!open) return null;

  return <PackOpeningModal {...props} />;
}
