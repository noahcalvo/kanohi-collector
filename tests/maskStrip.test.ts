import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { MaskStrip } from "../app/collection/components/MaskStrip";
import { MaskThumb } from "../app/components/MaskThumb";
import { colorToHex } from "../lib/colors";
import type { CollectionMask } from "../lib/types";

const hau = {
  mask_id: "1",
  name: "Hau",
  rarity: "RARE",
  level: 1,
  owned_count: 3,
  // In the order they were found.
  unlocked_colors: ["red", "standard", "blue"],
  equipped_color: "red",
} as CollectionMask;

const strip = (masks: CollectionMask[], toDiscover = 0) =>
  renderToStaticMarkup(
    createElement(MaskStrip, {
      masks,
      toDiscover,
      pickedId: "1",
      colorOf: (mask: CollectionMask) => mask.equipped_color,
      onPick: () => {},
    }),
  );
const dots = (html: string) =>
  Array.from(html.matchAll(/background-color:(#[0-9a-f]{6})/g), ([, hex]) => hex);

describe("the dots under a mask", () => {
  it("are the colors it was found in, gray first", () => {
    expect(dots(strip([hau]))).toEqual(["standard", "red", "blue"].map(colorToHex));
  });

  it("are read out by name", () => {
    expect(strip([hau])).toContain('aria-label="Hau, level 1, found in gray, red and blue"');
  });

  it("say nothing about colors or masks still missing", () => {
    expect(dots(strip([{ ...hau, unlocked_colors: ["red"] }], 12))).toEqual([colorToHex("red")]);
  });

  it("aren't on a small mask that wasn't given any", () => {
    const html = renderToStaticMarkup(
      createElement(MaskThumb, {
        mask: hau,
        color: "red",
        label: "Red",
        caption: "Red",
        picked: false,
        onPick: () => {},
      }),
    );
    expect(dots(html)).toEqual([]);
  });
});
