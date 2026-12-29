import { describe, expect, it } from "vitest";
import { firstPlace, nextPlace, type Place } from "../lib/tutorial/slides";

const slides = [{}, { firstAlone: true }, {}];
const go = (place: Place, action: "next" | "back") => nextPlace(place, action, slides);

describe("going through a deck", () => {
  it("starts at its first slide, or at its last one when coming back", () => {
    expect(firstPlace(slides, "first")).toEqual({ index: 0, whole: true });
    expect(firstPlace(slides, "last")).toEqual({ index: 2, whole: true });
    expect(firstPlace(slides.slice(1), "first")).toEqual({ index: 0, whole: false });
  });

  it("shows the rest of a slide before it goes on, however fast the player is", () => {
    const alone = go({ index: 0, whole: true }, "next");
    expect(alone).toEqual({ index: 1, whole: false });
    const whole = go(alone as Place, "next");
    expect(whole).toEqual({ index: 1, whole: true });
    expect(go(whole as Place, "next")).toEqual({ index: 2, whole: true });
  });

  it("goes back from the lone line, and finds the slide whole when it comes back to it", () => {
    expect(go({ index: 1, whole: false }, "back")).toEqual({ index: 0, whole: true });
    expect(go({ index: 2, whole: true }, "back")).toEqual({ index: 1, whole: true });
  });

  it("leaves the deck at either end", () => {
    expect(go({ index: 2, whole: true }, "next")).toBe("after");
    expect(go({ index: 0, whole: true }, "back")).toBe("before");
  });
});
