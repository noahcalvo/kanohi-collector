"use client";

import dynamic from "next/dynamic";
import type { RefObject } from "react";
import { useReturnFocus } from "../hooks/useReturnFocus";
import type { PackOpeningModalProps } from "./PackOpeningModal";

// Lazy load the heavy PackOpeningModal component
const PackOpeningModal = dynamic(
  () => import("./PackOpeningModal").then((mod) => ({ default: mod.PackOpeningModal })),
  {
    ssr: false,
    loading: () => null,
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
