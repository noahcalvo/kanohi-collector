"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Play } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { TypedSlide } from "./TypedSlide";
import { Button } from "@/app/components/Button";
import { InlineNotice } from "@/app/components/InlineNotice";
import { useMoments } from "@/app/hooks/useMoments";
import { isInteractiveTarget } from "@/app/lib/interactiveTarget";
import { DECKS, type DeckName } from "@/lib/tutorial/copy";
import { gestureAction, keyAction, type SlideAction } from "@/lib/tutorial/slideInput";
import { beatsOf, nextReading, startReading, type ReadingEvent } from "@/lib/tutorial/slides";

/** Before the first letter of a slide, and of the rest of one. */
const START_MS = 500;
const REST_OF_SLIDE_MS = 200;
/** The pale beach comes up first. */
const BEACH_START_MS = 1600;
/** Nothing but the dark, before the oldest words there are. */
const DARK_MS = 1500;
/** With the words that just came, before anything else shows. */
const REST = [1000];

export function TutorialSlideshow(props: {
  deck: DeckName;
  /** Last, for whoever comes back from the deck after it. */
  startAt?: "first" | "last";
  reviewMode: boolean;
  error?: string | null;
  busy?: boolean;
  onFinish: () => void;
  /** Leads back out of the first slide. Nothing is before the prologue. */
  onBack?: () => void;
  /** Set when the progress shown is missing or out of date. */
  onRetry?: () => void;
  focusOnMount?: boolean;
}) {
  const { deck, busy, onFinish, onBack } = props;
  const slides = DECKS[deck];
  const beats = useMemo(() => beatsOf(slides), [slides]);
  // White on pure black, with nothing around it. See docs/UI.md.
  const legend = deck === "prologue";
  const reduceMotion = useReducedMotion();

  // Used to give immediate UX feedback when the last slide advances the server step.
  const [finishingStep, setFinishingStep] = useState(false);
  const [reading, setReading] = useState(() => startReading(beats, props.startAt ?? "first"));

  const backRef = useRef<HTMLButtonElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const pressRef = useRef<{ pointerId: number; x: number; y: number } | null>(null);

  // Read once: it is about how this deck arrived.
  const focusOnMountRef = useRef(props.focusOnMount);
  useEffect(() => {
    if (focusOnMountRef.current) continueRef.current?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (!props.error) return;
    setFinishingStep(false);
  }, [props.error]);

  const { phase } = reading;
  const beat = beats[reading.beat];
  const index = beat.slide;
  const ready = phase === "ready";
  const waiting = Boolean(busy) || finishingStep;
  const canGoBack = index > 0 || (!legend && onBack !== undefined);

  /** What the clock says. The end of the deck is the player's alone. */
  const onTime = useCallback(
    (event: Extract<ReadingEvent, { beat: number }>) =>
      setReading((now) => {
        const next = nextReading(beats, now, event);
        return typeof next === "string" ? now : next;
      }),
    [beats],
  );

  useMoments(phase === "resting" ? REST : null, reading.fast, () =>
    onTime({ type: "rested", beat: reading.beat }),
  );

  const act = useCallback(
    (action: SlideAction) => {
      if (waiting) return;
      const next = nextReading(beats, reading, { type: action });
      if (next === "before") {
        if (canGoBack) onBack?.();
        return;
      }
      if (next === "after") {
        setFinishingStep(true);
        onFinish();
        return;
      }
      // Back does nothing on the first slide, so don't leave focus on it.
      if (legend && beats[next.beat].slide === 0 && document.activeElement === backRef.current) {
        continueRef.current?.focus();
      }
      setReading(next);
    },
    [beats, canGoBack, legend, onBack, onFinish, reading, waiting],
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // A held key counts once, on a focused button too.
      if (e.repeat) {
        if (keyAction(e.key, false)) e.preventDefault();
        return;
      }
      const action = keyAction(e.key, isInteractiveTarget(e.target));
      if (!action) return;
      e.preventDefault();
      act(action);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [act]);

  const fade = (duration: number) => ({ duration: reduceMotion ? 0 : duration, ease: "easeOut" as const });

  return (
    <div
      role="region"
      aria-label="Introduction"
      // As much room above the text as the controls take below it, so it's centered on the screen.
      // The beach also clears the mute button in the corner.
      className={`absolute inset-0 flex select-none flex-col pb-[max(1.25rem,env(safe-area-inset-bottom))] ${
        legend
          ? "pt-[calc(max(1.25rem,env(safe-area-inset-bottom))+2.5rem)]"
          : "pt-[max(calc(env(safe-area-inset-top)+3rem),calc(max(1.25rem,env(safe-area-inset-bottom))+3.625rem))]"
      }`}
      style={{ touchAction: "pan-y" }}
      // A press on a button is the button's alone: it is never also a tap or swipe.
      onPointerDown={(e) => {
        if (!e.isPrimary || e.button !== 0 || isInteractiveTarget(e.target)) return;
        pressRef.current = { pointerId: e.pointerId, x: e.clientX, y: e.clientY };
      }}
      onPointerUp={(e) => {
        const press = pressRef.current;
        if (!press || press.pointerId !== e.pointerId) return;
        pressRef.current = null;
        const action = gestureAction(e.clientX - press.x, e.clientY - press.y);
        if (action) act(action);
      }}
      onPointerCancel={() => {
        pressRef.current = null;
      }}
    >
      <div className="mx-auto w-full max-w-2xl px-5 text-center sm:px-8">
        {props.reviewMode && !legend ? (
          <div className="text-xs text-slate-500">
            Review mode — rewards are not granted.
          </div>
        ) : null}
        {props.error ? (
          <div className="mt-2">
            <InlineNotice
              tone="error"
              message={props.error}
              actionLabel="Retry"
              onAction={props.onRetry}
            />
          </div>
        ) : null}
      </div>

      {/* All of what's coming at once, as a screen reader would stumble over single letters. */}
      <p className="sr-only" role="status">
        {slides[index].paragraphs.slice(0, beat.to).join(" ")}
      </p>
      {/* No scrollbar until every line is in its place: it would push the words aside. */}
      <div
        ref={scrollerRef}
        aria-hidden="true"
        className={`relative min-h-0 flex-1 overflow-x-hidden overscroll-contain ${
          ready ? "overflow-y-auto" : "overflow-y-hidden"
        }`}
      >
        <AnimatePresence
          mode="wait"
          onExitComplete={() => {
            if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
          }}
        >
          <motion.div
            key={index}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: fade(0.4) }}
            transition={fade(0.3)}
            className="absolute inset-0"
          >
            <TypedSlide
              paragraphs={slides[index].paragraphs}
              beat={beat}
              typing={phase === "typing"}
              fast={reading.fast}
              startMs={
                beat.from > 0
                  ? REST_OF_SLIDE_MS
                  : slides[index].firstAlone
                    ? DARK_MS
                    : deck === "beach" && index === 0
                      ? BEACH_START_MS
                      : START_MS
              }
              voice={legend ? "legend" : "island"}
              eyesAfter={slides[index].eyesAfter}
              onTyped={() => onTime({ type: "typed", beat: reading.beat })}
              className={`space-y-6 text-lg leading-loose sm:text-xl sm:leading-loose ${
                legend ? "text-white" : "text-slate-800"
              }`}
            />
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Out of sight until the words have had their time. A press before that speeds them up. */}
      <div
        className={`mx-auto w-full max-w-md px-5 transition-opacity duration-700 ease-out motion-reduce:transition-none sm:px-8 ${
          ready || props.error ? "opacity-100" : "opacity-0"
        }`}
      >
        {!legend && (
          <div className="mb-3 flex justify-center gap-1.5" aria-hidden="true">
            {slides.map((_, i) => (
              <span
                key={i}
                className={`h-1.5 w-1.5 rounded-full ${i === index ? "bg-slate-600" : "bg-slate-300"}`}
              />
            ))}
          </div>
        )}
        <span className="sr-only">
          Slide {index + 1} of {slides.length}
        </span>
        <div className="flex justify-center">
          <Button
            ref={backRef}
            variant={legend ? "night" : "quiet"}
            aria-label="Back"
            disabled={!canGoBack}
            busy={waiting}
            onClick={() => act("back")}
          >
            {/* Faint rather than gone, so the two stay a pair in the middle. */}
            <Play
              aria-hidden="true"
              className={`h-5 w-5 rotate-180 fill-current ${canGoBack ? "" : "opacity-30"}`}
            />
          </Button>
          {/* busy, not disabled, so focus stays here while the step saves. */}
          <Button
            ref={continueRef}
            variant={legend ? "night" : "quiet"}
            aria-label={waiting ? "Continuing…" : "Continue"}
            busy={waiting}
            onClick={() => act("next")}
          >
            <Play aria-hidden="true" className="h-5 w-5 fill-current" />
          </Button>
        </div>
      </div>
    </div>
  );
}
