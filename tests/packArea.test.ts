import { createElement, createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PackArea } from "../app/components/PackArea";

const nothing = () => {};
const area = (stored: number) =>
  renderToStaticMarkup(
    createElement(PackArea, {
      areaRef: createRef<HTMLElement>(),
      stored,
      capacity: 3,
      teach: false,
      earningPaused: false,
      secondsToNext: 100,
      syncKey: null,
      onCountdownReady: nothing,
      canOpen: stored > 0,
      onOpen: nothing,
    }),
  );
const buttons = (stored: number) => area(stored).match(/<button[^>]*>/g);

describe("the pack on Home", () => {
  it("is the one button, which keyboards and screen readers can use too", () => {
    const [pack, ...others] = buttons(1) ?? [];
    expect(others).toEqual([]);
    expect(pack).toContain('aria-label="Open pack"');
    expect(pack).not.toMatch(/aria-hidden|tabindex|disabled=""/i);
  });

  it("can't be pressed while there are none", () => {
    expect(buttons(0)?.[0]).toContain('disabled=""');
  });

  it("is a stack of the packs that are ready, with their number on it", () => {
    const behind = (stored: number) => area(stored).match(/data-part="behind"/g)?.length ?? 0;
    expect([0, 1, 2, 3, 5, 13].map(behind)).toEqual([0, 0, 1, 2, 4, 4]);
    expect(area(13)).toMatch(/data-part="count"[^>]*>×(<!-- -->)?13</);
    expect(area(1)).not.toContain('data-part="count"');
    // The stack is a picture, so screen readers get it in words.
    expect(area(3)).toContain("3 packs ready");
  });
});
