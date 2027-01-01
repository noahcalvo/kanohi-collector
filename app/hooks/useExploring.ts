"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { RegionKey } from "../../lib/exploration/regions";
import type { MePayload } from "../../lib/types";
import { formatApiErrorMessage } from "../lib/errors";
import { fetchJson } from "../lib/fetchJson";
import { saveChange } from "../lib/savedChanges";

type Exploration = MePayload["exploration"] | undefined;

export type ExploringState = ReturnType<typeof useExploring>;

/** Changes where the player explores. A choice shows at once, and goes back if it can't be saved. */
export function useExploring({
  exploration,
  refreshMe,
}: {
  /** As the server last said. The object counts, as another tab can go back to an earlier region. */
  exploration: Exploration;
  refreshMe: () => Promise<void> | void;
}) {
  const [pending, setPending] = useState<{ region: RegionKey | null } | null>(null);
  // What the server answered, which counts until newer data comes in.
  const [answer, setAnswer] = useState<{ after: Exploration; saved: RegionKey | null } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(exploration);
  useEffect(() => {
    latest.current = exploration;
  });
  // A second press can come before the page knows of the first.
  const busy = useRef(false);

  const saved = answer && answer.after === exploration ? answer.saved : exploration?.region ?? null;
  const clearError = useCallback(() => setError(null), []);

  /** True once it's saved. */
  const save = useCallback(
    async (next: RegionKey | null): Promise<boolean> => {
      if (busy.current) return false;
      busy.current = true;
      setPending({ region: next });
      setError(null);
      let done = false;
      try {
        const { exploring } = await saveChange(() =>
          fetchJson<{ exploring: RegionKey | null }>("/api/me/exploring", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ region: next }),
          }),
        );
        setAnswer({ after: latest.current, saved: exploring });
        done = true;
      } catch (err) {
        setError(formatApiErrorMessage(err));
      } finally {
        busy.current = false;
        setPending(null);
      }
      // After an error too: it may have been saved all the same, or this page is behind.
      void refreshMe();
      return done;
    },
    [refreshMe],
  );

  return {
    /** The region to show, which may still be on its way to the server. */
    shown: pending ? pending.region : saved,
    /** The region that counts. */
    saved,
    save,
    saving: pending !== null,
    error,
    clearError,
  };
}
