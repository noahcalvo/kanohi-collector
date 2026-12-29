import type { MePayload } from "../../lib/types";

/**
 * What the server says now. If the site was rolled back while this page was open, the
 * older server leaves out what it doesn't know, and the page keeps what it had.
 */
export function latestMe(before: MePayload | null, now: MePayload): MePayload {
  return { ...before, ...now };
}
