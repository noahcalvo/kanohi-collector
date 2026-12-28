import { powerShare } from "../company/rules";
import { getAvailableColors } from "../maskColors";
import { masks as maskDefs } from "../staticData";
import type {
  CharacterId,
  CompanyMember,
  LookMask,
  OwnedMask,
  PackAnswer,
  PackLook,
} from "../types";

const AKAKU = "5";

export function isLook(answer: PackAnswer): answer is { look: PackLook } {
  return "look" in answer;
}

/** What a look tells about the masks it found, as things are now. The company is in cast order. */
export function describeLook(
  maskIds: string[],
  company: CompanyMember[],
  masks: OwnedMask[],
): PackLook {
  return { by: giver(company, masks), masks: maskIds.map((id) => facts(id, masks)) };
}

function facts(maskId: string, masks: OwnedMask[]): LookMask {
  const def = maskDefs.find((m) => m.mask_id === maskId)!;
  const mine = masks.find((m) => m.mask_id === maskId && m.owned_count > 0);
  // A Mythic comes in its only color.
  const colors =
    def.base_rarity === "MYTHIC"
      ? []
      : getAvailableColors(def.base_rarity, def.generation, def.original_color).filter(
          (color) => color !== "standard" && !mine?.unlocked_colors.includes(color),
        );
  return {
    mask_id: maskId,
    name: def.name,
    rarity: def.base_rarity,
    level: mine?.level ?? null,
    colors_to_find: colors.length,
  };
}

/** Whoever gets the most out of their Akaku. On a tie Kopaka, whose mask it is. */
function giver(company: CompanyMember[], masks: OwnedMask[]): CharacterId | null {
  const share = (id: CharacterId) => powerShare(id, AKAKU, masks);
  return company
    .filter(({ worn }) => worn?.mask_id === AKAKU)
    .map(({ character }) => character)
    .reduce<CharacterId | null>((best, id) => {
      if (best === null || share(id) > share(best)) return id;
      return id === "kopaka" && share(id) === share(best) ? id : best;
    }, null);
}
