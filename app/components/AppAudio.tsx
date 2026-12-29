"use client";

import { useEffect } from "react";
import { music } from "../lib/ambient/music";
import { MUSIC_KEY } from "../lib/ambient/player";
import { canPlayAudio } from "../lib/audioContext";
import { SOUND_KEY } from "../lib/sound/player";
import { sound } from "../lib/sound/sound";

// A touch only counts as a tap for the browser once the finger lifts.
const TAPS = ["pointerup", "keydown"] as const;

const PLAYERS = [
  { key: MUSIC_KEY, player: music },
  { key: SOUND_KEY, player: sound },
];

/** Keeps the music and the sound effects going across pages. Shows nothing. */
export function AppAudio() {
  useEffect(() => {
    if (!canPlayAudio()) return;

    const onTap = () => PLAYERS.forEach(({ player }) => player.wake());
    const onVisibility = () => PLAYERS.forEach(({ player }) => player.setHidden(document.hidden));
    const onStorage = (event: StorageEvent) => {
      PLAYERS.forEach(({ key, player }) => {
        // The key is null when everything was cleared.
        if (event.key === key || event.key === null) player.syncFromStorage();
      });
    };

    onVisibility();
    sound.prepare();
    TAPS.forEach((type) => window.addEventListener(type, onTap));
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("storage", onStorage);
    return () => {
      TAPS.forEach((type) => window.removeEventListener(type, onTap));
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  return null;
}
