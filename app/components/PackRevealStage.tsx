"use client";

import { beforeGain } from "../../lib/levelGain";
import { protodermisGain } from "../../lib/revealCopy";
import { revealEffects } from "../../lib/revealEffects";
import type { DrawResultItem } from "../../lib/types";
import { Button } from "./Button";
import { NewBadges, RarityPill, RevealArt } from "./PackRevealParts";
import { ProtodermisProgressBar } from "./ProtodermisProgressBar";
import { RevealEffects } from "./RevealEffects";

/** One mask's reveal. Key it by stage so each mask fades in afresh. */
export function PackRevealStage({
  item,
  onAdvance,
}: {
  item: DrawResultItem;
  onAdvance?: () => void;
}) {
  const before = beforeGain(item);
  const effects = revealEffects(item);

  return (
    <div
      // Isolated, so the effects go behind all of this but not behind the page.
      className={
        "isolate flex w-full max-w-md flex-col items-center gap-3 text-center" +
        // The words and effects wait for the color, so they don't give the mask away.
        (effects.silhouette
          ? " [--reveal-delay:950ms] motion-reduce:[--reveal-delay:0ms]"
          : "")
      }
    >
      <div className="relative">
        <RevealEffects color={item.color} effects={effects} />
        <div
          className={
            (effects.silhouette ? "animate-silhouette" : "animate-reveal-in") +
            " motion-reduce:animate-reveal-fade"
          }
        >
          <RevealArt item={item} glow={false} className="h-60 w-60 sm:h-64 sm:w-64" />
        </div>
      </div>
      <div className="flex w-full animate-reveal-in-late flex-col items-center gap-3 motion-reduce:animate-reveal-fade">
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
