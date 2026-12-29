"use client";

import { useSyncExternalStore } from "react";
import { music } from "../lib/ambient/music";
import { canPlayAudio } from "../lib/audioContext";
import { sound } from "../lib/sound/sound";

const never = () => () => {};

/** Music and sound effects, on or off. `supported` is false where the browser can't play them. */
export function useSoundSettings() {
  const musicOn = useSyncExternalStore(music.subscribe, music.isOn, () => false);
  const effectsOn = useSyncExternalStore(sound.subscribe, sound.isOn, () => true);
  const supported = useSyncExternalStore(never, canPlayAudio, () => true);
  return {
    supported,
    music: { on: musicOn, setOn: music.setOn },
    effects: { on: effectsOn, setOn: sound.setOn },
  };
}
