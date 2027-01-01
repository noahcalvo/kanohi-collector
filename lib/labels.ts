import { hasPower } from "./clientConstants";
import { character } from "./company/cast";
import type { Known } from "./company/choices";
import { fullPowerAt } from "./company/rules";
import { FAVORITE_POWER } from "./favoriteWords";
import { masks } from "./staticData";
import type { BuffType, CharacterId, Rarity, Worn } from "./types";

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
  INSPECTION: "X-ray",
  TIME: "Time",
  PACK_STACKING: "Pack storage",
  VISUAL: "Cosmetic",
};

/** What a power is called. Discovery changes once the player can have favorites. */
export function buffLabel(buff: BuffType, hasFavorites = false): string {
  return hasFavorites && buff === "DISCOVERY" ? FAVORITE_POWER.label : BUFF_LABELS[buff];
}

// Colour keys whose display name isn't just the key capitalised.
const COLOR_NAMES: Record<string, string> = {
  perriwinkle: "Periwinkle",
  standard: "Gray",
};

export function colorLabel(color: string): string {
  return COLOR_NAMES[color] ?? color.charAt(0).toUpperCase() + color.slice(1);
}

/** How far the collection has come: "9 masks found". Never out of how many. */
export function foundLine(count: number, thing: "mask" | "color"): string {
  return `${count} ${thing}${count === 1 ? "" : "s"} found`;
}

/** The dots under a mask, in words: "found in gray, red and blue". */
export function foundInLine(colors: string[]): string {
  return `found in ${listed(colors.map(colorName))}`;
}

/** Under the shape that stands for every mask not found yet. It hints at how many, and never says. */
export function undiscoveredLine(count: number): string {
  if (count >= 6) return "An island of masks to discover";
  if (count >= 3) return "Secrets remain in Mata Nui";
  return "Something ancient is still waiting";
}

/** People in a sentence: "Tahu, Gali and you". */
export function listNames(people: Known[]): string {
  return listed(people.map((id) => (id === "you" || id === "someone" ? id : character(id).name)));
}

function listed(words: string[]): string {
  const last = words[words.length - 1] ?? "";
  return words.length > 1 ? `${words.slice(0, -1).join(", ")} and ${last}` : last;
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

const ELEMENTS: Record<string, string> = {
  "Ta-Wahi": "Fire",
  "Ga-Wahi": "Water",
  "Le-Wahi": "Air",
  "Po-Wahi": "Stone",
  "Ko-Wahi": "Ice",
  "Onu-Wahi": "Earth",
};

/** What a region is made of, for anyone who mixes up their names. */
export function elementOf(region: string): string {
  return ELEMENTS[region];
}

const TITLES = { toa: "Toa", turaga: "Turaga", matoran: "Matoran" };

/** "Toa of Fire, Ta-Wahi". You have no title. */
export function titleOf(id: CharacterId): string | null {
  const { kind, region } = character(id);
  if (kind === "you" || region === null) return null;
  return `${TITLES[kind]} of ${ELEMENTS[region]}, ${region}`;
}

/** How far someone is from giving their full power. Nothing here says there's more after it. */
export function favorLine(id: CharacterId, favor: number): string | null {
  const { kind, color } = character(id);
  const goal = fullPowerAt(id);
  if (goal === null || color === null) return null;
  if (favor >= goal) return "Full power";
  return `${colorLabel(color)} ${kind === "toa" ? "Rares" : "Commons"} ${favor} of ${goal}`;
}

/** How someone comes to trust you, for as long as they still can. */
export function favorRule(id: CharacterId): string {
  const [who, masks] = character(id).kind === "toa" ? ["Toa", "Rares"] : ["Turaga", "Commons"];
  return `${who} wear ${masks} in their color. Find more masks in someone's color, and they'll trust you with their full power.`;
}

/** How much of its power someone gets out of a mask. Null for a mask that has none. */
export function shareLabel(buff: BuffType, share: 1 | 0.5): string | null {
  if (!hasPower(buff)) return null;
  return share === 1 ? "Full power" : "Half power";
}

export function someoneIn(region: string): string {
  return `Someone is out there in ${region}.`;
}

export const YOURS_TURNS_GRAY = "You'll wear yours in gray.";
export const YOURS_GOES_BACK = "You'll put your old mask back on.";
export const OLD_MASK_BACK_ON = "Put your old mask back on";

export function limitLine(buff: BuffType, thanksTo: Known[]): string {
  const are = buff === "RARITY_ODDS" || buff === "COLOR_VARIANTS";
  const limit = are ? "are already at their limit" : "is already at its limit";
  return `${BUFF_LABELS[buff]} ${limit}, thanks to ${listNames(thanksTo)}.`;
}

export function maskName(maskId: string): string {
  return masks.find((m) => m.mask_id === maskId)?.name ?? maskId;
}

/** What you wear, for you: "Red Hau", or your old mask. */
export function yourMask(worn: Worn | null): string {
  return worn ? `${colorLabel(worn.color)} ${maskName(worn.mask_id)}` : "Your old mask";
}

/** A color in the middle of a sentence. */
export function colorName(color: string): string {
  return colorLabel(color).toLowerCase();
}
