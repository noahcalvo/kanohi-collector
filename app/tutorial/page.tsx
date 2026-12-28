"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/app/components/Button";
import { InlineNotice } from "@/app/components/InlineNotice";
import { PackOpeningModal } from "@/app/components/PackOpeningModal";
import type { PackOverlayStage } from "@/app/components/PackOpeningModal";
import { useReturnFocus } from "@/app/hooks/useReturnFocus";
import { formatApiErrorMessage } from "@/app/lib/errors";
import { fetchJson } from "@/app/lib/fetchJson";
import { MIN_PACK_WAIT_MS } from "@/app/lib/packTiming";
import { maskImageUrl, preloadImages } from "@/app/lib/preloadImages";
import { saveChange } from "@/app/lib/savedChanges";
import { ClaimGreatMaskSection } from "@/app/tutorial/components/ClaimGreatMaskSection";
import { CreateAccountSection } from "@/app/tutorial/components/CreateAccountSection";
import { OpenStarterPackSection } from "@/app/tutorial/components/OpenStarterPackSection";
import { TutorialSlideshow } from "@/app/tutorial/components/TutorialSlideshow";
import { TUTORIAL_STEP_LABELS } from "@/lib/labels";
import type { TutorialStep } from "@/lib/tutorial/constants";
import { TUTORIAL_COPY } from "@/lib/tutorial/copy";
import { STARTER_MASK_IDS } from "@/lib/tutorial/starterMasks";
import { shouldCompleteTutorial } from "@/lib/tutorial/stepEngine";
import type { OpenResult } from "@/lib/types";

type ProgressResponse = {
  is_guest: boolean;
  tutorial_key: string;

  current_step: TutorialStep;
  effective_step: TutorialStep;
  review_mode: boolean;

  completed_at: string | null;
  rare_mask_granted_at: string | null;
  rare_mask_mask_id: string | null;
  starter_pack_opened_at: string | null;
  starter_pack_client_request_id: string | null;
  account_prompt_shown_at: string | null;

  starter_mask_ids: string[];
};

const SURFACE_CLASSES = "bg-gradient-to-br from-slate-50 via-sky-50 to-slate-100";
const SAVED_NOT_LOADED = "Your progress is saved, but the next step didn’t load.";
// Covers the app's layout, nav included.
const SCREEN_CLASSES = `fixed inset-0 z-screen text-slate-900 ${SURFACE_CLASSES}`;

