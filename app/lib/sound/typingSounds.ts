import type { SoundName } from "./effects";

/**
 * What typed words sound like: keys on paper for the legend, white on black, and small wet
 * notes for everything that happens to the player on the island.
 */
export type TypingVoice = "legend" | "island";

/** The letters come quicker than anyone types. A sound for each would be a buzz. */
const GAP_MS: Record<TypingVoice, number> = { legend: 75, island: 100 };

/** The sound of one letter, or null if it has none. */
export function typingSound(voice: TypingVoice, letter: string): SoundName | null {
  if (voice === "legend") return /\S/.test(letter) ? "typeKey" : null;
  if (!/[a-z0-9]/i.test(letter)) return null;
  return /[aeiou]/i.test(letter) ? "bloop" : "blip";
}

/** Says which sound goes with a letter that shows now, and leaves out those too close to the last. */
export function createTypingVoice(voice: TypingVoice) {
  let last = -Infinity;
  return (letter: string, now: number): SoundName | null => {
    if (now - last < GAP_MS[voice]) return null;
    const name = typingSound(voice, letter);
    if (name) last = now;
    return name;
  };
}
