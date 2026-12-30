import { RARITY_LABELS, colorLabel } from "./labels";
import type { DrawResultItem } from "./types";

// The words on a revealed mask.

export const OPENING_LINE = "Opening your pack…";
export const TEAR_LINE = "Swipe across the pack to tear it open";
export const TEAR_BUTTON = "Open for me";
export const GUESS_LINE = "Which mask is it?";

/** For screen readers, which take swipes for themselves. */
export const TEAR_ANNOUNCEMENT = `Your pack is ready. ${TEAR_LINE}, or press ${TEAR_BUTTON}.`;

/** A first gray mask needs only the new mask badge. Gray found later is a new color. */
export function newColorLabel(item: Pick<DrawResultItem, "was_color_new" | "color" | "is_new">): string | null {
  if (!item.was_color_new || (item.is_new && item.color === "standard")) return null;
  return `New color: ${colorLabel(item.color)}`;
}

export function protodermisGain(item: DrawResultItem): string | null {
  return item.essence_awarded > 0 ? `+${item.essence_awarded} protodermis` : null;
}

/** What became of a full favorite's protodermis. */
export function passedOnLine({ passed_to }: Pick<DrawResultItem, "passed_to">): string | null {
  return passed_to ? `Its protodermis went to your ${passed_to.name}.` : null;
}

/** For screen readers. The position keeps two identical pulls from sounding like one. */
export function revealAnnouncement(item: DrawResultItem, position: number, total: number): string {
  const facts = [item.is_new ? "New mask" : null, newColorLabel(item), protodermisGain(item)]
    .filter(Boolean)
    .map((fact) => ` ${fact}.`)
    .join("");
  const passedOn = passedOnLine(item);
  return `Mask ${position} of ${total}: ${item.name}, ${RARITY_LABELS[item.rarity]}.${facts}${passedOn ? ` ${passedOn}` : ""}`;
}

/** For screen readers, when the final view appears. */
export function packSummaryAnnouncement(items: DrawResultItem[]): string {
  return `Your pack: ${items.map((i) => `${i.name}, ${RARITY_LABELS[i.rarity]}`).join("; ")}.`;
}
