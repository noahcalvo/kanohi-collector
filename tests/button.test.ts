import { describe, it, expect } from "vitest";
import { buttonClasses } from "../app/components/Button";

const classes = (value: string) => value.split(" ");

describe("buttonClasses", () => {
  it("defaults to a medium primary button", () => {
    expect(classes(buttonClasses())).toEqual(
      expect.arrayContaining(["button-primary", "inline-flex", "min-h-10"]),
    );
  });

  it("applies the variant", () => {
    expect(classes(buttonClasses({ variant: "secondary" }))).toContain("button-secondary");
    expect(classes(buttonClasses({ variant: "quiet" }))).toContain("button-quiet");
    expect(classes(buttonClasses({ variant: "night" }))).toContain("button-night");
  });

  it("applies the size", () => {
    expect(classes(buttonClasses({ size: "sm" }))).toContain("min-h-9");
    expect(classes(buttonClasses({ size: "lg" }))).toContain("min-h-12");
  });

  it("appends the className last", () => {
    expect(buttonClasses({ className: "w-full mt-2" }).endsWith(" w-full mt-2")).toBe(true);
    expect(buttonClasses()).not.toContain("undefined");
  });
});
