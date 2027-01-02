import { readFileSync } from "node:fs";
import path from "node:path";
import { PNG } from "pngjs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Company } from "../app/components/Company";
import { Destination } from "../app/components/Destination";
import { IslandButton } from "../app/components/IslandButton";
import { IslandPlaces } from "../app/components/IslandMap";
import { RegionCard, WholeIslandCard } from "../app/components/RegionCard";
import type { ExploringState } from "../app/hooks/useExploring";
import { EXTENT, ISLAND_SIZE, NAME_SPOT, regionAt, slideFor } from "../app/lib/islandLayout";
import { CAST } from "../lib/company/cast";
import type { CompanyView } from "../lib/company/choices";
import { REGIONS, regionOf, type RegionKey } from "../lib/exploration/regions";
import { lacksColor, lacksSomething, regionView, showsIsland } from "../lib/exploration/view";
import { powerRows } from "../lib/powers";
import { masks as maskDefs } from "../lib/staticData";
import type { CharacterId, CollectionMask, CompanyMember, Scene, Worn } from "../lib/types";

const HAU = "1";
const KAUKAU = "2";
const HUNA = "7";
const RAU = "8";
const KOMAU = "10";
const RARES = ["1", "2", "3", "4", "5", "6"];
const COMMONS = ["7", "8", "9", "10", "11", "12"];

/** A mask in these colors, as /api/me sends it. */
const own = (mask_id: string, unlocked_colors: string[]): CollectionMask => {
  const def = maskDefs.find((m) => m.mask_id === mask_id)!;
  return {
    ...def,
    rarity: def.base_rarity,
    level: 1,
    essence: 0,
    owned_count: 1,
    unlocked_colors,
    equipped_color: unlocked_colors[0],
  };
};
const wears = (character: CharacterId, mask_id: string, color: string): CompanyMember => ({
  character,
  worn: { mask_id, color },
});
type View = CompanyView<CollectionMask>;
const view = (masks: CollectionMask[], company: CompanyMember[] = []): View => ({
  company: [{ character: "you", worn: null }, ...company],
  masks,
  unmet: [],
});
/** Everyone wears their own mask, as they do when they join. */
const EVERYONE = REGIONS.reduce<CompanyMember[]>(
  (all, { allies: { toa, turaga } }) => [
    ...all,
    wears(toa.id, toa.ownMaskId!, toa.color!),
    wears(turaga.id, turaga.ownMaskId!, turaga.color!),
  ],
  [],
);
/** So many blue Rares and periwinkle Commons, and everything else in gray. */
const gaWahi = (blue: number, periwinkle: number) => [
  ...RARES.map((id, i) => own(id, i < blue ? ["standard", "blue"] : ["standard"])),
  ...COMMONS.map((id, i) => own(id, i < periwinkle ? ["standard", "perriwinkle"] : ["standard"])),
];
const GA = regionOf("ga")!;
const TA = regionOf("ta")!;

const state = (over: Partial<ExploringState> = {}): ExploringState => ({
  shown: null,
  saved: over.shown ?? null,
  save: async () => true,
  saving: false,
  error: null,
  clearError: () => {},
  ...over,
});
const map = (of: View, over?: Partial<ExploringState>) =>
  renderToStaticMarkup(
    createElement(IslandPlaces, {
      view: of,
      exploring: state(over),
      open: null,
      onOpen: () => {},
    }),
  );
const card = (key: RegionKey, of: View, over?: Partial<ExploringState>) =>
  renderToStaticMarkup(
    createElement(RegionCard, {
      region: regionView(regionOf(key)!, of),
      exploring: state(over),
      onSave: () => {},
      onClose: () => {},
    }),
  );

