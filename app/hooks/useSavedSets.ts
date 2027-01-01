"use client";

import { useCallback, useRef, useState } from "react";
import { formatApiErrorMessage } from "../lib/errors";
import { fetchJson } from "../lib/fetchJson";
import { askingAboutPacks } from "../lib/packLoss";
import { saveChange } from "../lib/savedChanges";
import { sound } from "../lib/sound/sound";

/** Saves what everyone wears in one of the shrine's places, and puts a saved set on everyone. */
export function useSavedSets({ refreshMe }: { refreshMe: () => Promise<void> | void }) {
  // The place that's being saved or put on.
  const [saving, setSaving] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const clearError = useCallback(() => setError(null), []);
  // A second press can come before the page knows of the first.
  const busy = useRef(false);

  /** True once the server confirms it, false if it didn't or may not have. */
  const run = useCallback(
    async (place: number, change: () => Promise<boolean>): Promise<boolean> => {
      if (busy.current) return false;
      busy.current = true;
      setSaving(place);
      setError(null);
      let saved = false;
      try {
        saved = await change();
      } catch (err) {
        setError(formatApiErrorMessage(err));
      }
      try {
        // After an error too: it may have been saved all the same, or this page is behind.
        // The buttons wait for it, as they'd offer what was just done again.
        await refreshMe();
      } finally {
        busy.current = false;
        setSaving(null);
      }
      return saved;
    },
    [refreshMe],
  );

  const save = useCallback(
    (place: number) =>
      run(place, async () => {
        await saveChange(() => fetchJson(`/api/company/sets/${place}`, { method: "POST" }));
        return true;
      }),
    [run],
  );

  const wear = useCallback(
    (place: number) =>
      run(place, async () => {
        const worn = await askingAboutPacks(async (confirmed) => {
          await saveChange(() =>
            fetchJson(`/api/company/sets/${place}/wear`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(confirmed ? { confirm_pack_trim: true } : {}),
            }),
          );
        });
        if (worn) sound.play("snap");
        return worn;
      }),
    [run],
  );

  return { save, wear, saving, error, clearError };
}
