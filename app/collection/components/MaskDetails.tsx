"use client";

import { formatBuffValue, getBuffDescription } from "../../../lib/clientConstants";
import { maskValue, type Favorites } from "../../../lib/favorites";
import { maskDescription } from "../../../lib/favoriteWords";
import { buffLabel, colorLabel } from "../../../lib/labels";
import { selectableColors } from "../../../lib/maskColors";
import type { CollectionMask } from "../../../lib/types";
import { HeldMask } from "../../components/HeldMask";
import { MaskThumb } from "../../components/MaskThumb";
import { RarityPill } from "../../components/PackRevealParts";
import { ProtodermisProgressBar } from "../../components/ProtodermisProgressBar";
import { FavoriteControl } from "./FavoriteControl";

/** One mask up close, and everything about it. */
export function MaskDetails({
  mask,
  color,
  pickable,
  wornBy,
  bearerMet,
  onChangeColor,
  busy,
  favorites,
  searching,
  savingFavorite,
  onChangeFavorite,
}: {
  mask: CollectionMask;
  color: string;
  /** Every mask that could be shown next. */
  pickable: CollectionMask[];
  /** "Worn by Tahu", or empty. */
  wornBy: string;
  /** Until then the page doesn't say who wore it first, which would introduce them early. */
  bearerMet: boolean;
  onChangeColor: (maskId: string, color: string) => void;
  busy: boolean;
  /** Null until the player can have any. */
  favorites: Favorites | null;
  /** Someone looks for them. */
  searching: boolean;
  savingFavorite: boolean;
  onChangeFavorite: (next: Favorites) => void;
}) {
  const colors = selectableColors(mask);
  // At full power. What someone would give is on Home, where they're given it.
  const hasFavorites = favorites !== null;
  const power = maskValue(mask.mask_id, mask.level, { hasFavorites });

  return (
    <section aria-label={mask.name} className="mx-auto max-w-md text-center">
      <HeldMask mask={mask} color={color} pickable={pickable} />

      <h2 className="mt-1 text-2xl font-semibold tracking-tight">{mask.name}</h2>
      <div className="mt-2">
        <RarityPill rarity={mask.rarity} />
      </div>
      <FavoriteControl
        mask={mask}
        favorites={favorites}
        searching={searching}
        busy={savingFavorite}
        onChange={onChangeFavorite}
      />
      {/* These two hold their place, so what's below doesn't jump from mask to mask. */}
      <p className="mt-2 min-h-5 text-sm text-emerald-700">{wornBy}</p>
      <div role="group" aria-label="Colors" className="mt-2 flex min-h-24 flex-wrap justify-center gap-1">
        {colors.length > 1 &&
          colors.map((option) => (
            <MaskThumb
              key={option}
              mask={mask}
              color={option}
              label={colorLabel(option)}
              caption={colorLabel(option)}
              picked={option === color}
              busy={busy}
              onPick={() => onChangeColor(mask.mask_id, option)}
            />
          ))}
      </div>

      <div className="mt-4">
        <ProtodermisProgressBar
          // Its own bar for each mask, or it would slide from one's to the next's.
          key={mask.mask_id}
          name={mask.name}
          level={mask.level}
          protodermis={mask.essence}
          rarity={mask.rarity}
        />
      </div>

      <div className="card mt-6">
        <h3 className="text-sm text-slate-600">{buffLabel(mask.buff_type, hasFavorites)}</h3>
        <p className="mt-0.5 text-lg font-semibold text-emerald-700">
          {formatBuffValue(mask.buff_type, power, hasFavorites)}
        </p>
        <p className="mt-1 text-sm text-slate-600">
          {getBuffDescription(mask.buff_type, hasFavorites)}
        </p>
      </div>

      <div className="mt-5 text-sm text-slate-600">
        <p className="italic">&quot;{maskDescription(mask, hasFavorites)}&quot;</p>
        {bearerMet && (
          <p className="mt-1">
            Originally worn by <span className="italic">{mask.origin}</span>
          </p>
        )}
      </div>
    </section>
  );
}
