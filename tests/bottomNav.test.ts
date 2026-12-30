import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { BottomNav } from "../app/components/BottomNav";

let pathname = "/";
vi.mock("next/navigation", () => ({
  usePathname: () => pathname,
  useRouter: () => ({ push: () => {} }),
}));

const nav = (path: string) => {
  pathname = path;
  return renderToStaticMarkup(createElement(BottomNav));
};

describe("the bottom nav", () => {
  // An app on an iPhone's home screen has no back button of its own.
  it.each(["/", "/settings", "/sign-in", "/sign-in/factor-one", "/sign-up"])("is on %s", (path) => {
    expect(nav(path)).toContain('aria-label="Primary"');
  });

  it("has Friends between Chronicle and Settings, without a badge", () => {
    const labels = Array.from(nav("/").matchAll(/<a [^>]*aria-label="([^"]+)"/g), ([, label]) => label);
    expect(labels).toEqual(["Home", "Collection", "Chronicle", "Friends", "Settings"]);
  });

  it.each(["/splash", "/tutorial"])("isn't on %s", (path) => {
    expect(nav(path)).toBe("");
  });
});
