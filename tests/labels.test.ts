import { describe, expect, it } from "vitest";

import {
  BUFF_LABELS,
  colorLabel,
  colorTakenLine,
  favorLine,
  foundInLine,
  foundLine,
  limitLine,
  listNames,
  nowWearing,
  titleOf,
  undiscoveredLine,
  RARITY_LABELS,
  wornByLine,
} from "../lib/labels";
import { masks } from "../lib/staticData";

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

  it("titles everyone but you by their element and region", () => {
    expect(titleOf("onua")).toBe("Toa of Earth, Onu-Wahi");
    expect(titleOf("nokama")).toBe("Turaga of Water, Ga-Wahi");
    expect(titleOf("jaller")).toBe("Matoran of Fire, Ta-Wahi");
    expect(titleOf("you")).toBeNull();
  });

  it("counts favor in the character's color", () => {
    expect(favorLine("tahu", 3)).toBe("Red Rares 3 of 4");
    expect(favorLine("nuju", 5)).toBe("Light gray Commons 5 of 6");
    expect(favorLine("tahu", 4)).toBe("Full power");
    expect(favorLine("tahu", 6)).toBe("Full power");
    expect(favorLine("you", 0)).toBeNull();
  });
});

describe("foundLine", () => {
  it("counts what's found, one or many", () => {
    expect(foundLine(1, "mask")).toBe("1 mask found");
    expect(foundLine(9, "mask")).toBe("9 masks found");
    expect(foundLine(0, "color")).toBe("0 colors found");
  });
});

describe("foundInLine", () => {
  it("names the colors as the player knows them", () => {
    expect(foundInLine(["gold"])).toBe("found in gold");
    expect(foundInLine(["standard", "perriwinkle", "light gray"])).toBe(
      "found in gray, periwinkle and light gray",
    );
  });
});

describe("undiscoveredLine", () => {
  const lines = (...counts: number[]) => Array.from(new Set(counts.map(undiscoveredLine)));

  it("changes as fewer are left", () => {
    expect(lines(13, 12, 9, 6)).toEqual(["An island of masks to discover"]);
    expect(lines(5, 4, 3)).toEqual(["Secrets remain in Mata Nui"]);
    expect(lines(2, 1)).toEqual(["Something ancient is still waiting"]);
  });

  it("never gives the number away", () => {
    lines(1, 2, 3, 4, 5, 6, 13).forEach((line) => expect(line).not.toMatch(/\d/));
  });
});
