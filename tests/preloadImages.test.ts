import { afterEach, describe, expect, it, vi } from "vitest";
import { maskImageUrl, preloadImages } from "../app/lib/preloadImages";

afterEach(() => {
  vi.useRealTimers();
});

function track(promise: Promise<void>) {
  const state = { done: false };
  void promise.then(() => {
    state.done = true;
  });
  return state;
}

const never = () => new Promise<void>(() => {});

describe("maskImageUrl", () => {
  it("points at the mask art in public/masks", () => {
    expect(maskImageUrl("12", "light gray")).toBe("/masks/12/light-gray.png");
    expect(maskImageUrl("12", "red")).toBe("/masks/12/red.png");
  });

  it("falls back to the gray picture", () => {
    expect(maskImageUrl("12")).toBe("/masks/12/standard.png");
    expect(maskImageUrl("12", "#ff0000")).toBe("/masks/12/standard.png");
  });
});

describe("preloadImages", () => {
  it("waits for every image to load", async () => {
    vi.useFakeTimers();
    const finish: Array<() => void> = [];
    const load = () => new Promise<void>((resolve) => finish.push(resolve));
    const state = track(preloadImages(["a", "b"], { load }));

    finish[0]();
    await vi.advanceTimersByTimeAsync(0);
    expect(state.done).toBe(false);

    finish[1]();
    await vi.advanceTimersByTimeAsync(0);
    expect(state.done).toBe(true);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("resolves when a load rejects", async () => {
    const load = () => Promise.reject(new Error("404"));
    await expect(preloadImages(["a"], { load })).resolves.toBeUndefined();
  });

  it("resolves at the default timeout when a load never settles", async () => {
    vi.useFakeTimers();
    const state = track(preloadImages(["a"], { load: never }));

    await vi.advanceTimersByTimeAsync(1499);
    expect(state.done).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(state.done).toBe(true);
  });

  it("honours a custom timeout", async () => {
    vi.useFakeTimers();
    const state = track(
      preloadImages(["a"], { load: never, timeoutMs: 200 }),
    );

    await vi.advanceTimersByTimeAsync(200);
    expect(state.done).toBe(true);
  });

  it("loads a duplicate URL once", async () => {
    const load = vi.fn(() => Promise.resolve());
    await preloadImages(["a", "b", "a"], { load });
    expect(load.mock.calls).toEqual([["a"], ["b"]]);
  });
});
