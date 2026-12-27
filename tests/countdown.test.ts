import { describe, expect, it } from "vitest";
import { formatCountdown, secondsUntil } from "../lib/countdown";

describe("secondsUntil", () => {
  it("counts whole seconds remaining", () => {
    expect(secondsUntil(10_000, 0)).toBe(10);
  });

  it("rounds a partial second up", () => {
    expect(secondsUntil(10_000, 9_999)).toBe(1);
    expect(secondsUntil(10_000, 8_999)).toBe(2);
  });

  it("is never negative", () => {
    expect(secondsUntil(10_000, 10_000)).toBe(0);
    expect(secondsUntil(10_000, 60_000)).toBe(0);
  });
});

describe("formatCountdown", () => {
  it("shows hours and minutes", () => {
    expect(formatCountdown(5 * 3600 + 42 * 60 + 31)).toBe("5h 42m");
    expect(formatCountdown(3600)).toBe("1h 0m");
  });

  it("shows minutes and seconds under an hour", () => {
    expect(formatCountdown(42 * 60 + 10)).toBe("42m 10s");
    expect(formatCountdown(60)).toBe("1m 0s");
  });

  it("shows only seconds under a minute", () => {
    expect(formatCountdown(9)).toBe("9s");
    expect(formatCountdown(0)).toBe("0s");
  });
});
