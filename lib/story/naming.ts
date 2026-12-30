// Word for word from docs/superpowers/specs/2026-12-28-toa-turaga-chronicle/story-memories.md.
export const NAMING = {
  remembered: `You remember a great celebration. Several of your friends were given new names.

You were given the job of writing them down.`,
  tonight:
    "Tonight there's a much smaller ceremony, for the crab. You have something to write with.",
  label: "A name for the crab",
  ending: "The crab walks around you twice. She seems to think it was her idea.",
};

/** What happens to the name you typed. `{name}` stands for it. */
const LINES = {
  crossed: [
    "You write it down carefully: {name}.",
    "You look at the crab. You look at the name.",
    'You cross it out and write "Pewku".',
  ],
  blank: [
    "You look at the empty space for a while. So does the crab.",
    'You write "Pewku". It fills the space nicely.',
  ],
  spelled: [
    "You write it down carefully: {name}.",
    "You check the spelling. You check it again.",
    "For once, nothing gets crossed out.",
  ],
};

export type Naming = keyof typeof LINES;

const NAME_LENGTH = 24;
/** Characters that take no space and show nothing. */
const UNSEEN = /[\u200b-\u200f\u2060\ufeff]/g;

/**
 * As much of a name as fits. An emoji can be made of several characters, and stays whole or is
 * left out. Only one too long to fit by itself is cut, or the field would empty as you type.
 */
export function limitName(typed: string): string {
  const cut = Array.from(typed).slice(0, NAME_LENGTH).join("");
  // Older browsers don't have it.
  if (typeof Intl.Segmenter !== "function") return cut;
  const whole = Array.from(new Intl.Segmenter().segment(typed), ({ segment }) => segment);
  let length = 0;
  const tooLong = whole.findIndex((one) => (length += Array.from(one).length) > NAME_LENGTH);
  const fits = tooLong === -1 ? typed : whole.slice(0, tooLong).join("");
  return fits.trim() ? fits : cut;
}

export function nameCrab(typed: string): { how: Naming; name: string; lines: string[] } {
  const seen = typed.replace(UNSEEN, "").trim();
  const how = !seen ? "blank" : seen.toLowerCase() === "pewku" ? "spelled" : "crossed";
  return { how, name: typed.trim(), lines: LINES[how] };
}
