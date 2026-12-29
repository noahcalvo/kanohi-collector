import { newColorLabel } from "../../../lib/revealCopy";
import type { DrawResultItem } from "../../../lib/types";
import { FAST_FORWARD } from "../pace";
import { stageMs, type PackReveal } from "../packReveal";
import { FLASH_FROM } from "../revealMotion";
import type { SoundName, SoundOptions } from "./effects";

/** A sound of one stage of a reveal. Its delay counts from when the stage begins. */
export interface Cue {
  name: SoundName;
  options?: SoundOptions;
  /** Ends with its stage. The others ring on. */
  stops?: true;
}

/** Where in the turn color starts to show, and when a color's chimes follow the landing. */
const FLOOD_FROM = 0.12;
const COLOR_AFTER = 0.55;
/** A Mythic needs longer to itself. */
const COLOR_AFTER_MYTHIC = 1.1;

type Pull = Pick<
  DrawResultItem,
  "rarity" | "is_new" | "was_color_new" | "color" | "essence_awarded" | "level_before" | "level_after"
>;

/** What the player hears of a pull. A Mythic is always one, as with its light. */
export function landingSound({ rarity, is_new }: Pick<Pull, "rarity" | "is_new">): SoundName {
  if (rarity === "MYTHIC") return "mythic";
  if (!is_new) return "duplicate";
  return rarity === "RARE" ? "newRare" : "newCommon";
}

function landing(item: Pull, delay: number): Cue[] {
  const colorAfter = item.rarity === "MYTHIC" ? COLOR_AFTER_MYTHIC : COLOR_AFTER;
  return [
    { name: landingSound(item), options: { delay } },
    ...(newColorLabel(item)
      ? [{ name: "newColor" as const, options: { delay: delay + colorAfter } }]
      : []),
  ];
}

function levelUp(item: Pull, delay: number): Cue[] {
  return item.level_after > item.level_before
    ? [{ name: "levelUp", options: { delay }, stops: true }]
    : [];
}

/**
 * The sounds of the stage a reveal has just reached. Until the mask lands they're the same
 * whatever it is. Tearing has its own sound, as it follows the finger.
 */
export function revealCues(reveal: PackReveal, item: Pull | undefined, calm: boolean): Cue[] {
  const { stage, index, choice } = reveal;
  const seconds = (stageMs(reveal) ?? 0) / 1000;
  const swapped = choice === "swap";

  switch (stage) {
    case "waiting":
      return swapped ? [{ name: "packLeaves" }] : [];
    case "sealed":
      return swapped ? [{ name: "packArrives" }] : [];
    case "rise": {
      // The second mask waits for the first to leave. See risePose.
      const delay = index > 0 ? 0.28 * seconds : 0.12;
      const rise: Cue = { name: "rise", options: { delay, seconds: seconds - delay }, stops: true };
      return index > 0 ? [rise] : [{ name: "tearOff" }, rise];
    }
    case "turn": {
      if (!item) return [];
      const from = FLOOD_FROM * seconds;
      const lands = FLASH_FROM * seconds;
      return [
        { name: "flood", options: { delay: from, seconds: lands - from } },
        ...landing(item, lands),
      ];
    }
    case "shown": {
      if (!item) return [];
      if (calm) {
        // The mask fades in all at once, so everything it says comes here.
        return [
          ...(index > 0 ? [] : [{ name: "tearOff" as const }]),
          ...landing(item, 0.3),
          ...levelUp(item, 1.2),
        ];
      }
      // With the bar, see the bar-fill animations.
      const fills: Cue = { name: "protodermis", options: { delay: 0.6, seconds: 0.9 }, stops: true };
      return [...(item.essence_awarded > 0 ? [fills] : []), ...levelUp(item, 1.5)];
    }
    default:
      return [];
  }
}

/**
 * What is left of a cue when a press speeds up its stage, `played` seconds in. Null to leave it
 * alone: it's over, or it has struck and rings.
 */
export function hurryCue(cue: Cue, played: number): Cue | null {
  const { delay = 0, seconds } = cue.options ?? {};
  if (played >= delay + (seconds ?? 0)) return null;

  const from = Math.max(played, delay);
  const options: SoundOptions = { ...cue.options, delay: (from - played) / FAST_FORWARD };
  if (seconds !== undefined) {
    options.seconds = (delay + seconds - from) / FAST_FORWARD;
    options.progress = (from - delay) / seconds;
  }
  return { ...cue, options };
}
