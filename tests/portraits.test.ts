import { expect, it } from "vitest";
import { selectableColors } from "../lib/maskColors";
import { displayColor, portraitMask } from "../lib/portraits";
import type { CollectionMask, CompanyMember } from "../lib/types";

const mask = (mask_id: string, ...unlocked_colors: string[]) => ({
  mask_id, unlocked_colors, owned_count: 1, level: 1,
});

it("prefers the original shape, then the first wearable tribe without changing equipment", () => {
  const gali: CompanyMember = { character: "gali", worn: { mask_id: "5", color: "blue" } };
  const found = [mask("5", "blue"), mask("1", "red"), mask("3", "blue")];
  expect(portraitMask(gali, found)).toEqual({ mask_id: "3", color: "blue" });
  expect(portraitMask(gali, [...found, mask("2", "blue")])).toEqual({ mask_id: "2", color: "blue" });
  expect(gali.worn?.mask_id).toBe("5");
});

it("puts Ko before Onu even for the Noble masks", () => {
  const vakama: CompanyMember = { character: "vakama", worn: { mask_id: "11", color: "orange" } };
  expect(portraitMask(vakama, [mask("11", "orange"), mask("12", "orange")])?.mask_id).toBe("12");
});

it("uses original paint before tribal colors and keeps plain gray as a fallback", () => {
  const color = (...colors: string[]) => displayColor({
    ...mask("3", ...colors), rarity: "RARE", equipped_color: "standard",
  } as CollectionMask);
  expect(color("standard", "red", "green")).toBe("green");
  expect(color("standard", "black", "blue")).toBe("blue");
  expect(color("standard")).toBe("standard");
});

it("interleaves both palettes in tribal order regardless of discovery order", () => {
  const colors = ["red", "orange", "blue", "perriwinkle", "green", "lime",
    "brown", "tan", "white", "light gray", "black", "dark gray"];
  expect(selectableColors({ rarity: "COMMON", unlocked_colors: [...colors].reverse() })).toEqual(colors);
});
