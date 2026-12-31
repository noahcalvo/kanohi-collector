import { beforeEach, describe, expect, it } from "vitest";
import type { GameStore } from "../lib/store/gameStore";
import { createMemoryStore } from "../lib/store/memoryStore";

const ANN = "ann";
const BEN = "ben";
const first = new Date("2026-12-28T10:00:00.000Z");
const later = new Date("2026-12-29T10:00:00.000Z");

describe("company and story storage", () => {
  let store: GameStore;

  beforeEach(async () => {
    store = createMemoryStore({ seedUserId: ANN });
    await store.getOrCreateUser(true, BEN);
  });

  it("starts with nobody and no moments", async () => {
    expect(await store.getCompany(ANN)).toEqual([]);
    expect(await store.getStoryEntries(ANN)).toEqual([]);
  });

  it("lists the company in cast order and keeps the last change", async () => {
    await store.saveCompanyMember(ANN, { character: "vakama", worn: { mask_id: "7", color: "orange" } });
    await store.saveCompanyMember(ANN, { character: "tahu", worn: { mask_id: "1", color: "red" } });
    await store.saveCompanyMember(ANN, { character: "you", worn: null });
    await store.saveCompanyMember(ANN, { character: "tahu", worn: { mask_id: "3", color: "red" } });
    expect(await store.getCompany(ANN)).toEqual([
      { character: "you", worn: null },
      { character: "tahu", worn: { mask_id: "3", color: "red" } },
      { character: "vakama", worn: { mask_id: "7", color: "orange" } },
    ]);
    expect(await store.getCompany(BEN)).toEqual([]);
  });

  it("refuses the same mask in the same color twice", async () => {
    const red = { mask_id: "1", color: "red" };
    await store.saveCompanyMember(ANN, { character: "tahu", worn: red });
    await expect(store.saveCompanyMember(ANN, { character: "you", worn: red })).rejects.toThrow();
    await store.saveCompanyMember(ANN, { character: "you", worn: { ...red, color: "standard" } });
    await store.saveCompanyMember(BEN, { character: "tahu", worn: red });
    // Saving what someone already wears isn't a clash with themselves.
    await store.saveCompanyMember(ANN, { character: "tahu", worn: red });
  });

  it("lets every player wear the old mask", async () => {
    await store.saveCompanyMember(ANN, { character: "you", worn: null });
    await store.saveCompanyMember(BEN, { character: "you", worn: null });
    expect(await store.getCompany(BEN)).toEqual([{ character: "you", worn: null }]);
  });

  it("keeps the date a moment was first saved with", async () => {
    await store.addStoryEntries(ANN, ["joined:tahu"], first);
    await store.addStoryEntries(ANN, ["joined:tahu", "joined:gali"], later);
    await store.addStoryEntries(BEN, ["joined:tahu"], null);
    expect(await store.getStoryEntries(ANN)).toEqual([
      { key: "joined:tahu", reached_at: first, seen_at: null, gift_opened_at: null },
      { key: "joined:gali", reached_at: later, seen_at: null, gift_opened_at: null },
    ]);
    await store.addStoryEntries(BEN, ["joined:tahu"], later);
    expect(await store.getStoryEntries(BEN)).toEqual([
      { key: "joined:tahu", reached_at: null, seen_at: null, gift_opened_at: null },
    ]);
  });

  it("keeps the time a scene was first seen", async () => {
    await store.addStoryEntries(ANN, ["joined:tahu", "joined:gali"], first);
    await store.markStorySeen(ANN, ["joined:tahu"], first);
    await store.markStorySeen(ANN, ["joined:tahu", "joined:gali", "joined:onua"], later);
    expect((await store.getStoryEntries(ANN)).map((e) => [e.key, e.seen_at])).toEqual([
      ["joined:tahu", first],
      ["joined:gali", later],
    ]);
  });

  it("opens a gift once", async () => {
    await store.addStoryEntries(ANN, ["level:7:5"], first);
    expect(await store.markGiftOpened(BEN, "level:7:5", first)).toBe(false);
    expect(await store.markGiftOpened(ANN, "level:7:6", first)).toBe(false);
    expect(await store.markGiftOpened(ANN, "level:7:5", first)).toBe(true);
    expect(await store.markGiftOpened(ANN, "level:7:5", later)).toBe(false);
    expect((await store.getStoryEntries(ANN))[0].gift_opened_at).toEqual(first);
  });

  it("hands out copies, so a change isn't saved by accident", async () => {
    await store.saveCompanyMember(ANN, { character: "tahu", worn: { mask_id: "1", color: "red" } });
    (await store.getCompany(ANN))[0].worn!.color = "blue";
    expect((await store.getCompany(ANN))[0].worn!.color).toBe("red");
  });

  it("runs work given to atomically", async () => {
    const company = await store.atomically(async (tx) => {
      await tx.saveCompanyMember(ANN, { character: "you", worn: null });
      return tx.getCompany(ANN);
    });
    expect(company).toEqual([{ character: "you", worn: null }]);
  });
});

