"use client";

import Image from "next/image";
import { useRef, type RefObject } from "react";
import { STORAGE_FULL_LINE, packHeadline } from "../../lib/packCopy";
import { lessonText } from "../../lib/story/lessons";
import { Button } from "./Button";
import { Lesson } from "./Lesson";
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
}: {
  /** Focusable from code, for when the button can't take focus back. */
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
}) {
  const buttonRef = useRef<HTMLButtonElement>(null);

  return (
    <section
      ref={areaRef}
      tabIndex={-1}
      aria-labelledby="pack-headline"
      className="flex flex-col items-center rounded-3xl py-2 text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
    >
      {/* A mouse and touch shortcut; the button below is the one keyboards and screen readers get. */}
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        disabled={!canOpen}
        // Keep focus out of the hidden element, and leave it on the real button
        // so it returns there when the dialog closes.
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          buttonRef.current?.focus({ preventScroll: true });
          onOpen();
        }}
        className="select-none transition duration-500 ease-out enabled:hover:scale-[1.03] enabled:active:scale-[0.99] disabled:opacity-60 motion-reduce:transform-none motion-reduce:transition-none"
      >
        <Image
          src="/pack/pack.png"
          alt=""
          width={256}
          height={192}
          className="h-auto w-52 drop-shadow-art"
          draggable={false}
          priority
        />
      </button>

      <h2 id="pack-headline" className="mt-4 text-xl font-semibold tracking-tight text-slate-900">
        {packHeadline(stored)}
      </h2>
      <Button ref={buttonRef} size="lg" className="mt-4" disabled={!canOpen} onClick={onOpen}>
        Open pack
      </Button>
      <div className="mt-3 min-h-5 text-pretty">
        {earningPaused ? (
          <p className="text-sm text-slate-600">{STORAGE_FULL_LINE}</p>
        ) : (
          <TimeToReadyCountdown seconds={secondsToNext} syncKey={syncKey} onReady={onCountdownReady} />
        )}
      </div>
      <Lesson
        id="packs"
        when={teach}
        text={lessonText.packs(capacity)}
        className="mt-3 w-full max-w-sm"
      />
    </section>
  );
}
