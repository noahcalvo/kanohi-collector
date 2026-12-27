"use client";

import {
  getBuffDescription,
  computeMaskBuffValue,
  formatBuffValue,
  LEVEL_BASE,
  MAX_LEVEL_BY_RARITY,
} from "../../lib/clientConstants";
import { colorToHex } from "../../lib/colors";
import { BUFF_LABELS, SLOT_LABELS, colorLabel, slotLine } from "../../lib/labels";
import { colorToSendOnEquip, selectableColors } from "../../lib/maskColors";
import type { BuffType, EquipSlot, Rarity } from "../../lib/types";
import type { CollectionMask, DrawResultItem, PublicUserMask } from "../../lib/types";
import { useEquipPopup } from "../hooks/useEquipPopup";
import { useTapGuard } from "../hooks/useTapGuard";
import { ArtCard } from "./ArtCard";
import { Button } from "./Button";
import EquipMaskPopup from "./EquipMaskPopup";
import { HeroImage } from "./HeroImage";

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

// Level and protodermis display component
function LevelEssenceDisplay({
  level,
  essence,
  rarity,
}: {
  level: number;
  essence: number;
  rarity: Rarity;
}) {
  const maxLevel = MAX_LEVEL_BY_RARITY[rarity];
  const essenceForNextLevel =
    level < maxLevel ? LEVEL_BASE * level : 0;
  const progress =
    essenceForNextLevel > 0 ? (essence / essenceForNextLevel) * 100 : 100;

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-700">Level {level}</span>
        {level < maxLevel && (
          <span className="text-slate-500">
            {essence}/{essenceForNextLevel}
          </span>
        )}
        {level >= maxLevel && (
          <span className="text-emerald-600 font-medium">MAX</span>
        )}
      </div>
      {level < maxLevel && (
        <div className="w-full bg-slate-200 rounded-full h-1.5 overflow-hidden">
          <div
            className="bg-gradient-to-r from-slate-600 to-slate-400 h-full transition-all duration-300"
            style={{ width: `${Math.min(progress, 100)}%` }}
          />
        </div>
      )}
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
              <div className="text-sm font-semibold text-emerald-600 mt-1">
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
        <LevelEssenceDisplay
          level={mask.level}
          essence={mask.essence}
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
  onEquip: (
    maskId: string,
    slot: EquipSlot,
    color?: string,
    transparent?: boolean
  ) => void;
  equipping: string | null;
  onChangeColor?: (maskId: string, color: string) => void;
  changing?: string | null;
  currentToaEquipped?: {
    maskId: string;
    name: string;
    color?: string;
    transparent?: boolean;
    offsetY?: number;
  } | null;
  currentTuragaEquipped?: {
    maskId: string;
    name: string;
    color?: string;
    transparent?: boolean;
    offsetY?: number;
  } | null;
}) {
  const equipTapGuard = useTapGuard();
  const busy = Boolean(equipping) || Boolean(changing);
  const equipPopup = useEquipPopup(busy);
  const equipped = mask.equipped_slot !== "NONE";
  const equipLabel = equipped ? "Change or unequip" : "Equip mask";
  // `equipping` is "<maskId>-<slot>"; only this card reports progress.
  const equippingThis = equipping?.startsWith(`${mask.mask_id}-`) ?? false;
  const progressLabel = equipping?.endsWith("-NONE") ? "Unequipping…" : "Equipping…";

  const displayColor =
    selectedColor ?? mask.equipped_color;

  // Compute buff value based on current level and equipped slot
  const buffValue = computeMaskBuffValue(
    mask.buff_base_value,
    mask.level,
    mask.equipped_slot
  );

  return (
    <ArtCard
      label={mask.name}
      badge={
        equipped ? (
          <div className="absolute right-4 top-4 text-[11px] font-semibold text-emerald-700 border border-emerald-200/70 bg-emerald-50/80 px-2 py-0.5 rounded-full">
            {SLOT_LABELS[mask.equipped_slot]}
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
            <div className="text-sm font-semibold text-emerald-600 mt-1">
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
        />
      </div>
      <div className="text-center text-base font-semibold text-slate-900">{mask.name}</div>
      <div className="mt-3 px-3">
        <LevelEssenceDisplay
          level={mask.level}
          essence={mask.essence}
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
            onEquip={onEquip}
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