describe("a waiting look into a pack", () => {
  const PACK = "free_daily_v1";
  let store: GameStore;

  beforeEach(async () => {
    store = createMemoryStore({ seedUserId: ANN, seedPackId: PACK });
    await store.getOrCreateUser(true, BEN);
  });

  it("isn't there at first", async () => {
    expect(await store.getWaitingLook(ANN, PACK)).toEqual([]);
  });

  it("keeps its masks in order, for that player only, until it's cleared", async () => {
    await store.saveWaitingLook(ANN, PACK, ["7", "3"]);
    expect(await store.getWaitingLook(ANN, PACK)).toEqual(["7", "3"]);
    expect(await store.getWaitingLook(BEN, PACK)).toEqual([]);
    await store.saveWaitingLook(ANN, PACK, []);
    expect(await store.getWaitingLook(ANN, PACK)).toEqual([]);
  });

  // The status check does this without a lock, with what it read before the look was given.
  it("survives the timer being saved with what was read before it", async () => {
    const before = { ...(await store.getUserPackProgress(ANN, PACK))! };
    await store.saveWaitingLook(ANN, PACK, ["7", "3"]);
    await store.upsertUserPackProgress({ ...before, fractional_units: 5 });
    expect(await store.getWaitingLook(ANN, PACK)).toEqual(["7", "3"]);
  });
});

describe("favorite masks", () => {
  const PACK = "free_daily_v1";
  let store: GameStore;

  beforeEach(async () => {
    store = createMemoryStore({ seedUserId: ANN, seedPackId: PACK });
    await store.getOrCreateUser(true, BEN);
  });

  it("has none at first", async () => {
    expect(await store.getFavoriteMasks(ANN, PACK)).toEqual([]);
  });

  it("keeps them for that player only, beside a waiting look", async () => {
    await store.saveWaitingLook(ANN, PACK, ["8", "3"]);
    await store.saveFavoriteMasks(ANN, PACK, ["7", "1"]);
    expect(await store.getFavoriteMasks(ANN, PACK)).toEqual(["7", "1"]);
    expect(await store.getFavoriteMasks(BEN, PACK)).toEqual([]);
    expect(await store.getWaitingLook(ANN, PACK)).toEqual(["8", "3"]);
    await store.saveFavoriteMasks(ANN, PACK, []);
    expect(await store.getFavoriteMasks(ANN, PACK)).toEqual([]);
  });

  it("survives the timer being saved with what was read before them", async () => {
    const before = { ...(await store.getUserPackProgress(ANN, PACK))! };
    await store.saveFavoriteMasks(ANN, PACK, ["7", "1"]);
    await store.upsertUserPackProgress({ ...before, fractional_units: 5 });
    expect(await store.getFavoriteMasks(ANN, PACK)).toEqual(["7", "1"]);
  });
});

describe("where a player explores", () => {
  const PACK = "free_daily_v1";
  let store: GameStore;

  beforeEach(async () => {
    store = createMemoryStore({ seedUserId: ANN, seedPackId: PACK });
    await store.getOrCreateUser(true, BEN);
  });

  it("is the whole island at first", async () => {
    expect(await store.getExploring(ANN, PACK)).toBeNull();
  });

  it("is kept for that player only, as it was saved, until they go back", async () => {
    await store.saveExploring(ANN, PACK, "a-newer-region");
    expect(await store.getExploring(ANN, PACK)).toBe("a-newer-region");
    expect(await store.getExploring(BEN, PACK)).toBeNull();
    await store.saveExploring(ANN, PACK, null);
    expect(await store.getExploring(ANN, PACK)).toBeNull();
  });

  it("survives the timer being saved with what was read before it", async () => {
    const before = { ...(await store.getUserPackProgress(ANN, PACK))! };
    await store.saveExploring(ANN, PACK, "ga");
    await store.upsertUserPackProgress({ ...before, fractional_units: 5 });
    expect(await store.getExploring(ANN, PACK)).toBe("ga");
  });
});

describe("the colors promised to a waiting look", () => {
  const PACK = "free_daily_v1";
  let store: GameStore;

  beforeEach(async () => {
    store = createMemoryStore({ seedUserId: ANN, seedPackId: PACK });
    await store.getOrCreateUser(true, BEN);
  });

  it("aren't there without a look", async () => {
    expect(await store.getPromisedColors(ANN, PACK)).toEqual([]);
  });

  it("are kept with their look, for that player only", async () => {
    await store.saveWaitingLook(BEN, PACK, ["7", "3"]);
    await store.saveWaitingLook(ANN, PACK, ["7", "3"], [null, "blue"]);
    expect(await store.getWaitingLook(ANN, PACK)).toEqual(["7", "3"]);
    expect(await store.getPromisedColors(ANN, PACK)).toEqual([null, "blue"]);
    expect(await store.getPromisedColors(BEN, PACK)).toEqual([null, null]);
  });

  it("are gone once the look is, or another one is saved without any", async () => {
    await store.saveWaitingLook(ANN, PACK, ["7", "3"], [null, "blue"]);
    await store.saveWaitingLook(ANN, PACK, []);
    expect(await store.getPromisedColors(ANN, PACK)).toEqual([]);
    await store.saveWaitingLook(ANN, PACK, ["7", "3"], [null, "blue"]);
    await store.saveWaitingLook(ANN, PACK, ["7", "3"]);
    expect(await store.getPromisedColors(ANN, PACK)).toEqual([null, null]);
  });

  it("survive the timer, a destination and favorites being saved", async () => {
    const before = { ...(await store.getUserPackProgress(ANN, PACK))! };
    await store.saveWaitingLook(ANN, PACK, ["7", "3"], [null, "blue"]);
    await store.upsertUserPackProgress({ ...before, fractional_units: 5 });
    await store.saveExploring(ANN, PACK, "ta");
    await store.saveFavoriteMasks(ANN, PACK, ["7"]);
    expect(await store.getPromisedColors(ANN, PACK)).toEqual([null, "blue"]);
  });
});
