import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { companyPowers } from "../lib/buffs";
import { packCap } from "../lib/packTimer";
import { ALL_ENTRIES, ENTRIES, reachedEntries, type Entry } from "../lib/story/entries";
import { pendingScenes } from "../lib/story/scenes";
import { fromOldSlots, syncStory } from "../lib/story/sync";
import type { CharacterId, StoryEntry, UserMask, Worn } from "../lib/types";
import { PLAYER, owned, playerWith, setPacks, storedPacks } from "./fakePlayer";

const RARES = ["1", "2", "3", "4", "5", "6"];
const COMMONS = ["7", "8", "9", "10", "11", "12"];
const TOA_COLORS = ["red", "blue", "green", "brown", "white", "black"];
const TURAGA_COLORS = ["orange", "perriwinkle", "lime", "tan", "light gray", "dark gray"];
// The colors that bring the companions.
const HIDDEN: Record<string, string[]> = { "1": ["yellow"], "6": ["purple"], "7": ["blue"] };
const NOW = new Date("2026-12-28T12:00:00.000Z");
const HOUR = 3_600_000;

const wornBy = (company: { character: CharacterId; worn: Worn | null }[]) =>
  Object.fromEntries(
    company.map(({ character, worn }) => [character, worn && `${worn.mask_id} ${worn.color}`]),
  );

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

describe("story moments", () => {
  const everything = [
    ...RARES.map((id) =>
      owned(id, { level: 5, unlocked_colors: [...TOA_COLORS, ...(HIDDEN[id] ?? [])] }),
    ),
    ...COMMONS.map((id) =>
      owned(id, { level: 10, unlocked_colors: [...TURAGA_COLORS, ...(HIDDEN[id] ?? [])] }),
    ),
    owned("13", { level: 3, unlocked_colors: ["gold"] }),
  ];

  it("lists 96 different ones, and a complete collection reaches them all", () => {
    expect(ALL_ENTRIES).toHaveLength(96);
    expect(new Set(ALL_ENTRIES).size).toBe(96);
    expect(reachedEntries(everything)).toEqual(ALL_ENTRIES);
    expect(reachedEntries([])).toEqual([]);
  });

  it("reaches the light with Vahi, or with six masks for one Toa", () => {
    expect(reachedEntries([owned("13", { unlocked_colors: ["gold"] })])).toEqual(["light"]);
    const red = RARES.map((id) => owned(id, { unlocked_colors: ["red"] }));
    expect(reachedEntries(red)).toEqual([
      "joined:tahu",
      "light",
      "full:tahu",
      "golden:tahu",
      "all-rares",
    ]);
    expect(reachedEntries(red.slice(1))).toEqual(["joined:tahu", "full:tahu"]);
  });

  it("trusts a Toa's favor at four and a Turaga's at six", () => {
    const red = RARES.slice(0, 4).map((id) => owned(id, { unlocked_colors: ["red"] }));
    expect(reachedEntries(red.slice(1))).toEqual(["joined:tahu"]);
    expect(reachedEntries(red)).toEqual(["joined:tahu", "full:tahu"]);
    const orange = COMMONS.map((id) => owned(id, { unlocked_colors: ["orange"] }));
    expect(reachedEntries(orange.slice(1))).toEqual(["joined:vakama"]);
    expect(reachedEntries(orange)).toEqual(["joined:vakama", "full:vakama", "all-commons"]);
  });

  it("requires all six Turaga colors for Matatu", () => {
    const colors = TURAGA_COLORS;
    const white = colors.map((color) => (color === "light gray" ? "white" : color));
    expect(reachedEntries([owned("12", { unlocked_colors: white })])).not.toContain("colors:12");
    expect(reachedEntries([owned("12", { unlocked_colors: colors })])).toContain("colors:12");
    expect(reachedEntries([owned("12", { unlocked_colors: colors.slice(1) })])).not.toContain(
      "colors:12",
    );
  });

  it("lets a companion's color count for nothing else", () => {
    const huna = [owned("7", { unlocked_colors: ["blue"] })];
    expect(reachedEntries(huna)).toEqual(["joined:maku"]);
    const colors = ENTRIES.find((e) => e.key === "colors:7")!.progress;
    expect(colors([owned("7", { unlocked_colors: ["blue", "orange"] })])).toEqual({ have: 1, need: 6 });
  });

  it("brings a companion in their own mask, and never puts you in it", async () => {
    const store = await playerWith([owned("6", { unlocked_colors: ["standard"] })]);
    await syncStory(PLAYER, store);
    await store.upsertUserMask(owned("6", { unlocked_colors: ["standard", "purple"] }));
    const { company, entries } = await syncStory(PLAYER, store, [{ mask_id: "6", color: "purple" }]);
    expect(company).toContainEqual({ character: "onepu", worn: { mask_id: "6", color: "purple" } });
    expect(entries.map((e) => e.key)).toEqual(["joined:onepu"]);
    expect(pendingScenes(entries)).toEqual([
      { kind: "arrival", keys: ["joined:onepu"], characters: ["onepu"] },
    ]);
  });

  it("marks levels as they're reached", () => {
    expect(reachedEntries([owned("7", { level: 6 }), owned("1", { level: 2 })])).toEqual([
      "level:1:2",
      "level:7:5",
      "level:7:6",
    ]);
  });
});

