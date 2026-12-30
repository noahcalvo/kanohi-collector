import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FirstFriend } from "../app/components/FirstFriend";
import { FullPowerCard } from "../app/components/FullPowerCard";
import { SceneQueue } from "../app/components/SceneQueue";
import { CAST } from "../lib/company/cast";
import {
  APPOINTED,
  CRAB,
  PAGE,
  crabLine,
  entryText,
  entryTitle,
  giftFor,
  goalLine,
} from "../lib/story/chronicleText";
import { ENTRIES } from "../lib/story/entries";
import { CROSSING, FERRY, REQUEST } from "../lib/story/ferry";
import { lessonText } from "../lib/story/lessons";
import { ALLIES } from "../lib/story/milestones";
import { ARRIVALS, FULL_POWER, GATHERING, PATH, joinedLine } from "../lib/story/text";
import type { CharacterId, CompanyMember, Scene } from "../lib/types";

type Friend = Exclude<CharacterId, "you">;
const friends = CAST.map((c) => c.id).filter((id): id is Friend => id !== "you");
const trusted = CAST.filter((c) => c.kind === "toa" || c.kind === "turaga");
const shown = ENTRIES.map((e) => e.key).filter((key) => key !== "light" && !/^golden:/.test(key));
const crabLines = Array.from({ length: 12 }, (_, opened) => crabLine(opened));
const words = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();

describe("the story's words", () => {
  it("has an arrival for everyone but you, and a full power line for each Toa and Turaga", () => {
    expect(Object.keys(ARRIVALS).sort()).toEqual([...friends].sort());
    expect(Object.keys(FULL_POWER).sort()).toEqual(trusted.map((c) => c.id).sort());
    [...Object.values(ARRIVALS), ...Object.values(FULL_POWER)].forEach((text) =>
      expect(text.trim().length).toBeGreaterThan(20),
    );
    trusted.forEach(({ id, name }) =>
      expect(FULL_POWER[id as keyof typeof FULL_POWER]).toContain(name),
    );
  });

  it("never says who you might be, or what comes later", () => {
    [
      ...Object.values(ARRIVALS),
      ...Object.values(FULL_POWER),
      GATHERING,
      ...shown.map(entryText),
      ...crabLines,
      ...Object.values(CRAB).filter((line): line is string => typeof line === "string"),
      ...Object.values(PAGE),
      ...FERRY.map(entryText),
      ...FERRY.map(entryTitle),
      APPOINTED,
      PATH,
      ...Object.values(lessonText).map((line) => (typeof line === "string" ? line : "")),
    ].forEach((text) =>
      expect(text).not.toMatch(/Takua|Takanuva|Jaller|Pewku|Pakari|Golden|Toa of Light/i),
    );
  });

  it("says who joined", () => {
    expect(joinedLine(["tahu"])).toBe("Tahu has joined you.");
    expect(joinedLine(friends)).toBe("15 friends have joined you.");
  });
});

