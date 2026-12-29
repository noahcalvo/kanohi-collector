import type { Relief } from "./relief/mesh";

/** An X-ray's color for each tone, darkest first. They never hint at the mask's own color. */
export const XRAY_TONES = [
  "#2f5f8f",
  "#4f82b3",
  "#7faad3",
  "#9cc3e6",
  "#b5d5f0",
  "#d9ecfb",
  "#ffffff",
];

export function drawXray(canvas: HTMLCanvasElement, { width, height, tones }: Relief): void {
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return;
  tones.forEach((row, y) =>
    row.split("").forEach((tone, x) => {
      if (tone === ".") return;
      context.fillStyle = XRAY_TONES[Number(tone)];
      context.fillRect(x, y, 1, 1);
    }),
  );
}
