import { randomInt } from "node:crypto";
import { CODE_CHARACTERS, CODE_LENGTH } from "./code";

// Apart from code.ts, as the middleware reads codes and has no node:crypto.
export function newCode(): string {
  return Array.from(
    { length: CODE_LENGTH },
    () => CODE_CHARACTERS[randomInt(CODE_CHARACTERS.length)],
  ).join("");
}
