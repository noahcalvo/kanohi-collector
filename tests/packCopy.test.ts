import { describe, expect, it } from "vitest";
import { nextPackLine, packHeadline } from "../lib/packCopy";

describe("packHeadline", () => {
  it("says there are none yet", () => {
    expect(packHeadline(0)).toBe("No packs yet");
  });

  it("counts one pack in the singular", () => {
    expect(packHeadline(1)).toBe("1 pack ready");
  });

  it("counts several packs, up to a raised cap", () => {
    expect(packHeadline(3)).toBe("3 packs ready");
    expect(packHeadline(5)).toBe("5 packs ready");
  });
});

describe("nextPackLine", () => {
  it("shows hours and minutes", () => {
    expect(nextPackLine(5 * 3600 + 42 * 60 + 31)).toBe("Next pack in 5h 42m");
    expect(nextPackLine(3600)).toBe("Next pack in 1h 0m");
  });

  it("shows only minutes under an hour", () => {
    expect(nextPackLine(3599)).toBe("Next pack in 59m");
    expect(nextPackLine(42 * 60 + 10)).toBe("Next pack in 42m");
    expect(nextPackLine(60)).toBe("Next pack in 1m");
  });

  it("doesn't count seconds", () => {
    expect(nextPackLine(59)).toBe("Next pack in less than a minute");
    expect(nextPackLine(1)).toBe("Next pack in less than a minute");
  });

  it("stays calm at zero", () => {
    expect(nextPackLine(0)).toBe("Your next pack is almost here");
  });
});
