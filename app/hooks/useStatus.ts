"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { StatusPayload } from "../../lib/types";
import { formatApiErrorMessage } from "../lib/errors";
import { fetchJson } from "../lib/fetchJson";
import { holdStatus } from "../lib/heldData";
import { isOutdated, latestChange, trackPage } from "../lib/savedChanges";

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
  const askingRef = useRef(false);

  const refreshStatus = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    askingRef.current = true;
    const requestedAfter = latestChange();

    setLoading(true);
    setError(null);
    try {
      const data = await fetchJson<StatusPayload>("/api/packs/status", {
        signal: controller.signal,
      });
      // A newer request may have superseded this one.
      if (controller.signal.aborted) return;
      holdStatus(data, requestedAfter);
      setStatus(data);
      setOutdated(false);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(formatApiErrorMessage(err));
      // Old data with a Retry beats endless placeholders.
      setOutdated(false);
    } finally {
      if (abortRef.current === controller) askingRef.current = false;
      setLoading(false);
    }
  }, []);

  // The page may have opened with what this tab had, and get the server's data later.
  const givenRef = useRef(initialStatus);
  useEffect(() => {
    const arrived = givenRef.current !== initialStatus;
    givenRef.current = initialStatus;
    if (isOutdated(requestedAfter)) {
      // Asked again here, as a change may have been saved since the first render. Whoever
      // saved one on this page is already asking.
      if (!(arrived && askingRef.current)) refreshStatus();
    } else if (arrived) {
      setStatus(initialStatus);
      setOutdated(false);
    }
  }, [initialStatus, requestedAfter, refreshStatus]);
  useEffect(() => {
    if (cameBack) refreshStatus();
  }, [cameBack, refreshStatus]);
  useEffect(() => trackPage(refreshStatus), [refreshStatus]);

  useEffect(() => {
    shownBefore.add(initialStatus);
  }, [initialStatus]);

  const clearError = useCallback(() => setError(null), []);

  return { status, outdated, refreshStatus, loading, error, clearError };
}