const words = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
/** Everything a player can read or hear: the text, and the names of things. */
const readable = (html: string) =>
  [words(html), ...(html.match(/(aria-label|alt|title)="[^"]*"/g) ?? [])].join(" ");
const buttons = (html: string) => html.match(/<button[\s\S]*?<\/button>/g) ?? [];
const list = (html: string) => buttons(html).filter((button) => button.includes("aria-pressed"));
const maskPictures = (html: string) =>
  (html.match(/\ssrc="\/masks\/[^"]+/g) ?? []).map((src) => src.slice(' src="'.length));

describe("when the island can be explored", () => {
  const ally: Scene = { kind: "ally", keys: ["ally:onua"], characters: [] };
  const full: Scene = { kind: "full-power", keys: ["full:gali"], characters: ["gali"] };

  it("waits for the last alliance scene, and for nothing else", () => {
    expect(showsIsland(null, [])).toBe(false);
    // An older server leaves it out.
    expect(showsIsland(undefined, [])).toBe(false);
    expect(showsIsland({ region: null }, [ally])).toBe(false);
    expect(showsIsland({ region: null }, [full, ally])).toBe(false);
    expect(showsIsland({ region: null }, [full])).toBe(true);
    expect(showsIsland({ region: "ga" }, [])).toBe(true);
  });
});

describe("what the map knows of a region", () => {
  it("shows the first available tribal mask for each resident", () => {
    const { residents } = regionView(GA, view(gaWahi(1, 1), EVERYONE));
    expect(residents.map(({ character }) => character)).toEqual(["gali", "nokama"]);
    expect(residents.map(({ worn }) => worn)).toEqual([
      { mask_id: HAU, color: "blue" },
      { mask_id: HUNA, color: "perriwinkle" },
    ]);
  });

  it("has what each can wear, and never gray", () => {
    const { residents } = regionView(GA, view(gaWahi(2, 3)));
    const found = (ids: string[], color: string): Worn[] =>
      ids.map((mask_id) => ({ mask_id, color }));
    expect(residents[0].found).toEqual(found(["1", "2"], "blue"));
    expect(residents[1].found).toEqual(found(["7", "8", "9"], "perriwinkle"));
  });

  it("is complete for someone at six, not at their full power at four", () => {
    const complete = (blue: number, periwinkle: number) =>
      regionView(GA, view(gaWahi(blue, periwinkle))).residents.map((r) => r.complete);
    expect(complete(4, 5)).toEqual([false, false]);
    expect(complete(5, 6)).toEqual([false, true]);
    expect(complete(6, 5)).toEqual([true, false]);
  });

  it("is lit once both are", () => {
    const lit = (blue: number, periwinkle: number) =>
      regionView(GA, view(gaWahi(blue, periwinkle))).lit;
    expect([lit(6, 5), lit(5, 6), lit(6, 6)]).toEqual([false, false, true]);
  });

  it("doesn't change with a color from elsewhere, or with who wears what", () => {
    const usual = regionView(GA, view(gaWahi(5, 5), EVERYONE));
    const odd = gaWahi(5, 5).map((mask) =>
      mask.mask_id === HUNA || mask.mask_id === KOMAU
        ? { ...mask, unlocked_colors: [...mask.unlocked_colors, "blue"] }
        : mask,
    );
    expect(regionView(GA, view(odd, EVERYONE))).toEqual(usual);
    const changed = EVERYONE.map((m) =>
      m.character === "gali" ? wears("gali", HAU, "blue") : m,
    );
    const other = regionView(GA, view(gaWahi(5, 5), changed));
    expect(other.residents.map((r) => r.found)).toEqual(usual.residents.map((r) => r.found));
    expect(other.lit).toBe(usual.lit);
  });
});

describe("the button on Home", () => {
  it("says what it opens, and its picture is only for looking", () => {
    const html = renderToStaticMarkup(createElement(IslandButton, { onClick: () => {} }));
    expect(words(html)).toBe("Explore Mata Nui");
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).toMatch(/<img[^>]*alt=""/);
  });
});

