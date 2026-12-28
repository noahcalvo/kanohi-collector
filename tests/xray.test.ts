import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { Relief } from "../app/lib/relief/mesh";
import { XRAY_TONES, drawXray } from "../app/lib/xray";
import { masks } from "../lib/staticData";

const reliefOf = (id: string): Relief =>
  JSON.parse(readFileSync(resolve(__dirname, `../public/masks/${id}/relief.json`), "utf8"));

/** Remembers each square and the color it was filled with. */
function fakeCanvas() {
  const squares: Array<{ at: number[]; color: string }> = [];
  const context = {
    fillStyle: "",
    fillRect(...at: number[]) {
      squares.push({ at, color: this.fillStyle });
    },
  };
  const canvas = { width: 0, height: 0, getContext: () => context };
  return { squares, canvas: canvas as unknown as HTMLCanvasElement };
}

describe("drawXray", () => {
  it.each(masks.map(({ mask_id, name }) => [name, mask_id]))("draws %s in ice blues", (_, id) => {
    const relief = reliefOf(id);
    const { canvas, squares } = fakeCanvas();
    drawXray(canvas, relief);

    expect([canvas.width, canvas.height]).toEqual([relief.width, relief.height]);
    // Every pixel of the mask once, in the ice blue for its tone, and nothing where it's empty.
    const expected = relief.tones.flatMap((row, y) =>
      row.split("").flatMap((tone, x) =>
        tone === "." ? [] : [{ at: [x, y, 1, 1], color: XRAY_TONES[Number(tone)] }],
      ),
    );
    expect(squares).toEqual(expected);
    expect(squares.every(({ color }) => XRAY_TONES.includes(color))).toBe(true);
  });
});
