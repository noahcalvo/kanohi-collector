import type { Character } from "../types";
import { character } from "./cast";

// The nine known colors of LEGO eye piece 32554, with the island's existing
// shades where they match. https://www.bricklink.com/v2/catalog/catalogitem.page?P=32554
export const EYE_COLORS = {
  default: character("you").eyes,
  "dark pink": { center: ["#ffe0f3", "#ff78ba"], glow: "255 36 139" },
  red: character("tahu").eyes,
  "neon orange": character("pohatu").eyes,
  "neon yellow": character("gali").eyes,
  "neon green": character("lewa").eyes,
  green: character("onua").eyes,
  "light blue": { center: ["#ecffff", "#87f5ff"], glow: "45 215 250" },
  "medium blue": character("kopaka").eyes,
  "dark blue": { center: ["#e1e7ff", "#869aff"], glow: "53 72 225" },
} satisfies Record<string, Character["eyes"]>;

export type EyeColor = keyof typeof EYE_COLORS;

export function eyeColorOf(value: string | null): EyeColor {
  return value && Object.prototype.hasOwnProperty.call(EYE_COLORS, value)
    ? value as EyeColor
    : "default";
}
