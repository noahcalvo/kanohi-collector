// Approved by Noah, word for word. See docs/superpowers/plans/2026-12-30-favorite-mask.md, Appendix A.
export const SHOP = {
  full: {
    title: "Great and Noble Kanohi Collection Complete!",
    line: "You have every one of them. The shelf is only just long enough.",
  },
  ask: "Which ones would you never sell?",
  how: "Pick one from each shelf.",
  keep: "Keep these",
  keepOne: "Keep this one",
  later: "Decide later",
  after: [
    "The Ruru sees in the dark. The Kaukau breathes underwater.",
    "They used to look for anything new. Now they know what you like.",
  ],
  change: "You can change your favorites in your Collection whenever you like.",
  nobody: "Nobody is wearing one yet.",
};

/** One name or two, the Noble Mask's first. */
export function notForSale(names: string[]): string {
  return `${names.join(" and ")} ${names.length > 1 ? "are" : "is"} not for sale.`;
}

export function nowFavorites(names: string[]): string {
  const several = names.length > 1;
  const are = several ? "are your favorite masks" : "is your favorite mask";
  return `${names.join(" and ")} ${are} now. While someone wears a Ruru or a Kaukau, you'll find many more of ${several ? "them" : "it"}.`;
}

export const whoWears = (name: string) => `Who wears the ${name}?`;
