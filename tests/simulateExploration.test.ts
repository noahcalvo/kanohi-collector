import { describe, expect, it, vi } from "vitest";
import { noBuffs } from "../lib/buffs";
import { seededRandom } from "../lib/draw";
import { openPackForUser } from "../lib/engine";
import { NO_FAVORITES } from "../lib/favorites";
import { compareMaskIds } from "../lib/maskOrder";
import { masks as maskDefs } from "../lib/staticData";
import { ALLIES } from "../lib/story/milestones";
import type { BuffTotals, UserMask } from "../lib/types";
import { rememberComparisons } from "../scripts/exploration/fastCompare";
import { packsToLastFind } from "../scripts/exploration/lastFind";
import { DEFAULTS, newPlayer, openStoredPack, playUntil } from "../scripts/exploration/player";
import {
  isFinished,
  localChance,
  maskStore,
  openExploring,
  pickExploring,
  promotionChance,
  type Slot,
} from "../scripts/exploration/rules";
import { PACK, PLAYER, owned, playerWith } from "./fakePlayer";

vi.mock("../lib/logger", () => ({
  log: { debug() {}, info() {}, warn() {}, error() {} },
}));

const ga = ALLIES.find((pair) => pair.region === "Ga-Wahi")!;
const COMMONS = ["7", "8", "9", "10", "11", "12"];
const RARES = ["1", "2", "3", "4", "5", "6"];
const [HUNA, RAU, KAUKAU, MIRU] = ["7", "8", "2", "3"];

/** Every type, in Gray and in Ga-Wahi's colors apart from the `missing` ones. */
const collection = (missing: string[] = [], more: Record<string, Partial<UserMask>> = {}) =>
  [...COMMONS, ...RARES].map((id) => {
    const local = COMMONS.includes(id) ? "perriwinkle" : "blue";
    return owned(id, {
      unlocked_colors: missing.includes(id) ? ["standard"] : ["standard", local],
      ...more[id],
    });
  });
const powers = (more: Partial<BuffTotals> = {}): BuffTotals => ({ ...noBuffs(), ...more });
const rolls = (count: number) => Array.from({ length: count }, (_, i) => seededRandom(`roll-${i}`));
const share = <T>(items: T[], test: (item: T) => boolean) => items.filter(test).length / items.length;

function drawRares(masks: UserMask[], given = powers(), search = { favorites: NO_FAVORITES, lift: 0 }) {
  return rolls(4000).map((rand) => pickExploring(["rare"], given, masks, rand, ga, search, "none")[0]);
}

describe("a search in a region", () => {
  it("finds the last missing Rare in half of the draws, a sixth of them directly", () => {
    const slots = drawRares(collection([MIRU]));
    expect(share(slots, (s) => s.guaranteed)).toBeCloseTo(5 / 12, 1);
    expect(share(slots, (s) => s.mask.mask_id === MIRU && !s.guaranteed)).toBeCloseTo(1 / 6, 1);
    expect(slots.filter((s) => s.guaranteed).every((s) => s.mask.mask_id === MIRU)).toBe(true);
  });

  it("promises nothing once the rarity is complete", () => {
    expect(drawRares(collection()).some((s) => s.guaranteed)).toBe(false);
  });

  it("can aim both masks of a pack at the same missing one", () => {
    const packs = rolls(300).map((rand) =>
      pickExploring(["rare", "rare"], powers(), collection([MIRU]), rand, ga, undefined, "none"),
    );
    expect(packs.some((slots) => slots.every((s) => s.guaranteed && s.mask.mask_id === MIRU))).toBe(true);
  });

  it.each([
    ["one Rare missing", [MIRU], NO_FAVORITES],
    ["only a Common favorite", [MIRU], { common: RAU, rare: null }],
    ["all six local Rares found", [], NO_FAVORITES],
  ])("draws the same at no and full Discovery with %s", (_, missing, favorites) => {
    const search = { favorites, lift: 3.8 };
    const none = drawRares(collection(missing), powers(), search);
    const full = drawRares(collection(missing), powers({ discovery: 0.5 }), search);
    const plain = (slots: Slot[]) => slots.map((s) => [s.mask.mask_id, s.guaranteed]);
    expect(plain(full)).toEqual(plain(none));
  });

  it("still uses Discovery while a type of that rarity is unknown", () => {
    const masks = collection([MIRU]).filter((m) => m.mask_id !== MIRU);
    const found = (discovery: number) =>
      share(drawRares(masks, powers({ discovery })), (s) => s.mask.mask_id === MIRU && !s.guaranteed);
    expect(found(0.5)).toBeGreaterThan(found(0) + 0.1);
  });
});

