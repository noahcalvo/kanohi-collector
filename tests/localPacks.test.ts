import { describe, expect, it } from "vitest";
import { noBuffs } from "../lib/buffs";
import { openMasks, type HiddenColor } from "../lib/draw";
import { regionOf } from "../lib/exploration/regions";
import { localWorth } from "../lib/exploration/rules";
import type { Favorites } from "../lib/favorites";
import { masks as maskDefs } from "../lib/staticData";
import { allyFor } from "../lib/story/milestones";
import type { UserMask } from "../lib/types";
import { villager } from "./explorers";
import { PLAYER, owned, playerWith } from "./fakePlayer";
import { tape } from "./tape";

const [KAUKAU, HAU, MIRU, HUNA, RAU, VAHI] = ["2", "1", "3", "7", "8", "13"];
const MAKU: HiddenColor = { mask_id: HUNA, color: "blue", chance: 1 };
const JALLER: HiddenColor = { mask_id: HAU, color: "yellow", chance: 1 };
const inBlue = (id: string) => owned(id, { unlocked_colors: ["blue"], equipped_color: "blue" });

/** Opens a pack in Ga-Wahi. All of the numbers must be used, and no more. */
async function open(
  ids: string[],
  numbers: number[],
  { masks = [], promised, hidden }: { masks?: UserMask[]; promised?: (string | null)[]; hidden?: HiddenColor[] } = {},
) {
  const { rand, left } = tape(...numbers);
  const results = await openMasks(await playerWith(masks), {
    userId: PLAYER,
    masks,
    powers: noBuffs(),
    inside: ids.map((id) => maskDefs.find((def) => def.mask_id === id)!),
    rand,
    visit: { region: regionOf("ga")!, finished: false },
    promised,
    hidden,
  });
  expect(left).toEqual([]);
  return results;
}
const colors = async (...args: Parameters<typeof open>) => (await open(...args)).map(({ color }) => color);

describe("a pack opened in a region", () => {
  it("rolls between the local color and gray", async () => {
    expect(await colors([MIRU], [0.49])).toEqual(["blue"]);
    expect(await colors([MIRU], [0.5])).toEqual(["standard"]);
  });

  it("does the same when both are already found", async () => {
    const masks = [owned(MIRU, { unlocked_colors: ["blue", "standard"] })];
    expect(await colors([MIRU], [0.49], { masks })).toEqual(["blue"]);
    expect(await colors([MIRU], [0.5], { masks })).toEqual(["standard"]);
  });

  it("asks for one number for each color", async () => {
    expect(await colors([RAU, MIRU], [0, 0])).toEqual(["perriwinkle", "blue"]);
  });

  it("gives a promised color without a number", async () => {
    expect(await colors([MIRU], [], { promised: ["blue"] })).toEqual(["blue"]);
  });

  it("keeps a promise to its own place, even for the same mask twice", async () => {
    expect(await colors([MIRU, MIRU], [0.5], { promised: [null, "blue"] })).toEqual(["standard", "blue"]);
    expect(await colors([MIRU, MIRU], [0.5], { promised: ["blue", null] })).toEqual(["blue", "standard"]);
  });

  it("keeps a promise that was found meanwhile", async () => {
    const [miru] = await open([MIRU], [], { masks: [inBlue(MIRU)], promised: ["blue"] });
    expect(miru).toMatchObject({ color: "blue", was_color_new: false, essence_awarded: 100 });
  });

  it("skips a hidden color where one is promised, and tries it first elsewhere", async () => {
    const masks = [owned(HUNA)];
    expect(await colors([HUNA], [], { masks, hidden: [MAKU], promised: ["perriwinkle"] })).toEqual(["perriwinkle"]);
    expect(await colors([HUNA], [0], { masks, hidden: [MAKU] })).toEqual(["blue"]);
  });

  it("rolls for the local color after a hidden one misses", async () => {
    const hidden = [{ ...MAKU, chance: 0.015 }];
    expect(await colors([HUNA], [0.015, 0.49], { masks: [owned(HUNA)], hidden })).toEqual(["perriwinkle"]);
  });

  it("lets a hidden color from another region turn up", async () => {
    expect(await colors([HAU], [0], { masks: [owned(HAU)], hidden: [JALLER] })).toEqual(["yellow"]);
  });

  it("keeps Vahi gold", async () => {
    expect(await colors([VAHI], [])).toEqual(["gold"]);
  });

  it("uses the company's Color variants", async () => {
    const powers = { ...noBuffs(), color_variants: 1.5 };
    const [kaukau] = await openMasks(await playerWith([]), {
      userId: PLAYER, masks: [], powers, inside: [maskDefs.find((def) => def.mask_id === KAUKAU)!],
      rand: () => 0.999999, visit: { region: regionOf("ga")!, finished: false },
    });
    expect(kaukau.color).toBe("blue");
  });
});

