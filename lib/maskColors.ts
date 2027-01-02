import { HOME_VILLAGES } from "./company/cast";
import type { MePayload, Rarity } from "./types";

const tribalColors = HOME_VILLAGES.flatMap(({ residents }) => residents.map(({ color }) => color));

function rank(color: string) {
  const index = tribalColors.indexOf(color);
  return index < 0 ? tribalColors.length : index;
}

/** Only colors found for this mask, with gray first when owned. */
export function selectableColors(mask: { rarity: Rarity; unlocked_colors: string[] }): string[] {
  const unlocked = new Set(mask.unlocked_colors);
  const hasGray = unlocked.delete("standard");
  const colors = Array.from(unlocked).sort((a, b) => rank(a) - rank(b));
  return hasGray && mask.rarity !== "MYTHIC" ? ["standard", ...colors] : colors;
}

/** `me` with a colour the server has confirmed, without waiting for a refetch. */
export function applySavedColor(me: MePayload, maskId: string, color: string): MePayload {
  return {
    ...me,
    collection: me.collection.map((mask) =>
      mask.mask_id === maskId ? { ...mask, equipped_color: color } : mask,
    ),
  };
}

const COLOR_PALETTES_BY_SET_AND_RARITY: Record<
  string,
  Record<Rarity, string[]>
> = {
  "1": {
    COMMON: [
      "standard",
      "orange",
      "perriwinkle",
      "lime",
      "tan",
      "light gray",
      "dark gray",
    ],
    RARE: ["standard", "red", "blue", "green", "brown", "white", "black"],
    MYTHIC: [],
  },
};

const DEFAULT_COLORS_BY_RARITY: Record<Rarity, string[]> = {
  COMMON: [
    "standard",
    "orange",
    "perriwinkle",
    "lime",
    "tan",
    "light gray",
    "dark gray",
  ],
  RARE: ["standard", "red", "blue", "green", "brown", "white", "black"],
  MYTHIC: [],
};

// available colors depend on rarity and set id
export function getAvailableColors(
  rarity: Rarity,
  setId: number,
  originalColor?: string,
): string[] {
  // MYTHIC masks are single-color only: their original color.
  if (rarity === "MYTHIC") {
    return originalColor ? [originalColor] : [];
  }

  const setPalette = COLOR_PALETTES_BY_SET_AND_RARITY[setId]?.[rarity];

  const palette = setPalette?.length ? setPalette : DEFAULT_COLORS_BY_RARITY[rarity];
  // A mask can always unlock the color it was originally worn in.
  if (originalColor && !palette.includes(originalColor)) {
    return [...palette, originalColor];
  }
  return palette;
}
