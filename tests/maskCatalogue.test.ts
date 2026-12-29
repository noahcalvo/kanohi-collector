import { describe, it, expect } from "vitest";
import { MAX_LEVEL_BY_RARITY } from "../lib/constants";
import { mePayload, openPack } from "../lib/engine";
import { getAvailableColors } from "../lib/maskColors";
import { compareMaskIds } from "../lib/maskOrder";
import { buildOpenResultReplay } from "../lib/packs/replay";
import { masks } from "../lib/staticData";
import { createMemoryStore } from "../lib/store/memoryStore";

const colorsFor = (mask: (typeof masks)[number]) =>
  getAvailableColors(mask.base_rarity, mask.generation, mask.original_color);

describe("mask catalogue", () => {
  it.each(masks)("$name has the max level of its rarity", (mask) => {
    expect(mask.max_level).toBe(MAX_LEVEL_BY_RARITY[mask.base_rarity]);
  });

  it.each(masks.filter((m) => m.base_rarity !== "MYTHIC"))(
    "$name can unlock its original color",
    (mask) => {
      expect(colorsFor(mask)).toContain(mask.original_color);
    },
  );

  it.each(masks)("$name lists each color once", (mask) => {
    const colors = colorsFor(mask);
    expect(new Set(colors).size).toBe(colors.length);
  });

  it.each(masks)("$name has a height on the head", (mask) => {
    // Missing, or far off, and the eyes wouldn't show through its eye holes.
    expect(mask.maskOffsetY).toBeLessThan(0);
    expect(mask.maskOffsetY).toBeGreaterThanOrEqual(-16);
  });

  it("sends that height with a fresh pack and with its replay", async () => {
    const store = createMemoryStore({ seedUserId: "user-1", seedPackId: "free_daily_v1" });
    const fresh = await openPack(true, "user-1", "free_daily_v1", { seed: "seed-1" }, store);
    const heightOf = (id: string) => masks.find((m) => m.mask_id === id)!.maskOffsetY;
    expect(fresh.masks.map((m) => m.offsetY)).toEqual(fresh.masks.map((m) => heightOf(m.mask_id)));

    const replay = buildOpenResultReplay(
      fresh.masks.map((m, idx) => ({
        idx,
        maskId: m.mask_id,
        rarity: m.rarity,
        color: m.color,
        isNew: m.is_new,
        wasColorNew: m.was_color_new,
        essenceAwarded: m.essence_awarded,
        essenceRemaining: m.essence_remaining,
        finalEssenceRemaining: m.final_essence_remaining,
        levelBefore: m.level_before,
        levelAfter: m.level_after,
        finalLevelAfter: m.final_level_after,
        unlockedColors: m.unlocked_colors,
      })),
      fresh.pity_counter,
    );
    expect(replay).toEqual(fresh);
  });

  it("leaves Huna's colors unchanged", () => {
    expect(getAvailableColors("COMMON", 1, "orange")).toEqual([
      "standard",
      "orange",
      "perriwinkle",
      "lime",
      "tan",
      "light gray",
      "dark gray",
    ]);
  });
});

describe("mask order", () => {
  it("sorts ids by number", () => {
    expect(["10", "7", "12", "1"].sort(compareMaskIds)).toEqual(["1", "7", "10", "12"]);
  });

  it("returns the collection in mask order", async () => {
    const store = createMemoryStore({ seedUserId: "user-1" });
    for (const maskId of ["10", "7", "12"]) {
      await store.upsertUserMask({
        id: `mask-${maskId}`,
        user_id: "user-1",
        mask_id: maskId,
        owned_count: 1,
        essence: 0,
        level: 1,
        equipped_slot: "NONE",
        unlocked_colors: ["standard"],
        equipped_color: "standard",
        last_acquired_at: new Date(),
      });
    }

    const me = await mePayload(true, "user-1", store);

    expect(me.collection.map((m) => m.mask_id)).toEqual(["1", "7", "10", "12"]);
  });
});
