"use client";

import { useContext, useEffect, useRef, useState } from "react";
import { FRESH_LINE, foundAnnouncement, lookAnnouncement, lookGiver } from "../../lib/lookCopy";
import {
  OPENING_LINE,
  TEAR_ANNOUNCEMENT,
  packSummaryAnnouncement,
  revealAnnouncement,
} from "../../lib/revealCopy";
import { giftFrom } from "../../lib/story/chronicleText";
import { SOUND } from "../../lib/story/milestones";
import type { DrawResultItem, Gift, LookAction, OpenResult, PackLook } from "../../lib/types";
import { useFocusTrap } from "../hooks/useFocusTrap";
import { useFullScreen } from "../hooks/useFullScreen";
import { packLesson } from "../lib/lessons";
import { canClose as canCloseAt, looksForMe, type PackReveal } from "../lib/packReveal";
import { Button } from "./Button";
import { InlineNotice } from "./InlineNotice";
import { LessonsContext } from "./Lesson";
import { PackRevealCard, isWearNews, type PackWear } from "./PackRevealCard";
import { PackRevealScene } from "./PackRevealScene";
import { SOUND_REASON, SOUND_TITLE } from "./SoundScene";

const NO_MASKS: DrawResultItem[] = [];

export interface PackOpeningModalProps {
  reveal: PackReveal;
  results: OpenResult | null;
  /** What an Akaku sees in the pack, if one does. */
  look: PackLook | null;
  /** The player prefers reduced motion. */
  calm: boolean;
  onTorn: () => void;
  onSkip: () => void;
  onAdvance: () => void;
  /** Keeps the pack they looked into, or swaps it. The starter pack can't be looked into. */
  onChoose?: (action: LookAction) => void;
  /** The crab's pack this is, if it's one. A region's says who it's from. */
  gift?: Gift | null;
  packsRemaining?: number;
  /** The next award waits behind this one, and comes before any more packs. */
  awardFollows?: boolean;
  errorMessage?: string | null;
  actionErrorMessage?: string | null;
  onDismissActionError?: () => void;
  onRetry?: () => void;
  retrying?: boolean;
  /** Lets the player put a new mask on someone. */
  wear?: PackWear;
  onClose: () => void;
  onOpenNextPack?: () => void;
}

