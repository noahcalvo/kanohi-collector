// Server/client-safe color utilities

// Canonical mapping for known color names
const COLOR_HEX_MAP: Record<string, string> = {
  standard: "#a3a3a3",
  red: "#ff0000",
  blue: "#2244ff",
  green: "#15973D",
  brown: "#7C2D12",
  white: "#FFFFFF",
  black: "#222222",
  orange: "#ff8c00",
  perriwinkle: "#00b3ff",
  lime: "#a8e62e",
  "light gray": "#dfe4ed",
  "dark gray": "#63635F",
  tan: "#dbb686",
  gold: "#b8860b",
};

/** Normalize and return canonical hex; passthrough if already hex */
export function colorToHex(name: string | undefined | null): string {
  if (!name) return COLOR_HEX_MAP.standard;
  const n = String(name).trim();
  if (isHex(n)) return normalizeHex(n);
  const key = n.toLowerCase();
  return COLOR_HEX_MAP[key] ?? COLOR_HEX_MAP.standard;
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

/** Whether a six-digit hex color is a gray, black or white. */
export function isGrayish(hex: string): boolean {
  const values = channels(hex);
  const max = Math.max(...values);
  return max === 0 || (max - Math.min(...values)) / max < 0.2;
}

// --- helpers ---

function toHex(values: number[]): string {
  return "#" + values.map((value) => value.toString(16).padStart(2, "0")).join("");
}

function channels(hex: string): number[] {
  return [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16));
}

function isHex(input: string): boolean {
  const s = input.startsWith("#") ? input.slice(1) : input;
  return /^[0-9a-fA-F]{3}$/.test(s) || /^[0-9a-fA-F]{6}$/.test(s);
}

function normalizeHex(input: string): string {
  const s = input.startsWith("#") ? input.slice(1) : input;
  return "#" + s.toLowerCase();
}
