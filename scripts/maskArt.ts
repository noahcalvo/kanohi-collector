import { readFileSync } from "node:fs";
import { join } from "node:path";
import { PNG } from "pngjs";
import { MASK_COLORS, MASK_SHADES, maskColorSlug } from "../lib/colors";
import { masks } from "../lib/staticData";

// Turns the drawings in art/masks into the files the app uses.
// How to edit a drawing: art/masks/README.md

/** The gray each tone has in a drawing: line, deep, dark, shade, body, light, shine. */
export const TONE_GRAYS = [0, 48, 96, 136, 184, 224, 255];

/** Gray levels per half pixel of depth. */
const DEPTH_STEP = 7;

const SCALE = 8;

export interface Grid {
  width: number;
  height: number;
  /** Row by row. Null is an empty pixel. */
  cells: (number | null)[];
}

export interface Relief {
  width: number;
  height: number;
  /** One text per row, one character per pixel, "." where it's empty. */
  tones: string[];
  /** The same, in half pixels toward the viewer, written in base 36. */
  depth: string[];
}

function readGrid(
  png: Buffer,
  file: string,
  toValue: (gray: number) => number | null,
  allowed: string,
): Grid {
  const { width, height, data } = PNG.sync.read(png);
  const cells = Array.from({ length: width * height }, (_, i) => {
    const [r, g, b, alpha] = Array.from(data.subarray(i * 4, i * 4 + 4));
    const where = `${file}: the pixel at x ${i % width}, y ${Math.floor(i / width)}`;
    if (alpha === 0) return null;
    if (alpha !== 255) throw new Error(`${where} is partly transparent. Make it solid or empty.`);
    const value = r === g && g === b ? toValue(r) : null;
    if (value === null) throw new Error(`${where} is (${r}, ${g}, ${b}). ${allowed}`);
    return value;
  });
  return { width, height, cells };
}

export function readTones(png: Buffer, file: string): Grid {
  return readGrid(
    png,
    file,
    (gray) => (TONE_GRAYS.includes(gray) ? TONE_GRAYS.indexOf(gray) : null),
    `Use one of these grays: ${TONE_GRAYS.join(", ")}.`,
  );
}

export function readDepth(png: Buffer, file: string): Grid {
  return readGrid(
    png,
    file,
    (gray) => (gray % DEPTH_STEP === 0 && gray / DEPTH_STEP < 36 ? gray / DEPTH_STEP : null),
    `Use a gray that is a multiple of ${DEPTH_STEP}, up to ${DEPTH_STEP * 35}.`,
  );
}

export function renderMask(tones: Grid, shades: readonly string[], scale = SCALE): Buffer {
  const image = new PNG({ width: tones.width * scale, height: tones.height * scale });
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const tone = tones.cells[Math.floor(y / scale) * tones.width + Math.floor(x / scale)];
      if (tone === null) continue;
      image.data.set(Buffer.from(`${shades[tone].slice(1)}ff`, "hex"), (y * image.width + x) * 4);
    }
  }
  return PNG.sync.write(image);
}

export function toRelief(tones: Grid, depth: Grid, file: string): Relief {
  const { width, height } = tones;
  if (width !== depth.width || height !== depth.height)
    throw new Error(`${file}: the tone and depth drawings aren't the same size.`);
  const mismatch = tones.cells.findIndex((tone, i) => (tone === null) !== (depth.cells[i] === null));
  if (mismatch >= 0)
    throw new Error(
      `${file}: only one of the two drawings has a pixel at x ${mismatch % width}, y ${Math.floor(mismatch / width)}.`,
    );
  const rows = ({ cells }: Grid) =>
    Array.from({ length: height }, (_, y) =>
      cells
        .slice(y * width, (y + 1) * width)
        .map((value) => (value === null ? "." : value.toString(36)))
        .join(""),
    );
  return { width, height, tones: rows(tones), depth: rows(depth) };
}

/** Every generated file, by its path under public/masks. */
export function bakeAll(artDir: string): Map<string, Buffer> {
  const files = new Map<string, Buffer>();
  for (const { mask_id: id } of masks) {
    const read = (name: string) => readFileSync(join(artDir, name));
    const tones = readTones(read(`${id}-tone.png`), `${id}-tone.png`);
    const depth = readDepth(read(`${id}-depth.png`), `${id}-depth.png`);
    for (const color of MASK_COLORS)
      files.set(`${id}/${maskColorSlug(color)}.png`, renderMask(tones, MASK_SHADES[color]));
    files.set(`${id}/relief.json`, Buffer.from(JSON.stringify(toRelief(tones, depth, id))));
  }
  return files;
}
