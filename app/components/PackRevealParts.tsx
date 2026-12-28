"use client";

import { RARITY_LABELS } from "../../lib/labels";
import { newColorLabel } from "../../lib/revealCopy";
import type { DrawResultItem } from "../../lib/types";
import { useMaskReady } from "../hooks/useMaskReady";
import { RARITY_STYLES } from "../lib/rarityStyles";
import { ColoredMask } from "./ColoredMask";

// What a revealed mask looks like, on its own stage and on its final card.

/** The art, with a still glow behind a new or Mythic mask unless `glow` is off. */
export function RevealArt({
  item,
  className,
  glow = true,
}: {
  item: DrawResultItem;
  className: string;
  glow?: boolean;
}) {
  const maskReady = useMaskReady(item.mask_id);
  const glows = glow && (item.is_new || item.rarity === "MYTHIC");

  return (
    <div className={`relative shrink-0 ${className}`}>
      {glows && (
        <div
          aria-hidden="true"
          // Behind the art and the words around it; the gradient ends before the box does.
          className={`pointer-events-none absolute -inset-[20%] -z-10 ${RARITY_STYLES[item.rarity].glow}`}
        />
      )}
      {/* The shadow keeps white and light gray masks visible on the pale page. */}
      <div className={`relative h-full w-full transform-gpu ${maskReady ? "drop-shadow-art" : ""}`}>
        <ColoredMask
          maskId={item.mask_id}
          color={item.color}
          transparent={item.transparent}
          className="h-full w-full"
          alt=""
          priority
        />
      </div>
    </div>
  );
}

export function RarityPill({ rarity }: { rarity: DrawResultItem["rarity"] }) {
  return (
    <span className={`rounded-full px-3 py-1 text-xs font-semibold ${RARITY_STYLES[rarity].badge}`}>
      {RARITY_LABELS[rarity]}
    </span>
  );
}

export function NewBadges({ item }: { item: DrawResultItem }) {
  const newColor = newColorLabel(item);
  if (!item.is_new && !newColor) return null;

  return (
    <div className="flex flex-wrap justify-center gap-2 text-xs font-semibold">
      {item.is_new && (
        <span className="rounded-full bg-emerald-100 px-3 py-1 text-emerald-800">New mask</span>
      )}
      {newColor && (
        <span className="rounded-full bg-violet-100 px-3 py-1 text-violet-800">{newColor}</span>
      )}
    </div>
  );
}
