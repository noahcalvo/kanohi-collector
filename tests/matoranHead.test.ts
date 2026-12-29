import { readFileSync } from "node:fs";
import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import { headRaise } from "../app/components/Head";
import { masks } from "../lib/staticData";
import type { CharacterId, Mask } from "../lib/types";

const SIZE = 256;
const CELL = 8;
const load = (path: string) => PNG.sync.read(readFileSync(`public/${path}.png`));
const solid = (image: PNG, x: number, y: number) =>
  x >= 0 && y >= 0 && x < SIZE && y < SIZE && image.data[(y * SIZE + x) * 4 + 3] > 0;

/** How many of the drawing's pixels a test holds for. */
function count(test: (x: number, y: number) => boolean): number {
  let n = 0;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (test(x, y)) n++;
  return n / (CELL * CELL);
}

describe("the Matoran head", () => {
  const head = load("matoran-head/base");
  const eyes = load("matoran-head/eyes");

  it("is as large as the Toa's, with holes where its eyes are", () => {
    [head, eyes].forEach((image) => expect([image.width, image.height]).toEqual([SIZE, SIZE]));
    expect(count((x, y) => solid(eyes, x, y))).toBe(22);
    expect(count((x, y) => solid(eyes, x, y) && solid(head, x, y))).toBe(0);
  });

  // Heights are in pixels of a 128 pixel picture, so each is two of these.
  const covers = (wearer: CharacterId, { mask_id, maskOffsetY = 0, maskScale = 1 }: Mask) => {
    const mask = load(`masks/${mask_id}/standard`);
    const down = (maskOffsetY + headRaise(wearer, mask_id)) * 2;
    // A mask grows from its middle.
    const at = (v: number) => Math.floor((v + 0.5 - SIZE / 2) / maskScale + SIZE / 2);
    return (x: number, y: number) => solid(mask, at(x), at(y - down));
  };
  const shown = (picture: PNG, wearer: CharacterId, mask: Mask) => {
    const covered = covers(wearer, mask);
    // Not the row of studs above the Toa's eyes.
    return count((x, y) => y > SIZE / 5 && solid(picture, x, y) && !covered(x, y));
  };

  it.each(masks)("shows its eyes through $name about as well as a Toa's", (mask) => {
    const toa = shown(load("head/eyes"), "tahu", mask);
    expect(shown(eyes, "you", mask)).toBeGreaterThanOrEqual(toa - 1);
  });

  it.each(["you", "vakama"] as const)("doesn't stick out around the Huna on %s", (wearer) => {
    const worn = load(wearer === "you" ? "matoran-head/base" : "head/base");
    const huna = masks.find(({ name }) => name === "Huna")!;
    const covered = covers(wearer, huna);
    const row = Array.from({ length: SIZE }, (_, x) => x);
    // Down to the cheeks. The jaw is wider than any mask.
    const sticksOut = count((x, y) => {
      if (y > SIZE * 0.55 || !solid(worn, x, y)) return false;
      return !row.slice(0, x + 1).some((i) => covered(i, y)) || !row.slice(x).some((i) => covered(i, y));
    });
    expect(sticksOut).toBeLessThan(4);
  });
});
