import { afterEach, describe, expect, it, vi } from "vitest";
import { mePayload } from "../lib/engine";
import { writtenEntries } from "../lib/story/chronicle";
import { ENTRIES, giftOf } from "../lib/story/entries";
import { MEMORIES, isMemory } from "../lib/story/memories";
import { pendingScenes } from "../lib/story/scenes";
import type { StoryEntry } from "../lib/types";
import { PLAYER, owned, playerWith } from "./fakePlayer";

const at = new Date("2027-01-01T00:00:00Z");
const entry = (
  key: string,
  seen_at: Date | null = null,
  reached_at: Date | null = at,
): StoryEntry => ({ key, reached_at, seen_at, gift_opened_at: null });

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
