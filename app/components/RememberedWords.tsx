"use client";

import { useTyping } from "../hooks/useTyping";
import { typingTimes } from "../lib/typing";
import { Passage } from "./Passage";
import type { ScenePlay } from "./ScenePage";

/** When the first letter comes, if nothing else has to be over by then. */
export const WORDS_AT = 1400;
/** Once there's been a moment with the last words. */
const TITLE_AFTER = 900;
const CONTINUE_AFTER = 1700;

/** A passage as it's typed: a break between two paragraphs is one letter. */
const typedPassage = (text: string) => text.split("\n\n").join("\n");

/** When the last letter shows. */
export function lastTyped(typed: string, startMs: number): number {
  return typingTimes(typed, startMs)[typed.length - 1];
}

/** When Continue may come, for the `<ScenePage>` around these words. */
export const continueAfterWords = (text: string, startMs = WORDS_AT) =>
  lastTyped(typedPassage(text), startMs) + CONTINUE_AFTER;

/** What you remember, typed, and then its title. With reduced motion both are there at once. */
export function RememberedWords({
  text,
  title,
  startMs = WORDS_AT,
  calm,
  moving,
  fast,
  fadeAt,
}: ScenePlay & {
  text: string;
  title: string;
  startMs?: number;
  /** The player prefers reduced motion. */
  calm: boolean;
}) {
  const typed = typedPassage(text);
  const count = useTyping(typed, { typing: moving && !calm, fast, startMs, voice: "island" });
  const words = fadeAt(0);
  const below = fadeAt(lastTyped(typed, startMs) + TITLE_AFTER);
  return (
    <div className={`mt-5 ${words.className}`} style={words.style}>
      <Passage text={text} count={count} className="max-w-[36ch] text-left text-[17px]" />
      <p className={`mt-3 text-sm text-slate-500 ${below.className}`} style={below.style}>
        {title}
      </p>
    </div>
  );
}
