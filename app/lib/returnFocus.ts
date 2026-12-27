interface Focusable {
  isConnected: boolean;
  focus(options?: { preventScroll?: boolean }): void;
}

/**
 * Focuses `previous`, or `fallback` if that doesn't take. A `previous` of `body`
 * means nothing had focus (Safari doesn't focus a clicked button).
 */
export function restoreFocus(
  previous: unknown,
  fallback: Focusable | null | undefined,
  doc: { body: unknown; activeElement: unknown },
): void {
  const opener = previous === doc.body ? null : (previous as Focusable | null);
  if (opener?.isConnected) opener.focus({ preventScroll: true });
  if (!opener || doc.activeElement !== opener) fallback?.focus({ preventScroll: true });
}
