/** How many times faster what's playing goes on once the player presses. */
export const FAST_FORWARD = 2.5;

/** A clock that can be sped up on the way. */
interface Pace {
  /** What had played when it was set, in milliseconds at the usual speed. */
  from: number;
  setAt: number;
  rate: number;
}

export function startPace(now: number, fast: boolean, from = 0): Pace {
  return { from, setAt: now, rate: fast ? FAST_FORWARD : 1 };
}

/** How much has played by now. */
export function playedBy({ from, setAt, rate }: Pace, now: number): number {
  return from + (now - setAt) * rate;
}

/** How long until this moment is reached. */
export function waitFor(pace: Pace, now: number, moment: number): number {
  return (moment - playedBy(pace, now)) / pace.rate;
}
