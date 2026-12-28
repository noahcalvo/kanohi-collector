"use client";

import Image from "next/image";
import { useMaskReady } from "../hooks/useMaskReady";
import { ColoredMask } from "./ColoredMask";

export function HeroImage({
  maskId,
  alt,
  size = "md",
  color,
  transparent,
  maskOffsetY = 0,
  showBaseHead = false,
}: {
  maskId: string;
  alt: string;
  size?: "sm" | "md";
  color: string;
  transparent?: boolean;
  maskOffsetY?: number; // Vertical offset in pixels for mask positioning
  showBaseHead?: boolean; // Whether to show the base head underneath the mask
}) {
  const maskReady = useMaskReady(maskId, color);
  const sizeClass =
    size === "sm" ? "w-20 h-20 md:w-24 md:h-24" : "w-28 h-28 md:w-32 md:h-32";
  const dimensions = size === "sm" ? 96 : 128;

  return (
    <div
      className={`relative ${sizeClass} ${maskReady ? "drop-shadow-art" : ""}`}
      style={{
        transform: "translateZ(0)",
        willChange: "transform",
        backfaceVisibility: "hidden",
      }}
    >
      {showBaseHead && (
        <>
          {/* Layer 1: Eyes with color - bottom */}
          <div
            className="absolute inset-0 z-0"
            style={{
              backgroundColor: "#FF0000",
              maskImage: "url(/head/eyes.png)",
              maskSize: "contain",
              maskRepeat: "no-repeat",
              maskPosition: "center",
              WebkitMaskImage: "url(/head/eyes.png)",
              WebkitMaskSize: "contain",
              WebkitMaskRepeat: "no-repeat",
              WebkitMaskPosition: "center",
            }}
          />
          {/* Layer 2: Base head - middle */}
          <Image
            src="/head/base.png"
            alt="Base head"
            width={dimensions}
            height={dimensions}
            className="absolute inset-0 w-full h-full object-contain"
            draggable={false}
            priority={false}
          />
        </>
      )}
      {/* Layer 3: Colored mask - top */}
      <div
        className="absolute inset-0 z-10"
        style={{ transform: `translateY(${maskOffsetY}px)` }}
      >
        <ColoredMask
          maskId={maskId}
          color={color}
          className="w-full h-full"
          alt={alt}
          transparent={transparent}
        />
      </div>
    </div>
  );
}
