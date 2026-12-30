import { describe, expect, it } from "vitest";
import { companyPowers, noBuffs } from "../lib/buffs";
import { maskColorKey } from "../lib/colors";
import { CAST, OLD_MASK, character, companionOf } from "../lib/company/cast";
import { favor, fullPowerAt, powerGiven, powerShare, wearable } from "../lib/company/rules";
import type { CharacterId, CompanyMember, OwnedMask } from "../lib/types";

const own = (mask_id: string, colors: string[] = [], level = 1): OwnedMask => ({
  mask_id,
  level,
  owned_count: 1,
  unlocked_colors: colors,
});
const wears = (id: CharacterId, mask_id: string, color: string): CompanyMember => ({
  character: id,
  worn: { mask_id, color },
});
const TOA: CharacterId[] = ["tahu", "gali", "lewa", "pohatu", "kopaka", "onua"];
const TURAGA: CharacterId[] = ["vakama", "nokama", "matau", "onewa", "nuju", "whenua"];
const COMPANIONS = ["jaller", "maku", "onepu"] as const;
const COLORS = ["red", "blue", "green", "brown", "white", "black"];
const COMMONS = ["7", "8", "9", "10", "11", "12"];

describe("cast", () => {
  it("is you, the Toa and the Turaga in the order of their regions, and the companions", () => {
    expect(CAST.map((c) => c.id)).toEqual(["you", ...TOA, ...TURAGA, ...COMPANIONS]);
    TOA.forEach((id, i) => expect(character(id).region).toBe(character(TURAGA[i]).region));
  });

  it("gives the Toa and Turaga a color of their own that masks come in", () => {
    const colors = CAST.filter((c) => c.kind === "toa" || c.kind === "turaga").map((c) => c.color!);
    expect(new Set(colors).size).toBe(12);
    colors.forEach((color) => expect(maskColorKey(color)).toBe(color));
    expect(character("you").color).toBeNull();
  });

  it("gives everyone eyes of their own", () => {
    expect(new Set(CAST.map((c) => c.eyes.glow)).size).toBe(16);
    CAST.forEach((c) => expect(c.eyes.glow).toMatch(/^\d{1,3} \d{1,3} \d{1,3}$/));
  });

  it("knows the old mask", () => {
    expect(OLD_MASK).toEqual({ mask_id: "6", color: "perriwinkle" });
  });
});

describe("companions", () => {
  it("has three companions, last, each with one mask in one color", () => {
    expect(CAST.slice(13).map((c) => c.id)).toEqual(COMPANIONS);
    const masks = ["1", "6", "7"].map((id) => own(id, ["standard", "yellow", "blue", "purple"], 3));
    expect(COMPANIONS.map((id) => wearable(id, masks))).toEqual([
      [{ mask_id: "1", color: "yellow" }],
      [{ mask_id: "7", color: "blue" }],
      [{ mask_id: "6", color: "purple" }],
    ]);
    expect(COMPANIONS.map((id) => fullPowerAt(id))).toEqual([null, null, null]);
    expect([companionOf("6", "purple"), companionOf("6", "black"), companionOf("7", "blue")]).toEqual([
      "onepu",
      null,
      "maku",
    ]);
  });

  it("gives a companion's power whatever the level, and counts it", () => {
    const at = (level: number) => [own("6", ["purple", "black"], level)];
    expect([1, 5].map((l) => powerGiven("onepu", { mask_id: "6", level: l }, at(l)))).toEqual([
      0.0001, 0.0001,
    ]);
    const company = [wears("onepu", "6", "purple"), wears("onua", "6", "black")];
    expect(companyPowers(company, at(1)).rarity_odds).toBeCloseTo(0.1001, 10);
    expect(companyPowers(company, at(5)).rarity_odds).toBeCloseTo(0.5001, 10);
  });
});

