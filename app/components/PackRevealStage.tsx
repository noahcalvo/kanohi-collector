"use client";

import { protodermisGain } from "../../lib/revealCopy";
import type { DrawResultItem } from "../../lib/types";
import { Button } from "./Button";
import { NewBadges, RarityPill, RevealArt } from "./PackRevealParts";

/** One mask's reveal. Key it by stage so each mask fades in afresh. */
export function PackRevealStage({
  item,
  onAdvance,
}: {
  item: DrawResultItem;
  onAdvance?: () => void;
}) {
  const gain = protodermisGain(item);

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-3 text-center">
      <div className="flex animate-reveal-in flex-col items-center gap-3 motion-reduce:animate-reveal-fade">
        <RevealArt item={item} className="h-60 w-60 sm:h-64 sm:w-64" />
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">{item.name}</h2>
        <RarityPill rarity={item.rarity} />
        <NewBadges item={item} />
        {gain && <p className="text-sm text-slate-600">{gain}</p>}
      </div>
      <Button size="lg" className="mt-5 min-w-48" onClick={onAdvance}>
        Continue
      </Button>
    </div>
  );
}
