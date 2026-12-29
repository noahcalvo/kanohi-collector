import { describe, expect, it } from "vitest";
import { companyPowers, noBuffs } from "../lib/buffs";
import { timeCalls } from "../lib/timeCalls";
import { owned } from "./fakePlayer";

const now = new Date("2026-12-29T12:00:00.000Z");
const HOUR = 3_600_000;
const hoursAgo = (hours: number) => new Date(now.getTime() - hours * HOUR);
const calls = (uses: number, ...ago: number[]) =>
  timeCalls({ ...noBuffs(), time_calls: uses }, ago.map(hoursAgo), now);

describe("timeCalls", () => {
  it("is nothing without Vahi on", () => {
    expect(calls(0)).toBeNull();
    expect(calls(0, 1)).toBeNull();
  });

  it.each([1, 2, 3])("gives a level %i Vahi that many uses", (level) => {
    const powers = companyPowers(
      [{ character: "you", worn: { mask_id: "13", color: "gold" } }],
      [owned("13", { level, unlocked_colors: ["gold"] })],
    );
    expect(timeCalls(powers, [], now)).toEqual({ left: level, next_in_seconds: null });
  });

  it("gives a use back 20 hours after it was spent", () => {
    expect(calls(1, 0)).toEqual({ left: 0, next_in_seconds: 20 * 3600 });
    expect(calls(1, 19)).toEqual({ left: 0, next_in_seconds: 3600 });
    expect(calls(1, 20)).toEqual({ left: 1, next_in_seconds: null });
  });

  it("gives them back one by one, the first spent first", () => {
    expect(calls(3, 1)).toEqual({ left: 2, next_in_seconds: null });
    expect(calls(3, 1, 18, 5)).toEqual({ left: 0, next_in_seconds: 2 * 3600 });
    expect(calls(3, 1, 21, 5)).toEqual({ left: 1, next_in_seconds: null });
  });

  it("has one more use as soon as the level goes up", () => {
    expect(calls(1, 1)?.left).toBe(0);
    expect(calls(2, 1)?.left).toBe(1);
  });
});
