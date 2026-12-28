import { readFileSync } from "node:fs";
import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";

const CELL = 8;
const CELLS = 32;

const load = (name: string) => PNG.sync.read(readFileSync(`public/head/${name}.png`));

/** The color of each 8 px cell as "r,g,b", or null where it's see-through. */
function cells(image: PNG): (string | null)[][] {
  const at = (x: number, y: number) => {
    const i = (y * image.width + x) * 4;
    return image.data[i + 3] === 0 ? null : Array.from(image.data.subarray(i, i + 3)).join();
  };
  return Array.from({ length: CELLS }, (_, y) =>
    Array.from({ length: CELLS }, (_, x) => at(x * CELL, y * CELL)),
  );
}

/** The columns of a row that are see-through, between its first and last solid cell. */
function holes(row: (string | null)[]): number[] {
  const solid = row.map((cell, x) => (cell ? x : -1)).filter((x) => x >= 0);
  return row
    .map((cell, x) => (!cell && x > solid[0] && x < solid[solid.length - 1] ? x : -1))
    .filter((x) => x >= 0);
}

describe("the villager head", () => {
  it("is drawn in whole cells on the same grid as the Toa's", () => {
    const image = load("villager");
    expect([image.width, image.height]).toEqual([CELL * CELLS, CELL * CELLS]);
    for (let y = 0; y < image.height; y++) {
      for (let x = 0; x < image.width; x++) {
        const here = (y * image.width + x) * 4;
        const cell = ((y - (y % CELL)) * image.width + (x - (x % CELL))) * 4;
        const same = image.data.readUInt32BE(here) === image.data.readUInt32BE(cell);
        if (!same) throw new Error(`The cell at x ${x}, y ${y} has more than one color`);
      }
    }
  });

  it("uses only the grays of the Toa's head, with no half-transparent pixels", () => {
    const grays = new Set(cells(load("base")).flat());
    const image = load("villager");
    expect(cells(image).flat().filter((cell) => !grays.has(cell))).toEqual([]);
    const alphas = new Set(Array.from(image.data).filter((_, i) => i % 4 === 3));
    expect(Array.from(alphas).sort()).toEqual([0, 255]);
  });

  it("has its eyes exactly where the Toa's are, so every mask fits", () => {
    const head = cells(load("villager"));
    const eyes = cells(load("eyes"));
    for (const y of [9, 10, 11]) {
      const lit = eyes[y].map((cell, x) => (cell ? x : -1)).filter((x) => x >= 0);
      expect(holes(head[y])).toEqual(lit);
    }
  });
});
