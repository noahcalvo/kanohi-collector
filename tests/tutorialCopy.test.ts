import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TutorialSlideshow } from "../app/tutorial/components/TutorialSlideshow";
import { DECKS, type DeckName } from "../lib/tutorial/copy";

// Word for word as Noah approved them, in story.md.
const PROLOGUE = [
  [
    "In 2001, LEGO introduced BIONICLE. Its story would span comics, games, books and films.",
    "For some, it began with the rattle of a plastic canister.",
  ],
  [
    "In the time before time...",
    "The Great Spirit Mata Nui watched over a people known as the Matoran. In his honor, they gave their island his name.",
    "But his brother, Makuta, grew jealous and cast him into a deep sleep.",
  ],
  [
    "For a thousand years, the Matoran waited.",
    "The Turaga, elders of the six villages, spoke of a prophecy. Six heroes would come from across the sea to awaken the Great Spirit.",
    "They called them Toa.",
  ],
  [
    "One by one, six canisters washed ashore.",
    "The Toa set out across the island in search of the Kanohi, the Masks of Power.",
    "The tide came in again.",
  ],
];
const BEACH = [
  [
    "Salt. Sand. A sky you don't recognize. You sit up, and a mask slips down your nose: scuffed, pale blue, and yours. You're fairly sure.",
    "Mist hides the rest of the island. Beyond the reef, a small fishing boat drifts in and out of view.",
  ],
  [
    "The first stone sinks. The second skips twice.",
    "The third skips eleven times, all the way out to the reef.",
    "You turn to see who saw.",
  ],
  [
    "The water is warm around your ankles. Far up the beach, a line of white shells winds out of the sea and into the trees.",
    "Each shell has a little hole drilled through it.",
  ],
  [
    "Just inside the trees, six masks rest in the crook of an enormous root. Someone has been very careful to keep them out of the rain.",
    "Kanohi. You know the word for them.",
  ],
];

const words = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
const show = (deck: DeckName, props: { startAt?: "first" | "last"; reviewMode?: boolean } = {}) =>
  renderToStaticMarkup(
    createElement(TutorialSlideshow, {
      deck,
      reviewMode: false,
      onFinish: () => {},
      onBack: () => {},
      ...props,
    }),
  );
/** The class of the button with this label. */
const button = (html: string, label: string) =>
  html.match(new RegExp(`<button[^>]*class="([^"]*)"[^>]*>${label}</button>`))![1];

describe("the tutorial's words", () => {
  it("tells the legend, then wakes you up on the beach", () => {
    expect(DECKS.prologue.map(({ paragraphs }) => paragraphs)).toEqual(PROLOGUE);
    expect(DECKS.beach.map(({ paragraphs }) => paragraphs)).toEqual(BEACH);
  });

  it("leaves only the oldest words alone", () => {
    const alone = [...DECKS.prologue, ...DECKS.beach].filter(({ firstAlone }) => firstAlone);
    expect(alone.map(({ paragraphs }) => paragraphs[0])).toEqual(["In the time before time..."]);
  });
});

describe("the tutorial's slides", () => {
  it("put only the text on the black ones", () => {
    const html = show("prologue");
    expect(words(html)).toBe(`${PROLOGUE[0].join(" ")} Slide 1 of 4 Back Continue`);
    expect(html).not.toMatch(/<h[1-6]|<img|rounded-3xl|shadow-|rounded-full bg-/);
  });

  it("have dots and a card on the beach, and still no heading", () => {
    const html = show("beach");
    expect(words(html)).toBe(`${BEACH[0].join(" ")} Slide 1 of 4 Back Continue`);
    expect(html).toContain("shadow-float");
    expect(html.match(/h-1\.5 w-1\.5/g)).toHaveLength(4);
    expect(html).not.toMatch(/<h[1-6]|<img/);
  });

  it("go back from the beach to the tide, but never before the start", () => {
    expect(button(show("prologue"), "Back")).toContain("invisible");
    expect(button(show("beach"), "Back")).not.toContain("invisible");
    expect(words(show("prologue", { startAt: "last" }))).toContain(PROLOGUE[3].join(" "));
  });

  it("say that nothing is granted again, once the black slides are over", () => {
    expect(words(show("prologue", { reviewMode: true }))).not.toContain("Review mode");
    expect(words(show("beach", { reviewMode: true }))).toContain("Review mode");
  });
});
