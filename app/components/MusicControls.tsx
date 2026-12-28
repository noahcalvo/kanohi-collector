"use client";

import { Volume2, VolumeX } from "lucide-react";
import { useId } from "react";
import { useMusic } from "../hooks/useMusic";

const FOCUS_RING =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60";

/** The round speaker button. */
export function MusicButton() {
  const { on, supported, setOn } = useMusic();
  if (!supported) return null;
  const Icon = on ? Volume2 : VolumeX;

  return (
    <button
      type="button"
      aria-label="Music"
      aria-pressed={on}
      title={on ? "Turn music off" : "Turn music on"}
      onClick={() => setOn(!on)}
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-slate-200/70 bg-white/70 shadow-soft transition ease-out hover:bg-white/80 active:scale-[0.99] ${FOCUS_RING} ${on ? "text-slate-900" : "text-slate-500"}`}
    >
      <Icon aria-hidden="true" className="h-5 w-5" />
    </button>
  );
}

/** The same setting as a labelled switch. */
export function MusicSwitch() {
  const id = useId();
  const { on, supported, setOn } = useMusic();
  if (!supported) return null;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-labelledby={`${id}-name`}
      aria-describedby={`${id}-about`}
      onClick={() => setOn(!on)}
      className={`flex min-h-11 w-full items-center justify-between gap-4 rounded-lg text-left ${FOCUS_RING}`}
    >
      <span>
        <span id={`${id}-name`} className="block font-semibold">Music</span>
        <span id={`${id}-about`} className="block text-sm text-slate-600">
          Quiet sounds of a mysterious island
        </span>
      </span>
      <span
        aria-hidden="true"
        className={`flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-300 ease-out ${on ? "bg-slate-900/90" : "bg-slate-300"}`}
      >
        <span
          className={`h-6 w-6 rounded-full bg-white shadow-soft transition-transform duration-300 ease-out motion-reduce:transition-none ${on ? "translate-x-5" : ""}`}
        />
      </span>
    </button>
  );
}
