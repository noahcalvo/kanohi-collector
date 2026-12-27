"use client";

import { useState } from "react";
import {
  getBuffDescription,
  computeMaskBuffValue,
  formatBuffValue,
  LEVEL_BASE,
  MAX_LEVEL_BY_RARITY,
} from "../../lib/clientConstants";
import { colorToHex } from "../../lib/colors";
import { BUFF_LABELS, colorLabel, slotLine } from "../../lib/labels";
import type { BuffType, EquipSlot, Rarity } from "../../lib/types";
import type { CollectionMask, DrawResultItem, PublicUserMask } from "../../lib/types";
import { useTapGuard } from "../hooks/useTapGuard";
import { ArtCard } from "./ArtCard";
import { Button } from "./Button";
import EquipMaskPopup from "./EquipMaskPopup";
import { HeroImage } from "./HeroImage";

// Color utilities centralized in lib/colors

function InlineColorRow({
  unlockedColors,
  currentColor,
  onSelectColor,
  isChanging,
  maskId,
}: {
  unlockedColors: string[];
  currentColor?: string;
  onSelectColor: (maskId: string, color: string) => void;
  isChanging: boolean;
  maskId: string;
}) {
  return (
    <div className="flex gap-2 items-center h-6">
      {unlockedColors.map((color) => (
        <button
          key={color}
          onPointerDown={(e) => {
            // Prevent focus (which can trigger group-focus-within popovers),
            // but allow the event to bubble so ArtCard can suppress hover popovers.
            if (e.pointerType !== "touch") e.preventDefault();
          }}
          onClick={(e) => {
            e.stopPropagation();
            onSelectColor(maskId, color);
          }}
          disabled={isChanging}
          className={`w-6 h-6 rounded-full border transition-all hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60 ${
            currentColor === color
              ? "border-slate-700 shadow-soft"
              : "border-slate-300 hover:border-slate-400"
          }`}
          style={{ backgroundColor: colorToHex(color) }}
          title={colorLabel(color)}
          aria-label={colorLabel(color)}
        />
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

// Color selector component with visual circles
function ColorSelector({
  colors,
  currentColor,
  onSelectColor,
  isChanging,
  maskId,
}: {
  colors: string[];
  currentColor: string;
  onSelectColor: (maskId: string, color: string) => void;
  isChanging: boolean;
  maskId: string;
}) {
  if (colors.length === 0) return null;

  return (
    <div className="flex gap-2 items-center">
      {colors.map((color) => (
        <button
          key={color}
          onPointerDown={(e) => {
            // Prevent focus (which can trigger group-focus-within popovers),
            // but allow the event to bubble so ArtCard can suppress hover popovers.
            if (e.pointerType !== "touch") e.preventDefault();
          }}
          onClick={(e) => {
            e.stopPropagation();
            onSelectColor(maskId, color);
          }}
          disabled={isChanging}
          className={`w-6 h-6 rounded-full border transition-all hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60 ${
            currentColor === color
              ? "border-slate-700 shadow-soft"
              : "border-slate-300 hover:border-slate-400"
          }`}
          style={{ backgroundColor: colorToHex(color) }}
          title={colorLabel(color)}
          aria-label={colorLabel(color)}
        />
      ))}
    </div>
  );
}

export function EquippedMaskCard({
  mask,
  displayName,
  onChangeColor,
  changing,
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
  rarity: Rarity;
  transparent?: boolean;
  buffType?: BuffType;
  buffBaseValue?: number;
  offsetY?: number;
}) {
  const buffValue = buffBaseValue
    ? computeMaskBuffValue(buffBaseValue, mask.level, mask.equipped_slot)
    : 0;
  return (
    <ArtCard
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
              <div className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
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
            <div className="text-xs text-slate-500 uppercase tracking-wide mb-3">
              Select color
            </div>
            {mask.unlocked_colors.length > 0 ? (
              <ColorSelector
                colors={mask.unlocked_colors}
                currentColor={mask.equipped_color}
                onSelectColor={onChangeColor || (() => {})}
                isChanging={Boolean(changing)}
                maskId={mask.mask_id}
              />
            ) : (
              <div className="text-xs text-slate-500">
                No colors unlocked yet
              </div>
            )}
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
          color={mask.equipped_color}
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
  const [showEquipPopup, setShowEquipPopup] = useState(false);
  const equipTapGuard = useTapGuard();
  const busy = Boolean(equipping) || Boolean(changing);

  const displayColor =
    selectedColor ?? mask.equipped_color ?? mask.unlocked_colors[0];

  // Compute buff value based on current level and equipped slot
  const buffValue = computeMaskBuffValue(
    mask.buff_base_value,
    mask.level,
    mask.equipped_slot
  );

  return (
    <ArtCard
      badge={
        mask.equipped_slot !== "NONE" ? (
          <div className="absolute right-4 top-4 text-[11px] font-semibold text-emerald-700 border border-emerald-200/70 bg-emerald-50/80 px-2 py-0.5 rounded-full">
            Equipped
          </div>
        ) : null
      }
      popover={
        <div className="bg-white/90 rounded-2xl px-4 pt-4 backdrop-blur-sm w-full">
          <div className="text-base font-semibold text-slate-900">
            {mask.name}
          </div>
          <div className="mt-3 pt-3 border-t border-slate-200/70">
            <div className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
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
            <div className="text-xs font-semibold text-slate-700 uppercase tracking-wide">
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
      <div className="flex items-center justify-center py-6">
        <HeroImage
          maskId={mask.mask_id}
          alt={mask.name}
          color={displayColor}
          transparent={mask.transparent}
          maskOffsetY={mask.offsetY}
        />
      </div>
      <div className="mt-3 px-3">
        <LevelEssenceDisplay
          level={mask.level}
          essence={mask.essence}
          rarity={mask.rarity}
        />
      </div>
      {/* Inline unlocked color picker with undiscovered indicator */}
      <div className="mt-3 flex justify-center" data-popover-suppress="true">
        <InlineColorRow
          unlockedColors={mask.unlocked_colors}
          currentColor={displayColor}
          onSelectColor={onChangeColor || (() => {})}
          isChanging={busy}
          maskId={mask.mask_id}
        />
      </div>

      {/* Equip button */}
      <div className="mt-4 relative">
        <Button
          size="sm"
          className="w-full"
          onClick={() => setShowEquipPopup(!showEquipPopup)}
          onClickCapture={equipTapGuard.onClickCapture}
          onPointerDown={equipTapGuard.onPointerDown}
          onPointerMove={equipTapGuard.onPointerMove}
          onPointerCancel={equipTapGuard.onPointerCancel}
          disabled={busy}
        >
          {equipping ? "Equipping…" : "Equip Mask"}
        </Button>

        {showEquipPopup && (
          <EquipMaskPopup
            item={
              {
                mask_id: mask.mask_id,
                name: mask.name,
                color: displayColor,
                transparent: mask.transparent,
                offsetY: mask.offsetY,
              } as DrawResultItem
            }
            equipping={equipping}
            onEquip={onEquip}
            onClose={() => setShowEquipPopup(false)}
            currentToaEquipped={currentToaEquipped}
            currentTuragaEquipped={currentTuragaEquipped}
            above={true}
          />
        )}
      </div>
    </ArtCard>
  );
}