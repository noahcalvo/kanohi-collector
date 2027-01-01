// While exploring, a look can settle a mask's color before the pack is opened. Each color is
// saved with its mask, as versions from before this can change a look without knowing about it.

/** One entry for each mask of a look: "3:blue" if its color is promised, and "3:" if not. */
export function savedPromises(maskIds: string[], promised: (string | null)[]): string[] {
  return maskIds.map((id, i) => `${id}:${promised[i] ?? ""}`);
}

/** The colors for these masks, in order. If they were saved for another look, nothing is promised. */
export function readPromises(maskIds: string[], saved: string[]): (string | null)[] {
  const isTheirs =
    saved.length === maskIds.length && maskIds.every((id, i) => saved[i].startsWith(`${id}:`));
  return maskIds.map((id, i) => (isTheirs && saved[i].slice(id.length + 1)) || null);
}
