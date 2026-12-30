"use client";

import { useCallback, useRef, useState } from "react";
import type { Outcome } from "./useFriends";

/** One button's own change: whether it's being saved, and what went wrong the last time. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // A second press can come before the page knows of the first.
  const running = useRef(false);

  /** True once it's saved. */
  const run = useCallback(async (action: () => Promise<Outcome>): Promise<boolean> => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    setError(null);
    const outcome = await action();
    running.current = false;
    setBusy(false);
    setError(outcome.error);
    return outcome.saved;
  }, []);

  return { run, busy, error };
}
