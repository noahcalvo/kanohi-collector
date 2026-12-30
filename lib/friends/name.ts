import { limitName } from "../story/naming";

/**
 * Characters that show nothing or turn the text around them. Tabs and line breaks aren't
 * here, as those become a space.
 */
const UNSEEN =
  /[\u0000-\u0008\u000e-\u001f\u007f-\u009f\u00ad\u061c\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;

/** A name as friends will see it: on one line, and cut like the crab's. Null if nothing is left. */
export function cleanName(typed: string): string | null {
  const name = typed.replace(UNSEEN, "").replace(/\s+/g, " ").trim();
  return limitName(name).trim() || null;
}
