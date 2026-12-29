import { createElement, createRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PackArea } from "../app/components/PackArea";

const nothing = () => {};
const buttons = (stored: number) =>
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
  ).match(/<button[^>]*>/g);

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
});
