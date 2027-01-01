import { createHash } from "crypto";
import { describe, expect, it, vi } from "vitest";
import {
  openGiftForUser,
  openPackForUser,
  openTimePackForUser,
  openTutorialCommonsOnlyPack,
} from "../lib/engine";
import { friendPackKey } from "../lib/friends/packs";
import { isLook } from "../lib/packs/look";
import type { GameStore } from "../lib/store/gameStore";
import { syncStory } from "../lib/story/sync";
import type { OpenResult, PackAnswer, User, UserMask } from "../lib/types";
import { villager } from "./explorers";
import { PACK, PLAYER, owned, playerWith } from "./fakePlayer";

vi.mock("../lib/logger", () => ({
  log: { debug() {}, info() {}, warn() {}, error() {} },
}));

type Open = (store: GameStore, user: User, seed: string) => Promise<OpenResult | PackAnswer>;

const stored: Open = (store, user, seed) => openPackForUser(user, PACK, { seed }, store);
/** Looks if it can, then keeps or swaps what it saw. */
const lookThen = (action: "keep" | "swap"): Open => async (store, user, seed) => {
  const answer = await openPackForUser(user, PACK, { seed, canLook: true }, store);
  if (!isLook(answer)) return answer;
  const choice = { action, mask_ids: answer.look.masks.map((m) => m.mask_id) };
  return openPackForUser(user, PACK, { seed: `${seed}-chosen`, canLook: true, choice }, store);
};
const gift = (key: string): Open => (store, user, seed) => openGiftForUser(user, key, { seed }, store);

/** Every gift below is waiting for these. */
const PLAYERS: (() => UserMask[])[] = [
  () => [
    owned("1", { level: 2, unlocked_colors: ["standard", "red"] }),
    owned("2", { unlocked_colors: ["blue"] }),
    owned("5", { level: 5, unlocked_colors: ["white"] }),
    owned("7", { level: 5, unlocked_colors: ["perriwinkle"] }),
    owned("13", { unlocked_colors: ["gold"], equipped_color: "gold" }),
  ],
  () => [
    ...villager("ga").map((mask) => ({
      ...mask,
      level: mask.mask_id === "1" ? 2 : 5,
      unlocked_colors: mask.mask_id === "5" ? ["blue", "white"] : mask.unlocked_colors,
    })),
    owned("13", { unlocked_colors: ["gold"], equipped_color: "gold" }),
  ],
];

const WAYS: [string, Open][] = [
  ["a stored pack", stored],
  ["a look, kept", lookThen("keep")],
  ["a look, swapped", lookThen("swap")],
  ["a pack called forward", (store, user, seed) => openTimePackForUser(user, { seed }, store)],
  ["the starter pack", (store, _, seed) => openTutorialCommonsOnlyPack(true, PLAYER, { seed }, store)],
  ["the crab's pack", gift("level:7:5")],
  ["the crab's better pack", gift("level:1:2")],
  ["a region's pack", gift("ally:gali")],
  ["a friend's pack", gift(friendPackKey("1"))],
];

/** What 150 packs bring to players on the whole island, some with a Rare that's due. */
async function record(open: Open): Promise<string> {
  const packs: unknown[] = [];
  for (let i = 0; i < 150; i += 1) {
    const store = await playerWith(PLAYERS[i % PLAYERS.length](), 2, [{ id: "1", from: "Lena" }]);
    await syncStory(PLAYER, store);
    await store.saveCompanyMember(PLAYER, { character: "you", worn: { mask_id: "13", color: "gold" } });
    const progress = (await store.getUserPackProgress(PLAYER, PACK))!;
    await store.upsertUserPackProgress({ ...progress, pity_counter: i % 5 === 0 ? 20 : 3 });
    const answer = await open(store, await store.getOrCreateUser(true, PLAYER), `engine-${i}`);
    if (isLook(answer)) throw new Error("a look isn't a pack");
    packs.push([answer.pity_counter, answer.masks]);
  }
  return createHash("sha256").update(JSON.stringify(packs)).digest("hex").slice(0, 16);
}

// Written down before the pack flows knew about exploring, so a change here means that
// everyone's packs have changed. tests/drawSequence.test.ts does the same for the draw alone.
describe("packs from the whole island, and every gift", () => {
  it("bring the same as before exploring", async () => {
    const all: string[] = [];
    for (const [name, open] of WAYS) all.push(`${name}: ${await record(open)}`);
    expect(all).toMatchInlineSnapshot(`
      [
        "a stored pack: 02eb05dde28ec85b",
        "a look, kept: bfacf9ba325c779e",
        "a look, swapped: 66eae220b4540af6",
        "a pack called forward: 02eb05dde28ec85b",
        "the starter pack: f3625d82fac7335d",
        "the crab's pack: 4252ca34074c02a0",
        "the crab's better pack: 94119fe77be6930a",
        "a region's pack: bddc76f33ca13f54",
        "a friend's pack: 4252ca34074c02a0",
      ]
    `);
  });
});
