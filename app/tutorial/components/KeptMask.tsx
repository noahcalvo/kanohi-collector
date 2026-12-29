"use client";

import { useEffect, useRef, useState } from "react";
import { HeldMask, type HeldAct } from "@/app/components/HeldMask";
import { useMoments } from "@/app/hooks/useMoments";
import { FIZZLE_MS } from "@/app/lib/heldPose";
import { isInteractiveTarget } from "@/app/lib/interactiveTarget";
import { sound } from "@/app/lib/sound/sound";
import { masks } from "@/lib/staticData";
import type { StarterMaskId } from "@/lib/tutorial/starterMasks";

/** It fades in, light crosses it, and it's looked at for a while. */
const HELD_MS = 3600;
const PARTS = [HELD_MS, HELD_MS + FIZZLE_MS];
/** A finger that moved further than this was tilting the mask, not pressing. */
const PRESS_PX = 10;
/** The most a slow connection holds it up: its still picture is there already. */
const READY_MS = 2500;

/**
 * The first Kanohi, alone on the pale page once it's the player's: light crosses it, then it
 * fizzles away. A press speeds up the rest of it.
 */
export function KeptMask({
  maskId,
  waitMs,
  onGone,
}: {
  maskId: StarterMaskId;
  /** Until the page around it is empty. */
  waitMs: number;
  onGone: () => void;
}) {
  const mask = masks.find((m) => m.mask_id === maskId)!;
  const [act, setAct] = useState<HeldAct>("waiting");
  const [ready, setReady] = useState(false);
  const [waited, setWaited] = useState(false);
  const [fast, setFast] = useState(false);
  const pressRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const timers = [
      setTimeout(() => setWaited(true), waitMs),
      setTimeout(() => setReady(true), READY_MS),
    ];
    return () => timers.forEach(clearTimeout);
  }, [waitMs]);

  useEffect(() => {
    if (ready && waited) setAct((now) => (now === "waiting" ? "held" : now));
  }, [ready, waited]);

  const shown = act !== "waiting";
  useEffect(() => {
    if (shown) sound.play("newRare");
  }, [shown]);
  useMoments(shown ? PARTS : null, fast, (ended) => {
    if (ended < PARTS.length) setAct("fizzling");
    else onGone();
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // An arrow key on the mask itself tilts it.
      if (event.repeat || event.defaultPrevented || isInteractiveTarget(event.target)) return;
      if ([" ", "Enter", "ArrowRight", "Escape"].includes(event.key)) setFast(true);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <div
      className={`fixed inset-0 z-raised flex items-center justify-center transition-opacity duration-500 ease-out ${
        shown ? "opacity-100" : "opacity-0"
      }`}
      onPointerDown={(e) => {
        pressRef.current = { x: e.clientX, y: e.clientY };
      }}
      onClick={(e) => {
        const from = pressRef.current;
        if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > PRESS_PX) return;
        setFast(true);
      }}
    >
      <HeldMask
        mask={{ ...mask, rarity: mask.base_rarity }}
        color={mask.original_color}
        act={act}
        fast={fast}
        onReady={() => setReady(true)}
      />
    </div>
  );
}
