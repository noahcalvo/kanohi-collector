import { describe, expect, it } from "vitest";
import { readCode, showCode } from "../lib/friends/code";
import { cleanName } from "../lib/friends/name";
import { newCode } from "../lib/friends/newCode";

describe("a friend code", () => {
  it("is shown in two halves", () => {
    expect(showCode("KR7M4XTD")).toBe("KR7M-4XTD");
  });

  it.each([
    "KR7M4XTD",
    "kr7m-4xtd",
    " KR7M 4XTD ",
    "KR7M\u20134XTD",
    "https://example.com/friends?code=KR7M-4XTD",
    "https://example.com/friends?code=kr7m4xtd&from=share#top",
    "Add me! https://example.com/friends?code=KR7M-4XTD",
  ])("is read from %j", (typed) => {
    expect(readCode(typed)).toBe("KR7M4XTD");
  });

  it.each([
    "",
    "KR7M-4XT",
    "KR7M-4XTDD",
    "KR7M-4XTA",
    "KR7M-4XT0",
    "https://example.com/friends",
    "https://example.com/friends?code=",
    "https://example.com/friends?code=%",
  ])("isn't read from %j", (typed) => {
    expect(readCode(typed)).toBeNull();
  });

  it("is read back as itself when it's new", () => {
    const codes = Array.from({ length: 200 }, newCode);
    codes.forEach((code) => expect(readCode(showCode(code))).toBe(code));
    expect(new Set(codes).size).toBe(200);
  });
});

describe("a friend's name", () => {
  it("is on one line, without the space around it", () => {
    expect(cleanName("  Noah \n C ")).toBe("Noah C");
    expect(cleanName("Noah\u2028C")).toBe("Noah C");
  });

  it("has nothing in it that can't be seen or turns the text around", () => {
    expect(cleanName("No\u202eah\u200b")).toBe("Noah");
    expect(cleanName("\u2066No\u0007ah\u2069\ufeff")).toBe("Noah");
  });

  it("can't be blank", () => {
    expect(cleanName("")).toBeNull();
    expect(cleanName(" \u200b ")).toBeNull();
  });

  it("is cut like the crab's", () => {
    expect(Array.from(cleanName("x".repeat(40))!)).toHaveLength(24);
    // Cut right after a space, it still ends on a letter.
    expect(cleanName(`${"x".repeat(23)} yz`)).toBe("x".repeat(23));
  });
});
