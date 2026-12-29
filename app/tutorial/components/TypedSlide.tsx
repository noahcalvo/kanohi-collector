"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { MakutaEyes } from "./MakutaEyes";
import { TypedText } from "@/app/components/TypedText";
import { useTyping } from "@/app/hooks/useTyping";
import type { TypingVoice } from "@/app/lib/sound/typingSounds";
import { riseOf } from "@/app/lib/typing";
import { wordsShow, type Beat } from "@/lib/tutorial/slides";

/**
 * The text of a slide, typed from the middle of the screen: every new line lifts the ones
 * before it, so that together they stay in the middle. It fills its parent, which needs a position.
 */
export function TypedSlide({
  paragraphs,
  beat,
  typing,
  fast,
  startMs,
  voice,
  eyesAfter,
  onTyped,
  className,
}: {
  paragraphs: readonly string[];
  /** The paragraphs that come now. The ones before them stay, the ones after aren't there yet. */
  beat: Beat;
  typing: boolean;
  /** Faster, as the player pressed. */
  fast: boolean;
  startMs: number;
  voice: TypingVoice;
  /** The words that open Makuta's eyes. */
  eyesAfter?: string;
  onTyped: () => void;
  className: string;
}) {
  const coming = paragraphs.slice(beat.from, beat.to);
  const count = useTyping(coming.join("\n"), { typing, fast, startMs, voice, onDone: onTyped });

  // How many letters of each paragraph show, and which one is being typed.
  let left = count;
  let current = beat.from;
  const shownSoFar = paragraphs.slice(0, beat.to);
  const counts = shownSoFar.map((paragraph, i) => {
    if (i < beat.from) return paragraph.length;
    if (left < 0) return 0;
    current = i;
    const shown = Math.min(left, paragraph.length);
    left -= paragraph.length + 1;
    return shown;
  });

  const blockRef = useRef<HTMLDivElement>(null);
  const edgeRef = useRef<HTMLSpanElement>(null);
  const placed = useRef(false);

  const place = () => {
    const [block, edge] = [blockRef.current, edgeRef.current];
    const room = block?.parentElement;
    if (!block || !edge || !room) return;
    // The edge is only as high as its letters, not as the whole line.
    const lineHeight = parseFloat(getComputedStyle(edge).lineHeight) || edge.offsetHeight;
    const rise = riseOf({
      typed: edge.offsetTop + (edge.offsetHeight + lineHeight) / 2,
      room: room.clientHeight,
      typing,
    });
    block.style.transitionProperty = placed.current ? "" : "none";
    block.style.transform = `translateY(${-rise}px)`;
    placed.current = true;
    // The dark over the whole text, for the eyes. Letters still to come already have their room.
    const above = room.getBoundingClientRect().top + Math.max(0, room.clientHeight - block.offsetHeight) / 2;
    room.style.setProperty("--above-text", `${above}px`);
  };
  const placeRef = useRef(place);
  placeRef.current = place;

  useLayoutEffect(() => placeRef.current(), [count, current, typing]);
  useEffect(() => {
    const onResize = () => {
      placed.current = false;
      placeRef.current();
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <div className="absolute inset-0 px-6 sm:px-8">
      {eyesAfter && wordsShow(paragraphs, counts, eyesAfter) && (
        <MakutaEyes opening={typing} fast={fast} />
      )}
      <div
        ref={blockRef}
        className="absolute inset-x-6 top-1/2 transition-transform duration-500 ease-out motion-reduce:transition-none sm:inset-x-8"
      >
        <div className={`mx-auto max-w-xl text-center text-balance ${className}`}>
          {shownSoFar.map((paragraph, i) => (
            <p key={paragraph}>
              <TypedText
                text={paragraph}
                count={counts[i]}
                edgeRef={i === current ? edgeRef : undefined}
              />
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
