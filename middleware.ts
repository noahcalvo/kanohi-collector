import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";
import {
  FRIEND_CODE_COOKIE,
  FRIEND_CODE_COOKIE_OPTIONS,
  friendCodeToKeep,
} from "./lib/friends/codeCookie";
import {
  GUEST_COOKIE,
  guestCookieOptions,
  shouldRefreshGuestCookie,
} from "./lib/guestCookie";

/**
 * Behavior:
 * - If there's no Clerk session cookie and no guest cookie, redirect to /splash for:
 *   - Document requests (accept: text/html)
 *   - Next.js client-side navigations (/_next/data, x-nextjs-data, or accept: application/json)
 * - For API routes, return a 401 JSON response.
 * - Always allow /splash, /tutorial and the create-account endpoint (/api/me) to pass through.
 * - Always allow /api/upgrade-guest through, so it can redirect to sign-in itself.
 * - A friend's link leaves its code in a cookie, as a new player goes through the tutorial first.
 * - On page visits with a guest cookie, re-set the guest cookie so it lasts a year from the last visit.
 */

const isCreateAccountRoute = createRouteMatcher(["/api/me(.*)"]);
const isTutorialRoute = createRouteMatcher(["/tutorial(.*)"]);
const isAuthRoute = createRouteMatcher(["/sign-in(.*)", "/sign-up(.*)"]);
const isTutorialApiRoute = createRouteMatcher(["/api/tutorial(.*)"]);
const isSplashRoute = createRouteMatcher(["/splash(.*)"]);
const isUpgradeGuestRoute = createRouteMatcher(["/api/upgrade-guest"]);

function hasClerkSessionCookie(req: NextRequest): boolean {
  return (req.headers.get("cookie") ?? "").includes("__session=");
}

function keepFriendCode(req: NextRequest, res: NextResponse): NextResponse {
  const code = friendCodeToKeep(req.nextUrl);
  if (code) res.cookies.set(FRIEND_CODE_COOKIE, code, FRIEND_CODE_COOKIE_OPTIONS);
  return res;
}

// NextResponse.next(), re-setting the guest cookie where it needs refreshing.
function proceed(req: NextRequest): NextResponse {
  const res = NextResponse.next();
  const guestId = req.cookies.get(GUEST_COOKIE)?.value;
  const refresh = shouldRefreshGuestCookie({
    pathname: req.nextUrl.pathname,
    hasGuestCookie: Boolean(guestId),
  });
  if (guestId && refresh) {
    res.cookies.set(GUEST_COOKIE, guestId, guestCookieOptions());
  }
  return res;
}

export default clerkMiddleware(async (_auth, req: NextRequest) => {
  // Allow tutorial and account-creation endpoints (avoid redirect loops / onboarding flow).
  if (
    isSplashRoute(req) ||
    isTutorialRoute(req) ||
    isTutorialApiRoute(req) ||
    isCreateAccountRoute(req) ||
    isAuthRoute(req) ||
    isUpgradeGuestRoute(req)
  ) {
    return proceed(req);
  }

  const hasGuestCookie = Boolean(req.cookies.get(GUEST_COOKIE)?.value);
  const hasClerkCookie = hasClerkSessionCookie(req);

  // If neither guest nor clerk session present, enforce redirect to /tutorial
  if (!hasGuestCookie && !hasClerkCookie) {
    const pathname = req.nextUrl.pathname;

    // API routes -> JSON 401 (don't redirect fetches)
    if (pathname.startsWith("/api")) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }

    const accept = (req.headers.get("accept") ?? "").toLowerCase();

    // Document navigations (full page loads)
    const isDocumentRequest = accept.includes("text/html");

    const isClientSideNavigation =
      req.headers.get("next-url") ||
      (req.headers.get("referer") ?? req.headers.get("referrer"));

    if (isDocumentRequest || isClientSideNavigation) {
      return keepFriendCode(req, NextResponse.redirect(new URL("/splash", req.url)));
    }

    // conservative fallback
    return proceed(req);
  }

  // has guest or clerk session -> proceed
  return keepFriendCode(req, proceed(req));
});

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)", "/api/(.*)"],
};
