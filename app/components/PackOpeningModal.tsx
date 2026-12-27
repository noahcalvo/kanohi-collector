"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import {
  OPENING_LINE,
  packSummaryAnnouncement,
  revealAnnouncement,
} from "../../lib/revealCopy";
import type { EquipSlot, OpenResult } from "../../lib/types";
import { useFocusTrap } from "../hooks/useFocusTrap";
import { isInteractiveTarget } from "../lib/interactiveTarget";
import { Button } from "./Button";
import { InlineNotice } from "./InlineNotice";
import { PackRevealCard } from "./PackRevealCard";
import { PackRevealStage } from "./PackRevealStage";

// The app's page colour, for the root background and the browser's own chrome.
const PAGE_COLOR = "#f8fafc";

export type PackOverlayStage =
  | "idle"
  | "waiting"
  | "revealing_first"
  | "revealing_second"
  | "revealing_both"
  | "done"
  | "error";

export function PackOpeningModal(props: {
  open: boolean;
  stage: PackOverlayStage;
  results: OpenResult | null;
  packsRemaining?: number;
  errorMessage?: string | null;
  actionErrorMessage?: string | null;
  onDismissActionError?: () => void;
  onRetry?: () => void;
  retrying?: boolean;
  onEquip?: (
    maskId: string,
    slot: EquipSlot,
    color?: string,
    transparent?: boolean
  ) => void;
  equipping?: string | null;
  onClose: () => void;
  onOpenNextPack?: () => void;
  onAdvance?: () => void;
  currentToaEquipped?: {
    maskId: string;
    name: string;
    color?: string;
    transparent?: boolean;
  } | null;
  currentTuragaEquipped?: {
    maskId: string;
    name: string;
    color?: string;
    transparent?: boolean;
  } | null;
}) {
  const {
    open,
    stage,
    results,
    packsRemaining,
    errorMessage,
    actionErrorMessage,
    onDismissActionError,
    onRetry,
    retrying,
    onEquip,
    equipping,
    onClose,
    onOpenNextPack,
    onAdvance,
    currentToaEquipped,
    currentTuragaEquipped,
  } = props;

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

  const canClose = stage === "done" || stage === "error";

  useEffect(() => {
    if (!open || !canClose) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, canClose, onClose]);

  useEffect(() => {
    if (!open) return;

    const body = document.body;
    const html = document.documentElement;

    const themeMeta = document.querySelector<HTMLMetaElement>(
      'meta[name="theme-color"]'
    );
    const hadThemeMeta = Boolean(themeMeta);
    const metaEl = themeMeta ?? document.createElement("meta");
    const prevThemeColor = metaEl.getAttribute("content");

    const prevBodyOverflow = body.style.overflow;
    const prevBodyPosition = body.style.position;
    const prevBodyTop = body.style.top;
    const prevBodyWidth = body.style.width;
    const prevBodyPaddingRight = body.style.paddingRight;
    const prevHtmlOverflow = html.style.overflow;
    const prevBodyBackgroundColor = body.style.backgroundColor;
    const prevHtmlBackgroundColor = html.style.backgroundColor;

    const scrollY = window.scrollY;
    const scrollbarWidth = window.innerWidth - html.clientWidth;

    // Prevent background scroll (including iOS overscroll) while the modal is open.
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    body.style.position = "fixed";
    body.style.top = `-${scrollY}px`;
    body.style.width = "100%";

    // iOS (especially standalone/black-translucent) can show the underlying page
    // behind the dynamic island/status bar. Force the root background + theme-color
    // to the page colour while the modal is open.
    html.style.backgroundColor = PAGE_COLOR;
    body.style.backgroundColor = PAGE_COLOR;
    if (!hadThemeMeta) {
      metaEl.setAttribute("name", "theme-color");
      document.head.appendChild(metaEl);
    }
    metaEl.setAttribute("content", PAGE_COLOR);

    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }

    return () => {
      html.style.overflow = prevHtmlOverflow;
      body.style.overflow = prevBodyOverflow;
      body.style.position = prevBodyPosition;
      body.style.top = prevBodyTop;
      body.style.width = prevBodyWidth;
      body.style.paddingRight = prevBodyPaddingRight;
      body.style.backgroundColor = prevBodyBackgroundColor;
      html.style.backgroundColor = prevHtmlBackgroundColor;

      if (hadThemeMeta) {
        if (prevThemeColor == null) metaEl.removeAttribute("content");
        else metaEl.setAttribute("content", prevThemeColor);
      } else {
        metaEl.remove();
      }

      window.scrollTo(0, scrollY);
    };
  }, [open]);

  const showBoth = stage === "revealing_both" || stage === "done";
  const revealIndex =
    stage === "revealing_first" ? 0 : stage === "revealing_second" ? 1 : null;
  const revealed = revealIndex === null ? null : results?.masks[revealIndex] ?? null;
  const opening = stage === "idle" || stage === "waiting";

  let announcement = "";
  if (open && opening) announcement = OPENING_LINE;
  else if (open && revealed && results) {
    announcement = revealAnnouncement(revealed, (revealIndex ?? 0) + 1, results.masks.length);
  } else if (open && showBoth && results) {
    announcement = packSummaryAnnouncement(results.masks);
  }

  // Filled a moment after the region appears: screen readers miss text it is born with.
  const [announced, setAnnounced] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setAnnounced(announcement), 100);
    return () => clearTimeout(timer);
  }, [announcement]);

  // Space only advances the reveal. A focused control keeps its own Space, and
  // nothing here closes the dialog or spends another pack.
  useEffect(() => {
    if (!open) return;

    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== " " && e.key !== "Spacebar") return;
      if (isInteractiveTarget(e.target)) return;
      if (stage !== "revealing_first" && stage !== "revealing_second") return;
      e.preventDefault();
      onAdvance?.();
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, stage, onAdvance]);

  if (!open) return null;

  return (
    <div
      ref={scrollerRef}
      className="fixed inset-0 z-dialog h-[100dvh] overflow-y-auto overflow-x-hidden overscroll-contain bg-gradient-to-br from-slate-50 via-sky-50 to-slate-100 text-slate-900 focus:outline-none"
      tabIndex={-1}
      role="dialog"
      aria-modal="true"
      aria-label="Pack opening"
    >
      {/* Stays mounted, so each new stage is a change screen readers hear. */}
      <p className="sr-only" role="status">
        {announced}
      </p>

      <div
        className="flex min-h-full items-center justify-center px-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]"
        onMouseDown={(e) => {
          // With the equip popup open, this press is for the popup.
          if (!canClose || scrollerRef.current?.querySelector("[data-equip-popup]")) return;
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
              {stage === "done" && (packsRemaining ?? 0) > 0 && (
                <Button size="sm" onClick={() => onOpenNextPack?.()}>
                  Open next ({packsRemaining})
                </Button>
              )}
              <Button variant="secondary" size="sm" onClick={onClose} disabled={!canClose}>
                Close
              </Button>
            </div>
          )}

          <div className="flex flex-col items-center pb-4">
            {opening && (
              <div className="flex animate-reveal-fade flex-col items-center">
                <Image
                  src="/pack/pack.png"
                  alt=""
                  width={256}
                  height={192}
                  priority
                  className="h-auto w-52 drop-shadow-art"
                />
                <p className="mt-6 text-slate-600">{OPENING_LINE}</p>
              </div>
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

            {revealed && (
              <PackRevealStage key={stage} item={revealed} onAdvance={onAdvance} />
            )}

            {showBoth && (
              <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2">
                {results?.masks.map((m, idx) => (
                  // A pack can hold the same mask twice, so position is part of the key.
                  <PackRevealCard
                    key={`${idx}-${m.mask_id}`}
                    item={m}
                    delayMs={idx * 150}
                    alignWithEquip={Boolean(onEquip) && results.masks.some((x) => x.is_new)}
                    onEquip={onEquip}
                    equipping={equipping}
                    currentToaEquipped={currentToaEquipped}
                    currentTuragaEquipped={currentTuragaEquipped}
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
