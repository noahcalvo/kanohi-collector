import { describe, expect, it } from "vitest";
import { gestureAction, keyAction } from "../lib/tutorial/slideInput";

describe("gestureAction", () => {
  it("goes on for a tap", () => {
    expect(gestureAction(0, 0)).toBe("next");
    expect(gestureAction(14, -14)).toBe("next");
  });

  it("goes on for a swipe left and back for a swipe right", () => {
    expect(gestureAction(-44, 0)).toBe("next");
    expect(gestureAction(44, 0)).toBe("back");
  });

  it("ignores a drag that is neither a tap nor a sideways swipe", () => {
    expect(gestureAction(30, 0)).toBeNull();
    expect(gestureAction(0, 80)).toBeNull();
    expect(gestureAction(50, 60)).toBeNull();
  });
});

describe("keyAction", () => {
  it.each(["ArrowRight", "Enter", " "])("goes on for %j", (key) => {
    expect(keyAction(key, false)).toBe("next");
  });

  it("goes back for the left arrow", () => {
    expect(keyAction("ArrowLeft", false)).toBe("back");
  });

  it("leaves Space and Enter to a focused control, so one press acts once", () => {
    expect(keyAction("Enter", true)).toBeNull();
    expect(keyAction(" ", true)).toBeNull();
  });

  it("keeps the arrows working while a control has focus", () => {
    expect(keyAction("ArrowRight", true)).toBe("next");
    expect(keyAction("ArrowLeft", true)).toBe("back");
  });

  it("ignores other keys", () => {
    expect(keyAction("a", false)).toBeNull();
    expect(keyAction("Tab", false)).toBeNull();
  });
});
