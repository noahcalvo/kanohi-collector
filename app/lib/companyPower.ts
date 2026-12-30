import { companionPowerLine, formatBuffValue } from "../../lib/clientConstants";
import { isCompanion } from "../../lib/company/cast";
import { powerGiven, powerShare } from "../../lib/company/rules";
import { maskValue } from "../../lib/favorites";
import { shareLabel } from "../../lib/labels";
import { masks as maskDefs } from "../../lib/staticData";
import type { CharacterId, OwnedMask, Worn } from "../../lib/types";

/**
 * What someone's mask gives, in words: "+1 pack storage" and "Half power". A companion's
 * power is their own, so there's no level or share to tell.
 */
export function powerOf(id: CharacterId, worn: Worn, masks: OwnedMask[], hasFavorites = false) {
  const def = maskDefs.find((m) => m.mask_id === worn.mask_id)!;
  if (isCompanion(id)) {
    const given = powerGiven(id, { mask_id: worn.mask_id, level: 1 }, masks);
    return { level: null, value: companionPowerLine(def.buff_type, given), share: null };
  }
  const level = masks.find((m) => m.mask_id === worn.mask_id)?.level ?? 1;
  const share = powerShare(id, worn.mask_id, masks);
  const value = maskValue(worn.mask_id, level, { share, hasFavorites });
  return {
    level,
    value: formatBuffValue(def.buff_type, value, hasFavorites),
    share: shareLabel(def.buff_type, share),
  };
}
