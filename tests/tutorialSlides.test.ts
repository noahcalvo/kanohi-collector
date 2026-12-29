import { describe, expect, it } from "vitest";
import {
  beatsOf,
  nextReading,
  startReading,
  wordsShow,
  type Reading,
  type ReadingEvent,
} from "../lib/tutorial/slides";

const beats = beatsOf([
  { paragraphs: ["a", "b"] },
  { paragraphs: ["c", "d", "e"], firstAlone: true },
  { paragraphs: ["f"] },
]);
const next = { type: "next" } as const;
const back = { type: "back" } as const;
const go = (reading: Reading, ...events: ReadingEvent[]) =>
  events.reduce((now, event) => nextReading(beats, now, event) as Reading, reading);
/** Its words have come, and the player has had a moment with them. */
const readOut = (beat: number): ReadingEvent[] => [
  { type: "typed", beat },
  { type: "rested", beat },
];
const start = startReading(beats, "first");

describe("going through a deck", () => {
  it("waits for the player at every slide, and after a lone first line", () => {
    expect(beats).toEqual([
      { slide: 0, from: 0, to: 2 },
      { slide: 1, from: 0, to: 1 },
      { slide: 1, from: 1, to: 3 },
      { slide: 2, from: 0, to: 1 },
    ]);
  });

  it("types first, rests, and only then can go on", () => {
    expect(start).toMatchObject({ beat: 0, phase: "typing" });
    const typed = go(start, { type: "typed", beat: 0 });
    expect(typed).toMatchObject({ beat: 0, phase: "resting" });
    expect(go(typed, { type: "rested", beat: 0 }, next)).toMatchObject({ beat: 1, phase: "typing" });
  });

  it("fast forwards for a player who presses, and never skips the words", () => {
    expect(start.fast).toBe(false);
    const pressed = go(start, next);
    expect(pressed).toMatchObject({ beat: 0, phase: "typing", fast: true });
    expect(go(pressed, next, next, next)).toEqual(pressed);
  });

  it("stays fast until the arrows are there, then starts the next words at the usual pace", () => {
    const typed = go(start, next, { type: "typed", beat: 0 });
    expect(typed).toMatchObject({ phase: "resting", fast: true });
    const ready = go(typed, { type: "rested", beat: 0 });
    expect(go(ready, next)).toMatchObject({ beat: 1, phase: "typing", fast: false });
  });

  it("shortens the rest after the words, too", () => {
    const typed = go(start, { type: "typed", beat: 0 });
    expect(go(typed, next)).toEqual({ ...typed, fast: true });
  });

  it("types nothing twice", () => {
    const lone = go(start, ...readOut(0), next, ...readOut(1));
    const first = go(lone, back);
    expect(first).toMatchObject({ beat: 0, phase: "ready" });
    expect(go(first, next)).toMatchObject({ beat: 1, phase: "ready" });
    expect(go(first, next, next)).toMatchObject({ beat: 2, phase: "typing" });
  });

  it("can go back while the words still come", () => {
    const later = go(start, ...readOut(0), next, ...readOut(1), next);
    expect(go(later, back)).toMatchObject({ beat: 0, phase: "ready" });
  });

  it("ignores the end of words that are already gone", () => {
    const second = go(start, ...readOut(0), next);
    expect(go(second, { type: "typed", beat: 0 }, { type: "rested", beat: 0 })).toEqual(second);
  });

  it("leaves the deck at either end, and comes back to its end with all of it read", () => {
    expect(nextReading(beats, start, back)).toBe("before");
    const end = startReading(beats, "last");
    expect(end).toMatchObject({ beat: 3, phase: "ready" });
    expect(nextReading(beats, end, next)).toBe("after");
    expect(go(end, back)).toMatchObject({ beat: 2, phase: "ready" });
  });
});

describe("words that set something off", () => {
  const paragraphs = ["One two.", "Three four five."];

  it("show once their last letter is typed, and stay", () => {
    expect(wordsShow(paragraphs, [8, 9], "Three four")).toBe(false);
    expect(wordsShow(paragraphs, [8, 10], "Three four")).toBe(true);
    expect(wordsShow(paragraphs, [8, 16], "Three four")).toBe(true);
  });

  it("don't show while their paragraph is still to come", () => {
    expect(wordsShow(paragraphs, [8], "Three four")).toBe(false);
  });
});
