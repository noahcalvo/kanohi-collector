import { describe, expect, it } from "vitest";
import { openPack, openTutorialCommonsOnlyPack } from "../lib/engine";
import type { OpenResult } from "../lib/types";
import { PACK, PLAYER, owned, playerWith } from "./fakePlayer";

const drawn = ({ masks, pity_counter }: OpenResult) =>
  [
    ...masks.map((m) =>
      [m.mask_id, m.color, m.rarity, `level ${m.level_after}`, m.is_new ? "new" : `+${m.essence_awarded}`].join(" "),
    ),
    `pity ${pity_counter}`,
  ].join(", ");
const seeds = (count: number) => Array.from({ length: count }, (_, i) => `s${i}`);

/** Gali brings discovery, Vakama more colors, Onua better odds. */
const powers = () => [
  owned("2", { level: 5, unlocked_colors: ["blue"], equipped_color: "blue" }),
  owned("6", { level: 5, unlocked_colors: ["black"], equipped_color: "black" }),
  owned("7", { level: 10, unlocked_colors: ["orange"], equipped_color: "orange" }),
];

// What a seed draws must never change: saved seeds are how a pack is looked into later.
describe("the draw", () => {
  it("draws the same daily packs from the same seeds", async () => {
    const packs: string[] = [];
    for (const seed of seeds(20)) {
      const rareIsDue = packs.length % 2 === 0;
      const store = await playerWith(rareIsDue ? [owned("1"), owned("7", { essence: 450 })] : powers());
      const progress = (await store.getUserPackProgress(PLAYER, PACK))!;
      if (rareIsDue) await store.upsertUserPackProgress({ ...progress, pity_counter: 20 });
      packs.push(`${seed}: ${drawn(await openPack(true, PLAYER, PACK, { seed }, store))}`);
    }
    expect(packs).toMatchInlineSnapshot(`
      [
        "s0: 5 standard RARE level 1 new, 12 standard COMMON level 1 new, pity 0",
        "s1: 12 standard COMMON level 1 new, 8 standard COMMON level 1 new, pity 1",
        "s2: 6 standard RARE level 1 new, 6 black RARE level 1 +100, pity 0",
        "s3: 10 standard COMMON level 1 new, 9 standard COMMON level 1 new, pity 1",
        "s4: 6 green RARE level 1 new, 10 standard COMMON level 1 new, pity 0",
        "s5: 9 standard COMMON level 1 new, 9 standard COMMON level 1 +100, pity 1",
        "s6: 6 black RARE level 1 new, 8 orange COMMON level 1 new, pity 0",
        "s7: 8 tan COMMON level 1 new, 10 standard COMMON level 1 new, pity 1",
        "s8: 2 standard RARE level 1 new, 10 standard COMMON level 1 new, pity 0",
        "s9: 3 standard RARE level 1 new, 10 lime COMMON level 1 new, pity 0",
        "s10: 3 standard RARE level 1 new, 8 perriwinkle COMMON level 1 new, pity 0",
        "s11: 10 tan COMMON level 1 new, 11 standard COMMON level 1 new, pity 1",
        "s12: 2 standard RARE level 1 new, 9 standard COMMON level 1 new, pity 0",
        "s13: 11 standard COMMON level 1 new, 10 standard COMMON level 1 new, pity 1",
        "s14: 3 standard RARE level 1 new, 12 standard COMMON level 1 new, pity 0",
        "s15: 7 standard COMMON level 10 +100, 12 tan COMMON level 1 new, pity 1",
        "s16: 6 standard RARE level 1 new, 12 standard COMMON level 1 new, pity 0",
        "s17: 10 dark gray COMMON level 1 new, 11 standard COMMON level 1 new, pity 1",
        "s18: 2 brown RARE level 1 new, 9 standard COMMON level 1 new, pity 0",
        "s19: 10 standard COMMON level 1 new, 9 standard COMMON level 1 new, pity 1",
      ]
    `);
  });

  it("draws the same tutorial packs from the same seeds", async () => {
    const packs: string[] = [];
    for (const seed of seeds(10)) {
      const store = await playerWith([]);
      packs.push(`${seed}: ${drawn(await openTutorialCommonsOnlyPack(true, PLAYER, { seed }, store))}`);
    }
    expect(packs).toMatchInlineSnapshot(`
      [
        "s0: 8 perriwinkle COMMON level 1 new, 9 lime COMMON level 1 new, pity 0",
        "s1: 8 dark gray COMMON level 1 new, 11 standard COMMON level 1 new, pity 0",
        "s2: 8 tan COMMON level 1 new, 7 standard COMMON level 1 new, pity 0",
        "s3: 8 standard COMMON level 1 new, 10 standard COMMON level 1 new, pity 0",
        "s4: 9 dark gray COMMON level 1 new, 11 standard COMMON level 1 new, pity 0",
        "s5: 11 orange COMMON level 1 new, 7 standard COMMON level 1 new, pity 0",
        "s6: 9 lime COMMON level 1 new, 12 white COMMON level 1 new, pity 0",
        "s7: 11 dark gray COMMON level 1 new, 8 standard COMMON level 1 new, pity 0",
        "s8: 11 standard COMMON level 1 new, 8 light gray COMMON level 1 new, pity 0",
        "s9: 7 standard COMMON level 1 new, 7 standard COMMON level 1 +100, pity 0",
      ]
    `);
  });
});
