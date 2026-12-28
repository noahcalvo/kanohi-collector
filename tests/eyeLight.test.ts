import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EyeLight } from "../app/components/Head";
import { HeroImage } from "../app/components/HeroImage";

const worn = (props: { maskId: string; transparent?: boolean }) =>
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

  it("isn't cut on a bare head", () => {
    expect(renderToStaticMarkup(createElement(EyeLight))).not.toContain("/masks/");
  });
});
