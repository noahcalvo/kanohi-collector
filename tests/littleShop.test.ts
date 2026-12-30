import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FavoriteHeart } from "../app/components/FavoriteHeart";
import { Choosing, FullShelf, Kept, LittleShop } from "../app/components/LittleShop";
import { MemoryScene } from "../app/components/MemoryScene";
import { SceneQueue } from "../app/components/SceneQueue";
import { SHELF_FULL_MS, Shelves } from "../app/components/Shelf";
import { LITTLE_SHOP, NO_FAVORITES, someoneSearches, togglePick, type Favorites } from "../lib/favorites";
import { masks as maskDefs } from "../lib/staticData";
import { SHOP, notForSale, nowFavorites } from "../lib/story/littleShop";
import type { CharacterId, CollectionMask, CompanyMember } from "../lib/types";

const HAU = "1";
const KAUKAU = "2";
const HUNA = "7";
const RURU = "11";
const VAHI = "13";
const GREAT = ["Hau", "Kaukau", "Miru", "Kakama", "Akaku", "Pakari"];
const NOBLE = ["Huna", "Rau", "Mahiki", "Komau", "Ruru", "Matatu"];

const nothing = () => {};
const words = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
const colorOf = (id: string) => ({ [HAU]: "red", [HUNA]: "orange" })[id] ?? "standard";

/** Everything there is, Vahi too, and not in the order of the catalogue. */
const masks: CollectionMask[] = maskDefs
  .map((def) => ({
    ...def,
    rarity: def.base_rarity,
    level: 1,
    essence: 0,
    owned_count: 1,
    unlocked_colors: ["standard", colorOf(def.mask_id)],
    equipped_color: colorOf(def.mask_id),
  }))
  .reverse();
const wears = (character: CharacterId, mask_id: string | null): CompanyMember => ({
  character,
  worn: mask_id ? { mask_id, color: "standard" } : null,
});

/** The masks, in the order they're on the page. */
const pictures = (html: string) =>
  Array.from(html.matchAll(/<img[^>]*src="\/masks\/(\d+)\/([a-z-]+)\.png"/g), ([, id, color]) => ({
    id,
    color,
  }));

describe("the words", () => {
  it("are about one mask or two", () => {
    expect(notForSale(["Huna", "Hau"])).toBe("Huna and Hau are not for sale.");
    expect(notForSale(["Huna"])).toBe("Huna is not for sale.");
    expect(nowFavorites(["Huna", "Hau"])).toBe(
      "Huna and Hau are your favorite masks now. While someone wears a Ruru or a Kaukau, you'll find many more of them.",
    );
    expect(nowFavorites(["Huna"])).toBe(
      "Huna is your favorite mask now. While someone wears a Ruru or a Kaukau, you'll find many more of it.",
    );
  });
});

describe("the shelves", () => {
  const shelves = (more: Partial<Parameters<typeof Shelves>[0]> = {}) =>
    renderToStaticMarkup(createElement(Shelves, { masks, filling: true, calm: false, ...more }));

  it("have the Great Masks above and the Noble ones below, in their colors, without Vahi", () => {
    const shown = pictures(shelves());
    expect(shown.map(({ id }) => id)).toEqual(
      ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12"],
    );
    expect(shown.find(({ id }) => id === HAU)?.color).toBe("red");
    expect(shown.find(({ id }) => id === HUNA)?.color).toBe("orange");
    expect(shown.some(({ id }) => id === VAHI)).toBe(false);
  });

  it("fill one after another, the lower one first, and are full 650 ms after the last", () => {
    const at = Array.from(shelves().matchAll(/animate-\[set-down[^>]*--at:(\d+)ms/g), ([, ms]) =>
      Number(ms),
    );
    expect(at).toHaveLength(12);
    expect(at.slice(6)).toEqual([500, 690, 880, 1070, 1260, 1450]);
    expect(at.slice(0, 6)).toEqual([1640, 1830, 2020, 2210, 2400, 2590]);
    expect(SHELF_FULL_MS).toBe(2590 + 650);
  });

  it("hold still once they're full, and with reduced motion", () => {
    expect(shelves()).toContain("shelf-light");
    [shelves({ filling: false }), shelves({ calm: true })].forEach((html) => {
      expect(html).not.toContain("animate-");
      expect(pictures(html)).toHaveLength(12);
    });
  });

  it("are two groups of buttons when there's something to pick", () => {
    const html = shelves({
      filling: false,
      picked: { common: HUNA, rare: null },
      onPick: nothing,
    });
    const groups = html.split('role="group"').slice(1);
    expect(groups).toHaveLength(2);
    expect(groups[0]).toMatch(/^ aria-label="Great Masks"/);
    expect(groups[1]).toMatch(/^ aria-label="Noble Masks"/);
    const buttons = groups.map((group) =>
      Array.from(group.matchAll(/<button([^>]*)>/g), ([, attributes]) => ({
        name: /aria-label="([^"]*)"/.exec(attributes)?.[1],
        pressed: /aria-pressed="([^"]*)"/.exec(attributes)?.[1],
      })),
    );
    expect(buttons[0]).toEqual(GREAT.map((name) => ({ name, pressed: "false" })));
    expect(buttons[1]).toEqual(NOBLE.map((name) => ({ name, pressed: String(name === "Huna") })));
    // One heart, on the one that's picked.
    expect(html.match(/<svg/g)).toHaveLength(1);
    expect(shelves()).not.toContain("<button");
  });
});

