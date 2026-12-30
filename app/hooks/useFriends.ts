"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FriendsPayload } from "../../lib/types";
import { formatApiErrorMessage, friendErrorMessage } from "../lib/errors";
import { fetchJson } from "../lib/fetchJson";
import { knownFriends } from "../lib/knownFriends";
import { isOutdated, saveChange, trackPage } from "../lib/savedChanges";

/** How a change went. `error` is null if it was refused for a reason the page now shows. */
export type Outcome = { saved: boolean; error: string | null };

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

  const refreshFriends = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLoading(true);
    setError(null);
    try {
      const data = await fetchJson<FriendsPayload>("/api/friends", {
        signal: controller.signal,
      });
      // A newer request may have superseded this one.
      if (controller.signal.aborted) return;
      setFriends(knownFriends(data));
      setOutdated(false);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(formatApiErrorMessage(err));
      // Old data with a Retry beats endless placeholders.
      setOutdated(false);
    } finally {
      // The newer request says when it's done.
      if (!controller.signal.aborted) setLoading(false);
    }
  }, []);

  useEffect(() => {
    // Asked again here, as a change may have been saved since the first render.
    if (isOutdated(requestedAfter)) refreshFriends();
    return trackPage(refreshFriends);
  }, [requestedAfter, refreshFriends]);

  /** Saves a change and shows how things are then, also after an error. */
  const change = useCallback(
    async (url: string, init: RequestInit, onSaved?: () => void): Promise<Outcome> => {
      let outcome: Outcome = { saved: true, error: null };
      try {
        await saveChange(() => fetchJson(url, init));
        onSaved?.();
      } catch (err) {
        outcome = { saved: false, error: friendErrorMessage(err) };
      }
      await refreshFriends();
      return outcome;
    },
    [refreshFriends],
  );

  return { friends, outdated, refreshFriends, change, loading, error };
}
