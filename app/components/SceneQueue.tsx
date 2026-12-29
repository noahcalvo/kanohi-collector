"use client";

import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { ARRIVALS, GATHERING, PATH, joinedLine } from "../../lib/story/text";
import type { CompanyMember, Scene } from "../../lib/types";
import { useArrivalSounds } from "../hooks/useArrivalSounds";
import { useFocusTrap } from "../hooks/useFocusTrap";
import { useFullScreen } from "../hooks/useFullScreen";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { restoreFocus } from "../lib/returnFocus";
import { Button } from "./Button";
import { CharacterHead } from "./CharacterHead";

/** Plays the scenes that wait, one after another, over the whole page. */
export function SceneQueue({
  scene,
  more,
  company,
  fromTheBeach = false,
  onDone,
  onSkip,
  focusAfterRef,
}: {
  scene: Scene | null;
  /** Another one follows. */
  more: boolean;
  company: CompanyMember[];
  /** The player has just left the beach, to meet their very first friend. */
  fromTheBeach?: boolean;
  onDone: () => void;
  /** Ends every scene that waits. */
  onSkip: () => void;
  /** Takes focus when the last one is over, as nothing on the page opened them. */
  focusAfterRef?: RefObject<HTMLElement>;
}) {
  const open = scene !== null;
  // Asked here, as a scene must know from its start.
  const calm = usePrefersReducedMotion();
  useFullScreen(open);
  useEffect(() => {
    if (!open) return;
    const after = focusAfterRef?.current;
    return () => restoreFocus(document.body, after, document);
  }, [open, focusAfterRef]);

  if (!scene) return null;
  return (
    <SceneDialog
      key={scene.characters.join()}
      scene={scene}
      more={more}
      company={company}
      calm={calm}
      fromTheBeach={fromTheBeach}
      onDone={onDone}
      onSkip={onSkip}
    />
  );
}

/** Everything fades in with reduced motion, all at once. */
const CALM = "motion-reduce:animate-reveal-fade motion-reduce:[animation-delay:0ms]";
const MIST =
  "pointer-events-none absolute -top-[6%] z-10 h-[78%] w-[150%] rounded-[50%] bg-[radial-gradient(closest-side,#fff_30%,rgb(255_255_255/0))] motion-reduce:hidden";

function SceneDialog({
  scene,
  more,
  company,
  calm,
  fromTheBeach,
  onDone,
  onSkip,
}: {
  scene: Scene;
  more: boolean;
  company: CompanyMember[];
  /** The player prefers reduced motion. */
  calm: boolean;
  fromTheBeach: boolean;
  onDone: () => void;
  onSkip: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);
  const [pathId, textId] = [useId(), useId()];
  // Moving until it ends by itself, or a press ends it.
  const [moving, setMoving] = useState(true);
  useArrivalSounds(moving, calm);
  useFocusTrap(dialogRef, true);

  // The button is out of sight at first, but Enter on it already works.
  useEffect(() => {
    continueRef.current?.focus({ preventScroll: true });
  }, []);

  const people = scene.characters.map((id) => company.find((m) => m.character === id));
  const advance = () => (moving ? setMoving(false) : onDone());
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") advance();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const play = (motion: string) => (moving ? `${motion} ${CALM}` : "");
  const [first] = scene.characters;
  const alone = people.length === 1;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      // They say who they are themselves, further down.
      aria-label="Someone in the mist"
      aria-describedby={fromTheBeach ? `${pathId} ${textId}` : textId}
      // Anywhere will do, and so will Enter on the button: both end up here.
      onClick={advance}
      className="fixed inset-0 z-dialog h-[100dvh] overflow-y-auto overflow-x-hidden overscroll-contain bg-gradient-to-b from-[#e7f2fa] via-[#d8e7f1] to-[#eef5f9] text-slate-900"
    >
      <div className="relative flex min-h-full flex-col items-center justify-center overflow-clip px-7 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] text-center">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(70%_45%_at_50%_34%,#fff,rgb(255_255_255/0))]"
        />
        {moving && (
          <>
            <div aria-hidden="true" className={`${MIST} -left-[60%] animate-mist-left`} />
            <div aria-hidden="true" className={`${MIST} -right-[60%] animate-mist-right`} />
          </>
        )}

        {fromTheBeach && (
          <p
            id={pathId}
            className={`relative z-20 mb-6 max-w-[32ch] text-[17px] leading-relaxed text-slate-800 text-balance ${play(
              "animate-reveal-fade",
            )}`}
          >
            {PATH}
          </p>
        )}

        <div
          className={`relative ${alone ? "w-48" : "flex w-full max-w-md flex-wrap justify-center gap-2"} ${play(
            "animate-step-out [&_[data-part=eye-light]]:animate-eyes-on [&_[data-part=eyes]]:animate-eyes-on motion-reduce:[&_[data-part=eye-light]]:animate-none motion-reduce:[&_[data-part=eyes]]:animate-none",
          )}`}
        >
          {people.map(
            (member) =>
              member && (
                <div key={member.character} className={alone ? "" : "w-[22%]"}>
                  <CharacterHead character={member.character} worn={member.worn} size="fill" />
                </div>
              ),
          )}
        </div>

        <p
          id={textId}
          className={`relative mt-6 max-w-[32ch] text-[17px] leading-relaxed text-slate-800 text-pretty ${play(
            "animate-reveal-fade [animation-delay:3200ms]",
          )}`}
        >
          {alone && first !== "you" ? ARRIVALS[first] : GATHERING}
        </p>
        <h2
          aria-hidden="true"
          className={`relative mt-5 font-voya-nui text-2xl leading-tight text-balance ${play(
            "animate-reveal-fade [animation-delay:4400ms]",
          )}`}
        >
          {joinedLine(scene.characters)}
        </h2>
        {/* The same words for a screen reader, once they show and not before. */}
        <p role="status" className="sr-only">
          {!moving && joinedLine(scene.characters)}
        </p>
        <div
          className={`relative mt-5 flex flex-col items-center gap-1 ${play(
            "animate-reveal-fade [animation-delay:5200ms]",
          )}`}
          onAnimationEnd={(event) => {
            if (event.target === event.currentTarget) setMoving(false);
          }}
        >
          <Button ref={continueRef}>Continue</Button>
          {more && (
            <Button
              variant="quiet"
              size="sm"
              onClick={(event) => {
                event.stopPropagation();
                onSkip();
              }}
            >
              Skip
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
