"use client";

import Image from "next/image";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { colorToHex } from "../../lib/colors";
import type { Known } from "../../lib/company/choices";
import { beforeGain } from "../../lib/levelGain";
import { FRESH_LINE, guessLine } from "../../lib/lookCopy";
import { packLight } from "../../lib/maskFinish";
import { OPENING_LINE, TEAR_BUTTON, TEAR_LINE, protodermisGain } from "../../lib/revealCopy";
import { revealEffects } from "../../lib/revealEffects";
import { giftFrom } from "../../lib/story/chronicleText";
import { allyFor } from "../../lib/story/milestones";
import type { DrawResultItem, Gift, LookAction, PackLook } from "../../lib/types";
import { useDrag } from "../hooks/useDrag";
import { useMoments } from "../hooks/useMoments";
import { isInteractiveTarget } from "../lib/interactiveTarget";
import { FAST_FORWARD } from "../lib/pace";
import {
  isSkippable,
  isStrayChoice,
  isStrayClick,
  levelUpMoments,
  looksForMe,
  stageMs,
  type PackReveal,
  type Press,
} from "../lib/packReveal";
import { RARITY_STYLES } from "../lib/rarityStyles";
import { DARK_SHAPE, MASK_SHARE } from "../lib/relief/view";
import { createRevealAnimator, type RevealAnimator } from "../lib/revealAnimator";
import { FLASH_FROM } from "../lib/revealMotion";
import { hurryCue, revealCues, type Cue } from "../lib/sound/revealSounds";
import { sound } from "../lib/sound/sound";
import { Button } from "./Button";
import { ColoredMask, maskShapeStyle } from "./ColoredMask";
import { PackLookWords } from "./PackLookWords";
import { NewBadges, PassedOn, RarityPill } from "./PackRevealParts";
import { PackScope, type PackScopeHandle } from "./PackScope";
import { ProtodermisProgressBar } from "./ProtodermisProgressBar";
import { RevealEffects } from "./RevealEffects";
import { SoundScene } from "./SoundScene";

/** A finger that has moved further than this is dragging, not tapping. */
const TAP_PX = 10;

// The parts below start as the closed pack. After that revealAnimator.ts moves them, so what
// it sets must stay the same here from one render to the next.
const HIDDEN: CSSProperties = { opacity: 0 };
const INVISIBLE: CSSProperties = { visibility: "hidden", inset: `${((1 - MASK_SHARE) / 2) * 100}%` };
const CENTERED: CSSProperties = { transform: "translate(-50%, -50%)" };

// The same shadow as drop-shadow-art, whose blurs count double here.
const PACK_SHADOW: CSSProperties = {
  boxShadow: "0 10px 36px rgb(15 23 42 / 0.16), 0 4px 12px rgb(15 23 42 / 0.1)",
};
const BEAM: CSSProperties = {
  opacity: 0,
  filter: "blur(7px)",
  background:
    "linear-gradient(to top, rgb(var(--beam)), rgb(var(--beam) / 0.55) 40%, rgb(var(--beam) / 0))",
};
const SLIT: CSSProperties = {
  opacity: 0,
  filter: "blur(3px)",
  background: "linear-gradient(rgb(var(--beam) / 0.9), #fff 45%, rgb(var(--beam) / 0.9))",
  boxShadow: "0 0 26px 8px rgb(var(--beam))",
};
const SHADE: CSSProperties = {
  opacity: 0,
  background: "radial-gradient(closest-side, rgb(15 23 42 / 0.26), rgb(15 23 42 / 0))",
};
/** A plus with a filled middle, in 3 pixel squares. */
const SPARKLE: CSSProperties = {
  opacity: 0,
  background: [
    "linear-gradient(#fff, #fff) 6px 0 / 3px 15px no-repeat",
    "linear-gradient(#fff, #fff) 0 6px / 15px 3px no-repeat",
    "linear-gradient(#fff, #fff) 3px 3px / 9px 9px no-repeat",
  ].join(", "),
  filter: "drop-shadow(0 0 5px rgb(var(--spark)))",
};

/** One pixel of the drawing, which is 32 wide. The top has 5 rows, and the bottom the last 22. */
const FRAME_X = "3.125%";
const TOP_FRAME = "20%";
const BOTTOM_FRAME = "4.5455%";

