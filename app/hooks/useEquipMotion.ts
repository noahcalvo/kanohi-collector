"use client";

import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import {
  equipFrame,
  isOnHead,
  snapAt,
  type EquipPose,
  type EquipRun,
} from "../lib/equipMotion";
import { playedBy, startPace } from "../lib/pace";
import { sound } from "../lib/sound/sound";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

/** What HeroImage needs to play it. */
export interface EquipMotion {
  boxRef: RefObject<HTMLDivElement>;
  /** There's a head to draw, even if it's still out of sight. */
  active: boolean;
}

// The mask art is 32 pixels square, and the band of light lands on whole ones.
const ART = 32;
const BAND_SLANT = 0.5;

function drawBand(canvas: HTMLCanvasElement, crossed: number) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, ART, ART);
  if (crossed <= 0 || crossed >= 1) return;
  const start = -4;
  const end = ART * (1 + BAND_SLANT) + 4;
  for (let y = 0; y < ART; y++) {
    const x = Math.round(start + (end - start) * crossed - y * BAND_SLANT);
    ctx.fillStyle = "rgb(255 255 255 / 0.35)";
    ctx.fillRect(x - 3, y, 7, 1);
    ctx.fillStyle = "rgb(255 255 255 / 0.5)";
    ctx.fillRect(x - 1, y, 3, 1);
  }
}

function draw(box: HTMLElement, pose: EquipPose) {
  const set = (part: string, style: Partial<CSSStyleDeclaration>) =>
    box
      .querySelectorAll<HTMLElement>(`[data-part="${part}"]`)
      .forEach((el) => Object.assign(el.style, style));
  const headAt = `translateY(${pose.headY * 100}%)`;
  set("head", { opacity: String(pose.head), transform: headAt });
  set("eyes", { opacity: String(pose.eyes) });
  set("eye-light", { opacity: String(pose.eyes), transform: headAt });
  set("mask", { opacity: String(pose.mask), transform: `translateY(${pose.maskY * 100}%) scale(${pose.scale})` });
  const band = box.querySelector<HTMLCanvasElement>('canvas[data-part="band"]');
  if (band) drawBand(band, pose.band);
}

/**
 * Plays a mask being put on, on the picture that takes `motion`. The snap comes only
 * once `save` says the server has it. The head is kept until `leave`. `onHead` is for a
 * picture that always has a head, and `putOn` for a bare one whose mask is already saved.
 * `fast` speeds up what's left of it.
 */
export function useEquipMotion({
  onHead = false,
  fast = false,
}: { onHead?: boolean; fast?: boolean } = {}) {
  const calm = usePrefersReducedMotion();
  const boxRef = useRef<HTMLDivElement>(null);
  const [run, setRun] = useState<EquipRun | null>(null);
  // From the press until the snap, or until the save fails.
  const [waiting, setWaiting] = useState(false);
  // From the press until everything is still again, whichever way it went.
  const [equipping, setEquipping] = useState(false);
  // The run whose snap has been felt, so that drawing it again doesn't repeat it.
  const feltRef = useRef<number | null>(null);

  // The time everything here goes by. It only leaves the real one behind once it's sped up.
  const paceRef = useRef(startPace(0, false));
  const clock = useCallback((now = performance.now()) => playedBy(paceRef.current, now), []);
  useEffect(() => {
    if (!fast) return;
    const now = performance.now();
    const before = paceRef.current;
    paceRef.current = startPace(now, true, playedBy(before, now));
    return () => {
      const until = performance.now();
      paceRef.current = startPace(until, false, playedBy(paceRef.current, until));
    };
  }, [fast]);

  const play = useCallback(
    async (save: () => Promise<boolean>) => {
      const startedAt = clock();
      setRun((last) => ({
        startedAt,
        answer: null,
        leaveAt: null,
        wasOn: onHead || (last !== null && isOnHead(last, startedAt)),
        calm,
      }));
      setWaiting(true);
      setEquipping(true);

      const saved = await save();
      const at = clock();
      setRun((now) => {
        if (now?.startedAt !== startedAt) return now;
        return { ...now, answer: { at, saved } };
      });
      if (!saved) setWaiting(false);
      return saved;
    },
    [calm, clock, onHead],
  );

  /** The mask comes to a bare head. */
  const putOn = useCallback(() => {
    const startedAt = clock();
    const answer = { at: startedAt, saved: true };
    setRun({ startedAt, answer, leaveAt: null, wasOn: false, bare: true, calm });
  }, [calm, clock]);

  /** The mask isn't equipped any more. Does nothing before it's on. */
  const leave = useCallback(() => {
    setRun((now) => {
      if (!now?.answer || now.leaveAt !== null) return now;
      return { ...now, leaveAt: Math.max(clock(), snapAt(now) ?? 0) };
    });
  }, [clock]);

  useEffect(() => {
    const box = boxRef.current;
    if (!run || !box) return;
    let request = 0;

    const onFrame = (at: number) => {
      const now = clock(at);
      const { pose, moving, snapped, over } = equipFrame(run, now);
      draw(box, pose);
      if (snapped && feltRef.current !== run.startedAt) {
        feltRef.current = run.startedAt;
        setWaiting(false);
        // Not if the page was away at the time. iPhones don't let a page vibrate at all.
        const late = now - (snapAt(run) ?? 0);
        if (late < 200) {
          sound.play("snap");
          if (!run.calm) navigator.vibrate?.(12);
        }
      }
      if (over) setRun(null);
      else if (moving) request = requestAnimationFrame(onFrame);
      if (run.answer && (over || !moving)) setEquipping(false);
    };

    onFrame(performance.now());
    return () => cancelAnimationFrame(request);
  }, [clock, run]);

  const motion: EquipMotion = { boxRef, active: run !== null };
  return { motion, play, putOn, leave, waiting, equipping };
}
