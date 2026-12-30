import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { wearMask } from "../lib/company/wear";
import { MEMORY_REST_MS } from "../lib/constants";
import {
  mePayload,
  openGiftForUser,
  openPackForUser,
  openTimePackForUser,
} from "../lib/engine";
import type { GameStore } from "../lib/store/gameStore";
import { writtenEntries } from "../lib/story/chronicle";
import { RESTING_MS } from "../lib/story/ferry";
import { MEMORIES, WORE_PAKARI, isMemory } from "../lib/story/memories";
import { advanceMemories } from "../lib/story/memoryTurns";
import { finishScenes } from "../lib/story/seen";
import type { UserMask } from "../lib/types";
import { PACK, PLAYER, owned, playerWith, setPacks, withLocks } from "./fakePlayer";

vi.mock("../lib/logger", () => ({
  log: { debug() {}, info() {}, warn() {}, error() {} },
}));

const NOW = new Date("2026-12-29T12:00:00.000Z");
const HOUR = 3_600_000;
const DAY = 24 * HOUR;
const FIRST = "memory:first-morning";
const HAU = "1";
const KAUKAU = "2";
const HUNA = "7";
const VAHI = "13";
const TOA = ["tahu", "gali", "lewa", "pohatu", "kopaka", "onua"];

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
const scenes = async (store: GameStore) => (await page(store)).scenes;
const memories = async (store: GameStore) =>
  (await scenes(store)).filter(({ kind }) => kind === "memory").map(({ keys }) => keys[0]);
const rows = async (store: GameStore) =>
  (await store.getStoryEntries(PLAYER)).filter(({ key }) => isMemory(key));
const written = async (store: GameStore) =>
  writtenEntries(await store.getStoryEntries(PLAYER)).map(({ key }) => key).filter(isMemory);
const finish = (store: GameStore, ...keys: string[]) => finishScenes(PLAYER, keys, store);
const finishAll = async (store: GameStore) =>
  finish(store, ...(await scenes(store)).reduce<string[]>((all, { keys }) => [...all, ...keys], []));
/** A moment whose scene is over. */
const saw = async (store: GameStore, ...keys: string[]) => {
  await store.addStoryEntries(PLAYER, keys, new Date());
  await finish(store, ...keys);
};
const joined = async (store: GameStore) =>
  (await store.getCompany(PLAYER)).map(({ character }) => character);

/** Opens a pack with these masks inside. Only their colors are left to the seed. */
async function openPack(store: GameStore, inside: string[], seed = "seed") {
  await store.saveWaitingLook(PLAYER, PACK, inside);
  await openPackForUser(await store.getOrCreateUser(true, PLAYER), PACK, { seed }, store);
}
/** Vahi is always gold, so this one brings nobody. */
const openQuietPack = (store: GameStore) => openPack(store, [VAHI, VAHI]);

/** Tahu and Vakama came four days ago, and their scenes and title are over. */
async function player(more: UserMask[] = []) {
  const store = await playerWith(
    [
      owned(HAU, { unlocked_colors: ["red"] }),
      owned(HUNA, { unlocked_colors: ["orange"] }),
      ...more,
    ],
    5,
  );
  await page(store);
  await finishAll(store);
  expect(await scenes(store)).toEqual([]);
  pass(4 * DAY);
  await setPacks(store, 5);
  return store;
}

/** The first of many players for whom it went this way. */
async function whoever(
  play: (seed: string) => Promise<GameStore>,
  fits: (company: string[]) => boolean,
) {
  for (let i = 0; i < 60; i += 1) {
    vi.setSystemTime(NOW);
    const store = await play(`s${i}`);
    if (fits(await joined(store))) return store;
  }
  throw new Error("It never went this way");
}

