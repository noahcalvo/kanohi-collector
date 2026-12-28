import { character } from "./company/cast";
import type { Known } from "./company/choices";
import { masks } from "./staticData";
import type { TutorialStep } from "./tutorial/constants";
import type { BuffType, Rarity, Worn } from "./types";

// Player-facing names for stored values. The stored values never change.

export const RARITY_LABELS: Record<Rarity, string> = {
  COMMON: "Common",
  RARE: "Rare",
  MYTHIC: "Mythic",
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

/** People in a sentence: "Tahu, Gali and you". */
export function listNames(people: Known[]): string {
  const names = people.map((id) => (id === "you" || id === "someone" ? id : character(id).name));
  const last = names[names.length - 1] ?? "";
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${last}` : last;
}

export function wornByLine(people: Known[]): string {
  return people.length > 0 ? `Worn by ${listNames(people)}` : "";
}

export function nowWearing(worn: Worn | null, offeredMaskId: string): string {
  if (!worn) return "In your old mask now";
  if (worn.mask_id === offeredMaskId) return `Wearing the ${colorName(worn.color)} one now`;
  return `Wearing ${maskName(worn.mask_id)} now`;
}

export function colorTakenLine(by: Known, color: string): string {
  return by === "someone"
    ? `Someone is already wearing the ${colorName(color)} one.`
    : `${character(by).name} is wearing the ${colorName(color)} one.`;
}

export const YOURS_TURNS_GRAY = "You'll wear yours in gray.";
export const OLD_MASK_BACK_ON = "Put your old mask back on";

export function limitLine(buff: BuffType, thanksTo: Known[]): string {
  const are = buff === "RARITY_ODDS" || buff === "COLOR_VARIANTS";
  const limit = are ? "are already at their limit" : "is already at its limit";
  return `${BUFF_LABELS[buff]} ${limit}, thanks to ${listNames(thanksTo)}.`;
}

export function maskName(maskId: string): string {
  return masks.find((m) => m.mask_id === maskId)?.name ?? maskId;
}

/** A color in the middle of a sentence. */
function colorName(color: string): string {
  return colorLabel(color).toLowerCase();
}
