// Server/client-safe color utilities

/** Every color a mask is drawn in. These names are stored in the database. */
export const MASK_COLORS = [
  "standard",
  "red",
  "blue",
  "green",
  "brown",
  "white",
  "black",
  "orange",
  "perriwinkle",
  "lime",
  "light gray",
  "dark gray",
  "tan",
  "gold",
  "purple",
  "yellow",
] as const;

export type MaskColor = (typeof MASK_COLORS)[number];

/** Index of the main paint in each color's shades. */
export const BODY_TONE = 4;

/** Seven shades per color, darkest first: line, deep, dark, shade, body, light, shine. */
export const MASK_SHADES: Record<MaskColor, readonly string[]> = {
  standard: ["#23272f", "#3b414c", "#5f6774", "#7f8794", "#a0a8b3", "#c6ccd4", "#f4f7fa"],
  red: ["#3a0716", "#6e0b1c", "#a5101c", "#c9151a", "#e3201b", "#ff5a3c", "#ffc2a0"],
  blue: ["#0a0d42", "#121a72", "#1a2aa0", "#2138c4", "#2a4bee", "#5b8cff", "#c4e4ff"],
  green: ["#03241f", "#063f2c", "#0a5c34", "#0e7a39", "#159a42", "#4cc85f", "#c9f7b4"],
  brown: ["#1c0b0d", "#36150f", "#532011", "#6b2b14", "#84391a", "#b7683a", "#f0bf86"],
  white: ["#46506e", "#66718f", "#8d99b8", "#b3bed6", "#d6deeb", "#f1f5fb", "#ffffff"],
  black: ["#05060a", "#0d0f15", "#171a22", "#22262f", "#2f3541", "#5a6578", "#c2d0e4"],
  orange: ["#3d1403", "#732804", "#ab4306", "#d86a08", "#f98a12", "#ffb347", "#ffe7b0"],
  perriwinkle: ["#06213f", "#0a3c6e", "#0c5f9e", "#0f84cc", "#1ea7f2", "#6dcdff", "#d5f3ff"],
  lime: ["#14300b", "#275410", "#447f14", "#70b01c", "#9edb2c", "#c9f25c", "#f4ffc0"],
  "light gray": ["#3c4350", "#5a6372", "#7f8999", "#a3adbb", "#c2cad5", "#dfe5ec", "#ffffff"],
  "dark gray": ["#14161a", "#24272c", "#383c43", "#4c5159", "#63676f", "#8a9099", "#d3d8de"],
  tan: ["#3a2416", "#64432a", "#8f6742", "#b98f5e", "#d9b382", "#efd3a8", "#fff4dc"],
  gold: ["#3a1c05", "#64350a", "#935a0c", "#bb7a10", "#dc9f1e", "#f9cd4a", "#fff6c8"],
  purple: ["#1d0630", "#370c4e", "#551674", "#6f2190", "#8a30ae", "#bd68dc", "#f1caff"],
  yellow: ["#3f3000", "#705600", "#a88400", "#d9b000", "#ffd91a", "#ffec6b", "#fffbd6"],
};

/** The mask color a stored value stands for. Anything unknown is the standard gray. */
export function maskColorKey(name: string | null | undefined): MaskColor {
  const key = String(name ?? "").trim().toLowerCase();
  return MASK_COLORS.find((color) => color === key) ?? "standard";
}

/** A swatch for a color: the main paint of a mask in it. */
export function colorToHex(name: string | null | undefined): string {
  return MASK_SHADES[maskColorKey(name)][BODY_TONE];
}

/** The color's part of an image's file name. */
export function maskColorSlug(color: MaskColor): string {
  return color.replace(/ /g, "-");
}

/** Mixes `amount` (0 to 1) of one six-digit hex color into another. */
export function mixHex(hex: string, other: string, amount: number): string {
  const b = channels(other);
  return toHex(channels(hex).map((value, i) => Math.round(value + (b[i] - value) * amount)));
}

/** Moves a six-digit hex color `amount` (0 to 1) of the way to its brightest, same hue. */
export function brightenHex(hex: string, amount: number): string {
  const values = channels(hex);
  const max = Math.max(...values) || 255;
  const brightest = values.map((value) => Math.round((value * 255) / max));
  return mixHex(hex, toHex(brightest), amount);
}

/** Whether a six-digit hex color is a gray, black or white. A blue tinge still counts. */
export function isGrayish(hex: string): boolean {
  const values = channels(hex);
  return Math.max(...values) - Math.min(...values) < 40;
}

/** From three channels with spaces between them, as CSS takes them. */
export function rgbToHex(rgb: string): string {
  return toHex(rgb.split(" ").map(Number));
}

// --- helpers ---

function toHex(values: number[]): string {
  return "#" + values.map((value) => value.toString(16).padStart(2, "0")).join("");
}

function channels(hex: string): number[] {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
}
