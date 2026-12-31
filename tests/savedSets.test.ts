import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { saveSet, wearSet } from "../lib/company/savedSets";
import { wearMask } from "../lib/company/wear";
import { mePayload } from "../lib/engine";
import type { GameStore } from "../lib/store/gameStore";
import { SHRINE } from "../lib/story/shrine";
import type { UserMask } from "../lib/types";
import { PLAYER, owned, playerWith, setPacks, storedPacks, withLocks } from "./fakePlayer";

const NOW = new Date("2026-12-31T12:00:00.000Z");
const HAU = "1";
const MIRU = "3";
const colors = (...unlocked_colors: string[]): Partial<UserMask> => ({ unlocked_colors });

const wear = (store: GameStore, change: Parameters<typeof wearMask>[2]) =>
  wearMask(true, PLAYER, change, store);
const save = (store: GameStore, place: number) => saveSet(true, PLAYER, place, store);
const switchTo = (store: GameStore, place: number, confirmPackLoss?: boolean) =>
  wearSet(true, PLAYER, { place, confirmPackLoss }, store);
const worn = async (store: GameStore) =>
  (await store.getCompany(PLAYER)).map(
    ({ character, worn: mask }) => `${character} ${mask ? `${mask.mask_id} ${mask.color}` : "old"}`,
  );

/** Someone who has visited, so the company is set up. */
async function visited(masks: UserMask[], packs = 1) {
  const store = await playerWith(masks, packs);
  await mePayload(true, PLAYER, store);
  return store;
}

