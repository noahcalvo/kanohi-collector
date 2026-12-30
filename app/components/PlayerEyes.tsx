"use client";

import { createContext, useEffect, useState, type ReactNode } from "react";
import { eyeColorOf, type EyeColor } from "../../lib/company/eyeColors";

const KEY = "kc_eye_color";

export const PlayerEyes = createContext<{
  color: EyeColor;
  choose: (color: EyeColor) => void;
} | null>(null);

/** Like sound, this is a preference on this device, even for a guest. */
export function PlayerEyeSettings({ children }: { children: ReactNode }) {
  const [color, setColor] = useState<EyeColor>("default");

  useEffect(() => {
    function read() {
      try {
        setColor(eyeColorOf(window.localStorage.getItem(KEY)));
      } catch {
        // Storage is optional. Keep the current choice for this visit.
      }
    }
    function sync(event: StorageEvent) {
      if (event.key === KEY || event.key === null) read();
    }
    read();
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  function choose(next: EyeColor) {
    setColor(next);
    try {
      window.localStorage.setItem(KEY, next);
    } catch {
      // The change still lasts for this visit.
    }
  }

  return <PlayerEyes.Provider value={{ color, choose }}>{children}</PlayerEyes.Provider>;
}
