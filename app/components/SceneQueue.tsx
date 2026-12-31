"use client";

import { useEffect, useId, useRef, useState, type RefObject } from "react";
import { character } from "../../lib/company/cast";
import { LITTLE_SHOP } from "../../lib/favorites";
import { NAMING_DAY, isMemory } from "../../lib/story/memories";
import { allyFor } from "../../lib/story/milestones";
import { ARRIVALS, GATHERING, joinedLine } from "../../lib/story/text";
import type { CompanyMember, Scene } from "../../lib/types";
import { useArrivalSounds } from "../hooks/useArrivalSounds";
import { useFocusTrap } from "../hooks/useFocusTrap";
import { useFullScreen } from "../hooks/useFullScreen";
import { useMoments } from "../hooks/useMoments";
import { usePrefersReducedMotion } from "../hooks/usePrefersReducedMotion";
import { useTyping } from "../hooks/useTyping";
import { FAST_FORWARD } from "../lib/pace";
import { restoreFocus } from "../lib/returnFocus";
import { sound } from "../lib/sound/sound";
import { AllyScene } from "./AllyScene";
import { Button } from "./Button";
import { CharacterHead } from "./CharacterHead";
import { FerryScene } from "./FerryScene";
import { FirstFriend } from "./FirstFriend";
import { LittleShop, type Shop } from "./LittleShop";
import { MemoryScene } from "./MemoryScene";
import { NamingDay } from "./NamingDay";
import { CALM } from "./ScenePage";
import { ShrineScene } from "./ShrineScene";
import { TypedText } from "./TypedText";
import { WalkIn } from "./WalkIn";

