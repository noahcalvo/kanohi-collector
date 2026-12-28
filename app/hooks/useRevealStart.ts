"use client";

import { useCallback, useEffect } from "react";
import type { PackOverlayStage } from "../components/PackOpeningModal";
import { PACK_LIFT_MS, PACK_SHAKE_LIMIT_MS } from "../lib/packTiming";

/**
 * Opens the pack once the masks are here, then shows the first. Call the result each
 * time the pack has shaken twice, so it only ever opens between shakes.
 */
export function useRevealStart(
  ready: boolean,
  stage: PackOverlayStage,
  setStage: (stage: PackOverlayStage) => void,
): () => void {
  useEffect(() => {
    if (stage !== "opening") return;
    const timer = setTimeout(() => setStage("revealing_first"), PACK_LIFT_MS);
    return () => clearTimeout(timer);
  }, [stage, setStage]);

  const waiting = ready && stage === "waiting";
  const open = useCallback(() => {
    if (waiting) setStage("opening");
  }, [waiting, setStage]);

  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(open, PACK_SHAKE_LIMIT_MS);
    return () => clearTimeout(timer);
  }, [waiting, open]);

  return open;
}
