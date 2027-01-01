import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SetList } from "../app/components/SavedSets";
import type { CompanyView } from "../lib/company/choices";
import { masks as defs } from "../lib/staticData";
import type { CharacterId, CollectionMask, CompanyMember, Worn } from "../lib/types";

type Sets = (CompanyMember[] | null)[];

const HAU = "1";
const MIRU = "3";
const own = (mask_id: string, unlocked_colors: string[], level = 1) =>
  ({
    ...defs.find((m) => m.mask_id === mask_id)!,
    level,
    essence: 0,
    owned_count: 1,
    unlocked_colors,
    equipped_color: "standard",
  }) as unknown as CollectionMask;
const MASKS = [own(HAU, ["standard", "red"]), own(MIRU, ["standard", "red", "green"])];

const wears = (character: CharacterId, mask_id: string, color: string): CompanyMember => ({
  character,
  worn: { mask_id, color },
});
const you = (worn: Worn | null = null): CompanyMember => ({ character: "you", worn });
const HAUS = [you({ mask_id: HAU, color: "standard" }), wears("tahu", HAU, "red")];
const MIRUS = [you({ mask_id: MIRU, color: "standard" }), wears("tahu", MIRU, "red")];

const idle = {
  save: async () => true,
  wear: async () => true,
  saving: null,
  error: null,
  clearError: () => {},
};
const list = (
  sets: Sets,
  company: CompanyMember[],
  { state = {}, ...view }: Partial<CompanyView<CollectionMask>> & { state?: object } = {},
) =>
  renderToStaticMarkup(
    createElement(SetList, {
      sets,
      view: { company, masks: MASKS, unmet: [], ...view },
      state: { ...idle, ...state },
    }),
  );
const words = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").replace(/&#x27;/g, "'").trim();
const count = (html: string, text: string) => words(html).split(text).length - 1;
const names = (html: string) =>
  (html.match(/aria-label="[^"]*"/g) ?? []).map((name) => name.slice('aria-label="'.length, -1));

const RESTS = "Masks rest here until you call them.";
const UNSAVED = "What everyone wears now isn't saved here yet.";
const EMPTY = "Nothing rests here yet.";
const COME_BACK = "Change some masks, then come back.";

describe("the shrine", () => {
  it("says which set you wear, and offers to save nothing", () => {
    const html = list([HAUS, MIRUS, null], HAUS);
    expect(count(html, "Wearing now")).toBe(1);
    expect(count(html, "Wear these")).toBe(1);
    expect(html).not.toContain("Save here");
    expect(words(html)).toContain(RESTS);
    expect(words(html)).not.toContain(UNSAVED);
  });

  it("offers every place while what you wear isn't saved", () => {
    const html = list([HAUS, MIRUS, null], [you(), wears("tahu", HAU, "red")]);
    expect(count(html, "Save here")).toBe(3);
    expect(count(html, "Wear these")).toBe(2);
    expect(html).not.toContain("Wearing now");
    expect(words(html)).toContain(UNSAVED);
    expect(words(html)).not.toContain(RESTS);
  });

  it("tells an empty place to come back only when there's nothing to save", () => {
    expect(words(list([HAUS, null, null], HAUS)).split(`${EMPTY} ${COME_BACK}`)).toHaveLength(3);
    const unsaved = words(list([HAUS, null, null], MIRUS));
    expect(unsaved.split(EMPTY)).toHaveLength(3);
    expect(unsaved).not.toContain(COME_BACK);
  });

  it("leaves out whoever hasn't been met, in name and in power", () => {
    const met = [you(), wears("tahu", HAU, "red")];
    const all = [...met, wears("lewa", MIRU, "green")];
    const html = list([all, null, null], all, { unmet: ["lewa"] });
    expect(html).toBe(list([met, null, null], met));
    expect(list([all, null, null], all)).not.toBe(html);
    expect(html).not.toMatch(/Lewa|green/);
  });

  it("tells sets apart by your mask and the powers, never by a number", () => {
    const wear = names(list([HAUS, MIRUS, null], [you()])).filter((n) => n.startsWith("Wear these"));
    expect(wear).toHaveLength(2);
    expect(wear[0]).toMatch(/^Wear these, Gray Hau, \D+ \S/);
    expect(wear[1]).toMatch(/^Wear these, Gray Miru, \D+ \S/);
    for (const name of names(list([HAUS, MIRUS, null], [you()]))) {
      expect(name).not.toMatch(/\b(set|place|shelf)\b/i);
    }
  });

  it("shows your mask when a set gives no power", () => {
    const html = list([[you()], null, null], HAUS);
    expect(words(html)).toContain("Your old mask");
    expect(names(html)).toContain("Wear these, Your old mask");
    // There's nobody else to open it for.
    expect(html).not.toContain("aria-expanded");
  });

  it("keeps the others out until a set is opened", () => {
    const html = list([HAUS, null, null], HAUS);
    expect(html.match(/aria-expanded="false"/g)).toHaveLength(1);
    expect(html).not.toContain("Tahu");
  });

  it("ignores presses while something is saved, without losing focus", () => {
    const html = list([HAUS, null, null], MIRUS, { state: { saving: 0 } });
    const buttons = html.match(/<button[^>]*button-[^>]*>/g) ?? [];
    expect(buttons).toHaveLength(4);
    buttons.forEach((button) => {
      expect(button).toContain('aria-disabled="true"');
      expect(button).not.toContain("disabled=\"\"");
    });
  });

  it("says why something wasn't saved", () => {
    expect(words(list([null, null, null], HAUS, { state: { error: "Couldn't connect." } }))).toContain(
      "Couldn't connect.",
    );
  });
});
