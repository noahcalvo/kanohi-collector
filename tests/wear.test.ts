import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { companyPowers } from "../lib/buffs";
import { wearMask } from "../lib/company/wear";
import { mePayload } from "../lib/engine";
import type { GameStore } from "../lib/store/gameStore";
import type { CharacterId, UserMask } from "../lib/types";
import { PLAYER, owned, playerWith, setPacks, storedPacks, withLocks } from "./fakePlayer";

const NOW = new Date("2026-12-28T12:00:00.000Z");
const HOUR = 3_600_000;
const HAU = "1";
const MIRU = "3";
const VAHI = "13";
const colors = (...unlocked_colors: string[]): Partial<UserMask> => ({ unlocked_colors });

type Change = Parameters<typeof wearMask>[2];
const wear = (store: GameStore, change: Change) => wearMask(true, PLAYER, change, store);
const worn = async (store: GameStore, id: CharacterId) => {
  const mask = (await store.getCompany(PLAYER)).find((m) => m.character === id)?.worn;
  return mask && `${mask.mask_id} ${mask.color}`;
};
const powers = async (store: GameStore) =>
  companyPowers(await store.getCompany(PLAYER), await store.getUserMasks(PLAYER));

/** A player who has visited, so the company is set up. */
async function visited(masks: UserMask[], packs = 1) {
  const store = await playerWith(masks, packs);
  await mePayload(true, PLAYER, store);
  return store;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

describe("who may wear what", () => {
  it("needs someone who has joined and a mask that's owned", async () => {
    const store = await visited([owned(HAU, colors("red"))]);
    await expect(wear(store, { character: "gali", maskId: HAU })).rejects.toMatchObject({
      statusCode: 400,
    });
    await expect(wear(store, { character: "you", maskId: MIRU })).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it("keeps a Toa in masks of their color", async () => {
    const store = await visited([owned(HAU, colors("red")), owned(MIRU, colors("blue"))]);
    await expect(wear(store, { character: "tahu", maskId: MIRU })).rejects.toThrow(
      "Tahu can't wear that mask.",
    );
    expect(await worn(store, "tahu")).toBe("1 red");
  });

  it("lets only you take a mask off", async () => {
    const store = await visited([owned(HAU, colors("red", "standard"))]);
    await wear(store, { character: "you", maskId: HAU });
    expect(await worn(store, "you")).toBe("1 standard");
    await wear(store, { character: "you", maskId: null });
    expect(await worn(store, "you")).toBeNull();
    await expect(wear(store, { character: "tahu", maskId: null })).rejects.toMatchObject({
      statusCode: 400,
    });
    expect(await worn(store, "tahu")).toBe("1 red");
  });

  it("uses the color only for you, and only unlocked ones", async () => {
    const store = await visited([owned(HAU, colors("red")), owned(MIRU, colors("red", "blue"))]);
    await wear(store, { character: "tahu", maskId: MIRU, color: "blue" });
    expect(await worn(store, "tahu")).toBe("3 red");
    await wear(store, { character: "you", maskId: HAU, color: "red" });
    expect(await worn(store, "you")).toBe("1 red");
    await expect(
      wear(store, { character: "you", maskId: HAU, color: "blue" }),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(await worn(store, "you")).toBe("1 red");
  });

  it("refuses a color someone else is wearing", async () => {
    const store = await visited([owned(HAU, colors("red"))]);
    await store.markStorySeen(PLAYER, ["joined:tahu"], NOW);
    await expect(
      wear(store, { character: "you", maskId: HAU, color: "red" }),
    ).rejects.toMatchObject({ statusCode: 409, message: "Tahu is wearing the red one." });
    expect(await worn(store, "you")).toBeNull();
  });

  it("doesn't name a friend whose arrival hasn't been shown", async () => {
    const store = await visited([owned(HAU, colors("red"))]);
    await expect(
      wear(store, { character: "you", maskId: HAU, color: "red" }),
    ).rejects.toMatchObject({ statusCode: 409, message: "Someone is already wearing the red one." });
  });

  it("has Vahi in gold, on you alone", async () => {
    const store = await visited([owned(HAU, colors("red")), owned(VAHI)]);
    await wear(store, { character: "you", maskId: VAHI });
    expect(await worn(store, "you")).toBe("13 gold");
    await expect(wear(store, { character: "tahu", maskId: VAHI })).rejects.toMatchObject({
      statusCode: 400,
    });
  });

  it("puts your old mask back on when a Toa takes the only copy", async () => {
    const store = await visited([owned(HAU, colors("red")), owned(MIRU, colors("red"))]);
    await wear(store, { character: "you", maskId: MIRU, color: "red" });
    await wear(store, { character: "tahu", maskId: MIRU });
    expect(await worn(store, "tahu")).toBe("3 red");
    expect(await worn(store, "you")).toBeNull();
    expect((await powers(store)).protodermis).toBeCloseTo(0.125, 12);
  });

  it("turns yours gray when a Toa takes the one you're wearing and you have gray", async () => {
    const store = await visited([owned(HAU, colors("red")), owned(MIRU, colors("red", "standard"))]);
    await wear(store, { character: "you", maskId: MIRU, color: "red" });
    await wear(store, { character: "tahu", maskId: MIRU });
    expect(await worn(store, "tahu")).toBe("3 red");
    expect(await worn(store, "you")).toBe("3 standard");
    // Half from each of you, whatever the color.
    expect((await powers(store)).protodermis).toBeCloseTo(0.25, 12);
  });

  it("answers with the whole company", async () => {
    const store = await visited([owned(HAU, colors("red", "standard"))]);
    expect(await wear(store, { character: "you", maskId: HAU })).toEqual([
      { character: "you", worn: { mask_id: HAU, color: "standard" } },
      { character: "tahu", worn: { mask_id: HAU, color: "red" } },
    ]);
  });
});

describe("a companion's mask", () => {
  const PAKARI = "6";
  const taken = { character: "you", maskId: PAKARI, color: "purple" } as const;
  /** Onepu has joined, and their arrival has been shown if `met`. */
  async function withOnepu(met: boolean) {
    const store = await visited([owned(PAKARI, colors("standard")), owned("7")]);
    await store.upsertUserMask(owned(PAKARI, colors("standard", "purple")));
    await mePayload(true, PLAYER, store);
    if (met) await store.markStorySeen(PLAYER, ["joined:onepu"], NOW);
    return store;
  }

  it("can't be borrowed or changed", async () => {
    const store = await withOnepu(true);
    await expect(wear(store, taken)).rejects.toMatchObject({
      statusCode: 409,
      message: "Onepu is wearing the purple one.",
    });
    await expect(wear(store, { character: "onepu", maskId: "7" })).rejects.toMatchObject({
      statusCode: 400,
    });
    await expect(wear(store, { character: "onepu", maskId: null })).rejects.toMatchObject({
      statusCode: 400,
    });
    expect(await worn(store, "onepu")).toBe("6 purple");
  });

  it("doesn't name a companion whose arrival hasn't been shown", async () => {
    const store = await withOnepu(false);
    await expect(wear(store, taken)).rejects.toMatchObject({
      statusCode: 409,
      message: "Someone is already wearing the purple one.",
    });
    expect(await worn(store, "you")).toBeNull();
  });
});

describe("having worn a Pakari", () => {
  const PAKARI = "6";
  const markers = async (store: GameStore) =>
    (await store.getStoryEntries(PLAYER)).filter(({ key }) => key === "wore:pakari").length;
  /** Tahu and Onua have joined, and there's a Pakari in gray and in black. */
  const withPakari = () =>
    visited([
      owned(HAU, colors("red")),
      owned("4", colors("black")),
      owned(PAKARI, colors("standard")),
    ]);
  /** How someone looks who put it on before that was saved. */
  async function alreadyIn(color: string) {
    const store = await withPakari();
    await store.upsertUserMask(owned(PAKARI, colors("standard", "black")));
    await store.saveCompanyMember(PLAYER, { character: "you", worn: { mask_id: PAKARI, color } });
    return store;
  }

  it("is saved once, and never told to the page", async () => {
    const store = await withPakari();
    expect(await markers(store)).toBe(0);
    await wear(store, { character: "you", maskId: PAKARI });
    expect(await markers(store)).toBe(1);
    await wear(store, { character: "you", maskId: null });
    await wear(store, { character: "you", maskId: PAKARI });
    expect(await markers(store)).toBe(1);
    expect(JSON.stringify(await mePayload(true, PLAYER, store))).not.toContain("wore:");
  });

  it.each([
    ["is taken off", { character: "you", maskId: null }],
    ["is changed for another", { character: "you", maskId: HAU, color: "standard" }],
    ["goes to Onua", { character: "onua", maskId: PAKARI }],
  ] as [string, Change][])("is saved when one that was already on %s", async (_, change) => {
    const store = await alreadyIn("black");
    await store.upsertUserMask(owned(HAU, colors("red", "standard")));
    await wear(store, change);
    expect(await markers(store)).toBe(1);
  });

  it("isn't saved for giving Onua one you never wore", async () => {
    const store = await withPakari();
    await store.upsertUserMask(owned(PAKARI, colors("standard", "black")));
    await wear(store, { character: "onua", maskId: PAKARI });
    expect(await worn(store, "onua")).toBe("6 black");
    expect(await markers(store)).toBe(0);
  });

  it("isn't saved when the change is refused", async () => {
    const store = await withPakari();
    await store.upsertUserMask(owned(PAKARI, colors("standard", "black")));
    await wear(store, { character: "onua", maskId: PAKARI });
    for (const color of ["black", "red"]) {
      await expect(wear(store, { character: "you", maskId: PAKARI, color })).rejects.toThrow();
    }
    expect(await markers(store)).toBe(0);
  });

  it("isn't saved until losing packs is confirmed", async () => {
    // A level 10 Matatu makes room for more, even at half of its power.
    const store = await visited(
      [owned("12", { ...colors("standard"), level: 10 }), owned(PAKARI, colors("standard"))],
      0,
    );
    await wear(store, { character: "you", maskId: "12" });
    const full = 3 + Math.floor((await powers(store)).pack_stacking);
    expect(full).toBeGreaterThan(3);
    await setPacks(store, full, NOW);
    const change: Change = { character: "you", maskId: PAKARI };
    await expect(wear(store, change)).rejects.toMatchObject({
      extra: { code: "PACK_STORAGE_TRIM_CONFIRM" },
    });
    expect(await markers(store)).toBe(0);
    await wear(store, { ...change, confirmPackLoss: true });
    expect(await markers(store)).toBe(1);
  });
});

describe("stored packs in a change of masks", () => {
  // Tahu's own level 1 Hau makes room for a fourth pack.
  const roomForFour = (packs: number) =>
    visited([owned(HAU, colors("red")), owned(MIRU, colors("red"))], packs);
  const lowering: Change = { character: "tahu", maskId: MIRU };

  it("costs nothing while the limit stays, even with more stored", async () => {
    const store = await roomForFour(8);
    await wear(store, { character: "you", maskId: MIRU });
    expect(await storedPacks(store)).toBe(8);
  });

  it("asks before a pack is lost, and changes nothing until then", async () => {
    const store = await roomForFour(4);
    await expect(wear(store, lowering)).rejects.toMatchObject({
      statusCode: 409,
      extra: {
        code: "PACK_STORAGE_TRIM_CONFIRM",
        stored_packs: 4,
        next_pack_cap: 3,
        excess_packs: 1,
      },
    });
    expect(await worn(store, "tahu")).toBe("1 red");
    expect(await storedPacks(store)).toBe(4);

    await wear(store, { ...lowering, confirmPackLoss: true });
    expect(await worn(store, "tahu")).toBe("3 red");
    expect(await storedPacks(store)).toBe(3);
  });

  it("costs only the room that goes away", async () => {
    const store = await roomForFour(8);
    await expect(wear(store, lowering)).rejects.toMatchObject({
      extra: { stored_packs: 8, next_pack_cap: 3, excess_packs: 1 },
    });
    await wear(store, { ...lowering, confirmPackLoss: true });
    expect(await storedPacks(store)).toBe(7);
  });

  it("asks too when giving your only copy away puts your old mask back on", async () => {
    // With Vahi you give a Matatu's full power, and Vakama half of it.
    const matatu = { ...colors("orange"), level: 10 };
    const store = await visited(
      [owned("7", colors("orange")), owned(VAHI, colors("gold")), owned("12", matatu)],
      0,
    );
    await wear(store, { character: "vakama", maskId: "7" });
    await wear(store, { character: "you", maskId: "12", color: "orange" });
    const full = 3 + Math.floor((await powers(store)).pack_stacking);
    await setPacks(store, full, NOW);
    const handoff: Change = { character: "vakama", maskId: "12" };
    await expect(wear(store, handoff)).rejects.toMatchObject({
      extra: { code: "PACK_STORAGE_TRIM_CONFIRM" },
    });
    expect(await worn(store, "you")).toBe("12 orange");
    expect(await storedPacks(store)).toBe(full);
  });

  it("doesn't ask when every pack still fits", async () => {
    const store = await roomForFour(3);
    await wear(store, lowering);
    expect(await storedPacks(store)).toBe(3);
  });

  it("counts packs earned since the last save", async () => {
    const store = await roomForFour(3);
    await setPacks(store, 3, new Date(NOW.getTime() - 6 * HOUR));
    await expect(wear(store, lowering)).rejects.toMatchObject({ extra: { stored_packs: 4 } });
  });

  it("counts time so far at the old speed", async () => {
    // Tahu's level 5 Kakama gives a quarter more speed: five hours are 5.2 units, not 4.
    const store = await visited([owned("4", { ...colors("red"), level: 5 }), owned(MIRU, colors("red"))], 0);
    await setPacks(store, 0, new Date(NOW.getTime() - 5 * HOUR));
    await wear(store, lowering);
    expect(await storedPacks(store)).toBe(1);
  });
});

describe("two changes at once", () => {
  it("leave each mask and color on one character", async () => {
    const store = withLocks(await visited([owned(HAU, colors("red")), owned(MIRU, colors("red", "standard"))]));
    const answers = await Promise.allSettled([
      wear(store, { character: "you", maskId: MIRU, color: "red" }),
      wear(store, { character: "tahu", maskId: MIRU }),
    ]);
    expect(answers.map((answer) => answer.status)).toEqual(["fulfilled", "fulfilled"]);
    expect(await worn(store, "tahu")).toBe("3 red");
    expect(await worn(store, "you")).toBe("3 standard");
  });
});
