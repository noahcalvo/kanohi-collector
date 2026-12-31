"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FriendsPayload } from "../../lib/types";
import { formatApiErrorMessage } from "../lib/errors";
import { fetchJson } from "../lib/fetchJson";
import { holdFriends } from "../lib/heldData";
import { knownFriends } from "../lib/knownFriends";
import { isOutdated, latestChange, trackPage } from "../lib/savedChanges";
import { useChange } from "./useChange";

export function useFriends(options: {
  initialFriends: FriendsPayload;
  /** The change id that came with `initialFriends`, see savedChanges.ts. */
  requestedAfter: string | undefined;
}) {
  const { initialFriends, requestedAfter } = options;

  const [friends, setFriends] = useState(initialFriends);
  // `friends` may be from before a saved change. Show placeholders until it is fetched again.
  const [outdated, setOutdated] = useState(() => isOutdated(requestedAfter));
  const [loading, setLoading] = useState(outdated);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const askingRef = useRef(false);

  const refreshFriends = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    askingRef.current = true;
    const requestedAfter = latestChange();

    setLoading(true);
    setError(null);
    try {
      const data = await fetchJson<FriendsPayload>("/api/friends", {
        signal: controller.signal,
      });
      // A newer request may have superseded this one.
      if (controller.signal.aborted) return;
      holdFriends(data, requestedAfter);
      setFriends(knownFriends(data));
      setOutdated(false);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(formatApiErrorMessage(err));
      // Old data with a Retry beats endless placeholders.
      setOutdated(false);
    } finally {
      // The newer request says when it's done.
      if (!controller.signal.aborted) {
        askingRef.current = false;
        setLoading(false);
      }
    }
  }, []);

  // The page may have opened with what this tab had, and get the server's data later.
  const givenRef = useRef(initialFriends);
  useEffect(() => {
    const arrived = givenRef.current !== initialFriends;
    givenRef.current = initialFriends;
    if (isOutdated(requestedAfter)) {
      // Asked again here, as a change may have been saved since the first render. Whoever
      // saved one on this page is already asking.
      if (!(arrived && askingRef.current)) refreshFriends();
    } else if (arrived) {
      setFriends(initialFriends);
      setOutdated(false);
    }
  }, [initialFriends, requestedAfter, refreshFriends]);
  useEffect(() => trackPage(refreshFriends), [refreshFriends]);

  // A friend may have changed their appearance while this page was in the background.
  useEffect(() => {
    function onReturn() {
      if (!document.hidden) void refreshFriends();
    }
    document.addEventListener("visibilitychange", onReturn);
    return () => document.removeEventListener("visibilitychange", onReturn);
  }, [refreshFriends]);

  const change = useChange(refreshFriends);

  return { friends, outdated, refreshFriends, change, loading, error };
}
