import type { WearChoice } from "../../lib/company/choices";
import { CROSSING } from "../../lib/story/ferry";
import type { MePayload, Worn } from "../../lib/types";

/**
 * What your reflection shows while you try on `maskId`, where null is your old mask. A mask
 * you can't wear changes nothing: it must never read as taking off the one you have on.
 */
export function tryOn(
  saved: Worn | null,
  maskId: string | null,
  choice?: WearChoice,
): { shown: Worn | null; changed: boolean } {
  if (maskId === null) return { shown: null, changed: saved !== null };
  if (!choice || choice.next.mask_id !== maskId) return { shown: saved, changed: false };
  return { shown: choice.next, changed: !choice.wearingIt };
}

/** The memory your old mask can take you back to. The others have stories, see maskStories.ts. */
export type ReflectionStory = "beach" | "crossing" | "legacyCrossing";

/**
 * Only ever a memory the player has been shown: `over` are the scenes that ended on this page.
 * Whoever had the title before the ferry existed was there too, but it didn't make them the
 * Chronicler. The beach waits until the tutorial has told it.
 */
export function reflectionStory(
  me: Pick<MePayload, "appointed" | "chronicle">,
  over: readonly string[],
  tutorialPending: boolean,
): ReflectionStory | null {
  const crossed = over.includes(CROSSING) || me.chronicle.some((entry) => entry.key === CROSSING);
  if (crossed) return me.appointed === "earlier" ? "legacyCrossing" : "crossing";
  return tutorialPending ? null : "beach";
}
