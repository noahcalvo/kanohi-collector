"use client";

import { useRef } from "react";
import {
  getBuffDescription,
  computeMaskBuffValue,
  formatBuffValue,
} from "../../lib/clientConstants";
import { colorToHex } from "../../lib/colors";
import { BUFF_LABELS, SLOT_LABELS, colorLabel, slotLine } from "../../lib/labels";
import { colorToSendOnEquip, selectableColors } from "../../lib/maskColors";
import type { BuffType, Rarity } from "../../lib/types";
import type { CollectionMask, DrawResultItem, PublicUserMask } from "../../lib/types";
import type { EquipHandler } from "../hooks/useEquipMask";
import { useEquipMotion } from "../hooks/useEquipMotion";
import { useEquipPopup } from "../hooks/useEquipPopup";
import { useTapGuard } from "../hooks/useTapGuard";
import { ArtCard } from "./ArtCard";
import { Button } from "./Button";
import EquipMaskPopup, { type SlotOccupant } from "./EquipMaskPopup";
import { HeroImage } from "./HeroImage";
import { ProtodermisProgressBar } from "./ProtodermisProgressBar";

function ColorPicker({
  maskId,
  colors,
  currentColor,
  onSelectColor,
  busy,
}: {
  maskId: string;
  colors: string[];
  currentColor: string;
  onSelectColor: (maskId: string, color: string) => void;
  busy: boolean;
}) {
  return (
    <div className="flex flex-wrap justify-center gap-1">
      {colors.map((color) => (
        <button
          key={color}
          type="button"
          onPointerDown={(e) => {
            // Prevent focus (which can trigger group-focus-within popovers),
            // but allow the event to bubble so ArtCard can suppress hover popovers.
            if (e.pointerType !== "touch") e.preventDefault();
          }}
          onClick={(e) => {
            e.stopPropagation();
            if (!busy) onSelectColor(maskId, color);
          }}
          // Not disabled: that drops the focus of the swatch just picked.
          aria-disabled={busy || undefined}
          className="group/swatch flex h-10 w-10 items-center justify-center rounded-full aria-disabled:cursor-default focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
          title={colorLabel(color)}
          aria-label={colorLabel(color)}
          aria-pressed={currentColor === color}
        >
          <span
            className={`h-7 w-7 rounded-full border transition ease-out group-hover/swatch:scale-105 ${
              currentColor === color
                ? "border-white ring-2 ring-slate-500 shadow-soft"
                : "border-slate-300"
            }`}
            style={{ backgroundColor: colorToHex(color) }}
          />
        </button>
      ))}
    </div>
  );
}

export function EquippedMaskCard({
  mask,
  displayName,
  onChangeColor,
  changing,
  pendingColor,
  rarity,
  transparent,
  buffType,
  buffBaseValue,
  offsetY,
}: {
  mask: PublicUserMask;
  displayName: string;
  onChangeColor?: (maskId: string, color: string) => void;
  changing?: string | null;
  pendingColor?: string;
  rarity: Rarity;
  transparent?: boolean;
  buffType?: BuffType;
  buffBaseValue?: number;
  offsetY?: number;
}) {
  const buffValue = buffBaseValue
    ? computeMaskBuffValue(buffBaseValue, mask.level, mask.equipped_slot)
    : 0;
  const displayColor = pendingColor ?? mask.equipped_color;
  return (
    <ArtCard
      label={`${displayName}, ${slotLine(mask.equipped_slot)}`}
      popover={
        <div className="px-8 pt-0 w-full">
          <div className="text-base font-semibold text-slate-900">
            {displayName}
          </div>
          <div className="text-sm text-slate-700 mt-3">
            Level {mask.level} · Protodermis {mask.essence}
          </div>

          {buffType && (
            <div className="mt-3 pt-3 border-t border-slate-200/70">
              <div className="text-xs font-semibold text-slate-700">
                Buff: {BUFF_LABELS[buffType]}
              </div>
              <div className="text-sm font-semibold text-emerald-700 mt-1">
                {formatBuffValue(buffType, buffValue)}
              </div>
              <div className="text-xs text-slate-600 mt-1">
                {getBuffDescription(buffType)}
              </div>
            </div>
          )}

          <div className="mt-4">
            <div className="text-xs text-slate-500 mb-3">
              Select color
            </div>
            <ColorPicker
              maskId={mask.mask_id}
              colors={selectableColors({ rarity, unlocked_colors: mask.unlocked_colors })}
              currentColor={displayColor}
              onSelectColor={onChangeColor ?? (() => {})}
              busy={Boolean(changing)}
            />
          </div>
        </div>
      }
    >
      <div className="text-[11px] text-slate-500 tracking-wide">
        {slotLine(mask.equipped_slot)}
      </div>
      <div className="mt-4 flex items-center justify-center">
        <HeroImage
          maskId={mask.mask_id}
          alt={displayName}
          color={displayColor}
          transparent={transparent}
          maskOffsetY={offsetY}
          showBaseHead={true}
        />
      </div>
      <div className="mt-3 px-2">
        <ProtodermisProgressBar
          name={displayName}
          level={mask.level}
          protodermis={mask.essence}
          rarity={rarity}
        />
      </div>
    </ArtCard>
  );
}