describe("what an entry knows", () => {
  const count = (test: (entry: Entry) => boolean) => ENTRIES.filter(test).length;
  const entry = (key: string) => ENTRIES.find((e) => e.key === key)!;

  it("puts each one in a chapter", () => {
    expect(count((e) => e.chapter === "arrivals")).toBe(16);
    expect(count((e) => e.chapter === "favor")).toBe(18);
    expect(count((e) => e.chapter === "discoveries")).toBe(2);
    expect(count((e) => e.chapter === "colors")).toBe(12);
    expect(count((e) => e.chapter === "mastery")).toBe(48);
  });

  it("has 38 packs and 25 better ones to give", () => {
    expect(count((e) => e.gift === "pack")).toBe(38);
    expect(count((e) => e.gift === "better")).toBe(25);
    ENTRIES.filter((e) => e.chapter === "arrivals" || e.chapter === "favor").forEach((e) =>
      expect(e.gift).toBe(e.key === "joined:nokama" ? "pack" : null),
    );
    ["all-rares", "colors:1", "level:1:2"].forEach((key) => expect(entry(key).gift).toBe("better"));
    ["all-commons", "colors:7", "level:7:10"].forEach((key) => expect(entry(key).gift).toBe("pack"));
  });

  it("counts protodermis toward the next level, but never as the level", () => {
    const huna = (more: Partial<UserMask>) => entry("level:7:7").progress([owned("7", more)]);
    expect(huna({ level: 6, essence: 1500 })).toEqual({ have: 6.5, need: 7 });
    expect(huna({ level: 6, essence: 99_999 }).have).toBeLessThan(7);
    expect(huna({ level: 10 })).toEqual({ have: 10, need: 7 });
    expect(entry("level:7:7").progress([]).have).toBe(0);
  });

  it("knows how far along the rest is", () => {
    const masks = [
      owned("1", { unlocked_colors: ["red", "blue"] }),
      owned("3", { unlocked_colors: ["red"] }),
      owned("5", { owned_count: 0 }),
    ];
    const progress = (key: string) => entry(key).progress(masks);
    expect(progress("full:tahu")).toEqual({ have: 2, need: 4 });
    expect(progress("all-rares")).toEqual({ have: 2, need: 6 });
    expect(progress("colors:1")).toEqual({ have: 2, need: 6 });
    expect(progress("colors:5")).toEqual({ have: 0, need: 6 });
  });
});

