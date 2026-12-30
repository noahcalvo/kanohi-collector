import Image from "next/image";
import { useContext, type CSSProperties } from "react";
import { character } from "../../lib/company/cast";
import { EYE_COLORS } from "../../lib/company/eyeColors";
import type { CharacterId } from "../../lib/types";
import { useMaskReady } from "../hooks/useMaskReady";
import { maskImageUrl } from "../lib/preloadImages";
import { maskOffsetPercent, maskPlaced, maskUnplaced } from "./ColoredMask";
import { PlayerEyes } from "./PlayerEyes";

interface HeadArt {
  base: string;
  /** The shape of its eyes, for lighting them. */
  eyes: string;
  /** Cuts anything that isn't an eye out of that picture. */
  onlyEyes?: CSSProperties;
  /** Where the pale middle of the eyes changes from the upper color to the lower one. */
  shade: [string, string];
}

const TOA: HeadArt = {
  base: "/head/base.png",
  eyes: "/head/eyes.png",
  // The picture has the eye stalk above the eyes, as a row of studs.
  onlyEyes: { clipPath: "inset(20% 0 0 0)" },
  shade: ["38%", "48%"],
};
const MATORAN: HeadArt = {
  base: "/matoran-head/base.png",
  eyes: "/matoran-head/eyes.png",
  shade: ["44%", "54%"],
};

/** Yours and a companion's are a Matoran's. The Toa and Turaga have a Toa's. */
const headOf = (wearer: CharacterId) => {
  const { kind } = character(wearer);
  return kind === "toa" || kind === "turaga" ? TOA : MATORAN;
};

/** The pictures of the heads, for loading them before they're needed. */
export const HEAD_IMAGES = [TOA.base, TOA.eyes, MATORAN.base, MATORAN.eyes];

const HUNA = "7";

/**
 * How far a head goes up to look through a mask, in the same pixels as `maskOffset`. Masks
 * are placed for the Toa's head, and a Matoran's eyes sit lower. The Huna is placed for a
 * Matoran's, and sits lower on a Toa's. The head moves and not the mask, so a mask stays in
 * place whoever wears it.
 */
export function headRaise(wearer: CharacterId, maskId: string): number {
  if (headOf(wearer) === MATORAN) return 8;
  return maskId === HUNA ? 4 : 0;
}

/** Moves the box itself: a transform would stop the glow from blending with the mask. */
const raised = (by: number): CSSProperties =>
  by === 0 ? {} : { top: maskOffsetPercent(-by), bottom: maskOffsetPercent(by) };

/** Cuts an element to the shape of a picture. */
function shapeOf(url: string): CSSProperties {
  const image = `url(${url})`;
  return {
    maskImage: image,
    maskSize: "contain",
    maskRepeat: "no-repeat",
    maskPosition: "center",
    WebkitMaskImage: image,
    WebkitMaskSize: "contain",
    WebkitMaskRepeat: "no-repeat",
    WebkitMaskPosition: "center",
  };
}

/** Cuts an element to the shape of the Toa's head. */
export const headShapeStyle = shapeOf(TOA.base);

/** The colors of someone's eyes: the glow for the classes to read, and the pale middle. */
function useEyesOf(wearer: CharacterId) {
  const preference = useContext(PlayerEyes);
  const { center, glow } = wearer === "you" && preference
    ? EYE_COLORS[preference.color]
    : character(wearer).eyes;
  const [from, to] = headOf(wearer).shade;
  return {
    glow: { "--eye-glow": glow } as CSSProperties,
    center: { background: `linear-gradient(${center[0]} ${from}, ${center[1]} ${to})` },
  };
}

/**
 * The head a mask is worn on. The eyes are pale and hot in the middle of a glow in the
 * wearer's color, as plain red would disappear behind a red mask. `hidden` starts it out of
 * sight, for a motion to bring in. `raise` is from `headRaise`.
 */
