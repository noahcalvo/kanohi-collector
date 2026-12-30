import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FavoriteControl } from "../app/collection/components/FavoriteControl";
import { MaskDetails } from "../app/collection/components/MaskDetails";
import { MaskStrip } from "../app/collection/components/MaskStrip";
import type { Favorites } from "../lib/favorites";
import { masks as maskDefs } from "../lib/staticData";
import type { CollectionMask } from "../lib/types";

const HAU = "1";
const KAUKAU = "2";
const HUNA = "7";
const RURU = "11";
const VAHI = "13";
const NONE: Favorites = { common: null, rare: null };

const mask = (id: string, level = 1): CollectionMask => {
  const def = maskDefs.find((m) => m.mask_id === id)!;
  return {
    ...def,
    rarity: def.base_rarity,
    level,
    essence: 0,
    owned_count: 1,
    unlocked_colors: ["standard"],
    equipped_color: "standard",
  };
};
const words = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
const control = (id: string, favorites: Favorites | null, searching = true) =>
  renderToStaticMarkup(
    createElement(FavoriteControl, {
      mask: mask(id),
      favorites,
      searching,
      busy: false,
      onChange: () => {},
    }),
  );

describe("the favorite control", () => {
  it("isn't there before the memory, or for Vahi", () => {
    expect(control(HAU, null)).toBe("");
    expect(control(VAHI, NONE)).toBe("");
  });

  it("offers to make a mask a favorite", () => {
    const html = control(HAU, NONE);
    expect(words(html)).toBe("Make it a favorite");
    expect(html).toContain('aria-pressed="false"');
  });

  it("names the one of the same rarity that it takes the place of", () => {
    expect(words(control(RURU, { common: HUNA, rare: HAU }))).toBe(
      "Make it a favorite It takes the place of your Huna.",
    );
    // The other rarity has its own.
    expect(words(control(RURU, { common: null, rare: HAU }))).toBe("Make it a favorite");
  });

  it("says that a mask is a favorite, and how to undo it", () => {
    const html = control(HUNA, { common: HUNA, rare: HAU });
    expect(words(html)).toBe("Favorite mask You find many more of these. Tap to undo.");
    expect(html).toContain('aria-pressed="true"');
  });

  it("says why it does nothing while nobody searches", () => {
    expect(words(control(HUNA, { common: HUNA, rare: null }, false))).toBe(
      "Favorite mask Nobody is wearing a Ruru or a Kaukau, so nobody is looking for it.",
    );
    expect(words(control(RURU, { common: HUNA, rare: null }, false))).toBe(
      "Make it a favorite It takes the place of your Huna.",
    );
  });
});

describe("the strip of masks", () => {
  const strip = (favorites: Favorites | null) =>
    renderToStaticMarkup(
      createElement(MaskStrip, {
        masks: [mask(HAU), mask(HUNA)],
        toDiscover: 0,
        pickedId: HAU,
        favorites,
        colorOf: (m: CollectionMask) => m.equipped_color,
        onPick: () => {},
      }),
    );
  const HEART = 'fill="#e23b57"';

  it("puts a heart on a favorite, and says so", () => {
    const html = strip({ common: HUNA, rare: null });
    expect(html).toContain('aria-label="Huna, level 1, found in gray, a favorite"');
    expect(html).toContain('aria-label="Hau, level 1, found in gray"');
    expect(html.split(HEART)).toHaveLength(2);
  });

  it("has none without favorites", () => {
    expect(strip(NONE)).not.toContain(HEART);
    expect(strip(null)).toBe(strip(NONE));
  });
});

describe("a mask's details", () => {
  const details = (shown: CollectionMask, favorites: Favorites | null) =>
    words(
      renderToStaticMarkup(
        createElement(MaskDetails, {
          mask: shown,
          color: "standard",
          pickable: [shown],
          wornBy: "",
          bearerMet: false,
          onChangeColor: () => {},
          busy: false,
          favorites,
          searching: true,
          savingFavorite: false,
          onChangeFavorite: () => {},
        }),
      ),
    );

  it("tell of Discovery until the memory has been seen", () => {
    const text = details(mask(KAUKAU), null);
    expect(text).toContain(
      "Discovery +10.0% discovery Increases chance of discovering new masks you don't own",
    );
    expect(text).toContain("Great Mask of Water Breathing with discovery boost");
    expect(text).not.toMatch(/favorite/i);
  });

  it.each([
    [KAUKAU, 1, "+67%", "Great Mask of Water Breathing"],
    [KAUKAU, 5, "+333%", "Great Mask of Water Breathing"],
    [RURU, 1, "+25%", "Noble Mask of Night Vision"],
  ])("tell of favorite masks once it has: %s at level %i", (id, level, value, name) => {
    const text = details(mask(id, level), NONE);
    expect(text).toContain(
      `Favorite masks ${value} favorites Increases chance of finding your favorite masks`,
    );
    expect(text).toContain(`${name}, finding more of your favorite masks.`);
    expect(text).not.toMatch(/discover/i);
  });

  it("stay as they are for every other mask", () => {
    expect(details(mask(HAU), NONE).replace(" Make it a favorite", "")).toBe(details(mask(HAU), null));
  });
});
