import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { noBuffs } from "../lib/buffs";
import { BASE_PACK_STORAGE_CAP, PACK_UNIT_SECONDS, PACK_UNITS_PER_PACK } from "../lib/constants";
import { openMasks } from "../lib/draw";
import {
  grantStarterMask,
  mePayload,
  openPack,
  openTutorialCommonsOnlyPack,
  packStatus,
  setMaskColor,
} from "../lib/engine";
import { wearMask } from "../lib/company/wear";
import { masks as maskDefs } from "../lib/staticData";
import type { GameStore } from "../lib/store/gameStore";
import { createMemoryStore } from "../lib/store/memoryStore";
import { ALLIES } from "../lib/story/milestones";
import { PLAYER, owned, playerWith, setPacks, storedPacks, withLocks } from "./fakePlayer";

const USER_ID = "user-1";
const PACK_ID = "free_daily_v1";

describe("engine", () => {
  let store: ReturnType<typeof createMemoryStore>;

  beforeEach(() => {
    store = createMemoryStore({ seedUserId: USER_ID, seedPackId: PACK_ID });
  });

  /** Leaves the player a gray Hau that no one wears, so storage is at its base. */
  async function nobodyWearsHau() {
    const hau = await store.getUserMask(USER_ID, "1");
    if (!hau) throw new Error("missing seed mask");
    await store.upsertUserMask({
      ...hau,
      equipped_slot: "NONE",
      unlocked_colors: [],
      equipped_color: "standard",
    });
  }

  it("opens a pack and consumes units", async () => {
    const result = await openPack(true, USER_ID, PACK_ID, { seed: "seed-1" }, store);
    expect(result.masks.length).toBe(2);
    const progress = await store.getUserPackProgress(USER_ID, PACK_ID);
    expect(progress?.fractional_units).toBe(PACK_UNITS_PER_PACK - PACK_UNITS_PER_PACK);
    expect(progress?.pity_counter).toBe(result.pity_counter);
  });

  it("applies pity to force at least one rare+", async () => {
    const progress = await store.getUserPackProgress(USER_ID, PACK_ID);
    if (!progress) throw new Error("missing progress");
    progress.pity_counter = 20;
    progress.fractional_units = PACK_UNITS_PER_PACK;
    await store.upsertUserPackProgress(progress);
    const result = await openPack(true, USER_ID, PACK_ID, { seed: "seed-1" }, store);
    const hasRarePlus = result.masks.some((m) => m.rarity !== "COMMON");
    expect(hasRarePlus).toBe(true);
  });

  it("sets a mask back to gray after another colour", async () => {
    const hau = (await store.getUserMask(USER_ID, "1"))!;
    await store.upsertUserMask({ ...hau, unlocked_colors: ["standard", "red"] });
    await setMaskColor(true, USER_ID, "1", "red", store);
    await setMaskColor(true, USER_ID, "1", "standard", store);
    expect((await store.getUserMask(USER_ID, "1"))?.equipped_color).toBe("standard");
  });

  it.each([
    ["a mask", "1", ["standard", "red"], "red"],
    ["a Mythic", "13", ["gold"], "gold"],
  ])("keeps what a pack adds to %s while its color changes", async (_, maskId, colors, color) => {
    const base = await playerWith([owned(maskId, { unlocked_colors: colors })]);
    const def = maskDefs.find((mask) => mask.mask_id === maskId)!;
    const openCopy = () =>
      locking.atomically(async (tx) => {
        await tx.lockUserPackProgress(PLAYER, PACK_ID);
        const masks = await tx.getUserMasks(PLAYER);
        // The highest roll is a new color, if there is one.
        const rand = () => 0.999;
        return openMasks(tx, { userId: PLAYER, masks, powers: noBuffs(), inside: [def], rand });
      });

    let opening: ReturnType<typeof openCopy> | undefined;
    const locking = withLocks({
      ...base,
      // The pack gets every chance to finish right after the color change reads the mask.
      async getUserMask(userId, id) {
        const mask = await base.getUserMask(userId, id);
        opening = openCopy();
        await new Promise((resolve) => setTimeout(resolve));
        return mask;
      },
    });
    await setMaskColor(true, PLAYER, maskId, color, locking);
    const [pulled] = await opening!;

    expect(pulled.essence_awarded).toBeGreaterThan(0);
    expect(await base.getUserMask(PLAYER, maskId)).toMatchObject({
      owned_count: 2,
      essence: pulled.final_essence_remaining,
      level: pulled.final_level_after,
      unlocked_colors: maskId === "13" ? ["gold"] : [...colors, pulled.color],
      equipped_color: color,
    });
  });

  it("does not crash when discovery reroll has no alternate candidates", async () => {
    // There is only one MYTHIC mask in the seed data; a discovery reroll used to
    // throw when it tried to exclude the current mask and resample.
    await store.upsertUserMask({
      id: "temp-mythic",
      user_id: USER_ID,
      mask_id: "13",
      owned_count: 1,
      essence: 0,
      level: 999,
      equipped_slot: "TOA",
      equipped_color: "standard",
      unlocked_colors: ["standard"],
      last_acquired_at: new Date(),
    });

    const progress = await store.getUserPackProgress(USER_ID, PACK_ID);
    if (!progress) throw new Error("missing progress");

    for (let i = 0; i < 50; i += 1) {
      progress.fractional_units = PACK_UNITS_PER_PACK;
      await store.upsertUserPackProgress(progress);
      await expect(openPack(true, USER_ID, PACK_ID, { seed: `seed-${i}` }, store)).resolves.toBeTruthy();
    }
  });

  it("normalizes MYTHIC color in /me", async () => {
    // mask_id "13" is the (only) MYTHIC in seed data with original_color "gold".
    await store.upsertUserMask({
      id: "temp-mythic-colorless",
      user_id: USER_ID,
      mask_id: "13",
      owned_count: 1,
      essence: 0,
      level: 1,
      equipped_slot: "NONE",
      equipped_color: "standard",
      unlocked_colors: [],
      last_acquired_at: new Date(),
    });

    const me = await mePayload(true, USER_ID, store);
    const mythic = me.collection.find((m) => m.mask_id === "13");
    expect(mythic?.equipped_color).toBe("gold");
    expect(mythic?.unlocked_colors).toEqual(["gold"]);
  });

  it("never exposes the player id in mePayload", async () => {
    const me = await mePayload(true, USER_ID, store);
    expect(me.company.length).toBeGreaterThan(0);
    expect(JSON.stringify(me)).not.toContain(USER_ID);
    expect(Object.keys(me.user)).toEqual(["created_at"]);
  });

  it("looks registered players up by their Clerk id only", async () => {
    const seeded = await store.getOrCreateUser(true, USER_ID);
    const requestedIds: string[] = [];
    const wrapped: GameStore = {
      ...store,
      async getOrCreateUser(_guest, id) {
        requestedIds.push(id);
        return seeded;
      },
    };

    await mePayload(false, "clerk-1", wrapped);
    expect(new Set(requestedIds)).toEqual(new Set(["clerk-1"]));
  });

  it("stacks packs up to base cap and pauses earning at cap", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-31T00:00:00.000Z"));

    await nobodyWearsHau();

    const progress = await store.getUserPackProgress(USER_ID, PACK_ID);
    if (!progress) throw new Error("missing progress");
    await store.upsertUserPackProgress({
      ...progress,
      fractional_units: 0,
      last_unit_ts: new Date("2026-01-31T00:00:00.000Z"),
    });

    // Advance enough time to earn more than 3 packs worth of units.
    const capUnits = BASE_PACK_STORAGE_CAP * PACK_UNITS_PER_PACK;
    const secondsToCap = capUnits * PACK_UNIT_SECONDS;
    vi.setSystemTime(new Date(Date.now() + (secondsToCap + PACK_UNIT_SECONDS) * 1000));

    const status = await packStatus(true, USER_ID, PACK_ID, store);
    expect(status.pack_cap).toBe(BASE_PACK_STORAGE_CAP);
    expect(status.stored_packs).toBe(BASE_PACK_STORAGE_CAP);
    expect(status.earning_paused).toBe(true);

    const updated = await store.getUserPackProgress(USER_ID, PACK_ID);
    expect(updated?.fractional_units).toBe(capUnits);

    // Even if we wait longer, we should never exceed cap.
    vi.setSystemTime(new Date(Date.now() + 999_999 * 1000));
    const status2 = await packStatus(true, USER_ID, PACK_ID, store);
    expect(status2.fractional_units).toBe(capUnits);
    expect(status2.stored_packs).toBe(BASE_PACK_STORAGE_CAP);
  });

  it("resumes earning after opening when previously capped", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-31T00:00:00.000Z"));

    await nobodyWearsHau();

    const capUnits = BASE_PACK_STORAGE_CAP * PACK_UNITS_PER_PACK;
    const progress = await store.getUserPackProgress(USER_ID, PACK_ID);
    if (!progress) throw new Error("missing progress");
    await store.upsertUserPackProgress({
      ...progress,
      fractional_units: capUnits,
      last_unit_ts: new Date("2026-01-31T00:00:00.000Z"),
    });

    // Pack should open immediately and consume one pack.
    await openPack(true, USER_ID, PACK_ID, { seed: "seed-cap" }, store);
    const afterOpen = await store.getUserPackProgress(USER_ID, PACK_ID);
    expect(afterOpen?.fractional_units).toBe(capUnits - PACK_UNITS_PER_PACK);

    // Earning resumes: after 1 unit interval, we gain 1 unit.
    vi.setSystemTime(new Date(Date.now() + PACK_UNIT_SECONDS * 1000));
    const status = await packStatus(true, USER_ID, PACK_ID, store);
    expect(status.fractional_units).toBe(capUnits - PACK_UNITS_PER_PACK + 1);
    expect(status.earning_paused).toBe(false);
  });

  it("serializes concurrent opens so only one pack is consumed", async () => {
    const locking = withLocks(store);
    const open = (seed: string) =>
      locking.atomically((tx) => openPack(true, USER_ID, PACK_ID, { seed }, tx));

    const answers = await Promise.allSettled([open("s1"), open("s2")]);
    expect(answers.map((answer) => answer.status).sort()).toEqual(["fulfilled", "rejected"]);
    expect((await store.getUserPackProgress(USER_ID, PACK_ID))?.fractional_units).toBe(0);
  });

  describe("a pack status that overlaps a change to the timer", () => {
    // Some tests above leave the clock stopped.
    beforeEach(() => {
      vi.useRealTimers();
    });

    /** Reads the status, with `change` finishing right after the timer is first read. */
    async function statusDuring<T>(base: GameStore, change: (store: GameStore) => Promise<T>) {
      let changing: Promise<T> | undefined;
      const locking = withLocks({
        ...base,
        async getUserPackProgress(userId, packId) {
          const progress = await base.getUserPackProgress(userId, packId);
          changing ??= change(locking);
          await new Promise((resolve) => setTimeout(resolve));
          return progress;
        },
      });
      const status = await packStatus(true, PLAYER, PACK_ID, locking);
      return { status, changed: await changing! };
    }

    const open = (store: GameStore) =>
      store.atomically((tx) => openPack(true, PLAYER, PACK_ID, { seed: "seed" }, tx));

    /** A player with that many packs, and the time for two more units. */
    async function playerWithPacks(packs: number) {
      const base = await playerWith([], packs);
      // The first visit settles the timer, so it has to be over.
      await mePayload(true, PLAYER, base);
      const progress = (await base.getUserPackProgress(PLAYER, PACK_ID))!;
      await base.upsertUserPackProgress({
        ...progress,
        pity_counter: 5,
        last_unit_ts: new Date(Date.now() - 2 * PACK_UNIT_SECONDS * 1000),
      });
      return base;
    }

    it.each([
      ["with room in storage", 1, 2],
      ["with storage full", BASE_PACK_STORAGE_CAP, (BASE_PACK_STORAGE_CAP - 1) * PACK_UNITS_PER_PACK],
    ])("keeps an opened pack spent %s", async (_, packs, unitsLeft) => {
      const base = await playerWithPacks(packs);
      const { status, changed } = await statusDuring(base, open);

      const saved = (await base.getUserPackProgress(PLAYER, PACK_ID))!;
      expect(saved.fractional_units).toBe(unitsLeft);
      expect(saved.pity_counter).toBe(changed.pity_counter);
      expect(saved.pity_counter).not.toBe(5);
      expect(saved.last_pack_claim_ts).not.toBeNull();
      expect(status).toMatchObject({
        fractional_units: unitsLeft,
        pity_counter: changed.pity_counter,
        stored_packs: Math.floor(unitsLeft / PACK_UNITS_PER_PACK),
      });
    });

    it("keeps an opened pack spent when the timer didn't exist yet", async () => {
      // This store only makes timers for another pack.
      const base = createMemoryStore({ seedUserId: PLAYER, seedPackId: "another-pack" });
      const { status } = await statusDuring(base, open);

      const saved = (await base.getUserPackProgress(PLAYER, PACK_ID))!;
      expect(saved.fractional_units).toBe(0);
      expect(saved.last_pack_claim_ts).not.toBeNull();
      expect(status).toMatchObject({ pack_ready: false, stored_packs: 0 });
    });

    it("keeps the storage limit of a change of masks", async () => {
      const hau = owned("1", { equipped_slot: "TOA", level: 5 });
      const base = await playerWith([hau], 0);
      await mePayload(true, PLAYER, base);
      // That Hau makes room for five, and the time is old enough that there's something to save.
      await setPacks(base, 5, new Date(Date.now() - 1_000));
      const { status } = await statusDuring(base, (store) =>
        wearMask(true, PLAYER, { character: "you", maskId: null, confirmPackLoss: true }, store),
      );

      expect(await storedPacks(base)).toBe(BASE_PACK_STORAGE_CAP);
      expect(status).toMatchObject({
        stored_packs: BASE_PACK_STORAGE_CAP,
        pack_cap: BASE_PACK_STORAGE_CAP,
      });
    });

    it("doesn't take the lock when there is nothing to save", async () => {
      const base = await playerWith([], 1);
      await packStatus(true, PLAYER, PACK_ID, base);
      const lockUserPackProgress = vi.fn(base.lockUserPackProgress);
      await packStatus(true, PLAYER, PACK_ID, { ...base, lockUserPackProgress });
      expect(lockUserPackProgress).not.toHaveBeenCalled();
    });
  });

  it("reports time_to_next_pack and hides it at storage cap", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-31T00:00:00.000Z"));

    await nobodyWearsHau();

    const capUnits = BASE_PACK_STORAGE_CAP * PACK_UNITS_PER_PACK;
    const progress = await store.getUserPackProgress(USER_ID, PACK_ID);
    if (!progress) throw new Error("missing progress");
    await store.upsertUserPackProgress({
      ...progress,
      fractional_units: capUnits,
      last_unit_ts: new Date(),
    });

    const capped = await packStatus(true, USER_ID, PACK_ID, store);
    expect(capped.earning_paused).toBe(true);
    expect(capped.time_to_next_pack).toBe(null);

    // Drop below cap and ensure we get a countdown for the next award.
    await store.upsertUserPackProgress({
      ...progress,
      fractional_units: capUnits - PACK_UNITS_PER_PACK,
      last_unit_ts: new Date("2026-01-31T00:00:00.000Z"),
    });
    vi.setSystemTime(new Date(Date.now() + 1_000));
    const uncapped = await packStatus(true, USER_ID, PACK_ID, store);
    expect(uncapped.earning_paused).toBe(false);
    expect(typeof uncapped.time_to_next_pack).toBe("number");
    expect((uncapped.time_to_next_pack as number) >= 0).toBe(true);
  });

  it("keeps packs stored over the limit until they're opened", async () => {
    await nobodyWearsHau();
    const progress = await store.getUserPackProgress(USER_ID, PACK_ID);
    if (!progress) throw new Error("missing progress");
    await store.upsertUserPackProgress({
      ...progress,
      fractional_units: 8 * PACK_UNITS_PER_PACK,
    });

    const status = await packStatus(true, USER_ID, PACK_ID, store);
    expect(status).toMatchObject({
      pack_cap: BASE_PACK_STORAGE_CAP,
      stored_packs: 8,
      earning_paused: true,
      time_to_next_pack: null,
    });

    await openPack(true, USER_ID, PACK_ID, { seed: "seed-over" }, store);
    const after = await packStatus(true, USER_ID, PACK_ID, store);
    expect(after.stored_packs).toBe(7);
  });
});

