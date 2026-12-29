"use client";

import { useMemo, useRef, useState } from "react";
import {
  getBuffDescription,
  computeMaskBuffValue,
  formatBuffValue,
} from "../../lib/clientConstants";
import { bearerUnmet, wearersOf, type CompanyView, type WearChoice } from "../../lib/company/choices";
import { BUFF_LABELS, wornByLine } from "../../lib/labels";
import { selectableColors } from "../../lib/maskColors";
import type { CollectionMask } from "../../lib/types";
import { useEquipMotion } from "../hooks/useEquipMotion";
import type { WearHandler, Wearing } from "../hooks/useWear";
import { ArtCard } from "./ArtCard";
import { ColorPicker } from "./ColorPicker";
import { HeroImage } from "./HeroImage";
import { ProtodermisProgressBar } from "./ProtodermisProgressBar";
import { WearMaskButton } from "./WhoWearsIt";

export function CollectionMaskCard({
  mask,
  selectedColor,
  view,
  onWear,
  wearing,
  onChangeColor,
  changing,
}: {
  mask: CollectionMask;
  selectedColor?: string;
  view: CompanyView;
  onWear: WearHandler;
  wearing: Wearing;
  onChangeColor?: (maskId: string, color: string) => void;
  changing?: string | null;
}) {
  const { motion, play, playing, waiting } = useEquipMotion({ stays: false });
  const [choice, setChoice] = useState<WearChoice | null>(null);
  const busy = wearing !== null || Boolean(changing) || waiting;

  // The new wearer can arrive before the mask has snapped on. The card says so only then.
  const wornBy = useMemo(() => wornByLine(wearersOf(mask.mask_id, view)), [mask.mask_id, view]);
  const settledRef = useRef(wornBy);
  if (!waiting) settledRef.current = wornBy;
  const shownWornBy = settledRef.current;

  const displayColor = selectedColor ?? mask.equipped_color;
  // Shown at full power. What someone would give is in the list.
  const buffValue = computeMaskBuffValue(mask.buff_base_value, mask.level);

  const choose = (picked: WearChoice) => {
    setChoice(picked);
    void play(() => onWear(picked.character, picked.next.mask_id, picked.next.color));
  };

  return (
    <ArtCard
      label={mask.name}
      holdClosed={playing}
      popover={
        <div className="bg-white/90 rounded-2xl px-4 pt-4 backdrop-blur-sm w-full">
          <div className="text-base font-semibold text-slate-900">
            {mask.name}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-200/70">
            <div className="text-xs font-semibold text-slate-700">
              Buff: {BUFF_LABELS[mask.buff_type]}
            </div>
            <div className="text-sm font-semibold text-emerald-700 mt-1">
              {formatBuffValue(mask.buff_type, buffValue)}
            </div>
            <div className="text-xs text-slate-600 mt-1">
              {getBuffDescription(mask.buff_type)}
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-200/70">
            <div className="text-xs font-semibold text-slate-700">
              Description
            </div>
            <div className="text-xs text-slate-600 mt-1 italic">
              &quot;{mask.description}&quot;
            </div>
            {!bearerUnmet(mask.mask_id, view) && (
              <div className="text-xs text-slate-600 mt-1">
                Originally worn by{" "}
                <span className="text-xs text-slate-600 italic">
                  {mask.origin}
                </span>
              </div>
            )}
          </div>
        </div>
      }
    >
      <div className="flex items-center justify-center pt-6 pb-2">
        <HeroImage
          maskId={mask.mask_id}
          alt={mask.name}
          // On someone, it's in the color they wear it in.
          color={playing && choice ? choice.next.color : displayColor}
          transparent={mask.transparent}
          maskOffsetY={mask.offsetY}
          wearer={choice?.character}
          motion={motion}
        />
      </div>
      <div className="text-center text-base font-semibold text-slate-900">{mask.name}</div>
      {/* Keeps its line when nobody wears it, so the cards next to it line up. */}
      <div role="status" className="mt-0.5 min-h-4 text-center text-xs text-emerald-700">
        {shownWornBy}
      </div>
      <div className="mt-3 px-3">
        <ProtodermisProgressBar
          name={mask.name}
          level={mask.level}
          protodermis={mask.essence}
          rarity={mask.rarity}
        />
      </div>
      <div className="mt-2" data-popover-suppress="true">
        <ColorPicker
          maskId={mask.mask_id}
          colors={selectableColors(mask)}
          currentColor={displayColor}
          onSelectColor={onChangeColor ?? (() => {})}
          busy={busy}
        />
      </div>

      <div className="mt-3">
        <WearMaskButton
          maskId={mask.mask_id}
          look={displayColor}
          view={view}
          busy={busy}
          label={waiting ? "Equipping…" : "Equip mask"}
          variant={shownWornBy ? "secondary" : "primary"}
          className="w-full"
          onChoose={choose}
          // Taking a mask off has no motion.
          onTakeOff={() => void onWear("you", null)}
        />
      </div>
    </ArtCard>
  );
}
