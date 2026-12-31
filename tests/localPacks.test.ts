import { describe, expect, it } from "vitest";
import { noBuffs } from "../lib/buffs";
import { openMasks, type HiddenColor } from "../lib/draw";
import { regionOf } from "../lib/exploration/regions";
import { masks as maskDefs } from "../lib/staticData";
import { allyFor } from "../lib/story/milestones";
import type { UserMask } from "../lib/types";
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
