"use client";

import { useEffect, useRef, useState } from "react";
import { FAST_FORWARD } from "@/app/lib/pace";

/** One eye, a pixel to a letter: `#` glows and `o` is its pale middle. The other one is its mirror image. */
const EYE = [
  "##..........",
  "#####.......",
  "###oo###....",
  ".##oooo####.",
  "..##ooooo###",
  "....#######.",
];
const WIDTH = 34;
const PIXELS = EYE.flatMap((row, y) =>
  row.split("").flatMap((pixel, x) =>
    pixel === "." ? [] : [x, WIDTH - 1 - x].map((at) => ({ x: at, y, pale: pixel === "o" })),
  ),
);

/**
 * Two eyes in the dark above the legend, looking at whoever reads it. They blink open if they
 * come while the words are typed, and are simply there for whoever comes back to the slide.
 * TypedSlide sets `--above-text`, so they never touch the words, on a low screen either.
 */
export function MakutaEyes({ opening, fast }: { opening: boolean; fast: boolean }) {
  // Read once: the words end while the eyes are still opening.
  const [blinks] = useState(opening);
  const lidsRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    if (!fast) return;
    lidsRef.current
      ?.getAnimations()
      .forEach((animation) => animation.updatePlaybackRate(FAST_FORWARD));
  }, [fast]);

  return (
    <div
      data-part="makuta-eyes"
      aria-hidden="true"
      // The glow is on the parent, so that it keeps its size while the lids move.
      className="pointer-events-none fixed inset-x-0 top-0 flex h-[var(--above-text)] transform-gpu items-center justify-center [filter:drop-shadow(0_0_5px_rgb(255_42_24))_drop-shadow(0_0_20px_rgb(255_42_24/0.7))]"
    >
      <svg
        ref={lidsRef}
        viewBox={`0 0 ${WIDTH} ${EYE.length}`}
        shapeRendering="crispEdges"
        className={`w-[min(56vw,38vh,17rem)] ${blinks ? "animate-blink-open motion-reduce:animate-none" : ""}`}
      >
        {PIXELS.map(({ x, y, pale }) => (
          <rect key={`${x},${y}`} x={x} y={y} width="1" height="1" fill={pale ? "#ffd8c4" : "#ff3a22"} />
        ))}
      </svg>
    </div>
  );
}
