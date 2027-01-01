import { describe, expect, it } from "vitest";
import { NO_GIFT } from "../lib/constants";
import { mePayload, openGiftForUser } from "../lib/engine";
import { canExplore } from "../lib/exploration/regions";
import type { GameStore } from "../lib/store/gameStore";
import { giftFor } from "../lib/story/chronicleText";
import { isReadable, writtenEntries } from "../lib/story/chronicle";
import { giftOf } from "../lib/story/entries";
import { ALLIES, crabPacksOpened } from "../lib/story/milestones";
import { finishScenes } from "../lib/story/seen";
import { syncStory } from "../lib/story/sync";
import { PACK, PLAYER, owned, playerWith, withLocks } from "./fakePlayer";

const me = (store: GameStore) => mePayload(true, PLAYER, store);
const open = async (store: GameStore, key: string, seed = "s0") =>
  openGiftForUser(await store.getOrCreateUser(true, PLAYER), key, { seed }, store);
const noGift = { extra: { code: NO_GIFT } };

const regions = [
  ["Ta", "red", "orange", "tahu", "vakama"],
  ["Ga", "blue", "perriwinkle", "gali", "nokama"],
  ["Le", "green", "lime", "lewa", "matau"],
  ["Po", "brown", "tan", "pohatu", "onewa"],
  ["Ko", "white", "light gray", "kopaka", "nuju"],
  ["Onu", "black", "dark gray", "onua", "whenua"],
];

describe("regional allies", () => {
  it.each(regions)("celebrates %s-Wahi after both introductions, just once", async (prefix, rare, common, toa, turaga) => {
    const key = "ally:" + toa;
    const store = await playerWith([]);
    await me(store);
    await store.upsertUserMask(owned("7", { unlocked_colors: [common] }));
    await expect(open(store, key)).rejects.toMatchObject(noGift);
    await store.upsertUserMask(owned("1", { unlocked_colors: [rare] }));
    const earned = await me(store);
    expect(earned.scenes.at(-1)?.keys).toEqual([key]);
    expect(earned.scenes.slice(0, 2).map((s) => s.keys[0]).sort()).toEqual(["joined:" + turaga, "joined:" + toa].sort());
    expect(earned.gifts.waiting).toContainEqual({ key, kind: "region" });
    expect(giftFor(key)).toContain(prefix + "-Matoran");
    expect(earned.chronicle.map((e) => e.key)).not.toContain(key);
    await finishScenes(PLAYER, earned.scenes.flatMap((s) => s.keys), store);
    const after = await me(store);
    expect(after.scenes).toEqual([]);
    expect(after.chronicle.map((e) => e.key)).toContain(key);
    const progress = await store.getUserPackProgress(PLAYER, PACK);
    const { masks } = await open(store, key);
    expect(masks.map((m) => [m.rarity, m.color])).toEqual([["COMMON", common], ["RARE", rare]]);
    for (const m of masks) {
      expect((await store.getUserMask(PLAYER, m.mask_id))?.unlocked_colors).toContain(m.color);
    }
    expect(await store.getUserPackProgress(PLAYER, PACK)).toEqual(progress);
    await expect(open(store, key)).rejects.toMatchObject(noGift);
    expect((await me(store)).gifts.waiting.map((g) => g.key)).not.toContain(key);
  });

  it("honors light gray Matatu and gives an existing player both regional gifts", async () => {
    const store = await playerWith([
      owned("2", { unlocked_colors: ["white", "red"] }),
      owned("12", { unlocked_colors: ["light gray", "orange"] }),
    ]);
    const { scenes, gifts } = await me(store);
    expect(scenes.map((s) => s.kind)).toEqual(["gathering", "ally", "ally"]);
    expect(gifts.waiting.map((g) => g.key)).toEqual(["ally:tahu", "ally:kopaka"]);
    await expect(open(store, "ally:gali")).rejects.toMatchObject(noGift);
  });

  it("lets a player who found all twelve residents before their story was saved explore", async () => {
    const store = await playerWith(regions.flatMap(([, rare, common], i) => [
      owned(String(i + 1), { unlocked_colors: [rare] }),
      owned(String(i + 7), { unlocked_colors: [common] }),
    ]));
    expect(await store.getStoryEntries(PLAYER)).toEqual([]);
    const { entries } = await syncStory(PLAYER, store);
    const allies = entries.filter(({ key }) => key.startsWith("ally:"));
    expect(allies.map(({ key }) => key).sort()).toEqual(ALLIES.map(({ key }) => key).sort());
    // Undated and unseen, and that's enough.
    expect(allies.every(({ reached_at, seen_at }) => reached_at === null && seen_at === null)).toBe(true);
    expect(canExplore(entries)).toBe(true);
  });

  it("always brings a Rare its Toa doesn't have yet, even one you own in other colors", async () => {
    for (const missing of ["1", "2", "3", "4", "5", "6"]) {
      for (let seed = 0; seed < 20; seed += 1) {
        const store = await playerWith([
          ...["1", "2", "3", "4", "5", "6"].map((id) =>
            owned(id, { unlocked_colors: id === missing ? ["blue"] : ["blue", "red"] }),
          ),
          owned("7", { unlocked_colors: ["orange"] }),
        ]);
        const { masks } = await open(store, "ally:tahu", `s${seed}`);
        expect(masks[1]).toMatchObject({ mask_id: missing, color: "red", was_color_new: true });
      }
    }
  });

  it("keeps both colors even when every mask already has them", async () => {
    const store = await playerWith(Array.from({ length: 12 }, (_, i) =>
      owned(String(i + 1), { unlocked_colors: [i < 6 ? "red" : "orange"] }),
    ));
    const { masks } = await open(store, "ally:tahu");
    expect(masks.map((m) => m.color)).toEqual(["orange", "red"]);
    expect(masks.every((m) => !m.was_color_new && m.essence_awarded > 0)).toBe(true);
  });
});

