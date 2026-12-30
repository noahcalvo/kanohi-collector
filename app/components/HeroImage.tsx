"use client";

import { OLD_MASK } from "../../lib/company/cast";
import { masks } from "../../lib/staticData";
import type { CharacterId } from "../../lib/types";
import type { EquipMotion } from "../hooks/useEquipMotion";
import { useMaskReady } from "../hooks/useMaskReady";
import { ColoredMask, maskPlaced, maskShapeStyle } from "./ColoredMask";
import { EyeLight, Head, headRaise } from "./Head";

const SIZES = {
  xs: "h-14 w-14 shrink-0",
  sm: "w-20 h-20 md:w-24 md:h-24",
  md: "w-28 h-28 md:w-32 md:h-32",
  lg: "w-32 h-32",
  xl: "h-36 w-36",
  /** As wide as the box it's in. */
  fill: "w-full aspect-square",
};
export type HeroSize = keyof typeof SIZES;

/** Periwinkle is a bright blue, but your old mask has been through a lot. */
export const OLD_MASK_LOOK = "saturate-[.45] brightness-[1.12] contrast-[.9]";

export function HeroImage({
  maskId,
  alt,
  size = "md",
  color,
  transparent,
  maskOffsetY = 0,
  showBaseHead = false,
  wearer,
  motion,
  bare = false,
  answers = false,
  priority,
}: {
  maskId: string;
  alt: string;
  size?: HeroSize;
  color: string;
  transparent?: boolean;
  maskOffsetY?: number;
  showBaseHead?: boolean; // Whether to show the base head underneath the mask
  /** Whose head it is, if there's one. Tahu's if left out. */
  wearer?: CharacterId;
  /** Puts the mask on a head when it's equipped, see useEquipMotion. */
  motion?: EquipMotion;
  /** The mask isn't on yet: `motion` will bring it. */
  bare?: boolean;
  /** Its eyes can flash, for a face that answers a tap. */
  answers?: boolean;
  priority?: boolean;
}) {
  const maskReady = useMaskReady(maskId, color);
  const onHead = showBaseHead || motion?.active;
  // The motion fades these in, so they start out of sight.
  const hidden = !showBaseHead;
  const raise = wearer ? headRaise(wearer, maskId) : 0;
  const scale = masks.find((m) => m.mask_id === maskId)?.maskScale ?? 1;
  const old = maskId === OLD_MASK.mask_id && color === OLD_MASK.color;

  return (
    <div
      ref={motion?.boxRef}
      className={`relative ${SIZES[size]} ${maskReady ? "drop-shadow-art-near" : ""}`}
      style={{
        transform: "translateZ(0)",
        willChange: "transform",
        backfaceVisibility: "hidden",
      }}
    >
      {/* Safari can't keep two shadows in one filter while the eyes inside it are animated. */}
      <div className={`relative h-full w-full ${maskReady ? "drop-shadow-art-far" : ""}`}>
        {onHead && <Head hidden={hidden} wearer={wearer} raise={raise} />}
        <div className="absolute inset-0 z-10" style={{ transform: maskPlaced(maskOffsetY, scale) }}>
          <div
            data-part="mask"
            className="relative h-full w-full"
            style={bare ? { opacity: 0 } : undefined}
          >
            <ColoredMask
              maskId={maskId}
              color={color}
              className={`w-full h-full ${old ? OLD_MASK_LOOK : ""}`}
              alt={alt}
              transparent={transparent}
              priority={priority}
            />
            {motion?.active && (
              <canvas
                data-part="band"
                aria-hidden="true"
                width={32}
                height={32}
                className="pointer-events-none absolute inset-0 h-full w-full [image-rendering:pixelated]"
                style={maskShapeStyle(maskId, color)}
              />
            )}
          </div>
        </div>
        {onHead && (
          <EyeLight
            hidden={hidden}
            wearer={wearer}
            raise={raise}
            cover={transparent || bare ? undefined : { maskId, offsetY: maskOffsetY, scale }}
            answers={answers}
          />
        )}
      </div>
    </div>
  );
}
