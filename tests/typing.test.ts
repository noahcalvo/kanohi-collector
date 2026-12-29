import { describe, expect, it } from "vitest";
import { typedBy, typingTimes } from "../app/lib/typing";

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

  it("are no faster than people read", () => {
    const text = "The Turaga, elders of the six villages, spoke of a prophecy.";
    const minutes = typingTimes(text).at(-1)! / 60_000;
    expect(text.split(" ").length / minutes).toBeLessThan(260);
  });

  it("catch up after a pause in a hidden tab", () => {
    const times = typingTimes("abc", 100);
    expect([0, 100, 1e6].map((ms) => typedBy(times, ms))).toEqual([0, 1, 3]);
  });
});
