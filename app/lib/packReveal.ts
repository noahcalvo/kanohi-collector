import type { DrawResultItem, LookAction, Rarity } from "../../lib/types";

// The stages of opening a pack, and what moves it from one to the next.

export type RevealStage =
  | "idle"
  /** The server hasn't answered. */
  | "waiting"
  /** An Akaku sees into the pack, and the player looks for its masks, then keeps or swaps it. */
  | "look"
  /** The masks are here, and the pack waits to be torn. */
  | "sealed"
  /** A mask comes out of the pack as a dark shape. */
  | "rise"
  | "guess"
  /** It turns to the player and fills with color. */
  | "turn"
  | "shown"
  /** Every mask in the pack, too fresh to close: a tap may still be meant for the last one. */
  | "both"
  | "done"
  | "error";

export interface PackReveal {
  stage: RevealStage;
  /** Which mask of the pack is being shown. */
  index: number;
  rarities: Rarity[];
  /** What the player did with a pack they looked into. */
  choice: LookAction | null;
}

export type RevealEvent =
  // With what the player chose, if they looked into it.
  | { type: "open"; choice?: LookAction }
  | { type: "look" }
  | { type: "ready"; rarities: Rarity[] }
  | { type: "fail" }
  // Calm: the player prefers reduced motion.
  | { type: "torn"; calm: boolean }
  | { type: "timeUp" }
  | { type: "skip" }
  | { type: "continue"; calm: boolean }
  | { type: "close" }
  | { type: "reset" };

export const CLOSED: PackReveal = { stage: "idle", index: 0, rarities: [], choice: null };

const AFTER_TIME: Partial<Record<RevealStage, RevealStage>> = {
  rise: "guess",
  guess: "turn",
  turn: "shown",
  both: "done",
};

/** Whether the mask is still a dark shape, so a tap can go on to its color, which plays in full. */
export function isSkippable(stage: RevealStage): boolean {
  return stage === "rise" || stage === "guess";
}

/** Whether Space and Enter have the scope look by itself. They never keep or swap the pack. */
export function looksForMe(stage: RevealStage, found: number): boolean {
  return stage === "look" && found < 2;
}

export function canClose(stage: RevealStage): boolean {
  return stage === "done" || stage === "error";
}

/** The next state, or the same one if the event means nothing now. */
export function nextReveal(state: PackReveal, event: RevealEvent): PackReveal {
  const { stage, index, rarities } = state;
  switch (event.type) {
    case "open":
      return { ...CLOSED, stage: "waiting", choice: event.choice ?? null };
    case "look":
      return stage === "waiting" ? { ...state, stage: "look" } : state;
    case "ready":
      return stage === "waiting"
        ? { ...state, stage: "sealed", index: 0, rarities: event.rarities }
        : state;
    case "fail":
      return stage === "waiting" ? { ...state, stage: "error" } : state;
    case "torn":
      return stage === "sealed" ? { ...state, stage: event.calm ? "shown" : "rise" } : state;
    case "timeUp": {
      const next = AFTER_TIME[stage];
      return next ? { ...state, stage: next } : state;
    }
    case "skip":
      return isSkippable(stage) ? { ...state, stage: "turn" } : state;
    case "continue":
      if (stage !== "shown") return state;
      return index + 1 < rarities.length
        ? { ...state, stage: event.calm ? "shown" : "rise", index: index + 1 }
        : { ...state, stage: "both" };
    case "close":
      return canClose(stage) ? CLOSED : state;
    case "reset":
      return CLOSED;
  }
}

/** How long a stage lasts, or null if it waits for the player or the server. */
export function stageMs({ stage, index, rarities }: PackReveal): number | null {
  const mythic = rarities[index] === "MYTHIC";
  switch (stage) {
    case "rise":
      // Later masks come out of a pack that is already open.
      if (index > 0) return 1400;
      return mythic ? 3100 : 2300;
    case "guess":
      return mythic ? 1300 : 750;
    case "turn":
      return mythic ? 2600 : 1700;
    case "both":
      return 300;
    default:
      return null;
  }
}

/** When a level has gone up, once its mask is shown. See the bar and level animations. */
const LEVEL_UP_MOMENTS = [2200];

/**
 * The moments of a level going up, or null if there is nothing to see. Until they have passed
 * a press speeds them up, and only then does it go on. For useMoments.
 */
export function levelUpMoments(
  item: Pick<DrawResultItem, "level_before" | "level_after"> | undefined,
  calm: boolean,
): readonly number[] | null {
  return item && !calm && item.level_after > item.level_before ? LEVEL_UP_MOMENTS : null;
}

/** The last time a finger, mouse button or key went down, and came up again. */
export interface Press {
  downAt: number;
  upAt: number | null;
}

/**
 * Whether a click was meant for what the stage before showed. Phones send it when the finger
 * lifts, to whatever is under it by then. A screen reader's click has no press of its own.
 */
export function isStrayClick(press: Press | null, stageAt: number, now: number): boolean {
  if (now - stageAt < 300) return true;
  if (!press || press.downAt >= stageAt) return false;
  return press.upAt === null || now - press.upAt < 400;
}

/** Long enough for a slow double press on "Look for me", which is where the choice appears. */
const CHOICE_SETTLES_MS = 700;

/** The same for keeping or swapping a pack, which can't be undone. */
export function isStrayChoice(press: Press | null, foundAt: number, now: number): boolean {
  return now - foundAt < CHOICE_SETTLES_MS || isStrayClick(press, foundAt, now);
}
