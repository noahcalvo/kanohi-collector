import { computeMaskBuffValue } from "../clientConstants";
import { COMPANION_POWER } from "../constants";
import { selectableColors } from "../maskColors";
import { compareMaskIds } from "../maskOrder";
import { masks as maskDefs } from "../staticData";
import type { CharacterId, OwnedMask, Rarity, Worn } from "../types";
import { character, isCompanion } from "./cast";

const VAHI = "13";
const WEARS: Record<"toa" | "turaga", Rarity> = { toa: "RARE", turaga: "COMMON" };
const FULL_POWER_AT = { toa: 4, turaga: 6, matoran: null, you: null };

/** The color a friend or companion would wear a mask in, or null if they can't. */
function colorOn(id: CharacterId, mask: OwnedMask): string | null {
  const { kind, color, ownMaskId } = character(id);
  if (kind === "you" || color === null || mask.owned_count <= 0) return null;
  if (kind === "matoran") {
    return mask.mask_id === ownMaskId && mask.unlocked_colors.includes(color) ? color : null;
  }
  const def = maskDefs.find((m) => m.mask_id === mask.mask_id);
  if (def?.base_rarity !== WEARS[kind]) return null;
  if (mask.unlocked_colors.includes(color)) return color;
  // Nuju's own Matatu is white, which no other Common has. It counts as his light gray.
  if (id === "nuju" && mask.unlocked_colors.includes("white")) return "white";
  return null;
}

/** What a friend or companion can wear, in mask order. You can wear anything, so you have no list. */
export function wearable(id: CharacterId, masks: OwnedMask[]): Worn[] {
  return masks
    .reduce<Worn[]>((list, mask) => {
      const color = colorOn(id, mask);
      return color === null ? list : [...list, { mask_id: mask.mask_id, color }];
    }, [])
    .sort((a, b) => compareMaskIds(a.mask_id, b.mask_id));
}

/** The colors you can wear a mask in. A Mythic only has its own. */
export function yourColors(mask: OwnedMask): string[] {
  const def = maskDefs.find((m) => m.mask_id === mask.mask_id);
  if (!def) return [];
  // An older row may not have it stored.
  if (def.base_rarity === "MYTHIC") return [def.original_color];
  return selectableColors({ rarity: def.base_rarity, unlocked_colors: mask.unlocked_colors });
}

/** What you wear when you give a friend the color you had on. */
export function afterHandoff(mask: OwnedMask): Worn | null {
  return yourColors(mask).includes("standard") ? { mask_id: mask.mask_id, color: "standard" } : null;
}

/** How many different masks you've found in a character's color, 0 to 6. */
export function favor(id: CharacterId, masks: OwnedMask[]): number {
  return wearable(id, masks).length;
}

/** The favor that brings full power. Null for you, as yours comes with Vahi, and for a companion. */
export function fullPowerAt(id: CharacterId): number | null {
  return FULL_POWER_AT[character(id).kind];
}

/** How much of a mask's power a character gives while wearing it. */
export function powerShare(id: CharacterId, maskId: string, masks: OwnedMask[]): 1 | 0.5 {
  const { kind, ownMaskId } = character(id);
  if (kind === "you") {
    return masks.some((m) => m.mask_id === VAHI && m.owned_count > 0) ? 1 : 0.5;
  }
  // A companion's power is its own, see powerGiven.
  if (kind === "matoran") return 1;
  if (kind === "toa" && maskId === ownMaskId) return 1;
  return favor(id, masks) >= FULL_POWER_AT[kind] ? 1 : 0.5;
}

/** What someone gives by wearing a mask, before limits. */
export function powerGiven(
  id: CharacterId,
  mask: Pick<OwnedMask, "mask_id" | "level">,
  masks: OwnedMask[],
): number {
  if (isCompanion(id)) return COMPANION_POWER[id];
  const def = maskDefs.find((m) => m.mask_id === mask.mask_id);
  if (!def) return 0;
  return computeMaskBuffValue(def.buff_base_value, mask.level, powerShare(id, mask.mask_id, masks));
}