describe("the company in the game", () => {
  const HOUR = 3_600_000;
  const NOW = new Date("2026-12-28T12:00:00.000Z");
  const oldHau = () => owned("1", { equipped_slot: "TOA", level: 5 });
  const companyOf = async (store: GameStore) =>
    Object.fromEntries(
      (await store.getCompany(PLAYER)).map(({ character, worn }) => [character, worn?.mask_id ?? null]),
    );
  const open = (store: GameStore, seed: string) => openPack(true, PLAYER, PACK_ID, { seed }, store);

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(NOW);
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("opens a pack for a player who hasn't visited since the switch", async () => {
    // The old level 5 Hau stored 8 packs, and two days away filled them.
    const store = await playerWith([oldHau()], 0);
    await setPacks(store, 0, new Date(NOW.getTime() - 48 * HOUR));
    await open(store, "seed");
    expect(await storedPacks(store)).toBe(7);
    expect((await companyOf(store)).you).toBe("1");
  });

  it("draws with everyone's powers", async () => {
    // A level 2 Miru gives +50%: all of it on Lewa, half of it on you.
    const miru = owned("3", { level: 2, unlocked_colors: ["green", "standard"], equipped_slot: "TOA" });
    const store = await playerWith([miru]);
    await mePayload(true, PLAYER, store);
    await store.saveCompanyMember(PLAYER, {
      character: "you",
      worn: { mask_id: "3", color: "standard" },
    });
    const me = await mePayload(true, PLAYER, store);
    expect(me.total_buffs).toEqual({ ...noBuffs(), protodermis: 0.75 });

    let duplicate;
    for (let i = 0; !duplicate && i < 200; i += 1) {
      const next = await playerWith([miru]);
      await mePayload(true, PLAYER, next);
      await next.saveCompanyMember(PLAYER, {
        character: "you",
        worn: { mask_id: "3", color: "standard" },
      });
      duplicate = (await open(next, `seed-${i}`)).masks.find((m) => !m.is_new);
    }
    expect(duplicate?.essence_awarded).toBe(175);
  });

  it("brings whoever the pack's masks belong to, once", async () => {
    const store = await playerWith([], 0);
    for (let i = 0; i < 40; i += 1) {
      await setPacks(store, 1);
      await open(store, `seed-${i}`);
    }
    const company = await companyOf(store);
    const entries = await store.getStoryEntries(PLAYER);
    const joined = entries.filter((e) => e.key.startsWith("joined:")).map((e) => e.key.slice(7));
    expect(joined.length).toBeGreaterThan(3);
    expect(Object.keys(company).sort()).toEqual(["you", ...joined].sort());
    entries.forEach((entry) => expect(entry.reached_at).toEqual(NOW));
  });

  it("sends the company and the scenes that are waiting", async () => {
    const hau = owned("1", { unlocked_colors: ["red"], equipped_color: "red" });
    const me = await mePayload(true, PLAYER, await playerWith([{ ...hau, equipped_slot: "TOA" }]));
    expect(me.company).toEqual([
      { character: "you", worn: null },
      { character: "tahu", worn: { mask_id: "1", color: "red" } },
    ]);
    expect(me.scenes).toEqual([
      { kind: "arrival", keys: ["joined:tahu"], characters: ["tahu"] },
    ]);
    expect(me.total_buffs.pack_stacking).toBe(1);
    // An open tab from before the switch still reads these.
    expect(me.equipped).toEqual([]);
    expect(me.collection[0]).not.toHaveProperty("equipped_slot");
  });

  it("meets the Toa of the Great Mask claimed in the tutorial", async () => {
    const store = await playerWith([]);
    await grantStarterMask(PLAYER, { mask_id: "2", color: "blue" }, store);
    expect(await store.getCompany(PLAYER)).toEqual([
      { character: "you", worn: null },
      { character: "gali", worn: { mask_id: "2", color: "blue" } },
    ]);
    expect(await store.getUserMask(PLAYER, "2")).toMatchObject({
      owned_count: 1,
      level: 1,
      unlocked_colors: ["blue"],
      equipped_color: "blue",
    });
    expect((await store.getStoryEntries(PLAYER))[0].reached_at).toEqual(NOW);

    // Someone who already has it gets one more, and keeps their colors.
    await grantStarterMask(PLAYER, { mask_id: "2", color: "red" }, store);
    expect(await store.getUserMask(PLAYER, "2")).toMatchObject({
      owned_count: 2,
      unlocked_colors: ["blue", "red"],
      equipped_color: "red",
    });
  });

  it("meets Turaga through the starter pack", async () => {
    for (let i = 0; i < 20; i += 1) {
      const store = await playerWith([]);
      const { masks } = await openTutorialCommonsOnlyPack(true, PLAYER, { seed: `s${i}` }, store);
      const found = masks.filter((m) => m.color !== "standard").length;
      const entries = await store.getStoryEntries(PLAYER);
      expect(Object.keys(await companyOf(store))).toHaveLength(1 + entries.length);
      expect(entries.length).toBeGreaterThanOrEqual(found > 0 ? 1 : 0);
      entries.forEach((entry) => expect(entry.reached_at).toEqual(NOW));
    }
  });

  it("sets up one company when visits and a pack open arrive together", async () => {
    const base = await playerWith([oldHau(), owned("7", { unlocked_colors: ["orange"] })], 0);
    await setPacks(base, 0, new Date(NOW.getTime() - 48 * HOUR));
    const store = withLocks(base);
    await Promise.all([
      mePayload(true, PLAYER, store),
      store.atomically((tx) => open(tx, "seed")),
      mePayload(true, PLAYER, store),
    ]);
    const keys = (await base.getStoryEntries(PLAYER)).map((entry) => entry.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).toContain("joined:vakama");
    expect(await companyOf(base)).toMatchObject({ you: "1", vakama: "7" });
    expect(await storedPacks(base)).toBe(7);
  });
});

