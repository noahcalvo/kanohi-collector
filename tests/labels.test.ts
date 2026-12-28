import { describe, expect, it } from "vitest";

import {
  BUFF_LABELS,
  colorLabel,
  colorTakenLine,
  limitLine,
  listNames,
  nowWearing,
  RARITY_LABELS,
  TUTORIAL_STEP_LABELS,
  wornByLine,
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

  it("names rarities", () => {
    expect(RARITY_LABELS).toEqual({ COMMON: "Common", RARE: "Rare", MYTHIC: "Mythic" });
  });

  it.each([
    ["perriwinkle", "Periwinkle"],
    ["standard", "Gray"],
    ["light gray", "Light gray"],
  ])("shows colour %s as %s", (color, label) => {
    expect(colorLabel(color)).toBe(label);
  });

  it("lists people, with you in the middle of a sentence", () => {
    expect(listNames(["tahu"])).toBe("Tahu");
    expect(listNames(["tahu", "gali", "you"])).toBe("Tahu, Gali and you");
    expect(listNames(["someone"])).toBe("someone");
    expect(wornByLine(["tahu", "you"])).toBe("Worn by Tahu and you");
    expect(wornByLine([])).toBe("");
  });

  it("says who wears a color, without a name before you've met", () => {
    expect(colorTakenLine("tahu", "red")).toBe("Tahu is wearing the red one.");
    expect(colorTakenLine("someone", "light gray")).toBe(
      "Someone is already wearing the light gray one.",
    );
  });

  it("says who brought a power to its limit", () => {
    expect(limitLine("PACK_STACKING", ["tahu", "gali"])).toBe(
      "Pack storage is already at its limit, thanks to Tahu and Gali.",
    );
    expect(limitLine("RARITY_ODDS", ["onua"])).toBe(
      "Rarity odds are already at their limit, thanks to Onua.",
    );
  });

  it("says what someone wears now, next to the mask on offer", () => {
    expect(nowWearing({ mask_id: "3", color: "red" }, "1")).toBe("Wearing Miru now");
    expect(nowWearing({ mask_id: "1", color: "standard" }, "1")).toBe("Wearing the gray one now");
    expect(nowWearing(null, "1")).toBe("In your old mask now");
  });
});