describe("a new player", () => {
  it("starts alone in the old mask, with no moments", async () => {
    const store = await playerWith([]);
    const story = await syncStory(PLAYER, store);
    expect(story.company).toEqual([{ character: "you", worn: null }]);
    expect(story.entries).toEqual([]);
    expect(await storedPacks(store)).toBe(1);
  });

  it("meets Tahu through a red Miru, and he wears it", async () => {
    const store = await playerWith([]);
    await syncStory(PLAYER, store);
    await store.upsertUserMask(owned("3", { unlocked_colors: ["red"] }));
    const story = await syncStory(PLAYER, store, [{ mask_id: "3", color: "red" }]);
    expect(wornBy(story.company)).toEqual({ you: null, tahu: "3 red" });
    expect(story.entries).toEqual([{ key: "joined:tahu", reached_at: NOW, seen_at: null, gift_opened_at: null }]);
  });

  it("dresses an arrival in the first of the pack's masks they can wear", async () => {
    const store = await playerWith([]);
    await syncStory(PLAYER, store);
    await store.upsertUserMask(owned("1", { unlocked_colors: ["red"] }));
    await store.upsertUserMask(owned("3", { unlocked_colors: ["red"] }));
    const pulls = [
      { mask_id: "1", color: "standard" },
      { mask_id: "3", color: "red" },
      { mask_id: "1", color: "red" },
    ];
    expect(wornBy((await syncStory(PLAYER, store, pulls)).company).tahu).toBe("3 red");
  });

  it("meets Nuju through a light gray Matatu", async () => {
    const store = await playerWith([]);
    await syncStory(PLAYER, store);
    await store.upsertUserMask(owned("12", { unlocked_colors: ["light gray"] }));
    const story = await syncStory(PLAYER, store, [{ mask_id: "12", color: "light gray" }]);
    expect(wornBy(story.company)).toEqual({ you: null, nuju: "12 light gray" });
  });

  it("leaves everyone's masks alone when someone new arrives", async () => {
    const store = await playerWith([owned("3", { unlocked_colors: ["red"] })]);
    await syncStory(PLAYER, store);
    await store.saveCompanyMember(PLAYER, {
      character: "you",
      worn: { mask_id: "3", color: "standard" },
    });
    await store.upsertUserMask(owned("1", { unlocked_colors: ["red", "blue"], level: 5 }));
    const story = await syncStory(PLAYER, store, [{ mask_id: "1", color: "blue" }]);
    expect(wornBy(story.company)).toEqual({ you: "3 standard", tahu: "3 red", gali: "1 blue" });
  });

  it("writes nothing the second time", async () => {
    const store = await playerWith([owned("3", { unlocked_colors: ["red"] })]);
    const first = await syncStory(PLAYER, store);
    vi.setSystemTime(new Date(NOW.getTime() + HOUR));
    const atomically = vi.spyOn(store, "atomically");
    expect(await syncStory(PLAYER, store)).toEqual(first);
    expect(atomically).not.toHaveBeenCalled();
  });
});

describe("an arrival in the mask you're wearing", () => {
  const HUNA = "7";
  /** A started company, in which you wear a mask that nobody has arrived in yet. */
  async function wearing(mask: UserMask, color: string, packs = 1) {
    const store = await playerWith([owned(mask.mask_id)], packs);
    await syncStory(PLAYER, store);
    await store.upsertUserMask(mask);
    await store.saveCompanyMember(PLAYER, {
      character: "you",
      worn: { mask_id: mask.mask_id, color },
    });
    return store;
  }

  it("can't be saved while you still wear it", async () => {
    const store = await wearing(owned(HUNA, { unlocked_colors: ["blue"] }), "blue");
    await expect(
      store.saveCompanyMember(PLAYER, { character: "maku", worn: { mask_id: HUNA, color: "blue" } }),
    ).rejects.toThrow("Unique constraint");
  });

  it("turns yours gray, if you have gray", async () => {
    const huna = owned(HUNA, { unlocked_colors: ["standard", "blue"] });
    const store = await wearing(huna, "blue");
    const story = await syncStory(PLAYER, store);
    expect(wornBy(story.company)).toEqual({ you: "7 standard", maku: "7 blue" });
    expect(story.entries.map((e) => e.key)).toEqual(["joined:maku"]);
    expect(story.masks).toEqual([huna]);
    expect(await syncStory(PLAYER, store)).toEqual(story);
  });

  it("puts your old mask back on, if that was your only color", async () => {
    const store = await wearing(owned(HUNA, { unlocked_colors: ["blue"] }), "blue");
    const story = await syncStory(PLAYER, store);
    expect(wornBy(story.company)).toEqual({ you: null, maku: "7 blue" });
    expect(await syncStory(PLAYER, store)).toEqual(story);
  });

  it("keeps every pack, earned ones too, when storage shrinks", async () => {
    // Your level 5 Hau has room for five packs. Jaller's part of it isn't a whole one.
    const hau = owned("1", { level: 5, unlocked_colors: ["yellow"] });
    const store = await wearing(hau, "yellow", 0);
    await setPacks(store, 0, new Date(NOW.getTime() - 48 * HOUR));
    const { company, masks } = await syncStory(PLAYER, store);
    expect(packCap(companyPowers(company, masks))).toBe(3);
    expect(await storedPacks(store)).toBe(5);
    await syncStory(PLAYER, store);
    expect(await storedPacks(store)).toBe(5);
  });
});