export function CollectionMaskCard({
  mask,
  selectedColor,
  onEquip,
  equipping,
  onChangeColor,
  changing,
  currentToaEquipped,
  currentTuragaEquipped,
}: {
  mask: CollectionMask;
  selectedColor?: string;
  onEquip: EquipHandler;
  equipping: string | null;
  onChangeColor?: (maskId: string, color: string) => void;
  changing?: string | null;
  currentToaEquipped?: SlotOccupant | null;
  currentTuragaEquipped?: SlotOccupant | null;
}) {
  const equipTapGuard = useTapGuard();
  const { motion, play, playing, waiting } = useEquipMotion({ stays: false });
  const busy = Boolean(equipping) || Boolean(changing) || waiting;
  const equipPopup = useEquipPopup(busy);
  // The new slot can arrive before the mask has snapped on. The card says so only then.
  const settledSlotRef = useRef(mask.equipped_slot);
  if (!waiting) settledSlotRef.current = mask.equipped_slot;
  const shownSlot = settledSlotRef.current;
  const equipped = shownSlot !== "NONE";
  const equipLabel = equipped ? "Change or unequip" : "Equip mask";
  // `equipping` is "<maskId>-<slot>"; only this card reports progress.
  const equippingThis = waiting || (equipping?.startsWith(`${mask.mask_id}-`) ?? false);
  const progressLabel = equipping?.endsWith("-NONE") ? "Unequipping…" : "Equipping…";

  const displayColor =
    selectedColor ?? mask.equipped_color;

  // Compute buff value based on current level and equipped slot
  const buffValue = computeMaskBuffValue(
    mask.buff_base_value,
    mask.level,
    mask.equipped_slot
  );

  // Taking a mask off has no motion.
  const equip: EquipHandler = async (maskId, slot, ...rest) => {
    if (slot === "NONE") return onEquip(maskId, slot, ...rest);
    return play(() => onEquip(maskId, slot, ...rest));
  };

  return (
    <ArtCard
      label={mask.name}
      holdClosed={playing}
      badge={
        equipped ? (
          <div className="absolute right-4 top-4 text-[11px] font-semibold text-emerald-700 border border-emerald-200/70 bg-emerald-50/80 px-2 py-0.5 rounded-full">
            {SLOT_LABELS[shownSlot]}
          </div>
        ) : null
      }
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
            <div className="text-xs text-slate-600 mt-1">
              Originally worn by{" "}
              <span className="text-xs text-slate-600 italic">
                {mask.origin}
              </span>
            </div>
          </div>
        </div>
      }
    >
      <div className="flex items-center justify-center pt-6 pb-2">
        <HeroImage
          maskId={mask.mask_id}
          alt={mask.name}
          color={displayColor}
          transparent={mask.transparent}
          maskOffsetY={mask.offsetY}
          motion={motion}
        />
      </div>
      <div className="text-center text-base font-semibold text-slate-900">{mask.name}</div>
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

      {/* Equip button */}
      <div className="mt-3 relative">
        <Button
          ref={equipPopup.triggerRef}
          variant={equipped ? "secondary" : "primary"}
          size="sm"
          className="w-full"
          aria-expanded={equipPopup.open}
          onClick={equipPopup.toggle}
          onClickCapture={equipTapGuard.onClickCapture}
          onPointerDown={equipTapGuard.onPointerDown}
          onPointerMove={equipTapGuard.onPointerMove}
          onPointerCancel={equipTapGuard.onPointerCancel}
          disabled={busy}
        >
          {equippingThis ? progressLabel : equipLabel}
        </Button>

        {equipPopup.open && (
          <EquipMaskPopup
            item={
              {
                mask_id: mask.mask_id,
                name: mask.name,
                color: colorToSendOnEquip(mask),
                transparent: mask.transparent,
                offsetY: mask.offsetY,
              } as DrawResultItem
            }
            equipping={equipping}
            disabled={Boolean(changing)}
            onEquip={equip}
            onClose={equipPopup.close}
            triggerRef={equipPopup.triggerRef}
            currentToaEquipped={currentToaEquipped}
            currentTuragaEquipped={currentTuragaEquipped}
            above={true}
            canUnequip={equipped}
          />
        )}
      </div>
    </ArtCard>
  );
}