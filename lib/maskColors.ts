import type { MePayload, Rarity } from "./types";

/** The colours a player can put on an owned mask: gray first, except on Mythics. */
export function selectableColors(mask: { rarity: Rarity; unlocked_colors: string[] }): string[] {
  const unlocked = Array.from(new Set(mask.unlocked_colors));
  if (mask.rarity === "MYTHIC") return unlocked;
  return ["standard", ...unlocked.filter((color) => color !== "standard")];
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
