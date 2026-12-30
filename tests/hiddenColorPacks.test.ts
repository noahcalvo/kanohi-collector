import { describe, expect, it, vi } from "vitest";
import { wearMask } from "../lib/company/wear";
import {
  mePayload,
  openGiftForUser,
  openPackForUser,
  openTimePackForUser,
  openTutorialCommonsOnlyPack,
} from "../lib/engine";
import { isLook } from "../lib/packs/look";
import type { GameStore } from "../lib/store/gameStore";
import type { OpenResult, User } from "../lib/types";
import { PACK, PLAYER, owned, playerWith } from "./fakePlayer";

// Every chance is certain here, so a pack that shouldn't have a hidden color can't just miss.
vi.mock("../lib/constants", async (original) => ({
  ...(await original<typeof import("../lib/constants")>()),
  HIDDEN_COLOR_CHANCE: { onepu: 1, jaller: 1, maku: 1 },
}));
vi.mock("../lib/logger", () => ({
  log: { debug() {}, info() {}, warn() {}, error() {} },
}));

const seeds = Array.from({ length: 60 }, (_, i) => `s${i}`);

type Open = (store: GameStore, user: User, seed: string) => Promise<OpenResult>;
const ordinary: Open = async (store, user, seed) => {
  const answer = await openPackForUser(user, PACK, { seed }, store);
  if (isLook(answer)) throw new Error("Got a look without asking for one");
  return answer;
};
const gift = (key: string): Open => (store, user, seed) => openGiftForUser(user, key, { seed }, store);
const calledForward: Open = async (store, user, seed) => {
  await wearMask(true, PLAYER, { character: "you", maskId: "13", confirmPackLoss: true }, store);
  return openTimePackForUser(user, { seed }, store);
};
const starter: Open = (store, _, seed) => openTutorialCommonsOnlyPack(true, PLAYER, { seed }, store);

/** A gray Huna and Hau, the memory of the footprints, and Ga-Wahi's title. */
async function player({ seen = true, ally = true, hau = owned("1"), huna = owned("7"), more = [owned("13")] } = {}) {
  const store = await playerWith([hau, huna, ...more]);
  await store.addStoryEntries(PLAYER, ["memory:footprints"], new Date());
  if (seen) await store.markStorySeen(PLAYER, ["memory:footprints"], new Date());
  if (ally) {
    await store.addStoryEntries(PLAYER, ["ally:gali"], new Date());
    await store.markStorySeen(PLAYER, ["ally:gali"], new Date());
  }
  return store;
}

/** The colors each seed's Hunas came in, for the packs that had one. */
async function hunas(open: Open, make: () => Promise<GameStore>) {
  const found: { colors: string[]; store: GameStore }[] = [];
  for (const seed of seeds) {
    const store = await make();
    const { masks } = await open(store, await store.getOrCreateUser(true, PLAYER), seed);
    const colors = masks.filter((m) => m.mask_id === "7").map((m) => m.color);
    if (colors.length > 0) found.push({ colors, store });
  }
  return found;
}

const vahi = () => owned("13", { unlocked_colors: ["gold"], equipped_color: "gold" });
const PACKS: [string, Open, Parameters<typeof player>[0]][] = [
  ["an ordinary pack", ordinary, {}],
  ["a pack called forward", calledForward, { more: [vahi()] }],
  ["the crab's better pack", gift("level:1:2"), { hau: owned("1", { level: 2 }) }],
  ["the crab's plain pack", gift("level:7:5"), { huna: owned("7", { level: 5 }) }],
];

describe("a hidden color in a pack", () => {
  it.each(PACKS)("can be in %s, and brings its companion", async (_, open, who) => {
    const found = await hunas(open, () => player(who));
    expect(found.length).toBeGreaterThan(0);
    for (const { colors, store } of found) {
      expect(colors).toContain("blue");
      expect((await store.getCompany(PLAYER)).map((m) => m.character)).toContain("maku");
      expect((await mePayload(true, PLAYER, store)).scenes).toContainEqual(
        { kind: "arrival", keys: ["joined:maku"], characters: ["maku"] },
      );
    }
  });

  it.each(PACKS)("isn't in %s before the memory is seen", async (_, open, who) => {
    const found = await hunas(open, () => player({ ...who, seen: false }));
    expect(found.length).toBeGreaterThan(0);
    expect(found.filter(({ colors }) => colors.includes("blue"))).toEqual([]);
  });

  it.each(PACKS)("isn't in %s before you're an ally of the village", async (_, open, who) => {
    const found = await hunas(open, () => player({ ...who, ally: false }));
    expect(found.length).toBeGreaterThan(0);
    expect(found.filter(({ colors }) => colors.includes("blue"))).toEqual([]);
  });

  it("leaves the count toward a certain Rare as any pack of Commons does", async () => {
    let commons = 0;
    for (const seed of seeds) {
      const store = await player();
      const progress = (await store.getUserPackProgress(PLAYER, PACK))!;
      await store.upsertUserPackProgress({ ...progress, pity_counter: 7 });
      const user = await store.getOrCreateUser(true, PLAYER);
      const { masks, pity_counter } = await ordinary(store, user, seed);
      if (!masks.some((m) => m.color === "blue" && m.mask_id === "7")) continue;
      if (masks.some((m) => m.rarity !== "COMMON")) continue;
      commons += 1;
      expect(pity_counter).toBe(8);
      expect((await store.getUserPackProgress(PLAYER, PACK))?.pity_counter).toBe(8);
    }
    expect(commons).toBeGreaterThan(0);
  });

  it.each([
    [
      "a region's pack",
      gift("ally:tahu"),
      {
        hau: owned("1", { unlocked_colors: ["standard", "red"] }),
        huna: owned("7", { unlocked_colors: ["standard", "orange"] }),
      },
    ],
    ["the starter pack", starter, {}],
  ] as const)("is never in %s", async (_, open, who) => {
    const found = await hunas(open, () => player(who));
    expect(found.length).toBeGreaterThan(0);
    expect(found.filter(({ colors }) => colors.includes("blue"))).toEqual([]);
  });

  it("isn't told of by a look, and comes only when that pack is opened", async () => {
    const store = await player();
    await store.saveWaitingLook(PLAYER, PACK, ["7", "1"]);
    const user = await store.getOrCreateUser(true, PLAYER);
    const me = await mePayload(true, PLAYER, store);
    const answer = await openPackForUser(user, PACK, { canLook: true }, store);
    if (!isLook(answer)) throw new Error("no look came");

    expect(JSON.stringify([me, answer]).toLowerCase()).not.toMatch(/maku|hidden/);
    expect(Object.keys(answer.look)).toEqual(["by", "masks"]);
    for (const mask of answer.look.masks) {
      expect(Object.keys(mask)).toEqual(["mask_id", "name", "rarity", "level", "colors_to_find"]);
    }
    expect((await store.getUserMask(PLAYER, "7"))?.unlocked_colors).toEqual(["standard"]);

    const choice = { action: "keep" as const, mask_ids: ["7", "1"] };
    const opened = await openPackForUser(user, PACK, { canLook: true, choice }, store);
    if (isLook(opened)) throw new Error("got another look");
    expect(opened.masks[0]).toMatchObject({ mask_id: "7", color: "blue" });
  });
});
