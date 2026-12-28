import { computeMaskBuffValue, formatBuffValue } from "../../lib/clientConstants";
import { powerShare } from "../../lib/company/rules";
import { shareLabel } from "../../lib/labels";
import { masks as maskDefs } from "../../lib/staticData";
import type { CharacterId, OwnedMask, Worn } from "../../lib/types";

/** What someone's mask gives, in words: "+1 pack storage" and "Half power". */
export function powerOf(id: CharacterId, worn: Worn, masks: OwnedMask[]) {
  const def = maskDefs.find((m) => m.mask_id === worn.mask_id)!;
  const level = masks.find((m) => m.mask_id === worn.mask_id)?.level ?? 1;
  const share = powerShare(id, worn.mask_id, masks);
  return {
    level,
    value: formatBuffValue(def.buff_type, computeMaskBuffValue(def.buff_base_value, level, share)),
    share: shareLabel(def.buff_type, share),
  };
}
