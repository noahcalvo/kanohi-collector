import { describe, expect, it } from "vitest";
import { REGIONS } from "../lib/exploration/regions";
import {
  FRESH_LINE,
  KEEP_BUTTON,
  KEEP_QUESTION,
  LOOK_BUTTON,
  ONE_FOUND_LINE,
  SWAP_BUTTON,
  foundAnnouncement,
  guessLine,
  lookAnnouncement,
  lookFacts,
  lookGiver,
  lookLine,
} from "../lib/lookCopy";
import type { CharacterId, LookMask, PackLook } from "../lib/types";

const huna: LookMask = {
  mask_id: "7",
  name: "Huna",
  rarity: "COMMON",
  level: 4,
  colors_to_find: 3,
};
const miru: LookMask = {
  mask_id: "3",
  name: "Miru",
  rarity: "RARE",
  level: null,
  colors_to_find: 6,
};
const look = (by: PackLook["by"]): PackLook => ({ by, masks: [huna, miru] });

// The words Noah approved, in docs/superpowers/specs/2026-12-28-akaku-xray-design.md.
describe("the words of a look", () => {
  it("are his", () => {
    expect([LOOK_BUTTON, ONE_FOUND_LINE, KEEP_QUESTION, KEEP_BUTTON, SWAP_BUTTON, FRESH_LINE]).toEqual([
      "Look for me",
      "One more in there.",
      "Keep this pack?",
      "Keep it",
      "Swap it",
      "A fresh pack. No looking this time.",
    ]);
  });

  it("say whose Akaku it is", () => {
    expect(lookLine("kopaka")).toBe('Kopaka turns his scope on the pack. "Hold still."');
    expect(lookLine("tahu")).toBe("Tahu's Akaku can see into this pack.");
    expect(lookLine("you")).toBe("Your Akaku can see into this pack.");
  });

  it("name nobody the player hasn't met, and nobody at all once it's taken off", () => {
    expect(lookGiver(look("kopaka"), [])).toBe("kopaka");
    expect(lookGiver(look("kopaka"), ["kopaka"])).toBe("someone");
    expect(lookGiver(look(null), ["kopaka"])).toBeNull();
    expect(lookLine("someone")).toBe("Someone's Akaku can see into this pack.");
    expect(lookLine(null)).toBeNull();
    // Someone a newer version saved.
    expect(lookGiver({ by: "someone-new" as CharacterId, masks: [] }, [])).toBeNull();
  });

  it("give each mask's level and the colors it still has", () => {
    expect(lookFacts(huna)).toEqual({ title: "Huna, level 4", colors: "3 colors to find" });
    expect(lookFacts({ ...huna, colors_to_find: 1 }).colors).toBe("1 color to find");
    expect(lookFacts({ ...huna, colors_to_find: 0 }).colors).toBeNull();
    expect(lookFacts(miru)).toEqual({ title: "Miru, new", colors: null });
  });

  // Noah approved "Missing in blue" on 1 January 2027, in the plan for exploring Mata Nui.
  it("only say in a region whether its color is missing", () => {
    const miru3 = { ...miru, level: 3 };
    expect(lookFacts({ ...miru3, missing_color: "blue" })).toEqual({
      title: "Miru, level 3",
      colors: "Missing in blue",
    });
    const inEvery = REGIONS.map(({ colors }) =>
      [colors.COMMON, colors.RARE].map((color) => lookFacts({ ...miru3, missing_color: color }).colors),
    );
    expect(inEvery).toEqual([
      ["Missing in orange", "Missing in red"],
      ["Missing in periwinkle", "Missing in blue"],
      ["Missing in lime", "Missing in green"],
      ["Missing in tan", "Missing in brown"],
      ["Missing in light gray", "Missing in white"],
      ["Missing in dark gray", "Missing in black"],
    ]);
    expect(lookFacts({ ...miru3, missing_color: null, found_color: "blue" })).toEqual({
      title: "Miru, level 3", colors: "Found in blue",
    });
    // Older responses without a found color remain silent.
    expect(lookFacts({ ...miru3, missing_color: null })).toEqual({ title: "Miru, level 3", colors: null });
    expect(lookFacts({ ...miru, missing_color: null })).toEqual({ title: "Miru, new", colors: null });
  });

  it("ask about the color once the mask is known, except for Vahi, which is always gold", () => {
    expect(guessLine(null, "RARE")).toBe("Which mask is it?");
    expect(guessLine("keep", "RARE")).toBe("What color is it?");
    expect(guessLine("keep", "MYTHIC")).toBeNull();
    expect(guessLine("swap", "MYTHIC")).toBe("Which mask is it?");
  });

  it("tell a screen reader how to look, and what was found", () => {
    expect(lookAnnouncement("tahu")).toBe(
      "Tahu's Akaku can see into this pack. Press Look for me to find out which masks are inside.",
    );
    expect(lookAnnouncement(null)).toBe("Press Look for me to find out which masks are inside.");
    expect(foundAnnouncement(look("tahu"))).toBe(
      "Huna, level 4, 3 colors to find. Miru, new. Keep this pack?",
    );
    const local = [
      { ...miru, level: 3, missing_color: "blue" },
      { ...huna, missing_color: null, found_color: "periwinkle" },
    ];
    expect(foundAnnouncement({ by: "tahu", masks: local })).toBe(
      "Miru, level 3, missing in blue. Huna, level 4, found in periwinkle. Keep this pack?",
    );
  });
});
