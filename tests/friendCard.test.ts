import { describe, expect, it } from "vitest";
import { NO_FAVORITES } from "../lib/favorites";
import { friendCard } from "../lib/friends/card";
import type { Story } from "../lib/story/sync";
import type { CharacterId, CompanyMember, StoryEntry, Worn } from "../lib/types";
import { owned } from "./fakePlayer";

const now = new Date("2027-01-10T12:00:00.000Z");
const RED_HAU: Worn = { mask_id: "1", color: "red" };

const entry = (key: string, seen = true): StoryEntry => ({
  key,
  reached_at: now,
  seen_at: seen ? now : null,
  gift_opened_at: null,
});
const you = (worn: Worn | null): CompanyMember => ({ character: "you", worn });
/** Someone in the company. What a character wears never reaches a friend. */
const joined = (character: CharacterId): CompanyMember => ({
  character,
  worn: { mask_id: "2", color: "blue" },
});

/** Has a red Hau, and has met only Tahu. */
const viewer: Story = {
  masks: [owned("1", { unlocked_colors: ["red"] })],
  company: [you(null), { character: "tahu", worn: RED_HAU }],
  entries: [entry("joined:tahu")],
};

type Friend = Parameters<typeof friendCard>[0];
const card = (friend: Partial<Friend> = {}, by: Story = viewer) =>
  friendCard(
    {
      id: "friendship-1",
      name: "Lena",
      eyeColor: "neon orange",
      since: new Date("2026-11-30T12:00:00.000Z"),
      masks: [],
      company: [],
      favorites: NO_FAVORITES,
      ...friend,
    },
    by,
    { kind: "ready" },
    now,
  );

describe("what a player may see of a friend", () => {
  it("has who they are, how far they are and whether they can be sent a pack", () => {
    const masks = [owned("1", { level: 3 }), owned("7", { level: 5 }), owned("8", { owned_count: 0 })];
    expect(card({ masks, company: [you(RED_HAU)] })).toEqual({
      id: "friendship-1",
      name: "Lena",
      eye_color: "neon orange",
      level: 8,
      days: 41,
      worn: { kind: "mask", ...RED_HAU },
      joined: [],
      masks_found: 2,
      favorites: [],
      send: { kind: "ready" },
    });
  });

  it("shows the old mask of a friend from before the company, and of one who wears it", () => {
    expect(card()).toMatchObject({ worn: { kind: "old" }, joined: [] });
    expect(card({ company: [you(null)] }).worn).toEqual({ kind: "old" });
  });

  it("says nothing of a mask the viewer hasn't found", () => {
    const miru = card({ company: [you({ mask_id: "3", color: "green" })] });
    expect(miru.worn).toEqual({ kind: "hidden" });
    expect(card({ company: [you({ mask_id: "13", color: "standard" })] }).worn).toEqual({
      kind: "hidden",
    });
    const lost = { ...viewer, masks: [owned("1", { owned_count: 0 })] };
    expect(card({ company: [you(RED_HAU)] }, lost).worn).toEqual({ kind: "hidden" });
  });

  it("shows a companion's color in gray until the viewer has it", () => {
    const company = [you({ mask_id: "1", color: "yellow" })];
    expect(card({ company }).worn).toEqual({ kind: "mask", mask_id: "1", color: "standard" });
    const found = { ...viewer, masks: [owned("1", { unlocked_colors: ["red", "yellow"] })] };
    expect(card({ company }, found).worn).toEqual({ kind: "mask", mask_id: "1", color: "yellow" });
  });

  it("shows any other color, found or not", () => {
    const blue = { mask_id: "1", color: "blue" };
    expect(card({ company: [you(blue)] }).worn).toEqual({ kind: "mask", ...blue });
  });

  it("has a dot only for those the viewer has met", () => {
    const company = [joined("jaller"), joined("gali"), joined("tahu"), you(null)];
    expect(card({ company }).joined).toEqual(["tahu"]);
    // Tahu has joined the viewer, whose own scene for that is still to come.
    const waiting = { ...viewer, entries: [entry("joined:tahu", false)] };
    expect(card({ company }, waiting).joined).toEqual([]);
  });

  it("groups dots by village in Home order, with companions last in each village", () => {
    const all: CharacterId[] = ["jaller", "vakama", "gali", "tahu"];
    const company = [...all.map(joined), you(null)];
    const met = { ...viewer, company, entries: all.map((id) => entry(`joined:${id}`)) };
    expect(card({ company }, met).joined).toEqual(["tahu", "vakama", "jaller", "gali"]);
  });

  it("counts Vahi's level, but not Vahi until the viewer has it", () => {
    const masks = [owned("1", { level: 2 }), owned("13", { level: 3 })];
    expect(card({ masks })).toMatchObject({ level: 5, masks_found: 1 });
    const withVahi = { ...viewer, masks: [owned("1"), owned("13")] };
    expect(card({ masks }, withVahi)).toMatchObject({ level: 5, masks_found: 2 });
  });

  it("has favorites once the viewer has seen the little shop", () => {
    const favorites = { common: "7", rare: "3" };
    expect(card({ favorites }).favorites).toEqual([]);
    const shop = (seen: boolean) => ({
      ...viewer,
      entries: [...viewer.entries, entry("memory:little-shop", seen)],
    });
    expect(card({ favorites }, shop(false)).favorites).toEqual([]);
    expect(card({ favorites }, shop(true)).favorites).toEqual(["7", "3"]);
  });
});
