"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Favorites } from "../../lib/favorites";
import { formatApiErrorMessage } from "../lib/errors";
import { fetchJson } from "../lib/fetchJson";
import { saveChange } from "../lib/savedChanges";

export type FavoritesState = ReturnType<typeof useFavorites>;

/** Changes which masks a player would never sell. A choice shows at once, and goes back if it can't be saved. */
export function useFavorites({
  favorites,
  refreshMe,
}: {
  /** As the server last said. */
  favorites: Favorites;
  refreshMe: () => Promise<void> | void;
}) {
  const [pending, setPending] = useState<Partial<Favorites> | null>(null);
  // What the server answered, which counts until newer data comes in.
  const [answer, setAnswer] = useState<{ after: Favorites; saved: Favorites } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(favorites);
  useEffect(() => {
    latest.current = favorites;
  });
  // A second press can come before the page knows of the first.
  const busy = useRef(false);

  const known = answer?.after === favorites ? answer.saved : favorites;
  const clearError = useCallback(() => setError(null), []);

  /** A rarity that's left out stays as it is, and null clears it. True once it's saved. */
  const save = useCallback(
    async (change: Partial<Favorites>): Promise<boolean> => {
      if (busy.current) return false;
      busy.current = true;
      setPending(change);
      setError(null);
      let saved = false;
      try {
        const { favorites: now } = await saveChange(() =>
          fetchJson<{ favorites: Favorites }>("/api/favorites", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(change),
          }),
        );
        setAnswer({ after: latest.current, saved: now });
        saved = true;
      } catch (err) {
        setError(formatApiErrorMessage(err));
      } finally {
        busy.current = false;
        setPending(null);
      }
      // After an error too: it may have been saved all the same, or this page is behind.
      void refreshMe();
      return saved;
    },
    [refreshMe],
  );

  return { shown: { ...known, ...pending }, save, saving: pending !== null, error, clearError };
}
