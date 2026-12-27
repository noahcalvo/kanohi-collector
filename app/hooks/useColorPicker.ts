"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { formatApiErrorMessage } from "../lib/errors";
import { fetchJson } from "../lib/fetchJson";

export function useColorPicker(args: {
  refreshMe: () => Promise<void> | void;
  /** Shows the confirmed colour even if the refetch fails or is aborted. */
  onSaved: (maskId: string, color: string) => void;
}) {
  const { refreshMe, onSaved } = args;
  const router = useRouter();

  // The pick being saved, so screens can show it before the server confirms.
  const [pending, setPending] = useState<{ maskId: string; color: string } | null>(null);
  const changing = pending?.maskId ?? null;
  const [changeError, setChangeError] = useState<string | null>(null);

  const clearChangeError = useCallback(() => {
    setChangeError(null);
  }, []);

  const changeColor = useCallback(
    async (maskId: string, color: string) => {
      if (changing) return;
      setPending({ maskId, color });
      setChangeError(null);

      try {
        const saved = await fetchJson<{ equipped_color: string }>(`/api/mask/${maskId}/color`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ color }),
        });
        onSaved(maskId, saved.equipped_color);
        // Refresh local state and invalidate Next.js router cache
        await refreshMe();
        router.refresh(); // Invalidate server component cache for next navigation
      } catch (err) {
        setChangeError(formatApiErrorMessage(err));
      } finally {
        setPending(null);
      }
    },
    [changing, onSaved, refreshMe, router],
  );

  return { changeColor, changing, pending, changeError, clearChangeError };
}
