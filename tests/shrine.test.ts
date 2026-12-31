import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SceneQueue } from "../app/components/SceneQueue";
import { wearMask } from "../lib/company/wear";
import { SAVED_SETS, SHRINE_AFTER } from "../lib/constants";
import { mePayload } from "../lib/engine";
import type { GameStore } from "../lib/store/gameStore";
import { finishScenes } from "../lib/story/seen";
import { SHRINE, SHRINE_WORDS } from "../lib/story/shrine";
import { PLAYER, owned, playerWith } from "./fakePlayer";

const MIRU = "3";

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-31T12:00:00.000Z"));
});
afterEach(() => {
  vi.useRealTimers();
});

const home = (store: GameStore) => mePayload(true, PLAYER, store, { visitsHome: true });
const page = (store: GameStore) => mePayload(true, PLAYER, store);
const found = async (store: GameStore) =>
  (await store.getStoryEntries(PLAYER)).filter(({ key }) => key === SHRINE);
const kinds = async (store: GameStore) => (await page(store)).scenes.map(({ kind }) => kind);

/** Changes your mask, on and off again. */
async function change(store: GameStore, times: number) {
  for (let i = 0; i < times; i++) {
    const maskId = i % 2 === 0 ? MIRU : null;
    await wearMask(true, PLAYER, { character: "you", maskId }, store);
  }
}

/** Someone who changed masks this often before the shrine was in the game. */
async function changedBefore(times: number) {
  const store = await playerWith([owned(MIRU)]);
  await page(store);
  for (let i = 0; i < times; i++) {
    await store.appendEvent({
      event_id: `old-${i}`,
      user_id: PLAYER,
      type: "equip",
      payload: { character: "you", mask_id: MIRU },
      timestamp: new Date(),
    });
  }
  return store;
}

describe("finding the shrine", () => {
  it("comes with the thirtieth change of masks, and not before", async () => {
    expect(SHRINE_AFTER).toBe(30);
    const store = await changedBefore(0);
    await change(store, 29);
    expect(await found(store)).toEqual([]);
    await change(store, 1);
    expect(await found(store)).toHaveLength(1);
    expect(await kinds(store)).toEqual(["shrine"]);
  });

  it("counts earlier changes on a visit to Home, once", async () => {
    const store = await changedBefore(30);
    await page(store);
    expect(await found(store)).toEqual([]);

    expect((await home(store)).scenes.map(({ kind }) => kind)).toEqual(["shrine"]);
    const first = await found(store);
    expect(first).toHaveLength(1);
    vi.setSystemTime(Date.now() + 1000);
    await home(store);
    expect(await found(store)).toEqual(first);
  });

  it("isn't found on a visit after 29", async () => {
    const store = await changedBefore(29);
    await home(store);
    expect(await found(store)).toEqual([]);
  });

  it("doesn't count again once it's found", async () => {
    const store = await changedBefore(30);
    await home(store);
    const count = vi.spyOn(store, "countEvents");
    await home(store);
    expect(count).not.toHaveBeenCalled();
  });

  it("never keeps Home from opening", async () => {
    const store = await changedBefore(30);
    vi.spyOn(store, "countEvents").mockRejectedValueOnce(new Error("busy"));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect((await home(store)).scenes).toEqual([]);
    expect((await home(store)).scenes).toHaveLength(1);
  });

  it("gives the page its three places only once the scene is over", async () => {
    const store = await changedBefore(29);
    expect((await home(store)).saved_sets).toBeNull();
    await change(store, 1);
    expect((await home(store)).saved_sets).toBeNull();

    await finishScenes(PLAYER, [SHRINE], store);
    const { saved_sets, scenes } = await home(store);
    expect(saved_sets).toEqual([null, null, null]);
    expect(saved_sets).toHaveLength(SAVED_SETS);
    expect(scenes).toEqual([]);
  });

  it("is never in the Chronicle", async () => {
    const store = await changedBefore(30);
    expect((await home(store)).chronicle.map(({ key }) => key)).not.toContain(SHRINE);
    await finishScenes(PLAYER, [SHRINE], store);
    expect((await home(store)).chronicle.map(({ key }) => key)).not.toContain(SHRINE);
  });

  it("uses the words Noah approved", () => {
    expect(SHRINE_WORDS).toEqual({
      button: "Save or switch masks",
      title: "The shrine",
      rests: "Masks rest here until you call them.",
      unsaved: "What everyone wears now isn't saved here yet.",
      empty: "Nothing rests here yet.",
      emptyWhenSaved: "Nothing rests here yet. Change some masks, then come back.",
      wear: "Wear these",
      save: "Save here",
      keep: "Keep it",
      replace: "Replace",
      wearing: "Wearing now",
      replaceQuestion: "Replace this set?",
      scene:
        "In the middle of the village stands a small round shrine. You've passed it many times. Today, three of its shelves have been swept clean.",
    });
  });
});

describe("the scene", () => {
  it("has the whole text, and Continue", () => {
    const html = renderToStaticMarkup(
      createElement(SceneQueue, {
        scene: { kind: "shrine", keys: [SHRINE], characters: [] },
        more: false,
        company: [],
        onDone: () => {},
        onSkip: () => {},
      }),
    );
    const words = html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
    expect(words).toBe(`${SHRINE_WORDS.scene} Continue`);
    expect(html).toContain('aria-label="The shrine"');
  });
});
