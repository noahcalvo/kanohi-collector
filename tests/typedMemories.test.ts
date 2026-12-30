import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MemoryScene } from "../app/components/MemoryScene";
import { NamingDay, NamingResult } from "../app/components/NamingDay";
import { typingTimes } from "../app/lib/typing";
import { MEMORIES, MEMORY_TEXT, NAMING_DAY, type MemoryKey } from "../lib/story/memories";
import { NAMING, nameCrab } from "../lib/story/naming";

const page = { more: false, onDone: () => {}, onSkip: () => {} };
const memory = (sceneKey: MemoryKey, calm = false) =>
  renderToStaticMarkup(
    sceneKey === NAMING_DAY
      ? createElement(NamingDay, { calm, ...page })
      : createElement(MemoryScene, { sceneKey, calm, ...page }),
  );
const result = (typed: string, calm = false) =>
  renderToStaticMarkup(createElement(NamingResult, { typed, calm, onDone: () => {} }));

/** When what fades in does, in the order it's on the page. The last one is Continue. */
const fades = (html: string) =>
  Array.from(html.matchAll(/animate-reveal-fade[^>]*?--at:(\d+)ms/g), ([, ms]) => Number(ms));
const last = <T,>(list: T[]) => list[list.length - 1];
const typedFor = (text: string) => last(typingTimes(text.split("\n\n").join("\n")))!;

describe("a memory", () => {
  it.each([...MEMORIES])("%s has no letters yet at first, but room for them all", (key) => {
    const text = key === NAMING_DAY ? NAMING.remembered : MEMORY_TEXT[key].text;
    text.split("\n\n").forEach((paragraph) => {
      const escaped = paragraph.replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
      expect(memory(key)).toContain(`<p><span class="opacity-0">${escaped}</span></p>`);
      // With reduced motion they're simply there.
      expect(memory(key, true)).toContain(`<p>${escaped}</p>`);
    });
  });

  it.each([...MEMORIES])("%s has its title and Continue after its last letter", (key) => {
    const text = key === NAMING_DAY ? NAMING.remembered : MEMORY_TEXT[key].text;
    const [title, end] = fades(memory(key)).slice(-2);
    expect(title).toBeGreaterThan(typedFor(text) + 1000);
    expect(end).toBeGreaterThan(title);
    expect(end).toBeLessThan(14_000);
  });

  it("lets the wave break before the first morning's words", () => {
    const lead = (key: MemoryKey) => fades(memory(key)).slice(-2)[0] - typedFor(MEMORY_TEXT[key].text);
    expect(lead("memory:first-morning")).toBeGreaterThan(lead("memory:starfish") + 1000);
  });
});

describe("what becomes of the crab's name", () => {
  it.each(["Fred", "", "pewku"])("is typed, and Continue waits for the end: %s", (typed) => {
    const { name, lines } = nameCrab(typed);
    const text = [...lines, NAMING.ending].join("\n").replace("{name}", name);
    expect(last(fades(result(typed)))).toBeGreaterThan(typedFor(text) + 1000);
    expect(result(typed)).toContain("opacity-0");
    expect(result(typed, true)).not.toContain('class="opacity-0"');
  });

  it("doesn't stop at the signs in a name", () => {
    const end = (name: string) => last(fades(result(name)))!;
    expect(end("?".repeat(24))).toBe(end("a".repeat(24)));
    expect(end('Mr. "P", Esq.')).toBe(end("a".repeat(13)));
  });

  it("crosses it out when the words say so, and not before the name is there", () => {
    const at = (name: string) =>
      Number(/animate-cross-out[^>]*--at:(\d+)ms/.exec(result(name))?.[1]);
    const before = (name: string) =>
      typedFor(`You write it down carefully: ${name}.\nYou look at the crab. You look at the name.\nYou cross it out`);
    expect(at("Fred")).toBeGreaterThan(before("Fred"));
    // Not even by a name that says it first.
    expect(at("You cross it out")).toBeGreaterThan(before("You cross it out"));
  });
});
