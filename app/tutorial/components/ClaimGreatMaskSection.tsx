"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Button } from "@/app/components/Button";
import { ColoredMask } from "@/app/components/ColoredMask";
import { InlineNotice } from "@/app/components/InlineNotice";
import { TypedText } from "@/app/components/TypedText";
import { useFocusTrap } from "@/app/hooks/useFocusTrap";
import { useMaskReady } from "@/app/hooks/useMaskReady";
import { useMoments } from "@/app/hooks/useMoments";
import { useReturnFocus } from "@/app/hooks/useReturnFocus";
import { useScrollLock } from "@/app/hooks/useScrollLock";
import { useTyping } from "@/app/hooks/useTyping";
import { isInteractiveTarget } from "@/app/lib/interactiveTarget";
import {
  getStarterMaskRenderInfo,
  isStarterMaskId,
  type StarterMaskId,
  type StarterMaskRenderInfo,
} from "@/lib/tutorial/starterMasks";

const SIX_MASKS =
  "You try to pick up all six. For a moment, you have a very good hold on five.";
const START_MS = 500;
/** With that line alone, before the masks show. */
const REST = [1200];

function StarterMaskArt({
  info,
  immediate = false,
}: {
  info: StarterMaskRenderInfo;
  /** The picture is already on the page, so show it at once. A lazy one starts out blank. */
  immediate?: boolean;
}) {
  const maskReady = useMaskReady(info.maskId, info.originalColor);
  return (
    // On a layer of its own: Safari squares off the shadow while a mask beside it scales.
    <div className={`h-24 w-24 shrink-0 transform-gpu ${maskReady ? "drop-shadow-art" : ""}`}>
      <ColoredMask
        maskId={info.maskId}
        color={info.originalColor}
        transparent={info.transparent}
        alt=""
        className="h-full w-full"
        priority={immediate}
        decoding={immediate ? "sync" : "async"}
      />
    </div>
  );
}

/** What a mask can do, before anything is decided. */
export function StarterMaskPreview({
  info,
  titleId,
  textId,
}: {
  info: StarterMaskRenderInfo;
  titleId: string;
  textId: string;
}) {
  return (
    <div className="flex items-center gap-4 pr-16 text-left">
      <StarterMaskArt info={info} immediate />
      <div className="min-w-0">
        <h3 id={titleId} className="text-xl font-semibold tracking-tight text-slate-900">
          {info.name}
        </h3>
        <div id={textId} className="mt-1 text-sm leading-relaxed text-pretty">
          <p className="text-slate-600">{info.power}</p>
          <p className="mt-1 text-slate-900">{info.benefit}</p>
        </div>
      </div>
    </div>
  );
}