describe("the Chronicle's words", () => {
  const goal = (key: string, have: number) => {
    const { gift, progress } = ENTRIES.find((e) => e.key === key)!;
    return goalLine({ key, gift, progress: { have, need: progress([]).need } });
  };

  it("has a title and a text for everything the page can show, all different", () => {
    expect(shown).toHaveLength(89);
    [entryTitle, entryText].forEach((of) => {
      expect(new Set(shown.map(of)).size).toBe(89);
      shown.forEach((key) => expect(of(key).trim().length).toBeGreaterThan(8));
    });
  });

  it("names an entry after what happened", () => {
    expect(entryTitle("joined:tahu")).toBe("Tahu joined you");
    expect(entryTitle("full:nokama")).toBe("Nokama's full power");
    expect(entryTitle("level:7:7")).toBe("Huna, level 7");
    expect(entryTitle("colors:7")).toBe("Huna in every color");
    expect(entryTitle("all-commons")).toBe("All six Commons");
    expect(entryTitle("all-rares")).toBe("All six Rares");
  });

  it("tells both mornings at the ferry", () => {
    expect(FERRY.map(entryTitle)).toEqual(["The ferry", "The first ferry"]);
    expect(entryText(REQUEST).split("\n\n")).toEqual([
      "You've drawn the little ferry six times, once for each trip across the bay. Nokama turns the page sideways to get a better look at the passengers.",
      `"I'll be away tomorrow," she says. "Will you draw the first crossing for me?"`,
      `"I might be somewhere else tomorrow."`,
    ]);
    expect(entryText(CROSSING).split("\n\n")).toEqual([
      "In the morning, the little ferry is still tied up at the landing.",
      "By the time the first passenger arrives, you've drawn the ferryman asleep, his breakfast going cold, and the bird that's been helping itself.",
    ]);
  });

  it("tells arrivals and full power again, as they were", () => {
    expect(entryText("joined:tahu")).toBe(ARRIVALS.tahu);
    expect(entryText("full:tahu")).toBe(FULL_POWER.tahu);
  });

  it("names no friend in the story of a mask, as the player may not have met them", () => {
    const names = new RegExp(friends.map((id) => CAST.find((c) => c.id === id)!.name).join("|"));
    [...shown.filter((key) => !/^(joined|full):/.test(key)).map(entryText), ...crabLines].forEach(
      (text) => expect(text).not.toMatch(names),
    );
  });

  it("says how far along you are, without rounding a level up", () => {
    expect(goal("full:tahu", 2)).toBe("Red Rares 2 of 4");
    expect(goal("level:7:7", 6.5)).toBe("Level 6 now");
    expect(goal("colors:7", 4)).toBe("4 of 6 colors");
    expect(goal("all-rares", 3)).toBe("3 of 6 found");
  });

  it("says what a gift is for", () => {
    expect(giftFor("level:7:5")).toBe("For your Huna at level 5");
    expect(giftFor("colors:7")).toBe("For your Huna in every color");
    expect(giftFor("all-commons")).toBe("For all six Commons");
    expect(giftFor("ferry:crossing")).toBe("For drawing the ferry for Nokama");
    expect(CRAB.more(3)).toBe("3 more after this one");
  });

  it("introduces the crab once, then goes around the other lines", () => {
    expect(new Set(crabLines).size).toBe(12);
    expect(crabLine(12)).toBe(crabLine(1));
    Array.from({ length: 61 }, (_, i) => crabLine(i + 1)).forEach((line) =>
      expect(line).not.toBe(crabLine(0)),
    );
  });
});

