"use client";

import { useId } from "react";
import type { CompanyView } from "../../../lib/company/choices";
import { RARITY_LABELS } from "../../../lib/labels";
import { lessonText } from "../../../lib/story/lessons";
import type { CollectionMask, Rarity } from "../../../lib/types";
import { Lesson } from "../../components/Lesson";
import { CollectionMaskCard } from "../../components/MaskCards";
import type { WearHandler, Wearing } from "../../hooks/useWear";
import { Chevron } from "./Chevron";

export function GenerationSection({
  gen,
  first,
  isExpanded,
  onToggle,
  genMasks,
  totalMasksByGenRarity,
  rarityOrder,
  maskNameById,
  view,
  onWear,
  wearing,
  onChangeColor,
  changing,
  pendingColor,
}: {
  gen: number;
  /** The first one on the page, with the first mask they own. */
  first: boolean;
  isExpanded: boolean;
  onToggle: () => void;
  genMasks: Map<Rarity, CollectionMask[]>;
  totalMasksByGenRarity: Map<number, Map<Rarity, number>>;
  rarityOrder: Rarity[];
  maskNameById: Map<string, string>;
  view: CompanyView;
  onWear: WearHandler;
  wearing: Wearing;
  onChangeColor: (maskId: string, color: string) => void;
  changing: string | null;
  pendingColor: { maskId: string; color: string } | null;
}) {
  const contentId = useId();
  const totalCount = Array.from(genMasks.values()).reduce(
    (sum, masks) => sum + masks.length,
    0,
  );
  const totalsByRarity = totalMasksByGenRarity.get(gen);
  const totalAvailableGen = totalsByRarity
    ? Array.from(totalsByRarity.values()).reduce((a, b) => a + b, 0)
    : totalCount;
  const firstOwned = rarityOrder.find((rarity) => genMasks.get(rarity)?.length);
  return (
    <div className="overflow-visible">
      <button
        onClick={onToggle}
        aria-expanded={isExpanded}
        aria-controls={isExpanded ? contentId : undefined}
        className="w-full px-4 py-3 rounded-xl transition-colors flex items-center justify-between text-left hover:bg-white/50 active:bg-white/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
      >
        <div className="flex items-center gap-3">
          <span className="text-lg font-semibold text-slate-900">
            Generation {gen}
          </span>
          <span className="text-sm text-slate-600">
            {totalCount} of {totalAvailableGen}
          </span>
        </div>
        <Chevron open={isExpanded} />
      </button>

      {isExpanded && (
        <div id={contentId} className="p-4 space-y-6">
          {rarityOrder.map((rarity) => {
            const masks = genMasks.get(rarity);
            const totalAvailable =
              totalMasksByGenRarity.get(gen)?.get(rarity) || 0;
            const owned = masks?.length || 0;

            if (totalAvailable === 0) return null;

            return (
              <div key={rarity}>
                <h3 className="text-sm font-semibold text-slate-700 mb-3">
                  {RARITY_LABELS[rarity]}
                  <span className="ml-2 font-normal text-slate-500">
                    {owned} of {totalAvailable}
                  </span>
                </h3>
                {first && rarity === firstOwned && (
                  <Lesson id="powers" text={lessonText.powers} className="mb-3 max-w-md" />
                )}
                {owned === 0 ? (
                  <p className="text-slate-500 text-sm italic">
                    No {RARITY_LABELS[rarity].toLowerCase()} masks yet
                  </p>
                ) : masks ? (
                  <div className="-mx-4 px-4 flex gap-4 overflow-x-auto pb-2 snap-x snap-mandatory md:mx-0 md:px-0 md:pb-0 md:overflow-visible md:grid md:grid-cols-2 lg:grid-cols-3">
                    {masks.map((m) => (
                      <div
                        key={m.mask_id}
                        className="flex-none w-[220px] md:w-auto"
                      >
                        <CollectionMaskCard
                          mask={{
                            ...m,
                            name: maskNameById.get(m.mask_id) ?? m.name,
                          }}
                          selectedColor={
                            pendingColor?.maskId === m.mask_id ? pendingColor.color : undefined
                          }
                          view={view}
                          onWear={onWear}
                          wearing={wearing}
                          onChangeColor={onChangeColor}
                          changing={changing}
                        />
                      </div>
                    ))}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
