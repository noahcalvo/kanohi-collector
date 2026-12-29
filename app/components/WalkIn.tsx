"use client";

import { useEffect, useRef, useState } from "react";
import { PATH } from "../../lib/story/text";
import { useTyping } from "../hooks/useTyping";
import { RegionSign } from "./RegionSign";
import { TypedText } from "./TypedText";

/** The screen has to turn to mist first. */
const START_MS = 1400;
/** How long each part of the way lasts, once the line has been typed. */
const PARTS = [
  { part: "read", ms: 2000 },
  { part: "mist", ms: 1800 },
  { part: "place", ms: 3200 },
  { part: "gone", ms: 1200 },
] as const;
type Part = "typing" | (typeof PARTS)[number]["part"];

/**
 * The way from the beach to the very first friend: a line, nothing but mist for a while, then
 * where you've come to. A press goes on to the next of these.
 */
export function WalkIn({ region, onArrive }: { region: string | null; onArrive: () => void }) {
  const [part, setPart] = useState<Part>("typing");
  const count = useTyping(PATH, {
    typing: part === "typing",
    startMs: START_MS,
    onDone: () => setPart("read"),
  });
  const onArriveRef = useRef(onArrive);
  onArriveRef.current = onArrive;

  useEffect(() => {
    const at = PARTS.findIndex((p) => p.part === part);
    const goOn = () => {
      const next = PARTS[at + 1];
      if (next) setPart(next.part);
      else onArriveRef.current();
    };
    const timer = at === -1 ? undefined : setTimeout(goOn, PARTS[at].ms);

    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.repeat && [" ", "Enter", "Escape"].includes(event.key)) goOn();
    };
    window.addEventListener("click", goOn);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("click", goOn);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [part]);

  const reading = part === "typing" || part === "read";
  const fade = "transition-opacity duration-1000 ease-in-out";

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
