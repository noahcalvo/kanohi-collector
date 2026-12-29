import { describe, expect, it, vi } from "vitest";
import { playersZone } from "../app/hooks/useTimeZone";
import { chronicleDays, nextGoals, waitingGifts, writtenEntries } from "../lib/story/chronicle";
import { ALL_ENTRIES } from "../lib/story/entries";
import type { CharacterId, StoryEntry, UserMask } from "../lib/types";
import { owned } from "./fakePlayer";

const RARES = ["1", "2", "3", "4", "5", "6"];
const COMMONS = ["7", "8", "9", "10", "11", "12"];
const TOA_COLORS = ["red", "blue", "green", "brown", "white", "black"];
const TURAGA_COLORS = ["orange", "perriwinkle", "lime", "tan", "light gray", "dark gray"];
const START = new Date("2026-12-28T12:00:00.000Z").getTime();
const at = (minute: number) => new Date(START + minute * 60_000);

const entry = (key: string, minute: number | null, more: Partial<StoryEntry> = {}): StoryEntry => ({
  key,
  reached_at: minute === null ? null : at(minute),
  seen_at: null,
  gift_opened_at: null,
  ...more,
});
const seen = { seen_at: at(0) };
const keys = (list: { key: string }[]) => list.map((item) => item.key);

describe("what the Chronicle shows", () => {
  it("keeps gold and the light to itself", () => {
    const written = keys(writtenEntries(ALL_ENTRIES.map((key) => entry(key, 0, seen))));
    expect(written).toHaveLength(86);
    expect(written).toEqual(ALL_ENTRIES.filter((key) => key !== "light" && !/^golden:/.test(key)));
  });

  it("skips what this version doesn't know", () => {
    expect(writtenEntries([entry("hidden:old-mask", 1, seen), entry("level:99:5", 1)])).toEqual([]);
  });

  it("waits until a friend's arrival or full power was shown", () => {
    const moments = (more: Partial<StoryEntry>) => [
      entry("joined:tahu", 1, more),
      entry("full:tahu", 2, more),
    ];
    expect(writtenEntries(moments({}))).toEqual([]);
    expect(keys(writtenEntries(moments(seen)))).toEqual(["full:tahu", "joined:tahu"]);
    // Met, and the card about full power is still on Home.
    expect(
      keys(writtenEntries([entry("joined:tahu", 1, seen), entry("full:tahu", 2)])),
    ).toEqual(["joined:tahu"]);
  });

  it("names nobody who was found before the story and not met yet", () => {
    const undated = ["joined:tahu", "joined:gali", "full:tahu", "level:7:5"].map((key) =>
      entry(key, null),
    );
    expect(keys(writtenEntries(undated))).toEqual(["level:7:5"]);
    const met = undated.map((e) => (/^joined:/.test(e.key) ? { ...e, ...seen } : e));
    expect(keys(writtenEntries(met))).toEqual(["joined:tahu", "joined:gali", "full:tahu", "level:7:5"]);
  });

  it("goes back in time, with the undated ones last", () => {
    const written = writtenEntries([
      entry("level:7:5", null),
      entry("all-commons", null),
      entry("level:7:6", 1),
      entry("level:8:5", 2),
      entry("colors:7", 2),
    ]);
    expect(written).toEqual([
      { key: "colors:7", reached_at: at(2).toISOString() },
      { key: "level:8:5", reached_at: at(2).toISOString() },
      { key: "level:7:6", reached_at: at(1).toISOString() },
      { key: "all-commons", reached_at: null },
      { key: "level:7:5", reached_at: null },
    ]);
  });
});

describe("gifts that wait", () => {
  it("starts with the oldest", () => {
    expect(
      waitingGifts([
        entry("level:7:6", 2),
        entry("level:1:2", 1),
        entry("level:7:5", null),
        entry("all-commons", null),
      ]),
    ).toEqual([
      { key: "all-commons", kind: "pack" },
      { key: "level:7:5", kind: "pack" },
      { key: "level:1:2", kind: "better" },
      { key: "level:7:6", kind: "pack" },
    ]);
  });

  it("leaves out opened ones, and moments without a gift", () => {
    expect(
      waitingGifts([
        entry("level:7:5", 1, { gift_opened_at: at(2) }),
        ...["joined:tahu", "full:tahu", "golden:tahu", "light", "hidden:old-mask"].map((key) =>
          entry(key, 1),
        ),
      ]),
    ).toEqual([]);
  });
});

