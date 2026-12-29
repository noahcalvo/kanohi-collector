import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FullPowerCard } from "../app/components/FullPowerCard";
import { SceneQueue } from "../app/components/SceneQueue";
import { CAST } from "../lib/company/cast";
import {
  CRAB,
  PAGE,
  crabLine,
  entryText,
  entryTitle,
  giftFor,
  goalLine,
} from "../lib/story/chronicleText";
import { ENTRIES } from "../lib/story/entries";
import { ARRIVALS, FULL_POWER, GATHERING, joinedLine } from "../lib/story/text";
import type { CharacterId, CompanyMember, Scene } from "../lib/types";

type Friend = Exclude<CharacterId, "you">;
const friends = CAST.map((c) => c.id).filter((id): id is Friend => id !== "you");
const shown = ENTRIES.map((e) => e.key).filter((key) => key !== "light" && !/^golden:/.test(key));
const crabLines = Array.from({ length: 12 }, (_, opened) => crabLine(opened));
const words = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();

describe("the story's words", () => {
  it("has an arrival and a full power line for everyone but you", () => {
    [ARRIVALS, FULL_POWER].forEach((texts) => {
      expect(Object.keys(texts).sort()).toEqual([...friends].sort());
      Object.values(texts).forEach((text) => expect(text.trim().length).toBeGreaterThan(20));
    });
    friends.forEach((id) => expect(FULL_POWER[id]).toContain(CAST.find((c) => c.id === id)!.name));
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
    ].forEach((text) =>
      expect(text).not.toMatch(/Takua|Takanuva|Jaller|Pewku|Pakari|Golden|Toa of Light/i),
    );
  });

  it("says who joined", () => {
    expect(joinedLine(["tahu"])).toBe("Tahu has joined you.");
    expect(joinedLine(friends)).toBe("12 friends have joined you.");
  });
});

describe("the Chronicle's words", () => {
  const goal = (key: string, have: number) => {
    const { gift, progress } = ENTRIES.find((e) => e.key === key)!;
    return goalLine({ key, gift, progress: { have, need: progress([]).need } });
  };

  it("has a title and a text for everything the page can show, all different", () => {
    expect(shown).toHaveLength(86);
    [entryTitle, entryText].forEach((of) => {
      expect(new Set(shown.map(of)).size).toBe(86);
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
    expect(goal("full:tahu", 2)).toBe("Red Rares 2 of 3");
    expect(goal("level:7:7", 6.5)).toBe("Level 6 now");
    expect(goal("colors:7", 4)).toBe("4 of 6 colors");
    expect(goal("all-rares", 3)).toBe("3 of 6 found");
  });

  it("says what a gift is for", () => {
    expect(giftFor("level:7:5")).toBe("For your Huna at level 5");
    expect(giftFor("colors:7")).toBe("For your Huna in every color");
    expect(giftFor("all-commons")).toBe("For all six Commons");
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

  it("offers to skip only while others wait", () => {
    expect(words(queue(arrival))).not.toContain("Skip");
    expect(words(queue(arrival, true))).toContain("Skip");
  });

  it("brings everyone at once when they were here all along", () => {
    const html = queue({ kind: "gathering", keys: [], characters: ["tahu", "gali"] });
    expect(words(html)).toContain(`${GATHERING} 2 friends have joined you.`);
    expect(html.match(/data-part="head"/g)).toHaveLength(2);
  });

  it("makes you the Chronicler with Nokama, alone or among others", () => {
    const nokama: Scene = { kind: "arrival", keys: ["joined:nokama"], characters: ["nokama"] };
    const everyone: Scene = { kind: "gathering", keys: [], characters: ["tahu", "nokama"] };
    expect(words(queue(nokama))).toContain("Nokama has joined you. You're the Chronicler now.");
    expect(words(queue(everyone))).toContain("2 friends have joined you. You're the Chronicler now.");
    expect(words(queue(arrival))).not.toContain("Chronicler");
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
});
