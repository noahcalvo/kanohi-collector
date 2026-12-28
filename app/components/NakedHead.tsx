import Image from "next/image";
import React from "react";

interface NakedHeadProps {
  eyeColor?: string;
  className?: string;
  size?: "sm" | "md";
}

/**
 * Renders a naked head with colored eyes.
 * Layers head/base.png on top of head/eyes.png with a dynamic eye color background.
 */
export function NakedHead({
  eyeColor = "#FF0000",
  className = "",
  size = "md",
}: NakedHeadProps) {
  // Same box as HeroImage, so an empty slot lines up with a filled one.
  const sizeClass =
    size === "sm" ? "w-20 h-20 md:w-24 md:h-24" : "w-28 h-28 md:w-32 md:h-32";
  const dimensions = size === "sm" ? 96 : 128;

  return (
    <div className={`relative ${sizeClass} ${className}`}>
      {/* Eyes layer with colored background - bottom layer */}
      <div
        className="absolute inset-0"
        style={{
          backgroundColor: eyeColor,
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

      {/* Base head layer - top layer */}
      <Image
        src="/head/base.png"
        alt="Head"
        width={dimensions}
        height={dimensions}
        className="absolute inset-0 w-full h-full object-contain"
        draggable={false}
        priority={false}
      />
    </div>
  );
}
