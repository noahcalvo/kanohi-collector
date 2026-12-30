import { createElement, createRef, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MaskDetails } from "../app/collection/components/MaskDetails";
import { MaskStrip } from "../app/collection/components/MaskStrip";
import { CharacterCard } from "../app/components/CharacterView";
import { FullPowerCard } from "../app/components/FullPowerCard";
import { LessonsContext } from "../app/components/Lesson";
import { PackArea } from "../app/components/PackArea";
import { PackRevealCard } from "../app/components/PackRevealCard";
import type { CompanyView } from "../lib/company/choices";
import { masks as defs } from "../lib/staticData";
import { lessonText } from "../lib/story/lessons";
import { FULL_POWER } from "../lib/story/text";
import type { CharacterId, CollectionMask, DrawResultItem, LessonId } from "../lib/types";

// It scrolls once the page is in a browser, and React warns about that here.
vi.mock("react", async (original) => {
  const react = await original<typeof import("react")>();
  return { ...react, useLayoutEffect: () => {} };
});

const words = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
/** The words of a part of the page while this lesson is the one that shows. */
const during = (showing: LessonId | null, element: ReactElement) =>
  words(
    renderToStaticMarkup(
      createElement(
        LessonsContext.Provider,
        { value: { waiting: showing ? [showing] : [], showing, dispatch: () => {} } },
        element,
      ),
    ),
  );
const nothing = () => {};

const own = (mask_id: string, colors: string[]): CollectionMask => {
  const def = defs.find((m) => m.mask_id === mask_id)!;
  return {
    ...def,
    rarity: def.base_rarity,
    level: 1,
    essence: 0,
    owned_count: 1,
    unlocked_colors: colors,
    equipped_color: colors[0] ?? "standard",
  } as unknown as CollectionMask;
};
const company = [
  { character: "you" as const, worn: null },
  { character: "tahu" as const, worn: { mask_id: "1", color: "red" } },
];
const saving = {
  chronicler: false,
  onWear: async () => true,
  wearing: null,
  error: null,
  onDismissError: nothing,
};
const card = (character: CharacterId, masks: CollectionMask[], showing: LessonId | null) =>
  during(
    showing,
    createElement(CharacterCard, {
      character,
      view: { company, masks, unmet: [] },
      onClose: nothing,
      ...saving,
    }),
  );

describe("where the lessons are", () => {
  it("explains packs under the timer, with the room there is", () => {
    const area = (teach: boolean) =>
      during(
        "packs",
        createElement(PackArea, {
          areaRef: createRef<HTMLElement>(),
          stored: 1,
          capacity: 4,
          teach,
          earningPaused: false,
          secondsToNext: 100,
          syncKey: null,
          onCountdownReady: nothing,
          canOpen: true,
          onOpen: nothing,
        }),
      );
    expect(area(true)).toMatch(new RegExp(`${lessonText.packs(4)} Dismiss$`));
  });

  it("explains powers right above the masks you own", () => {
    const text = during(
      "powers",
      createElement(MaskStrip, {
        masks: [own("7", ["orange"])],
        toDiscover: 12,
        pickedId: "7",
        colorOf: () => "orange",
        onPick: nothing,
      }),
    );
    expect(text).toMatch(new RegExp(`^${lessonText.powers} Dismiss Level 1`));
  });

  it("explains choosing on someone's card, if there is something to choose", () => {
    const two = [own("1", ["red"]), own("2", ["red"])];
    expect(card("tahu", two, "wearer")).toContain(`${lessonText.wearerOnCard} Dismiss Tahu can wear`);
    expect(card("tahu", two.slice(0, 1), "wearer")).not.toContain(lessonText.wearerOnCard);
    expect(card("you", two, "wearer")).toContain(`${lessonText.wearerOnYours} Dismiss You can wear`);
  });

  it("explains what a pack brought on the card that has it", () => {
    const item = {
      ...own("7", ["orange"]),
      rarity: "COMMON",
      color: "orange",
      is_new: true,
      was_color_new: true,
      essence_awarded: 0,
      level_before: 1,
      final_level_after: 1,
      final_essence_remaining: 0,
    } as unknown as DrawResultItem;
    const reveal = (lesson: "colors" | "leveling" | undefined, showing: LessonId | null) =>
      during(showing, createElement(PackRevealCard, { item, lesson }));
    expect(reveal("colors", "colors")).toContain(lessonText.colors);
    expect(reveal("leveling", "leveling")).toContain(lessonText.leveling);
    expect(reveal(undefined, "colors")).not.toContain(lessonText.colors);
  });

  describe("the equip button on a new mask's card", () => {
    const cardOf = (mask: CollectionMask, color: string, view: Partial<CompanyView>) => {
      const item = {
        ...mask,
        color,
        is_new: true,
        was_color_new: true,
        essence_awarded: 0,
        level_before: 1,
        final_level_after: 1,
        final_essence_remaining: 0,
      } as unknown as DrawResultItem;
      const wear = { ...saving, view: { company, masks: [mask], unmet: [], ...view } };
      return during(null, createElement(PackRevealCard, { item, wear }));
    };

    it("isn't there when a friend has the only copy, met or still to arrive", () => {
      const hau = own("1", ["red"]);
      expect(cardOf(hau, "red", {})).not.toContain("Equip mask");
      expect(cardOf(hau, "red", { unmet: ["tahu"] })).not.toContain("Equip mask");
    });

    it("stays once you wear it, as it's also how you take it off", () => {
      const huna = own("7", ["lime"]);
      expect(cardOf(huna, "lime", {})).toContain("Equip mask");
      const wearing = [{ character: "you" as const, worn: { mask_id: "7", color: "lime" } }];
      expect(cardOf(huna, "lime", { company: wearing })).toContain("Equip mask");
    });
  });

  it("explains trust after what a friend has to say", () => {
    const scene = { kind: "full-power" as const, keys: ["full:tahu"], characters: ["tahu" as const] };
    const text = during("trust", createElement(FullPowerCard, { scene, company, onDismiss: nothing }));
    expect(text).toContain(
      `${FULL_POWER.tahu} Tahu now gives full power ${lessonText.trust("tahu")} Dismiss Continue`,
    );
  });
});

describe("what stays once the lessons are over", () => {
  const found = "Find more masks in someone's color, and they'll trust you with their full power.";

  it("is who wears what, next to how much someone trusts you", () => {
    expect(card("tahu", [own("1", ["red"])], null)).toContain(
      `Red Rares 1 of 4 Toa wear Rares in their color. ${found}`,
    );
    expect(card("vakama", [own("7", ["orange"])], null)).toContain(
      "Turaga wear Commons in their color.",
    );
  });

  it("goes when they give full power, and was never about you", () => {
    const four = ["1", "2", "3", "4"].map((id) => own(id, ["red"]));
    expect(card("tahu", four, null)).not.toContain(found);
    expect(card("you", four, null)).not.toContain(found);
  });
});

describe("a mask up close in the Collection", () => {
  const details = (bearerMet: boolean) => {
    const mask = own("1", ["red"]);
    return during(
      null,
      createElement(MaskDetails, {
        mask,
        color: "red",
        pickable: [mask],
        wornBy: "",
        bearerMet,
        onChangeColor: nothing,
        busy: false,
        favorites: null,
        searching: false,
        savingFavorite: false,
        onChangeFavorite: nothing,
      }),
    );
  };

  it("says who first wore it, but never before they've arrived", () => {
    expect(details(true)).toContain("Originally worn by Toa Tahu");
    expect(details(false)).not.toMatch(/Originally worn by|Tahu/);
  });
});
