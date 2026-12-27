"use client";

import { useState } from "react";
import type { DrawResultItem, EquipSlot } from "../../lib/types";
import { useTapGuard } from "../hooks/useTapGuard";
import { Button } from "./Button";
import EquipMaskPopup from "./EquipMaskPopup";
import { NewBadges, RarityPill, RevealArt } from "./PackRevealParts";
import { ProtodermisProgressBar } from "./ProtodermisProgressBar";

/** A mask's card in the final view of a pack. */
export function PackRevealCard(props: {
  item: DrawResultItem;
  /** Milliseconds before the card fades in. */
  delayMs?: number;
  onEquip?: (
    maskId: string,
    slot: EquipSlot,
    color?: string,
    transparent?: boolean
  ) => void;
  equipping?: string | null;
  currentToaEquipped?: {
    maskId: string;
    name: string;
    color?: string;
    transparent?: boolean;
  } | null;
  currentTuragaEquipped?: {
    maskId: string;
    name: string;
    color?: string;
    transparent?: boolean;
  } | null;
}) {
  const { item, delayMs = 0, onEquip, equipping } = props;
  const [showEquipPopup, setShowEquipPopup] = useState(false);
  const equipTapGuard = useTapGuard();

  return (
    <div
      className={
        "relative flex animate-reveal-in flex-col items-center gap-3 rounded-3xl bg-white/80 p-5 text-center shadow-float motion-reduce:animate-reveal-fade" +
        // The fade makes each card its own layer; lift this one so its popup clears the next.
        (showEquipPopup ? " z-popover" : "")
      }
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <RevealArt item={item} className="h-32 w-32" />
      <h3 className="text-lg font-semibold tracking-tight text-slate-900">{item.name}</h3>
      <RarityPill rarity={item.rarity} />
      <NewBadges item={item} />
      <ProtodermisProgressBar item={item} />

      {onEquip && item.is_new && (
        <div className="relative">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => setShowEquipPopup(!showEquipPopup)}
            onClickCapture={equipTapGuard.onClickCapture}
            onPointerDown={equipTapGuard.onPointerDown}
            onPointerMove={equipTapGuard.onPointerMove}
            onPointerCancel={equipTapGuard.onPointerCancel}
            disabled={Boolean(equipping)}
          >
            {equipping ? "Equipping…" : "Equip mask"}
          </Button>

          {showEquipPopup && (
            <EquipMaskPopup
              item={item}
              equipping={equipping}
              onEquip={onEquip}
              onClose={() => setShowEquipPopup(false)}
              currentToaEquipped={props.currentToaEquipped}
              currentTuragaEquipped={props.currentTuragaEquipped}
              above
            />
          )}
        </div>
      )}
    </div>
  );
}
