"use client";

import { useEffect, useState } from "react";
import { createPackWatch } from "../lib/sound/packWatch";
import { sound } from "../lib/sound/sound";

/**
 * Chimes when a pack is earned with Home open. Not while `busy`: over a pack that's being
 * opened, or someone arriving. Returns what to call when the countdown runs out.
 */
export function usePackReadySound(packs: number, busy: boolean): () => void {
  const [watch] = useState(() => createPackWatch(packs));

  useEffect(() => {
    if (watch.update(packs) && !busy) sound.play("packReady");
  }, [busy, packs, watch]);

  return watch.countdownRanOut;
}
