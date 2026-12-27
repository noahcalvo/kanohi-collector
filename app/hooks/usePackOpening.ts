"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import type { OpenResult } from "../../lib/types";
import type { PackOverlayStage } from "../components/PackOpeningModal";
import { formatApiErrorMessage } from "../lib/errors";
import { fetchJson } from "../lib/fetchJson";
import { MIN_PACK_WAIT_MS } from "../lib/packTiming";
import { maskImageUrl, preloadImages } from "../lib/preloadImages";

export function usePackOpening(args: {
  packReady: boolean;
  refreshStatus: () => void;
  refreshMe: () => void;
}) {
  const { packReady, refreshStatus, refreshMe } = args;
  const router = useRouter();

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
    // Invalidate Next.js router cache so next navigation gets fresh data
    router.refresh();
  }, [packOverlayStage, refreshMe, router]);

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
    if (!packReady || opening) return;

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
      const data = await fetchJson<OpenResult>("/api/packs/open", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pack_id: "free_daily_v1",
          client_request_id: crypto.randomUUID(),
        }),
      });
      await preloadImages(data.masks.map((m) => maskImageUrl(m.mask_id)));
      setResults(data);
      refreshStatus();
      // Don't call router.refresh() here - it can cause the page to remount in stale PWA sessions,
      // which resets the modal state and closes it prematurely. We call it in closePackOverlay instead.
    } catch (err) {
      // A quick failure must not be overwritten by the pending stage timers.
      packOverlayTimeoutsRef.current.forEach(clearTimeout);
      packOverlayTimeoutsRef.current = [];
      setPackError(formatApiErrorMessage(err));
      setPackOverlayStage("error");
    } finally {
      setOpening(false);
    }
    // Don't refresh user data yet - wait until modal closes to avoid background updates
  }, [opening, packReady, refreshStatus]);

  return {
    opening,
    results,

    packOverlayOpen,
    packOverlayStage,

    packError,
    clearPackError,

    openPack,
    closePackOverlay,
    advanceToNextStage,
  };
}