describe("an existing player's first visit", () => {
  const old = (slot: "TOA" | "TURAGA", mask_id: string, more: Partial<UserMask> = {}) =>
    owned(mask_id, { equipped_slot: slot, ...more });
  const look = (color: string) => ({ unlocked_colors: [color], equipped_color: color });

  it("hands both masks to the ones who wear those colors", () => {
    const masks = [old("TOA", "1", look("red")), old("TURAGA", "7", look("orange"))];
    expect(wornBy(fromOldSlots(masks))).toEqual({ you: null, tahu: "1 red", vakama: "7 orange" });
  });

  it("gives you the Toa's gray mask when nobody else can wear it", () => {
    expect(wornBy(fromOldSlots([old("TOA", "1"), old("TURAGA", "7")]))).toEqual({
      you: "1 standard",
    });
  });

  it("keeps you in Vahi", () => {
    const vahi = old("TURAGA", "13", { unlocked_colors: ["gold"], equipped_color: "gold" });
    expect(wornBy(fromOldSlots([vahi]))).toEqual({ you: "13 gold" });
    // Older rows can still say gray.
    expect(wornBy(fromOldSlots([old("TOA", "13", { unlocked_colors: ["gold"] })]))).toEqual({
      you: "13 gold",
    });
  });

  it("prefers more power, then the mask's color, then you", () => {
    const unlocked = { unlocked_colors: ["red", "blue"] };
    // His own Hau gives Tahu full power, though it looks blue.
    const hau = old("TOA", "1", { ...unlocked, equipped_color: "blue" });
    expect(wornBy(fromOldSlots([hau]))).toMatchObject({ you: null, tahu: "1 red" });
    // Half power from each of them for a Miru, so its look decides, then you.
    const miru = (equipped_color: string) => old("TOA", "3", { ...unlocked, equipped_color });
    expect(wornBy(fromOldSlots([miru("blue")]))).toMatchObject({ you: null, gali: "3 blue" });
    expect(wornBy(fromOldSlots([miru("standard")]))).toMatchObject({ you: "3 standard" });
  });

  it("gives an old slot to a friend before a companion", () => {
    const hau = owned("1", {
      equipped_slot: "TOA",
      unlocked_colors: ["red", "yellow"],
      equipped_color: "yellow",
    });
    expect(fromOldSlots([hau]).find((m) => m.character === "tahu")?.worn).toEqual({
      mask_id: "1",
      color: "red",
    });
  });

  it("dresses everyone else in their own mask, or their highest level", () => {
    const masks = [
      owned("1", { unlocked_colors: ["red", "blue", "green"], level: 2 }),
      owned("2", { unlocked_colors: ["red", "blue"], level: 5 }),
      owned("4", { unlocked_colors: ["green", "black"], level: 3 }),
      owned("5", { unlocked_colors: ["black"], level: 3 }),
    ];
    expect(wornBy(fromOldSlots(masks))).toEqual({
      you: null,
      tahu: "1 red",
      gali: "2 blue",
      lewa: "4 green",
      onua: "4 black",
    });
  });

  it("only turns your mask gray if that color is available", () => {
    const masks = [
      owned("13", { unlocked_colors: ["gold"] }),
      old("TOA", "3", { ...look("red"), level: 4 }),
    ];
    expect(wornBy(fromOldSlots(masks))).toEqual({ you: null, tahu: "3 red" });
    masks[1].unlocked_colors.push("standard");
    expect(wornBy(fromOldSlots(masks))).toEqual({ you: "3 standard", tahu: "3 red" });
  });

  it("saves what was already reached without a date", async () => {
    const store = await playerWith([old("TOA", "1", look("red"))]);
    const story = await syncStory(PLAYER, store);
    expect(story.entries).toEqual([{ key: "joined:tahu", reached_at: null, seen_at: null, gift_opened_at: null }]);
    expect(wornBy(story.company)).toEqual({ you: null, tahu: "1 red" });
  });

  it("keeps every stored pack when storage shrinks", async () => {
    const store = await playerWith([old("TOA", "1", { level: 5 })], 8);
    const { company, masks } = await syncStory(PLAYER, store);
    expect(packCap(companyPowers(company, masks))).toBe(5);
    expect(await storedPacks(store)).toBe(8);
  });

  it("counts the packs earned while away, with the old storage", async () => {
    const store = await playerWith([old("TOA", "1", { level: 5 })]);
    await setPacks(store, 0, new Date(NOW.getTime() - 48 * HOUR));
    await syncStory(PLAYER, store);
    expect(await storedPacks(store)).toBe(8);
  });

  it("counts them at the old speed", async () => {
    // Half as fast again, from a level 5 Kakama that you now wear at half power.
    const store = await playerWith([old("TOA", "4", { level: 5 })]);
    await setPacks(store, 0, new Date(NOW.getTime() - 12 * HOUR));
    await syncStory(PLAYER, store);
    expect(await storedPacks(store)).toBe(3);
  });
});

