import { describe, expect, it } from "vitest";
import { bearerUnmet, freeColors, unmet, wearChoices } from "../lib/company/choices";
import type { CharacterId, CompanyMember, OwnedMask, Scene, Worn } from "../lib/types";

const HAU = "1";
const MIRU = "3";
const AKAKU = "5";
const VAHI = "13";

const own = (mask_id: string, colors: string[] = [], level = 1): OwnedMask => ({
  mask_id,
  level,
  owned_count: 1,
  unlocked_colors: colors,
});
const wears = (character: CharacterId, mask_id: string, color: string): CompanyMember => ({
  character,
  worn: { mask_id, color },
});
const you = (worn: Worn | null = null): CompanyMember => ({ character: "you", worn });
const choices = (args: Partial<Parameters<typeof wearChoices>[0]>) =>
  wearChoices({ maskId: HAU, look: "standard", company: [you()], masks: [], unmet: [], ...args });
const who = (list: { character: CharacterId }[]) => list.map((c) => c.character);

describe("who is asked", () => {
  it("only you for a mask that's just gray", () => {
    expect(choices({ masks: [own(HAU, ["standard"])] })).toEqual([
      {
        character: "you",
        now: null,
        next: { mask_id: HAU, color: "standard" },
        share: 0.5,
        value: 0.5,
        wearingIt: false,
        colorTakenBy: null,
        yourFallback: null,
        limitThanksTo: [],
      },
    ]);
  });

  it("whoever has joined and has it in their color, with you last", () => {
    const masks = [own(HAU, ["red", "blue"], 2), own(MIRU, ["red"])];
    const company = [you(), wears("tahu", MIRU, "red"), wears("gali", HAU, "blue")];
    const [tahu, gali, yours] = choices({ masks, company });
    expect(who([tahu, gali, yours])).toEqual(["tahu", "gali", "you"]);
    // In his own Great Mask, Tahu gives all of it.
    expect(tahu).toMatchObject({ share: 1, value: 2, wearingIt: false, now: { mask_id: MIRU } });
    expect(tahu.next).toEqual({ mask_id: HAU, color: "red" });
    expect(gali).toMatchObject({ share: 0.5, value: 1, wearingIt: true });
  });

  it("nobody who hasn't joined, or whom you haven't met", () => {
    const masks = [own(HAU, ["red", "blue"])];
    const company = [you(), wears("tahu", HAU, "red")];
    expect(who(choices({ masks, company }))).toEqual(["tahu", "you"]);
    expect(who(choices({ masks, company, unmet: ["tahu"] }))).toEqual(["you"]);
  });

  it("only you for Vahi, in gold and with full power", () => {
    const list = choices({ maskId: VAHI, look: "standard", masks: [own(VAHI)] });
    expect(who(list)).toEqual(["you"]);
    expect(list[0]).toMatchObject({ share: 1, next: { mask_id: VAHI, color: "gold" } });
  });

  it("nobody for a mask you don't have", () => {
    expect(choices({ masks: [own(MIRU, ["red"])] })).toEqual([]);
  });
});

describe("the color you get", () => {
  const masks = [own(HAU, ["red", "blue", "standard"])];
  const yours = (args: Partial<Parameters<typeof wearChoices>[0]>) =>
    choices({ masks, ...args }).find((c) => c.character === "you")!;

  it("is the one picked in the Collection, if it's free", () => {
    expect(yours({ look: "red" })).toMatchObject({ next: { color: "red" }, colorTakenBy: null });
  });

  it("is gray if someone wears that one, and says who", () => {
    const company = [you(), wears("tahu", HAU, "red")];
    expect(yours({ look: "red", company })).toMatchObject({
      next: { color: "standard" },
      colorTakenBy: "tahu",
    });
    expect(yours({ look: "red", company, unmet: ["tahu"] }).colorTakenBy).toBe("someone");
    expect(yours({ look: "blue", company })).toMatchObject({
      next: { color: "blue" },
      colorTakenBy: null,
    });
  });

  it("offers another free color when the picked one is worn and gray hasn't been found", () => {
    const company = [you(), wears("tahu", HAU, "red")];
    expect(yours({ look: "red", company, masks: [own(HAU, ["red", "blue"])] })).toMatchObject({
      next: { color: "blue" }, colorTakenBy: "tahu",
    });
  });

  it("offers nobody when the only copy is on someone you haven't met", () => {
    const company = [you(), wears("tahu", HAU, "red")];
    expect(choices({ look: "red", company, masks: [own(HAU, ["red"])], unmet: ["tahu"] })).toEqual([]);
  });

  it("counts as worn only in the same color", () => {
    const company = [you({ mask_id: HAU, color: "red" })];
    expect(yours({ look: "red", company }).wearingIt).toBe(true);
    expect(yours({ look: "standard", company }).wearingIt).toBe(false);
  });

  it("turns gray when a Toa takes the one you wear", () => {
    const company = [you({ mask_id: HAU, color: "red" }), wears("tahu", MIRU, "red")];
    const list = choices({ masks: [...masks, own(MIRU, ["red"])], company });
    expect(list.map((c) => [c.character, c.yourFallback])).toEqual([
      ["tahu", "gray"],
      ["you", null],
    ]);
  });

  it("warns that you'll put your old mask back on if you give up your only copy", () => {
    const company = [you({ mask_id: HAU, color: "red" }), wears("tahu", MIRU, "red")];
    const list = choices({ masks: [own(HAU, ["red"]), own(MIRU, ["red"])], company });
    expect(list[0]).toMatchObject({ character: "tahu", yourFallback: "old" });
  });
});

