"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { CollectionMask } from "../../lib/types";
import { useDrag } from "../hooks/useDrag";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import type { HeldLook, HeldMaskAnimator } from "../lib/heldMask";
import { MASK_SHARE } from "../lib/relief/view";
import { ColoredMask } from "./ColoredMask";

const STILL: CSSProperties = { inset: `${((1 - MASK_SHARE) / 2) * 100}%` };
const SHADE: CSSProperties = {
  background: "radial-gradient(closest-side, rgb(15 23 42 / 0.22), rgb(15 23 42 / 0))",
};

/**
 * A mask in 3D, held by the player: it sways, tilts under a finger, and light crosses it when
 * it or its color changes. A new mask carries on from the angle of the last. Only one to a page,
 * as phones limit how many 3D canvases it has.
 */
export function HeldMask({
  mask,
  color,
  pickable,
}: {
  mask: CollectionMask;
  color: string;
  /** Every mask that could be shown next. */
  pickable: CollectionMask[];
}) {
  const calm = usePrefersReducedMotion();
  const rootRef = useRef<HTMLDivElement>(null);
  const animatorRef = useRef<HeldMaskAnimator | null>(null);
  // Not until the 3D has loaded, and never where it can't be drawn.
  const [tilts, setTilts] = useState(false);

  const look: HeldLook = {
    maskId: mask.mask_id,
    color,
    rarity: mask.rarity,
    transparent: mask.transparent,
  };
  const pickableIds = pickable.map(({ mask_id }) => mask_id).join(" ");
  const latest = useRef({ look, calm, pickableIds });
  useLayoutEffect(() => {
    latest.current = { look, calm, pickableIds };
  });

  useEffect(() => {
    let gone = false;
    import("../lib/heldMask").then(
      ({ createHeldMask }) => {
        if (gone || !rootRef.current) return;
        const animator = createHeldMask(rootRef.current, () => {
          animatorRef.current = null;
          setTilts(false);
        });
        animatorRef.current = animator;
        setTilts(animator !== null);
        animator?.show(latest.current.look, latest.current.calm);
        animator?.prepare(latest.current.pickableIds.split(" "));
      },
      // The still picture stands in.
      () => {},
    );
    return () => {
      gone = true;
      animatorRef.current?.dispose();
      animatorRef.current = null;
    };
  }, []);

  // Before the page is painted, so the last mask never shows under a new name.
  useLayoutEffect(() => {
    animatorRef.current?.show(latest.current.look, calm);
  }, [mask.mask_id, color, calm]);

  useEffect(() => {
    animatorRef.current?.prepare(pickableIds.split(" "));
  }, [pickableIds]);

  const { held, handlers } = useDrag({
    enabled: tilts,
    onStart: () => animatorRef.current?.grab(),
    onMove: (dx, dy) => animatorRef.current?.drag(dx, dy),
    onEnd: () => animatorRef.current?.release(),
  });

  return (
    <div
      ref={rootRef}
      className="relative mx-auto aspect-square w-[min(70vw,300px,42dvh)] select-none"
    >
      <div
        data-part="shade"
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[18%] bottom-0 h-[9%]"
        style={SHADE}
      />
      <div
        data-part="mask"
        {...handlers}
        role="img"
        aria-label={tilts ? `${mask.name}. Drag, or use the arrow keys, to tilt it.` : mask.name}
        tabIndex={tilts ? 0 : undefined}
        onKeyDown={(e) => {
          if (e.altKey || e.ctrlKey || e.metaKey) return;
          if (animatorRef.current?.nudge(e.key)) e.preventDefault();
        }}
        // A swipe up or down still scrolls the page.
        className={`absolute inset-0 touch-pan-y rounded-3xl focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60 ${
          tilts ? (held ? "cursor-grabbing" : "cursor-grab") : ""
        }`}
      >
        <div data-part="still" className="absolute" style={STILL}>
          <ColoredMask
            maskId={mask.mask_id}
            color={color}
            transparent={mask.transparent}
            alt=""
            priority
            className="h-full w-full"
          />
        </div>
      </div>
    </div>
  );
}
