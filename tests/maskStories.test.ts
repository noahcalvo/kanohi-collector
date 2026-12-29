import { describe, expect, it } from "vitest";
import { CAST } from "../lib/company/cast";
import { masks } from "../lib/staticData";
import { MASK_STORIES, maskStory } from "../lib/story/maskStories";
import type { CharacterId } from "../lib/types";

const friends = CAST.filter(({ kind }) => kind !== "you");
const named = (text: string) =>
  friends.filter(({ name }) => new RegExp(`\\b${name}\\b`).test(text)).map(({ id }) => id);
const everyone = friends.map(({ id }) => id);

describe("the story of each mask", () => {
  it("has one for every mask, all different", () => {
    expect(Object.keys(MASK_STORIES).sort()).toEqual(masks.map((m) => m.mask_id).sort());
    const stories = Object.values(MASK_STORIES);
    expect(new Set(stories.map(({ title }) => title)).size).toBe(masks.length);
    expect(new Set(stories.flatMap(({ text, before }) => [text, before])).size).toBe(2 * masks.length);
  });

  it("names nobody until everyone in it has joined", () => {
    masks.forEach(({ mask_id }) => {
      const { names, text, before } = MASK_STORIES[mask_id];
      expect(named(text).sort()).toEqual([...names].sort());
      expect(named(before)).toEqual([]);
      expect(maskStory(mask_id, everyone)!.text).toBe(text);
      names.forEach((missing) => {
        const met: CharacterId[] = everyone.filter((id) => id !== missing);
        expect(maskStory(mask_id, met)!.text).toBe(before);
      });
    });
  });

  it("never says who you might be, or what comes later", () => {
    Object.values(MASK_STORIES).forEach(({ title, text, before }) =>
      expect([title, text, before].join(" ")).not.toMatch(
        /Takua|Takanuva|Jaller|Pewku|Golden|Toa of Light|Metru/i,
      ),
    );
  });

  it("has nothing for a mask it doesn't know", () => {
    expect(maskStory("99", everyone)).toBeNull();
  });
});
