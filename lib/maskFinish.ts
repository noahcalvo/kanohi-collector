import { maskColorKey } from "./colors";
import type { Rarity } from "./types";

// How a mask looks in the light. Color decides the finish, rarity the extras.

/** Brushed metal, glossy plastic, or gold that flows. */
export type MaskFinish = "brushed" | "glossy" | "molten";

export function maskFinish(color: string, rarity: Rarity): MaskFinish {
  if (rarity === "MYTHIC") return "molten";
  return maskColorKey(color) === "standard" ? "brushed" : "glossy";
}

/** Whether a color would melt into the pale page. Only these get a shadow in 3D: it slows every frame. */
export function isPale(color: string): boolean {
  const key = maskColorKey(color);
  return key === "white" || key === "light gray";
}

/** The longest a sparkle may keep the player waiting for the next, or null for none. */
export function sparkleGapMs(rarity: Rarity): number | null {
  if (rarity === "MYTHIC") return 1200;
  return rarity === "RARE" ? 2600 : null;
}

/** The rarity whose color spills from a torn pack: the best one inside. */
export function packLight(rarities: Rarity[]): Rarity {
  if (rarities.includes("MYTHIC")) return "MYTHIC";
  return rarities.includes("RARE") ? "RARE" : "COMMON";
}
