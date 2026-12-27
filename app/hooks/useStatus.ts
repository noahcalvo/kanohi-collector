"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { StatusPayload } from "../../lib/types";
import { formatApiErrorMessage } from "../lib/errors";
import { fetchJson } from "../lib/fetchJson";
import { isOutdated, trackPage } from "../lib/savedChanges";

export function useStatus(options?: {
  initialStatus?: StatusPayload;
  autoFetch?: boolean;
}) {
  const initialStatus = options?.initialStatus ?? null;
  // Came back by back/forward with data from before a change: don't show it, fetch.
  const [arrivedOutdated] = useState(() => initialStatus != null && isOutdated(initialStatus));
  const [outdated, setOutdated] = useState(arrivedOutdated);
  const autoFetch = options?.autoFetch ?? (initialStatus == null || arrivedOutdated);

  const [status, setStatus] = useState<StatusPayload | null>(initialStatus);
  const [loading, setLoading] = useState<boolean>(initialStatus == null || arrivedOutdated);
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
    if (!autoFetch) return;
    refreshStatus();
    return () => abortRef.current?.abort();
  }, [autoFetch, refreshStatus]);

  useEffect(() => {
    if (!initialStatus) return;
    return trackPage(initialStatus, refreshStatus);
  }, [initialStatus, refreshStatus]);

  const clearError = useCallback(() => setError(null), []);

  return { status, outdated, refreshStatus, loading, error, clearError };
}