describe("what comes next", () => {
  const company = (...ids: CharacterId[]) =>
    (["you", ...ids] as CharacterId[]).map((character) => ({ character, worn: null }));
  const goals = (masks: UserMask[], ids: CharacterId[] = [], unmet: CharacterId[] = []) =>
    nextGoals({ company: company(...ids), masks, unmet });

  it("offers the closest one from three chapters", () => {
    const masks = [
      owned("1", { unlocked_colors: ["red"] }),
      owned("3", { unlocked_colors: ["red"] }),
      owned("4", { unlocked_colors: ["red"] }),
      owned("7", { level: 6, unlocked_colors: ["orange", "perriwinkle", "lime", "tan"] }),
      ...["8", "9", "10", "11"].map((id) => owned(id)),
    ];
    const next = goals(masks, ["tahu", "vakama", "nokama", "matau", "onewa"]);
    expect(keys(next)).toEqual(["level:7:7", "all-commons", "full:tahu"]);
    expect(next[0]).toEqual({ key: "level:7:7", gift: "pack", progress: { have: 6, need: 7 } });
    expect(next[2].gift).toBeNull();
  });

  it("names nobody the player hasn't met", () => {
    const masks = [
      owned("1", { unlocked_colors: ["red", "blue"] }),
      owned("3", { unlocked_colors: ["red", "blue"] }),
    ];
    expect(keys(goals(masks, ["tahu", "gali"], ["tahu"]))).toContain("full:gali");
    expect(keys(goals(masks, ["tahu", "gali"], ["tahu", "gali"])).join()).not.toMatch(/full/);
    expect(keys(goals(masks)).join()).not.toMatch(/full|joined/);
  });

  it("never hints at gold or the light", () => {
    const red = RARES.slice(0, 5).map((id) => owned(id, { level: 5, unlocked_colors: ["red"] }));
    expect(keys(goals(red, ["tahu"])).join()).not.toMatch(/golden|light/);
  });

  it("only looks at masks you own, and at their next level", () => {
    // Both discoveries are at zero, so the first in the list stands for them.
    expect(keys(goals([owned("7", { owned_count: 0, level: 4 })]))).toEqual(["all-commons"]);
    const both = goals([owned("7", { level: 8 }), owned("8", { level: 4 })]);
    expect(keys(both).filter((key) => /^level/.test(key))).toEqual(["level:7:10"]);
  });

  it("is empty when all is reached", () => {
    const everything = [
      ...RARES.map((id) => owned(id, { level: 5, unlocked_colors: TOA_COLORS })),
      ...COMMONS.map((id) => owned(id, { level: 10, unlocked_colors: TURAGA_COLORS })),
    ];
    expect(goals(everything, ["tahu"])).toEqual([]);
  });
});

describe("days", () => {
  const night = "2026-12-28T04:30:00.000Z";

  it("are the player's days", () => {
    const written = [{ key: "level:7:5", reached_at: night }];
    expect(chronicleDays(written, "America/New_York")[0].day).toBe("December 27, 2026");
    expect(chronicleDays(written, "UTC")[0].day).toBe("December 28, 2026");
  });

  it("are in UTC for a browser that doesn't know its time zone", () => {
    const written = [{ key: "level:7:5", reached_at: night }];
    const { resolvedOptions } = Intl.DateTimeFormat.prototype;
    const spy = vi.spyOn(Intl.DateTimeFormat.prototype, "resolvedOptions");
    const zone = (timeZone: string) =>
      spy.mockImplementation(function (this: Intl.DateTimeFormat) {
        return { ...resolvedOptions.call(this), timeZone };
      });
    try {
      // What Chrome answers then, but it refuses to format with it.
      zone("Etc/Unknown");
      expect(chronicleDays(written, playersZone())[0].day).toBe("December 28, 2026");
      zone("America/New_York");
      expect(playersZone()).toBe("America/New_York");
    } finally {
      spy.mockRestore();
    }
  });

  it("hold everything from that day, and the undated come last", () => {
    const written = [
      { key: "level:7:6", reached_at: "2026-12-28T20:00:00.000Z" },
      { key: "level:7:5", reached_at: night },
      { key: "joined:tahu", reached_at: "2026-12-20T20:00:00.000Z" },
      { key: "joined:gali", reached_at: null },
      { key: "all-commons", reached_at: null },
    ];
    expect(chronicleDays(written, "UTC")).toEqual([
      { day: "December 28, 2026", keys: ["level:7:6", "level:7:5"] },
      { day: "December 20, 2026", keys: ["joined:tahu"] },
      { day: null, keys: ["joined:gali", "all-commons"] },
    ]);
    expect(chronicleDays([], "UTC")).toEqual([]);
  });
});
