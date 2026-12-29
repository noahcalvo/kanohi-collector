import { existsSync, readFileSync } from "node:fs";
import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import { MASK_COLORS, MASK_SHADES, maskColorSlug } from "../lib/colors";
import { masks } from "../lib/staticData";
import { bakeAll, readDepth, readTones, renderMask, toRelief, type Grid } from "../scripts/maskArt";

function png(rows: (number | null)[][], { alpha = 255 } = {}): Buffer {
  const image = new PNG({ width: rows[0].length, height: rows.length });
  rows.flat().forEach((gray, i) =>
    image.data.set(gray === null ? [0, 0, 0, 0] : [gray, gray, gray, alpha], i * 4),
  );
  return PNG.sync.write(image);
}

const grid = (rows: (number | null)[][]): Grid => ({
  width: rows[0].length,
  height: rows.length,
  cells: rows.flat(),
});

const pixelAt = (image: PNG, x: number, y: number) => {
  const at = (y * image.width + x) * 4;
  return image.data.subarray(at, at + 4);
};

/** Decoded pixels for a picture, so another zlib version can't fail the test. */
function samePixels(a: Buffer, b: Buffer): boolean {
  const [left, right] = [PNG.sync.read(a), PNG.sync.read(b)];
  return left.width === right.width && left.data.equals(right.data);
}

describe("reading the drawings", () => {
  it("reads tones, depths and empty pixels", () => {
    expect(readTones(png([[0, 184, null, 255]]), "7-tone.png").cells).toEqual([0, 4, null, 6]);
    expect(readDepth(png([[0, 7, null, 238]]), "7-depth.png").cells).toEqual([0, 1, null, 34]);
  });

  it("names the file and pixel when a gray isn't one of the seven tones", () => {
    expect(() => readTones(png([[0, 50]]), "7-tone.png")).toThrow(/7-tone\.png.*x 1.*y 0.*50/);
  });

  it("names the file and pixel when a depth is between two steps", () => {
    expect(() => readDepth(png([[7, 9]]), "7-depth.png")).toThrow(/7-depth\.png.*x 1.*y 0.*9/);
  });

  it("refuses half-transparent pixels", () => {
    expect(() => readTones(png([[0]], { alpha: 128 }), "7-tone.png")).toThrow(/transparent/);
  });

  it("refuses tone and depth drawings that cover different pixels", () => {
    expect(() => toRelief(grid([[4, 4]]), grid([[3, null]]), "7")).toThrow(/x 1.*y 0/);
    expect(() => toRelief(grid([[4, 4]]), grid([[3]]), "7")).toThrow(/size/);
  });
});

describe("making the pictures", () => {
  it("paints each tone in its shade, 8 times larger, and leaves holes empty", () => {
    const out = PNG.sync.read(renderMask(grid([[4, null]]), MASK_SHADES.red));
    expect([out.width, out.height]).toEqual([16, 8]);
    expect(`#${pixelAt(out, 7, 7).toString("hex", 0, 3)}`).toBe(MASK_SHADES.red[4]);
    expect(pixelAt(out, 8, 0)[3]).toBe(0);
  });

  it("writes a relief as one row of text per row of pixels", () => {
    expect(toRelief(grid([[4, null], [0, 6]]), grid([[34, null], [0, 9]]), "7")).toEqual({
      width: 2,
      height: 2,
      tones: ["4.", "06"],
      depth: ["y.", "09"],
    });
  });
});

describe("the masks' art", () => {
  const files = bakeAll("art/masks");

  it.each(masks)("$name has a picture in every color, and a relief", (mask) => {
    for (const color of MASK_COLORS)
      expect(files.has(`${mask.mask_id}/${maskColorSlug(color)}.png`)).toBe(true);
    expect(files.has(`${mask.mask_id}/relief.json`)).toBe(true);
  });

  it("sinks the Miru's dark mouth behind the brow, lip and jaw around it", () => {
    const { tones, depth } = JSON.parse(files.get("3/relief.json")!.toString());
    const at = (x: number, y: number) => parseInt(depth[y][x], 36) / 2;
    const isDark = (x: number, y: number) => Number(tones[y][x]) <= 3;
    const [brow, lip] = [19, 26];
    for (let x = 12; x <= 19; x += 1) {
      for (const y of [20, 21, 22]) expect(at(x, brow) - at(x, y)).toBeGreaterThanOrEqual(3);
      for (const y of [25, 27]) expect(at(x, lip) - at(x, y)).toBeGreaterThanOrEqual(2);
    }
    for (const y of [28, 29]) {
      const inside = [9, 10, 11].find((x) => isDark(x, y))!;
      expect(at(inside - 1, y)).toBeGreaterThan(at(inside, y));
    }
  });

  it("slopes the Kakama's face up to its square mouth, with the gills standing in front of it", () => {
    const { width, depth } = JSON.parse(files.get("4/relief.json")!.toString());
    const at = (x: number, y: number) => parseInt(depth[y][x], 36) / 2;
    const mouth = at(16, 24);
    const mirrored = (x: number) => [x, width - 1 - x];

    // Down the bridge and in from each side, it rises in small steps, never a cliff.
    const bridge = [14, 15, 16, 17, 18, 19, 20, 21].map((y) => at(16, y));
    const sides = [0, 1].map((side) =>
      [4, 5, 6, 7, 8, 9, 10, 11, 12].map((x) => at(mirrored(x)[side], x < 9 ? 18 : 21)),
    );
    for (const slope of [bridge, ...sides]) {
      expect(slope[slope.length - 1]).toBe(mouth);
      expect(mouth - slope[0]).toBeGreaterThanOrEqual(2);
      slope.slice(1).forEach((z, i) => {
        expect(z - slope[i]).toBeGreaterThanOrEqual(0);
        expect(z - slope[i]).toBeLessThanOrEqual(1);
      });
    }

    for (const x of [10, 11, 12].flatMap(mirrored))
      for (const y of [27, 28]) expect(at(x, y)).toBeGreaterThan(mouth);
    for (const x of mirrored(0)) expect(at(x, 24)).toBeLessThan(mouth);
  });

  it("matches what is in public/masks (if not, run: yarn masks:bake)", () => {
    for (const [path, data] of Array.from(files)) {
      const saved = `public/masks/${path}`;
      expect(existsSync(saved), `${saved} is missing`).toBe(true);
      const same = path.endsWith(".png")
        ? samePixels(readFileSync(saved), data)
        : readFileSync(saved, "utf8") === data.toString();
      expect(same, `${saved} is out of date`).toBe(true);
    }
  });
});
