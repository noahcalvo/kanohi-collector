"use client";

import { useId } from "react";
import { favoriteOf, togglePick, type Favorites } from "../../../lib/favorites";
import { FAVORITE_CONTROL } from "../../../lib/favoriteWords";
import { maskName } from "../../../lib/labels";
import type { CollectionMask } from "../../../lib/types";
import { buttonClasses } from "../../components/Button";
import { FavoriteHeart } from "../../components/FavoriteHeart";

/** Makes a mask the favorite of its rarity, or undoes it. */
export function FavoriteControl({
  mask,
  favorites,
  searching,
  busy,
  onChange,
}: {
  mask: Pick<CollectionMask, "mask_id" | "rarity">;
  /** Null until the player can have any, and then there's nothing here. */
  favorites: Favorites | null;
  /** Someone wears a Kaukau or a Ruru. */
  searching: boolean;
  busy: boolean;
  /** Both, as they'd be after it. */
  onChange: (next: Favorites) => void;
}) {
  const lineId = useId();
  if (!favorites || mask.rarity === "MYTHIC") return null;
  const favorite = favoriteOf(favorites, mask.rarity);
  const on = favorite === mask.mask_id;
  const line = on
    ? searching
      ? FAVORITE_CONTROL.found
      : FAVORITE_CONTROL.nobody
    : favorite && FAVORITE_CONTROL.instead(maskName(favorite));
  return (
    // Holds its place, so what's below doesn't jump from mask to mask.
    <div className="mt-3 flex min-h-[4.5rem] flex-col items-center">
      <button
        type="button"
        aria-pressed={on}
        aria-describedby={line ? lineId : undefined}
        // Not disabled: that would drop its focus.
        aria-disabled={busy || undefined}
        onClick={() => {
          if (!busy) onChange(togglePick(favorites, mask));
        }}
        // Taller than the pill in it, for a thumb.
        className="flex min-h-11 items-center rounded-full px-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60 aria-disabled:cursor-default"
      >
        <span className={buttonClasses({ variant: "secondary", size: "sm", className: "gap-2" })}>
          <FavoriteHeart empty={!on} className="w-5" />
          {on ? FAVORITE_CONTROL.on : FAVORITE_CONTROL.add}
        </span>
      </button>
      {line && (
        <p id={lineId} className="mt-0.5 text-xs text-slate-600">
          {line}
        </p>
      )}
    </div>
  );
}
