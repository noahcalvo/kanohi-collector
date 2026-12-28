"use client";

import { useCallback, useState } from "react";
import type { OpenResult } from "../../lib/types";
import { formatApiErrorMessage } from "../lib/errors";
import { fetchJson } from "../lib/fetchJson";
import { afterFailedOpen, type PackRequest } from "../lib/packRequest";
import { canClose } from "../lib/packReveal";
import { maskImageUrl, preloadImages } from "../lib/preloadImages";
import { saveChange } from "../lib/savedChanges";
import { usePackReveal } from "./usePackReveal";

export function usePackOpening(args: {
  packReady: boolean;
  refreshStatus: () => void;
  refreshMe: () => void;
}) {
  const { packReady, refreshStatus, refreshMe } = args;

  const [opening, setOpening] = useState(false);
  const { reveal, begin, ready, fail, close, dialog, isOpen } = usePackReveal();
  const { stage } = reveal;

  const [packError, setPackError] = useState<string | null>(null);
  // Outlives the dialog, so opening again after a lost answer shows that same pack.
  const [unfinished, setUnfinished] = useState<PackRequest | null>(null);

  const closePackOverlay = useCallback(() => {
    if (!canClose(stage)) return;
    close();
    refreshMe();
    // The pack may have been opened without its answer reaching us.
    if (stage === "error") refreshStatus();
  }, [close, stage, refreshMe, refreshStatus]);

  const clearPackError = useCallback(() => {
    setPackError(null);
  }, []);

  const openPack = useCallback(async () => {
    // An unfinished open may already have spent the last pack.
    if ((!packReady && !unfinished) || opening) return;
    const requestId = unfinished?.id ?? crypto.randomUUID();

    begin();
    setOpening(true);
    setPackError(null);

    try {
      const data = await saveChange(() =>
        fetchJson<OpenResult>("/api/packs/open", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            pack_id: "free_daily_v1",
            client_request_id: requestId,
          }),
        }),
      );
      // Whoever this pack brought is part of the choice of who wears its masks. The dialog
      // covers the page, so the page can show them now without anyone seeing it.
      refreshMe();
      await preloadImages(data.masks.map((m) => maskImageUrl(m.mask_id, m.color)));
      setUnfinished(null);
      ready(data);
      refreshStatus();
    } catch (err) {
      setUnfinished(afterFailedOpen(unfinished, requestId, err));
      setPackError(formatApiErrorMessage(err));
      fail();
    } finally {
      setOpening(false);
    }
  }, [begin, fail, opening, packReady, ready, refreshMe, refreshStatus, unfinished]);

  return {
    opening,

    packOverlayOpen: isOpen,
    packOverlayStage: stage,
    /** For the dialog that shows the reveal. */
    packDialog: dialog,

    packError,
    clearPackError,
    /** An opened pack may be waiting to be seen, even with none left in storage. */
    packLost: Boolean(unfinished?.lost),

    openPack,
    closePackOverlay,
  };
}
