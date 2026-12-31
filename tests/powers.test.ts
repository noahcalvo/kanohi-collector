import { describe, expect, it } from "vitest";
import { companyPowers } from "../lib/buffs";
import type { CompanyView } from "../lib/company/choices";
import { LITTLE_SHOP, NO_FAVORITES, knowsFavorites } from "../lib/favorites";
import { bestPowers, powerRows } from "../lib/powers";
import type { CharacterId, CompanyMember, OwnedMask } from "../lib/types";

const own = (mask_id: string, colors: string[], level = 1): OwnedMask => ({
  mask_id,
  level,
  owned_count: 1,
  unlocked_colors: colors,
});
const wears = (character: CharacterId, mask_id: string, color: string): CompanyMember => ({
  character,
  worn: { mask_id, color },
});
const oldMask: CompanyMember = { character: "you", worn: null };
const rows = (over: Partial<CompanyView>) =>
  powerRows({ company: [oldMask], masks: [], unmet: [], ...over });
const only = (over: Partial<CompanyView>) => {
  const { given } = rows(over);
  expect(given).toHaveLength(1);
  return given[0];
};

const withCompanion = (id: CharacterId, mask: OwnedMask, color: string, ...others: CompanyMember[]) =>
  only({ company: [oldMask, ...others, wears(id, mask.mask_id, color)], masks: [mask] });

const everyone: Partial<CompanyView> = {
  company: [
    wears("you", "2", "standard"),
    wears("tahu", "1", "red"),
    wears("pohatu", "4", "brown"),
    wears("kopaka", "5", "white"),
    wears("onua", "6", "black"),
    wears("vakama", "7", "orange"),
    wears("nokama", "8", "perriwinkle"),
    wears("nuju", "12", "light gray"),
  ],
  masks: [
    own("1", ["red"], 2),
    own("2", ["standard"]),
    own("4", ["brown"], 2),
    own("5", ["white"]),
    own("6", ["black"], 2),
    own("7", ["orange"], 5),
    own("8", ["perriwinkle"], 3),
    own("12", ["light gray"], 4),
  ],
};