/** Plays the scenes that wait, one after another, over the whole page. */
export function SceneQueue({
  scene,
  more,
  company,
  fromTheBeach = false,
  typed = false,
  appoints = true,
  shop,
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
  /** The words are typed, and what follows waits for them, as everywhere in the tutorial. */
  typed?: boolean;
  /** The first crossing makes the player the Chronicler, unless they were already. */
  appoints?: boolean;
  /** For choosing favorites in The little shop. Without it that's a memory like the others. */
  shop?: Shop;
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
  const [key] = scene.keys;
  const page = { more, onDone, onSkip };
  const allies = scene.kind === "ally" ? allyFor(key) : undefined;
  if (allies) return <AllyScene key={key} allies={allies} calm={calm} {...page} />;
  if (scene.kind === "ferry") {
    return <FerryScene key={key} sceneKey={key} company={company} appoints={appoints} {...page} />;
  }
  if (scene.kind === "shrine") return <ShrineScene key={key} {...page} />;
  if (scene.kind === "memory" && isMemory(key)) {
    if (key === NAMING_DAY) return <NamingDay key={key} calm={calm} {...page} />;
    if (key === LITTLE_SHOP && shop) return <LittleShop key={key} calm={calm} {...shop} {...page} />;
    return <MemoryScene key={key} sceneKey={key} calm={calm} {...page} />;
  }
  return (
    <SceneDialog
      key={scene.characters.join()}
      scene={scene}
      more={more}
      company={company}
      calm={calm}
      fromTheBeach={fromTheBeach}
      typed={typed}
      onDone={onDone}
      onSkip={onSkip}
    />
  );
}

/** Once their eyes are on. */
const TEXT_AT_MS = 3200;

const EYES_ON =
  "[&_[data-part=eye-light]]:animate-eyes-on [&_[data-part=eyes]]:animate-eyes-on motion-reduce:[&_[data-part=eye-light]]:animate-none motion-reduce:[&_[data-part=eyes]]:animate-none";

/** With the last words, before the first friend's mask comes. With reduced motion the words are just there. */
const MASK_AFTER = [900];
const MASK_AFTER_CALM = [2400];

const MIST =
  "pointer-events-none absolute -top-[6%] z-10 h-[78%] w-[150%] rounded-[50%] bg-[radial-gradient(closest-side,#fff_30%,rgb(255_255_255/0))] motion-reduce:hidden";

function SceneDialog({
  scene,
  more,
  company,
  calm,
  fromTheBeach,
  typed,
  onDone,
  onSkip,
}: {
  scene: Scene;
  more: boolean;
  company: CompanyMember[];
  /** The player prefers reduced motion. */
  calm: boolean;
  fromTheBeach: boolean;
  typed: boolean;
  onDone: () => void;
  onSkip: () => void;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const continueRef = useRef<HTMLButtonElement>(null);
  const textId = useId();
  const [walking, setWalking] = useState(fromTheBeach);
  // Read once: it's about how this one began.
  const [walked] = useState(fromTheBeach);
  // Moving until Continue is there. A press before that speeds up the rest.
  const [moving, setMoving] = useState(true);
  const [fast, setFast] = useState(false);
  useArrivalSounds(moving && !walking, calm, fast);
  useFocusTrap(dialogRef, true);

  // The button is out of sight at first, but Enter on it already works.
  useEffect(() => {
    (walking ? dialogRef : continueRef).current?.focus({ preventScroll: true });
  }, [walking]);

  const people = scene.characters.map((id) => company.find((m) => m.character === id));
  const advance = () => {
    // On the way there, a press is the walk's.
    if (walking) return;
    if (!moving) {
      onDone();
      return;
    }
    setFast(true);
    // A press beside the button took the focus from it.
    continueRef.current?.focus({ preventScroll: true });
  };
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!event.repeat && ["Escape", "ArrowRight"].includes(event.key)) advance();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const play = (motion: string) => (moving ? `${motion} ${CALM}` : "");
  const [first] = scene.characters;
  const alone = people.length === 1;
  const text = alone && first !== "you" ? ARRIVALS[first] : GATHERING;

  const [told, setTold] = useState(false);
  const count = useTyping(text, {
    typing: typed && !walking && !told,
    fast,
    startMs: calm ? 0 : TEXT_AT_MS,
    voice: "island",
    onDone: () => setTold(true),
  });

  // The first friend comes without a mask. The one the player chose goes on them with the words
  // that say who has joined.
  const friend = walked && typed && alone && first !== "you" ? people[0] : undefined;
  const maskless = Boolean(friend?.worn);
  const [masked, setMasked] = useState(false);
  useMoments(maskless && told ? (calm ? MASK_AFTER_CALM : MASK_AFTER) : null, fast, () =>
    setMasked(true),
  );

  // The animations that run now, and the ones that only start once the words or the mask are there.
  useEffect(() => {
    if (!fast) return;
    dialogRef.current
      ?.getAnimations({ subtree: true })
      .forEach((animation) => animation.updatePlaybackRate(FAST_FORWARD));
  }, [fast, masked, told]);
  /** What comes after the words: at a set time, once they've been typed and read, or with the mask. */
  const after = (atSetTime: string, onceTold: string, withMask: string) => {
    if (!typed) return play(atSetTime);
    if (maskless) return !masked ? "opacity-0" : play(withMask);
    return !told ? "opacity-0" : play(onceTold);
  };

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      // They say who they are themselves, further down.
      aria-label="Someone in the mist"
      aria-describedby={walking ? undefined : textId}
      tabIndex={-1}
      // Anywhere will do, and so will Enter on the button: both end up here.
      onClick={advance}
      className={`fixed inset-0 z-dialog h-[100dvh] overflow-y-auto overflow-x-hidden overscroll-contain bg-gradient-to-b from-[#e7f2fa] via-[#d8e7f1] to-[#eef5f9] text-slate-900 focus:outline-none ${
        walked ? "animate-reveal-fade [animation-duration:1400ms]" : ""
      }`}
    >
      <div className="relative flex min-h-full flex-col items-center justify-center overflow-clip px-7 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.5rem,env(safe-area-inset-top))] text-center">
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-[radial-gradient(70%_45%_at_50%_34%,#fff,rgb(255_255_255/0))]"
        />
        {moving && (
          <>
            <div aria-hidden="true" className={`${MIST} -left-[60%] ${walking ? "" : "animate-mist-left"}`} />
            <div aria-hidden="true" className={`${MIST} -right-[60%] ${walking ? "" : "animate-mist-right"}`} />
          </>
        )}

        {walking ? (
          <WalkIn
            region={alone ? character(first).region : null}
            onArrive={() => setWalking(false)}
          />
        ) : (
          <>
            <div
              className={`relative ${alone ? "w-48" : "flex w-full max-w-md flex-wrap justify-center gap-2"} ${play(
                // Once a mask comes, it's the mask that puts the eyes out and on again.
                `animate-step-out ${masked ? "" : EYES_ON}`,
              )}`}
            >
              {people.map(
                (member) =>
                  member && (
                    <div key={member.character} className={alone ? "" : "w-[22%]"}>
                      {maskless && member.worn ? (
                        <FirstFriend
                          character={member.character}
                          worn={member.worn}
                          masked={masked}
                          fast={fast}
                        />
                      ) : (
                        <CharacterHead character={member.character} worn={member.worn} size="fill" />
                      )}
                    </div>
                  ),
              )}
            </div>

            <p
              id={textId}
              className={`relative mt-6 max-w-[32ch] text-[17px] leading-relaxed text-slate-800 text-pretty ${typed ? "" : play("animate-reveal-fade [animation-delay:3200ms]")}`}
            >
              <TypedText text={text} count={count} />
            </p>
            <h2
              aria-hidden="true"
              // As the name starts to show, whatever the pace.
              onAnimationStart={() => sound.play("newRare")}
              className={`relative mt-5 font-voya-nui text-2xl leading-tight text-balance ${after(
                "animate-reveal-fade [animation-delay:4400ms]",
                "animate-reveal-fade [animation-delay:900ms]",
                "animate-reveal-fade [animation-delay:350ms]",
              )}`}
            >
              {joinedLine(scene.characters)}
            </h2>
            {/* The same words for a screen reader, once they show and not before. */}
            <p role="status" className="sr-only">
              {!moving && joinedLine(scene.characters)}
            </p>
            <div
              className={`relative mt-5 flex flex-col items-center gap-1 ${after(
                "animate-reveal-fade [animation-delay:5200ms]",
                "animate-reveal-fade [animation-delay:2100ms]",
                "animate-reveal-fade [animation-delay:1900ms]",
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
          </>
        )}
      </div>
    </div>
  );
}
