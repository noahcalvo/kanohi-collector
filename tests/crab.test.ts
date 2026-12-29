import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CrabCard } from "../app/components/CrabCard";
import { crabPacks } from "../app/lib/crabPacks";
import { crabLine } from "../lib/story/chronicleText";
import type { Gift } from "../lib/types";

const huna: Gift = { key: "level:7:5", kind: "pack" };
const hau: Gift = { key: "level:1:2", kind: "better" };
const commons: Gift = { key: "all-commons", kind: "pack" };
const waiting = [commons, huna, hau];

describe("the crab's packs", () => {
  it("come in the order they were earned", () => {
    expect(crabPacks(waiting, [], null)).toEqual(waiting);
    expect(crabPacks([], [], null)).toEqual([]);
  });

  it("count down by one per open, before the page has the new list", () => {
    expect(crabPacks(waiting, ["all-commons"], null)).toEqual([huna, hau]);
    expect(crabPacks(waiting, ["all-commons", "level:7:5"], null)).toEqual([hau]);
    // The new list no longer has them.
    expect(crabPacks([hau], ["all-commons", "level:7:5"], null)).toEqual([hau]);
  });

  it("put one whose answer was lost first, once", () => {
    expect(crabPacks(waiting, [], huna)).toEqual([huna, commons, hau]);
    // The server says it's open, but the player hasn't seen it.
    expect(crabPacks([commons, hau], [], huna)).toEqual([huna, commons, hau]);
    expect(crabPacks([], [], huna)).toEqual([huna]);
  });
});

describe("the crab on Home", () => {
  const card = (gift: Gift, more = 0, opened = 0) =>
    renderToStaticMarkup(
      createElement(CrabCard, { gift, more, opened, onOpen: () => {}, busy: false }),
    ).replace(/&#x27;/g, "'");

  it("says what its pack is for", () => {
    const html = card(huna);
    expect(html).toContain(crabLine(0));
    expect(html).toContain("For your Huna at level 5");
    expect(html).toContain("Open its pack");
    expect(card(huna, 0, 4)).toContain(crabLine(4));
  });

  it("promises a Rare only for a better pack", () => {
    expect(card(huna)).not.toContain("One mask inside is Rare or Mythic.");
    expect(card(hau)).toContain("One mask inside is Rare or Mythic.");
  });

  it("says how many more there are, if any", () => {
    expect(card(huna)).not.toContain("more after this one");
    expect(card(huna, 3)).toContain("3 more after this one");
  });

  it("shows the crab as decoration", () => {
    const image = card(huna).match(/<img[^>]*>/)![0];
    expect(image).toContain('alt=""');
    expect(image).toContain("/crab/crab.png");
  });
});