describe("a favorite in a region", () => {
  const search = { favorites: { common: null, rare: KAUKAU }, lift: 100 };

  it("never replaces a successful find", () => {
    const slots = drawRares(collection([MIRU]), powers(), search);
    expect(share(slots, (s) => s.guaranteed)).toBeCloseTo(5 / 12, 1);
    expect(share(slots, (s) => s.mask.mask_id === KAUKAU)).toBeCloseTo((5 / 12) * 0.8, 1);
  });

  it("breaks a tie between missing masks", () => {
    const found = drawRares(collection([MIRU, KAUKAU]), powers(), search).filter((s) => s.guaranteed);
    expect(share(found, (s) => s.mask.mask_id === KAUKAU)).toBeCloseTo(0.8, 1);
  });

  it("has its usual share once the rarity is complete", () => {
    const slots = drawRares(collection(), powers(), search);
    expect(share(slots, (s) => s.mask.mask_id === KAUKAU)).toBeCloseTo(0.8, 1);
  });

  it("never replaces a type nobody has seen", () => {
    const masks = collection([MIRU]).filter((m) => m.mask_id !== MIRU);
    const without = drawRares(masks);
    const withIt = drawRares(masks, powers(), search);
    without.forEach((slot, i) => {
      if (slot.mask.mask_id === MIRU) expect(withIt[i].mask.mask_id).toBe(MIRU);
    });
  });
});

describe("a Common promoted to a Rare", () => {
  const draw = (missing: string[], promotion: "none" | "scaled", rarity_odds = 0) =>
    rolls(8000).map(
      (rand) =>
        pickExploring(["common"], powers({ rarity_odds }), collection(missing), rand, ga, undefined, promotion)[0],
    );

  it("has half the chance of a Rare", () => {
    expect(promotionChance("scaled", 0)).toBeCloseTo(0.025);
    expect(promotionChance("scaled", 1)).toBeCloseTo(0.05);
    expect(promotionChance("none", 1)).toBe(0);
    expect(share(draw([MIRU], "scaled", 1), (s) => s.mask.mask_id === MIRU && s.guaranteed)).toBeCloseTo(0.05, 2);
  });

  it("needs a complete Common side and a missing Rare", () => {
    const isRare = (s: Slot) => s.mask.base_rarity === "RARE";
    expect(draw([MIRU, RAU], "scaled").some(isRare)).toBe(false);
    expect(draw([], "scaled").some(isRare)).toBe(false);
    expect(draw([MIRU], "none").some(isRare)).toBe(false);
  });
});

describe("a pack opened in a region", () => {
  const def = (id: string) => maskDefs.find((m) => m.mask_id === id)!;
  const open = async (
    masks: UserMask[],
    slots: Slot[],
    given = powers(),
    more: Partial<Parameters<typeof openExploring>[1]> = {},
    seed = "color",
  ) =>
    openExploring(maskStore(masks), {
      userId: PLAYER,
      powers: given,
      slots,
      rand: seededRandom(seed),
      region: ga,
      ceiling: 800,
      ...more,
    });
  const colors = async (guaranteed: boolean, given = powers(), hidden = false) => {
    const found: string[] = [];
    for (let i = 0; i < 600; i += 1) {
      const [mask] = await open(
        collection([MIRU]),
        [{ mask: def(MIRU), guaranteed }],
        given,
        hidden ? { hidden: [{ mask_id: MIRU, color: "purple", chance: 1 }] } : {},
        `color-${i}`,
      );
      found.push(mask.color);
    }
    return found;
  };

  it("keeps a promised color without Huna, even with a hidden color about", async () => {
    expect(new Set(await colors(true, powers(), true))).toEqual(new Set(["blue"]));
  });

  it("keeps the promise after the color came from somewhere else", async () => {
    const [mask] = await open(collection(), [{ mask: def(MIRU), guaranteed: true }]);
    expect(mask).toMatchObject({ color: "blue", was_color_new: false });
  });

  it("lets a direct draw be Gray half of the time, and never at full Huna", async () => {
    expect(share(await colors(false), (c) => c === "standard")).toBeCloseTo(0.5, 1);
    expect(new Set(await colors(false, powers({ color_variants: 1.5 })))).toEqual(new Set(["blue"]));
    expect(localChance(0.5)).toBeCloseTo(2 / 3);
    expect(localChance(1)).toBeCloseTo(5 / 6);
  });

  it("tries a hidden color first on an ordinary slot", async () => {
    expect(new Set(await colors(false, powers(), true))).toEqual(new Set(["purple"]));
  });

  it.each([
    [0, 800, 200, 100],
    [1, 800, 400, 200],
    [3, 800, 800, 400],
    [1, 400, 400, 200],
    [3, 400, 400, 400],
  ] as const)("at +%d and a ceiling of %d gives the pair %d and others %d", async (bonus, ceiling, pair, other) => {
    const slots = [KAUKAU, MIRU].map((id) => ({ mask: def(id), guaranteed: false }));
    const results = await open(collection(), slots, powers({ protodermis: bonus }), { ceiling });
    expect(results.map((r) => r.essence_awarded)).toEqual([pair, other]);
  });

  it("gives the pair no bonus in the pack that completes the village", async () => {
    const slots = [
      { mask: def(MIRU), guaranteed: true },
      { mask: def(RAU), guaranteed: false },
    ];
    const results = await open(collection([MIRU]), slots);
    expect(results[1].essence_awarded).toBe(100);
  });

  it("passes a full favorite's larger amount on once", async () => {
    const masks = collection([], { [KAUKAU]: { level: 5 } });
    const store = maskStore(masks);
    const [result] = await openExploring(store, {
      userId: PLAYER,
      powers: powers({ protodermis: 0.5 }),
      slots: [{ mask: def(KAUKAU), guaranteed: false }],
      rand: seededRandom("pass"),
      region: ga,
      ceiling: 800,
      favorites: { common: null, rare: KAUKAU },
    });
    expect(result.essence_awarded).toBe(0);
    const heir = (await store.getUserMasks(PLAYER)).find((m) => m.mask_id === result.passed_to!.mask_id)!;
    // The heir needs 300 to leave level one.
    expect([heir.level, heir.essence]).toEqual([2, 0]);
  });

  it("counts twelve finds as finished, whatever else is missing", () => {
    expect(isFinished(ga, collection())).toBe(true);
    expect(isFinished(ga, collection([HUNA]))).toBe(false);
  });
});

