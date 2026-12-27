import type { Rarity } from "./types";

/** The colours a player can put on an owned mask: gray first, except on Mythics. */
export function selectableColors(mask: { rarity: Rarity; unlocked_colors: string[] }): string[] {
  const unlocked = Array.from(new Set(mask.unlocked_colors));
  if (mask.rarity === "MYTHIC") return unlocked;
  return ["standard", ...unlocked.filter((color) => color !== "standard")];
}
