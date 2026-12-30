import { readFileSync } from "fs";
import { describe, expect, it } from "vitest";
import { ARRIVALS } from "../lib/story/text";

const FILE = readFileSync(
  "docs/superpowers/specs/2026-12-28-toa-turaga-chronicle/story-memories.md",
  "utf8",
);
/** Every paragraph is in the approved file, word for word. */
const isApproved = (text: string) =>
  text.split("\n\n").forEach((p) => expect(FILE).toContain(`> ${p}\n`));

describe("the words for the memories", () => {
  it("tells the companions' arrivals as approved", () =>
    (["jaller", "maku", "onepu"] as const).forEach((id) => isApproved(ARRIVALS[id])));
});
