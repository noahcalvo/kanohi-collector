"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { applySavedColor } from "../../lib/maskColors";
import type { MePayload } from "../../lib/types";
import { formatApiErrorMessage } from "../lib/errors";
import { fetchJson } from "../lib/fetchJson";
import { isOutdated, trackPage } from "../lib/savedChanges";

export function useMe(options?: {
  initialMe?: MePayload;
  autoFetch?: boolean;
}) {
  const initialMe = options?.initialMe ?? null;
  // Came back by back/forward with data from before a change: don't show it, fetch.
  const [arrivedOutdated] = useState(() => initialMe != null && isOutdated(initialMe));
  const [outdated, setOutdated] = useState(arrivedOutdated);
  const autoFetch = options?.autoFetch ?? (initialMe == null || arrivedOutdated);

  const [me, setMe] = useState<MePayload | null>(initialMe);
  const [loading, setLoading] = useState<boolean>(initialMe == null || arrivedOutdated);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const refreshMe = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const data = await fetchJson<MePayload>("/api/me", {
        signal: controller.signal,
      });
      // A newer request or a saved change may have superseded this one.
      if (controller.signal.aborted) return;
      setMe(data);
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
    refreshMe();
    return () => abortRef.current?.abort();
  }, [autoFetch, refreshMe]);

  useEffect(() => {
    if (!initialMe) return;
    return trackPage(initialMe, refreshMe);
  }, [initialMe, refreshMe]);

  const clearError = useCallback(() => setError(null), []);

  const applyColor = useCallback((maskId: string, color: string) => {
    setMe((prev) => prev && applySavedColor(prev, maskId, color));
  }, []);

  return { me, outdated, refreshMe, applyColor, loading, error, clearError };
}