describe("where a player explores, in their data", () => {
  const ally = async (villages: number) => {
    const store = await playerWith([owned("7")]);
    const keys = ALLIES.slice(0, villages).map(({ key }) => key);
    await store.addStoryEntries(PLAYER, keys, new Date());
    return store;
  };
  const explorationOf = async (store: GameStore) => (await mePayload(true, PLAYER, store)).exploration;

  it("isn't there before all six alliances, whatever is saved", async () => {
    const store = await ally(5);
    expect(await explorationOf(store)).toBeNull();
    await store.saveExploring(PLAYER, PACK_ID, "ga");
    expect(await explorationOf(store)).toBeNull();
  });

  it("is the region they chose, or the whole island", async () => {
    const store = await ally(6);
    expect(await explorationOf(store)).toEqual({ region: null });
    await store.saveExploring(PLAYER, PACK_ID, "ga");
    expect(await explorationOf(store)).toEqual({ region: "ga" });
  });

  it("shows a region this version doesn't know as the whole island, and keeps it", async () => {
    const store = await ally(6);
    await store.saveExploring(PLAYER, PACK_ID, "a-newer-region");
    expect(await explorationOf(store)).toEqual({ region: null });
    expect(await store.getExploring(PLAYER, PACK_ID)).toBe("a-newer-region");
  });

  it("never comes with what a waiting look promised", async () => {
    const store = await ally(6);
    await store.saveExploring(PLAYER, PACK_ID, "ga");
    // A color that can't be in the payload for any other reason.
    await store.saveWaitingLook(PLAYER, PACK_ID, ["7", "3"], [null, "a-promised-color"]);
    expect(JSON.stringify(await mePayload(true, PLAYER, store))).not.toMatch(/promise|waiting_?(look|colors)/i);
    expect(JSON.stringify(await packStatus(true, PLAYER, PACK_ID, store))).not.toMatch(/promise/i);
  });
});
