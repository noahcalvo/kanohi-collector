import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PackOpeningModal, type PackOpeningModalProps } from "../app/components/PackOpeningModal";
import type { PackReveal, RevealStage } from "../app/lib/packReveal";
import { colorToHex } from "../lib/colors";
import { TEAR_LINE } from "../lib/revealCopy";
import { giftFrom } from "../lib/story/chronicleText";
import { ALLIES } from "../lib/story/milestones";
import type { DrawResultItem, Gift } from "../lib/types";

const TAHUS: Gift = { key: "ally:tahu", kind: "region" };
const HUNA: Gift = { key: "level:7:5", kind: "pack" };

const dialog = (stage: RevealStage, props: Partial<PackOpeningModalProps> = {}) => {
  const reveal: PackReveal = { stage, index: 0, rarities: ["COMMON", "RARE"], choice: null };
  return renderToStaticMarkup(
    createElement(PackOpeningModal, {
      reveal,
      results: { masks: [] as DrawResultItem[], pity_counter: 0 },
      look: null,
      calm: false,
      onTorn: () => {},
      onSkip: () => {},
      onAdvance: () => {},
      onClose: () => {},
      ...props,
    }),
  );
};
const frames = (html: string) => html.match(/data-part="frame"/g) ?? [];

describe("a region's pack", () => {
  it.each(ALLIES)("comes from the Toa of $region", ({ key, toa }) => {
    expect(giftFrom(key)).toBe(`Open a gift from Toa ${toa.name}`);
  });

  it("comes from nobody by name if it's any other pack", () => {
    expect(giftFrom("level:7:5")).toBeNull();
  });

  it("says who it's from, from the start until it's torn", () => {
    expect(dialog("waiting", { gift: TAHUS })).toContain("Open a gift from Toa Tahu");
    const sealed = dialog("sealed", { gift: TAHUS });
    expect(sealed).toContain("Open a gift from Toa Tahu");
    expect(sealed).toContain(TEAR_LINE);
    expect(dialog("rise", { gift: TAHUS })).not.toContain("Open a gift from Toa Tahu");
    expect(dialog("sealed", { gift: HUNA })).not.toContain("Open a gift");
  });

  it("has a border in the tribe's color, on every part that tears", () => {
    const html = dialog("sealed", { gift: TAHUS });
    expect(frames(html)).toHaveLength(3);
    expect(html).toContain(colorToHex("red"));
    expect(frames(dialog("sealed", { gift: HUNA }))).toHaveLength(0);
    expect(frames(dialog("sealed"))).toHaveLength(0);
  });
});

describe("after the last mask of a pack", () => {
  it("offers the next pack, and Close", () => {
    const html = dialog("done", { packsRemaining: 2 });
    expect(html).toContain("Open next (2)");
    expect(html).toContain(">Close<");
  });

  it("only goes on when the next award waits", () => {
    const html = dialog("done", { packsRemaining: 2, awardFollows: true });
    expect(html).toContain(">Continue<");
    expect(html).not.toContain("Open next");
    expect(html).not.toContain(">Close<");
  });
});
