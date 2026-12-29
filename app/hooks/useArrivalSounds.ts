"use client";

import { useEffect, useRef } from "react";
import { sound } from "../lib/sound/sound";

/** When the eyes in the scene have come on, in seconds. See the eyes-on animation. */
const EYES_AT = 2.97;
/** With reduced motion everyone just fades in. */
const EYES_AT_CALM = 0.3;

/** The mist and the eyes of someone who joins. A press that ends the motion lights the eyes. */
export function useArrivalSounds(moving: boolean, calm: boolean) {
  const eyesAt = useRef(0);

  useEffect(() => {
    if (!moving) {
      if (performance.now() < eyesAt.current) sound.play("eyes");
      return;
    }
    const delay = calm ? EYES_AT_CALM : EYES_AT;
    eyesAt.current = performance.now() + delay * 1000;
    const stopMist = calm ? null : sound.play("mist");
    const stopEyes = sound.play("eyes", { delay });
    return () => {
      stopMist?.();
      // Once they're on, they may ring on.
      if (performance.now() < eyesAt.current) stopEyes();
    };
  }, [calm, moving]);
}
