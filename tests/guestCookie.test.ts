import { describe, it, expect } from "vitest";
import {
  guestCookieOptions,
  shouldRefreshGuestCookie,
} from "../lib/guestCookie";

describe("guestCookieOptions", () => {
  it("lasts a year and is secure in production", () => {
    expect(guestCookieOptions(true)).toEqual({
      path: "/",
      httpOnly: true,
      sameSite: "lax",
      secure: true,
      maxAge: 31536000,
    });
  });

  it("is not secure outside production", () => {
    expect(guestCookieOptions(false).secure).toBe(false);
  });
});

describe("shouldRefreshGuestCookie", () => {
  const guest = { hasGuestCookie: true, hasClerkSession: false };

  it("refreshes on page visits by guests", () => {
    expect(
      shouldRefreshGuestCookie({ ...guest, pathname: "/collection" }),
    ).toBe(true);
  });

  it("does nothing without a guest cookie", () => {
    expect(
      shouldRefreshGuestCookie({
        ...guest,
        pathname: "/",
        hasGuestCookie: false,
      }),
    ).toBe(false);
  });

  it("does nothing for signed-in visitors", () => {
    expect(
      shouldRefreshGuestCookie({
        ...guest,
        pathname: "/",
        hasClerkSession: true,
      }),
    ).toBe(false);
  });

  it("leaves the cookie to the upgrade-guest route", () => {
    expect(
      shouldRefreshGuestCookie({ ...guest, pathname: "/api/upgrade-guest" }),
    ).toBe(false);
  });

  it("leaves the cookie to the me route", () => {
    expect(shouldRefreshGuestCookie({ ...guest, pathname: "/api/me" })).toBe(
      false,
    );
  });
});
