import { describe, expect, it } from "vitest";

import {
  BUFF_LABELS,
  colorLabel,
  equipChoiceLabel,
  RARITY_LABELS,
  SLOT_LABELS,
  slotLine,
  TUTORIAL_STEP_LABELS,
} from "../lib/labels";
import { masks } from "../lib/staticData";
import { TUTORIAL_STEPS } from "../lib/tutorial/constants";

function expectReadable(label: string | undefined) {
  expect(label).toBeTruthy();
  expect(label).not.toContain("_");
}

describe("player-facing labels", () => {
  it.each(masks)("names the buff, rarity and colour of $name", (mask) => {
    expectReadable(BUFF_LABELS[mask.buff_type]);
    expectReadable(RARITY_LABELS[mask.base_rarity]);
    expectReadable(colorLabel(mask.original_color));
  });

  it.each(TUTORIAL_STEPS)("names tutorial step %s", (step) => {
    expectReadable(TUTORIAL_STEP_LABELS[step]);
  });

  it("names rarities and slots", () => {
    expect(RARITY_LABELS).toEqual({ COMMON: "Common", RARE: "Rare", MYTHIC: "Mythic" });
    expect(SLOT_LABELS).toEqual({ TOA: "Toa", TURAGA: "Turaga", NONE: "Not equipped" });
  });

  it.each([
    ["perriwinkle", "Periwinkle"],
    ["standard", "Gray"],
    ["light gray", "Light gray"],
  ])("shows colour %s as %s", (color, label) => {
    expect(colorLabel(color)).toBe(label);
  });

  it("writes a slot line with its power", () => {
    expect(slotLine("TOA")).toBe("Toa · 100% power");
    expect(slotLine("TURAGA")).toBe("Turaga · 50% power");
    expect(slotLine("NONE")).toBe("Not equipped");
  });

  it("names an equip choice by its slot and what it replaces", () => {
    expect(equipChoiceLabel("TOA", "Hau")).toBe("Equip as Toa, replacing Hau");
    expect(equipChoiceLabel("TURAGA", null)).toBe("Equip as Turaga, empty slot");
    expect(equipChoiceLabel("TOA", "Hau", true)).toBe("Equip as Toa, already equipped");
  });
});
