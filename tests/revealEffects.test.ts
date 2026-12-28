import { describe, expect, it } from "vitest";
import { burstPixels, revealColors, revealEffects } from "../lib/revealEffects";

describe("revealEffects", () => {
  it("grows with rarity for a new mask", () => {
    const common = revealEffects({ rarity: "COMMON", is_new: true });
    const rare = revealEffects({ rarity: "RARE", is_new: true });
    const mythic = revealEffects({ rarity: "MYTHIC", is_new: true });

    expect(common).toMatchObject({ faint: false, silhouette: false, rays: false });
    expect(rare).toMatchObject({ faint: false, silhouette: true, rays: false });
    expect(mythic).toMatchObject({ faint: false, silhouette: true, rays: true });
    expect(common.pixels).toBeGreaterThan(0);
    expect(rare.pixels).toBeGreaterThan(common.pixels);
    expect(mythic.pixels).toBeGreaterThan(rare.pixels);
  });

  it.each(["COMMON", "RARE"] as const)("gives a %s duplicate only a faint bloom", (rarity) => {
    expect(revealEffects({ rarity, is_new: false })).toEqual({
      faint: true,
      pixels: 0,
      silhouette: false,
      rays: false,
    });
  });

  it("celebrates a Mythic even when it is a duplicate", () => {
    expect(revealEffects({ rarity: "MYTHIC", is_new: false })).toEqual(
      revealEffects({ rarity: "MYTHIC", is_new: true }),
    );
  });
});

describe("revealColors", () => {
  it("uses the mask's own color", () => {
    expect(revealColors("red").bloom).toBe("#ff0000");
    expect(revealColors("gold").pixels).toContain("#b8860b");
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
      expect(bloom).not.toBe("#a3a3a3");
    },
  );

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
