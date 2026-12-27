import React from "react";
import { useMaskReady } from "../hooks/useMaskReady";
import { ColoredMask } from "./ColoredMask";

interface ColoredMaskWithGlowProps {
  maskId: string;
  color?: string;
  className?: string;
  alt?: string;
  transparent?: boolean;
}

/**
 * Wraps ColoredMask with a glow layer to improve visibility of eye holes on dark masks.
 */
export function ColoredMaskWithGlow({
  maskId,
  color,
  className,
  alt,
  transparent,
}: ColoredMaskWithGlowProps) {
  const maskReady = useMaskReady(maskId);

  return (
    <div
      className="relative"
      style={{
        filter: maskReady
          ? "drop-shadow(0 0 12px rgba(255, 255, 255, 0.4))"
          : "none",
        transform: "translateZ(0)",
        willChange: "transform",
        backfaceVisibility: "hidden",
      }}
    >
      <ColoredMask
        maskId={maskId}
        color={color}
        className={className}
        alt={alt}
        withShading={false}
        transparent={transparent}
      />
    </div>
  );
}
