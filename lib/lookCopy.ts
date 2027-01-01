import { character, isCharacter } from "./company/cast";
import type { Known } from "./company/choices";
import { foundLine, missingLine } from "./exploration/words";
import { GUESS_LINE } from "./revealCopy";
import type { CharacterId, LookAction, LookMask, PackLook, Rarity } from "./types";

// What the player reads while an Akaku sees into a pack.

export const LOOK_BUTTON = "Look for me";
export const ONE_FOUND_LINE = "One more in there.";
export const KEEP_QUESTION = "Keep this pack?";
export const KEEP_BUTTON = "Keep it";
export const SWAP_BUTTON = "Swap it";
export const FRESH_LINE = "A fresh pack. No looking this time.";
const COLOR_LINE = "What color is it?";

/**
 * Whose Akaku to name. A pack can bring someone whose own scene is still to come, and
 * someone only a newer version knows is nobody here.
 */
export function lookGiver({ by }: PackLook, unmet: CharacterId[]): Known | null {
  if (by !== null && !isCharacter(by)) return null;
  return by !== null && unmet.includes(by) ? "someone" : by;
}

export function lookLine(by: Known | null): string | null {
  if (by === null) return null;
  if (by === "kopaka") return 'Kopaka turns his scope on the pack. "Hold still."';
  if (by === "you") return "Your Akaku can see into this pack.";
  const name = by === "someone" ? "Someone" : character(by).name;
  return `${name}'s Akaku can see into this pack.`;
}

/** What's left to find of a mask: in a region only its color there, and elsewhere all of them. */
export function lookFacts(mask: LookMask): { title: string; colors: string | null } {
  const { name, level, colors_to_find: left, missing_color: missing } = mask;
  if (level === null) return { title: `${name}, new`, colors: null };
  if (missing !== undefined) {
    return { title: `${name}, level ${level}`, colors: missing ? missingLine(missing) : mask.found_color ? foundLine(mask.found_color) : null };
  }
  const colors = left > 0 ? `${left} ${left === 1 ? "color" : "colors"} to find` : null;
  return { title: `${name}, level ${level}`, colors };
}

/** The question over the dark shape. After a look only its color is open, and Vahi's never is. */
export function guessLine(choice: LookAction | null, rarity: Rarity): string | null {
  if (choice !== "keep") return GUESS_LINE;
  return rarity === "MYTHIC" ? null : COLOR_LINE;
}

/** For screen readers, as the scope itself can only be seen. */
export function lookAnnouncement(by: Known | null): string {
  const how = `Press ${LOOK_BUTTON} to find out which masks are inside.`;
  const line = lookLine(by);
  return line ? `${line} ${how}` : how;
}

export function foundAnnouncement(look: PackLook): string {
  const found = look.masks.map(lookFacts).map(({ title, colors }) =>
    // In the middle of a sentence here.
    colors ? `${title}, ${colors[0].toLowerCase()}${colors.slice(1)}.` : `${title}.`,
  );
  return [...found, KEEP_QUESTION].join(" ");
}
