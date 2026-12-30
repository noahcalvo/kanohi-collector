"use client";

import { useCallback } from "react";
import { friendErrorMessage } from "../lib/errors";
import { fetchJson } from "../lib/fetchJson";
import { saveChange } from "../lib/savedChanges";

/** How a change went. `error` is null if it was refused for a reason the page now shows. */
export type Outcome = { saved: boolean; error: string | null };

export type Change = (url: string, init: RequestInit, onSaved?: () => void) => Promise<Outcome>;

/** Saves a change about friends and shows how things are then, also after an error. */
export function useChange(refresh: () => Promise<void>): Change {
  return useCallback(
    async (url, init, onSaved) => {
      let outcome: Outcome = { saved: true, error: null };
      try {
        await saveChange(() => fetchJson(url, init));
        onSaved?.();
      } catch (err) {
        outcome = { saved: false, error: friendErrorMessage(err) };
      }
      await refresh();
      return outcome;
    },
    [refresh],
  );
}
