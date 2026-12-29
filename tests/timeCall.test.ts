import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { TimeCall } from "../app/components/TimeCall";
import { againLine } from "../lib/packCopy";
import type { TimeCalls } from "../lib/types";

const nothing = () => {};
const shown = (calls: TimeCalls | null, { lost = false, busy = false } = {}) =>
  renderToStaticMarkup(
    createElement(TimeCall, { calls, lost, busy, syncKey: null, onReady: nothing, onCall: nothing }),
  );
const words = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();

describe("calling time forward on Home", () => {
  it("isn't there without Vahi on", () => {
    expect(shown(null)).toBe("");
  });

  it("says what it does, and how many uses are left", () => {
    expect(words(shown({ left: 1, next_in_seconds: null }))).toBe(
      "Call time forward Opens a pack right away. 1 use left.",
    );
    expect(words(shown({ left: 3, next_in_seconds: null }))).toContain("3 uses left.");
  });

  it("only says when to come back once none is left", () => {
    const html = shown({ left: 0, next_in_seconds: 14 * 3600 + 180 });
    expect(html).not.toContain("<button");
    expect(words(html)).toBe("You can call time forward again in 14h 3m");
  });

  it("gives back a pack whose answer was lost, even with Vahi off", () => {
    for (const calls of [null, { left: 0, next_in_seconds: 100 }]) {
      expect(words(shown(calls, { lost: true }))).toBe(
        "Call time forward The pack you called is still waiting for you.",
      );
    }
  });

  it("can't be pressed while a pack is opening", () => {
    expect(shown({ left: 1, next_in_seconds: null }, { busy: true })).toContain('aria-disabled="true"');
  });

  it("counts down in minutes", () => {
    expect(againLine(90)).toBe("You can call time forward again in 1m");
    expect(againLine(59)).toBe("You can call time forward again in less than a minute");
    expect(againLine(0)).toBe("You can call time forward again in a moment");
  });
});