describe("the heart", () => {
  it("is only a picture, red or empty", () => {
    const heart = (empty?: boolean) => renderToStaticMarkup(createElement(FavoriteHeart, { empty }));
    expect(heart()).toContain('aria-hidden="true"');
    expect(heart()).toContain("#e23b57");
    expect(heart(true)).not.toContain("#e23b57");
  });
});

describe("picking", () => {
  it("takes one of each rarity, and a second press puts it back", () => {
    const pick = (picked: Favorites, id: string) =>
      togglePick(picked, masks.find(({ mask_id }) => mask_id === id)!);
    const huna = pick(NO_FAVORITES, HUNA);
    expect(huna).toEqual({ common: HUNA, rare: null });
    const both = pick(huna, HAU);
    expect(both).toEqual({ common: HUNA, rare: HAU });
    expect(pick(both, KAUKAU)).toEqual({ common: HUNA, rare: KAUKAU });
    expect(pick(both, HAU)).toEqual(huna);
    expect(pick(both, VAHI)).toEqual(both);
  });
});

describe("whether someone looks for favorites", () => {
  it("is so while anyone but a companion wears a Ruru or a Kaukau", () => {
    expect(someoneSearches([wears("you", null), wears("tahu", HAU)])).toBe(false);
    expect(someoneSearches([wears("you", RURU)])).toBe(true);
    expect(someoneSearches([wears("gali", KAUKAU)])).toBe(true);
    // Their power is their own, whatever mask it's in.
    expect(someoneSearches([wears("onepu", RURU)])).toBe(false);
  });
});

