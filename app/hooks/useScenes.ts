"use client";

import { useCallback, useMemo, useState } from "react";
import type { Scene } from "../../lib/types";
import { fetchJson } from "../lib/fetchJson";
import { saveChange } from "../lib/savedChanges";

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
  const [queue, lines] = useMemo(
    () => [
      waiting.filter(({ kind }) => kind !== "full-power"),
      waiting.filter(({ kind }) => kind === "full-power"),
    ],
    [waiting],
  );

  const end = useCallback((ended: Scene[]) => {
    const keys = ended.reduce<string[]>((list, scene) => [...list, ...scene.keys], []);
    if (keys.length === 0) return;
    setOver((list) => [...list, ...keys]);
    saveChange(() =>
      fetchJson("/api/story/seen", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keys }),
      }),
    ).catch(() => {});
  }, []);

  return {
    waiting,
    /** The scene to play now, and whether another one follows. */
    current: queue[0] ?? null,
    more: queue.length > 1,
    done: useCallback(() => end(queue.slice(0, 1)), [end, queue]),
    skipAll: useCallback(() => end(queue), [end, queue]),
    /** Someone who has just reached full power. */
    line: lines[0] ?? null,
    dismissLine: useCallback(() => end(lines.slice(0, 1)), [end, lines]),
  };
}