describe("powerRows", () => {
  it("adds up every power, always in the same order", () => {
    const { given, missing } = rows(everyone);
    expect(given.map(({ name, total, meaning }) => [name, total, meaning])).toEqual([
      ["Pack storage", "+3 packs", "You can store 6 packs."],
      ["Pack timer", "1h sooner", "How much earlier each pack is ready."],
      ["Rarity odds", "+20%", "Rares and Mythics turn up more often."],
      ["Discovery", "+5%", "How often a mask you have gets another chance to be a new one."],
      ["Color variants", "+12.5%", "New colors turn up more often."],
      ["Protodermis", "+15%", "More from every mask you find again."],
      ["X-ray", "Sees into 10% of packs", "Shows the masks before you open the pack."],
    ]);
    expect(missing).toEqual([]);
  });

  it("says who gives what, at full or half power", () => {
    const [storage, timer, , , , , xray] = rows(everyone).given;
    expect(storage.givers).toEqual([
      { who: "tahu", worn: { mask_id: "1", color: "red" }, detail: "Hau level 2 · Full power", part: "+2 packs" },
      {
        who: "nuju",
        worn: { mask_id: "12", color: "light gray" },
        detail: "Matatu level 4 · Half power",
        part: "+1 pack",
      },
    ]);
    // Hours don't add up from person to person, and speed does.
    expect(timer.givers[0].part).toBe("+20% speed");
    expect(xray.givers[0].part).toBe("10%");
  });

  it("fills each bar by how close the game's own total is to its limit", () => {
    const { given } = rows(everyone);
    const totals = companyPowers(everyone.company!, everyone.masks!);
    expect(given[0].filled).toBeCloseTo(totals.pack_stacking / 10);
    expect(given[1].filled).toBeCloseTo(totals.cd_reduction / 2);
    expect(given.map((row) => row.atLimit)).toEqual([false, false, false, false, false, false, false]);
  });

  it("stops a total at its limit, and still shows the whole of every part", () => {
    const row = only({
      company: [wears("you", "6", "standard"), wears("onua", "6", "black"), wears("tahu", "6", "red")],
      masks: [own("6", ["black", "standard", "red"], 5), own("13", ["gold"])],
    });
    expect(row).toMatchObject({ total: "+100%", filled: 1, atLimit: true });
    expect(row.givers.map((giver) => giver.part)).toEqual(["+50%", "+50%", "+25%"]);
  });

  it.each([
    [1, "Not a whole pack yet", "+¼ pack", 3],
    [2, "Not a whole pack yet", "+½ pack", 3],
    [3, "Not a whole pack yet", "+¾ pack", 3],
    [4, "+1 pack", "+1 pack", 4],
    [5, "+1 pack", "+1¼ packs", 4],
  ])("counts whole packs of storage, with a half power Matatu at level %i", (level, total, part, room) => {
    const row = only({
      company: [oldMask, wears("nuju", "12", "light gray")],
      masks: [own("12", ["light gray"], level)],
    });
    expect(row.total).toBe(total);
    expect(row.givers[0].part).toBe(part);
    expect(row.meaning).toBe(`You can store ${room} packs.`);
  });

  it("says how much sooner in hours and minutes", () => {
    const sooner = (level: number) =>
      only({ company: [wears("pohatu", "4", "brown")], masks: [own("4", ["brown"], level)] }).total;
    expect(sooner(1)).toBe("33m sooner");
    expect(sooner(3)).toBe("1h 23m sooner");
  });

  it("counts someone you haven't met, without saying who or what they wear", () => {
    const row = only({
      company: [oldMask, wears("lewa", "3", "green")],
      masks: [own("3", ["green"], 2)],
      unmet: ["lewa"],
    });
    expect(row.total).toBe("+50%");
    expect(row.givers).toEqual([{ who: "someone", worn: null, detail: "", part: "+50%" }]);
  });

  it("puts someone you haven't met last, as their place would say who it is", () => {
    const row = only({
      company: [wears("tahu", "1", "red"), wears("gali", "1", "blue"), wears("lewa", "1", "green")],
      masks: [own("1", ["red", "blue", "green"])],
      unmet: ["gali"],
    });
    expect(row.givers.map(({ who }) => who)).toEqual(["tahu", "lewa", "someone"]);
  });

  it("has no row for your old mask, and doesn't give Vahi away", () => {
    const { given, missing } = rows({});
    expect(given).toEqual([]);
    expect(missing).toHaveLength(7);
    expect(missing).not.toContain("Time");
  });

  it("has a row for Vahi while you wear it", () => {
    const row = only({ company: [wears("you", "13", "gold")], masks: [own("13", ["gold"], 2)] });
    expect(row).toMatchObject({
      name: "Time",
      total: "2 packs every 20 hours",
      meaning: "Call time forward on Home to open one right away.",
      atLimit: false,
    });
    expect(row.filled).toBeCloseTo(2 / 3);
    expect(row.givers).toEqual([
      {
        who: "you",
        worn: { mask_id: "13", color: "gold" },
        detail: "Vahi level 2 · Full power",
        part: "2 packs",
      },
    ]);
  });

  it("counts a companion to the hundredth", () => {
    const onepu = withCompanion("onepu", own("6", ["black", "purple"]), "purple", wears("onua", "6", "black"));
    expect(onepu.total).toBe("+10.01%");
    expect(onepu.givers[1]).toMatchObject({ who: "onepu", detail: "Pakari", part: "+0.01%" });
    const jaller = withCompanion("jaller", own("1", ["red", "yellow"], 2), "yellow", wears("tahu", "1", "red"));
    expect([jaller.total, jaller.givers[1].part]).toEqual(["+2.01 packs", "+0.01 packs"]);
    expect(jaller.meaning).toBe("You can store 5 packs.");
    const maku = withCompanion("maku", own("7", ["orange", "blue"], 10), "blue", wears("vakama", "7", "orange"));
    expect([maku.total, maku.givers[1].part]).toEqual(["+25.01%", "+0.01%"]);
  });

  it("adds Jaller's hundredth to whole packs, and never past the limit", () => {
    const hau = own("1", ["red", "yellow"], 2);
    const matatu = own("12", ["light gray", "standard"], 2);
    const company = [oldMask, wears("tahu", "1", "red"), wears("nuju", "12", "light gray"), wears("jaller", "1", "yellow")];
    // 2.5 from the others is 2, as today.
    expect(only({ company, masks: [hau, matatu] }).total).toBe("+2.01 packs");
    expect(withCompanion("jaller", own("1", ["yellow"]), "yellow").total).toBe("+0.01 packs");
    const full = only({
      company: [wears("you", "6", "standard"), wears("onua", "6", "black"), wears("onepu", "6", "purple")],
      masks: [own("6", ["black", "purple", "standard"], 5), own("13", ["gold"])],
    });
    expect([full.total, full.atLimit]).toEqual(["+100.00%", true]);
  });

  it.each([
    ["jaller", "1", "yellow", wears("tahu", "1", "red")],
    ["maku", "7", "blue", wears("vakama", "7", "orange")],
    ["onepu", "6", "purple", wears("onua", "6", "black")],
  ] as const)("leaves %s out until you've met them", (id, maskId, color, other) => {
    const masks = [own(maskId, [other.worn!.color, color])];
    // On their own, and beside someone who gives the same power.
    for (const company of [[oldMask], [oldMask, other]]) {
      expect(rows({ company: [...company, wears(id, maskId, color)], masks, unmet: [id] })).toEqual(
        rows({ company, masks }),
      );
    }
  });

  it("stops Jaller's hundredth at the storage limit", () => {
    const row = only({
      company: [
        wears("you", "1", "standard"),
        wears("tahu", "1", "red"),
        wears("nuju", "12", "light gray"),
        wears("jaller", "1", "yellow"),
      ],
      masks: [own("1", ["standard", "red", "yellow"], 5), own("12", ["light gray"], 10)],
    });
    // You and Nuju give 2½ each at half power, and Tahu gives 5.
    const parts = row.givers.map((giver) => giver.part);
    expect(parts).toEqual(["+2½ packs", "+5 packs", "+2½ packs", "+0.01 packs"]);
    expect([row.total, row.atLimit]).toEqual(["+10.00 packs", true]);
  });

  describe("with favorite masks", () => {
    const company = [oldMask, wears("gali", "2", "blue"), wears("whenua", "11", "dark gray")];
    const masks = [own("2", ["blue"]), own("11", ["dark gray"], 4)];

    it("changes on Home as soon as the scene ends, even after Decide later", () => {
      const power = (favorites: typeof NO_FAVORITES | null, over: string[]) =>
        only({ company, masks, hasFavorites: knowsFavorites(favorites, over) });
      expect(power(null, ["ferry:request"]).name).toBe("Discovery");
      expect(power(null, [LITTLE_SHOP])).toMatchObject({ name: "Favorite masks", total: "+117%" });
      expect(power(NO_FAVORITES, []).name).toBe("Favorite masks");
    });

    it("says what a Kaukau and a Ruru look for now", () => {
      const row = only({ company, masks, hasFavorites: true });
      expect(row).toMatchObject({
        name: "Favorite masks",
        total: "+117%",
        meaning: "How much more often your favorites turn up.",
        atLimit: false,
      });
      expect(row.filled).toBeCloseTo((2 / 3 + 1 / 2) / 3.8);
      expect(row.givers.map(({ who, detail, part }) => [who, detail, part])).toEqual([
        ["gali", "Kaukau level 1 · Full power", "+67%"],
        ["whenua", "Ruru level 4 · Half power", "+50%"],
      ]);
    });

    it("still says Discovery without them", () => {
      expect(only({ company, masks })).toMatchObject({
        name: "Discovery",
        total: "+18%",
        meaning: "How often a mask you have gets another chance to be a new one.",
      });
    });

    it("is full at 380%", () => {
      const row = only({
        company: [wears("you", "2", "standard"), wears("gali", "2", "blue")],
        masks: [own("2", ["blue", "standard"], 5)],
        hasFavorites: true,
      });
      expect(row).toMatchObject({ total: "+380%", filled: 1, atLimit: true });
      expect(row.givers.map(({ part }) => part)).toEqual(["+167%", "+333%"]);
    });

    it("names it among what nobody gives", () => {
      const { missing } = rows({ hasFavorites: true });
      expect(missing).toContain("Favorite masks");
      expect(missing).not.toContain("Discovery");
    });

    it("changes no other row", () => {
      const others = (hasFavorites: boolean) =>
        rows({ ...everyone, hasFavorites }).given.filter(({ power }) => power !== "DISCOVERY");
      expect(others(true)).toEqual(others(false));
    });
  });
});

describe("bestPowers", () => {
  it("names the two powers closest to their limits", () => {
    const view: CompanyView = {
      company: [
        wears("tahu", "1", "red"),
        wears("pohatu", "4", "brown"),
        wears("onua", "6", "black"),
      ],
      masks: [own("1", ["red"], 4), own("4", ["brown"]), own("6", ["black"], 5)],
      unmet: [],
    };
    const { given } = powerRows(view);
    expect(given.map(({ name }) => name)).toEqual(["Pack storage", "Pack timer", "Rarity odds"]);
    expect(bestPowers(view)).toEqual([given[2], given[0]]);
  });

  it("keeps equal ones in the order they're shown in", () => {
    const view: CompanyView = {
      company: [wears("tahu", "1", "red"), wears("onua", "6", "black")],
      masks: [own("1", ["red"], 5), own("6", ["black"], 5)],
      unmet: [],
    };
    const { given } = powerRows(view);
    expect(given.map(({ filled }) => filled)).toEqual([0.5, 0.5]);
    expect(bestPowers(view)).toEqual(given);
  });

  it("names none for a company without powers", () => {
    expect(bestPowers({ company: [oldMask], masks: [], unmet: [] })).toEqual([]);
  });
});
