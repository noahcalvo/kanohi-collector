import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TutorialSlideshow } from "../app/tutorial/components/TutorialSlideshow";
import { TypedSlide } from "../app/tutorial/components/TypedSlide";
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
    "The water is warm around your ankles. A line of white shells starts here in the shallows and leads up the beach, into the trees.",
    "You pick one up. It has a little hole drilled through it. So does the next one.",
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
/** What a screen reader finds: the letters that are typed are hidden from it. */
const read = (html: string) => html.match(/role="status"[^>]*>([^<]*)</)![1].replace(/&#x27;/g, "'");
const button = (html: string, label: string) =>
  html.match(new RegExp(`<button[^>]*aria-label="${label}"[^>]*>`))![0];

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

describe("Makuta's eyes", () => {
  it("open on his jealousy, and nowhere else", () => {
    const watched = [...DECKS.prologue, ...DECKS.beach].filter(({ eyesAfter }) => eyesAfter);
    expect(watched).toHaveLength(1);
    expect(watched[0].eyesAfter).toMatch(/Makuta, grew jealous$/);
    expect(watched[0].paragraphs[2].startsWith(watched[0].eyesAfter!)).toBe(true);
  });

  const slide = (typing: boolean) =>
    renderToStaticMarkup(
      createElement(TypedSlide, {
        ...DECKS.prologue[1],
        beat: { slide: 1, from: 1, to: 3 },
        typing,
        fast: false,
        startMs: 0,
        voice: "legend",
        onTyped: () => {},
        className: "",
      }),
    );

  it("aren't there before his words are", () => {
    expect(slide(true)).not.toContain("makuta-eyes");
  });

  it("are already open for whoever comes back to the slide, and go on blinking", () => {
    expect(slide(false)).toContain("makuta-eyes");
    expect(slide(false)).toMatch(/animate-blink[ "]/);
  });
});

describe("the tutorial's slides", () => {
  it("put only the text and two arrows on the black ones", () => {
    const html = show("prologue");
    expect(read(html)).toBe(PROLOGUE[0].join(" "));
    expect(words(html)).toContain("Slide 1 of 4");
    expect(html.match(/<button/g)).toHaveLength(2);
    expect(html).not.toMatch(/<h[1-6]|<img|rounded-3xl|shadow-|rounded-full bg-/);
  });

  it("have dots on the beach, and still no heading", () => {
    const html = show("beach");
    expect(read(html)).toBe(BEACH[0].join(" "));
    expect(html.match(/h-1\.5 w-1\.5/g)).toHaveLength(4);
    expect(html).not.toMatch(/<h[1-6]|<img/);
  });

  it("hold the arrows back while the words come, but not on the way back", () => {
    const controls = (html: string) => html.match(/<div class="([^"]*max-w-md[^"]*)"/)![1];
    expect(controls(show("prologue"))).toContain("opacity-0");
    expect(controls(show("prologue", { startAt: "last" }))).toContain("opacity-100");
  });

  it("go back from the beach to the tide, but never before the start", () => {
    expect(button(show("prologue"), "Back")).toMatch(/ disabled=/);
    expect(button(show("beach"), "Back")).not.toMatch(/ disabled=/);
    expect(read(show("prologue", { startAt: "last" }))).toBe(PROLOGUE[3].join(" "));
  });

  it("say that nothing is granted again, once the black slides are over", () => {
    expect(words(show("prologue", { reviewMode: true }))).not.toContain("Review mode");
    expect(words(show("beach", { reviewMode: true }))).toContain("Review mode");
  });
});
