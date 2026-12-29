import { describe, expect, it } from "vitest";
import { FAST_FORWARD, playedBy, startPace, waitFor } from "../app/lib/pace";

describe("fast forward", () => {
  it("runs with the clock until the player presses", () => {
    const pace = startPace(1000, false);
    expect(playedBy(pace, 1300)).toBe(300);
    expect(waitFor(pace, 1300, 500)).toBe(200);
  });

  it("goes on from where it was, faster, and skips nothing", () => {
    const pressedAt = 1300;
    const played = playedBy(startPace(1000, false), pressedAt);
    const fast = startPace(pressedAt, true, played);
    expect(playedBy(fast, pressedAt)).toBe(300);
    expect(playedBy(fast, pressedAt + 100)).toBe(300 + 100 * FAST_FORWARD);
    expect(waitFor(fast, pressedAt, 800)).toBe(500 / FAST_FORWARD);
  });
});
