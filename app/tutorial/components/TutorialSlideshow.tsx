"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/app/components/Button";
import { InlineNotice } from "@/app/components/InlineNotice";
import { isInteractiveTarget } from "@/app/lib/interactiveTarget";
import { DECKS, type DeckName } from "@/lib/tutorial/copy";
import { gestureAction, keyAction, type SlideAction } from "@/lib/tutorial/slideInput";
import { firstPlace, nextPlace } from "@/lib/tutorial/slides";

/** How long a first line stands alone, if the player lets it. */
const ALONE_MS = 2600;

// The legend is white on pure black, with nothing around it. See docs/UI.md.
const LOOK: Record<DeckName, { panel: string; footer: string; button?: "night" }> = {
  prologue: {
    panel: "max-w-xl space-y-8 px-3 text-lg leading-loose text-white sm:text-xl sm:leading-loose",
    footer: "justify-between",
    button: "night",
  },
  beach: {
    panel:
      "max-w-2xl space-y-4 rounded-3xl bg-white/80 p-6 text-base leading-relaxed text-slate-700 shadow-float sm:p-9 sm:text-lg sm:leading-relaxed",
    footer: "gap-3",
  },
};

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
  const look = LOOK[deck];
  const legend = deck === "prologue";
  const reduceMotion = useReducedMotion();

  // Used to give immediate UX feedback when the last slide advances the server step.
  const [finishingStep, setFinishingStep] = useState(false);
  const [place, setPlace] = useState(() => firstPlace(slides, props.startAt ?? "first"));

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

  useEffect(() => {
    if (place.whole) return;
    const timer = setTimeout(() => setPlace({ index: place.index, whole: true }), ALONE_MS);
    return () => clearTimeout(timer);
  }, [place]);

  const { index, whole } = place;
  const waiting = Boolean(busy) || finishingStep;
  const canGoBack = index > 0 || (!legend && onBack !== undefined);

  const act = useCallback(
    (action: SlideAction) => {
      if (waiting) return;
      const next = nextPlace(place, action, slides);
      if (next === "before") {
        if (canGoBack) onBack?.();
        return;
      }
      if (next === "after") {
        setFinishingStep(true);
        onFinish();
        return;
      }
      // Back may be hidden on the first slide, so don't leave focus on it.
      if (legend && next.index === 0 && document.activeElement === backRef.current) {
        continueRef.current?.focus();
      }
      setPlace(next);
    },
    [canGoBack, legend, onBack, onFinish, place, slides, waiting],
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
      className="absolute inset-0 flex select-none flex-col pt-6 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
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

      <div ref={scrollerRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="flex min-h-full items-center justify-center px-5 pt-5 pb-10 sm:px-8" aria-live="polite">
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
              exit={{ opacity: 0, transition: fade(0.25) }}
              transition={fade(0.5)}
              className={`w-full text-pretty ${look.panel}`}
            >
              {slides[index].paragraphs.map((paragraph, i) => (
                // Keeps its place while it waits, so the first line never moves.
                <p
                  key={paragraph}
                  className={
                    slides[index].firstAlone && i > 0
                      ? `transition-opacity duration-700 motion-reduce:transition-none ${
                          whole ? "opacity-100" : "invisible opacity-0"
                        }`
                      : undefined
                  }
                >
                  {paragraph}
                </p>
              ))}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="mx-auto w-full max-w-md px-5 sm:px-8">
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
        <div className={`flex ${look.footer}`}>
          {/* Invisible rather than removed, so Continue never moves. */}
          <Button
            ref={backRef}
            variant={look.button ?? "quiet"}
            size={legend ? "lg" : "md"}
            className={canGoBack ? undefined : "invisible"}
            busy={waiting}
            onClick={() => act("back")}
          >
            Back
          </Button>
          {/* busy, not disabled, so focus stays here while the step saves. */}
          <Button
            ref={continueRef}
            variant={look.button}
            size={legend ? "lg" : "md"}
            className={legend ? "whitespace-nowrap" : "flex-1 whitespace-nowrap"}
            busy={waiting}
            onClick={() => act("next")}
          >
            {waiting ? "Continuing…" : "Continue"}
          </Button>
        </div>
      </div>
    </div>
  );
}
