import { describe, it, expect } from "vitest";
import { MAX_LEVEL_BY_RARITY } from "../lib/constants";
import { getAvailableColors, mePayload } from "../lib/engine";
import { compareMaskIds } from "../lib/maskOrder";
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
