import { HOME_VILLAGES, character } from "./company/cast";
import { wearable } from "./company/rules";
import { selectableColors } from "./maskColors";
import { masks } from "./staticData";
import type { CollectionMask, CompanyMember, OwnedMask, Worn } from "./types";

export function displayColor(mask: CollectionMask): string {
  const original = masks.find((def) => def.mask_id === mask.mask_id)?.original_color;
  const colors = selectableColors(mask);
  if (original && colors.includes(original)) return original;
  return colors.find((color) => color !== "standard") ?? colors[0] ?? mask.equipped_color;
}

/** Keep each hero's color and try mask shapes in village order, after their own. */
export function portraitMask(member: CompanyMember, collection: OwnedMask[]): Worn | null {
  const { kind, ownMaskId } = character(member.character);
  if (kind !== "toa" && kind !== "turaga") return member.worn;
  const options = wearable(member.character, collection);
  const original = options.find((option) => option.mask_id === ownMaskId);
  if (original) return original;
  for (const { residents } of HOME_VILLAGES) {
    const id = residents.find((resident) => resident.kind === kind)?.ownMaskId;
    const option = options.find((candidate) => candidate.mask_id === id);
    if (option) return option;
  }
  return member.worn;
}
