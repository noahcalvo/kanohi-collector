import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CharacterCard } from "../app/components/CharacterView";
import { Company } from "../app/components/Company";
import { PowerList } from "../app/components/PowersSheet";
import { WearChoiceList } from "../app/components/WhoWearsIt";
import { reflectionStory, tryOn, type ReflectionStory } from "../app/lib/reflection";
import { wearChoices, type CompanyView } from "../lib/company/choices";
import { masks as defs } from "../lib/staticData";
import { CROSSING } from "../lib/story/ferry";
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
const card = (
  character: CharacterId,
  over: Partial<View>,
  props: { chronicler?: boolean; reflectionStory?: ReflectionStory | null } = {},
) =>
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
    expect(names(html)).toContain("Change mask, You, wearing Hau, half power");
    expect(words(html)).toContain("Tahu and Vakama");
  });

  it("says what each region is made of", () => {
    ["Ta-Wahi Fire", "Ga-Wahi Water", "Le-Wahi Air", "Po-Wahi Stone", "Ko-Wahi Ice", "Onu-Wahi Earth"].forEach(
      (line) => expect(words(home({}))).toContain(line),
    );
  });

  it("lights up under a pointer on Home, where a press opens your sheet, and not on the sheet", () => {
    expect(home({})).toContain('data-lights="true"');
    expect(card("you", {})).not.toContain("data-lights");
  });

  it("places one reflection and one change action on Home", () => {
    const html = home({});
    expect(names(html)[0]).toBe("Change mask, You, in your old mask");
    expect(words(html)).not.toMatch(/\bYou\b|Your old mask|Change mask/);
    expect(words(html)).not.toMatch(/No power|Chronicler/);
    expect(html.match(/data-part="reflection"/g)).toHaveLength(1);
    expect(html.match(/data-part="eyes"/g)).toHaveLength(1);
  });

  it("shows only your title below the portrait, once you have it", () => {
    const html = renderToStaticMarkup(createElement(Company, { view: view(), ...saving, chronicler: true }));
    expect(names(html)[0]).toBe("Change mask, You, in your old mask, Chronicler");
    expect(words(html)).toContain("Chronicler Ta-Wahi");
  });

  it("says what Vahi gives", () => {
    const html = home({
      company: [you({ mask_id: "13", color: "gold" })],
      masks: [own("13", ["gold"])],
    });
    expect(names(html)).toContain("Change mask, You, wearing Vahi, full power");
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

describe("a companion", () => {
  const jaller = wears("jaller", "1", "yellow");

  it("puts a companion in their village, even before its Turaga", () => {
    const html = home({
      company: [you(), wears("tahu", "1", "red"), jaller],
      masks: [own("1", ["red", "yellow"])],
    });
    expect(names(html)).toContain("Jaller, wearing Hau, room for +0.01 packs");
    expect(words(html)).toContain("Tahu and Jaller");
    // Vakama is still out there, and nobody else is missing.
    expect(names(html).filter((n) => n === "Someone is out there in Ta-Wahi.")).toHaveLength(1);
    expect(names(html)).toHaveLength(14);
  });

  it("puts a companion after the Toa and Turaga, in a row with an arrow to them", () => {
    const html = home({
      company: [you(), wears("maku", "7", "blue"), wears("gali", "2", "blue"), wears("nokama", "8", "perriwinkle")],
      masks: [own("7", ["blue"]), own("2", ["blue"]), own("8", ["perriwinkle"])],
    });
    const gaWahi = html.split("<li").find((box) => box.includes("Ga-Wahi"))!;
    expect(names(gaWahi).map((name) => name.split(",")[0])).toEqual(["Gali", "Nokama", "Maku"]);
    // Keys and screen readers go straight to Maku, so the arrow is only for a pointer.
    const arrows = (html.match(/<button[^>]*data-side[^>]*>/g) ?? []);
    expect(arrows).toHaveLength(2);
    arrows.forEach((arrow) => {
      expect(gaWahi).toContain(arrow);
      expect(arrow).toContain('aria-hidden="true"');
      expect(arrow).toContain('tabindex="-1"');
    });
  });

  it("has nothing to scroll in a village without one", () => {
    const html = home({
      company: [you(), wears("tahu", "1", "red"), wears("vakama", "7", "orange")],
      masks: [own("1", ["red"]), own("7", ["orange"])],
    });
    expect(html).not.toMatch(/data-side|overflow-x-auto/);
  });

  it("gives away nothing about a companion you haven't met", () => {
    expect(home({ company: [you(), jaller], unmet: ["jaller"] })).toBe(home({}));
  });

  it("shows a companion's card without anything to choose", () => {
    const text = words(
      card("jaller", { company: [you(), jaller], masks: [own("1", ["yellow"], 3)] }),
    );
    expect(text).toContain("Jaller Matoran of Fire, Ta-Wahi Hau Room for +0.01 packs");
    expect(text).not.toMatch(/can wear|level|of 4|of 6|full power|half power/i);
  });
});

describe("your powers", () => {
  const list = (over: Partial<View>) =>
    renderToStaticMarkup(createElement(PowerList, { view: view(over) }));
  const tahu = { company: [you(), wears("tahu", "1", "red")], masks: [own("1", ["red"], 2)] };

  it("has a button on Home once someone you've met gives a power", () => {
    expect(words(home(tahu))).toContain("Your powers Ta-Wahi");
    expect(words(home({}))).not.toContain("Your powers");
    // Your old mask gives none, and someone you haven't met stays a secret.
    const vahi = { company: [wears("you", "13", "gold")], masks: [own("13", ["gold"])] };
    expect(words(home(vahi))).toContain("Your powers");
    expect(words(home({ ...tahu, unmet: ["tahu"] }))).not.toContain("Your powers");
  });

  it("lists each total with who gives it, and then what nobody gives", () => {
    const html = list(tahu);
    expect(words(html)).toBe(
      "Pack storage +2 packs from Tahu " +
        "Nobody gives these yet: Pack timer, Rarity odds, Discovery, Color variants, Protodermis, X-ray",
    );
    expect(html.match(/aria-expanded="false"/g)).toHaveLength(1);
  });

  it("says when a power is at its limit", () => {
    const pakari = {
      company: [you({ mask_id: "6", color: "standard" }), wears("onua", "6", "black")],
      masks: [own("6", ["black", "standard"], 5), own("13", ["gold"])],
    };
    expect(words(list(pakari))).toContain("Rarity odds +100% from you and Onua At its limit");
    expect(words(list(tahu))).not.toContain("At its limit");
  });

  it("shows someone you haven't met as a shape", () => {
    const html = list({
      company: [you({ mask_id: "3", color: "standard" }), wears("lewa", "3", "green")],
      masks: [own("3", ["green", "standard"], 2)],
      unmet: ["lewa"],
    });
    expect(words(html)).toContain("Protodermis +75% from you and someone");
    expect(html).not.toMatch(/Lewa|green|150 230 20/);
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
    expect(tahu(1)).toContain("Red Rares 1 of 4");
    expect(tahu(3)).toContain("Red Rares 3 of 4");
    [4, 5, 6].forEach((count) => {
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

  it("says what Vahi gives, always at full power", () => {
    const text = words(
      card("you", { company: [you({ mask_id: "13", color: "gold" })], masks: [own("13", ["gold"])] }),
    );
    expect(text).toContain("1 extra pack every 20 hours · Full power");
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

  it("leaves out masks with no free color", () => {
    const company = [you(), wears("tahu", "1", "red")];
    const html = card("you", { company, masks: [own("1", ["red"]), own("7", ["standard"])] });
    expect(names(html)).toContain("Huna");
    expect(names(html)).not.toContain("Hau");
  });

  it("offers you the free colors and your old mask", () => {
    const company = [you({ mask_id: "1", color: "standard" }), wears("tahu", "1", "red")];
    const masks = [own("1", ["red", "blue", "standard"]), own("7", ["orange"])];
    const html = card("you", { company, masks });
    expect(names(html)).toEqual(expect.arrayContaining(["Hau", "Huna", "Gray", "Blue"]));
    expect(names(html)).not.toContain("Red");
    expect(names(html)).toContain("Your old mask");
    // Only asked for once you've picked it.
    expect(words(html)).not.toContain("Put your old mask back on");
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

  it("previews the resolved color without changing what is saved", () => {
    const v = view({ company: [you(), wears("lewa", "3", "green")], masks: [own("3", ["green", "standard"])] });
    const choice = wearChoices({ ...v, maskId: "3", look: "green" }).find((c) => c.character === "you");
    const gray = { mask_id: "3", color: "standard" };
    expect(tryOn(null, "3", choice)).toEqual({ shown: gray, changed: true });
    expect(v.company[0].worn).toBeNull();
    expect(tryOn(gray, null)).toEqual({ shown: null, changed: true });
    expect(tryOn(gray, "missing")).toEqual({ shown: gray, changed: false });
    expect(tryOn(null, null).changed).toBe(false);
  });

  it("shows the player's actual share on the same face", () => {
    const company = [wears("you", "3", "green")];
    const miru = own("3", ["green"]);
    const html = card("you", { company, masks: [miru] });
    expect(html).toContain('data-part="reflection"');
    expect(words(html)).toContain("Great Mask of Levitation");
    expect(words(html)).toContain("+12.5% protodermis");
    expect(words(card("you", { company, masks: [miru, own("13")] }))).toContain("+25.0% protodermis");
    expect(
      card("tahu", { company: [you(), wears("tahu", "1", "red")], masks: [own("1", ["red"])] }),
    ).not.toContain('data-part="reflection"');
  });

  it("marks the mask you wear, and always offers your old one", () => {
    const current = (html: string) =>
      (html.match(/<button[^>]*aria-current="true"[^>]*>/g) ?? []).map((tag) => names(tag)[0]);
    expect(names(card("you", {})).filter((name) => !/Close|face/.test(name))).toEqual(["Your old mask"]);
    expect(current(card("you", {}))).toEqual(["Your old mask"]);
    const wearing = { company: [wears("you", "3", "green")], masks: [own("1"), own("3", ["green"])] };
    expect(current(card("you", wearing))).toEqual(["Miru"]);
  });

  it("has a face to tap on every card, and none on Home", () => {
    const company = [you(), wears("kopaka", "5", "white")];
    const masks = [own("5", ["white"])];
    expect(names(card("kopaka", { company, masks }))[0]).toBe("Kopaka&#x27;s face");
    expect(names(card("you", { company, masks }))).toContain("Your face");
    expect(card("kopaka", { company, masks })).toContain('data-part="eye-flash"');
    expect(card("you", { company, masks })).toContain('data-part="eye-flash"');
    expect(names(home({ company, masks })).join()).not.toContain("face");
    expect(home({ company, masks })).not.toContain("eye-flash");
  });

  it("asks nothing until you've picked something else", () => {
    const text = words(card("you", { masks: [own("3", ["green"])] }));
    expect(text).not.toMatch(/Cancel|Wear mask|Preview/);
  });
});

describe("the memory behind your reflection", () => {
  it("links only to a memory that has been told", () => {
    const earlier = { appointed: "earlier" as const, chronicle: [] };
    const fresh = { appointed: null, chronicle: [] };
    const chronicle = [{ key: CROSSING, reached_at: null }];
    expect(reflectionStory(fresh, [], true)).toBeNull();
    expect(reflectionStory(fresh, [], false)).toBe("beach");
    expect(reflectionStory(earlier, [], false)).toBe("beach");
    expect(reflectionStory(fresh, [CROSSING], false)).toBe("crossing");
    expect(reflectionStory({ appointed: "ferry", chronicle }, [], false)).toBe("crossing");
    expect(reflectionStory({ ...earlier, chronicle }, [], false)).toBe("legacyCrossing");
  });

  it("preserves a previous title without giving away the crossing", () => {
    const html = card("you", {}, { chronicler: true, reflectionStory: "beach" });
    expect(words(html)).toContain("Chronicler");
    expect(words(html)).toContain("The beach");
    expect(words(html)).not.toMatch(/ferry|passenger/i);
    expect(words(card("you", {}, { chronicler: true, reflectionStory: "crossing" }))).toContain(
      "The first ferry",
    );
  });

  it("makes way for the story of the mask you've picked", () => {
    const wearing = { company: [wears("you", "3", "green")], masks: [own("3", ["green"])] };
    [null, "beach" as const, "crossing" as const].forEach((story) => {
      const text = words(card("you", wearing, { reflectionStory: story }));
      expect(text).toContain("The bottom of the sea");
      expect(text).not.toMatch(/The beach|The first ferry/);
    });
  });

  it("isn't there while the tutorial still has it to tell", () => {
    expect(words(card("you", {}, { reflectionStory: null }))).not.toMatch(/beach|ferry/i);
  });
});

describe("once the player can have favorite masks", () => {
  const over = {
    company: [you({ mask_id: "11", color: "standard" }), wears("gali", "2", "blue")],
    masks: [own("2", ["blue"]), own("11", ["standard"], 2), own("1", ["blue"])],
  };

  it("every place that tells of a Kaukau's or Ruru's power is about those", () => {
    const places = (hasFavorites: boolean) => {
      const now = { ...over, hasFavorites };
      const choices = wearChoices({ ...view(now), maskId: "11", look: "standard" });
      return [
        card("you", now),
        card("gali", now),
        renderToStaticMarkup(
          createElement(WearChoiceList, { choices, look: "standard", hasFavorites, onChoose: () => {} }),
        ),
      ].map(words);
    };
    expect(words(home(over))).not.toMatch(/% (favorites|discovery)/);
    // Half of two levels of a Ruru, and all of a Kaukau.
    ["+25% favorites", "+67% favorites", "+25% favorites"].forEach((line, index) => {
      expect(places(true)[index]).toContain(line);
      expect(places(true)[index]).not.toMatch(/discover/i);
      expect(places(false)[index]).toMatch(/% discovery/);
      expect(places(false)[index]).not.toMatch(/favorite/i);
    });
  });
});
