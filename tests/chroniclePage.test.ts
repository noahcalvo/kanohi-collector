import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ChronicleClient } from "../app/chronicle/components/ChronicleClient";
import { CAST } from "../lib/company/cast";
import { masks as defs } from "../lib/staticData";
import { nextGoals } from "../lib/story/chronicle";
import { APPOINTED, PAGE, entryText, entryTitle } from "../lib/story/chronicleText";
import { CROSSING, REQUEST } from "../lib/story/ferry";
import type { CharacterId, CollectionMask, MePayload, WrittenEntry } from "../lib/types";

const own = (mask_id: string, colors: string[], level = 1): CollectionMask => {
  const def = defs.find((m) => m.mask_id === mask_id)!;
  return {
    mask_id,
    name: def.name,
    generation: def.generation,
    rarity: def.base_rarity,
    level,
    essence: 0,
    owned_count: 1,
    unlocked_colors: colors,
    equipped_color: colors[colors.length - 1],
    transparent: def.transparent,
    buff_type: def.buff_type,
    buff_base_value: def.buff_base_value,
    description: "",
    origin: "",
  };
};
const wears = (character: CharacterId, mask_id: string, color: string) => ({
  character,
  worn: { mask_id, color },
});
const you = { character: "you" as const, worn: null };
const page = (me: Partial<MePayload>) =>
  renderToStaticMarkup(
    createElement(ChronicleClient, {
      initialMe: {
        company: [you],
        scenes: [],
        chronicle: [],
        gifts: { waiting: [], opened: 0 },
        collection: [],
        ...me,
      } as unknown as MePayload,
    }),
  );
const words = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
const on = (key: string, reached_at: string | null): WrittenEntry => ({ key, reached_at });
/** Each of them is in there, one after the other. */
const inOrder = (text: string, parts: string[]) => {
  const places = parts.map((part) => text.indexOf(part));
  expect(places).not.toContain(-1);
  expect(places).toEqual([...places].sort((a, b) => a - b));
};

const tahu = {
  company: [you, wears("tahu", "1", "red")],
  collection: [own("1", ["red"]), own("7", ["orange", "tan"], 5)],
};