describe("the scene", () => {
  const page = { more: true, onDone: nothing, onSkip: nothing };
  const favorites = {
    shown: NO_FAVORITES,
    save: async () => true,
    saving: false,
    error: null as string | null,
    clearError: nothing,
  };
  const shopWith = (company: CompanyMember[]) => ({
    masks,
    view: { company, masks, unmet: [] },
    onWear: async () => true,
    wearing: null,
    wearError: null,
    favorites,
  });

  it("begins just like every other memory", () => {
    const memory = renderToStaticMarkup(
      createElement(MemoryScene, { sceneKey: LITTLE_SHOP, calm: false, ...page }),
    );
    const shop = shopWith([]);
    expect(renderToStaticMarkup(createElement(LittleShop, { calm: false, ...shop, ...page }))).toBe(
      memory,
    );
  });

  it("is told with or without a shop, as the tutorial has none", () => {
    const queue = (shop?: ReturnType<typeof shopWith>) =>
      words(
        renderToStaticMarkup(
          createElement(SceneQueue, {
            scene: { kind: "memory", keys: [LITTLE_SHOP], characters: [] },
            company: [],
            shop,
            ...page,
          }),
        ),
      );
    expect(queue()).toContain("You'd rather keep most of them. The little shop Continue");
    expect(queue(shopWith([]))).toBe(queue());
  });

  const full = (calm: boolean) =>
    renderToStaticMarkup(createElement(FullShelf, { masks, calm, onDone: nothing, loaded: true }));

  it("celebrates once the shelf is full", () => {
    const html = full(false);
    expect(html).toMatch(/role="dialog"[^>]*aria-label="The little shop"/);
    expect(words(html)).toBe(`${SHOP.full.title} ${SHOP.full.line} Continue`);
    const fades = Array.from(html.matchAll(/animate-reveal-fade[^>]*?--at:(\d+)ms/g), ([, ms]) =>
      Number(ms),
    );
    expect(fades).toEqual([SHELF_FULL_MS + 100, SHELF_FULL_MS + 1100, SHELF_FULL_MS + 2300]);
    expect(html.match(/animate-burst/g)).toHaveLength(60);
  });

  it("has nothing that moves, bursts or shines with reduced motion", () => {
    const html = full(true);
    expect(pictures(html)).toHaveLength(12);
    ["animate-[set-down", "shelf-hop", "shelf-light", "animate-burst"].forEach((motion) =>
      expect(html).not.toContain(motion),
    );
  });

  const choosing = (picked: Favorites, more: Partial<typeof favorites> = {}) =>
    renderToStaticMarkup(
      createElement(Choosing, {
        masks,
        calm: false,
        loaded: true,
        picked,
        onPick: nothing,
        favorites: { ...favorites, ...more },
        onKept: nothing,
        onLater: nothing,
      }),
    );
  const mainButton = (html: string) => /<button[^>]*button-primary[^>]*>[^<]*/.exec(html)![0];

  it("asks which ones you'd never sell, and one is enough", () => {
    const none = choosing(NO_FAVORITES);
    expect(none).toMatch(/role="dialog"[^>]*aria-label="The little shop"/);
    expect(words(none)).toBe(
      "Which ones would you never sell? Pick one from each shelf. Keep these Decide later",
    );
    expect(mainButton(none)).toContain('aria-disabled="true"');

    const one = choosing({ common: null, rare: HAU });
    expect(words(one)).toContain("Hau is not for sale. Keep this one Decide later");
    expect(mainButton(one)).not.toContain('aria-disabled="');

    const two = choosing({ common: HUNA, rare: HAU });
    expect(words(two)).toContain("Huna and Hau are not for sale. Keep these Decide later");
  });

  it("waits while it's saved, and keeps the picks if it can't be", () => {
    const picked = { common: HUNA, rare: HAU };
    expect(mainButton(choosing(picked, { saving: true }))).toContain('aria-disabled="true"');
    const failed = choosing(picked, { error: "Couldn't connect." });
    expect(words(failed)).toMatch(/Keep these Decide later Couldn't connect\.$/);
    expect(mainButton(failed)).not.toContain('aria-disabled="');
    expect(failed.match(/aria-pressed="true"/g)).toHaveLength(2);
  });

  const kept = (favoriteMasks: Favorites, company: CompanyMember[], wearError: string | null = null) =>
    renderToStaticMarkup(
      createElement(Kept, {
        ...shopWith(company),
        wearError,
        loaded: true,
        kept: favoriteMasks,
        onDone: nothing,
      }),
    );

  it("ends with what your favorites do from now on", () => {
    const html = kept({ common: HUNA, rare: HAU }, [wears("you", RURU)]);
    expect(html).toMatch(/role="dialog"[^>]*aria-label="The little shop"/);
    expect(words(html)).toBe(
      [...SHOP.after, nowFavorites(["Huna", "Hau"]), SHOP.change, "Continue"].join(" "),
    );
    expect(pictures(html)).toEqual([
      { id: HUNA, color: "orange" },
      { id: HAU, color: "red" },
    ]);
    expect(html.match(/<svg/g)).toHaveLength(2);
  });

  it("asks who wears the two masks if nobody does", () => {
    const html = kept({ common: HUNA, rare: null }, [wears("you", null)], "It didn't fit.");
    expect(words(html)).toContain(
      "Nobody is wearing one yet. Who wears the Kaukau? Who wears the Ruru? It didn't fit. Continue",
    );
    expect(words(html)).toContain(nowFavorites(["Huna"]));
  });
});
