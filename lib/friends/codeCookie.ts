import { readCode } from "./code";

// Shared by the middleware and the pages, so this module must stay edge-safe.

/** Remembers the code of a friend's link until the player can be asked about it. */
export const FRIEND_CODE_COOKIE = "kanohi_friend_code";

/** The page puts it away itself, and a friend's code is no secret of the player's. */
export const FRIEND_CODE_COOKIE_OPTIONS = {
  path: "/",
  httpOnly: false,
  sameSite: "lax",
  maxAge: 60 * 60 * 24 * 30,
} as const;

/** The code to remember when `url` is opened, or null if it isn't a friend's link. */
export function friendCodeToKeep(url: URL): string | null {
  return url.pathname === "/friends" ? readCode(url.searchParams.get("code") ?? "") : null;
}
