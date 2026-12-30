"use client";

import { useCallback, useMemo, useState } from "react";
import { LOOK_GONE_LINE } from "../../lib/clientConstants";
import { isLook } from "../../lib/packs/look";
import type { Gift, LookAction, LookChoice, PackAnswer } from "../../lib/types";
import { afterLostGift, crabPacks as packsOfCrab } from "../lib/crabPacks";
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

/** Where the pack in the dialog came from. */
export type PackSource = "daily" | "crab" | "time";

/** A scene can let the player tear its gift before asking for the masks. */
export type GiftOpening = Gift & { torn?: boolean };

export function usePackOpening(args: {
  packReady: boolean;
  /** The packs the crab has, as last fetched. */
  gifts: Gift[];
  /** How often time can be called forward now. */
  timeLeft: number;
  refreshStatus: () => void;
  refreshMe: () => void;
}) {
  const { packReady, gifts, timeLeft, refreshStatus, refreshMe } = args;

  const [opening, setOpening] = useState(false);
  const { reveal, begin, showLook, ready, fail, close, dialog, isOpen } = usePackReveal();
  const { stage } = reveal;
  const { look, calm, onTorn } = dialog;
  const [source, setSource] = useState<PackSource>("daily");
  // The crab's pack in the dialog.
  const [gift, setGift] = useState<GiftOpening | null>(null);

  const [packError, setPackError] = useState<string | null>(null);
  // These three outlive the dialog, so opening again after a lost answer shows that same
  // pack. They're apart, so one kind of pack can't hide another.
  const [unfinished, setUnfinished] = useState<PackRequest | null>(null);
  const [unfinishedCall, setUnfinishedCall] = useState<PackRequest | null>(null);
  const [lostGifts, setLostGifts] = useState<Gift[]>([]);
  const [shownGifts, setShownGifts] = useState<string[]>([]);
  // The pack they chose about was opened somewhere else, so there is nothing to try again.
  const [gone, setGone] = useState(false);
  const crabPacks = useMemo(
    () => packsOfCrab(gifts, shownGifts, lostGifts),
    [gifts, lostGifts, shownGifts],
  );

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

  const open = useCallback(
    async (
      from: PackSource,
      request: {
        url: string;
        body: unknown;
        torn?: boolean;
        /** What they chose about the pack they looked into. */
        choice?: LookAction;
        onLook?: () => void;
        onOpened: () => void;
        onFailed: (err: unknown) => void;
      },
    ) => {
      begin(request.choice);
      setSource(from);
      setOpening(true);
      setPackError(null);
      setGone(false);

      try {
        const [data] = await Promise.all([
          saveChange(() =>
            fetchJson<PackAnswer>(request.url, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(request.body),
            }),
          ),
          request.choice === "swap" && !calm ? wait(SWAP_LEAVE_MS) : undefined,
        ]);
        if (isLook(data)) {
          request.onLook?.();
          showLook(data.look);
          return;
        }
        // Whoever this pack brought is part of the choice of who wears its masks. The dialog
        // covers the page, so the page can show them now without anyone seeing it.
        refreshMe();
        await preloadImages(data.masks.map((m) => maskImageUrl(m.mask_id, m.color)));
        request.onOpened();
        ready(data);
        // Both updates land together, so an already torn gift goes straight to its first mask.
        if (request.torn) onTorn();
        refreshStatus();
      } catch (err) {
        request.onFailed(err);
        setGone(isLookGone(err));
        setPackError(isLookGone(err) ? LOOK_GONE_LINE : formatApiErrorMessage(err));
        fail();
      } finally {
        setOpening(false);
      }
    },
    [begin, calm, fail, onTorn, ready, refreshMe, refreshStatus, showLook],
  );

  const openDaily = useCallback(
    async (choice?: LookChoice) => {
      const requestId = unfinished?.id ?? crypto.randomUUID();
      await open("daily", {
        url: "/api/packs/open",
        body: {
          pack_id: "free_daily_v1",
          client_request_id: requestId,
          can_look: true,
          choice,
        },
        choice: choice?.action,
        // Nothing was opened yet. The choice goes with the same id.
        onLook: () => setUnfinished({ id: requestId, lost: false }),
        onOpened: () => setUnfinished(null),
        onFailed: (err) => setUnfinished(afterFailedOpen(unfinished, requestId, err, choice)),
      });
    },
    [open, unfinished],
  );

  /** Opens the next pack. After an error, tries again what failed. */
  const openPack = useCallback(async () => {
    // An unfinished open may already have spent the last pack.
    if ((!packReady && !unfinished) || opening) return;
    await openDaily(unfinished?.choice);
  }, [openDaily, opening, packReady, unfinished]);

  /** Keeps the pack they looked into, or swaps it for another. */
  const choosePack = useCallback(
    (action: LookAction) => {
      if (stage !== "look" || !look || opening) return;
      void openDaily({ action, mask_ids: look.masks.map((mask) => mask.mask_id) });
    },
    [look, openDaily, opening, stage],
  );

  /** Opens the crab's next pack, or the exact gift a scene or retry asked for. */
  const openCrabPack = useCallback(async (requested?: GiftOpening) => {
    const next = requested ?? crabPacks[0];
    if (!next || opening) return;
    setGift(next);
    await open("crab", {
      url: "/api/packs/gift",
      body: { key: next.key },
      torn: requested?.torn,
      onOpened: () => {
        setLostGifts((lost) => lost.filter((pack) => pack.key !== next.key));
        setShownGifts((keys) => [...keys, next.key]);
      },
      onFailed: (err) => setLostGifts((lost) => afterLostGift(lost, next, err)),
    });
  }, [crabPacks, open, opening]);

  /** Calls time forward. After an error, tries the same call again. */
  const openTimePack = useCallback(async () => {
    // An unfinished call may already have spent the last use.
    if ((timeLeft < 1 && !unfinishedCall) || opening) return;
    const requestId = unfinishedCall?.id ?? crypto.randomUUID();
    await open("time", {
      url: "/api/packs/time",
      body: { client_request_id: requestId },
      onOpened: () => setUnfinishedCall(null),
      onFailed: (err) => setUnfinishedCall(afterFailedOpen(unfinishedCall, requestId, err)),
    });
  }, [open, opening, timeLeft, unfinishedCall]);

  return {
    opening,

    packOverlayOpen: isOpen,
    packOverlayStage: stage,
    /** For the dialog that shows the reveal. */
    packDialog: dialog,
    source,
    /** The crab's pack in the dialog, if it's one of those. */
    gift: source === "crab" ? gift : null,

    packError,
    clearPackError,
    /** An opened pack may be waiting to be seen, even with none left in storage. */
    packLost: Boolean(unfinished?.lost),

    /** Whether trying again after an error could still work. */
    canRetry: !gone,

    openPack,
    choosePack,
    crabPacks,
    openCrabPack,
    openTimePack,
    /** A pack that was called forward may be waiting to be seen, even with no use left. */
    timePackLost: Boolean(unfinishedCall?.lost),
    closePackOverlay,
  };
}
