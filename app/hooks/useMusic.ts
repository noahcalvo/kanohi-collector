"use client";

import { useSyncExternalStore } from "react";
import { canPlayMusic, music } from "../lib/ambient/music";

const never = () => () => {};

/** The music setting. `supported` is false where the browser can't play it. */
export function useMusic() {
  const on = useSyncExternalStore(music.subscribe, music.isOn, () => false);
  const supported = useSyncExternalStore(never, canPlayMusic, () => true);
  return { on, supported, setOn: music.setOn };
}
