import { charactersOf } from "../../lib/characters";

/** A little faster than people read, so that nobody has to wait for the words. */
const LETTER_MS = 28;
const COMMA_MS = 120;
const SENTENCE_MS = 280;
const PARAGRAPH_MS = 467;

function pauseAfter(text: string, i: number): number {
  const letter = text[i];
  if (letter === "\n") return PARAGRAPH_MS;
  // A quote closes first.
  if (text[i + 1] === '"' && /[.,?!]/.test(letter)) return 0;
  const said = letter === '"' && i > 0 ? text[i - 1] : letter;
  if (/[.?!]/.test(said)) return SENTENCE_MS;
  return /[,:;]/.test(said) ? COMMA_MS : 0;
}

/** When each letter of a text shows, in milliseconds. A line break is a new paragraph. */
export function typingTimes(text: string, startMs = 0): number[] {
  let at = startMs;
  return text.split("").map((_, i) => {
    const shows = at;
    at += LETTER_MS + pauseAfter(text, i);
    return shows;
  });
}

/** When the last letter of these words shows. Words that come more than once count the last time. */
export function whenTyped(text: string, words: string, startMs = 0): number {
  return typingTimes(text, startMs)[text.lastIndexOf(words) + words.length - 1];
}

/**
 * How many letters of each paragraph show, and which paragraph is being typed. `count` is out
 * of all of them, with a line break between two.
 */
export function lettersOfEach(
  paragraphs: readonly string[],
  count: number,
): { counts: number[]; current: number } {
  let left = count;
  let current = 0;
  const counts = paragraphs.map((paragraph, i) => {
    if (left < 0) return 0;
    current = i;
    const shown = Math.min(left, paragraph.length);
    left -= paragraph.length + 1;
    return shown;
  });
  return { counts, current };
}

/** At most `count` letters, and never half a character: an emoji can be made of several. */
export function wholeLetters(text: string, count: number): number {
  let whole = 0;
  for (const { length } of charactersOf(text)) {
    if (whole + length > count) break;
    whole += length;
  }
  return whole;
}

/** How many letters show by then. */
export function typedBy(times: readonly number[], ms: number): number {
  const next = times.findIndex((time) => time > ms);
  return next === -1 ? times.length : next;
}

/**
 * How far a text goes up from the middle of its room, so that what's typed of it stays in the
 * middle as a whole. In a room that's too low, its last line shows while it's typed, and then
 * its first.
 */
export function riseOf({
  typed,
  room,
  typing,
}: {
  /** From the top of the text to the end of the line being typed. */
  typed: number;
  room: number;
  typing: boolean;
}): number {
  const centered = typed / 2;
  return typing ? Math.max(centered, typed - room / 2) : Math.min(centered, room / 2);
}
