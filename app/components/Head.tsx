import Image from "next/image";
import type { CSSProperties } from "react";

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
        <div
          className="h-full w-full bg-[linear-gradient(#ffd8c4_38%,#ff8a6b_48%)]"
          style={EYE_SHAPE}
        />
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

/** Everywhere but the eyes. */
const AROUND_EYES: CSSProperties = {
  maskImage: "url(/head/eyes.png), linear-gradient(#000, #000)",
  maskSize: "contain, cover",
  maskRepeat: "no-repeat",
  maskPosition: "center",
  maskComposite: "exclude",
  WebkitMaskImage: "url(/head/eyes.png), linear-gradient(#000, #000)",
  WebkitMaskSize: "contain, cover",
  WebkitMaskRepeat: "no-repeat",
  WebkitMaskPosition: "center",
  WebkitMaskComposite: "xor",
};

/**
 * The red light the eyes throw on the mask or bare head around them. Two layers, as
 * neither works on every color: the blended glow can't show on a pale mask, and the
 * halo is too thin on a dark one. Both sit straight in the box that holds the mask:
 * a layer in between would stop the glow from blending with it.
 */
export function EyeLight({ hidden = false }: { hidden?: boolean }) {
  const opacity = hidden ? 0 : 1;
  // From the eyes only, not the row of studs above them.
  const eyes = (
    <div className="h-full w-full bg-[#ff2a18] [clip-path:inset(20%_0_0_0)]" style={EYE_SHAPE} />
  );
  return (
    <>
      <div
        data-part="eye-light"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 drop-shadow-eyes"
        style={{ ...AROUND_EYES, opacity }}
      >
        {eyes}
      </div>
      <div
        data-part="eye-light"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 mix-blend-screen blur-[3px]"
        style={{ opacity }}
      >
        {eyes}
      </div>
    </>
  );
}
