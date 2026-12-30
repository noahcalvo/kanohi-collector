"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useSettled } from "../hooks/useSettled";
import { FAST_FORWARD } from "../lib/pace";
import { Button } from "./Button";
import { SceneFrame } from "./SceneFrame";

/** Everything fades in with reduced motion, all at once. */
export const CALM = "motion-reduce:animate-reveal-fade motion-reduce:[animation-delay:0ms]";

export interface ScenePlay {
  /** Until Continue is there. */
  moving: boolean;
  /** The player pressed before that, which speeds up the rest. */
  fast: boolean;
  /** Fades something in at this moment, in milliseconds. */
  fadeAt: (ms: number) => { className: string; style: CSSProperties };
}

/**
 * A short scene over the whole pale page, which ends with Continue. A press anywhere before
 * that fast forwards it, and once Continue is there the next press goes on.
 */
export function ScenePage({
  label,
  continueAt,
  more,
  align,
  fadeIn,
  settleMs = 0,
  onDone,
  onSkip,
  children,
}: {
  /** What a screen reader calls it. */
  label: string;
  /** When Continue comes, in milliseconds. */
  continueAt: number;
  /** Another scene follows. */
  more: boolean;
  align?: "center" | "top";
  fadeIn?: boolean;
  /** For this long, presses do nothing: they were meant for the page before it. */
  settleMs?: number;
  onDone: () => void;
  onSkip: () => void;
  children: (play: ScenePlay) => ReactNode;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);
  const contentId = useId();
  const [moving, setMoving] = useState(true);
  const [fast, setFast] = useState(false);
  const settled = useSettled(settleMs);

  // The button is out of sight at first, but Enter on it already works.
  useEffect(() => continueRef.current?.focus({ preventScroll: true }), []);

  const advance = () => {
    if (settled()) {
      if (!moving) {
        onDone();
        return;
      }
      setFast(true);
    }
    // A press beside the button took the focus from it.
    continueRef.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.repeat && ["Escape", "ArrowRight"].includes(event.key)) advance();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  // Every time, as some animations only start on the way.
  useEffect(() => {
    if (!fast) return;
    dialogRef.current
      ?.getAnimations({ subtree: true })
      .forEach((animation) => animation.updatePlaybackRate(FAST_FORWARD));
  });

  const fadeAt = (ms: number) => ({
    className: moving
      ? `animate-reveal-fade [animation-delay:var(--at)] motion-reduce:[animation-delay:0ms]`
      : "",
    style: { "--at": `${ms}ms` } as CSSProperties,
  });
  const ending = fadeAt(continueAt);

  return (
    // Anywhere will do, and so will Enter on the button: both end up here.
    <SceneFrame
      label={label}
      dialogRef={dialogRef}
      describedBy={contentId}
      onClick={advance}
      align={align}
      fadeIn={fadeIn}
    >
      <div id={contentId} className="relative flex w-full flex-col items-center">
        {children({ moving, fast, fadeAt })}
      </div>
      <div
        className={`relative mt-7 flex flex-col items-center gap-1 ${ending.className}`}
        style={ending.style}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) setMoving(false);
        }}
      >
        <Button
          ref={continueRef}
          // Held down, Enter presses it over and over, and would run through what comes next.
          onKeyDown={(event) => {
            if (event.key === "Enter" && event.repeat) event.preventDefault();
          }}
        >
          Continue
        </Button>
        {more && (
          <Button
            variant="quiet"
            size="sm"
            onClick={(event) => {
              event.stopPropagation();
              onSkip();
            }}
          >
            Skip
          </Button>
        )}
      </div>
    </SceneFrame>
  );
}
