import { describe, it, expect } from "vitest";
import { buildAlbum, evenRowLength, openingMask } from "../lib/album";
import type { CollectionMask, CompanyMember, Mask, Rarity } from "../lib/types";

const def = (mask_id: string, base_rarity: Rarity) => ({ mask_id, base_rarity }) as Mask;
const owned = (
  mask_id: string,
  rarity: Rarity,
  { owned_count = 1, unlocked_colors = [] as string[] } = {},
) => ({ mask_id, rarity, owned_count, unlocked_colors }) as CollectionMask;
const wearing = (character: CompanyMember["character"], mask_id: string | null) =>
  ({ character, worn: mask_id && { mask_id, color: "standard" } }) as CompanyMember;

const catalogue = [
  def("10", "COMMON"),
  def("2", "COMMON"),
  def("7", "RARE"),
  def("13", "MYTHIC"),
];
const ids = (masks: CollectionMask[]) => masks.map((mask) => mask.mask_id);

describe("buildAlbum", () => {
  it("lists the masks found in mask order", () => {
    const { found } = buildAlbum(catalogue, [owned("10", "COMMON"), owned("7", "RARE"), owned("2", "COMMON")]);
    expect(ids(found)).toEqual(["2", "7", "10"]);
  });

  it("doesn't count a mask with no copies", () => {
    const none = owned("2", "COMMON", { owned_count: 0, unlocked_colors: ["lime"] });
    expect(buildAlbum(catalogue, [none])).toEqual({ found: [], toDiscover: 4, colorsFound: 0 });
  });

  it("counts the masks still to discover, down to none", () => {
    const all = catalogue.map((mask) => owned(mask.mask_id, mask.base_rarity));
    expect(buildAlbum(catalogue, all.slice(1)).toDiscover).toBe(1);
    expect(buildAlbum(catalogue, all).toDiscover).toBe(0);
  });

  it("counts every color found once per mask, including gray when found", () => {
    const { colorsFound } = buildAlbum(catalogue, [
      owned("2", "COMMON", { unlocked_colors: ["lime", "standard", "tan", "lime"] }),
      owned("10", "COMMON", { unlocked_colors: ["lime"] }),
      owned("7", "RARE", { unlocked_colors: ["standard"] }),
      owned("13", "MYTHIC", { unlocked_colors: ["gold"] }),
    ]);
    expect(colorsFound).toBe(6);
  });

  it("says how many masks are missing, but not which", () => {
    const mine = [owned("2", "COMMON")];
    const others = [catalogue[1], def("5", "RARE"), def("8", "COMMON"), def("9", "COMMON")];
    expect(buildAlbum(catalogue, mine)).toEqual(buildAlbum(others, mine));
  });

  it("does not mutate its inputs", () => {
    const collection = [owned("7", "RARE"), owned("2", "COMMON")];
    const before = JSON.stringify([catalogue, collection]);
    buildAlbum(catalogue, collection);
    expect(JSON.stringify([catalogue, collection])).toBe(before);
  });
});

describe("openingMask", () => {
  const found = [owned("2", "COMMON"), owned("7", "RARE")];

  it("is the one you wear, not one somebody else wears", () => {
    expect(openingMask(found, [wearing("tahu", "2"), wearing("you", "7")])?.mask_id).toBe("7");
  });

  it("is the first one if you wear your old mask, or one that isn't there", () => {
    expect(openingMask(found, [wearing("you", null)])?.mask_id).toBe("2");
    expect(openingMask(found, [wearing("you", "13")])?.mask_id).toBe("2");
  });

  it("is nothing without any masks", () => {
    expect(openingMask([], [wearing("you", null)])).toBeNull();
  });
});

describe("evenRowLength", () => {
  it("keeps one row for as long as they fit", () => {
    expect(evenRowLength(1, 12)).toBe(1);
    expect(evenRowLength(12, 12)).toBe(12);
  });

  it("shares what doesn't fit evenly, so no mask is left alone", () => {
    expect(evenRowLength(13, 12)).toBe(7);
    expect(evenRowLength(14, 12)).toBe(7);
    expect(evenRowLength(9, 8)).toBe(5);
    expect(evenRowLength(25, 12)).toBe(9);
  });
});
