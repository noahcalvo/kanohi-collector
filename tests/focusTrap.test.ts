import { describe, expect, it } from "vitest";
import { trapTarget } from "../app/lib/focusTrap";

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
