"use client";

import { useCallback, useMemo, useState } from "react";
import type { Scene } from "../../lib/types";
import { sceneOrder } from "../lib/sceneOrder";
import { saveSeen } from "../lib/storySeen";

/**
 * The moments still to be shown. Each is gone from here as soon as it's over. If that
 * can't be saved, nothing is said, and it plays again on the next visit.
 */
export function useScenes(scenes: Scene[]) {
  // What was fetched can still have scenes that ended a moment ago.
  const [over, setOver] = useState<string[]>([]);
  const waiting = useMemo(
    () => scenes.filter(({ keys }) => !keys.every((key) => over.includes(key))),
    [over, scenes],
  );
  const { arrivals, card } = useMemo(() => sceneOrder(waiting), [waiting]);

  const end = useCallback((ended: Scene[]) => {
    const keys = ended.reduce<string[]>((list, scene) => [...list, ...scene.keys], []);
    if (keys.length === 0) return;
    setOver((list) => [...list, ...keys]);
    saveSeen(keys);
  }, []);

  return {
    waiting,
    /** The moments that ended on this page, which what was fetched may not know yet. */
    over,
    /** The scene to play now, and whether another one follows. */
    current: arrivals[0] ?? null,
    more: arrivals.length > 1,
    done: useCallback(() => end(arrivals.slice(0, 1)), [arrivals, end]),
    skipAll: useCallback(() => end(arrivals), [arrivals, end]),
    /** What Home has to say once nobody arrives: a friend's full power, or the ferry. */
    card,
    dismissCard: useCallback(() => end(card ? [card] : []), [card, end]),
  };
}
