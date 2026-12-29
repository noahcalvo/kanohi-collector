import { describe, expect, it } from "vitest";
import { MASK_COLORS, colorToHex } from "../lib/colors";
import { burstPixels, hasStillGlow, revealColors, revealEffects } from "../lib/revealEffects";

const pull = { is_new: false, was_color_new: false, color: "standard" };
const unlock = { is_new: true, was_color_new: true, color: "red" };

describe("revealEffects", () => {
  it("grows with rarity for a new mask", () => {
    const common = revealEffects({ ...unlock, rarity: "COMMON" });
    const rare = revealEffects({ ...unlock, rarity: "RARE" });
    const mythic = revealEffects({ ...unlock, rarity: "MYTHIC", color: "gold" });

    expect(common).toMatchObject({ bloom: null, rays: false });
    expect(rare).toMatchObject({ bloom: "full", rays: false });
    expect(mythic).toMatchObject({ bloom: "full", rays: true });
    expect(common.pixels).toBeGreaterThan(0);
    expect(rare.pixels).toBeGreaterThan(common.pixels);
    expect(mythic.pixels).toBeGreaterThan(rare.pixels);
  });

  it("gives a Rare duplicate only a faint bloom, and a Common one nothing", () => {
    const none = { bloom: null, pixels: 0, rays: false };
    expect(revealEffects({ ...pull, rarity: "RARE", color: "red" })).toEqual({
      ...none,
      bloom: "faint",
    });
    expect(revealEffects({ ...pull, rarity: "COMMON", color: "red" })).toEqual(none);
  });

  it.each(["standard", "white", "black"])(
    "has no borrowed bloom behind a %s mask that unlocks no color",
    (color) => {
      expect(revealEffects({ ...pull, rarity: "RARE", color }).bloom).toBeNull();
      const fresh = revealEffects({ ...pull, rarity: "RARE", color, is_new: true });
      expect(fresh.bloom).toBeNull();
      expect(fresh.pixels).toBeGreaterThan(0);
    },
  );

  it("lends a bloom to a white mask that unlocks its color", () => {
    expect(revealEffects({ ...unlock, rarity: "RARE", color: "white" }).bloom).toBe("full");
  });

  it("lends one to gray only when it's found later, on a mask you already had", () => {
    const gray = { ...unlock, rarity: "RARE" as const, color: "standard" };
    expect(revealEffects(gray).bloom).toBeNull();
    expect(revealEffects({ ...gray, is_new: false }).bloom).toBe("faint");
  });

  it("celebrates a Mythic even when it is a duplicate", () => {
    expect(revealEffects({ ...pull, rarity: "MYTHIC", color: "gold" })).toEqual(
      revealEffects({ ...unlock, rarity: "MYTHIC", color: "gold" }),
    );
  });
});

describe("hasStillGlow", () => {
  it("needs a new color for a new Rare", () => {
    expect(hasStillGlow({ ...unlock, rarity: "RARE" })).toBe(true);
    expect(hasStillGlow({ ...pull, rarity: "RARE", is_new: true })).toBe(false);
  });

  it("is never there for a Common", () => {
    expect(hasStillGlow({ ...unlock, rarity: "COMMON" })).toBe(false);
  });

  it("stays off for a duplicate and on for a Mythic", () => {
    expect(hasStillGlow({ ...pull, rarity: "RARE", color: "red" })).toBe(false);
    expect(hasStillGlow({ ...pull, rarity: "MYTHIC", color: "gold" })).toBe(true);
  });
});

describe("revealColors", () => {
  it("uses the mask's own color", () => {
    expect(revealColors("red").pixels).toContain(colorToHex("red"));
    expect(revealColors("gold").pixels).toContain(colorToHex("gold"));
  });

  // Faded over the pale page, a dark color only looks dirty.
  it("brightens a dark color for the bloom", () => {
    const red = (hex: string) => parseInt(hex.slice(1, 3), 16);
    expect(red(revealColors("gold").bloom)).toBeGreaterThan(220);
    expect(red(revealColors("brown").bloom)).toBeGreaterThan(200);
  });

  // Their own color would leave the pale page as empty as before.
  it.each(["standard", "white", "light gray", "dark gray", "black"])(
    "lends a %s mask the color of protodermis",
    (color) => {
      const { bloom } = revealColors(color);
      expect(bloom).toBe(revealColors("standard").bloom);
      expect(bloom).not.toBe(colorToHex("standard"));
    },
  );

  it("lends it to no other color", () => {
    const own = MASK_COLORS.filter((color) => revealColors(color).pixels[0] === colorToHex(color));
    expect(own).toHaveLength(MASK_COLORS.length - 5);
  });

  it("gives the pixels several shades", () => {
    expect(new Set(revealColors("blue").pixels).size).toBe(4);
  });
});

describe("burstPixels", () => {
  it("is the same every time, so a re-render moves nothing", () => {
    expect(burstPixels(20)).toEqual(burstPixels(20));
  });

  it("spreads pixels to every side, clear of the mask", () => {
    const pixels = burstPixels(26);
    expect(pixels).toHaveLength(26);
    for (const right of [true, false]) {
      for (const down of [true, false]) {
        const side = pixels.filter((p) => p.x > 0 === right && p.y > 0 === down);
        expect(side.length).toBeGreaterThanOrEqual(4);
      }
    }
    pixels.forEach((p) => expect(Math.hypot(p.x, p.y)).toBeGreaterThan(130));
  });

  it("looks scattered: neighbours fly different distances, not along a spiral", () => {
    const around = burstPixels(72)
      .map((p) => ({ angle: Math.atan2(p.y / 0.9, p.x / 1.25), reach: Math.hypot(p.x / 1.25, p.y / 0.9) }))
      .sort((a, b) => a.angle - b.angle);
    const steps = around.slice(1).map((p, i) => Math.abs(p.reach - around[i].reach));
    const mean = steps.reduce((sum, step) => sum + step, 0) / steps.length;
    expect(mean).toBeGreaterThan(40);
  });
});
