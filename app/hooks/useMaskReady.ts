"use client";

import { useEffect, useState } from "react";
import { maskImageUrl, preloadImages } from "../lib/preloadImages";

// Only a backstop for a request that never settles; load and error both come sooner.
const GIVE_UP_MS = 30_000;

/**
 * True once the mask's image has loaded or failed. Hold a drop-shadow back until
 * then: iOS Safari can otherwise compute it before the art is ready, and cache a
 * rectangle. It stays true when only the color changes, so the shadow doesn't
 * blink. Pass null when there is no mask to wait for.
 */
export function useMaskReady(maskId: string | null, color?: string): boolean {
  const [readyId, setReadyId] = useState<string | null>(null);

  useEffect(() => {
    if (maskId === null) return;
    let current = true;
    // A detached image whose handlers are set before its src, so cached art reports too.
    preloadImages([maskImageUrl(maskId, color)], { timeoutMs: GIVE_UP_MS }).then(() => {
      if (current) setReadyId(maskId);
    });
    return () => {
      current = false;
    };
  }, [maskId, color]);

  return maskId !== null && readyId === maskId;
}
