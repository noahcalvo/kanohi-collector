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