describe("a power at its limit", () => {
  // Ten packs is the limit. A level 5 Hau gives 5 from Tahu, and 2.5 from the others.
  const masks = [own(HAU, ["red", "blue", "green", "brown"], 5)];
  const three = [wears("tahu", HAU, "red"), wears("gali", HAU, "blue"), wears("lewa", HAU, "green")];

  it("names who already gives it, once they do without this one", () => {
    const limits = (company: CompanyMember[], unmetOnes: CharacterId[] = []) =>
      Object.fromEntries(
        choices({ masks, company, unmet: unmetOnes }).map((c) => [c.character, c.limitThanksTo]),
      );
    expect(limits([you(), ...three.slice(0, 2)]).you).toEqual([]);
    expect(limits([you(), ...three])).toEqual({
      tahu: [],
      gali: [],
      lewa: [],
      you: ["tahu", "gali", "lewa"],
    });
    expect(limits([you(), ...three], ["gali", "lewa"]).you).toEqual(["tahu", "someone"]);
  });

  it("is reached by Kopaka alone with a level 5 Akaku", () => {
    const company = [you(), wears("kopaka", AKAKU, "white")];
    const list = choices({ maskId: AKAKU, masks: [own(AKAKU, ["white", "standard"], 5)], company });
    expect(list.map((c) => [c.character, c.limitThanksTo])).toEqual([
      ["kopaka", []],
      ["you", ["kopaka"]],
    ]);
  });

  it("never happens to a mask with no power yet", () => {
    const list = choices({ maskId: VAHI, masks: [own(VAHI, ["gold"], 3)], company: [you()] });
    expect(list.map((c) => c.limitThanksTo)).toEqual([[]]);
  });
});

describe("your colors", () => {
  it("are only the unlocked ones nobody else wears", () => {
    const masks = [own(HAU, ["red", "blue"])];
    const company = [you({ mask_id: HAU, color: "blue" }), wears("tahu", HAU, "red")];
    expect(freeColors(HAU, company, masks)).toEqual(["blue"]);
    expect(freeColors(MIRU, company, masks)).toEqual([]);
  });

  it("are only gold for Vahi, even in an older row that says nothing", () => {
    expect(freeColors(VAHI, [you()], [own(VAHI)])).toEqual(["gold"]);
  });
});

describe("who you haven't met", () => {
  it("is whoever still has a scene to come, not those reaching full power", () => {
    const scenes: Scene[] = [
      { kind: "gathering", keys: [], characters: ["tahu", "gali"] },
      { kind: "arrival", keys: [], characters: ["lewa"] },
      { kind: "full-power", keys: [], characters: ["onua"] },
    ];
    expect(unmet(scenes)).toEqual(["tahu", "gali", "lewa"]);
  });

  it("keeps the first wearer of a mask a secret until they arrive", () => {
    expect(bearerUnmet(HAU, { unmet: ["tahu"] })).toBe(true);
    expect(bearerUnmet(MIRU, { unmet: ["tahu"] })).toBe(false);
    expect(bearerUnmet(HAU, { unmet: [] })).toBe(false);
  });
});

describe("companions", () => {
  it("never offers a mask to a companion, and says who has the color", () => {
    const masks = [own("6", ["standard", "purple"])];
    const company = [you(), wears("onepu", "6", "purple")];
    const list = choices({ maskId: "6", look: "purple", company, masks });
    expect(who(list)).toEqual(["you"]);
    expect(list[0]).toMatchObject({
      colorTakenBy: "onepu",
      next: { mask_id: "6", color: "standard" },
    });
  });

  it("doesn't thank a companion for a limit", () => {
    const masks = [own("6", ["black", "purple", "red", "blue"], 5), own("10", ["standard"])];
    const company = [
      you(), wears("onua", "6", "black"), wears("tahu", "6", "red"),
      wears("gali", "6", "blue"), wears("onepu", "6", "purple"),
    ];
    const [yours] = choices({ maskId: "10", company, masks });
    expect(yours.limitThanksTo.sort()).toEqual(["gali", "onua", "tahu"]);
  });

  it("doesn't hold a mask's story back for a companion on the way", () => {
    expect(bearerUnmet("6", { unmet: ["onepu"] })).toBe(false);
    expect(bearerUnmet("6", { unmet: ["onepu", "onua"] })).toBe(true);
  });
});

describe("with favorite masks", () => {
  const KAUKAU = "2";
  const RURU = "11";
  // On its own this Kaukau has Discovery at its limit.
  const company = [you(), wears("gali", KAUKAU, "blue")];
  const masks = [own(KAUKAU, ["blue"], 5), own(RURU, ["standard"], 2)];

  it("a Ruru gives a part of your favorites' chance", () => {
    const [yours] = choices({ maskId: RURU, masks, company, hasFavorites: true });
    expect(yours.value).toBeCloseTo(1 / 4);
    expect(choices({ maskId: RURU, masks, company })[0].value).toBeCloseTo(0.04);
  });

  it("Discovery's limit is no reason to leave a Ruru off", () => {
    expect(choices({ maskId: RURU, masks, company })[0].limitThanksTo).toEqual(["gali"]);
    expect(choices({ maskId: RURU, masks, company, hasFavorites: true })[0].limitThanksTo).toEqual([]);
  });
});
