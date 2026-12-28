import Image from "next/image";
import type { CSSProperties } from "react";
import { useMaskReady } from "../hooks/useMaskReady";
import { maskImageUrl } from "../lib/preloadImages";
import { maskOffset } from "./ColoredMask";

/** The pictures of the head, for loading them before they're needed. */
export const HEAD_IMAGES = ["/head/base.png", "/head/eyes.png"];

const EYE_SHAPE: CSSProperties = {
  maskImage: "url(/head/eyes.png)",
  maskSize: "contain",
  maskRepeat: "no-repeat",
  maskPosition: "center",
  WebkitMaskImage: "url(/head/eyes.png)",
  WebkitMaskSize: "contain",
  WebkitMaskRepeat: "no-repeat",
  WebkitMaskPosition: "center",
};

const EYE_COLOR = "bg-[linear-gradient(#ffd8c4_38%,#ff8a6b_48%)]";

/**
 * The head a mask is worn on. Its eyes are pale and hot in the middle of a red glow:
 * plain red would disappear behind a red mask. `hidden` starts it out of sight, for a
 * motion to bring in.
 */
export function Head({ hidden = false }: { hidden?: boolean }) {
  return (
    <div
      data-part="head"
      aria-hidden="true"
      className="absolute inset-0"
      style={{ opacity: hidden ? 0 : 1 }}
    >
      {/* Behind the head, which has holes for them. The glow is on the parent: a mask clips its own. */}
      <div
        data-part="eyes"
        className="absolute inset-0 drop-shadow-eyes"
        style={{ opacity: hidden ? 0 : 1 }}
      >
        <div className={`h-full w-full ${EYE_COLOR}`} style={EYE_SHAPE} />
      </div>
      <Image
        src="/head/base.png"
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

const AROUND_EYES = everywhereBut("/head/eyes.png");

/** A solid mask over the eyes. */
export interface EyeCover {
  maskId: string;
  offsetY: number;
}

/**
 * The red light the eyes throw on the mask or bare head around them. Two layers, as
 * neither works on every color: the blended glow can't show on a pale mask, and the
 * halo is too thin on a dark one. Both sit straight in the box that holds the mask:
 * a layer in between would stop the glow from blending with it.
 *
 * It's drawn over the mask, so pass a solid mask as `cover`: then only the parts of the
 * eyes that its holes leave open give light. Leave it out for one that's see-through.
 */
export function EyeLight({ hidden = false, cover }: { hidden?: boolean; cover?: EyeCover }) {
  // Until its picture is here, a cover hides nothing. Every color has the same shape, so
  // the gray one is used throughout, and a change of color doesn't load it again.
  const coverReady = useMaskReady(cover?.maskId ?? null);
  const opacity = hidden ? 0 : 1;

  const eyes = (color: string) => {
    // From the eyes only, not the row of studs above them.
    const both = (
      <div className={`h-full w-full [clip-path:inset(20%_0_0_0)] ${color}`} style={EYE_SHAPE} />
    );
    if (!cover) return both;
    // The outer box sits where the mask does, and the inner one back where the eyes are.
    return (
      <div
        className="h-full w-full"
        style={{
          ...everywhereBut(maskImageUrl(cover.maskId)),
          transform: maskOffset(cover.offsetY),
          visibility: coverReady ? "visible" : "hidden",
        }}
      >
        <div className="h-full w-full" style={{ transform: maskOffset(-cover.offsetY) }}>
          {both}
        </div>
      </div>
    );
  };

  return (
    <>
      {/* The halo mustn't redden the eyes. Around a cover they're drawn again on top of it:
          cutting out their whole shape would show that shape on the mask. */}
      <div
        data-part="eye-light"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 drop-shadow-eyes"
        style={{ ...(cover ? null : AROUND_EYES), opacity }}
      >
        {eyes(cover ? EYE_COLOR : "bg-[#ff2a18]")}
      </div>
      <div
        data-part="eye-light"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 mix-blend-screen blur-[3px]"
        style={{ opacity }}
      >
        {eyes("bg-[#ff2a18]")}
      </div>
    </>
  );
}
