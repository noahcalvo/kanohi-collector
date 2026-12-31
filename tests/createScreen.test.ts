import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PageData, WhileLoading, createScreen } from "../app/components/createScreen";

type Shown = { words: string };
const visit = (held: Shown | null, inside: "placeholders" | "data") => {
  const Screen = createScreen<Shown>({
    held: () => held,
    hold: () => {},
    render: ({ words }) => createElement("p", null, words),
  });
  const children =
    inside === "data"
      ? createElement(PageData<Shown>, { data: { words: "from the server" } })
      : createElement(WhileLoading, null, "gray boxes");
  return renderToStaticMarkup(createElement(Screen, null, children));
};

describe("a page", () => {
  it("shows placeholders and then the server's data if this tab has none", () => {
    expect(visit(null, "placeholders")).toBe("gray boxes");
    expect(visit(null, "data")).toBe("<p>from the server</p>");
  });

  it("opens with what this tab has, once, and without placeholders", () => {
    expect(visit({ words: "held" }, "placeholders")).toBe("<p>held</p>");
    expect(visit({ words: "held" }, "data")).toBe("<p>held</p>");
  });
});