export function Head({
  hidden = false,
  wearer = "tahu",
  raise = 0,
}: {
  hidden?: boolean;
  wearer?: CharacterId;
  raise?: number;
}) {
  const { glow, center } = useEyesOf(wearer);
  const { base, eyes } = headOf(wearer);
  return (
    <div
      data-part="head"
      aria-hidden="true"
      className="absolute inset-0"
      style={{ ...raised(raise), opacity: hidden ? 0 : 1 }}
    >
      {/* Behind the head, which has holes for them. The glow is on the parent: a mask clips its own. */}
      <div
        data-part="eyes"
        className="absolute inset-0 drop-shadow-eyes"
        style={{ ...glow, opacity: hidden ? 0 : 1 }}
      >
        <div className="h-full w-full" style={{ ...shapeOf(eyes), ...center }} />
      </div>
      <Image
        src={base}
        alt=""
        fill
        unoptimized
        className="object-contain"
        draggable={false}
      />
    </div>
  );
}

/** Clips an element to everywhere but the shape of a picture. */
function everywhereBut(url: string): CSSProperties {
  const image = `url(${url}), linear-gradient(#000, #000)`;
  return {
    maskImage: image,
    maskSize: "contain, cover",
    maskRepeat: "no-repeat",
    maskPosition: "center",
    maskComposite: "exclude",
    WebkitMaskImage: image,
    WebkitMaskSize: "contain, cover",
    WebkitMaskRepeat: "no-repeat",
    WebkitMaskPosition: "center",
    WebkitMaskComposite: "xor",
  };
}

/** A solid mask over the eyes. */
export interface EyeCover {
  maskId: string;
  offsetY: number;
  scale: number;
}

/**
 * The light the eyes throw on the mask or bare head around them. Two layers, as
 * neither works on every color: the blended glow can't show on a pale mask, and the
 * halo is too thin on a dark one. Both sit straight in the box that holds the mask:
 * a layer in between would stop the glow from blending with it.
 *
 * It's drawn over the mask, so pass a solid mask as `cover`: then only the parts of the
 * eyes that its holes leave open give light. Leave it out for one that's see-through.
 * `raise` is the head's own. `answers` adds a third layer, out of sight: the eyes at their
 * brightest, for a tap on the face to bring in (see useFaceTap).
 */
export function EyeLight({
  hidden = false,
  wearer = "tahu",
  raise = 0,
  cover,
  answers = false,
}: {
  hidden?: boolean;
  wearer?: CharacterId;
  raise?: number;
  cover?: EyeCover;
  answers?: boolean;
}) {
  // Until its picture is here, a cover hides nothing. Every color has the same shape, so
  // the gray one is used throughout, and a change of color doesn't load it again.
  const coverReady = useMaskReady(cover?.maskId ?? null);
  const opacity = hidden ? 0 : 1;
  const { glow, center } = useEyesOf(wearer);
  const { eyes: picture, onlyEyes } = headOf(wearer);
  const plain = { background: "rgb(var(--eye-glow))" };

  const eyes = (color: CSSProperties) => {
    const both = (
      <div className="h-full w-full" style={{ ...shapeOf(picture), ...onlyEyes, ...color }} />
    );
    if (!cover) return both;
    // The outer box sits where the mask does, and the inner one back where the eyes are.
    const down = cover.offsetY + raise;
    return (
      <div
        className="h-full w-full"
        style={{
          ...everywhereBut(maskImageUrl(cover.maskId)),
          transform: maskPlaced(down, cover.scale),
          visibility: coverReady ? "visible" : "hidden",
        }}
      >
        <div className="h-full w-full" style={{ transform: maskUnplaced(down, cover.scale) }}>
          {both}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* The halo mustn't tint the eyes. Around a cover they're drawn again on top of it:
          cutting out their whole shape would show that shape on the mask. */}
      <div
        data-part="eye-light"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 drop-shadow-eyes"
        style={{ ...glow, ...raised(raise), ...(cover ? null : everywhereBut(picture)), opacity }}
      >
        {eyes(cover ? center : plain)}
      </div>
      <div
        data-part="eye-light"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 mix-blend-screen blur-[3px]"
        style={{ ...glow, ...raised(raise), opacity }}
      >
        {eyes(plain)}
      </div>
      {/* Not blended, so that it shows on a pale mask as well as on a dark one. */}
      {answers && (
        <div
          data-part="eye-flash"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 drop-shadow-eyes-flash"
          style={{ ...glow, ...raised(raise), opacity: 0 }}
        >
          {eyes({ background: "white" })}
        </div>
      )}
    </>
  );
}