describe("the last find", () => {
  it.each([
    ["current", 151, 498],
    ["none", 14, 40],
    ["scaled", 7, 22],
    ["flat", 1, 2],
  ] as const)("takes the proposal's packs with %s rules", (rules, median, most) => {
    expect(packsToLastFind(rules)).toEqual({ median, p90: most });
  });
});

describe("the simulated player", () => {
  it("opens the same ordinary pack as the engine", async () => {
    for (let i = 0; i < 40; i += 1) {
      const seed = `engine-${i}`;
      const masks = collection([MIRU, HUNA]).map((m) => ({ ...m, unlocked_colors: ["standard"] }));
      const store = await playerWith(masks);
      const answer = await openPackForUser(await store.getOrCreateUser(true, PLAYER), PACK, { seed }, store);
      const player = newPlayer("someone", { ...DEFAULTS, company: "none" }, masks);
      const results = await openStoredPack(player, "current", seed);
      const plain = (list: { mask_id: string; color: string; level_after: number }[]) =>
        list.map((m) => [m.mask_id, m.color]);
      if (!("masks" in answer)) throw new Error("Got a look");
      expect(plain(results)).toEqual(plain(answer.masks));
    }
  });

  it("draws as usual before the sixth alliance and after leaving a region", async () => {
    const search = { promotion: "scaled", ceiling: 800 } as const;
    const early = async (mode: "current" | typeof search) => {
      const player = newPlayer("early", DEFAULTS);
      await playUntil(player, mode, (p) => p.packs >= 40);
      expect(player.marks.allies).toBeUndefined();
      return Array.from(player.masks.values()).map((m) => [m.mask_id, m.owned_count, m.unlocked_colors]);
    };
    expect(await early(search)).toEqual(await early("current"));

    const left = async (mode: "current" | typeof search) => {
      const player = newPlayer("left", DEFAULTS, collection([MIRU]));
      player.region = null;
      return (await openStoredPack(player, mode, "left")).map((m) => [m.mask_id, m.color]);
    };
    expect(await left(search)).toEqual(await left("current"));
  });

  it("compares mask ids as before when it remembers the answers", () => {
    const ids = [...COMMONS, ...RARES, "13"];
    const sorted = () => [...ids].sort(compareMaskIds);
    const original = String.prototype.localeCompare;
    const before = sorted();
    try {
      rememberComparisons();
      expect(sorted()).toEqual(before);
      expect(sorted()).toEqual(before);
    } finally {
      String.prototype.localeCompare = original;
    }
  });

  it("plays the same way from the same seed", async () => {
    const play = async () => {
      const player = newPlayer("again", DEFAULTS);
      await playUntil(player, "current", (p) => p.packs >= 120);
      return Array.from(player.masks.values()).map((m) => [m.mask_id, m.level, m.essence, m.unlocked_colors]);
    };
    expect(await play()).toEqual(await play());
  });
});
