import { describe, it, expect } from "vitest";
import { selectableColors } from "../lib/maskColors";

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
