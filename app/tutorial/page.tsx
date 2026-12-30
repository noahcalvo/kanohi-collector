"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/app/components/Button";
import { InlineNotice } from "@/app/components/InlineNotice";
import { PackOpeningModalLazy } from "@/app/components/PackOpeningModalLazy";
import { SceneQueue } from "@/app/components/SceneQueue";
import { MuteButton } from "@/app/components/SoundControls";
import { usePackReveal } from "@/app/hooks/usePackReveal";
import { usePrefersReducedMotion } from "@/app/hooks/usePrefersReducedMotion";
import { useScenes } from "@/app/hooks/useScenes";
import { formatApiErrorMessage } from "@/app/lib/errors";
import { fetchJson } from "@/app/lib/fetchJson";
import { knownMe } from "@/app/lib/knownMe";
import { maskImageUrl, preloadImages } from "@/app/lib/preloadImages";
import { saveChange } from "@/app/lib/savedChanges";
import { ClaimGreatMaskSection } from "@/app/tutorial/components/ClaimGreatMaskSection";
import { KeptMask } from "@/app/tutorial/components/KeptMask";
import { OpenStarterPackSection } from "@/app/tutorial/components/OpenStarterPackSection";
import { TutorialSlideshow } from "@/app/tutorial/components/TutorialSlideshow";
import { useTutorialAudio } from "@/app/tutorial/useTutorialAudio";
import type { TutorialStep } from "@/lib/tutorial/constants";
import type { DeckName } from "@/lib/tutorial/copy";
import { STARTER_MASK_IDS, isStarterMaskId, type StarterMaskId } from "@/lib/tutorial/starterMasks";
import { shouldCompleteTutorial } from "@/lib/tutorial/stepEngine";
import type { CompanyMember, OpenResult, Scene } from "@/lib/types";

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

  company: CompanyMember[];
  scenes: Scene[];

  starter_mask_ids: string[];
};

const NO_SCENES: Scene[] = [];

/** The steps kept their names when what they tell changed. */
const DECK_OF: Partial<Record<TutorialStep, DeckName>> = {
  INTRO_BIONICLE: "prologue",
  INTRO_MASKS_PURPOSE: "beach",
};

const SURFACE_CLASSES = "bg-gradient-to-br from-slate-50 via-sky-50 to-slate-100";
/** The masks fade, and the page is empty for a moment, before the chosen one shows alone. */
const SET_OFF_MS = 1000;
const SAVED_NOT_LOADED = "Your progress is saved, but the next step didn’t load.";
// Covers the app's layout, nav included.
const SCREEN_CLASSES = `fixed inset-0 z-screen text-slate-900 ${SURFACE_CLASSES}`;

