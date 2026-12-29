"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { TypedText } from "@/app/components/TypedText";
import { useTyping } from "@/app/hooks/useTyping";
import type { Beat } from "@/lib/tutorial/slides";

/**
 * The text of a slide, typed like on paper: the line being typed stays in the middle of the
 * screen, and the ones before it rise. It fills its parent, which needs a position.
 */
export function TypedSlide({
  paragraphs,
  beat,
  typing,
  startMs,
  onTyped,
  className,
}: {
  paragraphs: readonly string[];
  /** The paragraphs that come now. The ones before them stay, the ones after wait. */
  beat: Beat;
  typing: boolean;
  startMs: number;
  onTyped: () => void;
  className: string;
}) {
  const coming = paragraphs.slice(beat.from, beat.to);
  const count = useTyping(coming.join("\n"), { typing, startMs, onDone: onTyped });

  // How many letters of each paragraph show, and which one is being typed.
  let left = count;
  let current = beat.from;
  const counts = paragraphs.map((paragraph, i) => {
    if (i < beat.from) return paragraph.length;
    if (i >= beat.to || left < 0) return 0;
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
    const middle = room.clientHeight / 2;
    const line = edge.offsetTop + edge.offsetHeight / 2;
    // Once it's all there, all of it can be read, even on a low screen.
    const rise = typing ? line : Math.min(line, middle);
    block.style.transitionProperty = placed.current ? "" : "none";
    block.style.transform = `translateY(${-rise}px)`;
    placed.current = true;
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
      <div
        ref={blockRef}
        className="absolute inset-x-6 top-1/2 transition-transform duration-500 ease-out motion-reduce:transition-none sm:inset-x-8"
      >
        <div className={`mx-auto max-w-xl text-center text-balance ${className}`}>
          {paragraphs.map((paragraph, i) => (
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
