import { clamp, limitTurn, maskPose, type MaskPose, type Turn } from "./revealMotion";

// How a mask in the Collection holds itself: like one that was just found, with a band of
// light crossing it when it's picked.

/** Lets the eye land on the mask first. */
const SHIMMER_FROM_MS = 150;
export const SHIMMER_END_MS = 1250;

/** How long a mask takes to fizzle away. */
export const FIZZLE_MS = 1900;

/** How far a mask has come apart, 0 to 1, and how solid it is. With reduced motion it only fades. */
export function fizzleAt(ms: number | null, calm: boolean): { gone: number; opacity: number } {
  const k = ms === null ? 0 : clamp(ms / FIZZLE_MS);
  return calm ? { gone: 0, opacity: 1 - k } : { gone: k, opacity: 1 };
}

export function heldPose({
  swayMs,
  shimmerMs,
  tilt,
  calm,
}: {
  /** Since the first mask came up. The next ones carry on from it. */
  swayMs: number;
  /** Since it, or its color, was picked. */
  shimmerMs: number;
  /** How far the player has pushed it over. */
  tilt: Turn;
  calm: boolean;
}): MaskPose {
  const pose = maskPose("shown", swayMs, null, calm);
  return {
    ...pose,
    ...limitTurn(pose, tilt),
    flash: calm ? 0 : clamp((shimmerMs - SHIMMER_FROM_MS) / (SHIMMER_END_MS - SHIMMER_FROM_MS)),
  };
}
