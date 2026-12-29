import { describe, expect, it } from "vitest";
import {
  SCOPE_START,
  foundMasks,
  holdScope,
  seek,
  stepScope,
  type Scope,
} from "../app/lib/scope";

const STEP_MS = 16;
const FIRST = [66, 98] as const;
const SECOND = [176, 92] as const;

/** Lets `ms` go by, a frame at a time. */
function after(scope: Scope, ms: number, calm = false): Scope {
  const frames = Array.from({ length: Math.round(ms / STEP_MS) });
  return frames.reduce<Scope>((now) => stepScope(now, STEP_MS, calm), scope);
}

describe("drifting", () => {
  it("moves slowly over the pack, and never finds anything by itself", () => {
    const seen = Array.from({ length: 625 }).reduce<Scope[]>(
      (scopes) => [...scopes, stepScope(scopes[scopes.length - 1], STEP_MS, false)],
      [SCOPE_START],
    );
    const xs = seen.map(({ x }) => x);
    const ys = seen.map(({ y }) => y);
    expect([Math.min(...xs), Math.max(...xs)].map(Math.round)).toEqual([34, 66]);
    expect([Math.min(...ys), Math.max(...ys)].map(Math.round)).toEqual([86, 110]);
    // It's over the first mask the whole time, so resting there can't be what counts.
    expect(seen.some(({ x, y }) => Math.hypot(x - FIRST[0], y - FIRST[1]) < 34)).toBe(true);
    expect(foundMasks(seen[seen.length - 1])).toEqual([false, false]);
  });

  it("doesn't happen with reduced motion", () => {
    expect(after(SCOPE_START, 10_000, true)).toMatchObject({ x: 52, y: 100 });
  });
});

describe("moving the scope by hand", () => {
  it("finds the mask it rests on, and only that one", () => {
    const first = after(holdScope(SCOPE_START, ...FIRST), 400);
    expect(foundMasks(first)).toEqual([true, false]);
    const second = after(holdScope(SCOPE_START, ...SECOND), 400);
    expect(foundMasks(second)).toEqual([false, true]);
  });

  it("finds nothing by only passing over", () => {
    const passed = after(holdScope(SCOPE_START, ...SECOND), 100);
    expect(foundMasks(after(holdScope(passed, 120, 20), 1000))).toEqual([false, false]);
  });

  it("stays where it's left, and keeps what it found", () => {
    const first = after(holdScope(SCOPE_START, ...FIRST), 400);
    const left = after(holdScope(first, 120, 10), 2000);
    expect(left).toMatchObject({ x: 120, y: 10 });
    expect(foundMasks(left)).toEqual([true, false]);
    expect(foundMasks(after(holdScope(left, ...SECOND), 400))).toEqual([true, true]);
  });

  it("stays at the pack when the finger leaves it", () => {
    expect(holdScope(SCOPE_START, -300, 900)).toMatchObject({ x: -10, y: 190 });
    expect(holdScope(SCOPE_START, 900, -300)).toMatchObject({ x: 250, y: -10 });
  });
});

describe("Look for me", () => {
  const msToFind = (from: Scope) => {
    let scope = seek(from);
    let ms = 0;
    while (foundMasks(scope).includes(false) && ms < 10_000) {
      scope = stepScope(scope, STEP_MS, false);
      ms += STEP_MS;
    }
    return ms;
  };

  it("finds both in about a second", () => {
    expect(msToFind(SCOPE_START)).toBeGreaterThan(700);
    expect(msToFind(SCOPE_START)).toBeLessThan(1300);
  });

  it("only looks for what isn't found yet", () => {
    const second = after(holdScope(SCOPE_START, ...SECOND), 400);
    const there = after(seek(second), 200);
    expect(Math.hypot(there.x - FIRST[0], there.y - FIRST[1])).toBeLessThan(34);
    expect(msToFind(second)).toBeLessThan(700);
  });

  it("can be taken over by hand", () => {
    expect(holdScope(seek(SCOPE_START), 200, 50)).toMatchObject({ mode: "held", x: 200, y: 50 });
  });

  it("finds both at once with reduced motion", () => {
    expect(foundMasks(stepScope(seek(SCOPE_START), STEP_MS, true))).toEqual([true, true]);
  });
});
