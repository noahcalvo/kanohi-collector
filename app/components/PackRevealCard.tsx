"use client";

import { protodermisGain } from "../../lib/revealCopy";
import type { DrawResultItem, EquipSlot } from "../../lib/types";
import { useEquipPopup } from "../hooks/useEquipPopup";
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
  /** Another card has an equip button: keep its space so the levels line up. */
  alignWithEquip?: boolean;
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
  const equipPopup = useEquipPopup(Boolean(equipping));
  const equipTapGuard = useTapGuard();

  return (
    <div
      className={
        "relative flex animate-reveal-in flex-col items-center gap-3 rounded-3xl bg-white/80 p-5 text-center shadow-float motion-reduce:animate-reveal-fade" +
        // The fade makes each card its own layer; lift this one so its popup clears the next.
        (equipPopup.open ? " z-popover" : "")
      }
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <RevealArt item={item} className="h-32 w-32" />
      <h3 className="text-lg font-semibold tracking-tight text-slate-900">{item.name}</h3>
      <RarityPill rarity={item.rarity} />
      <NewBadges item={item} />
      {/* Pinned to the bottom, so cards of different content line up. */}
      <div className="mt-auto flex w-full flex-col items-center gap-3">
        <ProtodermisProgressBar
          name={item.name}
          level={item.final_level_after}
          protodermis={item.final_essence_remaining}
          rarity={item.rarity}
          gain={protodermisGain(item)}
          leveledUp={item.final_level_after > item.level_before}
        />

        {onEquip && item.is_new ? (
          <div className="relative">
            <Button
              ref={equipPopup.triggerRef}
              variant="secondary"
              size="sm"
              onClick={equipPopup.toggle}
              onClickCapture={equipTapGuard.onClickCapture}
              onPointerDown={equipTapGuard.onPointerDown}
              onPointerMove={equipTapGuard.onPointerMove}
              onPointerCancel={equipTapGuard.onPointerCancel}
              disabled={Boolean(equipping)}
            >
              {equipping ? "Equipping…" : "Equip mask"}
            </Button>

            {equipPopup.open && (
              <EquipMaskPopup
                item={item}
                equipping={equipping}
                onEquip={onEquip}
                onClose={equipPopup.close}
                triggerRef={equipPopup.triggerRef}
                currentToaEquipped={props.currentToaEquipped}
                currentTuragaEquipped={props.currentTuragaEquipped}
                above
              />
            )}
          </div>
        ) : (
          // Only side by side is there a neighbour to line up with.
          props.alignWithEquip && <div aria-hidden="true" className="hidden h-9 md:block" />
        )}
      </div>
    </div>
  );
}
