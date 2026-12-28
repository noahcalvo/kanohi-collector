"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/app/components/Button";
import { InlineNotice } from "@/app/components/InlineNotice";
import { isInteractiveTarget } from "@/app/lib/interactiveTarget";
import type { TutorialCopyBlock } from "@/lib/tutorial/copy";
import { gestureAction, keyAction, type SlideAction } from "@/lib/tutorial/slideInput";

type TutorialSlide = NonNullable<TutorialCopyBlock["slides"]>[number];

const EMPTY_SLIDE: TutorialSlide = {};

// The copy is plain HTML; its look lives here.
const BODY_CLASSES =
  "space-y-4 text-base leading-relaxed text-slate-600 sm:text-lg " +
  "[&_ul]:flex [&_ul]:flex-col [&_ul]:gap-2 sm:[&_ul]:flex-row sm:[&_ul]:gap-3 " +
  "[&_li]:flex-1 [&_li]:rounded-2xl [&_li]:bg-slate-100/80 [&_li]:px-4 [&_li]:py-2.5 sm:[&_li]:p-3 " +
  "[&_li]:text-balance [&_b]:text-slate-900 sm:[&_b]:block sm:[&_b]:text-xl";
const CAPTION_CLASSES =
  "max-w-sm text-pretty p-2 text-sm text-slate-600 [&_h2]:mb-1 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-slate-900";

export function TutorialSlideshow(props: {
  stepLabel: string;
  copy: TutorialCopyBlock;
  reviewMode: boolean;
  error?: string | null;
  busy?: boolean;
  onCompleteRecord: () => void;
  /** Set when the progress shown is missing or out of date. */
  onRetry?: () => void;
  focusOnMount?: boolean;
}) {
  const busy = props.busy;
  const onCompleteRecord = props.onCompleteRecord;
  const reduceMotion = useReducedMotion();

  // Used to give immediate UX feedback when the last slide advances the server step.
  const [finishingStep, setFinishingStep] = useState(false);
  const [index, setIndex] = useState(0);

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

  const slides = props.copy.slides?.length ? props.copy.slides : [EMPTY_SLIDE];
  const safeIndex = Math.min(index, slides.length - 1);
  const isLast = safeIndex === slides.length - 1;
  const current = slides[safeIndex];
  const waiting = Boolean(busy) || finishingStep;

  const act = useCallback(
    (action: SlideAction) => {
      if (waiting) return;
      if (action === "back") {
        // Back is hidden on the first slide, so don't leave focus on it.
        if (safeIndex <= 1 && document.activeElement === backRef.current) {
          continueRef.current?.focus();
        }
        setIndex(Math.max(0, safeIndex - 1));
        return;
      }
      if (!isLast) {
        setIndex(safeIndex + 1);
        return;
      }
      setFinishingStep(true);
      onCompleteRecord();
    },
    [isLast, onCompleteRecord, safeIndex, waiting],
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
      aria-label="Tutorial slideshow"
    >
      <header className="mx-auto w-full max-w-2xl px-5 text-center sm:px-8">
        <div className="text-xs text-slate-500">
          Tutorial • {props.stepLabel}
        </div>
        <h2 className="mt-1 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
          {props.copy.heading}
        </h2>
        {props.reviewMode ? (
          <div className="mt-1 text-xs text-slate-500">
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
      </header>

      <div ref={scrollerRef} className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="flex min-h-full items-center justify-center px-5 pt-5 pb-10 sm:px-8" aria-live="polite">
          <AnimatePresence
            mode="wait"
            onExitComplete={() => {
              if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
            }}
          >
            <motion.div
              key={safeIndex}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: fade(0.25) }}
              transition={fade(0.5)}
              className="w-full max-w-2xl space-y-6 rounded-3xl bg-white/80 p-5 shadow-float sm:p-9"
            >
              {current.quote && (
                <figure className="space-y-3">
                  <blockquote className="text-lg italic tracking-wide text-slate-800">
                    &quot;{current.quote}&quot;
                  </blockquote>
                  <figcaption className="text-xs text-slate-500">{current.source}</figcaption>
                </figure>
              )}

              {current.body ? (
                <div className={current.quote && "border-t border-slate-200/60 pt-6"}>
                  <div className={BODY_CLASSES} dangerouslySetInnerHTML={{ __html: current.body }} />
                </div>
              ) : null}

              {current.imagesrc && (
                <div
                  className={`gap-x-2 ${
                    current.imageFill ? "flex flex-col items-center" : "flex flex-row items-start"
                  }`}
                >
                  {current.imageFill ? (
                    // FULL-WIDTH IMAGE (fill)
                    <div className="relative aspect-[3/1] w-full">
                      <Image
                        src={current.imagesrc}
                        alt=""
                        fill
                        sizes="100vw"
                        className="object-contain"
                        draggable={false}
                      />
                    </div>
                  ) : (
                    // SIDE-BY-SIDE IMAGE (fixed size)
                    <Image
                      src={current.imagesrc}
                      alt=""
                      width={128}
                      height={128}
                      sizes="128px"
                      className="h-auto w-24 shrink-0 object-contain sm:w-32"
                      draggable={false}
                    />
                  )}
                  {current.imageDescription && (
                    <div
                      className={CAPTION_CLASSES}
                      dangerouslySetInnerHTML={{ __html: current.imageDescription }}
                    />
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <footer className="mx-auto w-full max-w-md px-5 sm:px-8">
        <div className="flex justify-center gap-1.5" aria-hidden="true">
          {slides.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 w-1.5 rounded-full ${i === safeIndex ? "bg-slate-600" : "bg-slate-300"}`}
            />
          ))}
        </div>
        <span className="sr-only">
          Slide {safeIndex + 1} of {slides.length}
        </span>
        <div className="mt-3 flex gap-3">
          {/* Invisible rather than removed, so Continue never moves. */}
          <Button
            ref={backRef}
            variant="quiet"
            className={safeIndex === 0 ? "invisible" : undefined}
            busy={waiting}
            onClick={() => act("back")}
          >
            Back
          </Button>
          {/* busy, not disabled, so focus stays here while the step saves. */}
          <Button
            ref={continueRef}
            className="flex-1 whitespace-nowrap"
            busy={waiting}
            onClick={() => act("next")}
          >
            {waiting ? "Continuing…" : (isLast && props.copy.finalCta) || "Continue"}
          </Button>
        </div>
      </footer>
    </div>
  );
}
