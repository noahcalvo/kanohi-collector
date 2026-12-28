"use client";

import type { EquipMotion } from "../hooks/useEquipMotion";
import { useMaskReady } from "../hooks/useMaskReady";
import { ColoredMask, maskShapeStyle } from "./ColoredMask";
import { EyeLight, Head } from "./Head";

const SIZES = {
  sm: "w-20 h-20 md:w-24 md:h-24",
  md: "w-28 h-28 md:w-32 md:h-32",
  lg: "w-32 h-32",
};

/** Mask offsets are in pixels of a 128 pixel picture, so a head fits its mask at any size. */
export const maskOffset = (offsetY: number) => `translateY(${(offsetY / 128) * 100}%)`;

export function HeroImage({
  maskId,
  alt,
  size = "md",
  color,
  transparent,
  maskOffsetY = 0,
  showBaseHead = false,
  motion,
  priority,
}: {
  maskId: string;
  alt: string;
  size?: keyof typeof SIZES;
  color: string;
  transparent?: boolean;
  maskOffsetY?: number;
  showBaseHead?: boolean; // Whether to show the base head underneath the mask
  /** Puts the mask on a head when it's equipped, see useEquipMotion. */
  motion?: EquipMotion;
  priority?: boolean;
}) {
  const maskReady = useMaskReady(maskId, color);
  const onHead = showBaseHead || motion?.active;
  // The motion fades these in, so they start out of sight.
  const hidden = !showBaseHead;

  return (
    <div
      ref={motion?.boxRef}
      className={`relative ${SIZES[size]} ${maskReady ? "drop-shadow-art" : ""}`}
      style={{
        transform: "translateZ(0)",
        willChange: "transform",
        backfaceVisibility: "hidden",
      }}
    >
      {onHead && <Head hidden={hidden} />}
      <div className="absolute inset-0 z-10" style={{ transform: maskOffset(maskOffsetY) }}>
        <div data-part="mask" className="relative h-full w-full">
          <ColoredMask
            maskId={maskId}
            color={color}
            className="w-full h-full"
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
      {onHead && <EyeLight hidden={hidden} />}
    </div>
  );
}
