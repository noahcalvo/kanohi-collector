"use client";

import { beforeGain } from "../../lib/levelGain";
import { protodermisGain } from "../../lib/revealCopy";
import type { DrawResultItem } from "../../lib/types";
import { Button } from "./Button";
import { NewBadges, RarityPill, RevealArt } from "./PackRevealParts";
import { ProtodermisProgressBar } from "./ProtodermisProgressBar";
import { RevealMotes } from "./RevealMotes";

/** One mask's reveal. Key it by stage so each mask fades in afresh. */
export function PackRevealStage({
  item,
  onAdvance,
}: {
  item: DrawResultItem;
  onAdvance?: () => void;
}) {
  const before = beforeGain(item);

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-3 text-center">
      <div className="flex w-full animate-reveal-in flex-col items-center gap-3 motion-reduce:animate-reveal-fade">
        <div className="relative">
          <RevealArt item={item} className="h-60 w-60 [image-rendering:pixelated] sm:h-64 sm:w-64" />
          {(item.is_new || item.rarity === "MYTHIC") && <RevealMotes rarity={item.rarity} />}
        </div>
        <h2 className="text-2xl font-semibold tracking-tight text-slate-900">{item.name}</h2>
        <RarityPill rarity={item.rarity} />
        <NewBadges item={item} />
        {before && (
          <div className="mt-1 w-full max-w-64">
            {/* As of this pull: a second one of the same mask carries on from here. */}
            <ProtodermisProgressBar
              name={item.name}
              level={item.level_after}
              protodermis={item.essence_remaining}
              rarity={item.rarity}
              gain={protodermisGain(item)}
              leveledUp={item.level_after > item.level_before}
              from={before}
            />
          </div>
        )}
      </div>
      <Button size="lg" className="mt-5 min-w-48" onClick={onAdvance}>
        Continue
      </Button>
    </div>
  );
}