/** And who has found the shrine. Its scene hasn't been marked as seen. */
async function atShrine(masks: UserMask[], packs = 1) {
  const store = await visited(masks, packs);
  await store.addStoryEntries(PLAYER, [SHRINE], NOW);
  return store;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

describe("saving a set and switching to it", () => {
  const TWO = [owned(HAU, colors("red", "standard")), owned(MIRU, colors("red", "standard"))];

  it("shows what's saved, even if the page couldn't say that the scene is over", async () => {
    const store = await atShrine(TWO);
    expect((await mePayload(true, PLAYER, store)).saved_sets).toBeNull();
    await save(store, 1);
    const { saved_sets, scenes } = await mePayload(true, PLAYER, store);
    expect(saved_sets).toEqual([null, await store.getCompany(PLAYER), null]);
    // It would play again, and then show these places as empty.
    expect(scenes.map(({ kind }) => kind)).not.toContain("shrine");
  });

  it("saves what everyone wears and puts it back on", async () => {
    const store = await atShrine(TWO);
    await wear(store, { character: "you", maskId: MIRU });
    const before = await store.getCompany(PLAYER);
    await save(store, 0);
    await wear(store, { character: "you", maskId: HAU });
    await wear(store, { character: "tahu", maskId: MIRU });
    expect(await store.getCompany(PLAYER)).not.toEqual(before);

    expect(await switchTo(store, 0)).toEqual(before);
    expect(await store.getCompany(PLAYER)).toEqual(before);
  });

  it("lets you and Tahu trade the red Hau", async () => {
    const store = await atShrine(TWO);
    const his = ["you 3 red", "tahu 1 red"];
    const yours = ["you 1 red", "tahu 3 red"];
    await wear(store, { character: "you", maskId: MIRU, color: "red" });
    expect(await worn(store)).toEqual(his);
    await save(store, 0);
    await wear(store, { character: "you", maskId: null });
    await wear(store, { character: "tahu", maskId: MIRU });
    await wear(store, { character: "you", maskId: HAU, color: "red" });
    expect(await worn(store)).toEqual(yours);
    await save(store, 1);

    await switchTo(store, 0);
    expect(await worn(store)).toEqual(his);
    await switchTo(store, 1);
    expect(await worn(store)).toEqual(yours);
  });

  it("works before the scene is marked as seen", async () => {
    const store = await atShrine(TWO);
    const entry = (await store.getStoryEntries(PLAYER)).find(({ key }) => key === SHRINE);
    expect(entry?.seen_at).toBeNull();
    await expect(save(store, 0)).resolves.toBeUndefined();
  });

  it("is refused before the shrine is found", async () => {
    const store = await visited(TWO);
    const set = await store.getCompany(PLAYER);
    await expect(save(store, 0)).rejects.toMatchObject({ statusCode: 400 });
    expect(await store.getSavedSets(PLAYER)).toEqual([null, null, null]);
    await store.saveSavedSet(PLAYER, 0, set);
    await expect(switchTo(store, 0)).rejects.toMatchObject({ statusCode: 400 });
  });

  it("refuses an empty place", async () => {
    const store = await atShrine(TWO);
    await save(store, 0);
    await expect(switchTo(store, 1)).rejects.toMatchObject({ statusCode: 400 });
  });

  it("isn't counted as a change of masks", async () => {
    const store = await atShrine(TWO);
    await save(store, 0);
    await wear(store, { character: "tahu", maskId: MIRU });
    const changes = await store.countEvents(PLAYER, "equip");
    await switchTo(store, 0);
    expect(await store.countEvents(PLAYER, "equip")).toBe(changes);
    expect(await store.countEvents(PLAYER, "save_set")).toBe(1);
    expect(await store.countEvents(PLAYER, "wear_set")).toBe(1);
  });

  it("doesn't take what a newer version's character has on", async () => {
    const store = await atShrine(TWO);
    await wear(store, { character: "you", maskId: MIRU });
    await save(store, 0);
    await wear(store, { character: "you", maskId: null });
    const stranger = { character: "takanuva" as "you", worn: { mask_id: MIRU, color: "standard" } };
    await store.saveCompanyMember(PLAYER, stranger);
    await switchTo(store, 0);
    expect(await worn(store)).toEqual(["you old", "tahu 1 red"]);
    expect(await store.getUnknownWorn(PLAYER)).toEqual([stranger.worn]);
  });

  it("remembers a Pakari that was put on with a set", async () => {
    const store = await atShrine([owned(HAU, colors("red")), owned("6", colors("standard"))]);
    await store.saveSavedSet(PLAYER, 0, [
      { character: "you", worn: { mask_id: "6", color: "standard" } },
    ]);
    await switchTo(store, 0);
    expect((await store.getStoryEntries(PLAYER)).map(({ key }) => key)).toContain("wore:pakari");
  });

  it("finishes twice at once, and beside another change", async () => {
    const store = withLocks(await atShrine(TWO));
    await wear(store, { character: "you", maskId: MIRU, color: "red" });
    await save(store, 0);
    await wear(store, { character: "tahu", maskId: MIRU });
    await Promise.all([
      switchTo(store, 0),
      wear(store, { character: "tahu", maskId: MIRU }),
      switchTo(store, 0),
    ]);
    expect(await worn(store)).toEqual(["you 3 red", "tahu 1 red"]);
  });
});

describe("stored packs in a switch", () => {
  it("asks once before packs are lost, and changes nothing until then", async () => {
    // Tahu's own level 1 Hau makes room for a fourth pack.
    const store = await atShrine([owned(HAU, colors("red")), owned(MIRU, colors("red"))]);
    await wear(store, { character: "tahu", maskId: MIRU });
    await save(store, 0);
    await wear(store, { character: "tahu", maskId: HAU });
    await setPacks(store, 4, NOW);

    await expect(switchTo(store, 0)).rejects.toMatchObject({
      statusCode: 409,
      extra: {
        code: "PACK_STORAGE_TRIM_CONFIRM",
        stored_packs: 4,
        next_pack_cap: 3,
        excess_packs: 1,
      },
    });
    expect(await worn(store)).toEqual(["you old", "tahu 1 red"]);
    expect(await storedPacks(store)).toBe(4);

    await switchTo(store, 0, true);
    expect(await worn(store)).toEqual(["you old", "tahu 3 red"]);
    expect(await storedPacks(store)).toBe(3);
  });

  it("doesn't ask about a step in between", async () => {
    // A level 2 Hau makes room for one more on you, and for two on Tahu. On nobody, for none.
    const store = await atShrine([
      owned(HAU, { ...colors("red"), level: 2 }),
      owned(MIRU, colors("red")),
    ]);
    await save(store, 0);
    await wear(store, { character: "tahu", maskId: MIRU });
    await wear(store, { character: "you", maskId: HAU, color: "red" });
    await setPacks(store, 4, NOW);

    await switchTo(store, 0);
    expect(await worn(store)).toEqual(["you old", "tahu 1 red"]);
    expect(await storedPacks(store)).toBe(4);
  });
});
