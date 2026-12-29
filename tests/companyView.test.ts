import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CharacterCard } from "../app/components/CharacterView";
import { Company } from "../app/components/Company";
import type { CompanyView } from "../lib/company/choices";
import { masks as defs } from "../lib/staticData";
import type { CharacterId, CollectionMask, CompanyMember, Worn } from "../lib/types";

const own = (mask_id: string, colors: string[] = [], level = 1): CollectionMask => {
  const def = defs.find((m) => m.mask_id === mask_id)!;
  return {
    mask_id,
    name: def.name,
    generation: def.generation,
    rarity: def.base_rarity,
    level,
    essence: 0,
    owned_count: 1,
    unlocked_colors: colors,
    equipped_color: colors[0] ?? "standard",
    transparent: def.transparent,
    buff_type: def.buff_type,
    buff_base_value: def.buff_base_value,
    description: "",
    origin: "",
    offsetY: 0,
  } as CollectionMask;
};
const wears = (character: CharacterId, mask_id: string, color: string): CompanyMember => ({
  character,
  worn: { mask_id, color },
});
const you = (worn: Worn | null = null): CompanyMember => ({ character: "you", worn });
type View = CompanyView<CollectionMask>;
const view = (over: Partial<View> = {}): View => ({ company: [you()], masks: [], unmet: [], ...over });

const saving = { chronicler: false, onWear: async () => true, wearing: null, error: null, onDismissError: () => {} };
const home = (over: Partial<View>) =>
  renderToStaticMarkup(createElement(Company, { view: view(over), ...saving }));
const card = (character: CharacterId, over: Partial<View>, props: { chronicler?: boolean } = {}) =>
  renderToStaticMarkup(
    createElement(CharacterCard, {
      character,
      view: view(over),
      onClose: () => {},
      ...saving,
      ...props,
    }),
  );
/** The names of the buttons that have one of their own. */
const names = (html: string) =>
  (html.match(/<button[^>]* aria-label="[^"]*"/g) ?? []).map((s) => s.split('aria-label="')[1].slice(0, -1));
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

describe("Home", () => {
  it("names everyone you've met, with what they wear and the power they give", () => {
    const html = home({
      company: [you({ mask_id: "1", color: "standard" }), wears("tahu", "1", "red"), wears("vakama", "7", "orange")],
      masks: [own("1", ["red"]), own("7", ["orange"])],
    });
    expect(names(html)).toContain("Tahu, wearing Hau, full power");
    expect(names(html)).toContain("Vakama, wearing Huna, half power");
    expect(names(html)).toContain("You, wearing Hau, half power");
    expect(words(html)).toContain("Tahu and Vakama");
  });

  it("says what each region is made of", () => {
    ["Ta-Wahi Fire", "Ga-Wahi Water", "Le-Wahi Air", "Po-Wahi Stone", "Ko-Wahi Ice", "Onu-Wahi Earth"].forEach(
      (line) => expect(words(home({}))).toContain(line),
    );
  });

  it("puts you in your old mask when you wear nothing else", () => {
    const html = home({});
    expect(names(html)[0]).toBe("You, in your old mask");
    expect(words(html)).toContain("Your old mask · No power");
  });

  it("says no power yet for Vahi", () => {
    const html = home({
      company: [you({ mask_id: "13", color: "gold" })],
      masks: [own("13", ["gold"])],
    });
    expect(names(html)).toContain("You, wearing Vahi, no power yet");
  });

  it("gives away nothing about someone you haven't met, joined or not", () => {
    const nobody = home({});
    const waiting = home({ company: [you(), wears("lewa", "3", "green")], unmet: ["lewa"] });
    expect(waiting).toBe(nobody);
    expect(names(nobody).filter((n) => n === "Someone is out there in Le-Wahi.")).toHaveLength(2);
    expect(names(nobody)).toHaveLength(13);
    expect(nobody).not.toMatch(/Lewa|Matau|Tahu|green|lime|150 230 20/);
    // Yours are the only eyes on the page.
    expect(nobody.match(/data-part="eyes"/g)).toHaveLength(1);
  });
});

describe("one character up close", () => {
  const tahu = (count: number, worn = "3") => {
    const rares = ["3", "1", "2", "4", "5", "6"].slice(0, count);
    return words(
      card("tahu", {
        company: [you(), wears("tahu", worn, "red")],
        masks: rares.map((id) => own(id, ["red"], 2)),
      }),
    );
  };

  it("says who they are, what they wear and what it gives", () => {
    const text = tahu(2);
    expect(text).toContain("Tahu Toa of Fire, Ta-Wahi");
    expect(text).toContain("Miru level 2");
    expect(text).toMatch(/\+[\d.]+% protodermis · Half power/);
    expect(text).toContain("Tahu can wear");
  });

  it("counts a Toa's favor up to full power, and says nothing of what comes after", () => {
    expect(tahu(1)).toContain("Red Rares 1 of 3");
    expect(tahu(2)).toContain("Red Rares 2 of 3");
    [3, 5, 6].forEach((count) => {
      expect(tahu(count)).toContain("Full power");
      expect(tahu(count)).not.toMatch(/ of \d|Golden/);
    });
  });

  it("counts a Turaga's favor to six", () => {
    const masks = ["7", "8", "9", "10"].map((id) => own(id, ["orange"]));
    const text = words(card("vakama", { company: [you(), wears("vakama", "7", "orange")], masks }));
    expect(text).toContain("Turaga of Fire, Ta-Wahi");
    expect(text).toContain("Orange Commons 4 of 6");
  });

  it("says no power yet for Vahi", () => {
    const text = words(
      card("you", { company: [you({ mask_id: "13", color: "gold" })], masks: [own("13", ["gold"])] }),
    );
    expect(text).toContain("No power yet");
    expect(text).not.toMatch(/(Half|Full) power/);
  });

  it("offers a friend only what they can wear", () => {
    const html = card("tahu", {
      company: [you(), wears("tahu", "3", "red")],
      masks: [own("1", ["red"]), own("2", ["blue"]), own("3", ["red"]), own("7", ["orange"])],
    });
    expect(names(html)).toEqual(expect.arrayContaining(["Hau", "Miru"]));
    expect(names(html)).not.toEqual(expect.arrayContaining(["Kaukau"]));
    expect(words(html)).not.toContain("Put your old mask back on");
  });

  it("offers you every mask, the free colors, and your old mask", () => {
    const company = [you({ mask_id: "1", color: "standard" }), wears("tahu", "1", "red")];
    const masks = [own("1", ["red", "blue"]), own("7", ["orange"])];
    const html = card("you", { company, masks });
    expect(names(html)).toEqual(expect.arrayContaining(["Hau", "Huna", "Gray", "Blue"]));
    expect(names(html)).not.toContain("Red");
    expect(words(html)).toContain("Put your old mask back on");
  });

  it("calls only you the Chronicler, and only once you are", () => {
    const company = [you(), wears("nokama", "8", "perriwinkle")];
    const masks = [own("8", ["perriwinkle"])];
    expect(words(card("you", { company, masks }))).not.toContain("Chronicler");
    expect(words(card("you", { company, masks }, { chronicler: true }))).toContain("You Chronicler");
    expect(words(card("nokama", { company, masks }, { chronicler: true }))).not.toContain(
      "Chronicler",
    );
  });

  it("says what your old mask is worth", () => {
    const text = words(card("you", {}));
    expect(text).toContain("Your old mask");
    expect(text).toContain("It has no power. It&#x27;s still yours.");
    expect(text).not.toContain("Put your old mask back on");
  });
});
