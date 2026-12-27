import { describe, expect, it } from "vitest";
import { isTabbable, trapTarget } from "../app/lib/focusTrap";

describe("trapTarget", () => {
  it("wraps Tab from the last control to the first, and back again", () => {
    expect(trapTarget(2, 3, false)).toBe(0);
    expect(trapTarget(0, 3, true)).toBe(2);
  });

  it("leaves Tab to the browser between controls", () => {
    expect(trapTarget(0, 3, false)).toBeNull();
    expect(trapTarget(1, 3, true)).toBeNull();
  });

  it("pulls focus in when it is not on a control inside", () => {
    expect(trapTarget(-1, 3, false)).toBe(0);
    expect(trapTarget(-1, 3, true)).toBe(2);
  });

  it("holds focus on a lone control", () => {
    expect(trapTarget(0, 1, false)).toBe(0);
  });
});

describe("isTabbable", () => {
  const control = (tabindex: string | null, boxes = 1) => ({
    getAttribute: () => tabindex,
    getClientRects: () => ({ length: boxes }),
  });

  it("takes a control that is on screen", () => {
    expect(isTabbable(control(null), "visible")).toBe(true);
    expect(isTabbable(control("0"), "visible")).toBe(true);
  });

  it("skips tabindex -1", () => {
    expect(isTabbable(control("-1"), "visible")).toBe(false);
  });

  it("skips hidden controls", () => {
    expect(isTabbable(control(null, 0), "visible")).toBe(false);
    expect(isTabbable(control(null), "hidden")).toBe(false);
  });
});
