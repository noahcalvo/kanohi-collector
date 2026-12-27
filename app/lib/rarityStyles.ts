import type { Rarity } from "../../lib/types";

// Rarity colour on light surfaces. Class names are written out so Tailwind sees them.
export const RARITY_STYLES: Record<Rarity, { badge: string; glow: string }> = {
  COMMON: {
    badge: "bg-slate-100 text-slate-700",
    glow: "shadow-[0_0_32px_rgba(148,163,184,0.35)]",
  },
  RARE: {
    badge: "bg-sky-100 text-sky-800",
    glow: "shadow-[0_0_32px_rgba(56,189,248,0.35)]",
  },
  MYTHIC: {
    badge: "bg-amber-100 text-amber-800",
    glow: "shadow-[0_0_32px_rgba(251,191,36,0.4)]",
  },
};
