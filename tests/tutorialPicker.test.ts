import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import {
  ClaimGreatMaskSection,
  StarterMaskPreview,
} from "../app/tutorial/components/ClaimGreatMaskSection";
import { OpenStarterPackSection } from "../app/tutorial/components/OpenStarterPackSection";
import { CAST } from "../lib/company/cast";
import { STARTER_MASK_IDS, getStarterMaskRenderInfo } from "../lib/tutorial/starterMasks";

// Only for a page in a browser, and React says so.
vi.mock("@/app/hooks/useReturnFocus", () => ({ useReturnFocus: () => {} }));

const words = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
const nothing = () => {};

const picker = (reviewMode = false) =>
  renderToStaticMarkup(
    createElement(ClaimGreatMaskSection, {
      starterMaskIds: STARTER_MASK_IDS,
      reviewMode,
      onClaimMask: async () => null,
      onAdvance: nothing,
    }),
  );
const previews = STARTER_MASK_IDS.map((id) =>
  renderToStaticMarkup(
    createElement(StarterMaskPreview, { info: getStarterMaskRenderInfo(id), titleId: "a", textId: "b" }),
  ),
);

describe("choosing a first mask", () => {
  it("tries to pick up all six, then asks for one", () => {
    expect(words(picker())).toBe(
      "You try to pick up all six. For a moment, you have a very good hold on five. " +
        "Choose your first Kanohi. Its Toa will join you. " +
        "Hau Kaukau Miru Kakama Akaku Pakari",
    );
    expect(words(picker(true))).toContain("Review mode");
  });

  it("keeps the masks out of reach until the line above them has been read", () => {
    const [line, masks] = picker().split("Choose your first Kanohi.");
    expect(line).toMatch(/class="[^"]*\binvisible\b[^"]*"/);
    expect(masks.match(/<button/g)).toHaveLength(6);
  });

  it("previews the power of the legend, then what it does here", () => {
    expect(previews.map(words)).toEqual([
      "Hau Great Mask of Shielding You can store one extra pack.",
      "Kaukau Great Mask of Water Breathing A duplicate can turn into a new mask.",
      "Miru Great Mask of Levitation Duplicates give you more protodermis.",
      "Kakama Great Mask of Speed Packs arrive sooner.",
      "Akaku Great Mask of X-Ray Vision Sometimes you can peek inside a pack and swap it.",
      "Pakari Great Mask of Strength Harder-to-find masks turn up more often.",
    ]);
  });

  it("has the preview's picture ready with the dialog, not a moment after", () => {
    previews.forEach((html) => {
      expect(html).not.toContain('loading="lazy"');
      expect(html).toContain('decoding="sync"');
    });
  });

  it("gives every shadow a layer of its own, so Safari doesn't square it off when a mask beside it moves", () => {
    [picker(), ...previews].forEach((html) => {
      const art = html.match(/class="h-24 w-24[^"]*"/g) ?? [];
      expect(art).toHaveLength(html.match(/<img/g)!.length);
      art.forEach((classes) => expect(classes).toContain("transform-gpu"));
    });
  });

  it("never says how rare a mask is, or who will come for it", () => {
    const toa = CAST.filter(({ kind }) => kind === "toa").map(({ name }) => name);
    [picker(), ...previews].forEach((html) =>
      expect(html).not.toMatch(new RegExp(["Rare", "Common", "bearer", ...toa].join("|"))),
    );
  });
});

describe("the starter pack", () => {
  it("says how many masks are inside, and leaves the rest to the reveal", () => {
    const html = renderToStaticMarkup(
      createElement(OpenStarterPackSection, {
        reviewMode: false,
        starterPackOpenedAt: null,
        onAdvance: nothing,
        onOpenPack: nothing,
      }),
    );
    expect(words(html)).toBe("Starter pack Open your first pack There are two masks inside. Open pack");
  });
});
