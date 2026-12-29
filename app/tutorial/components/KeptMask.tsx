"use client";

import { useEffect, useRef, useState } from "react";
import { HeldMask, type HeldAct } from "@/app/components/HeldMask";
import { FIZZLE_MS } from "@/app/lib/heldPose";
import { isInteractiveTarget } from "@/app/lib/interactiveTarget";
import { sound } from "@/app/lib/sound/sound";
import { masks } from "@/lib/staticData";
import type { StarterMaskId } from "@/lib/tutorial/starterMasks";

/** It fades in, light crosses it, and it's looked at for a while. */
const HELD_MS = 3600;
/** A finger that moved further than this was tilting the mask, not pressing. */
const PRESS_PX = 10;
/** The most a slow connection holds it up: its still picture is there already. */
const READY_MS = 2500;

/**
 * The first Kanohi, alone on the pale page once it's the player's: light crosses it, then it
 * fizzles away. A press goes on to the next of these.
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
  // A press while it fizzles: what's left of it fades.
  const [cutShort, setCutShort] = useState(false);
  const pressRef = useRef<{ x: number; y: number } | null>(null);
  const onGoneRef = useRef(onGone);
  onGoneRef.current = onGone;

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

  useEffect(() => {
    if (act === "waiting") return;
    if (act === "held") sound.play("newRare");
    const timer = setTimeout(
      () => (act === "held" ? setAct("fizzling") : onGoneRef.current()),
      act === "held" ? HELD_MS : FIZZLE_MS,
    );
    return () => clearTimeout(timer);
  }, [act]);

  const goOn = () => {
    if (act === "held") setAct("fizzling");
    if (act === "fizzling") {
      setCutShort(true);
      onGoneRef.current();
    }
  };
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.repeat || isInteractiveTarget(event.target)) return;
      if ([" ", "Enter", "Escape"].includes(event.key)) goOn();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <div
      className={`fixed inset-0 z-raised flex items-center justify-center transition-opacity duration-500 ease-out ${
        act === "waiting" || cutShort ? "opacity-0" : "opacity-100"
      }`}
      onPointerDown={(e) => {
        pressRef.current = { x: e.clientX, y: e.clientY };
      }}
      onClick={(e) => {
        const from = pressRef.current;
        if (from && Math.hypot(e.clientX - from.x, e.clientY - from.y) > PRESS_PX) return;
        goOn();
      }}
    >
      <HeldMask
        mask={{ ...mask, rarity: mask.base_rarity }}
        color={mask.original_color}
        act={act}
        onReady={() => setReady(true)}
      />
    </div>
  );
}
