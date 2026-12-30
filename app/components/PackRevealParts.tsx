"use client";

import { RARITY_LABELS } from "../../lib/labels";
import { newColorLabel, passedOnLine } from "../../lib/revealCopy";
import { hasStillGlow } from "../../lib/revealEffects";
import type { CharacterId, DrawResultItem } from "../../lib/types";
import type { EquipMotion } from "../hooks/useEquipMotion";
import { RARITY_STYLES } from "../lib/rarityStyles";
import { maskOffset } from "./ColoredMask";
import { HeroImage } from "./HeroImage";

// What a revealed mask looks like, on its own stage and on its final card.

/** The art, with a still glow behind a Mythic mask or a new Rare in a new color. `motion` can put it on a head. */
export function RevealArt({
  item,
  wearer,
  motion,
}: {
  item: DrawResultItem;
  wearer?: CharacterId;
  motion?: EquipMotion;
}) {
  return (
    <div className="relative shrink-0">
      {hasStillGlow(item) && (
        <div
          aria-hidden="true"
          style={{ transform: maskOffset(item.offsetY ?? 0) }}
          // Behind the art and the words around it; the gradient ends before the box does.
          className={`pointer-events-none absolute -inset-[20%] -z-10 ${RARITY_STYLES[item.rarity].glow}`}
        />
      )}
      <HeroImage
        maskId={item.mask_id}
        color={item.color}
        transparent={item.transparent}
        size="lg"
        alt=""
        maskOffsetY={item.offsetY}
        wearer={wearer}
        motion={motion}
        priority
      />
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

/** Where a full favorite's protodermis went, if this was one. */
export function PassedOn({ item }: { item: DrawResultItem }) {
  const line = passedOnLine(item);
  return line && <p className="text-sm text-slate-600 text-balance">{line}</p>;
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
