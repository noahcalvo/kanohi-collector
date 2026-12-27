"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { StatusPayload } from "../../lib/types";
import { formatApiErrorMessage } from "../lib/errors";
import { fetchJson } from "../lib/fetchJson";
import { isOutdated, trackPage } from "../lib/savedChanges";

// Back and forward hand a page the very object it had before.
const shownBefore = new WeakSet<StatusPayload>();

export function useStatus(options: {
  initialStatus: StatusPayload;
  /** The change id that came with `initialStatus`, see savedChanges.ts. */
  requestedAfter: string | undefined;
}) {
  const { initialStatus, requestedAfter } = options;

  const [status, setStatus] = useState<StatusPayload | null>(initialStatus);
  // `status` may be from before a saved change. Show placeholders until it is fetched again.
  const [outdated, setOutdated] = useState(() => isOutdated(requestedAfter));
  // The countdown in it has gone on since, so fetch it again without placeholders.
  const [cameBack] = useState(() => shownBefore.has(initialStatus));
  const [loading, setLoading] = useState(outdated);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const refreshStatus = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const data = await fetchJson<StatusPayload>("/api/packs/status", {
        signal: controller.signal,
      });
      // A newer request may have superseded this one.
      if (controller.signal.aborted) return;
      setStatus(data);
      setOutdated(false);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(formatApiErrorMessage(err));
      // Old data with a Retry beats endless placeholders.
      setOutdated(false);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Asked again here, as a change may have been saved since the first render.
    if (cameBack || isOutdated(requestedAfter)) refreshStatus();
    return trackPage(refreshStatus);
  }, [cameBack, requestedAfter, refreshStatus]);

  useEffect(() => {
    shownBefore.add(initialStatus);
  }, [initialStatus]);

  const clearError = useCallback(() => setError(null), []);

  return { status, outdated, refreshStatus, loading, error, clearError };
}
