import { describe, expect, it } from "vitest";
import { TUTORIAL_COPY } from "../lib/tutorial/copy";

const blocks = Object.values(TUTORIAL_COPY);
const html = blocks
  .flatMap((block) => block.slides ?? [])
  .flatMap((slide) => [slide.body ?? "", slide.imageDescription ?? ""])
  .join("\n");

describe("tutorial copy", () => {
  it("leaves styling to the screen", () => {
    expect(html).not.toContain("style=");
  });

  it("labels the last button of each slideshow", () => {
    expect(TUTORIAL_COPY.INTRO_BIONICLE.finalCta).toBe("Learn about mask powers");
    expect(TUTORIAL_COPY.INTRO_MASKS_PURPOSE.finalCta).toBe("Choose your mask");
  });

  it("describes the Turaga slot plainly", () => {
    expect(html).toContain("Grants half of the mask's power");
  });
});
