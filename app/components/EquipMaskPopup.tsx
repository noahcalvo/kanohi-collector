import { useEffect, useRef, type RefObject } from "react";
import { SLOT_LABELS, equipChoiceLabel } from "../../lib/labels";
import type { EquipSlot, DrawResultItem } from "../../lib/types";
import { preloadImages } from "../lib/preloadImages";
import { Button } from "./Button";
import { HEAD_IMAGES } from "./Head";
import { HeroImage } from "./HeroImage";

/** The mask a slot holds now, as the popup draws it. */
export interface SlotOccupant {
  maskId: string;
  name: string;
  color: string;
  transparent?: boolean;
  offsetY?: number;
}

export default function EquipMaskPopup({
  item,
  equipping,
  onEquip,
  onClose,
  currentToaEquipped,
  currentTuragaEquipped,
  above = false,
  canUnequip = false,
  disabled = false,
  triggerRef,
}: {
  item: DrawResultItem;
  equipping?: string | null;
  onEquip: (
    maskId: string,
    slot: EquipSlot,
    color?: string,
    transparent?: boolean
  ) => void;
  onClose: () => void;
  currentToaEquipped?: SlotOccupant | null;
  currentTuragaEquipped?: SlotOccupant | null;
  above?: boolean;
  canUnequip?: boolean;
  /** Holds the choices while another write to the mask is in flight. */
  disabled?: boolean;
  /** The button that toggles the popup; pressing it isn't a press outside. */
  triggerRef: RefObject<HTMLElement>;
}) {
  const popupRef = useRef<HTMLDivElement>(null);
  const busy = Boolean(equipping) || disabled;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (equipping) return;
      const target = event.target as Node;
      if (triggerRef.current?.contains(target)) return;
      if (popupRef.current && !popupRef.current.contains(target)) {
        onClose();
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [equipping, onClose, triggerRef]);

  // Escape closes only the popup: stopped here, it never reaches a dialog's listener on window.
  useEffect(() => {
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.stopPropagation();
      onClose();
    }

    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [onClose]);

  // The head may be needed the moment a slot is picked.
  useEffect(() => {
    void preloadImages(HEAD_IMAGES);
  }, []);

  // The popup can be wider than its card, which may sit in a sideways row.
  useEffect(() => {
    popupRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, []);

  const equipLabel = (maskId: string, slot: EquipSlot) => `${maskId}-${slot}`;
  const choiceName = (slot: "TOA" | "TURAGA", current?: SlotOccupant | null) =>
    equipChoiceLabel(slot, current?.name ?? null, current?.maskId === item.mask_id);

  return (
    <div
      ref={popupRef}
      data-popover-suppress="true"
      data-equip-popup=""
      className={`absolute ${
        above ? "bottom-full mb-2" : "top-full mt-2"
      } left-1/2 -translate-x-1/2 bg-white rounded-xl shadow-float border border-slate-200 p-4 min-w-[252px] z-popover`}
    >
      <div className="text-xs font-semibold text-slate-700 mb-3 text-center">
        Choose a slot
      </div>
      {/* Clickable options */}
      <div className="grid grid-cols-2 gap-x-3 gap-y-1">
        <div className="ml-2 text-[10px] font-semibold text-slate-500">
          {SLOT_LABELS.TOA}
        </div>
        <div className="ml-2 text-[10px] font-semibold text-slate-500">
          {SLOT_LABELS.TURAGA}
        </div>
        <button
          type="button"
          className="group/equip relative overflow-hidden text-center rounded-lg border border-slate-200 hover:border-slate-300 hover:shadow-soft focus:outline-none focus:ring-2 focus:ring-slate-300 px-2 py-2 transition-colors disabled:opacity-60"
          onClick={() => {
            if (busy) return;
            onEquip(item.mask_id, "TOA", item.color, item.transparent);
            onClose();
          }}
          aria-label={choiceName("TOA", currentToaEquipped)}
          disabled={busy}
        >
          <div className="pointer-events-none absolute inset-0 bg-white/70 backdrop-blur-[2px] opacity-0 group-hover/equip:opacity-100 transition-opacity flex items-center justify-center z-raised">
            <span className="text-slate-900 text-xs font-bold tracking-wide">
              Swap
            </span>
          </div>
          <div className="relative flex justify-center mt-1">
            {currentToaEquipped ? (
              <HeroImage
                maskId={currentToaEquipped.maskId}
                alt={currentToaEquipped.name}
                size="sm"
                color={currentToaEquipped.color}
                transparent={currentToaEquipped.transparent}
                maskOffsetY={currentToaEquipped.offsetY}
                showBaseHead={true}
              />
            ) : (
              <div className="w-20 h-20 md:w-24 md:h-24 rounded-md border border-dashed border-slate-200 flex items-center justify-center text-[10px] text-slate-500">
                None
              </div>
            )}
          </div>
          <div className="text-[10px] text-slate-600 mt-1 font-semibold">
            {equipping === equipLabel(item.mask_id, "TOA")
              ? "Equipping…"
              : currentToaEquipped?.name ?? "None equipped"}
          </div>
        </button>

        <button
          type="button"
          className="group/equip relative overflow-hidden text-center rounded-lg border border-slate-200 hover:border-slate-300 hover:shadow-soft focus:outline-none focus:ring-2 focus:ring-slate-300 px-3 py-2 transition-colors disabled:opacity-60"
          onClick={() => {
            if (busy) return;
            onEquip(item.mask_id, "TURAGA", item.color, item.transparent);
            onClose();
          }}
          aria-label={choiceName("TURAGA", currentTuragaEquipped)}
          disabled={busy}
        >
          <div className="pointer-events-none absolute inset-0 bg-white/70 backdrop-blur-[2px] opacity-0 group-hover/equip:opacity-100 transition-opacity flex items-center justify-center z-raised">
            <span className="text-slate-900 text-xs font-bold tracking-wide">
              Swap
            </span>
          </div>
          <div className="relative flex justify-center mt-1">
            {currentTuragaEquipped ? (
              <HeroImage
                maskId={currentTuragaEquipped.maskId}
                alt={currentTuragaEquipped.name}
                size="sm"
                color={currentTuragaEquipped.color}
                transparent={currentTuragaEquipped.transparent}
                maskOffsetY={currentTuragaEquipped.offsetY}
                showBaseHead={true}
              />
            ) : (
              <div className="w-20 h-20 md:w-24 md:h-24 rounded-md border border-dashed border-slate-200 flex items-center justify-center text-[10px] text-slate-500">
                None
              </div>
            )}
          </div>
          <div className="text-[10px] text-slate-600 mt-1 font-semibold">
            {equipping === equipLabel(item.mask_id, "TURAGA")
              ? "Equipping…"
              : currentTuragaEquipped?.name ?? "None equipped"}
          </div>
        </button>
      </div>
      {canUnequip && (
        <Button
          variant="quiet"
          size="sm"
          className="mt-2 w-full"
          onClick={() => {
            if (busy) return;
            onEquip(item.mask_id, "NONE");
            onClose();
          }}
          disabled={busy}
        >
          Unequip
        </Button>
      )}
    </div>
  );
}
