import { describe, expect, it, vi } from "vitest";
import { lettersOfEach, riseOf, typedBy, typingTimes, whenTyped, wholeLetters } from "../app/lib/typing";

const gaps = (text: string) => {
  const times = typingTimes(text);
  return times.slice(1).map((time, i) => time - times[i]);
};

describe("words that are typed out", () => {
  it("come one letter at a time, from the moment they may start", () => {
    expect(typingTimes("abc", 500)[0]).toBe(500);
    expect(new Set(gaps("abcd")).size).toBe(1);
    expect(typingTimes("", 500)).toEqual([]);
  });

  it("pause for a comma, longer for a sentence, and longest for a paragraph", () => {
    const [letter, comma] = gaps("a,b");
    const [, sentence] = gaps("a.b");
    const [, paragraph] = gaps("a\nb");
    expect([letter, comma, sentence, paragraph]).toEqual(
      [letter, comma, sentence, paragraph].sort((a, b) => a - b),
    );
    expect(new Set([letter, comma, sentence, paragraph]).size).toBe(4);
  });

  it("close a quote before they pause", () => {
    const [, beforeQuote, afterQuote] = gaps('a." b');
    expect(beforeQuote).toBeLessThan(afterQuote);
  });

  it("stay close to how fast people read", () => {
    const text = "The Turaga, elders of the six villages, spoke of a prophecy.";
    const minutes = typingTimes(text).at(-1)! / 60_000;
    expect(text.split(" ").length / minutes).toBeLessThan(360);
  });

  it("catch up after a pause in a hidden tab", () => {
    const times = typingTimes("abc", 100);
    expect([0, 100, 1e6].map((ms) => typedBy(times, ms))).toEqual([0, 1, 3]);
  });
});

describe("typing in paragraphs", () => {
  it("shows one after the other, with a break as one letter", () => {
    const at = (count: number) => lettersOfEach(["ab", "cde"], count);
    expect(at(0)).toEqual({ counts: [0, 0], current: 0 });
    expect(at(2)).toEqual({ counts: [2, 0], current: 0 });
    expect(at(3)).toEqual({ counts: [2, 0], current: 1 });
    expect(at(4)).toEqual({ counts: [2, 1], current: 1 });
    expect(at(6)).toEqual({ counts: [2, 3], current: 1 });
    expect(at(Infinity).counts).toEqual([2, 3]);
  });

  it("says when words are all there, the last time they come", () => {
    const text = "Pewku Jr.\nPewku.";
    expect(whenTyped(text, "Pewku", 500)).toBe(typingTimes(text, 500)[14]);
    expect(whenTyped(text, text, 500)).toBe(typingTimes(text, 500)[15]);
  });

  it("never shows half a character", () => {
    const flag = "🇳🇿";
    expect(wholeLetters(`a${flag}b`, 1)).toBe(1);
    [2, 3, 4].forEach((count) => expect(wholeLetters(`a${flag}b`, count)).toBe(1));
    expect(wholeLetters(`a${flag}b`, 5)).toBe(5);
    expect(wholeLetters("Pinchy", 3)).toBe(3);
    expect(wholeLetters("ab", Infinity)).toBe(2);
  });

  it("keeps an emoji's halves together in a browser that can't tell characters apart", () => {
    vi.stubGlobal("Intl", Object.create(Intl, { Segmenter: { value: undefined } }));
    try {
      expect(wholeLetters("a🦀b", 2)).toBe(1);
      expect(wholeLetters("a🦀b", 3)).toBe(3);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("where typed lines sit", () => {
  const rises = [40, 80, 120].map((typed) => riseOf({ typed, room: 600, typing: true }));

  it("start in the middle, and rise with every line", () => {
    expect(rises).toEqual([20, 40, 60]);
  });

  it("end up in the middle as a whole, without another move", () => {
    expect(riseOf({ typed: 120, room: 600, typing: false })).toBe(rises[2]);
  });

  it("keep the last line on a low screen, then show the first one", () => {
    // Its end is at the bottom of the room, then its start is at the top.
    expect(riseOf({ typed: 300, room: 200, typing: true })).toBe(200);
    expect(riseOf({ typed: 300, room: 200, typing: false })).toBe(100);
  });
});
