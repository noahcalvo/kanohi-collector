"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { unmet } from "../../lib/company/choices";
import { SAVED_SETS } from "../../lib/constants";
import { regionOf } from "../../lib/exploration/regions";
import { lacksSomething, showsIsland } from "../../lib/exploration/view";
import { NO_FAVORITES, knowsFavorites } from "../../lib/favorites";
import { portraitMask } from "../../lib/portraits";
import { CROSSING } from "../../lib/story/ferry";
import { isSceneGift } from "../../lib/story/milestones";
import { SHRINE, SHRINE_WORDS } from "../../lib/story/shrine";
import type { FriendInvite, MePayload, StatusPayload } from "../../lib/types";
import { AddFriend } from "../components/AddFriend";
import { Button, buttonClasses } from "../components/Button";
import { Company } from "../components/Company";
import { CrabCard } from "../components/CrabCard";
import { Destination } from "../components/Destination";
import { FriendPackCard } from "../components/FriendPackCard";
import { FullPowerCard } from "../components/FullPowerCard";
import { HomePlaceholder } from "../components/HomePlaceholder";
import { InlineNotice } from "../components/InlineNotice";
import { IslandButton } from "../components/IslandButton";
import { IslandMap } from "../components/IslandMap";
import { LessonsContext } from "../components/Lesson";
import { PackArea } from "../components/PackArea";
import { PackOpeningModalLazy, preloadPackDialog } from "../components/PackOpeningModalLazy";
import { PageHeader } from "../components/PageHeader";
import { PlayerEyes } from "../components/PlayerEyes";
import { NotSaved } from "../components/RegionCard";
import { SavedSets } from "../components/SavedSets";
import { SceneQueue } from "../components/SceneQueue";
import { SoundButton } from "../components/SoundControls";
import { TimeCall } from "../components/TimeCall";
import { useChange } from "../hooks/useChange";
import { useExploring } from "../hooks/useExploring";
import { useFavorites } from "../hooks/useFavorites";
import { useFriendLink } from "../hooks/useFriendLink";
import { useLessons } from "../hooks/useLessons";
import { useMe } from "../hooks/useMe";
import { usePackOpening, type GiftOpening } from "../hooks/usePackOpening";
import { usePackReadySound } from "../hooks/usePackReadySound";
import { usePopup } from "../hooks/usePopup";
import { useSavedSets } from "../hooks/useSavedSets";
import { useScenes } from "../hooks/useScenes";
import { useSoundAchievement } from "../hooks/useSoundAchievement";
import { useStatus } from "../hooks/useStatus";
import { useWear } from "../hooks/useWear";
import {
  crabVisits,
  friendPacksOpened,
  isFriends,
  packsInARow,
  sceneGift,
} from "../lib/crabPacks";
import { CLOSED, type PackReveal } from "../lib/packReveal";
import { reflectionStory } from "../lib/reflection";

const NO_FRIEND_PACKS: MePayload["friend_packs"] = { waiting: [], opened: 0 };

// What the shrine keeps before anything has been saved there.
const NO_SETS: NonNullable<MePayload["saved_sets"]> = Array.from({ length: SAVED_SETS }, () => null);

// The gift is still waiting on the server until the player finishes the tear.
const SEALED_GIFT: PackReveal = { ...CLOSED, stage: "sealed" };

export interface HomeClientProps {
  initialStatus: StatusPayload;
  initialMe: MePayload;
  /** The change id that came with the server data, see savedChanges.ts. */
  requestedAfter?: string;
  isGuest: boolean;
  tutorialCta?: "start" | "resume" | null;
  /** Whom to ask about, after a friend's link and the tutorial. */
  invite?: FriendInvite | null;
}

