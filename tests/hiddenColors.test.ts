import { describe, expect, it } from "vitest";
import { noBuffs } from "../lib/buffs";
import { openMasks, type HiddenColor } from "../lib/draw";
import { getAvailableColors } from "../lib/maskColors";
import { masks as defs } from "../lib/staticData";
import { MEMORIES, hiddenColors, isMemory } from "../lib/story/memories";
import type { StoryEntry, UserMask } from "../lib/types";
import { PLAYER, owned, playerWith } from "./fakePlayer";

const seen = (key: string, at: Date | null = new Date()): StoryEntry =>
  ({ key, reached_at: new Date(), seen_at: at, gift_opened_at: null });
/** Always this number, and how often it was asked for. */
const dice = (value: number) => {
  const all = { count: 0, rand: () => { all.count += 1; return value; } };
  return all;
};
const def = (id: string) => defs.find((m) => m.mask_id === id)!;
const open = async (mine: UserMask[], ids: string[], value: number, hidden?: HiddenColor[]) => {
  const roll = dice(value);
  const results = await openMasks(await playerWith(mine), {
    userId: PLAYER, masks: mine, powers: noBuffs(), inside: ids.map(def), rand: roll.rand, hidden,
  });
  return { colors: results.map((r) => r.color), count: roll.count, results };
};
const purple = hiddenColors([seen("memory:wrong-size"), seen("ally:onua")]);

describe("hidden colors", () => {
  it("knows its memories by their keys", () => {
    expect(MEMORIES.every(isMemory)).toBe(true);
    expect(isMemory("memory:something-else")).toBe(false);
    expect(isMemory("joined:onua")).toBe(false);
  });

  describe.each([
    ["Onepu", "memory:wrong-size", "ally:onua", { mask_id: "6", color: "purple", chance: 0.2 }],
    ["Jaller", "memory:first-morning", "ally:tahu", { mask_id: "1", color: "yellow", chance: 0.2 }],
    ["Maku", "memory:footprints", "ally:gali", { mask_id: "7", color: "blue", chance: 0.015 }],
  ])("%s's", (_, memory, ally, color) => {
    it("needs the memory and the village's title, both seen", () => {
      expect(hiddenColors([seen(memory), seen(ally)])).toEqual([color]);
      expect(hiddenColors([seen(memory)])).toEqual([]);
      expect(hiddenColors([seen(ally)])).toEqual([]);
      expect(hiddenColors([seen(memory, null), seen(ally)])).toEqual([]);
      expect(hiddenColors([seen(memory), seen(ally, null)])).toEqual([]);
    });

    it("isn't opened by the other villages, or by meeting only one of its two", () => {
      const others = ["tahu", "gali", "lewa", "pohatu", "kopaka", "onua"]
        .map((id) => `ally:${id}`)
        .filter((key) => key !== ally);
      expect(hiddenColors([memory, ...others].map((key) => seen(key)))).toEqual([]);
      expect(hiddenColors([seen(memory), seen(ally.replace("ally", "joined"))])).toEqual([]);
    });
  });

  it("turns up on a mask you have, once", async () => {
    const { colors, results } = await open([owned("6")], ["6", "6"], 0, purple);
    expect(colors).toEqual(["purple", "standard"]);
    expect(results[0]).toMatchObject({ is_new: false, was_color_new: true, essence_awarded: 100 });
    // The first one in the pack counts as having it.
    expect((await open([], ["6", "6"], 0, purple)).colors).toEqual(["standard", "purple"]);
  });

  it("draws as today when it misses", async () => {
    const [before, after] = [await open([owned("6")], ["6"], 0.999), await open([owned("6")], ["6"], 0.999, purple)];
    expect(after.colors).toEqual(before.colors);
    expect(after.count).toBe(before.count + 1);
  });

  it("is still there to find once every other color has been", async () => {
    const { base_rarity, generation, original_color } = def("6");
    const every = getAvailableColors(base_rarity, generation, original_color);
    expect(every).toContain("standard");
    expect(every).not.toContain("purple");
    const mine = () => [owned("6", { unlocked_colors: [...every] })];
    expect((await open(mine(), ["6"], 0, purple)).colors).toEqual(["purple"]);
    // Gray is all that's left, so only the hidden color asks for a number.
    expect(await open(mine(), ["6"], 0.999, purple)).toMatchObject({ colors: ["standard"], count: 1 });
  });

  it.each([
    ["no memory", [owned("6")], ["6"], []],
    ["a mask you don't have", [], ["6"], purple],
    ["a color you've found", [owned("6", { unlocked_colors: ["standard", "purple"] })], ["6"], purple],
    ["any other mask", [owned("7")], ["7"], purple],
  ] as const)("asks for no extra number with %s", async (_, mine, ids, hidden) => {
    const today = await open([...mine], [...ids], 0.5);
    const now = await open([...mine], [...ids], 0.5, [...hidden]);
    expect([now.colors, now.count]).toEqual([today.colors, today.count]);
  });
});
