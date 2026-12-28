import { describe, it, expect } from "vitest";
import { applySavedColor, colorToSendOnEquip, selectableColors } from "../lib/maskColors";
import type { MePayload } from "../lib/types";

describe("selectableColors", () => {
  it("offers gray first, then the unlocked colours", () => {
    expect(selectableColors({ rarity: "COMMON", unlocked_colors: ["red", "blue"] })).toEqual([
      "standard",
      "red",
      "blue",
    ]);
  });

  it("offers gray when nothing is unlocked", () => {
    expect(selectableColors({ rarity: "RARE", unlocked_colors: [] })).toEqual(["standard"]);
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

describe("colorToSendOnEquip", () => {
  it("sends nothing for a colour that is already saved", () => {
    expect(colorToSendOnEquip({ rarity: "COMMON", equipped_color: "red" })).toBeUndefined();
    expect(colorToSendOnEquip({ rarity: "RARE", equipped_color: "standard" })).toBeUndefined();
  });

  it("sends a Mythic's colour, which an older row may not have stored", () => {
    expect(colorToSendOnEquip({ rarity: "MYTHIC", equipped_color: "gold" })).toBe("gold");
  });
});

describe("applySavedColor", () => {
  const me = {
    collection: [
      { mask_id: "1", equipped_color: "standard" },
      { mask_id: "2", equipped_color: "blue" },
    ],
    equipped: [{ mask_id: "1", equipped_color: "standard" }],
  } as unknown as MePayload;

  it("puts the saved colour on the collection and equipped entries of that mask only", () => {
    const next = applySavedColor(me, "1", "red");
    expect(next.collection.map((m) => m.equipped_color)).toEqual(["red", "blue"]);
    expect(next.equipped.map((m) => m.equipped_color)).toEqual(["red"]);
  });

  it("leaves the original payload untouched", () => {
    applySavedColor(me, "1", "red");
    expect(me.collection[0].equipped_color).toBe("standard");
    expect(me.equipped[0].equipped_color).toBe("standard");
  });
});
