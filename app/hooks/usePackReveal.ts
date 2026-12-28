"use client";

import { useCallback, useEffect, useReducer, useState } from "react";
import type { OpenResult } from "../../lib/types";
import { CLOSED, nextReveal, stageMs } from "../lib/packReveal";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

/** Runs the reveal of a pack, from asking for it to closing the dialog. */
export function usePackReveal() {
  const calm = usePrefersReducedMotion();
  const [reveal, dispatch] = useReducer(nextReveal, CLOSED);
  const [results, setResults] = useState<OpenResult | null>(null);

  // A timer, not animation frames: these stop in a hidden tab, and the reveal must not.
  useEffect(() => {
    const ms = stageMs(reveal);
    if (ms === null) return;
    const timer = setTimeout(() => dispatch({ type: "timeUp" }), ms);
    return () => clearTimeout(timer);
  }, [reveal]);

  const begin = useCallback(() => {
    setResults(null);
    dispatch({ type: "open" });
  }, []);

  const ready = useCallback((opened: OpenResult) => {
    setResults(opened);
    dispatch({ type: "ready", rarities: opened.masks.map((m) => m.rarity) });
  }, []);

  const fail = useCallback(() => dispatch({ type: "fail" }), []);
  const torn = useCallback(() => dispatch({ type: "torn", calm }), [calm]);
  const skip = useCallback(() => dispatch({ type: "skip" }), []);
  const advance = useCallback(() => dispatch({ type: "continue", calm }), [calm]);
  /** The player's Close: does nothing until the reveal is over or has failed. */
  const close = useCallback(() => dispatch({ type: "close" }), []);
  /** Closes it whatever the stage. */
  const reset = useCallback(() => dispatch({ type: "reset" }), []);

  return {
    reveal,
    results,
    isOpen: reveal.stage !== "idle",
    begin,
    ready,
    fail,
    close,
    reset,
    /** What the dialog needs to show the reveal and move it on. */
    dialog: { reveal, results, calm, onTorn: torn, onSkip: skip, onAdvance: advance },
  };
}
