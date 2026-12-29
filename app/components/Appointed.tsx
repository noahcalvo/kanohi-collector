"use client";

import { useRef } from "react";
import { APPOINTED } from "../../lib/story/chronicleText";
import { useSeen } from "../hooks/useSeen";

/** Your title, under the passage that gives it to you. */
export function Appointed() {
  return (
    <>
      <Rule />
      <Title />
    </>
  );
}

/**
 * The first time: the rule catches the light once, like the bay does, and the title comes in.
 * Neither starts while it's `held`.
 */
export function JustAppointed({ held = false }: { held?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useSeen(ref) && !held;
  return (
    <div ref={ref}>
      <Rule glint={seen} />
      <Title
        className={`${
          seen ? "animate-reveal-fade [animation-delay:900ms]" : "opacity-0"
        } motion-reduce:animate-none motion-reduce:opacity-100`}
      />
    </div>
  );
}

function Rule({ glint = false }: { glint?: boolean }) {
  return (
    <div aria-hidden="true" className="relative mx-auto mt-6 h-0.5 w-32 overflow-hidden rounded-full bg-sky-200">
      {glint && (
        <div className="absolute inset-0 animate-first-light bg-gradient-to-r from-transparent via-sky-500 to-transparent motion-reduce:hidden" />
      )}
    </div>
  );
}

function Title({ className = "" }: { className?: string }) {
  return <p className={`mt-3 text-center italic text-slate-800 ${className}`}>{APPOINTED}</p>;
}
