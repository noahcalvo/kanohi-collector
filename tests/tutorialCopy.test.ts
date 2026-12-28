import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TutorialSlideshow } from "../app/tutorial/components/TutorialSlideshow";
import { TUTORIAL_COPY } from "../lib/tutorial/copy";

const words = (markup: string) => markup.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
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

  it("opens on the beach, with nobody quoted", () => {
    const [beach, ...rest] = TUTORIAL_COPY.INTRO_BIONICLE.slides!;
    expect(beach.quote).toBeUndefined();
    expect(beach.source).toBeUndefined();
    expect(words(beach.body!)).toBe(
      "Salt. Sand. A sky you don't recognize. You sit up, and a mask slips down your nose: " +
        "scuffed, pale blue, and yours. You're fairly sure. " +
        "Mist hides the rest of the island. Somewhere inside it, someone is calling.",
    );
    expect(rest).toHaveLength(3);
    rest.forEach((slide) => expect(slide.quote).toBeTruthy());
  });

  it("explains the company in place of the two slots", () => {
    const slide = TUTORIAL_COPY.INTRO_MASKS_PURPOSE.slides!.find(
      ({ quote }) => quote === "A Turaga carries wisdom, not strength.",
    );
    expect(words(slide!.body!)).toBe(
      "You won't be alone for long. Everyone who joins you wears a mask of their own. " +
        "You wear any mask. Toa wear Rares in their color. Turaga wear Commons in their color. " +
        "Find more masks in someone's color, and they'll trust you with their full power.",
    );
    expect(html).not.toContain("equip two masks");
    expect(html).not.toContain("half of the mask");
  });

  const firstSlide = (step: keyof typeof TUTORIAL_COPY) =>
    renderToStaticMarkup(
      createElement(TutorialSlideshow, {
        stepLabel: "Welcome",
        copy: TUTORIAL_COPY[step],
        reviewMode: false,
        onCompleteRecord: () => {},
      }),
    );

  it("draws no quotation marks, and no line above the text, when nobody is quoted", () => {
    const beach = firstSlide("INTRO_BIONICLE");
    expect(beach).toContain("Salt. Sand.");
    expect(beach).not.toMatch(/<figure|<blockquote|&quot;|border-t/);
    expect(firstSlide("INTRO_MASKS_PURPOSE")).toMatch(/<blockquote[^>]*>&quot;Each of us.*border-t/s);
  });
});
