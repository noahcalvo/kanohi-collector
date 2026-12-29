/** A little slower than people read, so that nobody has to hurry after the words. */
const LETTER_MS = 42;
const COMMA_MS = 180;
const SENTENCE_MS = 420;
const PARAGRAPH_MS = 700;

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

/** How many letters show by then. */
export function typedBy(times: number[], ms: number): number {
  const next = times.findIndex((time) => time > ms);
  return next === -1 ? times.length : next;
}
