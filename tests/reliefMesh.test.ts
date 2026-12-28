import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { STRIDE, buildMesh, type Relief } from "../app/lib/relief/mesh";
import { MASK_SHARE, project } from "../app/lib/relief/view";
import { masks } from "../lib/staticData";

const baked = (id: string): Relief =>
  JSON.parse(readFileSync(resolve(__dirname, `../public/masks/${id}/relief.json`), "utf8"));

const relief = (depth: string[]): Relief => ({
  width: depth[0].length,
  height: depth.length,
  tones: depth.map((row) => row.replace(/[^.]/g, "4")),
  depth,
});

// One entry per corner: where it is, which way its block's side faces, the slope of the
// surface there, its pixel, its tone, and what kind of side it's on.
function corners(shape: Relief) {
  const { vertices } = buildMesh(shape);
  return Array.from({ length: vertices.length / STRIDE }, (_, i) => {
    const v = Array.from(vertices.slice(i * STRIDE, (i + 1) * STRIDE));
    return { face: v.slice(3, 6), slope: v.slice(6, 9), x: v[9], y: v[10], tone: v[11], side: v[12] };
  });
}

describe("buildMesh", () => {
  it.each(masks)("builds $name, with every pixel's own tone", ({ mask_id }) => {
    const shape = baked(mask_id);
    const mesh = buildMesh(shape);
    const pixels = shape.tones.join("").replace(/\./g, "").length;
    const fronts = corners(shape).filter(({ side }) => side === 0);

    expect(mesh.count).toBe(mesh.vertices.length / STRIDE);
    expect(fronts).toHaveLength(pixels * 6);
    expect(mesh.vertices.every(Number.isFinite)).toBe(true);
    const shift = (32 - shape.width) / 2;
    expect(fronts.every(({ x, y, tone }) => tone === Number(shape.tones[y][x - shift]))).toBe(true);
  });

  it("treats Kakama's mouth as one flat plate", () => {
    const shape = baked("4");
    const plate = corners(shape).filter(
      ({ x, y, side }) => side === 0 && x >= 13 && x <= 18 && y >= 23 && y <= 28,
    );
    expect(plate.length).toBeGreaterThan(0);
    expect(plate.every(({ slope }) => slope[2] === 1)).toBe(true);
  });

  it("hides the steps of a slope and shows a real edge", () => {
    const row = "aaaabcdefffffpppp";
    const sides = corners(relief([row, row, row, row, row])).filter(
      ({ side, face, y }) => side > 0 && face[0] !== 0 && y === 2,
    );
    const at = (x: number) => sides.filter((corner) => corner.x - (32 - row.length) / 2 === x);

    expect(at(5)[0].side).toBeLessThan(0.5);
    expect(at(13)[0].side).toBe(1);
  });

  it("puts sparkles only on pixels beside an empty one", () => {
    masks.forEach(({ mask_id }) => {
      const shape = baked(mask_id);
      const { rim } = buildMesh(shape);
      const filled = (x: number, y: number) => (shape.tones[y]?.[x] ?? ".") !== ".";
      expect(rim.length).toBeGreaterThan(20);
      rim.forEach(([px, py]) => {
        const x = px + shape.width / 2 - 0.5;
        const y = 15.5 - py;
        const around = [filled(x - 1, y), filled(x + 1, y), filled(x, y - 1), filled(x, y + 1)];
        expect(filled(x, y)).toBe(true);
        expect(around).toContain(false);
      });
    });
  });
});

describe("project", () => {
  it("puts the middle of the mask in the middle, however it is turned", () => {
    [
      { yaw: 0, pitch: 0 },
      { yaw: 0.5, pitch: -0.3 },
    ].forEach((turn) => {
      const { x, y } = project([0, 0, 0], turn);
      expect(x).toBeCloseTo(0.5, 9);
      expect(y).toBeCloseTo(0.5, 9);
    });
  });

  it("gives a still picture's place to a mask that faces the player", () => {
    const edge = (1 - MASK_SHARE) / 2;
    const { x, y } = project([-16, 16, 0], { yaw: 0, pitch: 0 });
    expect(x).toBeCloseTo(edge, 9);
    expect(y).toBeCloseTo(edge, 9);
  });

  it("turns the mask the way the player drags it", () => {
    // Dragged right, a point standing out in front moves right. Dragged down, it moves down.
    expect(project([0, 0, 10], { yaw: 0.3, pitch: 0 }).x).toBeGreaterThan(0.5);
    expect(project([0, 0, 10], { yaw: 0, pitch: 0.3 }).y).toBeGreaterThan(0.5);
  });
});