describe("the map", () => {
  const ALL = view(gaWahi(2, 3), EVERYONE);

  it("offers the whole island and six regions, each by name", () => {
    const names = list(map(ALL)).map(words);
    expect(names).toEqual([
      "The whole island Discover masks of all colors Exploring now",
      "Ta-Wahi",
      "Ga-Wahi",
      "Le-Wahi",
      "Po-Wahi",
      "Ko-Wahi",
      "Onu-Wahi",
    ]);
  });

  it("says in words which one is chosen", () => {
    const pressed = (html: string) =>
      list(html).filter((button) => button.includes('aria-pressed="true"')).map(words);
    expect(pressed(map(ALL))).toEqual(["The whole island Discover masks of all colors Exploring now"]);
    const html = map(ALL, { shown: "ga" });
    expect(pressed(html)).toEqual(["Ga-Wahi Exploring now"]);
    expect(words(html).split("Exploring now")).toHaveLength(2);
  });

  it("outlines the chosen region and marks its name, and nothing on the whole island", () => {
    expect(map(ALL)).not.toMatch(/\/map\/\w+-edge\.png/);
    const html = map(ALL, { shown: "ga" });
    expect(html.match(/\/map\/\w+-edge\.png/g)).toEqual(["/map/ga-edge.png"]);
    expect(html.match(/data-chosen="true"/g)).toHaveLength(1);
  });

  it("has a picture that screen readers and the keyboard pass by", () => {
    const html = map(ALL, { shown: "ga" });
    const picture = html.match(/<div aria-hidden="true" data-part="island"[\s\S]*?<\/div>/)![0];
    expect(picture).toContain("/map/island.png");
    expect(picture).toContain("/map/sea.png");
    expect(picture).not.toMatch(/<button|<a |tabindex/i);
    (picture.match(/<img[^>]*>/g) ?? []).forEach((img) => expect(img).toContain('alt=""'));
    expect(buttons(html)).toHaveLength(7);
  });

  it("gives nothing away, for a player with a hidden color too", () => {
    // A companion's own mask and color, found.
    const companions = CAST.filter((c) => c.kind === "matoran");
    const hidden = companions.reduce(
      (masks, { ownMaskId, color }) =>
        masks.map((mask) =>
          mask.mask_id === ownMaskId
            ? { ...mask, unlocked_colors: [...mask.unlocked_colors, color!] }
            : mask,
        ),
      gaWahi(2, 3),
    );
    const of = view(hidden, EVERYONE);
    const html = [map(of), map(of, { shown: "ga" }), card("ga", of), card("ta", of)].join("");
    const text = readable(html);
    companions.forEach(({ name }) => expect(text).not.toContain(name));
    expect(text).not.toMatch(/%|\bof (6|six|12|twelve)\b|\d|missing|takua/i);
  });
});

describe("the whole island's card", () => {
  const whole = (over: Partial<ExploringState>) =>
    renderToStaticMarkup(
      createElement(WholeIslandCard, {
        exploring: state(over),
        onSave: () => {},
        onClose: () => {},
      }),
    );

  it("has a way back only from a region", () => {
    const named = (html: string) => buttons(html).map(words).filter(Boolean);
    expect(named(whole({ shown: "ga" }))).toEqual(["Back to the whole island"]);
    expect(words(whole({ shown: "ga" }))).toContain("The whole island Discover masks of all colors");
    expect(words(whole({ shown: "ga" }))).not.toContain("Exploring now");
    expect(named(whole({}))).toEqual([]);
    expect(words(whole({}))).toContain("Exploring now");
  });
});

describe("a region's card", () => {
  const html = card("ga", view(gaWahi(2, 3), EVERYONE));

  it("is a dialog of its own, so Tab goes to its buttons first", () => {
    expect(html).toMatch(/^<div[^>]*role="dialog"[^>]*aria-modal="true"/);
  });

  it("has both people and their colors, by name", () => {
    expect(words(html)).toMatch(/Ga-Wahi Water Gali Blue Nokama Periwinkle/);
  });

  it("says what exploring does there, in the approved words", () => {
    expect(words(html)).toContain(
      "Discover periwinkle Commons, and blue Rares. Gray masks can still be found.",
    );
    expect(words(html)).toContain("Masks you haven't found in these colors turn up more often here.");
    expect(words(html)).toContain("Found in blue and periwinkle");
    expect(words(card("ko", view(gaWahi(0, 0), EVERYONE)))).toContain(
      "Discover light gray Commons, and white Rares.",
    );
  });

  it("shows the masks found there, and only names those", () => {
    const found = html.slice(html.indexOf('data-part="found"'));
    expect(maskPictures(found)).toEqual([
      "/masks/1/blue.png",
      "/masks/2/blue.png",
      "/masks/7/perriwinkle.png",
      "/masks/8/perriwinkle.png",
      "/masks/9/perriwinkle.png",
    ]);
    const text = readable(html);
    const named = maskDefs.filter(({ name }) => text.includes(name)).map((m) => m.mask_id);
    expect(named.sort()).toEqual(["1", "2", "7", "8", "9"].sort());
  });

  it("has one button to explore, and none to leave", () => {
    expect(buttons(html).map(words).filter(Boolean)).toEqual(["Explore Ga-Wahi"]);
    expect(words(html)).not.toContain("Exploring now");
  });

  it("says that it's the one chosen now, and offers the way back", () => {
    const chosen = card("ga", view(gaWahi(2, 3), EVERYONE), { shown: "ga" });
    expect(words(chosen)).toContain("Exploring now");
    expect(buttons(chosen).map(words).filter(Boolean)).toEqual(["Back to the whole island"]);
  });

  it("keeps its button and its focus while the choice is saved", () => {
    const saving = card("ga", view([], EVERYONE), { shown: "ga", saved: null, saving: true });
    const [button] = buttons(saving).filter((b) => words(b) !== "");
    expect(words(button)).toBe("Explore Ga-Wahi");
    expect(button).toContain('aria-disabled="true"');
    expect(button).not.toContain('disabled=""');
  });

  it("says why it couldn't be saved", () => {
    const error = "There's a pack you've already looked into. Open it first, then you can travel.";
    expect(words(card("ga", view([], EVERYONE), { error }))).toContain(error);
  });
});

