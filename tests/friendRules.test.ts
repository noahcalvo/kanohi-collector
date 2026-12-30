import { describe, expect, it } from "vitest";
import { FRIEND_PACKS_PER_WEEK, FRIEND_PACK_REST_HOURS } from "../lib/constants";
import { daysOnIsland, sendState, totalLevel } from "../lib/friends/rules";

const HOUR = 3_600_000;
const WEEK = 7 * 24 * HOUR;
const now = new Date("2027-01-10T12:00:00.000Z");
const ago = (ms: number) => new Date(now.getTime() - ms);

/** Someone who may send, and a friend who got nothing yet. */
const state = (more: Partial<Parameters<typeof sendState>[0]> = {}) =>
  sendState({
    hasAccount: true,
    seenNamingDay: true,
    lastSentAt: null,
    received: [],
    now,
    ...more,
  });
/** That many packs received, of which the oldest came this long ago. */
const received = (count: number, oldest: number) => [
  ago(oldest),
  ...Array.from({ length: count - 1 }, (_, i) => ago((i + 1) * HOUR)),
];

describe("sending a pack", () => {
  it("uses the limits that Noah chose", () => {
    expect([FRIEND_PACK_REST_HOURS, FRIEND_PACKS_PER_WEEK]).toEqual([72, 5]);
  });

  it("isn't mentioned before Naming day", () => {
    expect(state({ seenNamingDay: false })).toEqual({ kind: "hidden" });
    expect(state({ seenNamingDay: false, hasAccount: false })).toEqual({ kind: "hidden" });
  });

  it("needs an account after it", () => {
    expect(state({ hasAccount: false })).toEqual({ kind: "account" });
    expect(state()).toEqual({ kind: "ready" });
  });

  it("rests for exactly 72 hours", () => {
    expect(state({ lastSentAt: ago(72 * HOUR - 1) })).toEqual({
      kind: "resting",
      until: new Date(now.getTime() + 1).toISOString(),
    });
    expect(state({ lastSentAt: ago(72 * HOUR) })).toEqual({ kind: "ready" });
  });

  it("stops at five packs in exactly seven days", () => {
    expect(state({ received: received(5, WEEK - 1) })).toEqual({ kind: "full" });
    expect(state({ received: received(5, WEEK) })).toEqual({ kind: "ready" });
    expect(state({ received: received(4, WEEK - 1) })).toEqual({ kind: "ready" });
  });

  it("rests first when both limits are reached", () => {
    expect(state({ lastSentAt: ago(HOUR), received: received(5, HOUR) })).toMatchObject({
      kind: "resting",
    });
  });
});

describe("how far a friend is", () => {
  it("adds up the levels of the masks they own", () => {
    expect(
      totalLevel([
        { owned_count: 2, level: 3 },
        { owned_count: 1, level: 5 },
        { owned_count: 0, level: 1 },
      ]),
    ).toBe(8);
    expect(totalLevel([])).toBe(0);
  });

  it("counts whole days on the island", () => {
    expect(daysOnIsland(ago(23 * HOUR), now)).toBe(0);
    expect(daysOnIsland(ago(24 * HOUR), now)).toBe(1);
    expect(daysOnIsland(ago(41.9 * 24 * HOUR), now)).toBe(41);
  });

  it("never counts below none, when two clocks disagree", () => {
    expect(daysOnIsland(ago(-HOUR), now)).toBe(0);
  });
});
