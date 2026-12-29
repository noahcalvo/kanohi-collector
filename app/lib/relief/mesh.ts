import type { Vec3 } from "./view";

/** `public/masks/<id>/relief.json`, made by `yarn masks:bake`. "." is an empty pixel. */
export interface Relief {
  width: number;
  height: number;
  /** A tone per pixel, 0 to 6. */
  tones: string[];
  /** How far forward each pixel stands, in half pixels, as one base 36 digit. */
  depth: string[];
}

export interface ReliefMesh {
  /** Corners of triangles, `STRIDE` numbers each. */
  vertices: Float32Array;
  /** How many corners. */
  count: number;
  /** Points on the mask's edges, where a sparkle can sit. */
  rim: Vec3[];
}

/** Position 3, the way its side faces 3, slope of the surface 3, pixel 2, tone 1, side 1. */
export const STRIDE = 13;

/** Kinds of side. The front of a block takes the light of the surface it's part of. */
const FRONT = 0;
/** A step that carries on the slope around it takes its pixel's own shade, so it can't be seen. */
const CURVE = 0.3;
const SMALL_EDGE = 0.6;
const EDGE = 1;

/** The depth that sits at the middle of the turn. */
const MIDDLE = 7;
/** How far each block reaches behind its lowest neighbor. */
const THICKNESS = 2.5;
/** A patch this wide and high at one depth is a flat plate. */
const PLATE = 5;

const NEIGHBORS = [
  [-1, 0],
  [1, 0],
  [0, -1],
  [0, 1],
];

/** One block per pixel, standing as far forward as the relief says. */
export function buildMesh({ width, height, tones, depth }: Relief): ReliefMesh {
  const depthAt = (x: number, y: number): number | null =>
    x < 0 || y < 0 || x >= width || y >= height || tones[y][x] === "."
      ? null
      : parseInt(depth[y][x], 36) / 2;

  const plates = new Set<number>();
  for (let y = 0; y + PLATE <= height; y += 1) {
    for (let x = 0; x + PLATE <= width; x += 1) {
      const z = depthAt(x, y);
      if (z === null) continue;
      const patch = Array.from({ length: PLATE * PLATE }, (_, i) => [
        x + (i % PLATE),
        y + Math.floor(i / PLATE),
      ]);
      if (patch.every(([px, py]) => depthAt(px, py) === z)) {
        patch.forEach(([px, py]) => plates.add(py * width + px));
      }
    }
  }
  const onPlate = (x: number, y: number) => plates.has(y * width + x);

  // How steeply the surface falls away around a pixel, measured over three pixels each way.
  const slopeAt = (x: number, y: number): [number, number] => {
    const z = depthAt(x, y) ?? 0;
    const near = (nx: number, ny: number) => depthAt(nx, ny) ?? z;
    let across = 0;
    let up = 0;
    for (let k = 1; k <= 3; k += 1) {
      across += (near(x - k, y) - near(x + k, y)) / (2 * k);
      up += (near(x, y + k) - near(x, y - k)) / (2 * k);
    }
    return [across / 3, up / 3];
  };

  // Averaged with its neighbors on the same surface, so half-pixel steps don't show in the light.
  const smoothSlopeAt = (x: number, y: number): [number, number] => {
    if (onPlate(x, y)) return [0, 0];
    const z = depthAt(x, y) ?? 0;
    let across = 0;
    let up = 0;
    let count = 0;
    for (let ny = y - 1; ny <= y + 1; ny += 1) {
      for (let nx = x - 1; nx <= x + 1; nx += 1) {
        const other = depthAt(nx, ny);
        if (other === null || Math.abs(other - z) > THICKNESS || onPlate(nx, ny)) continue;
        const slope = slopeAt(nx, ny);
        across += slope[0];
        up += slope[1];
        count += 1;
      }
    }
    return [across / count, up / count];
  };

  const corners: number[] = [];
  const rim: Vec3[] = [];

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const z = depthAt(x, y);
      if (z === null) continue;

      const tone = Number(tones[y][x]);
      const own = slopeAt(x, y);
      const [across, up] = smoothSlopeAt(x, y);
      const length = Math.hypot(across, up, 1);
      const slope: Vec3 = [across / length, up / length, 1 / length];
      const around = NEIGHBORS.map(([dx, dy]) => depthAt(x + dx, y + dy));

      const left = x - width / 2;
      const right = left + 1;
      const top = 16 - y;
      const bottom = top - 1;
      const front = z - MIDDLE;
      const back = Math.min(z, ...around.map((d) => d ?? z)) - THICKNESS - MIDDLE;
      // Every mask is centered on 32 columns, so light crosses wide and narrow ones alike.
      const column = x + (32 - width) / 2;

      const quad = (a: Vec3, b: Vec3, c: Vec3, d: Vec3, faces: Vec3, side: number) =>
        [a, b, c, a, c, d].forEach((p) =>
          corners.push(...p, ...faces, ...slope, column, y, tone, side),
        );

      quad(
        [left, bottom, front],
        [right, bottom, front],
        [right, top, front],
        [left, top, front],
        [0, 0, 1],
        FRONT,
      );
      quad(
        [right, bottom, back],
        [left, bottom, back],
        [left, top, back],
        [right, top, back],
        [0, 0, -1],
        EDGE,
      );

      // In the order of NEIGHBORS. Hidden sides, against a pixel as far forward, are left out.
      const sides: Array<[Vec3, Vec3, Vec3, Vec3, Vec3]> = [
        [[left, bottom, back], [left, bottom, front], [left, top, front], [left, top, back], [-1, 0, 0]],
        [[right, bottom, front], [right, bottom, back], [right, top, back], [right, top, front], [1, 0, 0]],
        [[left, top, front], [right, top, front], [right, top, back], [left, top, back], [0, 1, 0]],
        [[left, bottom, back], [right, bottom, back], [right, bottom, front], [left, bottom, front], [0, -1, 0]],
      ];
      sides.forEach(([a, b, c, d, faces], i) => {
        const other = around[i];
        if (other !== null && other >= z) return;
        quad(a, b, c, d, faces, sideKind(other === null ? null : z - other, i < 2 ? own[0] : own[1]));
      });

      // Not in the dark of eyes and vents, nor around the chin.
      if (around.includes(null) && y < 26 && tone > 0) rim.push([left + 0.5, top - 0.5, front]);
    }
  }

  return { vertices: new Float32Array(corners), count: corners.length / STRIDE, rim };
}

/** `step` is how far the next pixel drops, or null if there is none. */
function sideKind(step: number | null, slope: number): number {
  if (step === null) return EDGE;
  const curved = step <= 1 || (step <= 1.8 * Math.abs(slope) && step < 5);
  if (curved) return CURVE;
  return step > 3 ? EDGE : SMALL_EDGE;
}

export async function loadRelief(maskId: string): Promise<Relief> {
  const response = await fetch(`/masks/${maskId}/relief.json`);
  if (!response.ok) throw new Error(`No relief for mask ${maskId}`);
  return (await response.json()) as Relief;
}

export async function loadMesh(maskId: string): Promise<ReliefMesh> {
  return buildMesh(await loadRelief(maskId));
}
