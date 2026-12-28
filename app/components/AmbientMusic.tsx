"use client";

import { useEffect } from "react";
import { canPlayMusic, music } from "../lib/ambient/music";
import { MUSIC_KEY } from "../lib/ambient/player";

// A touch only counts as a tap for the browser once the finger lifts.
const TAPS = ["pointerup", "keydown"] as const;

/** Keeps the music going across pages. Lives in the root layout and shows nothing. */
export function AmbientMusic() {
  useEffect(() => {
    if (!canPlayMusic()) return;

    const onVisibility = () => music.setHidden(document.hidden);
    const onStorage = (event: StorageEvent) => {
      // The key is null when everything was cleared.
      if (event.key === MUSIC_KEY || event.key === null) music.syncFromStorage();
    };

    onVisibility();
    TAPS.forEach((type) => window.addEventListener(type, music.wake));
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("storage", onStorage);
    return () => {
      TAPS.forEach((type) => window.removeEventListener(type, music.wake));
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return null;
}
