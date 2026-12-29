import { describe, expect, it } from "vitest";
import { isGrayish } from "../lib/colors";
import { alliesPixels } from "../lib/revealEffects";
import { ALLIES } from "../lib/story/milestones";

describe("the pixels around a region's title", () => {
  it.each(ALLIES)("can be seen on the pale page in $region", (allies) => {
    const colors = alliesPixels(allies);
    expect(colors).toHaveLength(4);
    colors.forEach((color) => {
      expect(color).toMatch(/^#[0-9a-f]{6}$/);
      expect(isGrayish(color)).toBe(false);
    });
  });
});
