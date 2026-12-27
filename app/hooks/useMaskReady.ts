"use client";

import { useEffect, useState } from "react";
import { maskImageUrl, preloadImages } from "../lib/preloadImages";

// Only a backstop for a request that never settles; load and error both come sooner.
const GIVE_UP_MS = 30_000;

/**
 * True once the mask's image has loaded or failed. Hold a drop-shadow back until
 * then: iOS Safari can otherwise compute it before the CSS mask is ready, and
 * cache a rectangle. Pass null when there is no mask to wait for.
 */
export function useMaskReady(maskId: string | null): boolean {
  const [readyId, setReadyId] = useState<string | null>(null);

  useEffect(() => {
    if (maskId === null) return;
    let current = true;
    // A detached image whose handlers are set before its src, so cached art reports too.
    preloadImages([maskImageUrl(maskId)], { timeoutMs: GIVE_UP_MS }).then(() => {
      if (current) setReadyId(maskId);
    });
    return () => {
      current = false;
    };
  }, [maskId]);

  return maskId !== null && readyId === maskId;
}
