import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { PackOpeningModal } from "../app/components/PackOpeningModal";
import { CLOSED } from "../app/lib/packReveal";
import { crabVisits, sceneGift } from "../app/lib/crabPacks";
import { knownMe } from "../app/lib/knownMe";
import { sceneOrder } from "../app/lib/sceneOrder";
import { NO_GIFT } from "../lib/constants";
import { mePayload, openGiftForUser } from "../lib/engine";
import { giftFor } from "../lib/story/chronicleText";
import { finishScenes } from "../lib/story/seen";
import { tutorialStory } from "../lib/tutorial/service";
import type { Scene } from "../lib/types";
import { PACK, PLAYER, playerWith } from "./fakePlayer";

// The reveal only measures the pack in a browser.
vi.mock("react", async (original) => {
  const react = await original<typeof import("react")>();
  return { ...react, useLayoutEffect: () => {} };
});

const scene: Scene = { kind: "sound", keys: ["sound"], characters: [] };
const gift = { key: "sound", kind: "pack" } as const;

describe("the sound achievement", () => {
  it("waits for Home and keeps its pack until opened exactly once", async () => {
    const store = await playerWith([]);
    const user = await store.getOrCreateUser(true, PLAYER);
    const me = async () => knownMe(await mePayload(true, PLAYER, store));
    const open = () => openGiftForUser(user, "sound", { seed: "s0" }, store);
    expect((await me()).soundAwarded).toBe(false);
    await expect(open()).rejects.toMatchObject({ extra: { code: NO_GIFT } });

    await store.addStoryEntries(PLAYER, ["sound"], new Date());
    expect((await tutorialStory(PLAYER, false, store)).scenes).toEqual([]);
    expect(await me()).toMatchObject({
      soundAwarded: true, scenes: [scene], gifts: { waiting: [gift] },
    });
    await finishScenes(PLAYER, ["sound"], store);
    expect(await me()).toMatchObject({ scenes: [], chronicle: [], gifts: { waiting: [gift] } });
    expect(giftFor("sound")).toMatch(/music and sound effects/i);

    const progress = await store.getUserPackProgress(PLAYER, PACK);
    expect((await open()).masks).toHaveLength(2);
    expect(await store.getUserPackProgress(PLAYER, PACK)).toEqual(progress);
    await store.addStoryEntries(PLAYER, ["sound"], new Date());
    const after = await me();
    expect(after.gifts.opened).toBe(0);
    expect(after.soundAwarded).toBe(true);
    expect(after.scenes).not.toContainEqual(scene);
    expect(after.gifts.waiting).not.toContainEqual(gift);
    await expect(open()).rejects.toMatchObject({ extra: { code: NO_GIFT } });
  });

  it("doesn't replay if opening succeeded but the seen request was lost", async () => {
    const store = await playerWith([]);
    await store.addStoryEntries(PLAYER, ["sound"], new Date());
    await store.markGiftOpened(PLAYER, "sound", new Date());
    const me = await mePayload(true, PLAYER, store);
    expect(me.scenes).toEqual([]);
    expect(me.gifts.waiting).toEqual([]);
  });

  it("plays separately from arrivals and opens its own pack even with an older gift waiting", () => {
    const arrival: Scene = { kind: "arrival", keys: ["joined:tahu"], characters: ["tahu"] };
    expect(sceneOrder([arrival, scene]).arrivals).toEqual([arrival]);
    expect(sceneOrder([scene]).arrivals).toEqual([scene]);
    const older = { key: "account", kind: "pack" } as const;
    expect(sceneGift(scene, [older, gift])).toEqual(gift);
    expect(sceneGift(scene, [older])).toBeNull();
    expect(crabVisits({ waiting: [gift, older], opened: 0 }, [older])).toBe(0);
  });

  it("offers the tear and its button on the achievement itself, even without audio", () => {
    const html = renderToStaticMarkup(createElement(PackOpeningModal, {
      reveal: { ...CLOSED, stage: "sealed" },
      results: null,
      gift,
      look: null,
      calm: true,
      onTorn() {},
      onSkip() {},
      onAdvance() {},
      onClose() {},
    }));
    expect(html).toContain("Sounds of Mata Nui");
    expect(html).toMatch(/music and sound effects/i);
    expect(html).toMatch(/a pack/i);
    expect(html).toContain('data-part="pack"');
    expect(html).toContain("Swipe across the pack");
    expect(html).toContain("Open for me");
    expect(html).not.toContain("Continue");
  });
});
