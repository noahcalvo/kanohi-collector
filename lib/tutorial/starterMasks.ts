import type { TutorialStep } from "./constants";
import { masks } from "@/lib/staticData";

export const STARTER_MASK_IDS = ["1", "2", "3", "4", "5", "6"] as const;
export type StarterMaskId = (typeof STARTER_MASK_IDS)[number];

export function isStarterMaskId(maskId: string): maskId is StarterMaskId {
  return (STARTER_MASK_IDS as readonly string[]).includes(maskId);
}

/**
 * Its power in the legend, and what that does here, on a Toa in a new collection. Word for
 * word from docs/superpowers/specs/2026-12-28-toa-turaga-chronicle/story.md.
 */
const PREVIEWS: Record<StarterMaskId, { power: string; benefit: string }> = {
  "1": { power: "Great Mask of Shielding", benefit: "You can store one extra pack." },
  "2": {
    power: "Great Mask of Water Breathing",
    benefit: "A duplicate can turn into a new mask.",
  },
  "3": { power: "Great Mask of Levitation", benefit: "Duplicates give you more protodermis." },
  "4": { power: "Great Mask of Speed", benefit: "Packs arrive sooner." },
  "5": {
    power: "Great Mask of X-Ray Vision",
    benefit: "Sometimes you can peek inside a pack and swap it.",
  },
  "6": { power: "Great Mask of Strength", benefit: "Harder-to-find masks turn up more often." },
};

/** No rarity and no bearer: the pack tells of one, and the arrival of the other. */
export type StarterMaskRenderInfo = {
  maskId: StarterMaskId;
  name: string;
  power: string;
  benefit: string;
  originalColor: string;
  transparent?: boolean;
};

export function getStarterMaskRenderInfo(
  maskId: StarterMaskId,
): StarterMaskRenderInfo {
  const def = masks.find((m) => m.mask_id === maskId);
  if (!def) {
    throw new Error(`Starter mask definition missing for mask_id=${maskId}`);
  }
  return {
    maskId,
    name: def.name,
    ...PREVIEWS[maskId],
    originalColor: def.original_color,
    transparent: def.transparent,
  };
}

export function isGrantingStep(step: TutorialStep): boolean {
  return step === "CHOOSE_RARE_MASK" || step === "OPEN_STARTER_PACK";
}
