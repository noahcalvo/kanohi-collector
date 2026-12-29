"use client";

import { useCallback, useMemo, useState } from "react";
import type { Gift, OpenResult } from "../../lib/types";
import { crabPacks as packsOfCrab } from "../lib/crabPacks";
import { formatApiErrorMessage } from "../lib/errors";
import { fetchJson } from "../lib/fetchJson";
import { afterFailedOpen, type PackRequest } from "../lib/packRequest";
import { canClose } from "../lib/packReveal";
import { maskImageUrl, preloadImages } from "../lib/preloadImages";
import { saveChange } from "../lib/savedChanges";
import { usePackReveal } from "./usePackReveal";

/** Where the pack in the dialog came from. */
export type PackSource = "daily" | "crab";

export function usePackOpening(args: {
  packReady: boolean;
  /** The packs the crab has, as last fetched. */
  gifts: Gift[];
  refreshStatus: () => void;
  refreshMe: () => void;
}) {
  const { packReady, gifts, refreshStatus, refreshMe } = args;

  const [opening, setOpening] = useState(false);
  const { reveal, begin, ready, fail, close, dialog, isOpen } = usePackReveal();
  const { stage } = reveal;
  const [source, setSource] = useState<PackSource>("daily");

  const [packError, setPackError] = useState<string | null>(null);
  // These two outlive the dialog, so opening again after a lost answer shows that same
  // pack. They're apart, so one kind of pack can't hide the other.
  const [unfinished, setUnfinished] = useState<PackRequest | null>(null);
  const [lostGift, setLostGift] = useState<Gift | null>(null);
  const [shownGifts, setShownGifts] = useState<string[]>([]);
  const crabPacks = useMemo(
    () => packsOfCrab(gifts, shownGifts, lostGift),
    [gifts, lostGift, shownGifts],
  );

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

  const open = useCallback(
    async (
      from: PackSource,
      request: { url: string; body: unknown; onOpened: () => void; onFailed: (err: unknown) => void },
    ) => {
      begin();
      setSource(from);
      setOpening(true);
      setPackError(null);

      try {
        const data = await saveChange(() =>
          fetchJson<OpenResult>(request.url, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(request.body),
          }),
        );
        // Whoever this pack brought is part of the choice of who wears its masks. The dialog
        // covers the page, so the page can show them now without anyone seeing it.
        refreshMe();
        await preloadImages(data.masks.map((m) => maskImageUrl(m.mask_id, m.color)));
        request.onOpened();
        ready(data);
        refreshStatus();
      } catch (err) {
        request.onFailed(err);
        setPackError(formatApiErrorMessage(err));
        fail();
      } finally {
        setOpening(false);
      }
    },
    [begin, fail, ready, refreshMe, refreshStatus],
  );

  const openPack = useCallback(async () => {
    // An unfinished open may already have spent the last pack.
    if ((!packReady && !unfinished) || opening) return;
    const requestId = unfinished?.id ?? crypto.randomUUID();
    await open("daily", {
      url: "/api/packs/open",
      body: { pack_id: "free_daily_v1", client_request_id: requestId },
      onOpened: () => setUnfinished(null),
      onFailed: (err) => setUnfinished(afterFailedOpen(unfinished, requestId, err)),
    });
  }, [open, opening, packReady, unfinished]);

  const openCrabPack = useCallback(async () => {
    const gift = crabPacks[0];
    if (!gift || opening) return;
    await open("crab", {
      url: "/api/packs/gift",
      body: { key: gift.key },
      onOpened: () => {
        setLostGift(null);
        setShownGifts((keys) => [...keys, gift.key]);
      },
      onFailed: (err) => {
        const kept = lostGift && { id: gift.key, lost: true };
        setLostGift(afterFailedOpen(kept, gift.key, err)?.lost ? gift : null);
      },
    });
  }, [crabPacks, lostGift, open, opening]);

  return {
    opening,

    packOverlayOpen: isOpen,
    packOverlayStage: stage,
    /** For the dialog that shows the reveal. */
    packDialog: dialog,
    source,

    packError,
    clearPackError,
    /** An opened pack may be waiting to be seen, even with none left in storage. */
    packLost: Boolean(unfinished?.lost),

    openPack,
    crabPacks,
    openCrabPack,
    closePackOverlay,
  };
}
