"use client";

import { useEffect, useRef } from "react";
import { music } from "../lib/ambient/music";
import type { Stage } from "../lib/ambient/player";
import { sound } from "../lib/sound/sound";

/**
 * The first sound of the player's own story is the sea, as they wake up on the beach. The
 * island goes on from there, unless they turned music off: then one wave comes in and leaves
 * it quiet.
 */
export function useTutorialAudio(stage: Stage) {
  const stopWave = useRef<() => void>();

  // Already in the black, so that a tap there can unlock the audio for the beach.
  useEffect(() => music.onUnlessChosen(), []);

  useEffect(() => {
    music.setStage(stage);
    if (stage === "silence") stopWave.current?.();
    if (stage === "shore" && !music.isOn()) stopWave.current = sound.play("wave");
  }, [stage]);

  useEffect(
    () => () => {
      stopWave.current?.();
      music.setStage("everywhere");
    },
    [],
  );
}
