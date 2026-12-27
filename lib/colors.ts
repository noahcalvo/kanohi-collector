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

// --- helpers ---

function isHex(input: string): boolean {
  const s = input.startsWith("#") ? input.slice(1) : input;
  return /^[0-9a-fA-F]{3}$/.test(s) || /^[0-9a-fA-F]{6}$/.test(s);
}

function normalizeHex(input: string): string {
  const s = input.startsWith("#") ? input.slice(1) : input;
  return "#" + s.toLowerCase();
}
