"use client";

import { useLayoutEffect, useRef } from "react";
import { MORE_IN_THE_MIST } from "../../../lib/labels";
import type { CollectionMask } from "../../../lib/types";
import { MaskThumb } from "../../components/MaskThumb";
import { Mist } from "../../components/Mist";

/** Every mask found, to pick one from. The rest are in the mist at its end. */
export function MaskStrip({
  masks,
  more,
  pickedId,
  colorOf,
  onPick,
}: {
  masks: CollectionMask[];
  more: boolean;
  pickedId: string;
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

  return (
    <div
      ref={stripRef}
      role="group"
      aria-label="Your masks"
      // Out to the edges of the screen. The padding keeps rings from being cut off.
      className="-mx-6 overflow-x-auto overscroll-x-contain px-6 py-1"
    >
      {/* A mouse can't easily scroll sideways, so on a wide screen the row wraps instead. */}
      <div className="mx-auto flex w-max gap-1 md:w-auto md:flex-wrap md:justify-center">
        {masks.map((mask) => (
          <MaskThumb
            key={mask.mask_id}
            mask={mask}
            color={colorOf(mask)}
            label={`${mask.name}, level ${mask.level}`}
            caption={`Level ${mask.level}`}
            picked={mask.mask_id === pickedId}
            onPick={() => onPick(mask.mask_id)}
          />
        ))}
        {more && <Mist label={MORE_IN_THE_MIST} className="w-40 shrink-0" />}
      </div>
    </div>
  );
}