export default function TutorialPage() {
  const router = useRouter();

  const [leavingToHome, setLeavingToHome] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setPrefersReducedMotion(mql.matches);
    onChange();
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<ProgressResponse | null>(null);
  const [screenBusy, setScreenBusy] = useState(false);
  const [openingStarterPack, setOpeningStarterPack] = useState(false);

  // Pack opening overlay (reusing existing modal)
  const [packOverlayOpen, setPackOverlayOpen] = useState(false);
  const [packOverlayStage, setPackOverlayStage] =
    useState<PackOverlayStage>("idle");
  const [minWaitDone, setMinWaitDone] = useState(false);
  const [packResults, setPackResults] = useState<OpenResult | null>(null);
  const packOverlayTimeoutsRef = useRef<Array<ReturnType<typeof setTimeout>>>(
    [],
  );

  // Takes focus if the button that opened the pack is gone when it closes.
  const contentRef = useRef<HTMLDivElement>(null);
  useReturnFocus(packOverlayOpen, contentRef);

  const effectiveStep = progress?.effective_step ?? "INTRO_BIONICLE";
  const isGuest = Boolean(progress?.is_guest);
  const reviewMode = Boolean(progress?.review_mode);

  const didCompleteRef = useRef(false);

  // A write has landed that the screen doesn't show yet. Only a reload is safe then.
  const unshownWriteRef = useRef(false);
  const [needsReload, setNeedsReload] = useState(false);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const data = await fetchJson<ProgressResponse>("/api/tutorial/progress");
      setProgress(data);
      unshownWriteRef.current = false;
      setNeedsReload(false);
    } catch (err) {
      setError(
        unshownWriteRef.current
          ? SAVED_NOT_LOADED
          : formatApiErrorMessage(err, "Failed to load tutorial"),
      );
      setNeedsReload(unshownWriteRef.current);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshAfterWrite = useCallback(async () => {
    unshownWriteRef.current = true;
    await refresh();
  }, [refresh]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const ready = shouldCompleteTutorial({
      step: effectiveStep,
      packDialogOpen: packOverlayOpen,
      alreadyStarted: didCompleteRef.current,
    });
    if (!ready) return;
    didCompleteRef.current = true;

    (async () => {
      let target = "/";
      try {
        const data = await fetchJson<{ first_time_completed?: boolean }>(
          "/api/tutorial/complete",
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({}),
          },
        );
        if (data?.first_time_completed) target = "/?npe=collection-tip";
      } catch {
        // If completion fails, still redirect to home.
      } finally {
        setLeavingToHome(true);
        if (!prefersReducedMotion) {
          await new Promise((r) => setTimeout(r, 320));
        }
        router.replace(target);
      }
    })();
  }, [effectiveStep, packOverlayOpen, prefersReducedMotion, router]);

  const advance = useCallback(async () => {
    if (screenBusy) return;
    setError(null);
    setScreenBusy(true);
    try {
      // Advancing a step the player hasn't seen would skip it.
      if (!progress || unshownWriteRef.current) {
        await refresh();
        return;
      }
      await fetchJson("/api/tutorial/advance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({}),
      });
      await refreshAfterWrite();
    } catch (err) {
      setError(formatApiErrorMessage(err, "Could not advance tutorial"));
    } finally {
      setScreenBusy(false);
    }
  }, [progress, refresh, refreshAfterWrite, screenBusy]);

  const [advancingIntro, setAdvancingIntro] = useState(false);

  const advanceIntroRecord = useCallback(async () => {
    if (advancingIntro) return;
    setAdvancingIntro(true);
    try {
      await advance();
    } finally {
      setAdvancingIntro(false);
    }
  }, [advance, advancingIntro]);

  // Returns why the claim failed, for the dialog to show, or null once it is saved.
  const claimMask = useCallback(
    async (maskId: string): Promise<string | null> => {
      setError(null);
      try {
        await saveChange(() =>
          fetchJson("/api/tutorial/claim-rare-mask", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ selection: { maskId } }),
          }),
        );
      } catch (err) {
        return formatApiErrorMessage(err, "Could not claim mask");
      }
      await refreshAfterWrite();
      return null;
    },
    [refreshAfterWrite],
  );

  const resetPackOverlay = useCallback(() => {
    packOverlayTimeoutsRef.current.forEach(clearTimeout);
    packOverlayTimeoutsRef.current = [];
    setPackOverlayOpen(false);
    setPackOverlayStage("idle");
    setMinWaitDone(false);
  }, []);

  // The player can only close once the reveal is over or has failed.
  const closePackOverlay = useCallback(() => {
    const canClose = packOverlayStage === "done" || packOverlayStage === "error";
    if (canClose) resetPackOverlay();
  }, [packOverlayStage, resetPackOverlay]);

  const advancePackOverlay = useCallback(() => {
    if (packOverlayStage === "revealing_first")
      setPackOverlayStage("revealing_second");
    else if (packOverlayStage === "revealing_second")
      setPackOverlayStage("revealing_both");
  }, [packOverlayStage]);

  useEffect(() => {
    if (packOverlayStage === "revealing_both") {
      const t = setTimeout(() => setPackOverlayStage("done"), 300);
      packOverlayTimeoutsRef.current.push(t);
    }
  }, [packOverlayStage]);

  // Reveal once the masks are here and the pack has had its moment.
  useEffect(() => {
    if (!packOverlayOpen || !minWaitDone || !packResults) return;
    if (packOverlayStage !== "waiting") return;
    setPackOverlayStage("revealing_first");
  }, [minWaitDone, packOverlayOpen, packOverlayStage, packResults]);

  const openStarterPack = useCallback(async () => {
    // Not `packOverlayOpen`: Retry runs this with the dialog open.
    if (openingStarterPack) return;
    setError(null);
    setOpeningStarterPack(true);

    // Reset overlay.
    packOverlayTimeoutsRef.current.forEach(clearTimeout);
    packOverlayTimeoutsRef.current = [];
    setPackResults(null);

    setPackOverlayOpen(true);
    setPackOverlayStage("waiting");
    setMinWaitDone(false);

    packOverlayTimeoutsRef.current.push(
      setTimeout(() => setMinWaitDone(true), MIN_PACK_WAIT_MS),
    );

    let data: { opened: boolean; results: OpenResult | null };
    try {
      data = await saveChange(() =>
        fetchJson<typeof data>("/api/tutorial/open-starter-pack", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        }),
      );
    } catch (err) {
      // A quick failure must not be overwritten by the pending stage timers.
      packOverlayTimeoutsRef.current.forEach(clearTimeout);
      packOverlayTimeoutsRef.current = [];
      setPackOverlayStage("error");
      setError(formatApiErrorMessage(err, "Starter pack open failed"));
      setOpeningStarterPack(false);
      return;
    }
    if (!data.opened || !data.results) {
      // Review mode: nothing to show.
      resetPackOverlay();
      setOpeningStarterPack(false);
      await advance();
      return;
    }
    await preloadImages(
      data.results.masks.map((m) => maskImageUrl(m.mask_id)),
    );
    setPackResults(data.results);
    await refreshAfterWrite();
    setOpeningStarterPack(false);
  }, [advance, openingStarterPack, refreshAfterWrite, resetPackOverlay]);

  // While the starter pack is unopened, as far as we know, a failure can only be the
  // pack's. Asking for it again also shows one that was opened without us hearing back.
  const packOwed =
    effectiveStep === "OPEN_STARTER_PACK" &&
    !reviewMode &&
    !progress?.starter_pack_opened_at &&
    !needsReload;

  const starterMaskIds = useMemo(
    () => progress?.starter_mask_ids ?? STARTER_MASK_IDS,
    [progress?.starter_mask_ids],
  );

  // A second deck takes over the focus the first one's Continue had.
  const deckShownRef = useRef(false);
  const showingDeck =
    !loading &&
    (effectiveStep === "INTRO_BIONICLE" || effectiveStep === "INTRO_MASKS_PURPOSE");
  useEffect(() => {
    if (showingDeck) deckShownRef.current = true;
  }, [showingDeck]);

  if (loading) {
    return (
      <main className={`${SCREEN_CLASSES} flex items-center justify-center p-8`}>
        <div className="animate-pulse text-slate-600 motion-reduce:animate-none">
          Loading tutorial…
        </div>
      </main>
    );
  }

  if (
    effectiveStep === "INTRO_BIONICLE" ||
    effectiveStep === "INTRO_MASKS_PURPOSE"
  ) {
    return (
      <main className={SCREEN_CLASSES}>
        <TutorialSlideshow
          // A fresh deck per step, and again once a failed first load comes through.
          key={progress ? effectiveStep : "unloaded"}
          focusOnMount={deckShownRef.current}
          stepLabel={TUTORIAL_STEP_LABELS[effectiveStep]}
          copy={TUTORIAL_COPY[effectiveStep]}
          reviewMode={reviewMode}
          error={error}
          busy={advancingIntro}
          onCompleteRecord={advanceIntroRecord}
          onRetry={!progress || needsReload ? refresh : undefined}
        />
      </main>
    );
  }

  return (
    <main className={`${SCREEN_CLASSES} overflow-y-auto`}>
      <div
        aria-hidden
        className={
          "pointer-events-none fixed inset-0 z-veil transition-opacity duration-300 motion-reduce:transition-none " +
          SURFACE_CLASSES +
          (leavingToHome ? " opacity-100" : " opacity-0")
        }
      />

      <PackOpeningModal
        open={packOverlayOpen}
        stage={packOverlayStage}
        results={packResults}
        errorMessage={error}
        onRetry={openStarterPack}
        retrying={openingStarterPack}
        onClose={closePackOverlay}
        onAdvance={advancePackOverlay}
      />

      <div className="flex min-h-full items-center justify-center px-6 py-6 sm:py-10">
        <div
          ref={contentRef}
          tabIndex={-1}
          className="mx-auto w-full max-w-2xl space-y-6 rounded-3xl focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
        >
          {/* The open dialog reports its own errors. */}
          {error && !packOverlayOpen && (
            <div>
              <InlineNotice
                tone="error"
                message={error}
                actionLabel={screenBusy ? "Retrying…" : "Retry"}
                actionDisabled={screenBusy}
                onAction={packOwed ? openStarterPack : refresh}
              />
              {/* Not while a reload is owed: Retry is the way on. */}
              {!needsReload && (
                <div className="mt-2 flex justify-end">
                  <Button variant="quiet" size="sm" onClick={() => setError(null)}>
                    Dismiss
                  </Button>
                </div>
              )}
            </div>
          )}

          {effectiveStep === "CHOOSE_RARE_MASK" && (
            <ClaimGreatMaskSection
              starterMaskIds={starterMaskIds}
              reviewMode={reviewMode}
              advancing={screenBusy}
              saved={needsReload}
              onClaimMask={claimMask}
              onAdvance={advance}
            />
          )}

          {effectiveStep === "OPEN_STARTER_PACK" && (
            <OpenStarterPackSection
              reviewMode={reviewMode}
              starterPackOpenedAt={progress?.starter_pack_opened_at}
              saved={needsReload}
              advancing={screenBusy}
              opening={openingStarterPack}
              onAdvance={advance}
              onOpenPack={openStarterPack}
            />
          )}

          {effectiveStep === "ACCOUNT_PROMPT" && (
            <CreateAccountSection
              isGuest={isGuest}
              advancing={screenBusy}
              onAdvance={advance}
            />
          )}
        </div>
      </div>
    </main>
  );
}
