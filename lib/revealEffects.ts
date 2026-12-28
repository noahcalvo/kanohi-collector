import { brightenHex, colorToHex, isGrayish, mixHex } from "./colors";
import type { DrawResultItem, Rarity } from "./types";

// What plays behind a mask as it is revealed. RevealEffects.tsx draws it.

export type RevealEffectSet = {
  /** A paler bloom, for a mask the player already had. */
  faint: boolean;
  /** Pixels in the burst. */
  pixels: number;
  /** Shows the mask's dark shape first, then its color. */
  silhouette: boolean;
  rays: boolean;
};

const BURST_SIZE: Record<Rarity, number> = { COMMON: 26, RARE: 44, MYTHIC: 72 };

export function revealEffects({
  rarity,
  is_new,
}: Pick<DrawResultItem, "rarity" | "is_new">): RevealEffectSet {
  const mythic = rarity === "MYTHIC";
  if (!is_new && !mythic) return { faint: true, pixels: 0, silhouette: false, rays: false };
  return {
    faint: false,
    pixels: BURST_SIZE[rarity],
    silhouette: rarity !== "COMMON",
    rays: mythic,
  };
}

// The blue-green of the protodermis bar.
const PROTODERMIS = "#2dbfd4";

/**
 * The colors of a mask's effects: its own, or protodermis for one that is gray, black
 * or white, which wouldn't show on the pale page. Most pulls are plain gray.
 */
export function revealColors(color: string): { bloom: string; pixels: string[] } {
  const maskHex = colorToHex(color);
  const own = isGrayish(maskHex) ? PROTODERMIS : maskHex;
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
