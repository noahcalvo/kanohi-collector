"use client";

import { useMemo, useRef, useState } from "react";
import { sound } from "../lib/sound/sound";
import { createTypingVoice, type TypingVoice } from "../lib/sound/typingSounds";
import { typingTimes } from "../lib/typing";
import { useMoments } from "./useMoments";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

/**
 * How many letters of a text show, while it's typed out. All of them when `typing` is false.
 * `fast` speeds up the rest, and the pause before it. With reduced motion they come all at once,
 * after the same pause, and silently.
 */
export function useTyping(
  text: string,
  {
    typing,
    fast,
    startMs = 0,
    voice,
    onDone,
  }: {
    typing: boolean;
    fast: boolean;
    startMs?: number;
    /** What the letters sound like. */
    voice: TypingVoice;
    onDone?: () => void;
  },
): number {
  const calm = usePrefersReducedMotion();
  const [typed, setTyped] = useState({ text, count: 0 });
  const moments = useMemo(() => {
    if (!typing) return null;
    return calm ? [startMs] : typingTimes(text, startMs);
  }, [calm, startMs, text, typing]);

  const say = useRef<ReturnType<typeof createTypingVoice>>();

  useMoments(moments, fast, (count) => {
    if (!calm) {
      setTyped({ text, count });
      say.current ??= createTypingVoice(voice);
      const name = say.current(text[count - 1], performance.now());
      if (name) sound.play(name);
    }
    if (count === moments?.length) onDone?.();
  });

  if (!typing) return text.length;
  return typed.text === text ? typed.count : 0;
}
