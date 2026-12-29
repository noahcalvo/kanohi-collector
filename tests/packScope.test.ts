import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PackScope } from "../app/components/PackScope";
import type { LookMask } from "../lib/types";

const masks: LookMask[] = [
  { mask_id: "7", name: "Huna", rarity: "COMMON", level: 4, colors_to_find: 3 },
  { mask_id: "3", name: "Miru", rarity: "RARE", level: null, colors_to_find: 6 },
];
const render = (done: boolean) =>
  renderToStaticMarkup(
    createElement(PackScope, { masks, calm: false, done, onFound: () => {} }),
  );
const count = (markup: string, part: string) => markup.split(`data-scope="${part}"`).length - 1;

describe("PackScope", () => {
  it("starts with the scope over the pack, and nothing found", () => {
    const markup = render(false);
    expect(count(markup, "ring")).toBe(1);
    expect(count(markup, "film")).toBe(1);
    expect(count(markup, "found")).toBe(0);
  });

  it("shows both X-rays and no scope once the choice is made", () => {
    const markup = render(true);
    expect(count(markup, "ring")).toBe(0);
    expect(count(markup, "film")).toBe(0);
    expect(count(markup, "found")).toBe(2);
  });

  it("is only for the eyes: the words around it say the same", () => {
    expect(render(false)).toMatch(/^<div[^>]* aria-hidden="true"/);
  });
});
