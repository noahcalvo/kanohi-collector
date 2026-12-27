/**
 * Which control Tab should be sent to so focus stays in a set of `count`.
 * `index` is the focused one, or -1. Null leaves the move to the browser.
 */
export function trapTarget(index: number, count: number, backwards: boolean): number | null {
  const edge = backwards ? 0 : count - 1;
  if (index !== -1 && index !== edge) return null;
  return backwards ? count - 1 : 0;
}