describe("the Chronicle's page", () => {
  it("tells what comes next, then the days, newest first, then the time before", () => {
    const text = words(
      page({
        ...tahu,
        chronicle: [
          on("level:7:5", "2027-02-02T12:00:00.000Z"),
          on("joined:tahu", "2027-01-09T12:00:00.000Z"),
          on("all-commons", null),
        ],
      }),
    );
    inOrder(text, [
      PAGE.intro,
      PAGE.next,
      "February 2, 2027",
      entryText("level:7:5"),
      entryTitle("level:7:5"),
      "January 9, 2027",
      entryText("joined:tahu"),
      entryTitle("joined:tahu"),
      PAGE.before,
      PAGE.beforeNote,
      entryText("all-commons"),
    ]);
  });

  it("puts every date in a time element, but not the time before", () => {
    const at = "2027-02-02T12:00:00.000Z";
    const html = page({ ...tahu, chronicle: [on("level:7:5", at), on("joined:tahu", null)] });
    expect(html.match(/<time/g)).toHaveLength(1);
    expect(html).toMatch(new RegExp(`<time dateTime="${at}"[^>]*>February 2, 2027</time>`));
  });

  it("shows the closest goals, and which of them the crab has a pack for", () => {
    const html = page(tahu);
    const goals = nextGoals({ company: tahu.company, masks: tahu.collection, unmet: [] });
    expect(goals).toHaveLength(3);
    inOrder(words(html), [PAGE.next, ...goals.map(({ key }) => entryTitle(key))]);
    const count = (line: string) => words(html).split(line).length - 1;
    expect(count(PAGE.pack)).toBe(goals.filter(({ gift }) => gift === "pack").length);
    expect(count(PAGE.better)).toBe(goals.filter(({ gift }) => gift === "better").length);
    expect(count(PAGE.pack) + count(PAGE.better)).toBeGreaterThan(0);
  });

  it("stops looking ahead once everything is reached", () => {
    const commons = ["orange", "perriwinkle", "lime", "tan", "light gray", "dark gray"];
    const rares = ["red", "blue", "green", "brown", "white", "black"];
    const everything = defs
      .filter((def) => def.base_rarity !== "MYTHIC")
      .map((def) => own(def.mask_id, def.base_rarity === "COMMON" ? commons : rares, 10));
    expect(words(page({ collection: everything }))).not.toContain(PAGE.next);
  });

  it("says so when there's nothing to read yet", () => {
    const text = words(page({}));
    expect(text).toContain(PAGE.empty);
    expect(words(page({ chronicle: [on("joined:tahu", null)] }))).not.toContain(PAGE.empty);
  });

  it("changes its byline when Nokama asks, and again when you've shown up", () => {
    const company = [you, wears("nokama", "8", "perriwinkle")];
    const collection = [own("8", ["perriwinkle"])];
    const byline = (me: Partial<MePayload>) => {
      const text = words(page({ company, collection, ...me }));
      return [PAGE.intro, PAGE.asked, PAGE.chronicler].filter((line) => text.includes(line));
    };
    const arriving = [
      { kind: "arrival" as const, keys: ["joined:nokama"], characters: ["nokama" as const] },
    ];
    expect(PAGE.asked).toBe("You were going to write it down anyway.");
    expect(byline({ scenes: arriving })).toEqual([PAGE.intro]);
    expect(words(page({ company, collection, scenes: arriving }))).not.toContain("Nokama");
    expect(byline({ appointed: null })).toEqual([PAGE.asked]);
    expect(byline({ appointed: "ferry" })).toEqual([PAGE.chronicler]);
    expect(byline({ appointed: "earlier" })).toEqual([PAGE.chronicler]);
  });

  it("keeps the title under the first ferry, for whoever earned it there", () => {
    const company = [you, wears("nokama", "8", "perriwinkle")];
    const chronicle = [on(CROSSING, null), on(REQUEST, null)];
    const read = (appointed: MePayload["appointed"]) => page({ company, chronicle, appointed });
    const lastLine = entryText(CROSSING).split("\n\n")[1];
    expect(words(read("ferry"))).toContain(`${lastLine} ${APPOINTED} The first ferry`);
    expect(read("ferry")).not.toMatch(/animate-(first-light|reveal-fade)/);
    expect(words(read("earlier"))).toContain(`${lastLine} The first ferry`);
  });

  it("prefers original portraits and colors over equipment and saved picks", () => {
    const html = page({
      ...tahu,
      company: [you, wears("tahu", "3", "red")],
      chronicle: [on("joined:tahu", null), on("level:7:5", null)],
    });
    expect(html).toContain("/masks/1/red.png");
    expect(html).not.toContain("/masks/7/tan.png");
    expect(html).toContain("/masks/7/orange.png");
  });

  it("draws a Turaga's full power in their original mask, whatever they wear now", () => {
    CAST.filter(({ kind }) => kind === "turaga").forEach(({ id, color, ownMaskId }) => {
      const other = ownMaskId === "9" ? "10" : "9";
      const company = [you, wears(id, other, color!)];
      const look = color!.replace(/ /g, "-");
      const drawn = (key: string) => {
        const html = page({
          company,
          collection: [own(other, [color!]), own(ownMaskId!, [color!])],
          chronicle: [on(key, null)],
        });
        const entry = html.slice(html.indexOf(PAGE.before));
        // The plain mask is only the shape its light is cut to.
        const files = entry.match(/\/masks\/\d+\/[^"]+?\.png/g) ?? [];
        return files.filter((file) => !file.endsWith("/standard.png"));
      };
      expect(drawn(`full:${id}`)).toEqual([`/masks/${ownMaskId}/${look}.png`]);
      expect(drawn(`joined:${id}`)).toEqual([`/masks/${ownMaskId}/${look}.png`]);
    });
  });

  it("falls back when the original is missing for full power entries and goals", () => {
    const toa = page({ company: [you, wears("tahu", "3", "red")], chronicle: [on("full:tahu", null)] });
    expect(toa).toContain("/masks/3/red.png");
    expect(toa).not.toContain("/masks/1/red.png");

    const goal = page({
      company: [you, wears("vakama", "9", "orange")],
      collection: [own("9", ["orange"])],
    });
    expect(words(goal)).toContain(entryTitle("full:vakama"));
    expect(goal).toContain("/masks/9/orange.png");
    expect(goal).not.toContain("/masks/7/orange.png");
  });

  it("tells a memory under its title and day, with your head in the old mask", () => {
    const html = page({
      company: [you],
      chronicle: [on("memory:starfish", "2027-02-02T12:00:00.000Z")],
    });
    inOrder(words(html), [
      "February 2, 2027",
      ...entryText("memory:starfish").split("\n\n"),
      "The starfish",
    ]);
    expect(html).toContain("/masks/6/perriwinkle.png");
    // The small crab among the goals is another matter.
    expect(html).not.toContain("h-24 w-24");
  });

  it("draws the crab next to Naming day", () => {
    const html = page({ company: [you], chronicle: [on("memory:naming-day", null)] });
    expect(words(html)).toContain(`${entryText("memory:naming-day").split("\n\n")[2]} Naming day`);
    expect(html).toContain("/crab/crab.png");
    // Every picture is kept to its column unless told otherwise, which would squash the crab.
    const crab = html.match(/<img[^>]*>/g)!.filter((img) => img.includes("h-24 w-24"));
    expect(crab).toHaveLength(1);
    expect(crab[0]).toContain("/crab/crab.png");
    expect(crab[0]).toContain("max-w-none");
    expect(html).not.toContain("/masks/6/perriwinkle.png");
  });

  it("leaves out moments from a newer version", () => {
    const known = on("joined:tahu", null);
    const unknown = [on("newer:thing", null), on("joined:someone-new", null)];
    expect(page({ ...tahu, chronicle: [...unknown, known] })).toBe(page({ ...tahu, chronicle: [known] }));
  });

  it("doesn't say which masks are still missing", () => {
    const html = page({ company: [you], collection: [own("7", ["orange"]), own("8", ["lime"])] });
    expect(words(html)).toContain("2 of 6 found");
    expect(html).not.toMatch(/Mahiki|Komau|Ruru|Matatu/);
  });
});
