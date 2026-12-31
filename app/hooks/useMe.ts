"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { EyeColor } from "../../lib/company/eyeColors";
import { applySavedColor } from "../../lib/maskColors";
import type { MePayload } from "../../lib/types";
import { formatApiErrorMessage } from "../lib/errors";
import { fetchJson } from "../lib/fetchJson";
import { knownMe } from "../lib/knownMe";
import { latestMe } from "../lib/latestMe";
import { isOutdated, trackPage } from "../lib/savedChanges";

export function useMe(options: {
  initialMe: MePayload;
  /** The change id that came with `initialMe`, see savedChanges.ts. */
  requestedAfter: string | undefined;
}) {
  const { initialMe, requestedAfter } = options;

  const [me, setMe] = useState<MePayload>(() => knownMe(initialMe));
  // `me` may be from before a saved change. Show placeholders until it is fetched again.
  const [outdated, setOutdated] = useState(() => isOutdated(requestedAfter));
  const [loading, setLoading] = useState(outdated);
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
      setMe((before) => latestMe(before, data));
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
    if (isOutdated(requestedAfter)) refreshMe();
    return trackPage(refreshMe);
  }, [requestedAfter, refreshMe]);

  // Send no player data between tabs. Each tab asks the server for its own player.
  const eyes = useRef<BroadcastChannel | null>(null);
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel("kanohi-eye-color");
    eyes.current = channel;
    channel.onmessage = refreshMe;
    return () => {
      eyes.current = null;
      channel.close();
    };
  }, [refreshMe]);

  function applyEyeColor(color: EyeColor) {
    setMe((prev) => ({ ...prev, eye_color: color }));
    eyes.current?.postMessage("saved");
  }

  const clearError = useCallback(() => setError(null), []);

  const applyColor = useCallback((maskId: string, color: string) => {
    setMe((prev) => applySavedColor(prev, maskId, color));
  }, []);

  return { me, outdated, refreshMe, applyColor, applyEyeColor, loading, error, clearError };
}
