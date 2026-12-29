import { describe, expect, it } from "vitest";
import { MASK_COLORS } from "../lib/colors";
import { isPale, maskFinish, packLight, sparkleGapMs } from "../lib/maskFinish";

describe("maskFinish", () => {
  it("brushes gray and glosses every other color, whatever the rarity", () => {
    (["COMMON", "RARE"] as const).forEach((rarity) =>
      MASK_COLORS.forEach((color) =>
        expect(maskFinish(color, rarity)).toBe(color === "standard" ? "brushed" : "glossy"),
      ),
    );
  });

  it("melts a Mythic mask", () => {
    expect(maskFinish("gold", "MYTHIC")).toBe("molten");
    expect(maskFinish("standard", "MYTHIC")).toBe("molten");
  });

  it("treats a color it doesn't know as gray, like the pictures do", () => {
    expect(maskFinish("#ff0000", "COMMON")).toBe("brushed");
  });
});

describe("sparkleGapMs", () => {
  it("never sparkles on a Common mask, and most often on a Mythic one", () => {
    expect(sparkleGapMs("COMMON")).toBeNull();
    expect(sparkleGapMs("MYTHIC")!).toBeLessThan(sparkleGapMs("RARE")!);
  });
});

describe("packLight", () => {
  it("shines in the color of the best mask, wherever it is", () => {
    expect(packLight(["COMMON", "COMMON"])).toBe("COMMON");
    expect(packLight(["RARE", "COMMON"])).toBe("RARE");
    expect(packLight(["COMMON", "RARE"])).toBe("RARE");
    expect(packLight(["RARE", "MYTHIC"])).toBe("MYTHIC");
    expect(packLight([])).toBe("COMMON");
  });
});

describe("isPale", () => {
  it("is for the colors that would melt into a pale page", () => {
    expect(MASK_COLORS.filter(isPale)).toEqual(["white", "light gray"]);
  });
});
