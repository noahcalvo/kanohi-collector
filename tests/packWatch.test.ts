import { describe, expect, it } from "vitest";
import { createPackWatch } from "../app/lib/sound/packWatch";

describe("createPackWatch", () => {
  it("notices a pack earned as the countdown runs out, once", () => {
    const watch = createPackWatch(0);
    expect(watch.update(0)).toBe(false);
    watch.countdownRanOut();
    expect(watch.update(1)).toBe(true);
    expect(watch.update(1)).toBe(false);
  });

  it("ignores packs that were there on arrival, or came some other way", () => {
    const watch = createPackWatch(0);
    expect(watch.update(1)).toBe(false);
  });

  it("ignores a pack being opened", () => {
    const watch = createPackWatch(2);
    watch.countdownRanOut();
    expect(watch.update(1)).toBe(false);
    // That countdown is over: only a new one can bring the next chime.
    expect(watch.update(2)).toBe(false);
  });

  it("waits for a server that needs a moment more", () => {
    const watch = createPackWatch(0);
    watch.countdownRanOut();
    expect(watch.update(0)).toBe(false);
    watch.countdownRanOut();
    expect(watch.update(1)).toBe(true);
  });

  it("notices each pack of a longer stay", () => {
    const watch = createPackWatch(0);
    [1, 2, 3].forEach((packs) => {
      watch.countdownRanOut();
      expect(watch.update(packs)).toBe(true);
    });
  });
});
