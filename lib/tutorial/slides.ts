import type { SlideAction } from "./slideInput";

/** Where the player is in a deck, and whether all of that slide is showing. */
export interface Place {
  index: number;
  whole: boolean;
}

/** A slide whose first paragraph shows before the others. */
type Slide = { firstAlone?: boolean };

const arriveAt = (slides: readonly Slide[], index: number): Place => ({
  index,
  whole: !slides[index].firstAlone,
});

export function firstPlace(slides: readonly Slide[], startAt: "first" | "last"): Place {
  return startAt === "last"
    ? { index: slides.length - 1, whole: true }
    : arriveAt(slides, 0);
}

/** Where an action leads: a place in this deck, or out of it at either end. */
export function nextPlace(
  { index, whole }: Place,
  action: SlideAction,
  slides: readonly Slide[],
): Place | "before" | "after" {
  if (action === "back") return index === 0 ? "before" : { index: index - 1, whole: true };
  // Going on is never a way past words that haven't shown yet.
  if (!whole) return { index, whole: true };
  return index === slides.length - 1 ? "after" : arriveAt(slides, index + 1);
}
