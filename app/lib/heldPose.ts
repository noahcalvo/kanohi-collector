import { clamp, limitTurn, maskPose, type MaskPose, type Turn } from "./revealMotion";

// How a mask in the Collection holds itself: like one that was just found, with a band of
// light crossing it when it's picked.

/** Lets the eye land on the mask first. */
const SHIMMER_FROM_MS = 150;
export const SHIMMER_END_MS = 1250;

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