export function PackOpeningModal(props: PackOpeningModalProps) {
  const {
    reveal,
    results,
    look,
    calm,
    onTorn,
    onSkip,
    onAdvance,
    onChoose,
    gift,
    packsRemaining,
    awardFollows = false,
    errorMessage,
    actionErrorMessage,
    onDismissActionError,
    onRetry,
    retrying,
    wear,
    onClose,
    onOpenNextPack,
  } = props;
  const { stage, index, choice } = reveal;
  const open = stage !== "idle";
  const soundReward = gift?.key === SOUND && stage === "sealed" && !results;

  // How many masks the player has found with the scope.
  const [found, setFound] = useState(0);
  if (stage !== "look" && found > 0) setFound(0);
  const lookBy = look && lookGiver(look, wear?.view.unmet ?? []);

  // What this pack has to teach. Asked once, or its next lesson would follow the first.
  const waitingLessons = useContext(LessonsContext)?.waiting;
  const [taught, setTaught] = useState<{ by: OpenResult; lesson: ReturnType<typeof packLesson> }>();
  if (results && taught?.by !== results) {
    setTaught({ by: results, lesson: packLesson(results.masks, waitingLessons ?? []) });
  }

  const scrollerRef = useRef<HTMLDivElement>(null);

  // Each stage starts at the top, so Close is never left scrolled off-screen.
  useEffect(() => {
    if (scrollerRef.current) scrollerRef.current.scrollTop = 0;
  }, [stage]);

  // Take focus off whatever opened the dialog, so keys act on the dialog.
  useEffect(() => {
    if (open) scrollerRef.current?.focus({ preventScroll: true });
  }, [open]);

  // A new stage can remove the focused button, which drops focus to the page.
  useEffect(() => {
    if (open && document.activeElement === document.body) {
      scrollerRef.current?.focus({ preventScroll: true });
    }
  }, [open, stage]);

  useFocusTrap(scrollerRef, open);

  const canClose = canCloseAt(stage);

  useEffect(() => {
    if (!open || !canClose) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, canClose, onClose]);

  useFullScreen(open);

  const showBoth = stage === "both" || stage === "done";
  const masks = results?.masks ?? NO_MASKS;

  // Nothing while a mask is still a dark shape: that would give it away.
  let announcement = "";
  if (stage === "waiting") announcement = OPENING_LINE;
  else if (stage === "look" && look) {
    announcement = looksForMe(stage, found) ? lookAnnouncement(lookBy) : foundAnnouncement(look);
  } else if (stage === "sealed") {
    const from = gift && giftFrom(gift.key);
    const before = choice === "swap" ? `${FRESH_LINE} ` : from ? `${from}. ` : "";
    announcement = (soundReward ? SOUND_REASON + " " : before) + TEAR_ANNOUNCEMENT;
  }
  else if (stage === "shown" && masks[index]) {
    announcement = revealAnnouncement(masks[index], index + 1, masks.length);
  } else if (showBoth) announcement = packSummaryAnnouncement(masks);

  // Filled a moment after the region appears: screen readers miss text it is born with.
  const [announced, setAnnounced] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setAnnounced(announcement), 100);
    return () => clearTimeout(timer);
  }, [announcement]);

  if (!open) return null;

  return (
    <div
      ref={scrollerRef}
      className="fixed inset-0 z-dialog h-[100dvh] overflow-y-auto overflow-x-hidden overscroll-contain bg-gradient-to-br from-slate-50 via-sky-50 to-slate-100 text-slate-900 focus:outline-none"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label={soundReward ? SOUND_TITLE : "Pack opening"}
    >
      {/* Stays mounted, so each new stage is a change screen readers hear. */}
      <p className="sr-only" role="status">
        {announced}
      </p>

      <div
        className={
          "flex min-h-full items-center justify-center pl-[max(1.5rem,env(safe-area-inset-left))] pr-[max(1.5rem,env(safe-area-inset-right))] pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]" +
          // The reveal's effects reach past the page, which must not make it scroll.
          (showBoth ? "" : " overflow-clip")
        }
        onMouseDown={(e) => {
          if (!canClose) return;
          // The press's own focus move would run after focus is returned, leaving it on body.
          e.preventDefault();
          onClose();
        }}
      >
        <div
          className="w-full max-w-3xl relative"
          onMouseDown={(e) => {
            e.stopPropagation();
          }}
        >
          {actionErrorMessage && stage !== "error" && (
            <div className="mb-4">
              <InlineNotice
                tone="error"
                message={actionErrorMessage}
                actionLabel={onDismissActionError ? "Dismiss" : undefined}
                onAction={() => {
                  // The button leaves with the notice.
                  scrollerRef.current?.focus({ preventScroll: true });
                  onDismissActionError?.();
                }}
              />
            </div>
          )}

          {showBoth && (
            <div className="mb-4 flex items-center justify-end gap-2">
              {stage === "done" && !awardFollows && (packsRemaining ?? 0) > 0 && (
                <Button size="sm" onClick={() => onOpenNextPack?.()}>
                  Open next ({packsRemaining})
                </Button>
              )}
              <Button
                variant={awardFollows ? "primary" : "secondary"}
                size="sm"
                onClick={onClose}
                disabled={!canClose}
              >
                {awardFollows ? "Continue" : "Close"}
              </Button>
            </div>
          )}

          <div className="flex flex-col items-center pb-4">
            {!showBoth && stage !== "error" && (
              <PackRevealScene
                reveal={reveal}
                masks={masks}
                gift={gift}
                soundReward={soundReward}
                look={look}
                lookBy={lookBy}
                found={found}
                calm={calm}
                onFound={setFound}
                onChoose={onChoose}
                onTorn={onTorn}
                onSkip={onSkip}
                onAdvance={onAdvance}
              />
            )}

            {stage === "error" && (
              <div
                role="alert"
                className="w-full max-w-sm rounded-3xl bg-white/90 p-6 text-center shadow-float"
              >
                <h2 className="text-lg font-semibold text-slate-900">Pack open failed</h2>
                <p className="mt-2 text-sm text-slate-600">
                  {errorMessage ?? "Something went wrong."}
                </p>
                <div className="mt-5 flex items-center justify-center gap-2">
                  {onRetry && (
                    <Button onClick={onRetry} disabled={Boolean(retrying)}>
                      {retrying ? "Retrying…" : "Retry"}
                    </Button>
                  )}
                  <Button variant="secondary" onClick={onClose}>
                    Close
                  </Button>
                </div>
              </div>
            )}

            {showBoth && (
              <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2">
                {masks.map((m, idx) => (
                  // A pack can hold the same mask twice, so position is part of the key.
                  <PackRevealCard
                    key={`${idx}-${m.mask_id}`}
                    item={m}
                    delayMs={idx * 150}
                    alignWithEquip={Boolean(wear) && masks.some(isWearNews)}
                    wear={wear}
                    lesson={
                      stage === "done" && taught?.lesson?.index === idx ? taught.lesson.id : undefined
                    }
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
