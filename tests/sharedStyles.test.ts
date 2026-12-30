import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import postcss, { type AcceptedPlugin, type Root } from "postcss";
import tailwindcss from "tailwindcss";
import { beforeAll, describe, expect, it } from "vitest";

import config from "../tailwind.config";

const cssPath = resolve(__dirname, "../app/globals.css");
const markup = '<div class="card opaque-card button-primary button-secondary button-quiet button-night bg-yellow-50 p-2 py-3">';

describe("shared card and button styles", () => {
  let root: Root;

  beforeAll(async () => {
    // tailwindcss types its plugin against its own nested copy of postcss.
    const tailwind = tailwindcss({ ...config, content: [{ raw: markup }] }) as AcceptedPlugin;
    const result = await postcss([tailwind]).process(readFileSync(cssPath, "utf8"), { from: cssPath });
    root = postcss.parse(result.css);
  });

  // Position of the top-level rule with exactly this selector, or -1.
  const indexOfRule = (selector: string) =>
    root.nodes.findIndex((node) => node.type === "rule" && node.selector === selector);

  it.each([".card", ".opaque-card", ".button-primary", ".button-secondary", ".button-quiet", ".button-night"])(
    "lets utilities override %s",
    (selector) => {
      const shared = indexOfRule(selector);

      expect(shared).toBeGreaterThanOrEqual(0);
      expect(shared).toBeLessThan(indexOfRule(".bg-yellow-50"));
      expect(shared).toBeLessThan(indexOfRule(".p-2"));
    },
  );
});

describe("the shadow under mask and pack art", () => {
  const { art, "art-far": far, "art-near": near } = config.theme!.extend!.dropShadow as Record<
    string,
    string | string[]
  >;

  it("comes apart into the same two shadows, for Safari to keep while the art is animated", () => {
    expect([far, near]).toEqual(art);
  });

  it("is never whole around a face, whose eyes are animated", () => {
    const picture = readFileSync(resolve(__dirname, "../app/components/HeroImage.tsx"), "utf8");
    expect(picture.match(/drop-shadow-art[\w-]*/g)).toEqual(["drop-shadow-art-near", "drop-shadow-art-far"]);
  });
});
