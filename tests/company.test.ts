import { describe, expect, it } from "vitest";
import { companyPowers, noBuffs } from "../lib/buffs";
import { maskColorKey } from "../lib/colors";
import { CAST, OLD_MASK, character } from "../lib/company/cast";
import { favor, fullPowerAt, powerShare, wearable } from "../lib/company/rules";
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
const COLORS = ["red", "blue", "green", "brown", "white", "black"];
const COMMONS = ["7", "8", "9", "10", "11", "12"];

describe("cast", () => {
  it("is you, the Toa and the Turaga, in the order of their regions", () => {
    expect(CAST.map((c) => c.id)).toEqual(["you", ...TOA, ...TURAGA]);
    TOA.forEach((id, i) => expect(character(id).region).toBe(character(TURAGA[i]).region));
  });

  it("gives everyone but you a color of their own that masks come in", () => {
    const colors = CAST.filter((c) => c.id !== "you").map((c) => c.color!);
    expect(new Set(colors).size).toBe(12);
    colors.forEach((color) => expect(maskColorKey(color)).toBe(color));
    expect(character("you").color).toBeNull();
  });

  it("gives everyone eyes of their own", () => {
    expect(new Set(CAST.map((c) => c.eyes.glow)).size).toBe(13);
    CAST.forEach((c) => expect(c.eyes.glow).toMatch(/^\d{1,3} \d{1,3} \d{1,3}$/));
  });

  it("knows the old mask", () => {
    expect(OLD_MASK).toEqual({ mask_id: "6", color: "perriwinkle" });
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

  it("counts Matatu's white as Nuju's light gray", () => {
    expect(wearable("nuju", [own("12", ["white"])])).toEqual([{ mask_id: "12", color: "white" }]);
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

  it("stops at each power's limit", () => {
    const everyone = (maskId: string) =>
      companyPowers(
        TOA.map((id, i) => wears(id, maskId, COLORS[i])),
        [own(maskId, COLORS, 5)],
      );
    expect(everyone("1").pack_stacking).toBe(10);
    expect(everyone("2").discovery).toBe(0.5);
    expect(everyone("3").protodermis).toBe(1);
    expect(everyone("4").cd_reduction).toBe(0.6);
    expect(everyone("6").rarity_odds).toBe(0.2);
  });
});