describe("a scene", () => {
  const company: CompanyMember[] = [
    { character: "you", worn: null },
    { character: "tahu", worn: { mask_id: "1", color: "red" } },
    { character: "gali", worn: { mask_id: "2", color: "blue" } },
  ];
  const arrival: Scene = { kind: "arrival", keys: ["joined:tahu"], characters: ["tahu"] };
  const queue = (scene: Scene | null, more = false) =>
    renderToStaticMarkup(
      createElement(SceneQueue, { scene, more, company, onDone: () => {}, onSkip: () => {} }),
    );

  it("tells the arrival, then who joined, in a dialog named after it", () => {
    const html = queue(arrival);
    expect(html).toContain('role="dialog"');
    expect(words(html)).toContain(`${ARRIVALS.tahu} Tahu has joined you. Continue`);
    expect(html).toContain("/masks/1/red.png");
  });

  it("tells a companion's arrival the same way", () => {
    const html = queue({ kind: "arrival", keys: ["joined:jaller"], characters: ["jaller"] });
    expect(words(html)).toContain(`${ARRIVALS.jaller} Jaller has joined you. Continue`);
  });

  it("offers to skip only while others wait", () => {
    expect(words(queue(arrival))).not.toContain("Skip");
    expect(words(queue(arrival, true))).toContain("Skip");
  });

  it("brings everyone at once when they were here all along", () => {
    const html = queue({ kind: "gathering", keys: [], characters: ["tahu", "gali"] });
    expect(words(html)).toContain(`${GATHERING} 2 friends have joined you.`);
    expect(html.match(/data-part="head"/g)).toHaveLength(2);
  });

  it("leaves the title to the ferry, whoever arrives", () => {
    const nokama: Scene = { kind: "arrival", keys: ["joined:nokama"], characters: ["nokama"] };
    const everyone: Scene = { kind: "gathering", keys: [], characters: ["tahu", "nokama"] };
    expect(words(queue(nokama))).toContain("Nokama has joined you. Continue");
    [nokama, everyone].forEach((scene) => expect(queue(scene)).not.toContain("Chronicler"));
  });

  it("doesn't name anyone to a screen reader before they've introduced themselves", () => {
    const html = queue(arrival);
    expect(html).toContain('aria-label="Someone in the mist"');
    expect(html).toMatch(/<h2 aria-hidden="true"[^>]*>Tahu has joined you\.<\/h2>/);
    expect(html).toMatch(/role="status"[^>]*><\/p>/);
  });

  it("starts the first one on the path from the beach", () => {
    const html = renderToStaticMarkup(
      createElement(SceneQueue, {
        scene: arrival,
        more: false,
        company,
        fromTheBeach: true,
        onDone: () => {},
        onSkip: () => {},
      }),
    );
    // Nobody is there yet, and nothing says who it will be.
    expect(words(html)).toBe(PATH);
    expect(html).not.toContain("/masks/");
    expect(queue(arrival)).not.toContain(PATH);
  });

  it("brings the first friend with their eyes lit and their mask still off", () => {
    const html = renderToStaticMarkup(
      createElement(FirstFriend, {
        character: "tahu",
        worn: { mask_id: "1", color: "red" },
        masked: false,
        fast: false,
      }),
    );
    expect(html).toMatch(/data-part="mask"[^>]*style="opacity:0"/);
    expect(html).toMatch(/data-part="eyes"[^>]*opacity:1"/);
    // Everyone after them wears theirs from the start.
    expect(queue(arrival)).not.toMatch(/data-part="mask"[^>]*style="opacity:0"/);
  });

  it("is nothing when nobody waits", () => {
    expect(queue(null)).toBe("");
  });

  it("thanks you on Home for a friend's full power", () => {
    const scene: Scene = { kind: "full-power", keys: ["full:gali"], characters: ["gali"] };
    const html = renderToStaticMarkup(
      createElement(FullPowerCard, { scene, company, onDismiss: () => {} }),
    );
    expect(words(html)).toContain(`${FULL_POWER.gali} Gali now gives full power`);
  });

  it.each(ALLIES)("gives you the title of $region, with its sign and its name", ({ key, region, title }) => {
    const html = queue({ kind: "ally", keys: [key], characters: [] });
    expect(html).toContain('role="dialog"');
    expect(words(html)).toBe(`${region} ${title} Continue`);
    expect(html).toContain("/story/signs/");
    expect(entryTitle(key)).toBe(region);
    expect(entryText(key)).toBe(title);
  });

  it("tells a memory in a dialog named after it, with you in your old mask", () => {
    const html = renderToStaticMarkup(
      createElement(SceneQueue, {
        scene: { kind: "memory", keys: ["memory:starfish"], characters: [] },
        more: false,
        company: [{ character: "you", worn: { mask_id: "13", color: "gold" } }],
        onDone: () => {},
        onSkip: () => {},
      }),
    );
    expect(html).toMatch(/role="dialog"[^>]*aria-label="The starfish"/);
    const paragraphs = entryText("memory:starfish").split("\n\n");
    expect(words(html)).toBe([...paragraphs, "The starfish", "Continue"].join(" "));
    expect(html).toContain("/masks/6/perriwinkle.png");
    expect(html).not.toContain("/masks/13/");
  });

  describe("at the ferry", () => {
    const card = (key: string, appoints: boolean) =>
      renderToStaticMarkup(
        createElement(SceneQueue, {
          scene: { kind: "ferry", keys: [key], characters: [] },
          more: false,
          company,
          appoints,
          onDone: () => {},
          onSkip: () => {},
        }),
      );
    const told = (key: string) => entryText(key).replace(/\s+/g, " ");

    it("asks you to draw the first crossing, in three paragraphs", () => {
      const html = card(REQUEST, true);
      expect(words(html)).toBe(`${told(REQUEST)} Continue`);
      expect(html.match(/<p[ >]/g)).toHaveLength(3);
    });

    it("makes you the Chronicler once you've turned up, unless you were already", () => {
      expect(words(card(CROSSING, true))).toBe(`${told(CROSSING)} ${APPOINTED} Continue`);
      expect(words(card(CROSSING, false))).toBe(`${told(CROSSING)} Continue`);
    });
  });
});
