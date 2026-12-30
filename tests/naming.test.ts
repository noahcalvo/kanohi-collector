import { readFileSync } from "fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { NamingResult, isStray } from "../app/components/NamingDay";
import { SceneQueue } from "../app/components/SceneQueue";
import { NAMING_DAY } from "../lib/story/memories";
import { NAMING, limitName, nameCrab } from "../lib/story/naming";

const words = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();

describe("a name for the crab", () => {
  it("crosses out whatever you typed", () => {
    expect(nameCrab("  Sir Pinch  ")).toEqual({
      how: "crossed",
      name: "Sir Pinch",
      lines: [
        "You write it down carefully: {name}.",
        "You look at the crab. You look at the name.",
        'You cross it out and write "Pewku".',
      ],
    });
  });

  it("has something to say about nothing, and about the right name", () => {
    ["", "   ", "\u200b"].forEach((typed) => expect(nameCrab(typed).how).toBe("blank"));
    ["Pewku", "PEWKU", " pewku "].forEach((typed) => expect(nameCrab(typed).how).toBe("spelled"));
    expect(nameCrab(" PEWKU ").name).toBe("PEWKU");
  });

  it("stops at 24 characters, without cutting one in half", () => {
    expect(limitName("🦀".repeat(30))).toBe("🦀".repeat(24));
    expect(limitName("a".repeat(24))).toHaveLength(24);
  });

  // Each looks like one character, and is made of this many.
  const FLAG = "🇳🇿"; // 2
  const THUMB = "👍🏽"; // 2
  const FAMILY = "👨‍👩‍👧‍👦"; // 7

  it.each([
    ["a flag", FLAG, 2],
    ["a skin tone", THUMB, 2],
    ["a family", FAMILY, 7],
  ])("keeps %s whole, or leaves it out", (_, emoji, size) => {
    const [fits, tooLong] = ["a".repeat(24 - size), "a".repeat(25 - size)];
    expect(limitName(fits + emoji)).toBe(fits + emoji);
    expect(limitName(fits + emoji + "b")).toBe(fits + emoji);
    // Nothing after it takes its place, so a name is never missing its middle.
    expect(limitName(`${tooLong}${emoji}b`)).toBe(tooLong);
  });

  it("cuts a single character that's too long by itself, so the field never empties", () => {
    const endless = `e${"\u0301".repeat(40)}`;
    const cut = `e${"\u0301".repeat(23)}`;
    expect(limitName(endless)).toBe(cut);
    // The same again, however often it's typed on.
    expect(limitName(limitName(endless))).toBe(cut);
    expect(limitName(`${cut}\u0301`)).toBe(cut);
    expect(limitName(` ${endless}`).trim()).not.toBe("");
    expect(limitName(`Bob${endless}`)).toBe("Bob");
  });

  it("counts as before in a browser that can't tell characters apart", () => {
    vi.stubGlobal("Intl", Object.create(Intl, { Segmenter: { value: undefined } }));
    try {
      expect(limitName("🦀".repeat(30))).toBe("🦀".repeat(24));
      expect(limitName("a".repeat(23) + THUMB)).toBe(`${"a".repeat(23)}👍`);
    } finally {
      vi.unstubAllGlobals();
    }
  });
});

describe("the scene", () => {
  const page = (typed: string) =>
    renderToStaticMarkup(createElement(NamingResult, { typed, calm: true, onDone: () => {} }));

  it("shows it as plain text, and reads it once, as crossed out", () => {
    const html = page("<b>שלום</b>");
    expect(html).toContain("&lt;b&gt;שלום&lt;/b&gt;");
    expect(html).toMatch(/<bdi/);
    expect(words(page("Fred")).match(/crossed out/g)).toHaveLength(1);
    expect(words(page("Fred")).match(/Fred/g)).toHaveLength(1);
    // With the brackets, as "For once, nothing gets crossed out." is a line of the story.
    ["", "pewku"].forEach((typed) => expect(page(typed)).not.toContain("(crossed out)"));
    ["Fred", "", "pewku"].forEach((typed) =>
      expect(words(page(typed))).toContain(`${NAMING.ending} Continue`),
    );
  });

  it("draws a line only through a name that's crossed out", () => {
    expect(page("Fred")).toContain("animate-cross-out");
    ["", "pewku"].forEach((typed) => expect(page(typed)).not.toContain("animate-cross-out"));
    // Even one that looks like the place it goes in.
    expect(words(page("{name}"))).toContain("You write it down carefully: {name} (crossed out)");
  });

  it("begins with what you remember, next to the crab, and doesn't give the name away", () => {
    const html = renderToStaticMarkup(
      createElement(SceneQueue, {
        scene: { kind: "memory", keys: [NAMING_DAY], characters: [] },
        more: false,
        company: [],
        onDone: () => {},
        onSkip: () => {},
      }),
    );
    expect(html).toMatch(/role="dialog"[^>]*aria-label="Naming day"/);
    expect(html).toContain("/crab/crab.png");
    const remembered = NAMING.remembered.replace(/\s+/g, " ");
    expect(words(html)).toBe(`${remembered} Naming day Continue`);
  });

  it("takes no key that's held down, or that belongs to the keyboard's own menu", () => {
    const key = { repeat: false, isComposing: false, keyCode: 13 };
    expect(isStray(key)).toBe(false);
    expect(isStray({ ...key, repeat: true })).toBe(true);
    expect(isStray({ ...key, isComposing: true })).toBe(true);
    // Safari has finished composing by the time it tells of the Enter that did it.
    expect(isStray({ ...key, keyCode: 229 })).toBe(true);
  });

  it("never lets the name leave the page", () => {
    const spy = vi.fn();
    vi.stubGlobal("fetch", spy);
    vi.stubGlobal("navigator", { sendBeacon: spy });
    vi.stubGlobal("localStorage", { setItem: spy });
    vi.stubGlobal("sessionStorage", { setItem: spy });
    vi.stubGlobal("history", { pushState: spy, replaceState: spy });
    (["log", "info", "warn", "error", "debug"] as const).forEach((level) =>
      vi.spyOn(console, level).mockImplementation(spy),
    );
    page(nameCrab(limitName("Secret Crab")).name);
    expect(spy).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();

    // Nothing it's made of could send or keep it, and the scene ends without saying anything.
    ["app/components/NamingDay.tsx", "lib/story/naming.ts"].forEach((file) => {
      const code = readFileSync(file, "utf8");
      expect(code).not.toMatch(
        /fetch|storySeen|savedChanges|logger|analytics|Storage|cookie|console|location|history|router/i,
      );
      expect(code).not.toMatch(/onDone\([^)]/);
      expect(code).not.toMatch(/\sname=/);
    });
  });
});
