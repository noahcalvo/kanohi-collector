import type { MePayload, Rarity } from "./types";

/** The colours a player can put on an owned mask: gray first, except on Mythics. */
export function selectableColors(mask: { rarity: Rarity; unlocked_colors: string[] }): string[] {
  const unlocked = Array.from(new Set(mask.unlocked_colors));
  if (mask.rarity === "MYTHIC") return unlocked;
  return ["standard", ...unlocked.filter((color) => color !== "standard")];
}

/**
 * The colour to write before equipping. Picks are saved as they're made, so
 * sending one again could overwrite a newer pick with a stale one. Mythics are
 * the exception: they have one colour, which an older row may not have stored.
 */
export function colorToSendOnEquip(mask: {
  rarity: Rarity;
  equipped_color: string;
}): string | undefined {
  return mask.rarity === "MYTHIC" ? mask.equipped_color : undefined;
}

/** `me` with a colour the server has confirmed, without waiting for a refetch. */
export function applySavedColor(me: MePayload, maskId: string, color: string): MePayload {
  const recolor = <T extends { mask_id: string; equipped_color: string }>(mask: T): T =>
    mask.mask_id === maskId ? { ...mask, equipped_color: color } : mask;
  return { ...me, collection: me.collection.map(recolor), equipped: me.equipped.map(recolor) };
}
