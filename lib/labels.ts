import { buffPercent } from "./clientConstants";
import type { TutorialStep } from "./tutorial/constants";
import type { BuffType, EquipSlot, Rarity } from "./types";

// Player-facing names for stored values. The stored values never change.

export const RARITY_LABELS: Record<Rarity, string> = {
  COMMON: "Common",
  RARE: "Rare",
  MYTHIC: "Mythic",
};

export const SLOT_LABELS: Record<EquipSlot, string> = {
  TOA: "Toa",
  TURAGA: "Turaga",
  NONE: "Not equipped",
};

export const BUFF_LABELS: Record<BuffType, string> = {
  RARITY_ODDS: "Rarity odds",
  CD_REDUCTION: "Pack timer",
  PROTODERMIS: "Protodermis",
  DISCOVERY: "Discovery",
  COLOR_VARIANTS: "Color variants",
  INSPECTION: "Inspection",
  FRIEND_BONUS: "Friend bonus",
  PACK_STACKING: "Pack storage",
  VISUAL: "Cosmetic",
};

export const TUTORIAL_STEP_LABELS: Record<TutorialStep, string> = {
  INTRO_BIONICLE: "Welcome",
  INTRO_MASKS_PURPOSE: "About masks",
  CHOOSE_RARE_MASK: "Choose a Great Mask",
  OPEN_STARTER_PACK: "Open your starter pack",
  ACCOUNT_PROMPT: "Save your progress",
  COMPLETE_REDIRECT: "All done",
};

// Colour keys whose display name isn't just the key capitalised.
const COLOR_NAMES: Record<string, string> = {
  perriwinkle: "Periwinkle",
  standard: "Gray",
};

export function colorLabel(color: string): string {
  return COLOR_NAMES[color] ?? color.charAt(0).toUpperCase() + color.slice(1);
}

// The heading on an equipment slot card, e.g. "Toa · 100% power".
export function slotLine(slot: EquipSlot): string {
  return [SLOT_LABELS[slot], buffPercent(slot)].filter(Boolean).join(" · ");
}

/** The accessible name of a slot in the equip popup. `current` is the mask it holds now. */
export function equipChoiceLabel(
  slot: Exclude<EquipSlot, "NONE">,
  current: string | null,
  isThisMask = false,
): string {
  const effect = isThisMask
    ? "already equipped"
    : current
      ? `replacing ${current}`
      : "empty slot";
  return `Equip as ${SLOT_LABELS[slot]}, ${effect}`;
}
