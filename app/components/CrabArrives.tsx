"use client";

import { useEffect, useRef, useState } from "react";
import { useSeen } from "../hooks/useSeen";
import { Crab } from "./Crab";

/** The packs it has already come with, so going to another page and back doesn't replay it. */
const greeted = new Set<string>();

/** Left to right, once the crab has mostly faded in, and in the crab's own pixels: 2 across on the page. */
const MARKS = [
  { tilt: "-rotate-[18deg]", drop: "mt-1", delay: 420 },
  { tilt: "", drop: "", delay: 300 },
  { tilt: "rotate-[18deg]", drop: "mt-1", delay: 540 },
];

/**
 * The crab as it comes to Home with a pack. The first time the player sees it with this one, it
 * scurries on the spot, and exclamation marks come up over its head and fade away.
 * Give it the pack's key as its `key` too, as each pack is a new visit.
 */
export function CrabArrives({ pack, hidden }: { pack: string; hidden: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeen(ref, !hidden);
  const [isNew] = useState(() => !greeted.has(pack));
  const greets = seen && isNew;

  useEffect(() => {
    if (seen) greeted.add(pack);
  }, [seen, pack]);

  return (
    <div ref={ref} className="relative shrink-0 animate-reveal-fade">
      <Crab size="lg" className={greets ? "animate-scurry motion-reduce:animate-none" : ""} />
      {greets && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -top-2.5 flex justify-center gap-1.5 text-orange-600"
        >
          {MARKS.map(({ tilt, drop, delay }) => (
            <span
              key={delay}
              className={`${drop} animate-exclaim motion-reduce:animate-exclaim-calm`}
              style={{ animationDelay: `${delay}ms` }}
            >
              <svg width="4" height="16" viewBox="0 0 2 8" fill="currentColor" className={tilt}>
                <path d="M0 0h2v5H0zM0 6h2v2H0z" />
              </svg>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
