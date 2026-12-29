type Slide = {
  paragraphs: readonly string[];
  /** The first paragraph waits for the player before the others come. */
  firstAlone?: boolean;
};

/** What comes at one press: some paragraphs of a slide, or none on an empty one. */
export interface Beat {
  slide: number;
  from: number;
  /** One past the last. */
  to: number;
}

export function beatsOf(slides: readonly Slide[]): Beat[] {
  return slides.flatMap(({ paragraphs: { length }, firstAlone }, slide) =>
    firstAlone
      ? [
          { slide, from: 0, to: 1 },
          { slide, from: 1, to: length },
        ]
      : [{ slide, from: 0, to: length }],
  );
}

export interface Reading {
  beat: number;
  /** The words come, then the player has a moment with them, then they can go on. */
  phase: "typing" | "resting" | "ready";
  /** The last beat whose words have all been shown, so nothing is typed twice. */
  read: number;
}

/** The two that a clock sends say what they're about, as the player may have left it. */
export type ReadingEvent =
  | { type: "next" }
  | { type: "back" }
  | { type: "typed"; beat: number }
  | { type: "rested"; beat: number };

export function startReading(beats: Beat[], startAt: "first" | "last"): Reading {
  const last = beats.length - 1;
  return startAt === "last"
    ? { beat: last, phase: "ready", read: last }
    : { beat: 0, phase: "typing", read: -1 };
}

/** Where an event leads, or out of the deck at either end. */
export function nextReading(
  beats: Beat[],
  now: Reading,
  event: ReadingEvent,
): Reading | "before" | "after" {
  const { beat, phase, read } = now;
  const shown: Reading = { beat, phase: "resting", read: Math.max(read, beat) };

  if (event.type === "typed") {
    return event.beat === beat && phase === "typing" ? shown : now;
  }
  if (event.type === "rested") {
    return event.beat === beat && phase === "resting" ? { ...now, phase: "ready" } : now;
  }
  if (event.type === "back") {
    // Whole, and not to an empty slide: it's only there on the way in.
    let before = beat - 1;
    while (before >= 0 && (beats[before].slide === beats[beat].slide || beats[before].to === 0)) {
      before -= 1;
    }
    return before < 0 ? "before" : { beat: before, phase: "ready", read };
  }
  // Going on is never a way past words that haven't shown yet.
  if (phase === "typing") return shown;
  if (phase === "resting") return now;
  if (beat === beats.length - 1) return "after";
  return { beat: beat + 1, phase: beat + 1 <= read ? "ready" : "typing", read };
}
