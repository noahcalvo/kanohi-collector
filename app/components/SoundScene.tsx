"use client";

import { sound } from "../lib/sound/sound";

export const SOUND_TITLE = "Sounds of Mata Nui";
export const SOUND_REASON = "You earned a pack for turning on music and sound effects.";

/** A pair of pixel notes in the air on either side of the pack. */
function Note() {
  return (
    <svg aria-hidden="true" viewBox="0 0 9 12" className="w-7 fill-current" shapeRendering="crispEdges">
      <path d="M3 1h3V0h3v4H7V3H5v7H4v1H1v-1H0V8h1V7h2z" />
    </svg>
  );
}

/** Around the real pack, so the very first swipe can tear it. */
export function SoundScene() {
  return (
    <div className="pointer-events-none absolute inset-0 animate-reveal-fade text-center">
      <h2 className="absolute bottom-[82%] left-1/2 w-[90vw] -translate-x-1/2 font-voya-nui text-[length:min(2.25rem,7vw)] leading-tight text-balance">
        {SOUND_TITLE}
      </h2>
      <div
        className="absolute left-[3%] top-[41%] -rotate-12 animate-reveal-fade text-teal-600 [animation-delay:350ms] motion-reduce:[animation-delay:0ms]"
        onAnimationStart={() => sound.play("named")}
      >
        <Note />
      </div>
      <div className="absolute right-[3%] top-[29%] rotate-12 animate-reveal-fade text-sky-700 [animation-delay:500ms] motion-reduce:[animation-delay:0ms]">
        <Note />
      </div>
      <p className="absolute left-1/2 top-[81%] w-[86vw] max-w-[30ch] -translate-x-1/2 animate-reveal-fade text-[17px] leading-relaxed text-slate-800 text-balance [animation-delay:600ms] motion-reduce:[animation-delay:0ms]">
        {SOUND_REASON}
      </p>
    </div>
  );
}
