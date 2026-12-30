import { existsSync, readFileSync } from "node:fs";
import postcss, { type Declaration } from "postcss";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ACT_NAMES, MaskAct } from "../app/components/MaskAct";
import { RegionSign } from "../app/components/RegionSign";
import { CAST } from "../lib/company/cast";
import { elementOf } from "../lib/labels";
import { masks } from "../lib/staticData";
import { entryText } from "../lib/story/chronicleText";
import { ENTRIES } from "../lib/story/entries";
import { MEMORIES } from "../lib/story/memories";
import { pictureFor } from "../lib/story/pictures";

const keys = ENTRIES.map(({ key }) => key).filter((key) => key !== "light" && !/^golden:/.test(key));
const collectable = masks.filter((def) => def.base_rarity !== "MYTHIC").map((def) => def.mask_id);
const regions = CAST.filter((c) => c.kind === "toa").map((c) => c.region!);
const css = (name: string) => postcss.parse(readFileSync(`app/components/${name}.module.css`, "utf8"));
/** What each keyframe rule changes, by the name of the movement. */
const movements = (name: string) => {
  const found: Record<string, Declaration[]> = {};
  css(name).walkAtRules("keyframes", (rule) => {
    found[rule.params] = [];
    rule.walkDecls((decl) => void found[rule.params].push(decl));
  });
  return found;
};
/** The movements that play inside something with this class. */
const playedBy = (name: string, className: string) => {
  const played: string[] = [];
  css(name).walkDecls(/^animation(-name)?$/, ({ parent, value }) => {
    if (parent?.type !== "rule" || !(parent as postcss.Rule).selector.includes(`.${className}`)) return;
    played.push(...value.split(/[\s,]+/).filter((word) => word in movements(name)));
  });
  return played;
};

describe("the pictures next to an entry", () => {
  it("explain every word people may only half remember", () => {
    keys
      .filter((key) => /\bkoli\b|\bRahi\b|\bcrab\b|old mask/.test(entryText(key)))
      .forEach((key) => expect([key, pictureFor(key)]).toEqual([key, expect.anything()]));
    expect(pictureFor("level:8:8")?.name).toBe("carving");
    expect(pictureFor("level:3:5")?.name).toBe("island");
  });

  it("match the words", () => {
    const named = (name: string) => keys.filter((key) => pictureFor(key)?.name === name);
    expect(named("koli-ball")).toHaveLength(4);
    expect(named("koli-ball").every((key) => /\bkoli\b/.test(entryText(key)))).toBe(true);
    expect([...named("rahi"), ...named("rahi-in-a-mask")]).toHaveLength(5);
    expect(named("rahi").every((key) => /\bRahi\b/.test(entryText(key)))).toBe(true);
    expect(named("rahi-in-a-mask").map(entryText)[0]).toContain("rusted mask");
    expect(named("crab").every((key) => /\bcrab\b/.test(entryText(key)))).toBe(true);
    expect(named("old-mask").map(entryText)[0]).toContain("your old mask");
  });

  it("include the ball of the one memory that needs a picture", () => {
    expect(pictureFor("memory:new-move")?.name).toBe("koli-ball");
    MEMORIES.filter((key) => key !== "memory:new-move").forEach((key) =>
      expect([key, pictureFor(key)]).toEqual([key, null]),
    );
  });

  it("all exist, and say nothing to a screen reader", () => {
    const pictures = keys.map(pictureFor).filter((picture) => picture !== null);
    expect(pictures).toHaveLength(14);
    pictures.forEach((picture) => {
      expect(picture!.alt).toBe("");
      expect([picture!.src, existsSync(`public${picture!.src}`)]).toEqual([picture!.src, true]);
    });
  });

  it("aren't there for entries that don't need one", () => {
    expect(pictureFor("joined:tahu")).toBeNull();
    expect(pictureFor("level:9:5")).toBeNull();
    expect(pictureFor("something:new")).toBeNull();
  });
});

describe("a mask acting out its power", () => {
  it("has a movement of its own for each of the twelve", () => {
    expect(Object.keys(ACT_NAMES).sort()).toEqual([...collectable].sort());
    const played = collectable.map((id) => playedBy("MaskAct", ACT_NAMES[id]));
    played.forEach((names, i) => expect([collectable[i], names.length > 0]).toEqual([collectable[i], true]));
    const all = played.reduce((list, names) => [...list, ...Array.from(new Set(names))], []);
    expect(new Set(all).size).toBe(all.length);
  });

  it("moves without redrawing anything, and never over and over", () => {
    ["MaskAct", "RegionSign"].forEach((name) => {
      Object.values(movements(name)).forEach((decls) =>
        decls.forEach(({ prop }) => expect(["transform", "opacity"]).toContain(prop)),
      );
      expect(css(name).toString()).not.toContain("infinite");
    });
  });

  it("shows the mask in its color, for the eyes only", () => {
    collectable.forEach((maskId) => {
      const html = renderToStaticMarkup(createElement(MaskAct, { maskId, color: "standard" }));
      expect(html).toContain(`/masks/${maskId}/standard.png`);
      expect(html).toMatch(/^<button[^>]* aria-hidden="true"/);
      expect(html).toMatch(/^<button[^>]* tabindex="-1"/i);
    });
  });
});

describe("the sign of a region", () => {
  it("is different for each of the six, with an element and a movement", () => {
    const signs = regions.map(
      (region) =>
        renderToStaticMarkup(createElement(RegionSign, { region })).match(/src="([^"]+)"/)![1],
    );
    expect(new Set(signs).size).toBe(6);
    signs.forEach((src) => expect([src, existsSync(`public${src}`)]).toEqual([src, true]));
    expect(regions.map(elementOf)).toEqual(["Fire", "Water", "Air", "Stone", "Ice", "Earth"]);
    expect(Object.keys(movements("RegionSign"))).toHaveLength(6);
  });

  it("is only decoration", () => {
    expect(renderToStaticMarkup(createElement(RegionSign, { region: "Ta-Wahi" }))).toContain('alt=""');
  });
});
