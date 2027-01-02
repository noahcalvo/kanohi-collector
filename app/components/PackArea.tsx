"use client";

import type { ReactNode, RefObject } from "react";
import { STORAGE_FULL_LINE, packHeadline } from "../../lib/packCopy";
import { lessonText } from "../../lib/story/lessons";
import { PACK_BOX } from "../lib/packLayout";
import { Lesson } from "./Lesson";
import { PackStack } from "./PackStack";
import { TimeToReadyCountdown } from "./TimeToReadyCountdown";

/** Home's focus: the pack, how many are ready, and when the next one comes. */
export function PackArea({
  areaRef,
  stored,
  capacity,
  teach,
  earningPaused,
  secondsToNext,
  syncKey,
  onCountdownReady,
  canOpen,
  onOpen,
  children,
}: {
  /** Focusable from code, for when the pack can't take focus back. */
  areaRef: RefObject<HTMLElement>;
  stored: number;
  /** How many packs there is room for. */
  capacity: number;
  /** Nothing else has the word, so a lesson may. */
  teach: boolean;
  earningPaused: boolean;
  secondsToNext: number;
  syncKey: unknown;
  onCountdownReady: () => void;
  canOpen: boolean;
  onOpen: () => void;
  /** The destination overlay and the time call under the timer. */
  children?: ReactNode;
}) {
  return (
    <section
      ref={areaRef}
      tabIndex={-1}
      aria-labelledby="pack-headline"
      className="relative flex flex-col items-center rounded-3xl py-2 text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
    >
      {/* The pack is the button. Keyboards and screen readers get it by its name. */}
      <button
        type="button"
        aria-label="Open pack"
        disabled={!canOpen}
        onClick={onOpen}
        className={`group ${PACK_BOX} select-none transition duration-500 ease-out focus:outline-none enabled:hover:scale-[1.03] enabled:active:scale-[0.97] enabled:active:duration-0 disabled:opacity-60 motion-reduce:transform-none motion-reduce:transition-none`}
      >
        <PackStack stored={stored} />
      </button>

      {/* The stack shows it to everyone else. */}
      <h2 id="pack-headline" className="sr-only">
        {packHeadline(stored)}
      </h2>
      <div className="mt-6 min-h-5 text-pretty">
        {earningPaused ? (
          <p className="text-sm text-slate-600">{STORAGE_FULL_LINE}</p>
        ) : (
          <TimeToReadyCountdown seconds={secondsToNext} syncKey={syncKey} onReady={onCountdownReady} />
        )}
      </div>
      {children}
      <Lesson
        id="packs"
        when={teach}
        text={lessonText.packs(capacity)}
        className="mt-3 w-full max-w-sm"
      />
    </section>
  );
}