describe("the picture of the island", () => {
  const art = (name: string) =>
    PNG.sync.read(readFileSync(path.resolve(__dirname, `../public/map/${name}.png`)));
  const drawn = (name: string) => {
    const { width, height, data } = art(name);
    const cells: [number, number][] = [];
    for (let y = 0; y < height; y += 1) {
      for (let x = 0; x < width; x += 1) if (data[(y * width + x) * 4 + 3] > 0) cells.push([x, y]);
    }
    return cells;
  };

  it("has the size the page counts on", () => {
    const { width, height } = art("island");
    expect({ width, height }).toEqual(ISLAND_SIZE);
  });

  it("continues the water past every edge of the island and leaves clear space around it", () => {
    const { width, height } = art("sea");
    const pad = 14;
    expect(width).toBe(ISLAND_SIZE.width + 2 * pad);
    expect(height).toBe(ISLAND_SIZE.height + 2 * pad);
    const sea = drawn("sea");
    [width, height].forEach((size, axis) => {
      const cells = sea.map((cell) => cell[axis]);
      expect(Math.min(...cells)).toBeGreaterThan(0);
      expect(Math.min(...cells)).toBeLessThan(pad);
      expect(Math.max(...cells)).toBeGreaterThanOrEqual(size - pad);
      expect(Math.max(...cells)).toBeLessThan(size - 1);
    });
  });

  it.each(REGIONS.map(({ key }) => key))("knows where %s is", (key) => {
    const rows = drawn(`${key}-edge`).map(([, y]) => y);
    expect(EXTENT[key]).toEqual({ top: Math.min(...rows), bottom: Math.max(...rows) + 1 });
    expect(NAME_SPOT[key]).toBeDefined();
  });

  it("keeps the beach between Ga-Koro and the mainland inside Ga-Wahi’s outline", () => {
    const acrossBeach = drawn("ga-edge").filter(
      ([x, y]) => x >= 68 && x <= 76 && y >= 38 && y <= 50,
    );
    expect(acrossBeach).toEqual([]);
  });

  it("opens the region that was touched, and none out at sea", () => {
    // In the middle of each village.
    expect(regionAt(57, 34)).toBe("po");
    expect(regionAt(26, 43)).toBe("onu");
    expect(regionAt(35, 78)).toBe("ko");
    expect(regionAt(87, 39)).toBe("ga");
    expect(regionAt(84, 90)).toBe("ta");
    expect(regionAt(54, 116)).toBe("le");
    expect(regionAt(2, 2)).toBeNull();
    expect(regionAt(112, 148)).toBeNull();
  });

  it.each(REGIONS.map(({ key }) => key))("keeps what changes in %s inside that region", (key) => {
    const changed = ["toa", "turaga", "lit"].reduce<[number, number][]>(
      (cells, name) => [...cells, ...drawn(`${key}-${name}`)],
      [],
    );
    const elsewhere = changed.filter(([x, y]) => regionAt(x + 0.5, y + 0.5) !== key);
    // Here and there a light or a footprint reaches over the edge.
    expect(elsewhere.length / changed.length).toBeLessThan(0.05);
  });

  it("slides only as far as a card would cover the region", () => {
    const free = { top: 64, bottom: 400 };
    expect(slideFor({ top: 70, bottom: 200 }, free)).toBe(0);
    expect(slideFor({ top: 300, bottom: 480 }, free)).toBe(-80);
    // Too tall to fit: its top stays in view.
    expect(slideFor({ top: 100, bottom: 600 }, free)).toBe(-36);
    // Scrolled out of view at the top.
    expect(slideFor({ top: 10, bottom: 100 }, free)).toBe(54);
  });
});

