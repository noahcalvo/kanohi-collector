import { describe, expect, it, vi } from "vitest";
import { NO_GIFT } from "../lib/constants";
import { mePayload, openGiftForUser } from "../lib/engine";
import type { GameStore } from "../lib/store/gameStore";
import type { UserMask } from "../lib/types";
import { PACK, PLAYER, owned, playerWith, storedPacks } from "./fakePlayer";

vi.mock("../lib/logger", () => ({
  log: { debug() {}, info() {}, warn() {}, error() {} },
}));

const seeds = (count: number) => Array.from({ length: count }, (_, i) => `s${i}`);
const me = (store: GameStore) => mePayload(true, PLAYER, store);
const open = async (store: GameStore, key: string, seed = "s0") =>
  openGiftForUser(await store.getOrCreateUser(true, PLAYER), key, { seed }, store);
const waiting = async (store: GameStore) => (await me(store)).gifts.waiting.map(({ key }) => key);

/** Huna at level 5, a hair away from level 6. */
const huna = (more: Partial<UserMask> = {}) => owned("7", { level: 5, essence: 2_450, ...more });

/** The first seed whose gift does what's asked. */
async function firstWhere(
  masks: () => UserMask[],
  key: string,
  test: (store: GameStore, opened: Awaited<ReturnType<typeof open>>) => boolean | Promise<boolean>,
) {
  for (const seed of seeds(300)) {
    const store = await playerWith(masks(), 0);
    const opened = await open(store, key, seed);
    if (await test(store, opened)) return { store, opened };
  }
  throw new Error("no seed does that");
}

describe("opening a gift", () => {
  it("needs no stored pack, and leaves the timer and the Rare that's due alone", async () => {
    let withoutRare = 0;
    for (const seed of seeds(50)) {
      const store = await playerWith([huna()], 0);
      const progress = { ...(await store.getUserPackProgress(PLAYER, PACK))!, pity_counter: 20 };
      await store.upsertUserPackProgress(progress);
      await me(store);
      const before = { ...(await store.getUserPackProgress(PLAYER, PACK))! };
      const { masks, pity_counter } = await open(store, "level:7:5", seed);
      expect(masks).toHaveLength(2);
      expect(pity_counter).toBe(20);
      expect(await store.getUserPackProgress(PLAYER, PACK)).toEqual(before);
      if (masks.every((m) => m.rarity === "COMMON")) withoutRare += 1;
    }
    expect(withoutRare).toBeGreaterThan(0);
  });

  it("ends a better pack on a Rare or a Mythic", async () => {
    let plainFirst = 0;
    for (const seed of seeds(200)) {
      const { masks } = await open(await playerWith([owned("1", { level: 2 })]), "level:1:2", seed);
      expect(masks).toHaveLength(2);
      expect(masks[1].rarity).not.toBe("COMMON");
      if (masks[0].rarity === "COMMON") plainFirst += 1;
    }
    expect(plainFirst).toBeGreaterThan(100);
  });

  it("can't be looked into, and leaves a pack that waits for a choice alone", async () => {
    for (const seed of seeds(50)) {
      // Kopaka's Akaku sees into half of all packs.
      const store = await playerWith([huna(), owned("5", { level: 5, unlocked_colors: ["white"] })]);
      await store.saveWaitingLook(PLAYER, PACK, ["7", "3"]);
      expect((await open(store, "level:7:5", seed)).masks).toHaveLength(2);
      expect(await store.getWaitingLook(PLAYER, PACK)).toEqual(["7", "3"]);
      expect(await storedPacks(store)).toBe(1);
    }
  });

  it("uses the company's powers", async () => {
    // Lewa in his own Miru: half as much protodermis again.
    const miru = () => owned("3", { level: 5, unlocked_colors: ["green"], equipped_color: "green" });
    const { opened } = await firstWhere(
      () => [miru(), huna({ essence: 0 })],
      "level:7:5",
      (_, { masks }) => masks.some((m) => !m.is_new),
    );
    expect(opened.masks.find((m) => !m.is_new)!.essence_awarded).toBe(150);
  });

  it("opens once, and only for a moment that was reached and has a gift", async () => {
    const store = await playerWith([huna(), owned("1", { unlocked_colors: ["red"] })]);
    await open(store, "level:7:5");
    const after = JSON.stringify(await store.getUserMasks(PLAYER));
    for (const key of ["level:7:5", "joined:tahu", "level:7:10", "hidden:old-mask", ""]) {
      await expect(open(store, key)).rejects.toMatchObject({
        statusCode: 400,
        extra: { code: NO_GIFT },
      });
    }
    expect(JSON.stringify(await store.getUserMasks(PLAYER))).toBe(after);
    expect(await storedPacks(store)).toBe(1);
  });

  it("can reach the next moment, with its own gift", async () => {
    const { store, opened } = await firstWhere(
      () => [huna()],
      "level:7:5",
      (_, { masks }) => masks.some((m) => m.mask_id === "7"),
    );
    expect(opened.masks.find((m) => m.mask_id === "7")!.final_level_after).toBe(6);
    expect(await waiting(store)).toContain("level:7:6");
    expect(await waiting(store)).not.toContain("level:7:5");
  });

  it("can bring someone new, wearing what the pack held", async () => {
    const { store } = await firstWhere(
      () => [huna()],
      "level:7:5",
      async (s) => (await me(s)).scenes.length > 0,
    );
    const { scenes, company, chronicle } = await me(store);
    expect(scenes[0].kind).toBe("arrival");
    expect(company.map((m) => m.character)).toContain(scenes[0].characters[0]);
    // They aren't in the Chronicle before the player has met them.
    expect(chronicle.map(({ key }) => key)).not.toContain(scenes[0].keys[0]);
  });
});

describe("what /me says about the story", () => {
  it("gives an existing player every gift they've earned, one after the other", async () => {
    const colors = ["red", "blue", "green", "brown", "white", "black"];
    const store = await playerWith([
      ...["1", "2", "3", "4", "5", "6"].map((id) => owned(id, { level: 5, unlocked_colors: colors })),
      huna(),
    ]);
    const first = await me(store);
    // Six masks with three levels and all colors, all six Rares, Huna and the first level.
    expect(first.gifts.waiting).toHaveLength(6 * 3 + 6 + 1 + 1 + 1);
    expect(first.gifts.opened).toBe(0);
    expect(first.gifts.waiting[0]).toEqual({ key: "all-rares", kind: "better" });
    await open(store, "all-rares");
    await open(store, "level:7:5");
    const { gifts, chronicle } = await me(store);
    expect(gifts.opened).toBe(2);
    expect(gifts.waiting.map(({ key }) => key)).not.toContain("all-rares");
    expect(chronicle).toContainEqual({ key: "all-rares", reached_at: null });
    expect(JSON.stringify(await me(store))).not.toMatch(/golden:|"light"/);
  });

  it("doesn't count a region's pack as one the crab gave, as a Toa does", async () => {
    const store = await playerWith([
      owned("1", { unlocked_colors: ["red"] }),
      owned("7", { unlocked_colors: ["orange"] }),
    ]);
    expect(await waiting(store)).toContain("ally:tahu");
    await open(store, "ally:tahu");
    const { gifts } = await me(store);
    expect(gifts.waiting.map(({ key }) => key)).not.toContain("ally:tahu");
    expect(gifts.opened).toBe(0);
  });

  it("starts empty", async () => {
    const { chronicle, gifts } = await me(await playerWith([]));
    expect(chronicle).toEqual([]);
    expect(gifts).toEqual({ waiting: [], opened: 0 });
  });
});
