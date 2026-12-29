import Image from "next/image";
import React, { memo } from "react";
import { maskImageUrl } from "../lib/preloadImages";

interface ColoredMaskProps {
  maskId: string;
  color?: string;
  className?: string;
  alt?: string;
  transparent?: boolean;
  style?: React.CSSProperties;
  priority?: boolean;
  /** "sync" shows a picture that's already loaded in the first frame, with no blank before it. */
  decoding?: "sync" | "async";
}

/** Mask offsets are in pixels of a 128 pixel picture, so a head fits its mask at any size. */
export const maskOffsetPercent = (offsetY: number) => `${(offsetY / 128) * 100}%`;
export const maskOffset = (offsetY: number) => `translateY(${maskOffsetPercent(offsetY)})`;

/** Where a mask goes on a head, and how large. `maskUnplaced` undoes it for what's inside. */
export const maskPlaced = (offsetY: number, scale: number) =>
  scale === 1 ? maskOffset(offsetY) : `${maskOffset(offsetY)} scale(${scale})`;
export const maskUnplaced = (offsetY: number, scale: number) =>
  scale === 1 ? maskOffset(-offsetY) : `scale(${1 / scale}) ${maskOffset(-offsetY)}`;

/** Clips an element to the shape of a mask. Pass a color if that picture is already loaded. */
export function maskShapeStyle(maskId: string, color?: string): React.CSSProperties {
  const url = `url(${maskImageUrl(maskId, color)})`;
  return {
    WebkitMaskImage: url,
    WebkitMaskSize: "contain",
    WebkitMaskRepeat: "no-repeat",
    WebkitMaskPosition: "center",
    maskImage: url,
    maskSize: "contain",
    maskRepeat: "no-repeat",
    maskPosition: "center",
  };
}

/**
 * A mask in one of its colors. The pictures are made from the drawings in art/masks.
 * Memoized for better performance when re-rendering with same props.
 */
export const ColoredMask = memo(function ColoredMask({
  maskId,
  color = "standard", // Default grey
  className = "",
  alt = "Mask",
  transparent = false,
  style,
  priority = false,
  decoding = "async",
}: ColoredMaskProps) {
  return (
    <div className={`relative ${className}`} style={{ opacity: transparent ? 0.8 : 1, ...style }}>
      <Image
        src={maskImageUrl(maskId, color)}
        alt={alt}
        fill
        unoptimized
        className="object-contain"
        draggable={false}
        priority={priority}
        decoding={decoding}
        loading={priority ? undefined : "lazy"}
      />
    </div>
  );
});