export function HomeClient({
  initialStatus,
  initialMe,
  requestedAfter,
  isGuest,
  tutorialCta,
  invite,
}: HomeClientProps) {
  // Use hooks for real-time updates, but start with server data
  const {
    status,
    outdated: statusOutdated,
    refreshStatus,
    loading: statusLoading,
    error: statusError,
    clearError: clearStatusError,
  } = useStatus({ initialStatus, requestedAfter });
  const {
    me: currentMe,
    outdated: meOutdated,
    refreshMe,
    loading: meLoading,
    error: meError,
    clearError: clearMeError,
  } = useMe({ initialMe, requestedAfter });

  useSoundAchievement(currentMe.soundAwarded || meOutdated, refreshMe);

  const currentStatus = status ?? initialStatus;
  const packAreaRef = useRef<HTMLElement>(null);

  const timeCalls = currentStatus.time_calls;
  const secondsFromServer = currentStatus?.time_to_next_pack ?? currentStatus?.time_to_ready ?? 0;

  // An older server leaves these out.
  const friendPacks = currentMe.friend_packs ?? NO_FRIEND_PACKS;
  const crabsGifts = useMemo(
    () => [...currentMe.gifts.waiting, ...friendPacks.waiting],
    [currentMe.gifts, friendPacks],
  );

  const {
    opening,

    packOverlayOpen,
    packOverlayStage,
    packDialog,
    source,
    gift: openedGift,

    packError,
    clearPackError,
    packLost,
    canRetry,

    openPack: openDailyPack,
    choosePack,
    crabPacks,
    openCrabPack,
    openTimePack,
    timePackLost,
    closePackOverlay,
  } = usePackOpening({
    packReady: Boolean(currentStatus?.pack_ready),
    gifts: crabsGifts,
    timeLeft: timeCalls?.left ?? 0,
    refreshStatus,
    refreshMe,
  });

  const error = packError;

  // A change of masks can change the pack cap and timer too.
  const refreshAfterWear = useCallback(async () => {
    await Promise.all([refreshMe(), refreshStatus()]);
  }, [refreshMe, refreshStatus]);

  const { wear, wearing, wearError, clearWearError } = useWear({ refreshMe: refreshAfterWear });
  // Null until the little shop has been seen, and an older server leaves it out.
  const favorites = useFavorites({ favorites: currentMe.favorites ?? NO_FAVORITES, refreshMe });
  const savedSets = useSavedSets({ refreshMe: refreshAfterWear });
  const shrine = usePopup();
  const exploring = useExploring({ exploration: currentMe.exploration, refreshMe });
  const island = usePopup(packAreaRef);
  const combinedError = packOverlayOpen ? null : error ?? wearError;
  const modalActionError = packOverlayOpen ? wearError : null;

  const { clearError: clearTravelError } = exploring;
  const openFrom = useCallback(
    async (from: typeof source, requested?: GiftOpening) => {
      // Preserve prior behavior: opening a pack clears any existing error.
      clearPackError();
      clearWearError();
      clearTravelError();
      if (from === "crab") await openCrabPack(requested);
      else if (from === "time") await openTimePack();
      else await openDailyPack();
    },
    [clearPackError, clearTravelError, clearWearError, openCrabPack, openDailyPack, openTimePack],
  );
  // The dialog goes on with packs from wherever its first one came from.
  const openAnother = useCallback(() => openFrom(source), [openFrom, source]);
  const openAgain = useCallback(
    () => openFrom(source, openedGift ?? undefined),
    [openFrom, openedGift, source],
  );

  const packsAvailable = currentStatus?.stored_packs ?? (currentStatus?.pack_ready ? 1 : 0);
  // The last pack may be out of storage without the player having seen it.
  const packsToOpen = Math.max(packsAvailable, packLost ? 1 : 0);
  const [gift] = crabPacks;
  const fromFriend = gift !== undefined && isFriends(gift);
  const GiftCard = fromFriend ? FriendPackCard : CrabCard;
  const giftsOpened = crabVisits(currentMe.gifts, crabPacks);
  // Don't lead on to the crab's packs before it has introduced itself.
  const fromScene = openedGift !== null && isSceneGift(openedGift.key);
  const crabPacksNext = fromScene && giftsOpened === 0 ? 0 : packsInARow(crabPacks);
  const packsLikeThis = {
    crab: crabPacksNext,
    time: timeCalls?.left ?? 0,
    daily: packsAvailable,
  }[source];
  const earningPaused = Boolean(currentStatus?.earning_paused);

  // A stale response can still list the scene after its gift has been opened here.
  const waitingScenes = useMemo(
    () => currentMe.scenes.filter((scene) => scene.kind !== "sound" || sceneGift(scene, crabPacks)),
    [currentMe.scenes, crabPacks],
  );
  const scenes = useScenes(waitingScenes);
  // The sound scene is the sealed pack itself. Keep the same dialog through the reveal.
  const nextGift = sceneGift(scenes.current, crabPacks);
  // Newer data can bring a scene while a sheet is open. It plays once that closes.
  const portraits = useMemo(() => currentMe.company.map((member) => ({
    ...member,
    worn: portraitMask(member, currentMe.collection),
  })), [currentMe.company, currentMe.collection]);
  const [companyCovers, setCompanyCovers] = useState(false);
  const exploresIsland = showsIsland(currentMe.exploration, scenes.waiting);
  const mapOpen = exploresIsland && island.open;
  const covered = companyCovers || shrine.open || mapOpen;
  const soundGift = !packOverlayOpen && !covered && scenes.current?.kind === "sound" ? nextGift : null;
  const finishScene = () => {
    scenes.done();
    if (nextGift) void openFrom("crab", soundGift ? { ...soundGift, torn: true } : nextGift);
  };
  const giftFollows = nextGift !== null && !soundGift;
  useEffect(() => {
    if (giftFollows) preloadPackDialog();
  }, [giftFollows]);
  // Null until its scene has been seen, which newer data may not know yet. An older server
  // leaves it out.
  const sets = currentMe.saved_sets ?? (scenes.over.includes(SHRINE) ? NO_SETS : null);
  const closeIsland = () => {
    exploring.clearError();
    island.close();
  };
  // Newer data can say they can't explore anymore. The map doesn't come back by itself after that,
  // and why their choice was refused is still to be read.
  const { open: islandOpen, close: shutIsland } = island;
  useEffect(() => {
    if (islandOpen && !exploresIsland) shutIsland();
  }, [exploresIsland, islandOpen, shutIsland]);
  const exploringIn = exploresIsland ? exploring.shown : null;
  const lessons = useLessons(currentMe.lessons);
  const view = useMemo(
    () => ({
      company: currentMe.company,
      masks: currentMe.collection,
      // Everyone stays a shape in the mist until their own scene is over.
      unmet: unmet(scenes.waiting),
      hasFavorites: knowsFavorites(currentMe.favorites, scenes.over),
      lacking: lacksSomething(exploringIn, currentMe.collection),
    }),
    [currentMe, exploringIn, scenes.waiting, scenes.over],
  );

  // Cards wait for whatever covers the page, so that they're seen from their start.
  const card = packOverlayOpen || scenes.current ? null : scenes.card;
  // Story first, then a lesson, then anything else.
  const quiet = !packOverlayOpen && !scenes.current && !scenes.card;
  // From the start, so that the invitation doesn't come and go.
  const teaching = lessons.showing !== null || lessons.waiting.includes("packs");
  const dismissCard = () => {
    // The button leaves with the card.
    packAreaRef.current?.focus({ preventScroll: true });
    scenes.dismissCard();
  };

  const link = useFriendLink(invite);
  const change = useChange(refreshMe);
  const answerLink = () => {
    // Its button leaves with the card too.
    packAreaRef.current?.focus({ preventScroll: true });
    link.answer();
  };

  const countdownRanOut = usePackReadySound(
    packsAvailable,
    packOverlayOpen || scenes.current !== null,
  );
  const onCountdownReady = useCallback(() => {
    countdownRanOut();
    refreshStatus();
  }, [countdownRanOut, refreshStatus]);

  // A scene takes over the whole page, including an open sound sheet.
  const header = <PageHeader title="Kanohi Collector" action={<SoundButton key={scenes.current?.kind} />} />;
  if (meOutdated || statusOutdated) return <>{header}<HomePlaceholder /></>;

  const page = (
    <LessonsContext.Provider value={lessons}>
      {header}
      {/* Keep the page spacing off full-screen scenes. */}
      <div>
        <PackOpeningModalLazy
          returnFocusFallbackRef={packAreaRef}
          {...packDialog}
          {...(soundGift && {
            reveal: SEALED_GIFT, results: null, look: null, onTorn: finishScene,
          })}
          gift={soundGift ?? openedGift}
          awardFollows={fromScene && scenes.current !== null}
          packsRemaining={packOverlayStage === "done" ? packsLikeThis : 0}
          errorMessage={packError}
          actionErrorMessage={modalActionError}
          onDismissActionError={
            modalActionError ? clearWearError : undefined
          }
          onChoose={choosePack}
          onRetry={canRetry ? openAgain : undefined}
          retrying={opening}
          wear={{ view, onWear: wear, wearing }}
          onClose={closePackOverlay}
          onOpenNextPack={openAnother}
        />

        {/* They wait for the pack dialog, and show the moment it closes. */}
        <SceneQueue
          scene={packOverlayOpen || covered || soundGift ? null : scenes.current}
          more={scenes.more}
          company={portraits}
          appoints={currentMe.appointed !== "earlier"}
          shop={{ masks: currentMe.collection, view, onWear: wear, wearing, wearError, favorites }}
          onDone={finishScene}
          onSkip={scenes.skipAll}
          focusAfterRef={packAreaRef}
        />

        {mapOpen && (
          <IslandMap view={view} exploring={exploring} onClose={closeIsland} />
        )}

        <div className="space-y-6">
          {combinedError && (
            <InlineNotice
              tone="error"
              message={combinedError}
              actionLabel="Dismiss"
              onAction={() => {
                clearPackError();
                clearWearError();
              }}
            />
          )}

          {statusError && (
            <InlineNotice
              tone="error"
              message={statusError}
              actionLabel={statusLoading ? "Retrying…" : "Retry"}
              actionDisabled={statusLoading}
              onAction={() => {
                clearStatusError();
                refreshStatus();
              }}
            />
          )}

          {meError && (
            <InlineNotice
              tone="error"
              message={meError}
              actionLabel={meLoading ? "Retrying…" : "Retry"}
              actionDisabled={meLoading}
              onAction={() => {
                clearMeError();
                refreshMe();
              }}
            />
          )}

          {tutorialCta && (
            <div className="card text-center">
              <h2 className="text-lg font-semibold text-slate-900">Introduction</h2>
              <p className="mt-1 text-sm text-slate-600 text-pretty">
                {tutorialCta === "start"
                  ? "Claim your starter rewards."
                  : "Continue the tutorial and claim your starter rewards."}
              </p>
              <Link href="/tutorial" className={buttonClasses({ className: "mt-4" })}>
                {tutorialCta === "start" ? "Start tutorial" : "Resume tutorial"}
              </Link>
            </div>
          )}

          <PackArea
            areaRef={packAreaRef}
            stored={packsToOpen}
            capacity={currentStatus.pack_cap}
            teach={quiet}
            earningPaused={earningPaused}
            secondsToNext={secondsFromServer}
            syncKey={currentStatus}
            onCountdownReady={onCountdownReady}
            canOpen={packsToOpen > 0 && !opening && !packOverlayOpen}
            onOpen={() => openFrom("daily")}
          >
            <TimeCall
              calls={timeCalls}
              lost={timePackLost}
              busy={opening || packOverlayOpen}
              syncKey={currentStatus}
              onReady={refreshStatus}
              onCall={() => openFrom("time")}
            />
          </PackArea>

          {card && (
            <FullPowerCard
              key={card.keys.join()}
              scene={card}
              company={portraits}
              onDismiss={dismissCard}
            />
          )}

          {link.invite && quiet && (
            <div className="mx-auto max-w-xl">
              <AddFriend invite={link.invite} change={change} onDone={answerLink} />
            </div>
          )}

          {/* One thing at a time: the crab lets a friend go first. */}
          {gift && !scenes.card && (
            <GiftCard
              gift={gift}
              more={crabPacks.length - 1}
              opened={fromFriend ? friendPacksOpened(friendPacks, crabPacks) : giftsOpened}
              onOpen={() => openFrom("crab")}
              busy={opening || packOverlayOpen}
              hidden={packOverlayOpen || covered || scenes.current !== null}
            />
          )}

          <Company
            view={view}
            chronicler={currentMe.appointed !== null || scenes.over.includes(CROSSING)}
            reflectionStory={reflectionStory(currentMe, scenes.over, Boolean(tutorialCta))}
            onWear={wear}
            wearing={wearing}
            error={wearError}
            refreshError={meError}
            onDismissError={clearWearError}
            onCover={setCompanyCovers}
          >
            {exploresIsland && <Destination region={regionOf(exploringIn)} onOpen={island.show} />}
          </Company>

          {exploresIsland && <IslandButton ref={island.triggerRef} onClick={island.show} />}

          {sets && (
            <div className="text-center">
              <Button
                ref={shrine.triggerRef}
                variant="secondary"
                aria-haspopup="dialog"
                onClick={() => {
                  savedSets.clearError();
                  shrine.show();
                }}
              >
                {SHRINE_WORDS.button}
              </Button>
            </div>
          )}
          {sets && shrine.open && (
            <SavedSets
              view={view}
              sets={sets}
              // Saved, but this page couldn't be refreshed: it says so here too.
              state={{ ...savedSets, error: savedSets.error ?? meError }}
              onClose={shrine.close}
            />
          )}

          {isGuest && quiet && !teaching && (
            <div className="card text-center">
              <p className="text-sm text-slate-600 text-pretty">
                You&apos;re playing as a guest. Create an account to keep your
                collection on every device.
              </p>
              <Link
                href="/sign-up"
                className={buttonClasses({ variant: "secondary", size: "sm", className: "mt-4" })}
              >
                Create account
              </Link>
            </div>
          )}
        </div>

        {/* The open map says it itself. Floats above the nav, as they may be far down the page. */}
        {!mapOpen && !packOverlayOpen && exploring.error && (
          <div className="fixed inset-x-4 bottom-28 z-nav mx-auto max-w-md">
            <NotSaved exploring={exploring} className="rounded-2xl shadow-float" />
          </div>
        )}
      </div>
    </LessonsContext.Provider>
  );
  return <PlayerEyes.Provider value={currentMe.eye_color}>{page}</PlayerEyes.Provider>;
}