describe("one-time gifts", () => {
  it("brings one of the crab's own packs for a first friend, and isn't in the Chronicle", () => {
    const at = new Date("2027-01-01T00:00:00Z");
    const moment = { key: "first-friend", reached_at: at, seen_at: null, gift_opened_at: at };
    expect(giftOf("first-friend")).toBe("pack");
    expect(giftFor("first-friend")).toBe("For finding a friend");
    expect(crabPacksOpened([moment])).toBe(1);
    expect(isReadable("first-friend")).toBe(false);
    expect(writtenEntries([moment])).toEqual([]);
  });


  it.each([["1", 300], ["7", 500], ["13", 400]] as const)("counts a first level on mask %s separately from mastery", async (id, cost) => {
    const store = await playerWith([owned(id, { essence: cost - 1 })]);
    await expect(open(store, "first-level")).rejects.toMatchObject(noGift);
    await store.upsertUserMask(owned(id, { level: 2 }));
    const { gifts } = await me(store);
    expect(gifts.waiting).toContainEqual({ key: "first-level", kind: "pack" });
    if (id === "1") expect(gifts.waiting).toContainEqual({ key: "level:1:2", kind: "better" });
    await open(store, "first-level");
    await store.upsertUserMask(owned("8", { level: 2 }));
    await expect(open(store, "first-level")).rejects.toMatchObject(noGift);
  });

  it("uses saved progress once on return, including gifts, without another pull", async () => {
    const store = withLocks(await playerWith([]));
    await me(store);
    const rare = owned("3", { essence: 425, unlocked_colors: ["green"] });
    await store.upsertUserMask(rare);
    await store.upsertUserMask(owned("13", { essence: 400 }));
    await store.upsertUserMask(owned("7", { essence: 499 }));
    const visits = await Promise.all([me(store), me(store)]);
    expect(await store.getUserMask(PLAYER, "3")).toEqual({ ...rare, level: 2, essence: 125 });
    expect(await store.getUserMask(PLAYER, "13")).toMatchObject({ level: 2, essence: 0 });
    expect(await store.getUserMask(PLAYER, "7")).toMatchObject({ level: 1, essence: 499 });
    for (const result of visits) {
      expect(result.total_buffs.protodermis).toBe(0.5);
      expect(result.gifts.waiting.map((g) => g.key).sort()).toEqual(["first-level", "level:3:2"]);
    }
    await open(store, "level:3:2");
    await expect(open(store, "level:3:2")).rejects.toMatchObject(noGift);
  });

  it("rewards linking an account once, never a guest or another login", async () => {
    const store = await playerWith([]);
    await expect(open(store, "account")).rejects.toMatchObject(noGift);
    const user = await store.getOrCreateUser(true, PLAYER);
    user.clerk_id = "clerk-player";
    const linked = { ...store, getOrCreateUser: async () => user };
    const signedIn = () => mePayload(false, "clerk-player", linked);
    expect((await signedIn()).gifts.waiting).toEqual([{ key: "account", kind: "pack" }]);
    await openGiftForUser(user, "account", {}, store);
    // Not that nothing waits: the pack may have brought someone with a gift of their own.
    expect((await signedIn()).gifts.waiting.map((g) => g.key)).not.toContain("account");
    await expect(openGiftForUser(user, "account", {}, store)).rejects.toMatchObject(noGift);
  });
});
