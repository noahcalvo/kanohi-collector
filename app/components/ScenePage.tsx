"use client";

import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useFocusTrap } from "../hooks/useFocusTrap";
import { FAST_FORWARD } from "../lib/pace";
import { Button } from "./Button";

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
  onDone: () => void;
  onSkip: () => void;
  children: (play: ScenePlay) => ReactNode;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);
  const contentId = useId();
  const [moving, setMoving] = useState(true);
  const [fast, setFast] = useState(false);
  useFocusTrap(dialogRef, true);

  // The button is out of sight at first, but Enter on it already works.
  useEffect(() => continueRef.current?.focus({ preventScroll: true }), []);

  const advance = () => {
    if (!moving) {
      onDone();
      return;
    }
    setFast(true);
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
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      aria-describedby={contentId}
      tabIndex={-1}
      // Anywhere will do, and so will Enter on the button: both end up here.
      onClick={advance}
      className="fixed inset-0 z-dialog h-[100dvh] overflow-y-auto overflow-x-hidden overscroll-contain bg-gradient-to-b from-[#e7f2fa] via-[#d8e7f1] to-[#eef5f9] text-slate-900 focus:outline-none"
    >
      <div className="relative flex min-h-full flex-col items-center justify-center overflow-clip px-7 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] text-center">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(70%_45%_at_50%_34%,#fff,rgb(255_255_255/0))]"
        />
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
          <Button ref={continueRef}>Continue</Button>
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
      </div>
    </div>
  );
}
