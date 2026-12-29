"use client";

import { useEffect, useRef } from "react";
import { sound } from "../lib/sound/sound";
import { useMoments } from "./useMoments";

/** When the eyes in the scene have come on, in milliseconds. See the eyes-on animation. */
const EYES_AT = [2970];
/** With reduced motion everyone just fades in. */
const EYES_AT_CALM = [300];

/** The mist and the eyes of someone who joins. In a fast scene the mist is gone once they're on. */
export function useArrivalSounds(playing: boolean, calm: boolean, fast: boolean) {
  const stopMist = useRef<(() => void) | null>(null);

  useEffect(() => {
    if (!playing || calm) return;
    const stop = sound.play("mist");
    stopMist.current = stop;
    return stop;
  }, [calm, playing]);

  useMoments(playing ? (calm ? EYES_AT_CALM : EYES_AT) : null, fast, () => {
    if (fast) stopMist.current?.();
    sound.play("eyes");
  });
}
