import { clamp, easeOut, smooth } from "./revealMotion";

// Where a mask and the head behind it are at each moment of being put on.
// Everything follows from when it started and what the server answered, so a mask
// that wasn't saved has no way to reach the snap. Lengths are in shares of the box.

/** One time a mask is put on. Times are in milliseconds on one clock. */
export interface EquipRun {
  startedAt: number;
  /** The server's answer, once there is one. */
  answer: { at: number; saved: boolean } | null;
  /** When the head starts to leave, if it's going to. */
  leaveAt: number | null;
  /** The mask was already on the head, and only its slot is changing. */
  wasOn: boolean;
  /** The head is there from the start, bare, and the mask comes to it. */
  bare?: boolean;
  /** The player prefers reduced motion. */
  calm: boolean;
}

export interface EquipPose {
  /** How solid the head is, 0 to 1. */
  head: number;
  /** How far below its place the head is. */
  headY: number;
  /** How solid the mask is, 0 to 1. */
  mask: number;
  /** How far below its place the mask is. */
  maskY: number;
  scale: number;
  /** How bright the eyes are, 0 to 1. */
  eyes: number;
  /** How far the band of light has crossed the mask; none at 0 and 1. */
  band: number;
}

export interface EquipFrame {
  pose: EquipPose;
  /** Something will still change by itself, so keep drawing. */
  moving: boolean;
  /** The mask is saved and has let go: it's shut, or about to be. */
  snapped: boolean;
  /** The head has gone, and the mask is on its own again. */
  over: boolean;
}

/** The mask on its own. The head is out of sight, a little low. */
export const REST: EquipPose = { head: 0, headY: 0.2, mask: 1, maskY: 0, scale: 1, eyes: 0, band: 0 };
export const WORN: EquipPose = { head: 1, headY: 0, mask: 1, maskY: 0, scale: 1, eyes: 1, band: 0 };
/** Someone without a mask. It will come from in front of them, and a little above. */
export const BARE: EquipPose = { ...WORN, mask: 0, maskY: -0.16, scale: 1.4 };

const RAISE_MS = 750;
const PRESS_MS = 190;
const CATCH_MS = 110;
const SHUT_MS = 34;
const KNOCK_MS = 86;
const BAND_MS = 330;
const LOWER_MS = 450;
const LEAVE_MS = 600;
/** Each fade, with reduced motion. */
const FADE_MS = 300;

const mix = (a: number, b: number, k: number) => (k === 1 ? b : a + (b - a) * k);

function between(a: EquipPose, b: EquipPose, k: number): EquipPose {
  return {
    head: mix(a.head, b.head, k),
    headY: mix(a.headY, b.headY, k),
    mask: mix(a.mask, b.mask, k),
    maskY: mix(a.maskY, b.maskY, k),
    scale: mix(a.scale, b.scale, k),
    eyes: mix(a.eyes, b.eyes, k),
    band: 0,
  };
}

/** Before the mask was put on: it's on its own, on the head it's staying on, or not there yet. */
function before(run: EquipRun): EquipPose {
  if (run.wasOn) return WORN;
  if (run.bare) return run.calm ? { ...WORN, mask: 0 } : BARE;
  return run.calm ? { ...REST, headY: 0 } : REST;
}

const raisedAt = (run: EquipRun) => run.startedAt + (run.calm ? FADE_MS : RAISE_MS);

/** From the start to the snap, for a mask that's already saved. */
export const untilSnap = (calm: boolean) => (calm ? FADE_MS : RAISE_MS + PRESS_MS + CATCH_MS);

function raise(run: EquipRun, now: number): EquipPose {
  const k = clamp((now - run.startedAt) / (run.calm ? FADE_MS : RAISE_MS));
  const from = before(run);
  const lift = run.calm ? 0 : easeOut(k);
  return {
    head: Math.max(from.head, clamp(k * 1.6)),
    headY: mix(from.headY, 0, easeOut(k)),
    mask: Math.max(from.mask, clamp(k * 1.6)),
    maskY: mix(from.maskY, -0.05, lift),
    scale: mix(from.scale, 1.13, lift),
    eyes: from.eyes * (1 - clamp(k * 3)),
    band: 0,
  };
}

/** When the mask lets go and starts to shut, or null if it isn't saved. */
export function snapAt(run: EquipRun): number | null {
  if (!run.answer?.saved) return null;
  const free = Math.max(raisedAt(run), run.answer.at);
  return run.calm ? free : free + PRESS_MS + CATCH_MS;
}

/** Like a plastic part: push until it catches, hold a beat, then it shuts and stops dead. */
function snap(sinceSnap: number): EquipPose {
  const pressing = sinceSnap + PRESS_MS + CATCH_MS;
  if (pressing < PRESS_MS) {
    const e = Math.pow(clamp(pressing / PRESS_MS), 2);
    return { ...WORN, eyes: 0, scale: 1.13 - 0.085 * e, maskY: -0.05 + 0.039 * e };
  }
  if (sinceSnap < 0) {
    const k = 1 + sinceSnap / CATCH_MS;
    return { ...WORN, eyes: 0, scale: 1.045 - 0.004 * k, maskY: -0.011, headY: 0.005 * k };
  }
  if (sinceSnap < SHUT_MS) {
    const k = sinceSnap / SHUT_MS;
    return { ...WORN, eyes: 0, scale: 1.041 - 0.041 * k, maskY: 0.03 * k - 0.011, headY: mix(0.005, 0.023, k) };
  }
  const shut = sinceSnap - SHUT_MS;
  const knock = 1 - clamp(shut / KNOCK_MS);
  return {
    ...WORN,
    maskY: 0.019 * knock,
    headY: 0.023 * knock,
    eyes: shut >= 46 && shut < 91 ? 0.25 : 1,
    band: shut < BAND_MS ? shut / BAND_MS : 0,
  };
}

export function isOnHead(run: EquipRun, now: number): boolean {
  const on = run.wasOn || Boolean(run.answer?.saved);
  return on && (run.leaveAt === null || now < run.leaveAt);
}

export function equipFrame(run: EquipRun, now: number): EquipFrame {
  const { answer, leaveAt } = run;
  const snapped = snapAt(run);
  const canLeave = run.wasOn || snapped !== null;

  if (canLeave && leaveAt !== null && now >= leaveAt) {
    const k = clamp((now - leaveAt) / LEAVE_MS);
    const gone = before({ ...run, wasOn: false });
    const pose = { ...between(WORN, gone, smooth(k)), eyes: 1 - clamp(k * 3) };
    return { pose, moving: k < 1, snapped: snapped !== null, over: k === 1 };
  }

  if (answer && !answer.saved && now >= answer.at) {
    const k = clamp((now - answer.at) / LOWER_MS);
    const pose = between(raise(run, answer.at), before(run), smooth(k));
    const done = k === 1;
    return { pose, moving: !done || (run.wasOn && leaveAt !== null), snapped: false, over: done && !run.wasOn };
  }

  if (snapped === null || now < Math.max(raisedAt(run), answer!.at)) {
    return { pose: raise(run, now), moving: now < raisedAt(run), snapped: false, over: false };
  }

  const since = now - snapped;
  const lasts = run.calm ? FADE_MS : SHUT_MS + BAND_MS;
  return {
    pose: run.calm ? { ...WORN, eyes: clamp(since / FADE_MS) } : snap(since),
    moving: since < lasts || leaveAt !== null,
    snapped: since >= 0,
    over: false,
  };
}
