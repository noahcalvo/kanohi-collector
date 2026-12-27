/**
 * Which control Tab should be sent to so focus stays in a set of `count`.
 * `index` is the focused one, or -1. Null leaves the move to the browser.
 */
export function trapTarget(index: number, count: number, backwards: boolean): number | null {
  const edge = backwards ? 0 : count - 1;
  if (index !== -1 && index !== edge) return null;
  return backwards ? count - 1 : 0;
}

/** Whether Tab would stop on a matched control. `visibility` is its computed style. */
export function isTabbable(
  control: { getAttribute(name: string): string | null; getClientRects(): { length: number } },
  visibility: string,
): boolean {
  if (control.getAttribute("tabindex") === "-1") return false;
  // No boxes means `display: none` or a `hidden` ancestor.
  return control.getClientRects().length > 0 && visibility !== "hidden";
}
