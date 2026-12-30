"use client";

import { useCallback, useEffect, useRef, type RefObject } from "react";
import type { CharacterId } from "../../lib/types";
import { faceFrames } from "../lib/faceTap";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

/**
 * Plays someone's answer to a tap on the picture in `boxRef`. A tap while it plays does
 * nothing, which also keeps the flashes apart. `equipping` stops it, as a mask that's put
 * on moves the same parts. The animations only lie over their styles, so nothing is left
 * behind when they end or are stopped.
 */
export function useFaceTap(
  character: CharacterId,
  boxRef: RefObject<HTMLElement>,
  equipping: boolean,
) {
  const calm = usePrefersReducedMotion();
  const playing = useRef<Animation[]>([]);

  const stop = useCallback(() => {
    playing.current.forEach((animation) => animation.cancel());
    playing.current = [];
  }, []);
  useEffect(() => {
    if (equipping) stop();
  }, [equipping, stop]);
  useEffect(() => stop, [stop]);

  return useCallback(() => {
    const box = boxRef.current;
    const busy = playing.current.some(({ playState }) => playState === "running");
    if (!box || equipping || busy) return;

    const { ms, eyes, flash, head, wink } = faceFrames(character, calm);
    const parts = (names: string[]) =>
      names.flatMap((name) => Array.from(box.querySelectorAll(`[data-part="${name}"]`)));
    const lit = parts(["eyes", "eye-light"]);
    const flashing = parts(["eye-flash"]);
    playing.current = [
      ...lit.map((el) => el.animate(eyes, ms)),
      ...flashing.map((el) => el.animate(flash, ms)),
      // The whole box: moving anything in it would stop the glow from blending with the mask.
      ...(head ? [box.animate(head, ms)] : []),
      ...(wink ? [...lit, ...flashing].map((el) => el.animate(wink, ms)) : []),
    ];
  }, [boxRef, calm, character, equipping]);
}
