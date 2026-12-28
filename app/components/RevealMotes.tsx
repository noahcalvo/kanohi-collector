import type { CSSProperties } from "react";
import type { Rarity } from "../../lib/types";
import { RARITY_STYLES } from "../lib/rarityStyles";

// Fixed, so they stay clear of the middle of the mask. Sizes and drift in px, delays in ms.
const MOTES = [
  { left: "6%", top: "62%", size: 7, drift: -10, delay: 300 },
  { left: "90%", top: "56%", size: 8, drift: 12, delay: 550 },
  { left: "16%", top: "88%", size: 5, drift: 8, delay: 900 },
  { left: "80%", top: "90%", size: 6, drift: -8, delay: 1100 },
  { left: "0%", top: "34%", size: 5, drift: -6, delay: 1400 },
  { left: "97%", top: "28%", size: 5, drift: 6, delay: 1600 },
  { left: "30%", top: "100%", size: 7, drift: -12, delay: 1850 },
  { left: "66%", top: "102%", size: 5, drift: 10, delay: 2100 },
];

/** A few soft motes that drift up once around a new or Mythic mask. */
export function RevealMotes({ rarity }: { rarity: Rarity }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 motion-reduce:hidden">
      {MOTES.map(({ left, top, size, drift, delay }) => (
        <span
          key={left}
          className={`absolute animate-mote rounded-full blur-[1px] ${RARITY_STYLES[rarity].mote}`}
          style={
            {
              left,
              top,
              width: size,
              height: size,
              animationDelay: `${delay}ms`,
              "--drift": `${drift}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  );
}
