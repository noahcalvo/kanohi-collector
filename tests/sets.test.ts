import { describe, expect, it } from "vitest";
import { companyIn, isWorn, readSet, setView } from "../lib/company/sets";
import type { CharacterId, CompanyMember } from "../lib/types";
import { owned } from "./fakePlayer";

const member = (character: CharacterId, mask_id?: string, color = "standard"): CompanyMember => ({
  character,
  worn: mask_id ? { mask_id, color } : null,
});
const ALL = [
  owned("1", { unlocked_colors: ["standard", "red"] }),
  owned("4", { unlocked_colors: ["standard", "red", "blue"] }),
];
const SET = [member("you", "4"), member("tahu", "4", "red")];

describe("a saved set", () => {
  it("changes everyone in it", () => {
    const now = [member("you"), member("tahu", "1", "red")];
    expect(companyIn(SET, now, ALL)).toEqual(SET);
    expect(isWorn(SET, now, ALL)).toBe(false);
    expect(isWorn(SET, SET, ALL)).toBe(true);
  });

  it("puts your old mask back on", () => {
    const set = [member("you"), member("tahu", "4", "red")];
    expect(companyIn(set, SET, ALL)).toEqual(set);
    expect(isWorn(set, SET, ALL)).toBe(false);
  });

  it("leaves whoever joined later as they are, and still counts as worn", () => {
    const now = [...SET, member("gali", "4", "blue")];
    expect(companyIn(SET, now, ALL)).toEqual(now);
    expect(isWorn(SET, now, ALL)).toBe(true);
  });

  it("turns yours gray if someone who joined later has it, or puts your old mask on", () => {
    const set = [member("you", "1", "red")];
    const now = [member("you"), member("tahu", "1", "red")];
    const gray = [member("you", "1"), member("tahu", "1", "red")];
    expect(companyIn(set, now, ALL)).toEqual(gray);
    expect(isWorn(set, gray, ALL)).toBe(true);
    expect(companyIn(set, now, [owned("1", { unlocked_colors: ["red"] })])[0].worn).toBeNull();
  });

  it("keeps what someone has on if the saved mask can't be worn any more", () => {
    const now = [member("you", "1"), member("tahu", "1", "red")];
    expect(companyIn(SET, now, [ALL[0]])).toEqual(now);
  });

  it("lets a mask pass between you and a friend", () => {
    const set = [member("you", "4"), member("tahu", "1", "red")];
    const now = [member("you", "1", "red"), member("tahu", "4", "red")];
    expect(companyIn(set, now, ALL)).toEqual(set);
  });

  it("gives a friend theirs when yours can't be put on and you have it", () => {
    // You keep the red Hau, as the other mask is gone. But it's the one Tahu was saved in.
    const set = [member("you", "5"), member("tahu", "1", "red")];
    const now = [member("you", "1", "red"), member("tahu", "4", "red")];
    expect(companyIn(set, now, ALL)).toEqual([member("you", "1"), member("tahu", "1", "red")]);
  });

  it("never changes a companion", () => {
    const now = [member("you"), member("jaller", "1", "yellow")];
    expect(companyIn([member("you"), member("jaller", "4", "yellow")], now, ALL)).toEqual(now);
  });

  it("doesn't take what a newer version's character has on", () => {
    const now = [member("you"), member("tahu", "1", "red")];
    expect(companyIn(SET, now, ALL, [{ mask_id: "4", color: "red" }])[1]).toEqual(now[1]);
    // Nor for you, even the gray one that you'd get instead.
    expect(companyIn(SET, now, ALL, [{ mask_id: "4", color: "standard" }])[0].worn).toBeNull();
  });
});

describe("readSet", () => {
  it("reads what it knows, and nothing else", () => {
    expect(readSet([...SET, { character: "takanuva", worn: null }])).toEqual(SET);
    for (const bad of [
      null,
      {},
      "x",
      [],
      [{ character: "tahu" }],
      [{ character: "takanuva", worn: null }],
      [null, 3, { character: "you", worn: { mask_id: 4 } }],
      // Every real one has you.
      [member("tahu", "1", "red")],
    ]) {
      expect(readSet(bad)).toBeNull();
    }
  });
});

describe("setView", () => {
  it("shows only who is in it and has been met", () => {
    const company = [...SET, member("gali", "4", "blue")];
    expect(setView(SET, { company, masks: ALL, unmet: ["tahu"] }).company).toEqual([SET[0]]);
  });

  it("shows what they'd really wear", () => {
    const company = [member("you"), member("tahu", "1", "red")];
    const view = setView([member("you", "1", "red")], { company, masks: ALL, unmet: [] });
    expect(view.company).toEqual([member("you", "1")]);
  });
});
