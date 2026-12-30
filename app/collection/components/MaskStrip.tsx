"use client";

import { useLayoutEffect, useRef, type CSSProperties } from "react";
import { evenRowLength } from "../../../lib/album";
import { favoriteOf, type Favorites } from "../../../lib/favorites";
import { A_FAVORITE } from "../../../lib/favoriteWords";
import { foundInLine } from "../../../lib/labels";
import { selectableColors } from "../../../lib/maskColors";
import { lessonText } from "../../../lib/story/lessons";
import type { CollectionMask } from "../../../lib/types";
import { Lesson } from "../../components/Lesson";
import { MaskThumb } from "../../components/MaskThumb";
import { UndiscoveredMasks } from "../../components/UndiscoveredMasks";

// How many masks fit in a row, on a tablet and on a wider screen.
const FIT_MD = 8;
const FIT_LG = 12;

/** Every mask found, to pick one from. One shape at its end stands for the rest. */
export function MaskStrip({
  masks,
  toDiscover,
  pickedId,
  favorites = null,
  colorOf,
  onPick,
}: {
  masks: CollectionMask[];
  toDiscover: number;
  pickedId: string;
  favorites?: Favorites | null;
  colorOf: (mask: CollectionMask) => string;
  onPick: (maskId: string) => void;
}) {
  const stripRef = useRef<HTMLDivElement>(null);

  // The mask the page opens on may be far along. Only the strip moves, not the page.
  useLayoutEffect(() => {
    const strip = stripRef.current;
    const picked = strip?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!strip || !picked) return;
    const { left, width } = picked.getBoundingClientRect();
    strip.scrollLeft += left + width / 2 - (strip.getBoundingClientRect().left + strip.clientWidth / 2);
  }, []);

  const count = masks.length + (toDiscover > 0 ? 1 : 0);
  const rows = {
    "--row-md": evenRowLength(count, FIT_MD),
    "--row-lg": evenRowLength(count, FIT_LG),
  } as CSSProperties;

  return (
    <div
      // Takes focus when the lesson is dismissed.
      tabIndex={-1}
      className="rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
    >
      <Lesson id="powers" text={lessonText.powers} className="mx-auto mb-4 max-w-md" />
      <div
        ref={stripRef}
        role="group"
        aria-label="Your masks"
        // Out to the edges of the screen. The padding keeps rings from being cut off.
        className="-mx-6 overflow-x-auto overscroll-x-contain px-6 py-1"
      >
        {/* A mouse can't easily scroll sideways, so on a wide screen the row wraps instead,
            into even rows. A mask is 4.75rem wide, with 0.25rem between them. */}
        <div
          style={rows}
          className="mx-auto flex w-max items-start gap-1 md:w-auto md:max-w-[calc(var(--row-md)*5rem-0.25rem)] md:flex-wrap md:justify-center md:gap-y-4 lg:max-w-[calc(var(--row-lg)*5rem-0.25rem)]"
        >
          {masks.map((mask) => {
            const colors = selectableColors(mask);
            const favorite =
              favorites !== null && favoriteOf(favorites, mask.rarity) === mask.mask_id;
            return (
              <MaskThumb
                key={mask.mask_id}
                mask={mask}
                color={colorOf(mask)}
                label={`${mask.name}, level ${mask.level}, ${foundInLine(colors)}${favorite ? A_FAVORITE : ""}`}
                caption={`Level ${mask.level}`}
                colors={colors}
                favorite={favorite}
                picked={mask.mask_id === pickedId}
                onPick={() => onPick(mask.mask_id)}
              />
            );
          })}
          {toDiscover > 0 && <UndiscoveredMasks count={toDiscover} />}
        </div>
      </div>
    </div>
  );
}
