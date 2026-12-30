"use client";

import { sound } from "../lib/sound/sound";
import { PackStack } from "./PackStack";
import { ScenePage } from "./ScenePage";

const TITLE = "Sounds of Mata Nui";

/** A pair of pixel notes in the air on either side of the pack. */
function Note() {
  return (
    <svg aria-hidden="true" viewBox="0 0 9 12" className="w-7 fill-current" shapeRendering="crispEdges">
      <path d="M3 1h3V0h3v4H7V3H5v7H4v1H1v-1H0V8h1V7h2z" />
    </svg>
  );
}

export function SoundScene({ onDone }: { onDone: () => void }) {
  return (
    <ScenePage label={TITLE} fadeIn continueAt={2300} more={false} onDone={onDone} onSkip={onDone}>
      {({ fadeAt }) => (
        <>
          <div {...fadeAt(350)}>
            <h2 className="font-voya-nui text-3xl leading-tight text-balance sm:text-4xl">{TITLE}</h2>
          </div>
          <div className="relative my-7 w-48 max-w-[70%] sm:w-64">
            <div {...fadeAt(950)} onAnimationStart={() => sound.play("named")}>
              <PackStack stored={1} />
            </div>
            <div className="absolute -left-12 top-1/3 -rotate-12 text-teal-600">
              <div {...fadeAt(1050)}><Note /></div>
            </div>
            <div className="absolute -right-12 top-[8%] rotate-12 text-sky-700">
              <div {...fadeAt(1250)}><Note /></div>
            </div>
          </div>
          <div {...fadeAt(1550)}>
            <p className="max-w-[30ch] text-[17px] leading-relaxed text-slate-800 text-balance">
              You earned a pack for turning on music and sound effects.
            </p>
          </div>
        </>
      )}
    </ScenePage>
  );
}
