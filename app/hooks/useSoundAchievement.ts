"use client";

import { useEffect, useRef } from "react";
import { fetchJson } from "../lib/fetchJson";
import { saveChange } from "../lib/savedChanges";
import { useSoundSettings } from "./useSoundSettings";

/** The switches live on the device. The gift belongs to the player, even after a change of device. */
export function useSoundAchievement(alreadyAwarded: boolean, onAward: () => void) {
  const { supported, music, effects } = useSoundSettings();
  const eligible = supported && music.on && effects.on && !alreadyAwarded;
  const requested = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    if (!eligible) return;
    const claim = () => {
      if (requested.current) return;
      requested.current = true;
      saveChange(() =>
        fetchJson<{ awarded: boolean }>("/api/story/sound", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ music: music.on, effects: effects.on }),
        }),
      ).then(
        ({ awarded }) => {
          if (mounted.current && awarded) onAward();
        },
        () => {
          // Try again on reconnect, on the next switch or on the next visit.
          requested.current = false;
        },
      );
    };
    claim();
    window.addEventListener("online", claim);
    return () => window.removeEventListener("online", claim);
  }, [eligible, music.on, effects.on, onAward]);
}
