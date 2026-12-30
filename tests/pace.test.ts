import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  FAST_FORWARD,
  NOTHING_PLAYED,
  hasSettled,
  playMoments,
  playedBy,
  startPace,
  waitFor,
} from "../app/lib/pace";

describe("a page that has just opened", () => {
  it("takes a press only once it has been there for long enough", () => {
    expect(hasSettled(1000, 1000, 600)).toBe(false);
    expect(hasSettled(1000, 1599, 600)).toBe(false);
    expect(hasSettled(1000, 1600, 600)).toBe(true);
    expect(hasSettled(1000, 9000, 600)).toBe(true);
  });

  it("takes one at once if it needn't wait", () => {
    expect(hasSettled(1000, 1000, 0)).toBe(true);
  });
});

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

describe("moments that pass", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("says how many have passed, once for each", () => {
    const passed: number[] = [];
    playMoments([100, 200, 300], NOTHING_PLAYED, false, (count) => passed.push(count));
    vi.advanceTimersByTime(1000);
    expect(passed).toEqual([1, 2, 3]);
  });

  it("doesn't miss one right at the start", () => {
    const passed: number[] = [];
    playMoments([0], NOTHING_PLAYED, false, (count) => passed.push(count));
    vi.advanceTimersByTime(10);
    expect(passed).toEqual([1]);
  });

  it("doesn't miss one that's due just as the player presses", () => {
    const passed: number[] = [];
    const say = (count: number) => passed.push(count);
    const stop = playMoments([500, 1000], NOTHING_PLAYED, false, say);
    vi.advanceTimersByTime(400);
    // The page was busy, so the timer hasn't had its turn.
    const now = vi.spyOn(performance, "now").mockReturnValue(performance.now() + 150);
    const soFar = stop();
    now.mockRestore();
    expect(passed).toEqual([]);
    expect(soFar).toEqual({ ms: 550, passed: 0 });
    playMoments([500, 1000], soFar, true, say);
    vi.advanceTimersByTime(10);
    expect(passed).toEqual([1]);
    vi.advanceTimersByTime(1000);
    expect(passed).toEqual([1, 2]);
  });
});
