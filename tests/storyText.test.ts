import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { FullPowerCard } from "../app/components/FullPowerCard";
import { SceneQueue } from "../app/components/SceneQueue";
import { CAST } from "../lib/company/cast";
import { ARRIVALS, FULL_POWER, GATHERING, joinedLine } from "../lib/story/text";
import type { CharacterId, CompanyMember, Scene } from "../lib/types";

type Friend = Exclude<CharacterId, "you">;
const friends = CAST.map((c) => c.id).filter((id): id is Friend => id !== "you");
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
    [...Object.values(ARRIVALS), ...Object.values(FULL_POWER), GATHERING].forEach((text) =>
      expect(text).not.toMatch(/Takua|Takanuva|Jaller|Pewku|Pakari|Golden|Toa of Light/i),
    );
  });

  it("says who joined", () => {
    expect(joinedLine(["tahu"])).toBe("Tahu has joined you.");
    expect(joinedLine(friends)).toBe("12 friends have joined you.");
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
