/** Which way the pack is torn: 1 from the left, -1 from the right. */
export type TearSide = 1 | -1;

export interface Tear {
  /** 0 is closed, 1 is torn all the way across. */
  progress: number;
  side: TearSide | null;
}

export const CLOSED_TEAR: Tear = { progress: 0, side: null };

/** Less than this much of a swipe is a tremble, not a tear. */
const START = 0.04;

/** The share of the pack's width a finger crosses to tear it all the way. */
const FULL_SWIPE = 0.85;

/** How far a swipe of `dx` pixels has torn a pack. A swipe back past its start can go the other way. */
export function tearAt(dx: number, packWidth: number, side: TearSide | null): Tear {
  if (packWidth <= 0) return CLOSED_TEAR;
  const way = side ?? (dx < 0 ? -1 : 1);
  const progress = Math.min(Math.max((dx * way) / (packWidth * FULL_SWIPE), 0), 1);
  if (progress === 0 || (side === null && progress < START)) return CLOSED_TEAR;
  return { progress, side: way };
}

/** The swipe that would have torn a pack this far, to carry on from a tear that's closing again. */
export function swipeFor({ progress, side }: Tear, packWidth: number): number {
  return progress * (side ?? 1) * packWidth * FULL_SWIPE;
}

/** Whether letting go here opens the pack. Short of this it closes again. */
export function finishesTear(progress: number): boolean {
  return progress > 0.5;
}
