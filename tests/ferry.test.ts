import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { mePayload, openGiftForUser, openPackForUser } from "../lib/engine";
import type { GameStore } from "../lib/store/gameStore";
import { writtenEntries } from "../lib/story/chronicle";
import { RESTING_MS, appointment } from "../lib/story/ferry";
import { pendingScenes } from "../lib/story/scenes";
import { finishScenes } from "../lib/story/seen";
import type { StoryEntry } from "../lib/types";
import { PACK, PLAYER, owned, playerWith } from "./fakePlayer";

const NOW = new Date("2026-12-29T12:00:00.000Z");
const HOUR = 3_600_000;
const PERIWINKLE = owned("8", { unlocked_colors: ["perriwinkle"] });

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
});
afterEach(() => {
  vi.useRealTimers();
});

const pass = (ms: number) => vi.setSystemTime(Date.now() + ms);
const home = (store: GameStore) => mePayload(true, PLAYER, store, { visitsHome: true });
const page = (store: GameStore) => mePayload(true, PLAYER, store);
const ferry = async (store: GameStore) =>
  (await page(store)).scenes.filter(({ kind }) => kind === "ferry").map(({ keys }) => keys[0]);
const written = async (store: GameStore) =>
  (await page(store)).chronicle.map(({ key }) => key).filter((key) => key.startsWith("ferry:"));
const finish = (store: GameStore, ...keys: string[]) => finishScenes(PLAYER, keys, store);
const openPack = async (store: GameStore, seed = "seed") => {
  pass(1000);
  await openPackForUser(await store.getOrCreateUser(true, PLAYER), PACK, { seed }, store);
};

/** Someone who found Nokama in this version, and whose introduction still waits. */
async function foundNokama() {
  const store = await playerWith([], 5);
  await page(store);
  await store.upsertUserMask(PERIWINKLE);
  await page(store);
  return store;
}

describe("the ferry", () => {
  it("waits until Nokama's introduction is over, then comes with the next pack", async () => {
    const store = await foundNokama();
    await openPack(store);
    expect(await ferry(store)).toEqual([]);

    await finish(store, "joined:nokama");
    expect(await ferry(store)).toEqual([]);
    await openPack(store);
    expect(await ferry(store)).toEqual(["ferry:request"]);
  });

  it("brings one card per pack, and never the second before the first is over", async () => {
    const store = await foundNokama();
    await finish(store, "joined:nokama");
    await openPack(store);
    await openPack(store);
    expect(await ferry(store)).toEqual(["ferry:request"]);
    expect(await written(store)).toEqual([]);

    await finish(store, "ferry:request");
    expect(await ferry(store)).toEqual([]);
    await openPack(store);
    expect(await ferry(store)).toEqual(["ferry:crossing"]);
    await finish(store, "ferry:crossing");
    await openPack(store);
    expect(await ferry(store)).toEqual([]);
    expect(await written(store)).toEqual(["ferry:crossing", "ferry:request"]);
  });

  it("brings a gift at each of the three moments without advancing the next", async () => {
    const store = await foundNokama();
    const user = await store.getOrCreateUser(true, PLAYER);
    for (const key of ["joined:nokama", "ferry:request", "ferry:crossing"]) {
      if (key !== "joined:nokama") await openPack(store);
      await finish(store, key);
      expect((await page(store)).gifts.waiting).toContainEqual({ key, kind: "pack" });
      await openGiftForUser(user, key, { seed: key }, store);
      expect((await page(store)).gifts.waiting.map((g) => g.key)).not.toContain(key);
      expect(await ferry(store)).toEqual([]);
    }
    expect((await page(store)).appointed).toBe("ferry");
  });

  it("doesn't come with the crab's packs", async () => {
    const store = await foundNokama();
    await finish(store, "joined:nokama");
    await store.upsertUserMask(owned("7", { level: 5 }));
    await page(store);
    await openGiftForUser(await store.getOrCreateUser(true, PLAYER), "level:7:5", {}, store);
    expect(await ferry(store)).toEqual([]);
  });

  it("comes to Home for someone who has stopped opening packs, one card at a time", async () => {
    const store = await foundNokama();
    await finish(store, "joined:nokama");
    pass(RESTING_MS - HOUR);
    await home(store);
    expect(await ferry(store)).toEqual([]);
    pass(HOUR);
    await page(store);
    expect(await ferry(store)).toEqual([]);
    await home(store);
    expect(await ferry(store)).toEqual(["ferry:request"]);
    await finish(store, "ferry:request");
    await home(store);
    expect(await ferry(store)).toEqual([]);
    pass(RESTING_MS);
    await home(store);
    expect(await ferry(store)).toEqual(["ferry:crossing"]);
  });

  it("plays after everyone else, and is in the Chronicle only once it's over", () => {
    const entry = (key: string, seen_at: Date | null = null): StoryEntry => ({
      key,
      reached_at: NOW,
      seen_at,
      gift_opened_at: null,
    });
    const entries = [entry("ferry:request"), entry("joined:tahu"), entry("full:nokama")];
    expect(pendingScenes(entries).map(({ kind }) => kind)).toEqual(["arrival", "full-power", "ferry"]);
    expect(writtenEntries([entry("ferry:request")])).toEqual([]);
    expect(writtenEntries([entry("ferry:request", NOW)]).map(({ key }) => key)).toEqual([
      "ferry:request",
    ]);
  });
});

describe("the title of Chronicler", () => {
  const appointed = async (store: GameStore) => (await page(store)).appointed;

  it("comes when the second card is over, and not before", async () => {
    const store = await foundNokama();
    expect(await appointed(store)).toBeNull();
    await finish(store, "joined:nokama");
    expect(await appointed(store)).toBeNull();
    await openPack(store);
    await finish(store, "ferry:request");
    await openPack(store);
    expect(await appointed(store)).toBeNull();
    await finish(store, "ferry:crossing");
    expect(await appointed(store)).toBe("ferry");
  });

  it("stays with whoever got it from Nokama's arrival, before and after both cards", async () => {
    const store = await foundNokama();
    // How the version before this one ended a scene.
    await store.markStorySeen(PLAYER, ["joined:nokama"], new Date());
    expect(await appointed(store)).toBe("earlier");
    // Their page may say so again.
    await finish(store, "joined:nokama");
    expect(await appointed(store)).toBe("earlier");

    await openPack(store);
    expect(await ferry(store)).toEqual(["ferry:request"]);
    await finish(store, "ferry:request");
    await openPack(store);
    await finish(store, "ferry:crossing");
    expect(await appointed(store)).toBe("earlier");
    expect(await written(store)).toEqual(["ferry:crossing", "ferry:request"]);
  });

  it("isn't given for finding Nokama before the introduction was shown", () => {
    expect(
      appointment([{ key: "joined:nokama", reached_at: null, seen_at: null, gift_opened_at: null }]),
    ).toBeNull();
  });
});