/** Colors the pack's black edge, which tears along with the part it's on. */
function PackFrame({ of, color }: { of: "top" | "bottom"; color: string }) {
  const edge = `linear-gradient(${color}, ${color})`;
  const across = of === "top" ? `top / 100% ${TOP_FRAME}` : `bottom / 100% ${BOTTOM_FRAME}`;
  return (
    <div
      data-part="frame"
      className="absolute inset-0"
      style={{
        background: [
          `${edge} left / ${FRAME_X} 100% no-repeat`,
          `${edge} right / ${FRAME_X} 100% no-repeat`,
          `${edge} ${across} no-repeat`,
        ].join(", "),
      }}
    />
  );
}

/** Opening a pack, from its first rock to the last mask in the player's hand. */
export function PackRevealScene({
  reveal,
  masks,
  gift,
  soundReward,
  look,
  lookBy,
  found,
  calm,
  onFound,
  onChoose,
  onTorn,
  onSkip,
  onAdvance,
}: {
  reveal: PackReveal;
  masks: DrawResultItem[];
  /** The crab's pack this is, if it's one. */
  gift?: Gift | null;
  soundReward: boolean;
  /** What an Akaku sees in this pack, whose it is, and how many masks the player has found. */
  look: PackLook | null;
  lookBy: Known | null;
  found: number;
  calm: boolean;
  onFound: (count: number) => void;
  onChoose?: (action: LookAction) => void;
  onTorn: () => void;
  onSkip: () => void;
  onAdvance: () => void;
}) {
  const { stage, index, rarities, choice } = reveal;
  const item = masks[index];
  const shown = stage === "shown" && Boolean(item);

  // Whose light is behind the mask. The last one's fades out as the next mask comes.
  const lit = stage === "turn" || stage === "shown" ? index : stage === "rise" ? index - 1 : -1;
  const litItem = masks[lit];
  const colorMs = stageMs({ ...reveal, stage: "turn", index: lit }) ?? 0;

  const boxRef = useRef<HTMLDivElement>(null);
  const animatorRef = useRef<RevealAnimator | null>(null);
  const scopeRef = useRef<PackScopeHandle>(null);
  const [tearing, setTearing] = useState(false);

  const openPack = () => {
    if (stage !== "sealed" || tearing) return;
    setTearing(true);
    animatorRef.current?.openPack();
  };

  // A press while a level goes up speeds it up, and only the next one goes on.
  const [fastFor, setFastFor] = useState<PackReveal | null>(null);
  const [leveledFor, setLeveledFor] = useState<PackReveal | null>(null);
  const fast = fastFor === reveal;
  const levelUp = shown ? levelUpMoments(item, calm) : null;
  const leveling = levelUp !== null && leveledFor !== reveal;
  useMoments(levelUp, fast, () => setLeveledFor(reveal));
  const goOn = () => {
    if (leveling) setFastFor(reveal);
    else onAdvance();
  };

  const lookForMe = () => scopeRef.current?.lookForMe();

  const stageAt = useRef(0);
  const riseAt = useRef(0);
  useLayoutEffect(() => {
    stageAt.current = performance.now();
    if (stage === "rise") riseAt.current = stageAt.current;
    // Finding a mask changes the words and buttons, like a new stage does.
  }, [reveal, stage, found]);

  // For listeners that outlive a render.
  const latest = useRef({ stage, found, leveling, onTorn, onSkip, goOn, openPack });
  useLayoutEffect(() => {
    latest.current = { stage, found, leveling, onTorn, onSkip, goOn, openPack };
  });

  useEffect(() => {
    if (!boxRef.current) return;
    const animator = createRevealAnimator(boxRef.current, {
      onTear: sound.tearTo,
      onTorn: () => latest.current.onTorn(),
    });
    animatorRef.current = animator;
    return () => animator.dispose();
  }, []);

  useEffect(() => {
    animatorRef.current?.show(reveal, masks, calm);
  }, [reveal, masks, calm]);

  const cuesRef = useRef<{ cue: Cue; stop: () => void }[]>([]);
  useEffect(() => {
    const play = (cue: Cue) => ({ cue, stop: sound.play(cue.name, cue.options) });
    cuesRef.current = revealCues(reveal, item, calm).map(play);
    return () => cuesRef.current.forEach(({ cue, stop }) => cue.stops && stop());
  }, [reveal, item, calm]);

  useEffect(() => {
    if (!fast) return;
    const played = (performance.now() - stageAt.current) / 1000;
    cuesRef.current = cuesRef.current.map((playing) => {
      const cue = hurryCue(playing.cue, played);
      if (!cue) return playing;
      playing.stop();
      return { cue, stop: sound.play(cue.name, cue.options) };
    });
  }, [fast]);

  // A tap anywhere skips the dark shape or speeds up a level, and Space, Enter and the arrows
  // work wherever focus is.
  const pressRef = useRef<Press | null>(null);
  useEffect(() => {
    let start = { x: 0, y: 0 };

    const onPointerDown = (e: PointerEvent) => {
      if (!e.isPrimary || e.button !== 0) return;
      pressRef.current = { downAt: performance.now(), upAt: null };
      start = { x: e.clientX, y: e.clientY };
    };
    const onPointerUp = (e: PointerEvent) => {
      const press = pressRef.current;
      if (!e.isPrimary || !press || press.upAt !== null) return;
      press.upAt = performance.now();
      const tapped = Math.hypot(e.clientX - start.x, e.clientY - start.y) < TAP_PX;
      // Not the swipe that tore the pack, nor the press on Continue that brought up this mask.
      const began = press.downAt >= riseAt.current;
      if (tapped && began && isSkippable(latest.current.stage)) latest.current.onSkip();
      if (tapped && press.downAt >= stageAt.current && latest.current.leveling) {
        latest.current.goOn();
      }
    };
    const onPointerCancel = () => {
      pressRef.current = null;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const now = latest.current;

      if (now.stage === "shown" && e.key.startsWith("Arrow")) {
        // On a screen too short for the dialog, up and down are for scrolling.
        const scroller = boxRef.current?.closest('[role="dialog"]');
        const scrolls = scroller ? scroller.scrollHeight > scroller.clientHeight : false;
        const upOrDown = e.key === "ArrowUp" || e.key === "ArrowDown";
        const onMask = e.target instanceof Element && e.target.matches('[data-part="mask"]');
        if (upOrDown && scrolls && !onMask) return;
        if (animatorRef.current?.nudgeMask(e.key)) e.preventDefault();
        return;
      }

      if (e.key !== " " && e.key !== "Enter") return;
      // A focused button does its own work.
      if (isInteractiveTarget(e.target)) return;
      e.preventDefault();
      // Held down, a key must not run through the whole reveal.
      if (e.repeat) return;
      if (now.stage === "sealed") now.openPack();
      else if (looksForMe(now.stage, now.found)) scopeRef.current?.lookForMe();
      else if (isSkippable(now.stage)) now.onSkip();
      else if (now.stage === "shown" && !isStrayClick(null, stageAt.current, performance.now())) {
        now.goOn();
      }
    };

    window.addEventListener("pointerdown", onPointerDown, true);
    window.addEventListener("pointerup", onPointerUp, true);
    window.addEventListener("pointercancel", onPointerCancel, true);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown, true);
      window.removeEventListener("pointerup", onPointerUp, true);
      window.removeEventListener("pointercancel", onPointerCancel, true);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const swipe = useDrag({
    enabled: stage === "sealed" && !tearing,
    onStart: () => animatorRef.current?.grabPack(),
    // Torn all the way across: no need to let go.
    onMove: (dx) => {
      if (animatorRef.current?.pullPack(dx)) openPack();
    },
    onEnd: () => {
      if (animatorRef.current?.releasePack()) openPack();
    },
  });

  const tilt = useDrag({
    enabled: shown,
    onStart: () => animatorRef.current?.grabMask(),
    onMove: (dx, dy) => animatorRef.current?.dragMask(dx, dy),
    onEnd: () => animatorRef.current?.releaseMask(),
  });

  const from = gift ? giftFrom(gift.key) : null;
  const allies = gift ? allyFor(gift.key) : undefined;
  const frame = allies && colorToHex(allies.toa.color);

  const guess = item && guessLine(choice, item.rarity);
  // The new pack keeps its animation until it's torn, or it would come in again.
  const entrance =
    choice !== "swap"
      ? // Who it's from can be read first.
        `animate-reveal-fade ${from ? "[animation-delay:600ms]" : ""}`
      : stage === "waiting"
        ? "animate-pack-leave motion-reduce:animate-pack-fade"
        : "animate-pack-arrive motion-reduce:animate-reveal-fade";

  const colors = {
    "--beam": RARITY_STYLES[packLight(rarities)].beam,
    "--spark": RARITY_STYLES[item?.rarity ?? "COMMON"].spark,
  } as CSSProperties;

  return (
    // Isolated, so the effects go behind the mask and the words but not behind the page.
    <div className="isolate flex w-full flex-col items-center">
      <div
        ref={boxRef}
        className="relative aspect-square w-[min(88vw,400px,56dvh)] shrink-0 select-none"
        style={colors}
      >
        {soundReward && !tearing && <SoundScene />}
        {from && (stage === "waiting" || stage === "sealed") && !tearing && (
          // It grows upward from the pack, and may be wider than the box on a low screen.
          <div className="absolute bottom-[79%] left-1/2 w-[88vw] max-w-lg -translate-x-1/2">
            <h2 className="animate-reveal-fade text-center font-voya-nui text-[length:min(1.5rem,6.4vw)] leading-tight text-balance">
              {from}
            </h2>
          </div>
        )}
        {litItem && (
          <RevealEffects
            key={lit}
            color={litItem.color}
            effects={revealEffects(litItem)}
            // With the band of light, so they don't give the color away.
            delayMs={calm ? 0 : FLASH_FROM * colorMs}
            leaving={stage === "rise"}
          />
        )}
        <div
          data-part="shade"
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[18%] -bottom-[5%] h-[9%]"
          style={SHADE}
        />

        <div
          data-part="mask"
          {...tilt.handlers}
          role={shown ? "img" : undefined}
          aria-hidden={!shown}
          aria-label={shown ? `${item.name}. Drag, or use the arrow keys, to tilt it.` : undefined}
          tabIndex={shown ? 0 : undefined}
          className={
            "absolute inset-0 rounded-3xl focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-300/60 " +
            (shown ? `touch-none ${tilt.held ? "cursor-grabbing" : "cursor-grab"}` : "")
          }
          style={HIDDEN}
        >
          {/* Stand-ins, for when the relief can't be drawn. A pack can hold the same mask twice. */}
          {masks.map((m, i) => (
            <div
              key={i}
              data-part="still"
              className="pointer-events-none absolute [image-rendering:pixelated]"
              style={INVISIBLE}
            >
              <div
                className="absolute inset-0"
                style={{ ...maskShapeStyle(m.mask_id, m.color), background: DARK_SHAPE }}
              />
              <ColoredMask
                maskId={m.mask_id}
                color={m.color}
                transparent={m.transparent}
                className="h-full w-full"
                alt=""
                priority
              />
            </div>
          ))}
        </div>

        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            data-part="sparkle"
            aria-hidden="true"
            className="pointer-events-none absolute left-0 top-0 h-[15px] w-[15px]"
            style={SPARKLE}
          />
        ))}

        <div
          data-part="pack"
          {...swipe.handlers}
          aria-hidden="true"
          className={
            // Swipes may start a thumb's width outside the pack.
            "absolute left-1/2 top-1/2 aspect-[4/3] w-[66%] touch-pan-y before:absolute before:-inset-11 before:content-[''] " +
            (stage === "sealed"
              ? swipe.held
                ? "cursor-grabbing"
                : "cursor-grab"
              : "pointer-events-none")
          }
          style={CENTERED}
        >
          <div className={`absolute inset-0 ${entrance}`}>
            <div
              data-part="rock"
              className="pointer-events-none absolute inset-0 animate-pack-rock [image-rendering:pixelated] motion-reduce:animate-none"
            >
              {/* Not a drop-shadow on the pack: Safari would cut off the light that leaves it. */}
              <div className="absolute inset-0 top-[15%]" style={PACK_SHADOW} />
              <div data-part="beam" className="absolute inset-x-0 bottom-[79%] h-[120%]" style={BEAM} />
              <Image
                src="/pack/pack-bottom.png"
                alt=""
                width={256}
                height={192}
                priority
                draggable={false}
                className="absolute inset-x-0 top-0 h-auto w-full"
              />
              {frame && (
                <div className="absolute inset-0 top-[8.3333%]">
                  <PackFrame of="bottom" color={frame} />
                </div>
              )}
              <div data-part="slit" className="absolute inset-x-0 top-[15%] h-[12%]" style={SLIT} />
              {/* The top twice: the part still on the pack, and the part that has come away. */}
              {["top-kept", "top-torn"].map((name) => (
                <div key={name} data-part={name} className="absolute inset-x-0 top-0">
                  <Image
                    src="/pack/pack-top.png"
                    alt=""
                    width={256}
                    height={40}
                    priority
                    draggable={false}
                    className="h-auto w-full"
                  />
                  {frame && <PackFrame of="top" color={frame} />}
                </div>
              ))}
              {/* A pack that's swapped away takes its X-rays along. On one that's kept, they fade. */}
              {look && (stage === "look" || stage === "waiting") && (
                <div className={`absolute inset-0 ${choice === "keep" ? "animate-pack-fade" : ""}`}>
                  <PackScope
                    ref={scopeRef}
                    masks={look.masks}
                    calm={calm}
                    done={stage === "waiting"}
                    onFound={onFound}
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* One height for every stage, so the pack and mask never jump. */}
      <div className="mt-4 flex min-h-52 w-full max-w-md flex-col items-center text-center">
        {stage === "waiting" && !from && <p className="text-slate-600">{OPENING_LINE}</p>}
        {stage === "look" && look && (
          <PackLookWords
            look={look}
            by={lookBy}
            found={found}
            onLook={lookForMe}
            onChoose={(action) => {
              if (isStrayChoice(pressRef.current, stageAt.current, performance.now())) return;
              onChoose?.(action);
            }}
          />
        )}
        {stage === "sealed" && (
          <div className={`animate-reveal-fade ${tearing ? "invisible" : ""}`}>
            {choice === "swap" && <p className="mb-2 text-slate-600">{FRESH_LINE}</p>}
            {soundReward || from ? (
              <p className={soundReward ? "mt-10 text-slate-600" : "text-slate-600"}>{TEAR_LINE}</p>
            ) : (
              <h2 className="text-xl font-semibold tracking-tight text-slate-900">{TEAR_LINE}</h2>
            )}
          </div>
        )}
        {isSkippable(stage) && guess && (
          <p
            // The same line through the rise and the guess, from when the mask is out of the pack.
            key={`guess-${index}`}
            className="animate-reveal-fade text-xl text-slate-500"
            style={{ animationDelay: `${0.4 * (stageMs({ ...reveal, stage: "rise" }) ?? 0)}ms` }}
          >
            {guess}
          </p>
        )}
        {shown && <MaskFacts key={index} item={item} fast={fast} />}

        {(stage === "sealed" || shown) && (
          <div className={soundReward ? "mt-7" : "mt-auto pt-4"}>
            {stage === "sealed" && (
              <Button
                variant={soundReward ? "primary" : "secondary"}
                size="lg"
                busy={tearing}
                // Kept while it tears, so the focus on it isn't lost.
                className={`min-w-48 ${tearing ? "opacity-0" : ""}`}
                onClick={openPack}
              >
                {TEAR_BUTTON}
              </Button>
            )}
            {shown && (
              <Button
                size="lg"
                className="min-w-48"
                onClick={() => {
                  if (isStrayClick(pressRef.current, stageAt.current, performance.now())) return;
                  goOn();
                }}
              >
                Continue
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function MaskFacts({ item, fast }: { item: DrawResultItem; fast: boolean }) {
  const before = beforeGain(item);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!fast) return;
    ref.current
      ?.getAnimations({ subtree: true })
      .forEach((animation) => animation.updatePlaybackRate(FAST_FORWARD));
  }, [fast]);

  return (
    <div ref={ref} className="flex w-full animate-reveal-fade flex-col items-center gap-2.5">
      <h2 className="text-2xl font-semibold tracking-tight text-slate-900">{item.name}</h2>
      <RarityPill rarity={item.rarity} />
      <NewBadges item={item} />
      <PassedOn item={item} />
      {before && (
        <div className="w-full max-w-64">
          {/* As of this pull: a second one of the same mask carries on from here. */}
          <ProtodermisProgressBar
            name={item.name}
            level={item.level_after}
            protodermis={item.essence_remaining}
            rarity={item.rarity}
            gain={protodermisGain(item)}
            leveledUp={item.level_after > item.level_before}
            from={before}
          />
        </div>
      )}
    </div>
  );
}
