"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { OpenResult } from "../../lib/types";
import type { PackOverlayStage } from "../components/PackOpeningModal";
import { formatApiErrorMessage } from "../lib/errors";
import { fetchJson } from "../lib/fetchJson";
import { afterFailedOpen, type PackRequest } from "../lib/packRequest";
import { MIN_PACK_WAIT_MS } from "../lib/packTiming";
import { maskImageUrl, preloadImages } from "../lib/preloadImages";
import { saveChange } from "../lib/savedChanges";

export function usePackOpening(args: {
  packReady: boolean;
  refreshStatus: () => void;
  refreshMe: () => void;
}) {
  const { packReady, refreshStatus, refreshMe } = args;

  const [opening, setOpening] = useState(false);
  const [results, setResults] = useState<OpenResult | null>(null);

  const [packOverlayOpen, setPackOverlayOpen] = useState(false);
  const [packOverlayStage, setPackOverlayStage] =
    useState<PackOverlayStage>("idle");
  const [minWaitDone, setMinWaitDone] = useState(false);
  const packOverlayTimeoutsRef = useRef<Array<ReturnType<typeof setTimeout>>>(
    []
  );
  const toastTimeoutsRef = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  const [packError, setPackError] = useState<string | null>(null);
  // Outlives the dialog, so opening again after a lost answer shows that same pack.
  const [unfinished, setUnfinished] = useState<PackRequest | null>(null);

  const closePackOverlay = useCallback(() => {
    const canClose =
      packOverlayStage === "done" || packOverlayStage === "error";
    if (!canClose) return;
    packOverlayTimeoutsRef.current.forEach(clearTimeout);
    packOverlayTimeoutsRef.current = [];
    toastTimeoutsRef.current.forEach(clearTimeout);
    toastTimeoutsRef.current = [];
    setPackOverlayOpen(false);
    setPackOverlayStage("idle");
    setMinWaitDone(false);
    // Refresh user data after modal closes to avoid background updates during the reveal
    refreshMe();
    // The pack may have been opened without its answer reaching us.
    if (packOverlayStage === "error") refreshStatus();
  }, [packOverlayStage, refreshMe, refreshStatus]);

  const clearPackError = useCallback(() => {
    setPackError(null);
  }, []);

  const advanceToNextStage = useCallback(() => {
    if (packOverlayStage === "revealing_first") {
      setPackOverlayStage("revealing_second");
    } else if (packOverlayStage === "revealing_second") {
      setPackOverlayStage("revealing_both");
    }
  }, [packOverlayStage]);

  // Reveal once the masks are here and the pack has had its moment.
  useEffect(() => {
    if (!packOverlayOpen || !minWaitDone || !results) return;
    if (packOverlayStage !== "waiting") return;
    setPackOverlayStage("revealing_first");
  }, [minWaitDone, packOverlayOpen, packOverlayStage, results]);

  useEffect(() => {
    if (packOverlayStage === "revealing_both") {
      const timeout = setTimeout(() => {
        setPackOverlayStage("done");
      }, 300);
      packOverlayTimeoutsRef.current.push(timeout);
    }
  }, [packOverlayStage]);

  useEffect(() => {
    return () => {
      packOverlayTimeoutsRef.current.forEach(clearTimeout);
      packOverlayTimeoutsRef.current = [];
      toastTimeoutsRef.current.forEach(clearTimeout);
      toastTimeoutsRef.current = [];
    };
  }, []);

  const openPack = useCallback(async () => {
    // An unfinished open may already have spent the last pack.
    if ((!packReady && !unfinished) || opening) return;
    const requestId = unfinished?.id ?? crypto.randomUUID();

    // Reset overlay + timers.
    packOverlayTimeoutsRef.current.forEach(clearTimeout);
    packOverlayTimeoutsRef.current = [];
    toastTimeoutsRef.current.forEach(clearTimeout);
    toastTimeoutsRef.current = [];

    setPackOverlayOpen(true);
    setPackOverlayStage("waiting");
    setMinWaitDone(false);

    setOpening(true);
    setPackError(null);
    setResults(null);

    packOverlayTimeoutsRef.current.push(
      setTimeout(() => setMinWaitDone(true), MIN_PACK_WAIT_MS)
    );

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
      await preloadImages(data.masks.map((m) => maskImageUrl(m.mask_id)));
      setUnfinished(null);
      setResults(data);
      refreshStatus();
    } catch (err) {
      // A quick failure must not be overwritten by the pending stage timers.
      packOverlayTimeoutsRef.current.forEach(clearTimeout);
      packOverlayTimeoutsRef.current = [];
      setUnfinished(afterFailedOpen(unfinished, requestId, err));
      setPackError(formatApiErrorMessage(err));
      setPackOverlayStage("error");
    } finally {
      setOpening(false);
    }
    // Don't refresh user data yet - wait until modal closes to avoid background updates
  }, [opening, packReady, refreshStatus, unfinished]);

  return {
    opening,
    results,

    packOverlayOpen,
    packOverlayStage,

    packError,
    clearPackError,
    /** An opened pack may be waiting to be seen, even with none left in storage. */
    packLost: Boolean(unfinished?.lost),

    openPack,
    closePackOverlay,
    advanceToNextStage,
  };
}
