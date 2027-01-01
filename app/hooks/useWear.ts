"use client";

import { useCallback, useState } from "react";
import type { CharacterId } from "../../lib/types";
import { formatApiErrorMessage } from "../lib/errors";
import { ApiError, fetchJson } from "../lib/fetchJson";
import { askingAboutPacks } from "../lib/packLoss";
import { latestChange, saveChange } from "../lib/savedChanges";

/**
 * Gives someone a mask, or puts your old one back on with null. Resolves to true once
 * the server confirms it, false if it didn't or may not have.
 */
export type WearHandler = (
  character: CharacterId,
  maskId: string | null,
  color?: string,
) => Promise<boolean>;

/** The change being saved. */
export type Wearing = { character: CharacterId; maskId: string | null } | null;

export function useWear({ refreshMe }: { refreshMe: () => Promise<void> | void }) {
  const [wearing, setWearing] = useState<Wearing>(null);
  const [wearError, setWearError] = useState<string | null>(null);
  const clearWearError = useCallback(() => setWearError(null), []);

  const wear = useCallback<WearHandler>(
    async (character, maskId, color) => {
      if (wearing) return false;
      setWearing({ character, maskId });
      setWearError(null);
      const changeBefore = latestChange();
      let saved = false;
      let refused = false;

      try {
        saved = await askingAboutPacks(async (confirmed) => {
          await saveChange(() =>
            fetchJson(`/api/company/${character}/wear`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                mask_id: maskId,
                color,
                ...(confirmed ? { confirm_pack_trim: true } : {}),
              }),
            }),
          );
        });
      } catch (err) {
        refused = err instanceof ApiError;
        setWearError(formatApiErrorMessage(err));
      }

      // After an error too: it may have been saved without the answer reaching us, or
      // refused because this page is behind. The caller doesn't wait for this, so the
      // mask can snap on as soon as it's saved.
      const refresh = async () => {
        try {
          if (refused || latestChange() !== changeBefore) await refreshMe();
        } finally {
          setWearing(null);
        }
      };
      void refresh();
      return saved;
    },
    [refreshMe, wearing],
  );

  return { wear, wearing, wearError, clearWearError };
}
