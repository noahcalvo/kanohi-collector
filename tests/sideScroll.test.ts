import { describe, expect, it } from "vitest";
import { alongRow, restAfterDrag, sidesLeft } from "../app/lib/sideScroll";

// Three heads in room for two, as on a phone.
const at = (scrollLeft: number) => ({ scrollLeft, clientWidth: 156, scrollWidth: 224 });
const END = 68;

describe("a row that scrolls sideways", () => {
  it("knows on which side there's more", () => {
    expect(sidesLeft(at(0))).toEqual({ before: false, after: true });
    expect(sidesLeft(at(30))).toEqual({ before: true, after: true });
    expect(sidesLeft(at(END))).toEqual({ before: true, after: false });
  });

  it("counts as at its end when a browser stops a little short, or pulls past it", () => {
    expect(sidesLeft(at(END - 1.4)).after).toBe(false);
    expect(alongRow(at(END - 1.4))).toBe(1);
    expect(alongRow(at(END + 20))).toBe(1);
    expect(alongRow(at(1.4))).toBe(0);
    expect(alongRow(at(-20))).toBe(0);
  });

  it("is half along in the middle", () => {
    expect(alongRow(at(END / 2))).toBe(0.5);
  });

  it("has nothing on either side when everything fits", () => {
    expect(sidesLeft({ scrollLeft: 0, clientWidth: 156, scrollWidth: 156 })).toEqual({
      before: false,
      after: false,
    });
  });
});

describe("letting go of a dragged row", () => {
  it("goes on to the other end after a quarter of the way", () => {
    expect(restAfterDrag(0, at(END / 4))).toBe(END);
    expect(restAfterDrag(END, at(END - END / 4))).toBe(0);
  });

  it("goes back after less than that", () => {
    expect(restAfterDrag(0, at(10))).toBe(0);
    expect(restAfterDrag(END, at(END - 10))).toBe(END);
  });
});
