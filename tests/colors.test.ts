import { describe, expect, it } from "vitest";
import {
  BODY_TONE,
  MASK_COLORS,
  MASK_SHADES,
  colorToHex,
  maskColorKey,
  maskColorSlug,
  type MaskColor,
} from "../lib/colors";
import { getAvailableColors } from "../lib/maskColors";
import { masks } from "../lib/staticData";

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

describe("mask shades", () => {
  it.each(MASK_COLORS)("%s has seven shades that get steadily lighter", (color) => {
    expect(MASK_SHADES[color]).toHaveLength(7);
    for (const shade of MASK_SHADES[color]) expect(shade).toMatch(/^#[0-9a-f]{6}$/);
    const light = MASK_SHADES[color].map(luminance);
    for (let i = 1; i < 7; i++) expect(light[i]).toBeGreaterThan(light[i - 1]);
  });

  it("covers every color a mask can have", () => {
    for (const m of masks)
      for (const c of getAvailableColors(m.base_rarity, m.generation, m.original_color))
        expect(MASK_COLORS).toContain(c);
  });

  it("keeps the grays apart", () => {
    const body = (c: MaskColor) => luminance(MASK_SHADES[c][BODY_TONE]);
    const order = (["black", "dark gray", "standard", "light gray", "white"] as const).map(body);
    for (let i = 1; i < order.length; i++)
      expect(order[i] - order[i - 1]).toBeGreaterThanOrEqual(18);
  });
});

describe("mask color names", () => {
  it("reads any stored color as a known one", () => {
    expect(maskColorKey(" Light Gray ")).toBe("light gray");
    for (const odd of [null, undefined, "", "#ff0000", "teal", "constructor"])
      expect(maskColorKey(odd)).toBe("standard");
  });

  it("gives a swatch the mask's main paint", () => {
    expect(colorToHex("red")).toBe(MASK_SHADES.red[BODY_TONE]);
    expect(colorToHex("teal")).toBe(MASK_SHADES.standard[BODY_TONE]);
  });

  it("makes file names", () => expect(maskColorSlug("light gray")).toBe("light-gray"));

  it("keeps yellow and purple apart from their neighbors", () => {
    expect(MASK_COLORS).toContain("yellow");
    expect(MASK_COLORS).toContain("purple");
    const rgb = (color: string) =>
      [1, 3, 5].map((i) => parseInt(colorToHex(color).slice(i, i + 2), 16));
    const apart = (a: string, b: string) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
    ["gold", "tan", "orange", "lime"].forEach((c) => expect(apart("yellow", c)).toBeGreaterThan(60));
    ["blue", "black", "red", "brown"].forEach((c) => expect(apart("purple", c)).toBeGreaterThan(60));
  });
});
