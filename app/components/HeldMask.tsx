"use client";

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import type { CollectionMask } from "../../lib/types";
import { useDrag } from "../hooks/useDrag";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import type { HeldLook, HeldMaskAnimator } from "../lib/heldMask";
import { MASK_SHARE } from "../lib/relief/view";
import { ColoredMask } from "./ColoredMask";

/**
 * What a mask does besides being held. `waiting` is still out of sight, light crosses it as it's
 * `held`, and then it's `fizzling` away. FIZZLE_MS in heldPose.ts is how long that takes.
 */
export type HeldAct = "waiting" | "held" | "fizzling";

/** Lets the mask fade in before light crosses it. */
const SHIMMER_AFTER_MS = 500;

const STILL: CSSProperties = { inset: `${((1 - MASK_SHARE) / 2) * 100}%` };
const SHADE: CSSProperties = {
  background: "radial-gradient(closest-side, rgb(15 23 42 / 0.22), rgb(15 23 42 / 0))",
};

const NO_MASKS: CollectionMask[] = [];
const idsIn = (list: string) => list.split(" ").filter(Boolean);

/**
 * A mask in 3D, held by the player: it sways, tilts under a finger, and light crosses it when
 * it or its color changes. A new mask carries on from the angle of the last. Only one to a page,
 * as phones limit how many 3D canvases it has.
 *
 * `act` is for a mask that comes and goes by itself. `onReady` says that it's drawn, or that its
 * still picture stands in.
 */
export function HeldMask({
  mask,
  color,
  pickable = NO_MASKS,
  act,
  fast = false,
  onReady,
}: {
  mask: Pick<CollectionMask, "mask_id" | "name" | "rarity" | "transparent">;
  color: string;
  /** Every mask that could be shown next. */
  pickable?: CollectionMask[];
  act?: HeldAct;
  /** Speeds that up. */
  fast?: boolean;
  onReady?: () => void;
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
  const latest = useRef({ look, calm, pickableIds, act, fast, onReady });
  useLayoutEffect(() => {
    latest.current = { look, calm, pickableIds, act, fast, onReady };
  });

  useEffect(() => {
    let gone = false;
    const ready = () => {
      if (!gone) latest.current.onReady?.();
    };
    import("../lib/heldMask").then(
      ({ createHeldMask }) => {
        // Too late for the 3D once the still picture is fading.
        if (gone || !rootRef.current || latest.current.act === "fizzling") return;
        const lost = () => {
          animatorRef.current = null;
          setTilts(false);
        };
        const animator = createHeldMask(rootRef.current, lost, ready);
        animatorRef.current = animator;
        if (latest.current.fast) animator?.hurry();
        setTilts(animator !== null);
        animator?.show(latest.current.look, latest.current.calm);
        animator?.prepare(idsIn(latest.current.pickableIds));
        if (!animator) ready();
      },
      // The still picture stands in.
      ready,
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
    animatorRef.current?.prepare(idsIn(pickableIds));
  }, [pickableIds]);

  useEffect(() => {
    if (act === "held") animatorRef.current?.shimmer(SHIMMER_AFTER_MS);
    if (act === "fizzling") animatorRef.current?.fizzle();
  }, [act]);
  useEffect(() => {
    if (fast) animatorRef.current?.hurry();
  }, [fast]);
  // The shadow, and the still picture if that's what shows, can only fade.
  const fading = act === "fizzling" ? `opacity-0 transition-opacity ${fast ? "duration-[400ms]" : "duration-1000"}` : "";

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
        className={`pointer-events-none absolute inset-x-[18%] bottom-0 h-[9%] ${fading}`}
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
        // In 3D a finger only ever tilts it. The still picture lets the page scroll.
        className={`absolute inset-0 rounded-3xl focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60 ${
          tilts ? `touch-none ${held ? "cursor-grabbing" : "cursor-grab"}` : ""
        }`}
      >
        <div data-part="still" className={`absolute ${fading}`} style={STILL}>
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