describe("after a pack", () => {
  it("brings a memory, which is in the Chronicle once its scene is over", async () => {
    const store = await player();
    await openQuietPack(store);
    expect(await memories(store)).toEqual([FIRST]);
    expect((await rows(store)).map(({ reached_at }) => reached_at)).toEqual([new Date()]);
    expect(await written(store)).toEqual([]);

    await finish(store, FIRST);
    expect(await memories(store)).toEqual([]);
    expect(await written(store)).toEqual([FIRST]);
  });

  it("rests before the next one", async () => {
    const store = await player();
    await openQuietPack(store);
    await finish(store, FIRST);
    pass(HOUR);
    await saw(store, "ally:gali");
    await openQuietPack(store);
    expect(await memories(store)).toEqual([]);

    pass(MEMORY_REST_MS - HOUR - 1);
    await openQuietPack(store);
    expect(await memories(store)).toEqual([]);

    pass(1);
    await openQuietPack(store);
    expect(await memories(store)).toEqual(["memory:starfish"]);
  });

  it("saves no second one while the first is unseen", async () => {
    const store = await player();
    await openQuietPack(store);
    await saw(store, "ally:gali");
    pass(30 * HOUR);
    await openQuietPack(store);
    expect((await rows(store)).map(({ key }) => key)).toEqual([FIRST]);
  });

  it("waits while the pack brings someone new", async () => {
    const store = await whoever(
      async (seed) => {
        const made = await player();
        await openPack(made, [HAU, HAU], seed);
        return made;
      },
      (company) => company.length > 3,
    );
    expect(await rows(store)).toEqual([]);
    await finishAll(store);
    await openQuietPack(store);
    expect(await memories(store)).toEqual([FIRST]);
  });

  it.each(["full:tahu", "ferry:crossing"])("waits while %s does", async (key) => {
    const store = await player();
    await store.addStoryEntries(PLAYER, [key], new Date());
    await openQuietPack(store);
    expect(await rows(store)).toEqual([]);
    await finish(store, key);
    await openQuietPack(store);
    expect(await memories(store)).toEqual([FIRST]);
  });

  it("lets Gali arrive before the question for her", async () => {
    const store = await whoever(
      async (seed) => {
        const made = await player([owned(KAUKAU, { owned_count: 2 })]);
        // Told already, so only the question is left.
        await saw(made, FIRST);
        pass(4 * DAY);
        await openPack(made, [KAUKAU, VAHI], seed);
        return made;
      },
      (company) => company.includes("gali"),
    );
    expect((await store.getUserMask(PLAYER, KAUKAU))?.owned_count).toBe(3);
    expect((await scenes(store)).map(({ keys }) => keys)).toEqual([["joined:gali"]]);
    expect((await rows(store)).map(({ key }) => key)).toEqual([FIRST]);

    await finishAll(store);
    await openQuietPack(store);
    expect(await memories(store)).toEqual(["memory:question"]);
  });

  it("doesn't come with the crab's packs", async () => {
    const store = await player();
    await store.addStoryEntries(PLAYER, ["level:7:5"], new Date());
    const user = await store.getOrCreateUser(true, PLAYER);
    await openGiftForUser(user, "level:7:5", { seed: "seed" }, store);
    expect(await rows(store)).toEqual([]);
  });

  it("comes with a pack called forward", async () => {
    const store = await whoever(
      async (seed) => {
        const made = await player([owned(VAHI, { unlocked_colors: ["gold"] })]);
        const change = { character: "you", maskId: VAHI, confirmPackLoss: true } as const;
        await wearMask(true, PLAYER, change, made);
        const user = await made.getOrCreateUser(true, PLAYER);
        await openTimePackForUser(user, { seed }, made);
        return made;
      },
      (company) => company.length === 3,
    );
    expect(await memories(store)).toEqual([FIRST]);
  });
});