describe("who can wear what", () => {
  it("lets a Toa wear Rares in their color, in mask order", () => {
    const masks = [own("3", ["red", "blue"]), own("1", ["red"]), own("7", ["orange"]), own("6")];
    expect(wearable("tahu", masks)).toEqual([
      { mask_id: "1", color: "red" },
      { mask_id: "3", color: "red" },
    ]);
    expect(wearable("gali", masks)).toEqual([{ mask_id: "3", color: "blue" }]);
    expect(wearable("vakama", masks)).toEqual([{ mask_id: "7", color: "orange" }]);
  });

  it("keeps Commons from the Toa and Rares from the Turaga, whatever the color", () => {
    expect(wearable("tahu", [own("7", ["orange", "red"])])).toEqual([]);
    expect(wearable("vakama", [own("1", ["orange"])])).toEqual([]);
  });

  it("gives nobody a gray-only mask, or one that isn't owned", () => {
    const masks = [own("1"), own("7", ["standard"]), { ...own("2", COLORS), owned_count: 0 }];
    CAST.forEach((c) => {
      expect(favor(c.id, masks)).toBe(0);
      expect(wearable(c.id, masks)).toEqual([]);
    });
  });

  it("keeps Vahi for you", () => {
    CAST.forEach((c) => expect(wearable(c.id, [own("13", ["gold"])])).toEqual([]));
  });

  it("requires light gray for Nuju even on Matatu", () => {
    expect(wearable("nuju", [own("12", ["white"])])).toEqual([]);
    expect(favor("nuju", [own("12", ["white"])])).toBe(0);
    expect(wearable("nuju", [own("12", ["light gray"])])).toEqual([
      { mask_id: "12", color: "light gray" },
    ]);
    const both = [own("12", ["white", "light gray"])];
    expect(wearable("nuju", both)).toEqual([{ mask_id: "12", color: "light gray" }]);
    expect(favor("nuju", both)).toBe(1);
    expect(favor("kopaka", both)).toBe(0);
  });
});

describe("power", () => {
  it("is full for a Toa at four masks, or in their own", () => {
    const hau = [own("1", ["red"])];
    expect(favor("tahu", hau)).toBe(1);
    expect(powerShare("tahu", "1", hau)).toBe(1);
    expect(powerShare("tahu", "3", [own("3", ["red"])])).toBe(0.5);
    const four = ["2", "3", "4", "5"].map((id) => own(id, ["red"]));
    expect(powerShare("tahu", "3", four.slice(1))).toBe(0.5);
    expect(powerShare("tahu", "3", four)).toBe(1);
    expect(fullPowerAt("tahu")).toBe(4);
  });

  it("is full for a Turaga at six masks", () => {
    const orange = COMMONS.map((id) => own(id, ["orange"]));
    expect(powerShare("vakama", "7", orange.slice(0, 5))).toBe(0.5);
    expect(powerShare("vakama", "7", orange)).toBe(1);
    expect(fullPowerAt("vakama")).toBe(6);
  });

  it("is full for you once you own Vahi", () => {
    const hau = own("1", COLORS);
    expect(favor("you", [hau])).toBe(0);
    expect(fullPowerAt("you")).toBeNull();
    expect(powerShare("you", "1", [hau])).toBe(0.5);
    expect(powerShare("you", "1", [hau, own("13", ["gold"])])).toBe(1);
  });

  it("adds up across the company", () => {
    const masks = [own("1", ["red", "blue"], 2)];
    const company = [wears("tahu", "1", "red"), wears("gali", "1", "blue")];
    expect(companyPowers(company, masks)).toEqual({ ...noBuffs(), pack_stacking: 3 });
  });

  it("gives nothing for the old mask", () => {
    expect(companyPowers([{ character: "you", worn: null }], [own("6", ["black"], 5)])).toEqual(
      noBuffs(),
    );
  });

  it("looks into packs at the wearer's share, up to half of them", () => {
    const white = [wears("kopaka", "5", "white")];
    const gray = [wears("you", "5", "standard")];
    const akaku = (level: number) => [own("5", ["white"], level)];
    expect(companyPowers(white, akaku(1)).inspection).toBeCloseTo(0.1);
    expect(companyPowers(gray, akaku(1)).inspection).toBeCloseTo(0.05);
    expect(companyPowers([...white, ...gray], akaku(5)).inspection).toBe(0.5);
  });

  it("adds Mahiki and Komau at 4% per level, halved until full power", () => {
    const masks = COMMONS.map((id) => own(id, ["lime", "tan"], 5));
    const company = [wears("matau", "9", "lime"), wears("onewa", "10", "tan")];
    expect(companyPowers(company, masks.slice(0, 5))).toMatchObject({ cd_reduction: 0.1, rarity_odds: 0.1 });
    expect(companyPowers(company, masks)).toMatchObject({ cd_reduction: 0.2, rarity_odds: 0.2 });
  });

  it("stops at each power's limit", () => {
    const everyone = (maskId: string) =>
      companyPowers(
        TOA.map((id, i) => wears(id, maskId, COLORS[i])),
        ["1", "2", "3", "4", "5", "6"].map((id) => own(id, COLORS, 5)),
      );
    expect(everyone("1").pack_stacking).toBe(10);
    expect(everyone("2").discovery).toBe(0.5);
    expect(everyone("3").protodermis).toBe(3);
    expect(everyone("4").cd_reduction).toBe(2);
    expect(everyone("6").rarity_odds).toBe(1);
  });
});
