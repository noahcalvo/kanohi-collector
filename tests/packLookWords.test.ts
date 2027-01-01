import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PackLookWords } from "../app/components/PackLookWords";
import { RARITY_STYLES } from "../app/lib/rarityStyles";
import type { Known } from "../lib/company/choices";
import type { PackLook } from "../lib/types";

const look: PackLook = {
  by: "tahu",
  masks: [
    { mask_id: "7", name: "Huna", rarity: "COMMON", level: 4, colors_to_find: 3 },
    { mask_id: "3", name: "Miru", rarity: "RARE", level: null, colors_to_find: 6 },
  ],
};

const render = (found: number, by: Known | null = "tahu", seen = look) =>
  renderToStaticMarkup(
    createElement(PackLookWords, { look: seen, by, found, onLook: () => {}, onChoose: () => {} }),
  );
/** What the player reads, one piece per element. */
const words = (markup: string) =>
  markup
    .split(/<[^>]*>/)
    .map((text) => text.trim().replace(/&#x27;/g, "'"))
    .filter(Boolean);

describe("PackLookWords", () => {
  it("says whose Akaku it is, and offers to look", () => {
    expect(words(render(0))).toEqual(["Tahu's Akaku can see into this pack.", "Look for me"]);
  });

  it("still offers it when nobody wears an Akaku anymore", () => {
    expect(words(render(0, null))).toEqual(["Look for me"]);
  });

  it("says there is one more, without naming the first yet", () => {
    expect(words(render(1))).toEqual(["One more in there.", "Look for me"]);
  });

  it("asks what to do once both are found", () => {
    expect(words(render(2))).toEqual([
      "Keep this pack?",
      "Huna, level 4",
      "3 colors to find",
      "Miru, new",
      "Keep it",
      "Swap it",
    ]);
  });

  it("says in a region which mask misses its color, and counts nothing", () => {
    const [huna, miru] = look.masks;
    const local: PackLook = {
      by: "tahu",
      masks: [{ ...huna, missing_color: null }, { ...miru, level: 3, missing_color: "blue" }],
    };
    expect(words(render(2, "tahu", local))).toEqual([
      "Keep this pack?",
      "Huna, level 4",
      "Miru, level 3",
      "Missing in blue",
      "Keep it",
      "Swap it",
    ]);
  });

  it("shows each mask's rarity by its color, like everywhere else", () => {
    const markup = render(2);
    expect(markup).toContain(RARITY_STYLES.COMMON.badge);
    expect(markup).toContain(RARITY_STYLES.RARE.badge);
  });
});