export function ClaimGreatMaskSection(props: {
  starterMaskIds: readonly string[];
  reviewMode: boolean;
  advancing?: boolean;
  /** A mask was claimed, but the next step hasn't loaded. */
  saved?: boolean;
  /** Resolves to why the claim failed, or null once it is saved. */
  onClaimMask: (maskId: string) => Promise<string | null>;
  onAdvance: () => void;
}) {
  const [selectedMaskId, setSelectedMaskId] = useState<StarterMaskId | null>(
    null,
  );
  /** The dialog is fading out. It keeps its mask until it's gone. */
  const [closing, setClosing] = useState(false);
  const pickButtonRef = useRef<HTMLButtonElement>(null);
  const mountedRef = useRef(true);
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [titleId, textId] = [useId(), useId()];

  // The masks wait until their line has been read.
  const [phase, setPhase] = useState<"typing" | "resting" | "choosing">("typing");
  const [fast, setFast] = useState(false);
  const choosing = phase === "choosing";
  const count = useTyping(SIX_MASKS, {
    typing: phase === "typing",
    fast,
    startMs: START_MS,
    voice: "island",
    onDone: () => setPhase("resting"),
  });
  useMoments(phase === "resting" ? REST : null, fast, () => setPhase("choosing"));
  useEffect(() => {
    if (choosing) return;
    // A press anywhere speeds it up, as on the slides before.
    const onPress = (event: Event) => {
      if (isInteractiveTarget(event.target)) return;
      if (event instanceof KeyboardEvent && ![" ", "Enter", "ArrowRight"].includes(event.key)) return;
      setFast(true);
    };
    window.addEventListener("click", onPress);
    window.addEventListener("keydown", onPress);
    return () => {
      window.removeEventListener("click", onPress);
      window.removeEventListener("keydown", onPress);
    };
  }, [choosing]);

  const selectedInfo = useMemo(() => {
    if (!selectedMaskId) return null;
    return getStarterMaskRenderInfo(selectedMaskId);
  }, [selectedMaskId]);

  // No more choosing: nothing is granted in review, and a saved claim is final.
  const locked = props.reviewMode || Boolean(props.saved);
  const dialogOpen = selectedInfo !== null && !locked && !closing;
  // The section takes focus if the chosen mask can't have it back.
  useReturnFocus(dialogOpen, sectionRef);
  useFocusTrap(dialogRef, dialogOpen);
  useScrollLock(dialogOpen);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (locked) {
      setSelectedMaskId(null);
      setClaiming(false);
    }
  }, [locked]);

  const busy = claiming || Boolean(props.advancing);

  useEffect(() => {
    if (!dialogOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) setClosing(true);
    };
    window.addEventListener("keydown", onKeyDown);
    if (!busy) pickButtonRef.current?.focus({ preventScroll: true });

    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busy, dialogOpen]);

  const closeDialog = () => {
    if (claiming) return;
    setClosing(true);
  };

  return (
    <section
      ref={sectionRef}
      tabIndex={-1}
      className="select-none rounded-3xl text-center focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60"
    >
      <p className="mx-auto max-w-md text-lg leading-loose text-slate-800 text-balance sm:text-xl sm:leading-loose">
        <TypedText text={SIX_MASKS} count={count} />
      </p>

      {/* Opens up under the line, which rises from the middle of the page to make room. */}
      <div
        className={`grid transition-[grid-template-rows] duration-1000 ease-in-out motion-reduce:transition-none ${
          choosing ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
        }`}
      >
        <div
          className={`min-h-0 transition-opacity delay-500 duration-1000 motion-reduce:transition-none ${
            choosing ? "opacity-100" : "invisible overflow-hidden opacity-0"
          }`}
        >
          <h2 className="pt-8 text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl">
            Choose your first Kanohi.
          </h2>
          <p className="mt-1 italic text-slate-600">Its Toa will join you.</p>
          {props.reviewMode ? (
            <div className="mt-1 text-xs text-slate-500">
              Review mode — rewards are not granted.
            </div>
          ) : null}

          <ul className="mt-6 grid grid-cols-2 justify-items-center gap-6 sm:grid-cols-3">
            {props.starterMaskIds.map((maskId) => {
              if (!isStarterMaskId(maskId)) return null;
              const info = getStarterMaskRenderInfo(maskId);
              return (
                <li key={maskId}>
                  <button
                    type="button"
                    aria-label={`Choose ${info.name}`}
                    disabled={busy || locked}
                    onClick={(e) => {
                      // Safari doesn't focus a clicked button; the dialog returns focus here.
                      e.currentTarget.focus({ preventScroll: true });
                      setClaimError(null);
                      setClosing(false);
                      setSelectedMaskId(maskId);
                    }}
                    className={`flex flex-col items-center gap-2 rounded-3xl p-3 transition duration-500 ease-out enabled:hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300 motion-reduce:transform-none motion-reduce:transition-none ${
                      busy ? "opacity-60" : ""
                    }`}
                  >
                    <StarterMaskArt info={info} />
                    <span className="text-sm font-medium text-slate-900">{info.name}</span>
                  </button>
                </li>
              );
            })}
          </ul>

          {props.reviewMode && (
            <Button size="lg" className="mt-8" onClick={props.onAdvance} busy={props.advancing}>
              {props.advancing ? "Continuing…" : "Continue"}
            </Button>
          )}
        </div>
      </div>

      {selectedInfo && !locked && (
        <div
          className={`fixed inset-0 z-dialog overflow-y-auto overscroll-contain bg-slate-200/70 backdrop-blur-sm [animation-duration:333ms] ${
            closing ? "pointer-events-none animate-fade-out" : "animate-reveal-fade"
          }`}
          onAnimationEnd={(e) => {
            if (closing && e.target === e.currentTarget) setSelectedMaskId(null);
          }}
        >
          <div
            className="flex min-h-full items-center justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]"
            onClick={(e) => {
              if (e.target === e.currentTarget) closeDialog();
            }}
          >
            <div
              ref={dialogRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby={titleId}
              aria-describedby={textId}
              className="relative w-full max-w-md rounded-3xl bg-white p-6 shadow-float"
            >
              <Button
                variant="quiet"
                size="sm"
                className="absolute right-3 top-3"
                disabled={claiming}
                onClick={closeDialog}
              >
                Close
              </Button>

              <StarterMaskPreview info={selectedInfo} titleId={titleId} textId={textId} />

              {/* Always present, so a message put into it is announced. */}
              <div aria-live="assertive">
                {claimError && (
                  <div className="mt-4">
                    <InlineNotice tone="error" message={claimError} />
                  </div>
                )}
              </div>

              <Button
                ref={pickButtonRef}
                size="lg"
                className="mt-5 w-full"
                disabled={claiming}
                onClick={async () => {
                  if (claiming) return;
                  setClaiming(true);
                  setClaimError(null);
                  const failure = await props.onClaimMask(selectedInfo.maskId);
                  if (failure && mountedRef.current) {
                    setClaimError(failure);
                    setClaiming(false);
                  }
                  // On success, the parent either moves to the next step, which
                  // unmounts this section, or reports the claim as saved.
                }}
              >
                {claiming ? "Claiming…" : "Pick this mask"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