describe("scenes", () => {
  const entry = (key: string, minute: number | null, seen = false): StoryEntry => ({
    key,
    reached_at: minute === null ? null : new Date(NOW.getTime() + minute * 60_000),
    seen_at: seen ? NOW : null,
    gift_opened_at: null,
  });
  const shown = (entries: StoryEntry[]) =>
    pendingScenes(entries).map((scene) => [scene.kind, ...scene.characters]);

  it("gathers everyone found on a first visit", () => {
    const entries = ["joined:whenua", "joined:tahu", "full:tahu", "joined:gali", "joined:nokama"].map(
      (key) => entry(key, null),
    );
    expect(pendingScenes(entries)).toEqual([
      {
        kind: "gathering",
        keys: ["joined:tahu", "joined:gali", "joined:nokama", "joined:whenua"],
        characters: ["tahu", "gali", "nokama", "whenua"],
      },
    ]);
  });

  it("gives one friend their own scene", () => {
    expect(pendingScenes([entry("joined:gali", null), entry("full:gali", null)])).toEqual([
      { kind: "arrival", keys: ["joined:gali"], characters: ["gali"] },
    ]);
  });

  it("plays the rest in the order they were reached", () => {
    const entries = [
      entry("full:vakama", 3),
      entry("full:tahu", 3),
      entry("joined:tahu", 3),
      entry("joined:onua", 1),
      entry("joined:vakama", 2),
      entry("joined:gali", null),
    ];
    expect(shown(entries)).toEqual([
      ["arrival", "gali"],
      ["arrival", "onua"],
      ["arrival", "vakama"],
      ["arrival", "tahu"],
      ["full-power", "tahu"],
      ["full-power", "vakama"],
    ]);
  });

  it("leaves out what was seen, and what has no scene yet", () => {
    const quiet = ["light", "golden:tahu", "all-rares", "colors:1", "level:1:5"];
    expect(shown([entry("joined:tahu", 1, true), ...quiet.map((key) => entry(key, 2))])).toEqual([]);
  });
});
