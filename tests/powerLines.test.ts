import { describe, expect, it } from "vitest";
import { powerOf } from "../app/lib/companyPower";
import { computeMaskBuffValue, formatBuffValue } from "../lib/clientConstants";
import { MAX_LEVEL_BY_RARITY } from "../lib/constants";
import { compareMaskIds } from "../lib/maskOrder";
import { masks } from "../lib/staticData";
import type { OwnedMask } from "../lib/types";

/** A mask's line at every level: at full power, then at half. */
const linesAt = (share: 1 | 0.5) =>
  [...masks]
    .sort((a, b) => compareMaskIds(a.mask_id, b.mask_id))
    .map((mask) => {
      const lines = Array.from({ length: MAX_LEVEL_BY_RARITY[mask.base_rarity] }, (_, index) =>
        formatBuffValue(mask.buff_type, computeMaskBuffValue(mask.buff_base_value, index + 1, share)),
      );
      return `${mask.name} ${share}: ${lines.join(" | ")}`;
    });

describe("power lines", () => {
  it("says what it always has for every mask", () => {
    expect([...linesAt(1), ...linesAt(0.5)]).toMatchInlineSnapshot(`
      [
        "Hau 1: +1 pack storage | +2 pack storage | +3 pack storage | +4 pack storage | +5 pack storage",
        "Kaukau 1: +10.0% discovery | +20.0% discovery | +30.0% discovery | +40.0% discovery | +50.0% discovery",
        "Miru 1: +10.0% protodermis | +20.0% protodermis | +30.0% protodermis | +40.0% protodermis | +50.0% protodermis",
        "Kakama 1: -33m cooldown | -1.0h cooldown | -1.4h cooldown | -1.7h cooldown | -2.0h cooldown",
        "Akaku 1: Sees into 10% of packs | Sees into 20% of packs | Sees into 30% of packs | Sees into 40% of packs | Sees into 50% of packs",
        "Pakari 1: +10.0% rare rarity boost | +20.0% rare rarity boost | +20.0% rare rarity boost | +20.0% rare rarity boost | +20.0% rare rarity boost",
        "Huna 1: +1% color unlock | +2% color unlock | +3% color unlock | +4% color unlock | +5% color unlock | +6% color unlock | +7% color unlock | +8% color unlock | +9% color unlock | +10% color unlock",
        "Rau 1: +2.0% protodermis | +4.0% protodermis | +6.0% protodermis | +8.0% protodermis | +10.0% protodermis | +12.0% protodermis | +14.0% protodermis | +16.0% protodermis | +18.0% protodermis | +20.0% protodermis",
        "Mahiki 1: -4m cooldown | -7m cooldown | -10m cooldown | -14m cooldown | -17m cooldown | -20m cooldown | -24m cooldown | -27m cooldown | -30m cooldown | -33m cooldown",
        "Komau 1: +1.0% rare rarity boost | +2.0% rare rarity boost | +3.0% rare rarity boost | +4.0% rare rarity boost | +5.0% rare rarity boost | +6.0% rare rarity boost | +7.0% rare rarity boost | +8.0% rare rarity boost | +9.0% rare rarity boost | +10.0% rare rarity boost",
        "Ruru 1: +1.0% discovery | +2.0% discovery | +3.0% discovery | +4.0% discovery | +5.0% discovery | +6.0% discovery | +7.0% discovery | +8.0% discovery | +9.0% discovery | +10.0% discovery",
        "Matatu 1: +0.5 pack storage | +1 pack storage | +1.5 pack storage | +2 pack storage | +2.5 pack storage | +3 pack storage | +3.5 pack storage | +4 pack storage | +4.5 pack storage | +5 pack storage",
        "Vahi 1: 1 extra pack every 20 hours | 2 extra packs every 20 hours | 3 extra packs every 20 hours",
        "Hau 0.5: +0.5 pack storage | +1 pack storage | +1.5 pack storage | +2 pack storage | +2.5 pack storage",
        "Kaukau 0.5: +5.0% discovery | +10.0% discovery | +15.0% discovery | +20.0% discovery | +25.0% discovery",
        "Miru 0.5: +5.0% protodermis | +10.0% protodermis | +15.0% protodermis | +20.0% protodermis | +25.0% protodermis",
        "Kakama 0.5: -17m cooldown | -33m cooldown | -47m cooldown | -1.0h cooldown | -1.2h cooldown",
        "Akaku 0.5: Sees into 5% of packs | Sees into 10% of packs | Sees into 15% of packs | Sees into 20% of packs | Sees into 25% of packs",
        "Pakari 0.5: +5.0% rare rarity boost | +10.0% rare rarity boost | +15.0% rare rarity boost | +20.0% rare rarity boost | +20.0% rare rarity boost",
        "Huna 0.5: +1% color unlock | +1% color unlock | +2% color unlock | +2% color unlock | +3% color unlock | +3% color unlock | +4% color unlock | +4% color unlock | +5% color unlock | +5% color unlock",
        "Rau 0.5: +1.0% protodermis | +2.0% protodermis | +3.0% protodermis | +4.0% protodermis | +5.0% protodermis | +6.0% protodermis | +7.0% protodermis | +8.0% protodermis | +9.0% protodermis | +10.0% protodermis",
        "Mahiki 0.5: -2m cooldown | -4m cooldown | -5m cooldown | -7m cooldown | -9m cooldown | -10m cooldown | -12m cooldown | -14m cooldown | -16m cooldown | -17m cooldown",
        "Komau 0.5: +0.5% rare rarity boost | +1.0% rare rarity boost | +1.5% rare rarity boost | +2.0% rare rarity boost | +2.5% rare rarity boost | +3.0% rare rarity boost | +3.5% rare rarity boost | +4.0% rare rarity boost | +4.5% rare rarity boost | +5.0% rare rarity boost",
        "Ruru 0.5: +0.5% discovery | +1.0% discovery | +1.5% discovery | +2.0% discovery | +2.5% discovery | +3.0% discovery | +3.5% discovery | +4.0% discovery | +4.5% discovery | +5.0% discovery",
        "Matatu 0.5: +0.25 pack storage | +0.5 pack storage | +0.75 pack storage | +1 pack storage | +1.25 pack storage | +1.5 pack storage | +1.75 pack storage | +2 pack storage | +2.25 pack storage | +2.5 pack storage",
        "Vahi 0.5: 0.5 extra packs every 20 hours | 1 extra pack every 20 hours | 1.5 extra packs every 20 hours",
      ]
    `);
  });

  it("takes a companion's part seriously", () => {
    // What a companion gives doesn't come from the mask's level, so none has to be owned.
    const masks: OwnedMask[] = [];
    expect(powerOf("onepu", { mask_id: "6", color: "purple" }, masks)).toEqual({ level: null, value: "+0.01% rarity odds", share: null });
    expect(powerOf("jaller", { mask_id: "1", color: "yellow" }, masks).value).toBe("Room for +0.01 packs");
    expect(powerOf("maku", { mask_id: "7", color: "blue" }, masks).value).toBe("+0.01% color variants");
  });

  it("is about favorites once the player can have them", () => {
    const masks = [
      { mask_id: "2", level: 5, owned_count: 1, unlocked_colors: ["blue"] },
      { mask_id: "1", level: 2, owned_count: 1, unlocked_colors: ["red"] },
    ];
    const kaukau = { mask_id: "2", color: "blue" };
    expect(powerOf("gali", kaukau, masks, true).value).toBe("+333% favorites");
    expect(powerOf("gali", kaukau, masks).value).toBe("+50.0% discovery");
    // At half power.
    expect(powerOf("you", kaukau, masks, true).value).toBe("+167% favorites");
    const hau = { mask_id: "1", color: "red" };
    expect(powerOf("tahu", hau, masks, true)).toEqual(powerOf("tahu", hau, masks));
  });
});
