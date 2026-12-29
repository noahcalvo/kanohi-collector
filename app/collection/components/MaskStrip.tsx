"use client";

import { useLayoutEffect, useRef } from "react";
import { lessonText } from "../../../lib/story/lessons";
import type { CollectionMask } from "../../../lib/types";
import { Lesson } from "../../components/Lesson";
import { MaskThumb } from "../../components/MaskThumb";
import { UndiscoveredMasks } from "../../components/UndiscoveredMasks";

/** Every mask found, to pick one from. One shape at its end stands for the rest. */
export function MaskStrip({
  masks,
  toDiscover,
  pickedId,
  colorOf,
  onPick,
}: {
  masks: CollectionMask[];
  toDiscover: number;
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
        {/* A mouse can't easily scroll sideways, so on a wide screen the row wraps instead. */}
        <div className="mx-auto flex w-max items-start gap-1 md:w-auto md:flex-wrap md:justify-center">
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
          {toDiscover > 0 && <UndiscoveredMasks count={toDiscover} />}
        </div>
      </div>
    </div>
  );
}