describe("with a visit to Home", () => {
  it("comes after three quiet days, and never with any other page", async () => {
    const store = await player();
    await saw(store, "ally:gali");
    pass(RESTING_MS - HOUR);
    await home(store);
    expect(await rows(store)).toEqual([]);
    pass(HOUR);
    await page(store);
    expect(await rows(store)).toEqual([]);

    // The visit that saves it shows it.
    const { scenes: shown } = await home(store);
    expect(shown).toEqual([{ kind: "memory", keys: [FIRST], characters: [] }]);
    await home(store);
    expect(await rows(store)).toHaveLength(1);
  });

  it("waits for three days after a moment was reached, too", async () => {
    const store = await player();
    await store.addStoryEntries(PLAYER, ["level:7:5"], new Date());
    pass(RESTING_MS - 1);
    await home(store);
    expect(await rows(store)).toEqual([]);
    pass(1);
    await home(store);
    expect(await memories(store)).toEqual([FIRST]);
  });

  it("doesn't count lessons and markers as something that happened", async () => {
    const store = await player();
    await finish(store, "lesson:packs");
    await store.addStoryEntries(PLAYER, [WORE_PAKARI], new Date());
    pass(DAY);
    await home(store);
    expect(await rows(store)).toHaveLength(1);
  });

  it.each(["nothing is ready", "one is resting"])("reads the story once while %s", async (why) => {
    const store = why === "one is resting" ? await player() : await playerWith([owned(HAU)]);
    await page(store);
    if (why === "one is resting") await saw(store, "memory:starfish");
    const reads = [
      vi.spyOn(store, "getUserMasks"),
      vi.spyOn(store, "getCompany"),
      vi.spyOn(store, "getStoryEntries"),
    ];
    await home(store);
    // The ferry looks at the moments first, by itself.
    expect(reads.map(({ mock }) => mock.calls.length)).toEqual([1, 1, 2]);
  });

  it("goes on without one if it can't be saved", async () => {
    const store = await player();
    const failing: GameStore = {
      ...store,
      atomically: () => Promise.reject(new Error("The lock took too long")),
    };
    expect((await home(failing)).scenes).toEqual([]);
    expect(await rows(store)).toEqual([]);
  });
});

describe("taking turns", () => {
  it("takes no lock and saves nothing while nothing is ready", async () => {
    const store = await playerWith([owned(HAU)]);
    await page(store);
    const lock = vi.spyOn(store, "lockUserPackProgress");
    const add = vi.spyOn(store, "addStoryEntries");
    expect(await advanceMemories(PLAYER, store)).toBe(false);
    expect(await advanceMemories(PLAYER, store, RESTING_MS)).toBe(false);
    expect(lock).not.toHaveBeenCalled();
    expect(add).not.toHaveBeenCalled();
  });

  it("saves one when two requests find it ready", async () => {
    const store = await player();
    const locking = withLocks(store);
    expect(
      await Promise.all([advanceMemories(PLAYER, locking), advanceMemories(PLAYER, locking)]),
    ).toEqual([true, false]);
    expect(await rows(store)).toHaveLength(1);
  });

  it("tells someone who has done everything one a day, in order", async () => {
    const store = await player([
      owned(KAUKAU, { owned_count: 3 }),
      // Every Toa has a mask in their color.
      owned("3", { unlocked_colors: ["red", "blue", "green", "brown", "white", "black"] }),
      owned("6"),
    ]);
    const gifts = [5, 6, 7, 8, 10].map((level) => `level:7:${level}`);
    const more = [5, 6, 7].map((level) => `level:8:${level}`);
    await saw(store, "ally:gali", "ally:pohatu", ...gifts, ...more);
    for (const key of [...gifts, ...more]) await store.markGiftOpened(PLAYER, key, new Date());
    expect((await joined(store)).filter((id) => TOA.includes(id))).toHaveLength(6);
    await wearMask(true, PLAYER, { character: "you", maskId: "6" }, store);
    await wearMask(true, PLAYER, { character: "you", maskId: null }, store);

    const told: string[] = [];
    for (let day = 0; day < 9; day += 1) {
      await openQuietPack(store);
      const waiting = await memories(store);
      expect(await rows(store)).toHaveLength(told.length + waiting.length);
      expect(waiting).toHaveLength(day < MEMORIES.length ? 1 : 0);
      told.push(...waiting);
      await finish(store, ...waiting);
      pass(DAY);
    }
    expect(told).toEqual([...MEMORIES]);
    expect((await written(store)).reverse()).toEqual([...MEMORIES]);
  });
});