export default function TutorialPage() {
  const router = useRouter();

  const [leavingToHome, setLeavingToHome] = useState(false);
  const prefersReducedMotion = usePrefersReducedMotion();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState<ProgressResponse | null>(null);
  const [screenBusy, setScreenBusy] = useState(false);
  const [openingStarterPack, setOpeningStarterPack] = useState(false);

  // The same reveal as on Home.
  const {
    isOpen: packOverlayOpen,
    dialog: packDialog,
    begin: beginReveal,
    ready: revealPack,
    fail: failReveal,
    close: closeReveal,
    reset: resetReveal,
  } = usePackReveal();

  // Takes focus if the button that opened the pack is gone when it closes.
  const contentRef = useRef<HTMLDivElement>(null);

  const effectiveStep = progress?.effective_step ?? "INTRO_BIONICLE";
  const reviewMode = Boolean(progress?.review_mode);

  // Reading the end of the legend again, from the beach. The server doesn't need to know.
  const [lookingBack, setLookingBack] = useState(false);
  const deck = lookingBack ? "prologue" : DECK_OF[effectiveStep];
  useTutorialAudio(
    loading || deck === "prologue" ? "silence" : deck === "beach" ? "shore" : "everywhere",
  );

  // Whoever the claimed mask or the starter pack brought, before the next step.
  const scenes = useScenes(progress?.scenes ?? NO_SCENES);
  const sceneShowing = scenes.current !== null;

  const didCompleteRef = useRef(false);

  // A write has landed that the screen doesn't show yet. Only a reload is safe then.
  const unshownWriteRef = useRef(false);
  const [needsReload, setNeedsReload] = useState(false);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      const data = await fetchJson<ProgressResponse>("/api/tutorial/progress");
      setProgress(knownMe(data));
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
      sceneShowing,
      alreadyStarted: didCompleteRef.current,
    });
    if (!ready) return;
    didCompleteRef.current = true;

    (async () => {
      try {
        await fetchJson("/api/tutorial/complete", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({}),
        });
      } catch {
        // If completion fails, still redirect to home.
      } finally {
        setLeavingToHome(true);
        if (!prefersReducedMotion) {
          await new Promise((r) => setTimeout(r, 320));
        }
        router.replace("/");
      }
    })();
  }, [effectiveStep, packOverlayOpen, prefersReducedMotion, router, sceneShowing]);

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

  const finishDeck = useCallback(async () => {
    if (lookingBack) {
      setLookingBack(false);
      return;
    }
    if (advancingIntro) return;
    setAdvancingIntro(true);
    try {
      await advance();
    } finally {
      setAdvancingIntro(false);
    }
  }, [advance, advancingIntro, lookingBack]);

  const [settingOff, setSettingOff] = useState(false);
  /** The mask that was just chosen, while it shows alone. */
  const [kept, setKept] = useState<{ maskId: StarterMaskId; onGone: () => void } | null>(null);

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
      // The other masks are left behind, then this one, before the mist comes in.
      setSettingOff(true);
      if (isStarterMaskId(maskId)) {
        await new Promise<void>((onGone) => setKept({ maskId, onGone }));
      }
      await refreshAfterWrite();
      setKept(null);
      setSettingOff(false);
      return null;
    },
    [refreshAfterWrite],
  );

  const openStarterPack = useCallback(async () => {
    // Not `packOverlayOpen`: Retry runs this with the dialog open.
    if (openingStarterPack) return;
    setError(null);
    setOpeningStarterPack(true);
    beginReveal();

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
      failReveal();
      setError(formatApiErrorMessage(err, "Starter pack open failed"));
      setOpeningStarterPack(false);
      return;
    }
    if (!data.opened || !data.results) {
      // Review mode: nothing to show.
      resetReveal();
      setOpeningStarterPack(false);
      await advance();
      return;
    }
    await preloadImages(
      data.results.masks.map((m) => maskImageUrl(m.mask_id, m.color)),
    );
    revealPack(data.results);
    await refreshAfterWrite();
    setOpeningStarterPack(false);
  }, [
    advance,
    beginReveal,
    failReveal,
    openingStarterPack,
    refreshAfterWrite,
    resetReveal,
    revealPack,
  ]);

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
  const showingDeck = !loading && deck !== undefined;
  useEffect(() => {
    if (showingDeck) deckShownRef.current = true;
  }, [showingDeck]);

  // Lies under every screen, so that the pale beach comes up out of the black.
  const night = (
    <div
      key="night"
      aria-hidden
      className={`pointer-events-none fixed inset-0 bg-black ${
        showingDeck && deck === "prologue"
          ? "opacity-100"
          : "opacity-0 transition-opacity duration-1000 ease-out motion-reduce:transition-none"
      }`}
    />
  );

  // There's nowhere else to turn the sound off. The legend has its typewriter but no button, on
  // purpose: nothing is around it.
  const mute = (
    <div className="fixed right-[max(1rem,env(safe-area-inset-right))] top-[max(1rem,env(safe-area-inset-top))] z-raised animate-reveal-fade">
      <MuteButton />
    </div>
  );

  if (loading) {
    return (
      <main className={`${SCREEN_CLASSES} flex items-center justify-center p-8`}>
        {night}
        <div className="animate-pulse text-slate-600 motion-reduce:animate-none">
          Loading tutorial…
        </div>
      </main>
    );
  }

  if (deck) {
    return (
      <main className={SCREEN_CLASSES}>
        {night}
        <TutorialSlideshow
          // A fresh deck each time, and again once a failed first load comes through.
          key={progress ? deck : "unloaded"}
          deck={deck}
          startAt={lookingBack ? "last" : "first"}
          focusOnMount={deckShownRef.current}
          reviewMode={reviewMode}
          error={error}
          busy={advancingIntro}
          onFinish={finishDeck}
          onBack={() => setLookingBack(true)}
          onRetry={!progress || needsReload ? refresh : undefined}
        />
        {deck === "beach" && mute}
      </main>
    );
  }

  return (
    // Held still under a dialog. Only where scrollbars take no room, as the page would shift without one.
    <main
      className={`${SCREEN_CLASSES} overflow-y-auto [@media(hover:none)]:has-[[aria-modal=true]]:overflow-hidden`}
    >
      {night}
      {kept && (
        <KeptMask {...kept} waitMs={prefersReducedMotion ? 0 : SET_OFF_MS} />
      )}
      {mute}
      <div
        aria-hidden
        className={
          "pointer-events-none fixed inset-0 z-veil transition-opacity duration-300 motion-reduce:transition-none " +
          SURFACE_CLASSES +
          (leavingToHome ? " opacity-100" : " opacity-0")
        }
      />

      <PackOpeningModalLazy
        {...packDialog}
        returnFocusFallbackRef={contentRef}
        errorMessage={error}
        onRetry={openStarterPack}
        retrying={openingStarterPack}
        onClose={closeReveal}
      />

      <SceneQueue
        scene={packOverlayOpen ? null : scenes.current}
        more={scenes.more}
        company={progress?.company ?? []}
        // Only the first mask brings someone before the pack is open.
        fromTheBeach={!progress?.starter_pack_opened_at}
        typed
        onDone={scenes.done}
        onSkip={scenes.skipAll}
        focusAfterRef={contentRef}
      />

      <div className="flex min-h-full items-center justify-center pb-[max(1.5rem,env(safe-area-inset-bottom))] pl-[max(1.5rem,env(safe-area-inset-left))] pr-[max(1.5rem,env(safe-area-inset-right))] pt-[max(1.5rem,calc(env(safe-area-inset-top)+0.5rem))] sm:pb-10 sm:pt-10">
        <div
          ref={contentRef}
          tabIndex={-1}
          // Not behind a scene, which comes up slowly and would show it.
          className={`mx-auto w-full max-w-2xl space-y-6 rounded-3xl transition-[opacity,visibility] duration-700 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60 motion-reduce:transition-none ${
            settingOff ? "invisible opacity-0" : sceneShowing ? "opacity-0" : "opacity-100"
          }`}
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
        </div>
      </div>
    </main>
  );
}
