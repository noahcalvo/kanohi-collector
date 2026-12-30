import { afterEach, describe, expect, it, vi } from "vitest";
import { mePayload } from "../lib/engine";
import { writtenEntries } from "../lib/story/chronicle";
import { ENTRIES, giftOf } from "../lib/story/entries";
import { MEMORIES, WORE_PAKARI, isMemory, readyMemories } from "../lib/story/memories";
import { pendingScenes } from "../lib/story/scenes";
import type { Story } from "../lib/story/sync";
import type { CompanyMember, StoryEntry, Worn } from "../lib/types";
import { PLAYER, owned, playerWith } from "./fakePlayer";

const at = new Date("2027-01-01T00:00:00Z");
const entry = (
  key: string,
  seen_at: Date | null = null,
  reached_at: Date | null = at,
): StoryEntry => ({ key, reached_at, seen_at, gift_opened_at: null });

const FRIEND_GIFT: StoryEntry = { ...entry("first-friend"), gift_opened_at: at };

describe("a memory", () => {
  afterEach(() => void vi.useRealTimers());

  it("plays one, after everyone else", () => {
    const two = [
      entry("memory:starfish"),
      entry("memory:question"),
      entry("ferry:request"),
      entry("joined:tahu"),
    ];
    expect(pendingScenes(two).map(({ keys }) => keys)).toEqual([
      ["joined:tahu"],
      ["ferry:request"],
      ["memory:question"],
    ]);
  });

  it("is in the Chronicle only once it's over", () => {
    const all = [
      entry("memory:starfish"),
      entry("memory:question"),
      entry("memory:wrong-size", at),
    ];
    expect(writtenEntries(all).map(({ key }) => key)).toEqual(["memory:wrong-size"]);
  });

  it("brings no gift, and is never something to look forward to", () => {
    MEMORIES.forEach((key) => expect(giftOf(key)).toBeNull());
    expect(ENTRIES.some(({ key }) => isMemory(key))).toBe(false);
  });

  it("says nothing while it waits, apart from its scene", async () => {
    vi.useFakeTimers({ now: at });
    const store = await playerWith([owned("1", { unlocked_colors: ["red"] })]);
    const before = await mePayload(true, PLAYER, store);
    await store.addStoryEntries(PLAYER, [...MEMORIES], at);
    const after = await mePayload(true, PLAYER, store);

    expect(after.scenes).toEqual([
      ...before.scenes,
      { kind: "memory", keys: ["memory:wrong-size"], characters: [] },
    ]);
    expect({ ...after, scenes: before.scenes }).toEqual(before);
  });
});

describe("what's ready to come back", () => {
  const you = (worn: Worn | null = null): CompanyMember => ({ character: "you", worn });
  const ready = (over: Partial<Story>) =>
    readyMemories({ masks: [], company: [you()], entries: [], ...over });
  const opened = (count: number, key = "level:7:") =>
    Array.from({ length: count }, (_, i) => ({ ...entry(`${key}${i}`, at), gift_opened_at: at }));
  const kaukau = (owned_count: number) => [owned("2", { owned_count })];
  const TOA = ["tahu", "gali", "lewa", "pohatu", "kopaka", "onua"].map((id) =>
    entry(`joined:${id}`, at),
  );

  it.each([
    ["a Pakari you wear", { company: [you({ mask_id: "6", color: "red" })] }, ["memory:wrong-size"]],
    ["one you wore before", { entries: [entry("wore:pakari")] }, ["memory:wrong-size"]],
    ["one a friend wears", { company: [you(), { character: "onua", worn: { mask_id: "6", color: "black" } }] }, []],
    ["the old mask, which isn't one", { company: [you()] }, []],
    ["Ta-Wahi's title", { entries: [entry("ally:tahu", at)] }, ["memory:first-morning"]],
    ["a title still to be shown", { entries: [entry("ally:tahu")] }, []],
    ["Ga-Wahi's title", { entries: [entry("ally:gali", at)] }, ["memory:starfish"]],
    ["Po-Wahi's title", { entries: [entry("ally:pohatu", at)] }, ["memory:new-move"]],
    ["three Kaukau and Gali", { masks: kaukau(3), entries: [entry("joined:gali", at)] }, ["memory:question"]],
    ["three Kaukau without her", { masks: kaukau(3) }, []],
    ["three Kaukau, and her still to arrive", { masks: kaukau(3), entries: [entry("joined:gali")] }, []],
    ["two Kaukau", { masks: kaukau(2), entries: [entry("joined:gali", at)] }, []],
    ["six Toa", { entries: TOA }, ["memory:footprints"]],
    ["five Toa", { entries: TOA.slice(1) }, []],
    ["every Common and every Rare", { entries: [entry("all-commons", at), entry("all-rares")] }, ["memory:little-shop"]],
    ["both sets from before the story was saved", { entries: [entry("all-commons", null, null), entry("all-rares", null, null)] }, ["memory:little-shop"]],
    ["every Common alone", { entries: [entry("all-commons", at)] }, []],
    ["every Rare alone", { entries: [entry("all-rares", at)] }, []],
    ["eight of the crab's packs", { entries: opened(8) }, ["memory:naming-day"]],
    ["seven, and a region's", { entries: [...opened(7), { ...entry("ally:lewa", at), gift_opened_at: at }] }, []],
    ["seven, and the one for a first friend", { entries: [...opened(7), FRIEND_GIFT] }, []],
    ["eight, and the one for a first friend", { entries: [...opened(8), FRIEND_GIFT] }, ["memory:naming-day"]],
  ] as [string, Partial<Story>, string[]][])("is ready with %s", (_, over, keys) => {
    expect(ready(over)).toEqual(keys);
  });

  it("tells them in order, and none twice", () => {
    const entries = [
      ...TOA,
      entry("ally:pohatu", at),
      entry("ally:gali", at),
      entry("ally:tahu", at),
      ...opened(8),
      entry(WORE_PAKARI),
      entry("all-commons", at),
      entry("all-rares", at),
    ];
    expect(ready({ masks: kaukau(3), entries })).toEqual([...MEMORIES]);
    expect(
      ready({ masks: kaukau(3), entries: [...entries, entry("memory:wrong-size", at)] }),
    ).toEqual(MEMORIES.slice(1));
  });
});
