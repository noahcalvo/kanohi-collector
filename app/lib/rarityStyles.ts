import type { Rarity } from "../../lib/types";

// Rarity colour on light surfaces. Class names are written out so Tailwind sees them.
export const RARITY_STYLES: Record<Rarity, { badge: string; glow: string; mote: string }> = {
  COMMON: {
    badge: "bg-slate-200 text-slate-800",
    glow: "bg-[radial-gradient(closest-side,rgba(148,163,184,0.5),rgba(148,163,184,0.3)_55%,rgba(148,163,184,0))]",
    mote: "bg-slate-400",
  },
  RARE: {
    badge: "bg-sky-100 text-sky-800",
    glow: "bg-[radial-gradient(closest-side,rgba(56,189,248,0.45),rgba(56,189,248,0.25)_55%,rgba(56,189,248,0))]",
    mote: "bg-sky-400",
  },
  MYTHIC: {
    badge: "bg-amber-100 text-amber-800",
    glow: "bg-[radial-gradient(closest-side,rgba(251,191,36,0.5),rgba(251,191,36,0.28)_55%,rgba(251,191,36,0))]",
    mote: "bg-amber-400",
  },
};
