"use client";

import { useEffect } from "react";
import type { PackOverlayStage } from "../components/PackOpeningModal";
import { PACK_LIFT_MS } from "../lib/packTiming";

/** Once the masks are here and the pack has had its moment, opens it and shows the first. */
export function useRevealStart(
  ready: boolean,
  stage: PackOverlayStage,
  setStage: (stage: PackOverlayStage) => void,
) {
  useEffect(() => {
    if (ready && stage === "waiting") setStage("opening");
  }, [ready, stage, setStage]);

  useEffect(() => {
    if (stage !== "opening") return;
    const timer = setTimeout(() => setStage("revealing_first"), PACK_LIFT_MS);
    return () => clearTimeout(timer);
  }, [stage, setStage]);
}
