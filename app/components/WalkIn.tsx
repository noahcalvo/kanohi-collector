"use client";

import { useEffect, useState } from "react";
import { PATH } from "../../lib/story/text";
import { useMoments } from "../hooks/useMoments";
import { useTyping } from "../hooks/useTyping";
import { RegionSign } from "./RegionSign";
import { TypedText } from "./TypedText";

/** The screen has to turn to mist first. */
const START_MS = 1400;
/** The parts of the way once the line has been typed, and when each one ends. */
const PARTS = ["read", "mist", "place", "gone"] as const;
const PART_ENDS = [2000, 3800, 7000, 8200];
type Part = "typing" | (typeof PARTS)[number];

/**
 * The way from the beach to the very first friend: a line, nothing but mist for a while, then
 * where you've come to. A press speeds up the rest of it.
 */
export function WalkIn({ region, onArrive }: { region: string | null; onArrive: () => void }) {
  const [part, setPart] = useState<Part>("typing");
  const [fast, setFast] = useState(false);
  const count = useTyping(PATH, {
    typing: part === "typing",
    fast,
    startMs: START_MS,
    voice: "island",
    onDone: () => setPart("read"),
  });
  useMoments(part === "typing" ? null : PART_ENDS, fast, (ended) => {
    if (ended < PARTS.length) setPart(PARTS[ended]);
    else onArrive();
  });

  useEffect(() => {
    const hurry = () => setFast(true);
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.repeat && [" ", "Enter", "ArrowRight", "Escape"].includes(event.key)) hurry();
    };
    window.addEventListener("click", hurry);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("click", hurry);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const reading = part === "typing" || part === "read";
  const fade = `transition-opacity ease-in-out ${fast ? "duration-[400ms]" : "duration-1000"}`;

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center px-7">
      <p
        className={`max-w-xl text-lg leading-loose text-slate-800 text-balance sm:text-xl sm:leading-loose ${fade} ${
          reading ? "opacity-100" : "opacity-0"
        }`}
      >
        <TypedText text={PATH} count={count} />
      </p>
      {region && (
        <p
          role="status"
          className={`absolute flex items-center gap-3 font-voya-nui text-2xl ${fade} ${
            part === "place" ? "opacity-100" : "opacity-0"
          }`}
        >
          {part !== "typing" && part !== "read" && part !== "mist" && (
            <>
              <RegionSign region={region} className="h-7 w-7" />
              {region}
            </>
          )}
        </p>
      )}
    </div>
  );
}
