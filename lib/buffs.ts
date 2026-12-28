import { powerShare } from "./company/rules";
import { POWER_LIMITS, SLOT_BUFF_MULTIPLIER } from "./constants";
import { masks as maskDefs } from "./staticData";
import type { GameStore } from "./store/gameStore";
import type { BuffTotals, BuffType, CompanyMember, OwnedMask, UserMask } from "./types";

const TOTAL_FOR: Partial<Record<BuffType, keyof BuffTotals>> = {
  RARITY_ODDS: "rarity_odds",
  CD_REDUCTION: "cd_reduction",
  PROTODERMIS: "protodermis",
  DISCOVERY: "discovery",
  INSPECTION: "inspection",
  COLOR_VARIANTS: "color_variants",
  FRIEND_BONUS: "friend_bonus",
  PACK_STACKING: "pack_stacking",
};

export function noBuffs(): BuffTotals {
  return {
    rarity_odds: 0,
    cd_reduction: 0,
    protodermis: 0,
    discovery: 0,
    inspection: 0,
    color_variants: 0,
    friend_bonus: 0,
    pack_stacking: 0,
  };
}

/** Adds up what worn masks give, each at its share of full power, up to the limits. */
export function addPowers(worn: { mask_id: string; level: number; share: number }[]): BuffTotals {
  const totals = noBuffs();
  worn.forEach(({ mask_id, level, share }) => {
    const def = maskDefs.find((m) => m.mask_id === mask_id);
    const key = def && TOTAL_FOR[def.buff_type];
    if (!key) return;
    const limit = POWER_LIMITS[def.buff_type] ?? Infinity;
    totals[key] = Math.min(totals[key] + def.buff_base_value * level * share, limit);
  });
  return totals;
}

/** The powers of everyone together. Your old mask has none. */
export function companyPowers(company: CompanyMember[], masks: OwnedMask[]): BuffTotals {
  return addPowers(
    company.reduce<Parameters<typeof addPowers>[0]>((list, { character, worn }) => {
      const mask = worn && masks.find((m) => m.mask_id === worn.mask_id);
      if (!mask) return list;
      const share = powerShare(character, mask.mask_id, masks);
      return [...list, { mask_id: mask.mask_id, level: mask.level, share }];
    }, []),
  );
}

export function computeBuffsFromUserMasks(userMasks: UserMask[]): BuffTotals {
  return addPowers(
    userMasks
      .filter((m) => m.equipped_slot !== "NONE")
      .map((m) => ({ ...m, share: SLOT_BUFF_MULTIPLIER[m.equipped_slot] })),
  );
}

export async function computeBuffs(
  userId: string,
  store: GameStore,
): Promise<BuffTotals> {
  const masks = await store.getUserMasks(userId);
  return computeBuffsFromUserMasks(masks);
}
