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
  const guest = { hasGuestCookie: true };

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

  it("leaves the bare /api path alone", () => {
    expect(shouldRefreshGuestCookie({ ...guest, pathname: "/api" })).toBe(false);
  });

  it("refreshes pages that only start with the letters api", () => {
    expect(shouldRefreshGuestCookie({ ...guest, pathname: "/apiary" })).toBe(
      true,
    );
  });
});
