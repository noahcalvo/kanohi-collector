/**
 * Knows when a pack was earned while the player was here for it: the countdown ran out, and
 * the server then had more packs than before. Not one they find on arrival, or get otherwise.
 */
export function createPackWatch(packs: number) {
  let last = packs;
  let ranOut = false;
  return {
    countdownRanOut() {
      ranOut = true;
    },
    /** Tell it how many packs there are now. True if one was just earned. */
    update(next: number): boolean {
      if (next === last) return false;
      const earned = ranOut && next > last;
      last = next;
      ranOut = false;
      return earned;
    },
  };
}