describe("a choice that couldn't be saved", () => {
  const error = "There's a pack you've already looked into. Open it first, then you can travel.";

  it("says why on the map too, as its card may be closed by then", () => {
    expect(words(map(view([]), { error }))).toContain(error);
    expect(map(view([]), { error })).toContain('role="status"');
  });
});

describe("Ta-Wahi", () => {
  it("names its own two colors", () => {
    expect(regionView(TA, view([], EVERYONE)).residents.map((r) => r.character)).toEqual([
      "tahu",
      "vakama",
    ]);
    expect(words(card("ta", view([], EVERYONE)))).toContain(
      "Discover orange Commons, and red Rares.",
    );
  });
});

describe("the destination by your reflection", () => {
  const line = (key: RegionKey | null) =>
    renderToStaticMarkup(
      createElement(Company, {
        view: view([]),
        chronicler: true,
        wearing: null,
        error: null,
        onWear: async () => true,
        onDismissError: () => {},
        children: createElement(Destination, { region: regionOf(key), onOpen: () => {} }),
      }),
    );

  it("opens the map separately from the button that changes your mask", () => {
    const [destination = "", portrait] = buttons(line("ga"));
    expect(portrait).toContain('aria-label="Change mask, You, in your old mask, Chronicler"');
    expect(portrait).toContain('data-part="reflection"');
    expect(words(destination)).toBe("Exploring Ga-Wahi");
    expect(destination).toContain('aria-label="Exploring Ga-Wahi. Open the map of Mata Nui"');
    expect(destination).toContain('aria-haspopup="dialog"');
  });

  it("shows just the elemental sign for each region", () => {
    for (const { key } of REGIONS) {
      const [destination = ""] = buttons(line(key));
      expect(destination.match(/src="[^"]+"/g)).toEqual([`src="/story/signs/${key}.png"`]);
      expect(destination).toContain('alt=""');
    }
  });

  it("still offers the map when exploring the whole island", () => {
    const [destination = ""] = buttons(line(null));
    expect(words(destination)).toBe("Exploring Mata Nui");
    expect(destination).toContain('aria-label="Exploring Mata Nui. Open the map of Mata Nui"');
    expect(destination).toContain('aria-haspopup="dialog"');
    expect(destination).toContain("/story/island.png");
  });
});

describe("what's still missing in the region you explore", () => {
  const some = gaWahi(5, 6);
  const all = gaWahi(6, 6);

  it("is nothing on the whole island, or in a finished region", () => {
    expect(lacksSomething("ga", some)).toBe(true);
    expect(lacksSomething("ga", all)).toBe(false);
    expect(lacksSomething("ta", all)).toBe(true);
    expect(lacksSomething(null, some)).toBe(false);
  });

  it("can be the color of a mask you have", () => {
    // The sixth Rare is the one that's only gray.
    expect(lacksColor("ga", "6", some)).toBe(true);
    expect(lacksColor("ga", "5", some)).toBe(false);
    expect(lacksColor("ga", HUNA, some)).toBe(false);
    expect(lacksColor("ta", HUNA, some)).toBe(true);
    expect(lacksColor("ga", "6", all)).toBe(false);
    expect(lacksColor(null, "6", some)).toBe(false);
  });

  it("is never said of a new mask, of Vahi, or of a hidden color", () => {
    const without = some.filter(({ mask_id }) => mask_id !== "6");
    expect(lacksColor("ga", "6", without)).toBe(false);
    expect(lacksColor("ga", "13", [...some, own("13", ["gold"])])).toBe(false);
    // Blue is the color of Rares there, so a blue Huna still misses periwinkle.
    expect(lacksColor("ga", HUNA, [own(HUNA, ["standard", "blue"])])).toBe(true);
  });

  const colorVariants = (lacking?: boolean) => {
    const company = [wears("lewa", "3", "green"), wears("matau", "7", "lime")];
    const masks = [own("3", ["green"]), own("7", ["lime"])];
    return powerRows({ ...view(masks, company), lacking }).given.find(
      ({ power }) => power === "COLOR_VARIANTS",
    )?.meaning;
  };

  it("changes what Color variants says it does, only while there is something", () => {
    expect(colorVariants(true)).toBe("Missing masks in this region's colors turn up more often.");
    expect(colorVariants(false)).toBe("New colors turn up more often.");
    expect(colorVariants()).toBe("New colors turn up more often.");
  });
});

describe("a village that changes for good", () => {
  const layers = (html: string) =>
    (html.match(/\/map\/\w+-(toa|turaga|lit)\.png/g) ?? []).map((src) => src.slice(5, -4));
  /** What a screen reader adds to a region's name. */
  const told = (html: string, name: string) => {
    const choice = list(html).find((button) => words(button).startsWith(name))!;
    const id = choice.match(/aria-describedby="([^"]*)"/)?.[1];
    return id ? words(html.slice(html.indexOf(`id="${id}"`)).match(/>([^<]*)</)![1]) : null;
  };
  const GALI = "Gali is holding a wave still in the bay.";
  const NOKAMA = "Nokama's wall stands by the houses.";
  const LIT = "Every light in the village is on.";

  it("is as it always was at five masks each", () => {
    const html = map(view(gaWahi(5, 5), EVERYONE));
    expect(layers(html)).toEqual([]);
    expect(told(html, "Ga-Wahi")).toBeNull();
  });

  it("gets something of each person's at six", () => {
    const gali = map(view(gaWahi(6, 5), EVERYONE));
    expect(layers(gali)).toEqual(["ga-toa"]);
    expect(told(gali, "Ga-Wahi")).toBe(GALI);
    const nokama = map(view(gaWahi(5, 6), EVERYONE));
    expect(layers(nokama)).toEqual(["ga-turaga"]);
    expect(told(nokama, "Ga-Wahi")).toBe(NOKAMA);
  });

  it("is lit with both, and keeps what was there", () => {
    const html = map(view(gaWahi(6, 6), EVERYONE));
    expect(layers(html)).toEqual(["ga-lit", "ga-toa", "ga-turaga"]);
    expect(told(html, "Ga-Wahi")).toBe(`${GALI} ${NOKAMA} ${LIT}`);
    expect(told(html, "Ta-Wahi")).toBeNull();
    // The name of the button stays the region's.
    expect(list(html).map(words)).toContain("Ga-Wahi");
  });

  it("has words for everyone, and every village can be lit at once", () => {
    const everything = [...RARES, ...COMMONS].map((id) =>
      own(id, ["standard", ...REGIONS.map(({ colors }) => colors[RARES.includes(id) ? "RARE" : "COMMON"])]),
    );
    const html = map(view(everything, EVERYONE));
    expect(layers(html)).toHaveLength(18);
    // Word for word, as Noah approved them: the Toa's line, the Turaga's, then the lights'.
    expect(REGIONS.map(({ allies: { region } }) => [region, told(html, region)])).toEqual([
      ["Ta-Wahi", `Tahu's board lies ready beside the lava. Vakama's fire burns by the gate, without smoke. ${LIT}`],
      ["Ga-Wahi", `${GALI} ${NOKAMA} ${LIT}`],
      ["Le-Wahi", `Lewa has hung a swing between the treehouses. There's a lookout at the top of Matau's tree. ${LIT}`],
      ["Po-Wahi", `Pohatu's boulder has rolled to a stop. Onewa's carving stands by the gate. ${LIT}`],
      ["Ko-Wahi", `Two sets of footprints cross the snow, side by side. A star shines over Nuju's tower. ${LIT}`],
      ["Onu-Wahi", `Onua's tunnel is open. It's wide enough for two. Old things stand on Whenua's shelf. ${LIT}`],
    ]);
  });

  it("says on its card what its two masks give, only once it's finished", () => {
    const PAIR = "Rau and Kaukau give more protodermis when you find them again here.";
    const SEARCH = "Masks you haven't found in these colors turn up more often here.";
    const finished = words(card("ga", view(gaWahi(6, 6), EVERYONE)));
    expect(finished).toContain(PAIR);
    expect(finished).not.toContain(SEARCH);
    const unfinished = words(card("ga", view(gaWahi(6, 5), EVERYONE)));
    expect(unfinished).toContain(SEARCH);
    expect(unfinished).not.toMatch(/protodermis|again/);
  });
});
