"use client";

import { useEffect } from "react";
import { protodermisGain } from "../../lib/revealCopy";
import type { DrawResultItem } from "../../lib/types";
import type { EquipHandler } from "../hooks/useEquipMask";
import { useEquipMotion } from "../hooks/useEquipMotion";
import { useEquipPopup } from "../hooks/useEquipPopup";
import { useTapGuard } from "../hooks/useTapGuard";
import { Button } from "./Button";
import EquipMaskPopup, { type SlotOccupant } from "./EquipMaskPopup";
import { NewBadges, RarityPill, RevealArt } from "./PackRevealParts";
import { ProtodermisProgressBar } from "./ProtodermisProgressBar";

/** A mask's card in the final view of a pack. */
export function PackRevealCard(props: {
  item: DrawResultItem;
  /** Milliseconds before the card fades in. */
  delayMs?: number;
  /** Another card has an equip button: keep its space so the levels line up. */
  alignWithEquip?: boolean;
  onEquip?: EquipHandler;
  equipping?: string | null;
  currentToaEquipped?: SlotOccupant | null;
  currentTuragaEquipped?: SlotOccupant | null;
}) {
  const { item, delayMs = 0, onEquip, equipping, currentToaEquipped, currentTuragaEquipped } = props;
  const { motion, play, leave, waiting } = useEquipMotion({ stays: true });
  const busy = Boolean(equipping) || waiting;
  const equipPopup = useEquipPopup(busy);
  const equipTapGuard = useTapGuard();

  const toa = currentToaEquipped?.maskId;
  const turaga = currentTuragaEquipped?.maskId;
  const equipped = toa === item.mask_id || turaga === item.mask_id;
  const equippingThis = waiting || (equipping?.startsWith(`${item.mask_id}-`) ?? false);

  // The mask stays on the head until another one takes its slot. Checked when the slots
  // change, not when `equipped` does: it's still false between the snap and the refresh.
  useEffect(() => {
    if (toa !== item.mask_id && turaga !== item.mask_id) leave();
  }, [toa, turaga, item.mask_id, leave]);

  return (
    <div
      className={
        "relative flex animate-reveal-in flex-col items-center gap-3 rounded-3xl bg-white/80 p-5 pt-8 text-center shadow-float motion-reduce:animate-reveal-fade" +
        // The fade makes each card its own layer; lift this one so its popup clears the next.
        (equipPopup.open ? " z-popover" : "")
      }
      style={{ animationDelay: `${delayMs}ms` }}
    >
      <RevealArt item={item} motion={motion} />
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
            {/* The head and eyes say it on screen. */}
            <p className="sr-only" role="status">
              {equipped && !waiting ? `${item.name} equipped.` : ""}
            </p>
            <Button
              ref={equipPopup.triggerRef}
              variant="secondary"
              size="sm"
              aria-expanded={equipPopup.open}
              onClick={equipPopup.toggle}
              onClickCapture={equipTapGuard.onClickCapture}
              onPointerDown={equipTapGuard.onPointerDown}
              onPointerMove={equipTapGuard.onPointerMove}
              onPointerCancel={equipTapGuard.onPointerCancel}
              disabled={busy}
            >
              {equippingThis ? "Equipping…" : equipped ? "Change slot" : "Equip mask"}
            </Button>

            {equipPopup.open && (
              <EquipMaskPopup
                item={item}
                equipping={equipping}
                onEquip={(...args) => play(() => onEquip(...args))}
                onClose={equipPopup.close}
                triggerRef={equipPopup.triggerRef}
                currentToaEquipped={currentToaEquipped}
                currentTuragaEquipped={currentTuragaEquipped}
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
