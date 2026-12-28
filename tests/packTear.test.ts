import { describe, expect, it } from "vitest";
import { finishesTear, swipeFor, tearAt } from "../app/lib/packTear";

const WIDTH = 200;

describe("tearAt", () => {
  it("tears the way the finger goes, either way", () => {
    expect(tearAt(85, WIDTH, null)).toEqual({ progress: 0.5, side: 1 });
    expect(tearAt(-85, WIDTH, null)).toEqual({ progress: 0.5, side: -1 });
  });

  it("is fully torn a little before the far edge, and no further", () => {
    expect(tearAt(170, WIDTH, 1).progress).toBe(1);
    expect(tearAt(900, WIDTH, 1).progress).toBe(1);
  });

  it("ignores a tremble", () => {
    expect(tearAt(3, WIDTH, null)).toEqual({ progress: 0, side: null });
  });

  it("closes again as the finger comes back, and can then go the other way", () => {
    expect(tearAt(40, WIDTH, 1).progress).toBeCloseTo(0.235, 2);
    const back = tearAt(-2, WIDTH, 1);
    expect(back).toEqual({ progress: 0, side: null });
    expect(tearAt(-85, WIDTH, back.side)).toEqual({ progress: 0.5, side: -1 });
  });

  it("survives a pack that has no width yet", () => {
    expect(tearAt(50, 0, null)).toEqual({ progress: 0, side: null });
  });
});

describe("swipeFor", () => {
  it("finds the swipe behind a tear, either way", () => {
    [60, -120].forEach((dx) => expect(swipeFor(tearAt(dx, WIDTH, null), WIDTH)).toBeCloseTo(dx, 9));
  });
});

describe("finishesTear", () => {
  it("finishes past halfway and closes again before it", () => {
    expect(finishesTear(0.49)).toBe(false);
    expect(finishesTear(0.5)).toBe(false);
    expect(finishesTear(0.51)).toBe(true);
  });
});
