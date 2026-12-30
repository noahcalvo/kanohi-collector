import { typedBy } from "./typing";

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

/** Whether a page that opened at `openedAt` has been there for this long. */
export function hasSettled(openedAt: number, now: number, ms: number): boolean {
  return now - openedAt >= ms;
}

/** How far a list of moments has got: the time, and how many of them have been told. */
export interface Played {
  ms: number;
  passed: number;
}
export const NOTHING_PLAYED: Played = { ms: 0, passed: 0 };

/**
 * Says how many of these moments have passed, whenever another one does, and goes on from
 * `soFar`. One that was due by then but never told comes at once. Returns what stops it, which
 * says how far it got.
 */
export function playMoments(
  moments: readonly number[],
  soFar: Played,
  fast: boolean,
  onPassed: (count: number) => void,
): () => Played {
  const pace = startPace(performance.now(), fast, soFar.ms);
  let { passed } = soFar;
  let timer: ReturnType<typeof setTimeout>;
  // By the clock and not by counting, so a tab that was hidden catches up.
  const wait = () => {
    if (passed === moments.length) return;
    timer = setTimeout(step, waitFor(pace, performance.now(), moments[passed]));
  };
  const step = () => {
    const count = typedBy(moments, playedBy(pace, performance.now()));
    if (count > passed) {
      passed = count;
      onPassed(count);
    }
    wait();
  };
  wait();
  return () => {
    clearTimeout(timer);
    return { ms: playedBy(pace, performance.now()), passed };
  };
}
