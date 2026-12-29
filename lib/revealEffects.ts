import { brightenHex, colorToHex, isGrayish, mixHex, rgbToHex } from "./colors";
import { newColorLabel } from "./revealCopy";
import type { Allies } from "./story/milestones";
import type { Character, DrawResultItem, Rarity } from "./types";

// What plays behind a mask as its color fills in. RevealEffects.tsx draws it.

export type RevealEffectSet = {
  /** Faint for a mask the player already had. Null for no bloom, as for every Common. */
  bloom: "full" | "faint" | null;
  /** Pixels in the burst. */
  pixels: number;
  rays: boolean;
};

const BURST_SIZE: Record<Rarity, number> = { COMMON: 26, RARE: 44, MYTHIC: 72 };

type Pull = Pick<DrawResultItem, "rarity" | "is_new" | "was_color_new" | "color">;

export function revealEffects(item: Pull): RevealEffectSet {
  const mythic = item.rarity === "MYTHIC";
  const celebrated = item.is_new || mythic;
  // Borrowed light isn't the mask's own, so it only shines for a color just unlocked.
  const blooms =
    mythic ||
    (item.rarity === "RARE" && (!borrowsColor(item.color) || newColorLabel(item) !== null));
  return {
    bloom: blooms ? (celebrated ? "full" : "faint") : null,
    pixels: celebrated ? BURST_SIZE[item.rarity] : 0,
    rays: mythic,
  };
}

/** Whether a mask's final card has a glow behind the art, in the color of its rarity. */
export function hasStillGlow(item: Pull): boolean {
  if (item.rarity === "MYTHIC") return true;
  return item.rarity === "RARE" && item.is_new && newColorLabel(item) !== null;
}

// The blue-green of the protodermis bar.
const PROTODERMIS = "#2dbfd4";

/** Gray, black and white wouldn't show on the pale page. */
const borrowsColor = (color: string) => isGrayish(colorToHex(color));

/**
 * The colors of a mask's effects: its own, or protodermis for one that is gray, black
 * or white, which wouldn't show on the pale page. Most pulls are plain gray.
 */
export function revealColors(color: string): { bloom: string; pixels: string[] } {
  const maskHex = colorToHex(color);
  const own = borrowsColor(color) ? PROTODERMIS : maskHex;
  // Faded over the pale page, a dark color only looks dirty.
  const bloom = brightenHex(own, 0.75);
  return {
    bloom,
    pixels: [
      own,
      mixHex(bloom, "#ffffff", 0.25),
      mixHex(own, "#000000", 0.35),
      mixHex(bloom, "#ffffff", 0.5),
    ],
  };
}

/** Two colors for the Toa and two for the Turaga. The gray ones lend the light of their eyes. */
export function alliesPixels({ toa, turaga }: Allies): string[] {
  const own = ({ color, eyes }: Character) =>
    color && !borrowsColor(color) ? colorToHex(color) : rgbToHex(eyes.glow);
  return [toa, turaga].map(own).flatMap((hex) => [hex, mixHex(brightenHex(hex, 0.75), "#ffffff", 0.25)]);
}

export type BurstPixel = {
  /** Where it flies to from the middle of the mask, in px. */
  x: number;
  y: number;
  size: number;
  durationMs: number;
};

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const PIXEL_SIZES = [7, 10, 13, 17];

/** Pixels for a burst. Looks random, but is the same each time. */
export function burstPixels(count: number): BurstPixel[] {
  return Array.from({ length: count }, (_, i) => {
    // Golden-angle steps never line up, so any count goes evenly to every side. The
    // distance must not follow the same ratio, or the pixels line up in a spiral.
    const angle = i * GOLDEN_ANGLE;
    const spread = (i * Math.SQRT2) % 1;
    const distance = 165 + spread * (130 + count * 1.5);
    return {
      x: Math.round(Math.cos(angle) * distance * 1.25),
      y: Math.round(Math.sin(angle) * distance * 0.9),
      size: PIXEL_SIZES[i % PIXEL_SIZES.length],
      durationMs: Math.round(1300 + ((i * 0.41) % 1) * 800),
    };
  });
}
