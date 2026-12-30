// Approved by Noah, word for word. See docs/superpowers/plans/2026-12-30-favorite-mask.md, Appendix A.
// The words of the scene are in story/littleShop.ts.

/** The control under a mask's name in the Collection. */
export const FAVORITE_CONTROL = {
  add: "Make it a favorite",
  on: "Favorite mask",
  instead: (name: string) => `It takes the place of your ${name}.`,
  found: "You find many more of these. Tap to undo.",
  nobody: "Nobody is wearing a Ruru or a Kaukau, so nobody is looking for it.",
};

/** For screen readers, at the end of a mask's name. */
export const A_FAVORITE = ", a favorite";

/** What Discovery is called and does once the player can have favorites. */
export const FAVORITE_POWER = {
  label: "Favorite masks",
  description: "Increases chance of finding your favorite masks",
  meaning: "How much more often your favorites turn up.",
};

const DESCRIPTIONS: Record<string, string> = {
  "2": "Great Mask of Water Breathing, finding more of your favorite masks.",
  "11": "Noble Mask of Night Vision, finding more of your favorite masks.",
};

/** A mask in one line. Only the Kaukau's and the Ruru's change with favorites. */
export function maskDescription(
  mask: { mask_id: string; description: string },
  hasFavorites: boolean,
): string {
  return (hasFavorites && DESCRIPTIONS[mask.mask_id]) || mask.description;
}
