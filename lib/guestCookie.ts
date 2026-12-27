// Shared by middleware and route handlers, so this module must stay edge-safe.
export const GUEST_COOKIE = "kanohi_guest_id";
export const GUEST_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

export function guestCookieOptions(
  isProduction: boolean = process.env.NODE_ENV === "production",
) {
  return {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction,
    maxAge: GUEST_COOKIE_MAX_AGE_SECONDS,
  } as const;
}

export function shouldRefreshGuestCookie(req: {
  pathname: string;
  hasGuestCookie: boolean;
}): boolean {
  // Signed-in visitors too: a guest cookie beside a Clerk session means an
  // unlinked collection.
  if (!req.hasGuestCookie) return false;
  // API routes own the cookie; a refresh could undo a route clearing it.
  return req.pathname !== "/api" && !req.pathname.startsWith("/api/");
}
