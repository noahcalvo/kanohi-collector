import { readFileSync } from "fs";
import { describe, expect, it } from "vitest";
import { entryText, entryTitle } from "../lib/story/chronicleText";
import { MEMORIES, MEMORY_TEXT, NAMING_DAY } from "../lib/story/memories";
import { NAMING, nameCrab } from "../lib/story/naming";
import { ARRIVALS } from "../lib/story/text";

const FILE = readFileSync(
  "docs/superpowers/specs/2026-12-28-toa-turaga-chronicle/story-memories.md",
  "utf8",
);
/** Every paragraph is in the approved file, word for word. */
const isApproved = (text: string) =>
  text.split("\n\n").forEach((p) => expect(FILE).toContain(`> ${p}\n`));

describe("the words for the memories", () => {
  it("tells the companions' arrivals as approved", () =>
    (["jaller", "maku", "onepu"] as const).forEach((id) => isApproved(ARRIVALS[id])));

  it("tells every memory as approved", () => {
    expect(Object.keys(MEMORY_TEXT)).toEqual([...MEMORIES]);
    Object.values(MEMORY_TEXT).forEach(({ title, text }) => {
      isApproved(text);
      expect(FILE).toContain(`## ${title}\n`);
      // All three paragraphs, together and in their order.
      expect(text.split("\n\n")).toHaveLength(3);
      expect(FILE).toContain(`> ${text.split("\n\n").join("\n\n> ")}\n`);
    });
  });

  it("holds Naming day as approved, whatever you type", () => {
    Object.values(NAMING).forEach(isApproved);
    const cases = ["Fred", "", "pewku"].map(nameCrab);
    expect(cases.map(({ how }) => how)).toEqual(["crossed", "blank", "spelled"]);
    // All lines of a case, together and in their order.
    cases.forEach(({ lines }) => expect(FILE).toContain(`> ${lines.join("\n\n> ")}\n`));
  });

  it("says who you are nowhere, and the crab's name only on Naming day", () => {
    MEMORIES.forEach((key) => {
      const words = `${entryTitle(key)} ${entryText(key)}`;
      expect(words).not.toMatch(/Takua|Takanuva|Jaller|Pakari|Golden|Toa of Light/i);
      if (key !== NAMING_DAY) expect(words).not.toMatch(/Pewku/i);
    });
  });
});
