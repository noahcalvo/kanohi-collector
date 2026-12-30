import { describe, expect, it, vi } from "vitest";
import { NO_GIFT } from "../lib/constants";
import { mePayload, openGiftForUser } from "../lib/engine";
import { friendPackId, friendPackKey } from "../lib/friends/packs";
import type { GameStore } from "../lib/store/gameStore";
import { PACK, PLAYER, owned, playerWith } from "./fakePlayer";

vi.mock("../lib/logger", () => ({
  log: { debug() {}, info() {}, warn() {}, error() {} },
}));

const LENAS = { id: "pack-1", from: "Lena" };
const SAMS = { id: "pack-2", from: "Sam" };
const me = (store: GameStore) => mePayload(true, PLAYER, store);
const open = async (store: GameStore, id: string, userId = PLAYER) =>
  openGiftForUser(await store.getOrCreateUser(true, userId), friendPackKey(id), { seed: "s0" }, store);
/** Huna has reached level 5, so the crab has packs of its own too. */
const player = () => playerWith([owned("7", { level: 5 })], 0, [LENAS, SAMS]);

describe("the key of a friend's pack", () => {
  it("holds the pack's id, and no other gift's key does", () => {
    expect(friendPackKey("abc")).toBe("friend:abc");
    expect(friendPackId("friend:abc")).toBe("abc");
    for (const key of ["", "friend:", "first-friend", "level:7:5", "ally:tahu"]) {
      expect(friendPackId(key)).toBeNull();
    }
  });
});

describe("a friend's pack", () => {
  it("waits apart from the crab's own, oldest first, with who sent it", async () => {
    const { friend_packs, gifts } = await me(await player());
    expect(friend_packs).toEqual({
      waiting: [
        { key: "friend:pack-1", kind: "pack", from: "Lena" },
        { key: "friend:pack-2", kind: "pack", from: "Sam" },
      ],
      opened: 0,
    });
    expect(gifts.waiting.length).toBeGreaterThan(0);
    expect(gifts.waiting.filter(({ key }) => friendPackId(key) !== null)).toEqual([]);
  });

  it("gives two masks, and leaves the timer and the Rare that's due alone", async () => {
    const store = await player();
    const progress = { ...(await store.getUserPackProgress(PLAYER, PACK))!, pity_counter: 20 };
    await store.upsertUserPackProgress(progress);
    await me(store);
    const before = { ...(await store.getUserPackProgress(PLAYER, PACK))! };
    const { masks, pity_counter } = await open(store, "pack-1");
    expect(masks).toHaveLength(2);
    expect(pity_counter).toBe(20);
    expect(await store.getUserPackProgress(PLAYER, PACK)).toEqual(before);
  });

  it("isn't counted as one of the crab's", async () => {
    const store = await player();
    await open(store, "pack-1");
    const { friend_packs, gifts } = await me(store);
    expect(gifts.opened).toBe(0);
    expect(friend_packs.opened).toBe(1);
    expect(friend_packs.waiting.map(({ from }) => from)).toEqual(["Sam"]);
  });

  it("opens once, and only for whoever it was sent to", async () => {
    const store = await player();
    const nothing = { extra: { code: NO_GIFT } };
    await expect(open(store, "pack-1", "a-stranger")).rejects.toMatchObject(nothing);
    await open(store, "pack-1");
    const after = JSON.stringify(await store.getUserMasks(PLAYER));
    await expect(open(store, "pack-1")).rejects.toMatchObject(nothing);
    await expect(open(store, "no-such-pack")).rejects.toMatchObject(nothing);
    expect(JSON.stringify(await store.getUserMasks(PLAYER))).toBe(after);
  });
});
