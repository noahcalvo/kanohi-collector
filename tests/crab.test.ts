import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CrabCard } from "../app/components/CrabCard";
import { FriendPackCard } from "../app/components/FriendPackCard";
import {
  afterLostGift,
  crabPacks,
  crabVisits,
  friendPacksOpened,
  packsInARow,
  sceneGift,
} from "../app/lib/crabPacks";
import { ApiError } from "../app/lib/fetchJson";
import { crabLine } from "../lib/story/chronicleText";
import type { Gift, Scene } from "../lib/types";

const huna: Gift = { key: "level:7:5", kind: "pack" };
const hau: Gift = { key: "level:1:2", kind: "better" };
const commons: Gift = { key: "all-commons", kind: "pack" };
const tahus: Gift = { key: "ally:tahu", kind: "region" };
const galis: Gift = { key: "ally:gali", kind: "region" };
const lenas: Gift = { key: "friend:1", kind: "pack", from: "Lena" };
const sams: Gift = { key: "friend:2", kind: "pack", from: "Sam" };
const waiting = [commons, huna, hau];

describe("the crab's packs", () => {
  it("come in the order they were earned", () => {
    expect(crabPacks(waiting, [], [])).toEqual(waiting);
    expect(crabPacks([], [], [])).toEqual([]);
  });

  it("count down by one per open, before the page has the new list", () => {
    expect(crabPacks(waiting, ["all-commons"], [])).toEqual([huna, hau]);
    expect(crabPacks(waiting, ["all-commons", "level:7:5"], [])).toEqual([hau]);
    // The new list no longer has them.
    expect(crabPacks([hau], ["all-commons", "level:7:5"], [])).toEqual([hau]);
  });

  it("put one whose answer was lost first, once", () => {
    expect(crabPacks(waiting, [], [huna])).toEqual([huna, commons, hau]);
    // The server says it's open, but the player hasn't seen it.
    expect(crabPacks([commons, hau], [], [huna])).toEqual([huna, commons, hau]);
    expect(crabPacks([], [], [huna])).toEqual([huna]);
  });

  it("remember every lost one, as another pack can be opened in between", () => {
    const noAnswer = new TypeError("Failed to fetch");
    const both = afterLostGift(afterLostGift([], huna, noAnswer), tahus, noAnswer);
    expect(both).toEqual([huna, tahus]);
    // Trying again reached a server that did nothing. The first try may still have opened it.
    expect(afterLostGift(both, huna, new ApiError("Slow down", 429, null, null))).toEqual([tahus, huna]);
    expect(afterLostGift([], huna, new ApiError("Slow down", 429, null, null))).toEqual([]);
  });
});

describe("the pack a new ally gets", () => {
  const scene = (kind: Scene["kind"], key: string): Scene => ({ kind, keys: [key], characters: [] });

  it("is the one that goes with the scene, wherever it is in the row", () => {
    expect(sceneGift(scene("ally", "ally:tahu"), [huna, galis, tahus])).toEqual(tahus);
  });

  it("isn't there if it was opened already, or for another scene", () => {
    expect(sceneGift(scene("ally", "ally:tahu"), [huna, galis])).toBeNull();
    expect(sceneGift(scene("ferry", "ferry:request"), [{ key: "ferry:request", kind: "pack" }])).toBeNull();
    expect(sceneGift(null, waiting)).toBeNull();
  });

  it("isn't a visit from the crab, which still has to introduce itself", () => {
    expect(crabVisits({ waiting: [tahus, huna], opened: 0 }, [huna])).toBe(0);
    expect(crabVisits({ waiting: [tahus, huna], opened: 2 }, [tahus])).toBe(3);
  });
});

describe("friends' packs with the crab", () => {
  const own = { waiting: [huna, hau], opened: 2 };
  const friends = { waiting: [lenas, sams], opened: 1 };

  it("come after all of the crab's own", () => {
    const packs = crabPacks([...own.waiting, ...friends.waiting], [], []);
    expect(packs).toEqual([huna, hau, lenas, sams]);
    // Lena's comes back first if its answer was lost, as any other does.
    expect(crabPacks([...own.waiting, sams], [], [lenas])).toEqual([lenas, huna, hau, sams]);
  });

  it("are no visits of its own, so its lines carry on where they were", () => {
    expect(crabVisits(own, [hau])).toBe(3);
    expect(crabVisits(own, [hau, lenas, sams])).toBe(3);
    expect(crabVisits(own, [lenas, hau, sams])).toBe(3);
  });

  it("count apart, before the page has the new list", () => {
    expect(friendPacksOpened(friends, [huna, hau, lenas, sams])).toBe(1);
    expect(friendPacksOpened(friends, [sams])).toBe(2);
    // The server says it's open, but the player hasn't seen it.
    expect(friendPacksOpened({ waiting: [sams], opened: 2 }, [lenas, sams])).toBe(1);
  });

  it("each wait for their card, which says who sent them", () => {
    expect(packsInARow([huna, hau, lenas, sams])).toBe(2);
    expect(packsInARow([huna, hau])).toBe(2);
    expect(packsInARow([lenas, huna])).toBe(0);
    expect(packsInARow([])).toBe(0);
  });

  it("have a line of their own, and who sent them under it", () => {
    const html = renderToStaticMarkup(
      createElement(FriendPackCard, { gift: lenas, more: 1, opened: 0, onOpen: () => {}, busy: false }),
    ).replace(/&#x27;/g, "'");
    expect(html).toContain("The handwriting is yours.");
    expect(html.replace(/<[^>]+>/g, "")).toContain("Sent by Lena");
    expect(html).toContain("Open its pack");
    expect(html).toContain("1 more after this one");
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