it("keeps a promise after the player has gone back to the whole island", async () => {
  const [miru] = await openMasks(await playerWith([]), {
    userId: PLAYER, masks: [], powers: noBuffs(), inside: [maskDefs.find((def) => def.mask_id === MIRU)!],
    rand: tape().rand, promised: ["blue"],
  });
  expect(miru.color).toBe("blue");
});

it("puts an alliance's color before a promise", async () => {
  const [miru] = await openMasks(await playerWith([]), {
    userId: PLAYER, masks: [], powers: noBuffs(), inside: [maskDefs.find((def) => def.mask_id === MIRU)!],
    rand: tape().rand, allies: allyFor("ally:tahu"), promised: ["blue"],
  });
  expect(miru.color).toBe("red");
});

describe("a finished village's two original masks", () => {
  const ga = regionOf("ga")!;

  it.each([[0, 200], [0.5, 300], [1, 400], [2, 600], [3, 800]])("gives the pair %d → %d", (bonus, worth) => {
    expect(localWorth(KAUKAU, bonus, { region: ga, finished: true })).toBe(worth);
    expect(localWorth(RAU, bonus, { region: ga, finished: true })).toBe(worth);
  });

  it("is only for a finished village's own two", () => {
    expect(localWorth(KAUKAU, 1, { region: ga, finished: false })).toBeNull();
    expect(localWorth(MIRU, 1, { region: ga, finished: true })).toBeNull();
    expect(localWorth(KAUKAU, 1)).toBeNull();
  });

  /** Opens a pack in Ga-Wahi, finished unless told otherwise. Low numbers are blue, high ones gray. */
  async function openGa(
    ids: string[],
    {
      masks = villager("ga"),
      protodermis = 0,
      numbers = ids.map(() => 0),
      ...more
    }: { masks?: UserMask[]; protodermis?: number; numbers?: number[]; favorites?: Favorites; finished?: boolean } = {},
  ) {
    const { finished = true, favorites } = more;
    const store = await playerWith(masks);
    const results = await openMasks(store, {
      userId: PLAYER,
      masks,
      powers: { ...noBuffs(), protodermis },
      inside: ids.map((id) => maskDefs.find((def) => def.mask_id === id)!),
      rand: tape(...numbers).rand,
      visit: { region: ga, finished },
      favorites,
    });
    return {
      results,
      worth: results.map(({ essence_awarded }) => essence_awarded),
      saved: async (id: string) => (await store.getUserMask(PLAYER, id))!,
    };
  }
  /** Ga-Wahi finished, with one Rare at its highest level and one that needs protodermis the most. */
  const withFull = (full: string, needy: string) =>
    villager("ga").map((mask) => ({ ...mask, level: mask.mask_id === full ? 5 : mask.mask_id === needy ? 1 : 3 }));

  it("gives each copy in a pack 200, in any color", async () => {
    const { results, worth } = await openGa([KAUKAU, KAUKAU], { numbers: [0, 0.5] });
    expect(results.map(({ color }) => color)).toEqual(["blue", "standard"]);
    expect(worth).toEqual([200, 200]);
  });

  it("gives nothing for a first copy", async () => {
    expect((await openGa([KAUKAU], { masks: [] })).worth).toEqual([0]);
  });

  it("gives any other mask the usual amount", async () => {
    expect((await openGa([KAUKAU, HAU], { protodermis: 3 })).worth).toEqual([800, 400]);
  });

  it("passes a full favorite's larger amount on once", async () => {
    const { results, saved } = await openGa([KAUKAU], {
      masks: withFull(KAUKAU, MIRU),
      favorites: { common: null, rare: KAUKAU },
    });
    expect(results[0]).toMatchObject({ essence_awarded: 0, passed_to: { mask_id: MIRU } });
    expect(await saved(MIRU)).toMatchObject({ level: 1, essence: 200 });
    expect(await saved(KAUKAU)).toMatchObject({ level: 5, essence: 0 });
  });

  it("adds nothing when one of the pair is the one helped", async () => {
    const { results, saved } = await openGa([HAU], {
      masks: withFull(HAU, KAUKAU),
      favorites: { common: null, rare: HAU },
    });
    expect(results[0]).toMatchObject({ essence_awarded: 0, passed_to: { mask_id: KAUKAU } });
    expect(await saved(KAUKAU)).toMatchObject({ level: 1, essence: 100 });
  });

  it("waits for the next pack when this one finishes the village", async () => {
    const { results, worth } = await openGa([KAUKAU, RAU], { masks: villager("ga", [KAUKAU]), finished: false });
    expect(results[0]).toMatchObject({ color: "blue", was_color_new: true });
    expect(worth).toEqual([100, 100]);
  });

  it("rounds once with half-power Miru and Rau together", async () => {
    expect((await openGa([KAUKAU], { protodermis: 1.2749999999999999 })).worth).toEqual([455]);
  });
});
