import type { MePayload } from "../../lib/types";
import { knownMe } from "./knownMe";

/**
 * What the server says now. If the site was rolled back while this page was open, the
 * older server leaves out what it doesn't know, and the page keeps what it had. A newer
 * server can send what the page doesn't know, which is left out.
 */
export function latestMe(before: MePayload | null, now: MePayload): MePayload {
  return { ...before, ...knownMe(now) };
}
