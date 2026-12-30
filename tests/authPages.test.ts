import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import SignInPage from "../app/sign-in/[[...sign-in]]/page";
import SignUpPage from "../app/sign-up/[[...sign-up]]/page";

vi.mock("@clerk/nextjs", () => {
  const card = (props: object) => createElement("pre", null, Object.entries(props).flat().join(" "));
  return { SignIn: card, SignUp: card };
});

describe("signing in and signing up", () => {
  it.each([SignInPage, SignUpPage])("has a way back above the card", (page) => {
    expect(renderToStaticMarkup(createElement(page))).toMatch(/<a [^>]*href="\/"[^>]*>.*Back<\/a>.*<pre>/);
  });

  it("links each to the other on our own site, and adds a guest's collection either way", () => {
    expect(renderToStaticMarkup(createElement(SignInPage))).toContain(
      "signUpUrl /sign-up fallbackRedirectUrl /api/upgrade-guest signUpFallbackRedirectUrl /api/upgrade-guest",
    );
    expect(renderToStaticMarkup(createElement(SignUpPage))).toContain(
      "signInUrl /sign-in fallbackRedirectUrl /api/upgrade-guest signInFallbackRedirectUrl /api/upgrade-guest",
    );
  });
});
