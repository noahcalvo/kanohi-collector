import { describe, expect, it } from "vitest";
import { FAST_FORWARD } from "../app/lib/pace";
import { createTypingVoice, typingSound, type TypingVoice } from "../app/lib/sound/typingSounds";
import { typingTimes } from "../app/lib/typing";

const VOICES: TypingVoice[] = ["legend", "island"];
const TEXT = "The Turaga, elders of the six villages, spoke of a prophecy.\nThey called them Toa.";

/** When each sound of a text comes, if its letters come this many times faster. */
function heard(voice: TypingVoice, rate = 1) {
  const say = createTypingVoice(voice);
  return typingTimes(TEXT)
    .map((ms, i) => ({ at: ms / rate, name: say(TEXT[i], ms / rate) }))
    .filter(({ name }) => name !== null);
}

describe("the sound of a letter", () => {
  it("is a key in the legend, and a blip or a bloop on the island", () => {
    expect(["T", "a", "7", "."].map((letter) => typingSound("legend", letter))).toEqual(
      Array(4).fill("typeKey"),
    );
    expect(["T", "a", "E"].map((letter) => typingSound("island", letter))).toEqual([
      "blip", "bloop", "bloop",
    ]);
  });

  it("isn't there for a gap, or on the island for a mark", () => {
    VOICES.forEach((voice) => {
      expect(typingSound(voice, " ")).toBeNull();
      expect(typingSound(voice, "\n")).toBeNull();
    });
    expect(typingSound("island", ".")).toBeNull();
  });
});

describe("a text being typed", () => {
  it.each(VOICES)("is never a buzz, not even fast forwarded (%s)", (voice) => {
    [1, FAST_FORWARD].forEach((rate) => {
      const times = heard(voice, rate).map(({ at }) => at);
      expect(times.length).toBeGreaterThan(5);
      times.slice(1).forEach((at, i) => expect(at - times[i]).toBeGreaterThanOrEqual(70));
    });
  });

  it.each(VOICES)("sounds from its first letter, and rests between paragraphs (%s)", (voice) => {
    const times = heard(voice).map(({ at }) => at);
    expect(times[0]).toBe(0);
    expect(Math.max(...times.slice(1).map((at, i) => at - times[i]))).toBeGreaterThan(467);
  });

  it("both blips and bloops", () => {
    expect(new Set(heard("island").map(({ name }) => name))).toEqual(new Set(["blip", "bloop"]));
  });
});
