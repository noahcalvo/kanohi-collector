import { describe, it, expect } from "vitest";
import { buildAlbum } from "../lib/album";
import type { CollectionMask, Mask, Rarity } from "../lib/types";

const def = (mask_id: string, base_rarity: Rarity) => ({ mask_id, base_rarity }) as Mask;
const owned = (mask_id: string, rarity: Rarity, owned_count = 1) =>
  ({ mask_id, rarity, owned_count }) as CollectionMask;

const catalogue = [
  def("10", "COMMON"),
  def("2", "COMMON"),
  def("7", "RARE"),
  def("13", "MYTHIC"),
  def("3", "RARE"),
];

describe("buildAlbum", () => {
  it("runs the pages Mythic, Rare, Common with slots in mask order", () => {
    const pages = buildAlbum(catalogue, []);
    expect(pages.map((p) => p.rarity)).toEqual(["MYTHIC", "RARE", "COMMON"]);
    expect(pages.map((p) => p.slots.map((s) => s.maskId))).toEqual([
      ["13"],
      ["3", "7"],
      ["2", "10"],
    ]);
  });

  it("fills found slots and counts them per page", () => {
    const two = owned("2", "COMMON", 3);
    const seven = owned("7", "RARE");
    const [mythic, rare, common] = buildAlbum(catalogue, [seven, two]);
    expect([mythic.owned, rare.owned, common.owned]).toEqual([0, 1, 1]);
    expect(rare.slots.map((s) => s.mask)).toEqual([null, seven]);
    expect(common.slots.map((s) => s.mask)).toEqual([two, null]);
  });

  it("treats a mask with no copies as missing", () => {
    const [, , common] = buildAlbum(catalogue, [owned("2", "COMMON", 0)]);
    expect(common.owned).toBe(0);
    expect(common.slots[0].mask).toBeNull();
  });

  it("leaves every slot missing for an empty collection", () => {
    const pages = buildAlbum(catalogue, []);
    const slots = pages.flatMap((p) => p.slots);
    expect(slots).toHaveLength(catalogue.length);
    expect(slots.every((s) => s.mask === null)).toBe(true);
    expect(pages.every((p) => p.owned === 0)).toBe(true);
  });

  it("does not mutate its inputs", () => {
    const masks = [...catalogue];
    const collection = [owned("7", "RARE"), owned("2", "COMMON")];
    const before = JSON.stringify([masks, collection]);
    buildAlbum(masks, collection);
    expect(JSON.stringify([masks, collection])).toBe(before);
  });
});
