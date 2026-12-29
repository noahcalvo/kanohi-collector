import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EyeLight, HEAD_IMAGES } from "../app/components/Head";
import { HeroImage } from "../app/components/HeroImage";
import { OLD_MASK } from "../lib/company/cast";
import type { CharacterId } from "../lib/types";

const worn = (props: {
  maskId: string;
  color?: string;
  transparent?: boolean;
  wearer?: CharacterId;
}) =>
  renderToStaticMarkup(
    createElement(HeroImage, { alt: "", color: "white", maskOffsetY: -10, showBaseHead: true, ...props }),
  );
describe("the light of the eyes", () => {
  it("only comes through the holes of a solid mask", () => {
    const html = worn({ maskId: "5" });
    expect(html.match(/data-part="eye-light"/g)).toHaveLength(2);
    // One for each of the two layers. The -webkit- twins aren't counted.
    expect(html.match(/[";]mask-image:url\(\/masks\/5\/standard\.png\)/g)).toHaveLength(2);
  });

  it("shines through a see-through mask", () => {
    expect(worn({ maskId: "2", transparent: true })).not.toContain("/masks/2/standard.png");
  });

  it("comes through the same holes when a mask is drawn larger", () => {
    const html = worn({ maskId: "7" });
    // The mask itself, and the holes in both layers of light.
    expect(html.match(/transform:translateY\(-7\.8125%\) scale\(1\.1875\)/g)).toHaveLength(3);
    // The eyes stay the size they are.
    expect(html.match(/transform:scale\(0\.842\d+\) translateY\(7\.8125%\)/g)).toHaveLength(2);
    expect(worn({ maskId: "1" })).not.toContain("scale(");
  });

  it("isn't cut on a bare head", () => {
    expect(renderToStaticMarkup(createElement(EyeLight))).not.toContain("/masks/");
  });
});

describe("whose head it is", () => {
  const TAHU_GLOW = "255 42 24";

  it("is Tahu's unless it says otherwise", () => {
    expect(worn({ maskId: "1" })).toBe(worn({ maskId: "1", wearer: "tahu" }));
    expect(worn({ maskId: "1" })).toContain(`--eye-glow:${TAHU_GLOW}`);
  });

  it("lights the eyes in the wearer's own color", () => {
    const html = worn({ maskId: "2", wearer: "gali" });
    expect(html).toContain("/head/base.png");
    // On the eyes behind the mask, and on both layers of light over it.
    expect(html.match(/--eye-glow:255 205 30/g)).toHaveLength(3);
    expect(html).not.toContain(TAHU_GLOW);
    expect(html).not.toContain("#ff2a18");
  });

  it("is a Matoran's for you, with eyes of its own", () => {
    const html = worn({ maskId: "1", wearer: "you" });
    expect(html).toContain("/matoran-head/base.png");
    // Behind the mask, and on both layers of light over it.
    expect(html.match(/[";]mask-image:url\(\/matoran-head\/eyes\.png\)/g)).toHaveLength(3);
    expect(html).not.toContain("/head/base.png\"");
    expect(html).not.toContain("url(/head/");
  });

  it("sits higher when it's yours, and the mask stays where it is", () => {
    // Its eyes are two of the drawing's 32 pixels lower.
    const yours = worn({ maskId: "1", wearer: "you" });
    expect(yours.match(/top:-6\.25%;bottom:6\.25%/g)).toHaveLength(3);
    expect(yours).toContain("translateY(-7.8125%)");
    // The holes in the light are the mask's, so they don't go up with the head.
    expect(yours.match(/translateY\(-1\.5625%\)/g)).toHaveLength(2);
    expect(worn({ maskId: "1" })).not.toContain("6.25%");
  });

  it("goes up a pixel of the drawing behind the Huna, and only on a Toa's head", () => {
    expect(worn({ maskId: "7", wearer: "vakama" }).match(/top:-3\.125%;bottom:3\.125%/g)).toHaveLength(3);
    expect(worn({ maskId: "7", wearer: "you" }).match(/top:-6\.25%;bottom:6\.25%/g)).toHaveLength(3);
    expect(worn({ maskId: "8", wearer: "vakama" })).not.toContain("top:-");
  });

  it("fades your old mask, and no other", () => {
    const old = worn({ maskId: OLD_MASK.mask_id, color: OLD_MASK.color, wearer: "you" });
    expect(old).toContain("saturate");
    expect(worn({ maskId: OLD_MASK.mask_id, wearer: "you" })).not.toContain("saturate");
  });

  it("loads every head ahead of time", () => {
    expect(HEAD_IMAGES).toEqual([
      "/head/base.png",
      "/head/eyes.png",
      "/matoran-head/base.png",
      "/matoran-head/eyes.png",
    ]);
  });
});
