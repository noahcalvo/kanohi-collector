import { describe, it, expect } from "vitest";
import { applySavedColor, getAvailableColors, selectableColors } from "../lib/maskColors";
import { masks } from "../lib/staticData";
import type { MePayload } from "../lib/types";

describe("selectableColors", () => {
  it("offers only the colors found, even after several colored pulls", () => {
    expect(selectableColors({ rarity: "COMMON", unlocked_colors: ["lime", "tan"] })).toEqual([
      "lime",
      "tan",
    ]);
  });

  it("doesn't invent a color for an empty list", () => {
    expect(selectableColors({ rarity: "RARE", unlocked_colors: [] })).toEqual([]);
  });

  it("drops duplicates, including a stored gray", () => {
    expect(
      selectableColors({ rarity: "RARE", unlocked_colors: ["red", "standard", "red"] }),
    ).toEqual(["standard", "red"]);
  });

  it("offers a Mythic mask only its unlocked colour, never gray", () => {
    expect(selectableColors({ rarity: "MYTHIC", unlocked_colors: ["gold"] })).toEqual(["gold"]);
  });
});

describe("applySavedColor", () => {
  const me = {
    collection: [
      { mask_id: "1", equipped_color: "standard" },
      { mask_id: "2", equipped_color: "blue" },
    ],
  } as unknown as MePayload;

  it("puts the saved colour on that mask only", () => {
    const next = applySavedColor(me, "1", "red");
    expect(next.collection.map((m) => m.equipped_color)).toEqual(["red", "blue"]);
  });

  it("leaves the original payload untouched", () => {
    applySavedColor(me, "1", "red");
    expect(me.collection[0].equipped_color).toBe("standard");
  });
});

describe("hidden colors", () => {
  it("never counts a hidden color among those to find", () => {
    masks.forEach((m) =>
      ["purple", "yellow"].forEach((c) =>
        expect(getAvailableColors(m.base_rarity, m.generation, m.original_color)).not.toContain(c),
      ),
    );
    // Blue is what the Huna hides.
    expect(getAvailableColors("COMMON", 1, "orange")).not.toContain("blue");
  });
});

it("gives Nuju's light gray Matatu the same seven colors as every Common", () => {
  expect(masks.find((mask) => mask.mask_id === "12")?.original_color).toBe("light gray");
  for (const mask of masks.filter((mask) => mask.base_rarity === "COMMON")) {
    expect(getAvailableColors(mask.base_rarity, mask.generation, mask.original_color)).toEqual([
      "standard", "orange", "perriwinkle", "lime", "tan", "light gray", "dark gray",
    ]);
  }
});
