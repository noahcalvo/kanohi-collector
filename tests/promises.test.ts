import { describe, expect, it } from "vitest";
import { readPromises, savedPromises } from "../lib/packs/promises";

describe("the colors promised to a look", () => {
  it("keeps each color with its mask", () => {
    expect(savedPromises(["3", "7"], ["blue", null])).toEqual(["3:blue", "7:"]);
    expect(readPromises(["3", "7"], ["3:blue", "7:"])).toEqual(["blue", null]);
    expect(readPromises(["3", "3"], ["3:", "3:light gray"])).toEqual([null, "light gray"]);
  });

  it("promises nothing to a look from before, or to another look", () => {
    expect(readPromises(["3", "7"], [])).toEqual([null, null]);
    expect(readPromises(["3", "8"], ["3:blue", "7:"])).toEqual([null, null]);
    expect(readPromises(["7", "3"], ["3:blue", "7:"])).toEqual([null, null]);
  });

  it("needs the whole id, and as many masks", () => {
    expect(readPromises(["1", "7"], ["13:blue", "7:"])).toEqual([null, null]);
    expect(readPromises(["3"], ["3:blue", "7:"])).toEqual([null]);
    expect(readPromises(["3", "7"], ["3:blue"])).toEqual([null, null]);
    expect(readPromises([], ["3:blue", "7:"])).toEqual([]);
  });
});
