import { createHash } from "crypto";
import { describe, expect, it } from "vitest";
import { noBuffs } from "../lib/buffs";
import { openMasks, pickMasks, seededRandom, type HiddenColor, type Odds, type Search } from "../lib/draw";
import { ALLIES, type Allies } from "../lib/story/milestones";
import type { UserMask } from "../lib/types";
import { PLAYER, owned, playerWith } from "./fakePlayer";

interface Pack {
  odds: Odds[];
  allies?: Allies;
  search?: Search;
  hidden?: HiddenColor[];
}

const PACKS: [string, Pack][] = [
  ["an ordinary pack", { odds: ["normal", "normal"] }],
  ["one with a Rare due", { odds: ["rare-or-better", "normal"] }],
  ["the starter's Commons", { odds: ["common", "common"] }],
  ["a region's gift", { odds: ["common", "rare"], allies: ALLIES[1] }],
  ["one with favorites", { odds: ["normal", "normal"], search: { favorites: { common: "9", rare: "2" }, lift: 3.8 } }],
  ["one with hidden colors", { odds: ["normal", "normal"], hidden: [{ mask_id: "7", color: "blue", chance: 0.5 }] }],
];

const PLAYERS: UserMask[][] = [
  [],
  [owned("1", { unlocked_colors: ["red"] }), owned("7", { essence: 450 }), owned("9", { unlocked_colors: ["lime"] })],
  Array.from({ length: 13 }, (_, i) => owned(String(i + 1), { unlocked_colors: i === 12 ? ["gold"] : ["standard", "blue"] })),
];

/**
 * What 600 packs bring, and how many numbers each asks for. Written down before exploring
 * was built, so a change here means that everyone's packs have changed.
 */
async function record({ odds, allies, search, hidden }: Pack): Promise<{ numbers: number; packs: string }> {
  const packs: unknown[] = [];
  let numbers = 0;
  for (let seed = 0; seed < 600; seed += 1) {
    const masks = PLAYERS[seed % PLAYERS.length];
    const powers = seed % 2 === 0 ? noBuffs() : { ...noBuffs(), rarity_odds: 1, discovery: 0.5, color_variants: 0.7, protodermis: 1 };
    const next = seededRandom(`sequence-${seed}`);
    const before = numbers;
    const rand = () => { numbers += 1; return next(); };
    const inside = pickMasks(odds, powers, masks, rand, allies, search);
    const opened = await openMasks(await playerWith(masks), {
      userId: PLAYER, masks, powers, inside, rand, allies, hidden, favorites: search?.favorites,
    });
    packs.push([numbers - before, ...opened.map((m) => [m.mask_id, m.color, m.essence_awarded, m.final_level_after])]);
  }
  return { numbers, packs: createHash("sha256").update(JSON.stringify(packs)).digest("hex").slice(0, 16) };
}

describe("draws outside exploration", () => {
  it("keep their results and ask for the same numbers", async () => {
    const all: string[] = [];
    for (const [name, pack] of PACKS) {
      const { numbers, packs } = await record(pack);
      all.push(`${name}: ${numbers} numbers, ${packs}`);
    }
    expect(all).toMatchInlineSnapshot(`
      [
        "an ordinary pack: 4123 numbers, 61cbf34b80a1e2f4",
        "one with a Rare due: 4054 numbers, 79fc58ef01a0f8cd",
        "the starter's Commons: 2968 numbers, 762688ad6f2446bf",
        "a region's gift: 1745 numbers, 4e1c4a98946427ae",
        "one with favorites: 4493 numbers, b1151651ba9a7a45",
        "one with hidden colors: 4129 numbers, 35f41b967350a1ae",
      ]
    `);
  });
});
