"use client";

import { useCallback, useState } from "react";
import { LOOK_GONE_LINE } from "../../lib/clientConstants";
import { isLook } from "../../lib/packs/look";
import type { LookAction, LookChoice, PackAnswer } from "../../lib/types";
import { formatApiErrorMessage } from "../lib/errors";
import { fetchJson } from "../lib/fetchJson";
import {
  afterFailedOpen,
  forgetChoice,
  isLookGone,
  type PackRequest,
} from "../lib/packRequest";
import { canClose } from "../lib/packReveal";
import { maskImageUrl, preloadImages } from "../lib/preloadImages";
import { saveChange } from "../lib/savedChanges";
import { usePackReveal } from "./usePackReveal";

/** How long a pack that's swapped away takes to leave, before the new one may come. */
const SWAP_LEAVE_MS = 450;

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function usePackOpening(args: {
  packReady: boolean;
  refreshStatus: () => void;
  refreshMe: () => void;
}) {
  const { packReady, refreshStatus, refreshMe } = args;

  const [opening, setOpening] = useState(false);
  const { reveal, begin, showLook, ready, fail, close, dialog, isOpen } = usePackReveal();
  const { stage } = reveal;
  const { look, calm } = dialog;

  const [packError, setPackError] = useState<string | null>(null);
  // Outlives the dialog, so opening again after a lost answer shows that same pack.
  const [unfinished, setUnfinished] = useState<PackRequest | null>(null);
  // The pack they chose about was opened somewhere else, so there is nothing to try again.
  const [gone, setGone] = useState(false);

  const closePackOverlay = useCallback(() => {
    if (!canClose(stage)) return;
    close();
    // They may want to choose again next time.
    setUnfinished(forgetChoice);
    refreshMe();
    // The pack may have been opened without its answer reaching us.
    if (stage === "error") refreshStatus();
  }, [close, stage, refreshMe, refreshStatus]);

  const clearPackError = useCallback(() => {
    setPackError(null);
  }, []);

  const send = useCallback(async (choice?: LookChoice) => {
    const requestId = unfinished?.id ?? crypto.randomUUID();

    begin(choice?.action);
    setOpening(true);
    setPackError(null);
    setGone(false);

    try {
      const [data] = await Promise.all([
        saveChange(() =>
          fetchJson<PackAnswer>("/api/packs/open", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              pack_id: "free_daily_v1",
              client_request_id: requestId,
              can_look: true,
              choice,
            }),
          }),
        ),
        choice?.action === "swap" && !calm ? wait(SWAP_LEAVE_MS) : undefined,
      ]);
      if (isLook(data)) {
        // Nothing was opened yet. The choice goes with the same id.
        setUnfinished({ id: requestId, lost: false });
        showLook(data.look);
        return;
      }
      // Whoever this pack brought is part of the choice of who wears its masks. The dialog
      // covers the page, so the page can show them now without anyone seeing it.
      refreshMe();
      await preloadImages(data.masks.map((m) => maskImageUrl(m.mask_id, m.color)));
      setUnfinished(null);
      ready(data);
      refreshStatus();
    } catch (err) {
      setUnfinished(afterFailedOpen(unfinished, requestId, err, choice));
      setGone(isLookGone(err));
      setPackError(isLookGone(err) ? LOOK_GONE_LINE : formatApiErrorMessage(err));
      fail();
    } finally {
      setOpening(false);
    }
  }, [begin, calm, fail, ready, refreshMe, refreshStatus, showLook, unfinished]);

  /** Opens the next pack. After an error, tries again what failed. */
  const openPack = useCallback(async () => {
    // An unfinished open may already have spent the last pack.
    if ((!packReady && !unfinished) || opening) return;
    await send(unfinished?.choice);
  }, [opening, packReady, send, unfinished]);

  /** Keeps the pack they looked into, or swaps it for another. */
  const choosePack = useCallback(
    (action: LookAction) => {
      if (stage !== "look" || !look || opening) return;
      void send({ action, mask_ids: look.masks.map((mask) => mask.mask_id) });
    },
    [look, opening, send, stage],
  );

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

    /** Whether trying again after an error could still work. */
    canRetry: !gone,

    openPack,
    choosePack,
    closePackOverlay,
  };
}
