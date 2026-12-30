import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PackRevealCard } from "../app/components/PackRevealCard";
import {
  TEAR_ANNOUNCEMENT,
  newColorLabel,
  packSummaryAnnouncement,
  passedOnLine,
  revealAnnouncement,
} from "../lib/revealCopy";
import type { DrawResultItem } from "../lib/types";

const item = (over: Partial<DrawResultItem> = {}): DrawResultItem => ({
  mask_id: "1",
  name: "Hau",
  rarity: "RARE",
  color: "standard",
  is_new: false,
  was_color_new: false,
  essence_awarded: 0,
  essence_remaining: 0,
  final_essence_remaining: 0,
  level_before: 1,
  level_after: 1,
  final_level_after: 1,
  unlocked_colors: [],
  ...over,
});

describe("newColorLabel", () => {
  it("names a newly unlocked color as players see it", () => {
    expect(newColorLabel(item({ was_color_new: true, color: "perriwinkle" }))).toBe(
      "New color: Periwinkle",
    );
  });

  it("names gray when it completes a separate find on a mask you already own", () => {
    expect(newColorLabel(item({ color: "red" }))).toBeNull();
    expect(newColorLabel(item({ was_color_new: true, is_new: true }))).toBeNull();
    expect(newColorLabel(item({ was_color_new: true }))).toBe("New color: Gray");
  });
});

describe("revealAnnouncement", () => {
  it("reads a new mask, its rarity and its new color", () => {
    const mask = item({ is_new: true, was_color_new: true, color: "red" });

    expect(revealAnnouncement(mask, 1, 2)).toBe("Mask 1 of 2: Hau, Rare. New mask. New color: Red.");
  });

  it("reads the protodermis a duplicate gave", () => {
    expect(revealAnnouncement(item({ essence_awarded: 50 }), 2, 2)).toBe(
      "Mask 2 of 2: Hau, Rare. +50 protodermis.",
    );
  });
});

describe("a full favorite", () => {
  it("says whom its protodermis went to", () => {
    const huna = item({ name: "Huna", rarity: "COMMON", passed_to: { mask_id: "8", name: "Rau" } });
    expect(revealAnnouncement(huna, 1, 2)).toBe(
      "Mask 1 of 2: Huna, Common. Its protodermis went to your Rau.",
    );
    expect(passedOnLine(item())).toBeNull();
  });

  it("says so on its card", () => {
    const card = (over: Partial<DrawResultItem>) =>
      renderToStaticMarkup(createElement(PackRevealCard, { item: item(over) }));
    expect(card({ passed_to: { mask_id: "8", name: "Rau" } })).toContain(
      "Its protodermis went to your Rau.",
    );
    expect(card({})).not.toContain("went to");
  });
});

describe("packSummaryAnnouncement", () => {
  it("names every mask in the final view", () => {
    const masks = [item(), item({ name: "Kaukau", rarity: "COMMON" })];

    expect(packSummaryAnnouncement(masks)).toBe("Your pack: Hau, Rare; Kaukau, Common.");
  });
});

describe("the tear", () => {
  it("tells a screen reader about the button too, since it can't swipe the pack", () => {
    expect(TEAR_ANNOUNCEMENT).toBe(
      "Your pack is ready. Swipe across the pack to tear it open, or press Open for me.",
    );
  });
});
