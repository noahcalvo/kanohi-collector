import type { Turn } from "../revealMotion";

// How the relief is seen. Lengths are in mask pixels, with the middle of the mask at zero.

export type Vec3 = [number, number, number];

/** How far away the eye is. */
export const EYE = 95;

/** Half of what the canvas shows: a 32 pixel mask, and room around it to turn. */
export const HALF_VIEW = 20.5;

/** A mask's share of the canvas, so its still picture can take the same place. */
export const MASK_SHARE = 32 / (HALF_VIEW * 2);

/** The color of a mask the player hasn't seen yet. */
export const DARK_SHAPE = "#455778";

/** A turn as a 3 by 3 matrix, column by column, as WebGL wants it. */
export function turnMatrix({ yaw, pitch }: Turn): number[] {
  const cy = Math.cos(yaw);
  const sy = Math.sin(yaw);
  const cx = Math.cos(pitch);
  const sx = Math.sin(pitch);
  return [cy, sx * sy, -cx * sy, 0, cx, sx, sy, -sx * cy, cx * cy];
}

/** Where a point of the mask lands on the canvas: shares of it from the top left. */
export function project(point: Vec3, turn: Turn, zoom = 1): { x: number; y: number } {
  const m = turnMatrix(turn);
  const [x, y, z] = [0, 1, 2].map((r) => m[r] * point[0] + m[3 + r] * point[1] + m[6 + r] * point[2]);
  const scale = ((EYE / (EYE - z)) * zoom) / HALF_VIEW;
  return { x: (x * scale + 1) / 2, y: (1 - y * scale) / 2 };
}
