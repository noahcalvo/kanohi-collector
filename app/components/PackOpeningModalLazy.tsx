"use client";

import dynamic from "next/dynamic";
import type { RefObject } from "react";
import type { EquipSlot, OpenResult } from "../../lib/types";
import { useReturnFocus } from "../hooks/useReturnFocus";
import type { PackOverlayStage } from "./PackOpeningModal";

// Lazy load the heavy PackOpeningModal component
const PackOpeningModal = dynamic(
  () => import("./PackOpeningModal").then((mod) => ({ default: mod.PackOpeningModal })),
  {
    ssr: false,
    loading: () => null,
  }
);

export type { PackOverlayStage };

export function PackOpeningModalLazy({
  returnFocusFallbackRef,
  ...props
}: {
  /** Takes focus on close when the opener can't. */
  returnFocusFallbackRef?: RefObject<HTMLElement>;
  open: boolean;
  stage: PackOverlayStage;
  results: OpenResult | null;
  revealedCount: number;
  packsRemaining?: number;
  errorMessage?: string | null;
  actionErrorMessage?: string | null;
  onDismissActionError?: () => void;
  onRetry?: () => void;
  retrying?: boolean;
  onEquip?: (
    maskId: string,
    slot: EquipSlot,
    color?: string,
    transparent?: boolean
  ) => void;
  equipping?: string | null;
  onClose: () => void;
  onOpenNextPack?: () => void;
  onExitToCollection?: () => void;
  onAdvance?: () => void;
  currentToaEquipped?: {
    maskId: string;
    name: string;
    color?: string;
    transparent?: boolean;
  } | null;
  currentTuragaEquipped?: {
    maskId: string;
    name: string;
    color?: string;
    transparent?: boolean;
  } | null;
}) {
  // Held here: on first open the dialog's code is still loading, too late to
  // see what had focus.
  useReturnFocus(props.open, returnFocusFallbackRef);

  // Only render when actually needed
  if (!props.open) return null;
  
  return <PackOpeningModal {...props} />;
}
